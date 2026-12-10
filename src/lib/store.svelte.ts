import { SvelteMap, SvelteSet } from 'svelte/reactivity';
import {
  ChurchToolsError,
  deleteAsset,
  deleteAssetPhoto,
  deleteLabel,
  deleteLocation,
  loadChunkedMediaCategory,
  loadInventory,
  loadPhotoPreviews,
  loadOccupiedAssetIds,
  saveAsset,
  saveFileMeta,
  saveLabel,
  saveLocation,
  uploadAssetPhoto
} from './churchtools';
import type { CategoryShorty } from './churchtools';
import {
  buildLocationTree,
  exportInventoryCsv,
  filterInventoryAssets,
  isInventoryLink,
  nextAssetId,
  resolveAssetTotalQuantity,
  assetIdError
} from './inventory';
import type {
  Asset,
  AssetPlacement,
  InstanceStatus,
  InventoryFileMeta,
  InventoryLabel,
  InventoryLocation,
  ProductLink
} from './inventory';
import { triggerDownload } from './media';
import { canViewInventory, getCategoryPermissions } from './permissions';
import type { CustomModulePermissions } from './permissions';

export interface AssetSaveInput {
  previousId?: string;
  id: string;
  name: string;
  manufacturer: string;
  modelNumber: string;
  totalQuantity: number;
  purchasePrice: number | null;
  purchaseDate: string | null;
  description: string;
  notes: string;
  labelIds: string[];
  links: ProductLink[];
  newPhoto?: { name: string; mimeType: string; size: number; dataUrl: string; thumbnailDataUrl?: string };
  removePhoto?: boolean;
  placements: AssetPlacement[];
}

function createId(): string {
  return typeof crypto?.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

class InventoryStore {
  readonly isDemo = import.meta.env.INVENTORY_DEMO === true;
  loaded = $state(false);
  busy = $state(true);
  mutating = $state(false);
  error = $state('');
  message = $state('');
  private messageTimer: ReturnType<typeof setTimeout> | undefined;

  moduleId = $state(0);
  categories = $state<Partial<Record<CategoryShorty, number>>>({});
  permissions = $state<CustomModulePermissions>({});

  locations = $state<InventoryLocation[]>([]);
  labels = $state<InventoryLabel[]>([]);
  assets = $state<Asset[]>([]);
  files = $state<InventoryFileMeta[]>([]);

  readonly photoUrls = new SvelteMap<string, string>();
  private thumbnailUrls = new SvelteMap<string, string>();
  private previewRequest?: Promise<void>;
  private photoLoadFailed = $state(false);
  private filesById = $derived(new Map(this.files.map(file => [file.id, file])));
  private photoRequest?: Promise<void>;
  private photosLoaded = $state(false);

  query = $state('');
  selectedLocationId = $state<string | null>(null);
  selectedLabelId = $state<string | null>(null);
  selectedStatus = $state<InstanceStatus | 'all'>('all');
  viewMode = $state<'cards' | 'table'>('cards');

  get canView() {
    return canViewInventory(this.permissions);
  }

  get assetPerms() {
    return getCategoryPermissions(this.permissions, this.categories.products);
  }

  get locationPerms() {
    return getCategoryPermissions(this.permissions, this.categories.locations);
  }

  get labelPerms() {
    return getCategoryPermissions(this.permissions, this.categories.labels);
  }

  get canEditCore() {
    return this.isDemo || (this.assetPerms.canCreate && this.assetPerms.canEdit);
  }

  get canDeleteCore() {
    return this.assetPerms.canDelete;
  }

  get canManageLocations() {
    return this.isDemo || (this.locationPerms.canCreate && this.locationPerms.canEdit);
  }

  get canDeleteLocations() {
    return this.locationPerms.canDelete;
  }

  get canManageLabels() {
    return this.isDemo || (this.labelPerms.canCreate && this.labelPerms.canEdit);
  }

  get locationTree() {
    return buildLocationTree(this.locations, this.assets);
  }

  get totalQuantity() {
    return this.assets.reduce((sum, asset) => sum + resolveAssetTotalQuantity(asset).totalQuantity, 0);
  }

  get summaries() {
    return filterInventoryAssets(this.assets, this.locations, this.labels, {
      query: this.query,
      locationId: this.selectedLocationId,
      labelId: this.selectedLabelId,
      status: this.selectedStatus
    });
  }

  get suggestedAssetId() {
    return nextAssetId(this.assets, this.locations);
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.busy = true;
    this.error = '';
    try {
      const data = import.meta.env.INVENTORY_DEMO === true
        ? (await import('./demo/inventory')).loadDemoInventory()
        : await loadInventory();
      this.moduleId = data.moduleId;
      this.categories = data.categories;
      this.permissions = data.permissions;
      this.locations = data.locations;
      this.labels = data.labels;
      this.assets = data.assets;
      this.files = data.files;
      for (const f of data.files) {
        if (f.kind === 'photo' && f.inlineDataUrl) this.photoUrls.set(f.id, f.inlineDataUrl);
      }
      this.loaded = true;
    } catch (reason) {
      this.error = reason instanceof Error ? reason.message : 'Inventar konnte nicht geladen werden.';
    } finally {
      this.busy = false;
    }
  }

  clearNotices(): void {
    this.error = '';
    this.setMessage('');
  }

  private setMessage(text: string): void {
    if (this.messageTimer) {
      clearTimeout(this.messageTimer);
      this.messageTimer = undefined;
    }
    this.message = text;
    if (text) {
      this.messageTimer = setTimeout(() => {
        this.message = '';
        this.messageTimer = undefined;
      }, 4500);
    }
  }

  private async runMutation<T>(task: () => Promise<T>): Promise<T | undefined> {
    this.clearNotices();
    this.mutating = true;
    try {
      return await task();
    } catch (reason) {
      this.error = reason instanceof Error ? reason.message : 'Der Vorgang ist fehlgeschlagen.';
      return undefined;
    } finally {
      this.mutating = false;
    }
  }

  private blockDemoMutation(): boolean {
    if (!this.isDemo) return false;
    this.error = '';
    this.setMessage('Im Demo-Modus werden Änderungen nicht gespeichert.');
    return true;
  }

  getAsset(assetId: string): Asset | undefined {
    return this.assets.find(a => a.id === assetId);
  }

  getThumbnail(id: string | null | undefined): string | undefined {
    if (!id) return undefined;
    return this.thumbnailUrls.get(id) ?? this.photoUrls.get(id);
  }

  private async loadPreviews(category: number): Promise<void> {
    this.previewRequest ??= loadPhotoPreviews(this.moduleId, category, this.permissions)
      .then(previews => {
        for (const [fileId, url] of previews) {
          if (this.filesById.has(fileId)) this.thumbnailUrls.set(fileId, url);
        }
      })
      .catch(() => { this.previewRequest = undefined; });
    await this.previewRequest;
  }

  async loadPhoto(id: string | null | undefined, thumbnail = false): Promise<void> {
    if (!id || (thumbnail ? this.getThumbnail(id) : this.photoUrls.get(id))) return;
    const file = this.filesById.get(id);
    if (!file) return;
    const category = this.categories['photo-chunks'];
    if (!getCategoryPermissions(this.permissions, category).canView) return;
    const previewCategory = this.categories['photo-previews'];
    if (thumbnail && file.thumbnailRecordId && previewCategory && getCategoryPermissions(this.permissions, previewCategory).canView) {
      await this.loadPreviews(previewCategory);
      if (this.getThumbnail(id)) return;
    }
    if (!this.filesById.has(id) || this.photosLoaded || this.photoUrls.has(id)) return;
    if (!this.photoRequest) {
      this.photoRequest = loadChunkedMediaCategory(this.moduleId, category, this.permissions)
        .then(photos => {
          for (const [fileId, url] of photos) {
            if (this.filesById.has(fileId)) this.photoUrls.set(fileId, url);
          }
          this.photosLoaded = true;
          this.photoLoadFailed = false;
        })
        .catch(() => { this.photoLoadFailed = true; })
        .finally(() => { this.photoRequest = undefined; });
    }
    await this.photoRequest;
  }

  isPhotoUnavailable(id: string): boolean {
    return this.photosLoaded || this.photoLoadFailed || !this.filesById.has(id)
      || !getCategoryPermissions(this.permissions, this.categories['photo-chunks']).canView;
  }

  getAssetPhotos(assetId: string): InventoryFileMeta[] {
    const asset = this.getAsset(assetId);
    const linkedIds = new Set([...(asset?.fileIds ?? []), asset?.primaryPhotoId].filter(Boolean));
    return this.files.filter(file => file.kind === 'photo' &&
      (linkedIds.size ? linkedIds.has(file.id) : file.assetId === assetId));
  }

  getAssetIdError(id: string, current?: { assetId?: string; locationId?: string }): string | null {
    return assetIdError(id, [
      ...this.assets.filter(asset => asset.id !== current?.assetId).map(asset => asset.id),
      ...this.locations.filter(location => location.id !== current?.locationId).map(location => location.assetId)
    ]);
  }

  private async assertFreshAssetId(id: string, current?: { assetId?: string; locationId?: string }) {
    const occupied = await loadOccupiedAssetIds(this.moduleId, this.categories, this.permissions, current);
    const error = assetIdError(id, occupied);
    if (error) throw new Error(error);
  }

  async saveAssetItem(input: AssetSaveInput): Promise<Asset | undefined> {
    if (this.blockDemoMutation()) return undefined;
    const assetCatId = this.categories.products;
    if (!assetCatId) {
      this.error = 'Die Speicherkategorie für Assets fehlt oder ist nicht freigegeben.';
      return undefined;
    }

    return this.runMutation(async () => {
      const targetId = input.id.trim();
      const existing = input.previousId ? this.getAsset(input.previousId) : undefined;
      const idError = this.getAssetIdError(targetId, { assetId: existing?.id });
      if (idError) throw new Error(idError);

      if (input.links.some(link => !isInventoryLink(link.url))) {
        throw new Error('Links müssen mit https:// oder http:// beginnen.');
      }

      const now = new Date().toISOString();
      const previousPhotos = existing ? this.getAssetPhotos(existing.id) : [];
      const obsoletePhotos = input.newPhoto || input.removePhoto ? previousPhotos : [];
      const obsoleteIds = new Set(obsoletePhotos.map(photo => photo.id));
      const fileIds = [...new Set([...(existing?.fileIds ?? []), ...previousPhotos.map(photo => photo.id)])]
        .filter(id => !obsoleteIds.has(id));
      let primaryPhotoId = obsoletePhotos.length || input.removePhoto || input.newPhoto
        ? null
        : existing?.primaryPhotoId ?? null;

      await this.assertFreshAssetId(targetId, { assetId: existing?.id });
      const uploaded = input.newPhoto ? await uploadAssetPhoto(this.moduleId, this.categories, {
        id: createId(),
        assetId: targetId,
        ...input.newPhoto
      }, this.permissions) : undefined;
      if (uploaded) {
        fileIds.push(uploaded.id);
        primaryPhotoId = uploaded.id;
      }

      const saved = await saveAsset(this.moduleId, assetCatId, {
        recordId: existing?.recordId,
        id: targetId,
        name: input.name,
        manufacturer: input.manufacturer,
        modelNumber: input.modelNumber,
        totalQuantity: input.totalQuantity,
        purchasePrice: input.purchasePrice,
        purchaseDate: input.purchaseDate,
        description: input.description,
        notes: input.notes,
        labelIds: input.labelIds,
        links: input.links,
        primaryPhotoId,
        fileIds,
        placements: input.placements,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now
      }).catch(async (error: unknown) => {
        if (uploaded && error instanceof ChurchToolsError && error.status >= 400 && error.status < 500 && error.status !== 408) {
          await deleteAssetPhoto(this.moduleId, this.categories, uploaded).catch(() => undefined);
        }
        throw error;
      });

      if (existing) {
        this.assets = this.assets.map(a => (a.id === existing.id ? saved : a));
        this.setMessage(`Asset „${saved.name}“ (${saved.id}) gespeichert.`);
      } else {
        this.assets = [...this.assets, saved];
        this.setMessage(`Asset „${saved.name}“ (${saved.id}) angelegt.`);
      }
      if (uploaded && input.newPhoto) {
        this.files = [...this.files, uploaded];
        this.photoUrls.set(uploaded.id, input.newPhoto.dataUrl);
      }
      let cleanupFailed = false;
      for (const photo of obsoletePhotos) {
        try {
          await deleteAssetPhoto(this.moduleId, this.categories, photo);
        } catch {
          cleanupFailed = true;
        }
        this.thumbnailUrls.delete(photo.id);
        this.photoUrls.delete(photo.id);
      }
      this.files = this.files.filter(file => !obsoleteIds.has(file.id));
      if (existing && existing.id !== targetId && this.categories.files) {
        for (const file of this.files.filter(file => file.assetId === existing.id)) {
          try {
            const updated = await saveFileMeta(this.moduleId, this.categories.files, { ...file, assetId: targetId });
            this.files = this.files.map(item => item.id === updated.id ? updated : item);
          } catch {
            cleanupFailed = true;
          }
        }
      }
      if (cleanupFailed) this.error = 'Das Asset wurde gespeichert. Die bisherigen Dateidaten konnten nicht vollständig aktualisiert werden.';
      return saved;
    });
  }

  async removeAssetItem(asset: Asset): Promise<boolean> {
    if (this.blockDemoMutation()) return false;
    if (!this.categories.products) return false;
    const result = await this.runMutation(async () => {
      const linkedIds = new Set([...asset.fileIds, asset.primaryPhotoId]);
      const linkedFiles = this.files.filter(file => file.assetId === asset.id || linkedIds.has(file.id));
      if (asset.recordId) await deleteAsset(this.moduleId, this.categories.products!, asset.recordId);

      let cleanupFailed = false;
      for (const file of linkedFiles) {
        try {
          await deleteAssetPhoto(this.moduleId, this.categories, file);
        } catch {
          cleanupFailed = true;
        }
        this.thumbnailUrls.delete(file.id);
        this.photoUrls.delete(file.id);
      }
      this.files = this.files.filter(file => file.assetId !== asset.id && !linkedIds.has(file.id));
      if (cleanupFailed) this.error = 'Das Asset wurde gelöscht. Seine Dateidaten konnten nicht vollständig entfernt werden.';
      this.assets = this.assets.filter(a => a.id !== asset.id);
      this.setMessage(`Asset „${asset.name}“ gelöscht.`);
      return true;
    });
    return Boolean(result);
  }

  async saveLocationItem(input: Omit<InventoryLocation, 'id'> & { id?: string }): Promise<boolean> {
    if (this.blockDemoMutation()) return false;
    if (!this.categories.locations) return false;
    const saved = await this.runMutation(async () => {
      const assetId = input.assetId.trim();
      const idError = this.getAssetIdError(assetId, { locationId: input.id });
      if (idError) throw new Error(idError);
      await this.assertFreshAssetId(assetId, { locationId: input.id });
      const result = await saveLocation(this.moduleId, this.categories.locations!, {
        ...input,
        assetId,
        id: input.id ?? createId()
      });
      this.locations = input.id
        ? this.locations.map(l => (l.id === result.id ? result : l))
        : [...this.locations, result];
      this.setMessage(`Standort „${result.name}“ gespeichert.`);
      return result;
    });
    return Boolean(saved);
  }

  getLocationDeleteError(loc: InventoryLocation): string {
    if (this.locations.some(other => other.parentId === loc.id)) {
      return `„${loc.name}“ hat noch Unterstandorte. Bitte verschiebe oder lösche diese zuerst.`;
    }
    if (this.assets.some(asset => asset.placements.some(placement => placement.locationId === loc.id))) {
      return `„${loc.name}“ enthält noch Assets. Ordne sie zuerst einem anderen Standort zu.`;
    }
    return '';
  }

  async removeLocationItem(loc: InventoryLocation): Promise<boolean> {
    if (this.blockDemoMutation()) return false;
    if (this.mutating || !this.canDeleteLocations || !this.categories.locations || !loc.recordId) return false;
    const result = await this.runMutation(async () => {
      const deleteError = this.getLocationDeleteError(loc);
      if (deleteError) throw new Error(deleteError);
      await deleteLocation(this.moduleId, this.categories.locations!, loc.recordId!);
      this.locations = this.locations.filter(l => l.id !== loc.id);
      if (this.selectedLocationId === loc.id) this.selectedLocationId = null;
      this.setMessage(`Standort „${loc.name}“ gelöscht.`);
      return true;
    });
    return Boolean(result);
  }

  async saveLabelItem(input: Omit<InventoryLabel, 'id'> & { id?: string }): Promise<boolean> {
    if (this.blockDemoMutation()) return false;
    if (!this.categories.labels) return false;
    const saved = await this.runMutation(async () => {
      const result = await saveLabel(this.moduleId, this.categories.labels!, {
        ...input,
        id: input.id ?? createId()
      });
      this.labels = input.id ? this.labels.map(l => (l.id === result.id ? result : l)) : [...this.labels, result];
      this.setMessage(`Label „${result.name}“ gespeichert.`);
      return result;
    });
    return Boolean(saved);
  }

  async removeLabelItem(lbl: InventoryLabel): Promise<boolean> {
    if (this.blockDemoMutation()) return false;
    if (!this.categories.labels || !lbl.recordId) return false;
    const result = await this.runMutation(async () => {
      await deleteLabel(this.moduleId, this.categories.labels!, lbl.recordId!);
      this.labels = this.labels.filter(l => l.id !== lbl.id);
      if (this.selectedLabelId === lbl.id) this.selectedLabelId = null;
      this.setMessage(`Label „${lbl.name}“ gelöscht.`);
      return true;
    });
    return Boolean(result);
  }

  exportCsv(assets: Asset[] = this.assets): void {
    const csv = exportInventoryCsv(assets, this.locations, this.labels);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    triggerDownload(url, `inventar-${new Date().toISOString().slice(0, 10)}.csv`);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  exportJson(assets: Asset[] = this.assets): void {
    const labelIds = new Set(assets.flatMap(asset => asset.labelIds));
    const locationIds = new SvelteSet(
      assets.flatMap(asset => asset.placements.map(placement => placement.locationId).filter((id): id is string => Boolean(id)))
    );
    const locationMap = new Map(this.locations.map(location => [location.id, location]));
    for (const id of [...locationIds]) {
      let current = locationMap.get(id);
      while (current?.parentId && !locationIds.has(current.parentId)) {
        locationIds.add(current.parentId);
        current = locationMap.get(current.parentId);
      }
    }
    const assetIds = new Set(assets.map(asset => asset.id));
    const isFullExport = assets.length === this.assets.length;
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        locations: isFullExport ? this.locations : this.locations.filter(location => locationIds.has(location.id)),
        labels: isFullExport ? this.labels : this.labels.filter(label => labelIds.has(label.id)),
        assets,
        files: isFullExport ? this.files : this.files.filter(file => assetIds.has(file.assetId))
      },
      null,
      2
    );
    const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
    triggerDownload(url, `inventar-${new Date().toISOString().slice(0, 10)}.json`);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export const inventoryStore = new InventoryStore();
