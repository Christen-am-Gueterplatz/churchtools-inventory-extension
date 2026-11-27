import { SvelteMap } from 'svelte/reactivity';
import {
  deleteAsset,
  deleteAssetPhoto,
  deleteLabel,
  deleteLocation,
  loadChunkedMediaCategory,
  loadInventory,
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
  newPhoto?: { name: string; mimeType: string; size: number; dataUrl: string };
  removePhoto?: boolean;
  placements: AssetPlacement[];
}

function createId(): string {
  return typeof crypto?.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

class InventoryStore {
  loaded = $state(false);
  busy = $state(true);
  mutating = $state(false);
  error = $state('');
  message = $state('');

  moduleId = $state(0);
  categories = $state<Partial<Record<CategoryShorty, number>>>({});
  permissions = $state<CustomModulePermissions>({});

  locations = $state<InventoryLocation[]>([]);
  labels = $state<InventoryLabel[]>([]);
  assets = $state<Asset[]>([]);
  files = $state<InventoryFileMeta[]>([]);

  readonly photoUrls = new SvelteMap<string, string>();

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
    return this.assetPerms.canCreate && this.assetPerms.canEdit;
  }

  get canDeleteCore() {
    return this.assetPerms.canDelete;
  }

  get canManageLocations() {
    return this.locationPerms.canCreate && this.locationPerms.canEdit;
  }

  get canManageLabels() {
    return this.labelPerms.canCreate && this.labelPerms.canEdit;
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
      const data = await loadInventory();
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
      void loadChunkedMediaCategory(data.moduleId, data.categories['photo-chunks'], data.permissions).then(map => {
        for (const [id, dataUrl] of map.entries()) this.photoUrls.set(id, dataUrl);
      });
    } catch (reason) {
      this.error = reason instanceof Error ? reason.message : 'Inventar konnte nicht geladen werden.';
    } finally {
      this.busy = false;
    }
  }

  clearNotices(): void {
    this.error = '';
    this.message = '';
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

  getAsset(assetId: string): Asset | undefined {
    return this.assets.find(a => a.id === assetId);
  }

  getAssetPhotos(assetId: string): InventoryFileMeta[] {
    return this.files.filter(f => f.assetId === assetId && f.kind === 'photo');
  }

  getAssetIdError(id: string, current?: { assetId?: string; locationId?: string }): string | null {
    return assetIdError(id, [
      ...this.assets.filter(asset => asset.id !== current?.assetId).map(asset => asset.id),
      ...this.locations.filter(location => location.id !== current?.locationId).map(location => location.assetId)
    ]);
  }

  async saveAssetItem(input: AssetSaveInput): Promise<Asset | undefined> {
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

      const now = new Date().toISOString();
      let primaryPhotoId = existing?.primaryPhotoId ?? null;
      let fileIds = [...(existing?.fileIds ?? [])];

      if (existing && existing.id !== targetId && this.categories.files) {
        const updatedFiles: InventoryFileMeta[] = [];
        for (const file of this.files) {
          if (file.assetId === existing.id) {
            const updated = await saveFileMeta(this.moduleId, this.categories.files, {
              ...file,
              assetId: targetId
            });
            updatedFiles.push(updated);
          } else {
            updatedFiles.push(file);
          }
        }
        this.files = updatedFiles;
      }

      if (input.removePhoto || input.newPhoto) {
        const existingPhotos = this.files.filter(f => f.assetId === targetId && f.kind === 'photo');
        const removedIds = new Set(existingPhotos.map(f => f.id));
        for (const photo of existingPhotos) {
          await deleteAssetPhoto(this.moduleId, this.categories, photo);
          this.photoUrls.delete(photo.id);
        }
        if (removedIds.size > 0) {
          this.files = this.files.filter(f => !removedIds.has(f.id));
          fileIds = fileIds.filter(id => !removedIds.has(id));
        }
        primaryPhotoId = null;
      }

      if (input.newPhoto) {
        const photoMeta = await uploadAssetPhoto(this.moduleId, this.categories, {
          id: createId(),
          assetId: targetId,
          ...input.newPhoto
        });
        this.files = [...this.files, photoMeta];
        this.photoUrls.set(photoMeta.id, input.newPhoto.dataUrl);
        fileIds.push(photoMeta.id);
        primaryPhotoId = photoMeta.id;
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
      });

      if (existing) {
        this.assets = this.assets.map(a => (a.id === existing.id ? saved : a));
        this.message = `Asset „${saved.name}“ (${saved.id}) gespeichert.`;
      } else {
        this.assets = [...this.assets, saved];
        this.message = `Asset „${saved.name}“ (${saved.id}) angelegt.`;
      }
      return saved;
    });
  }

  async removeAssetItem(asset: Asset): Promise<boolean> {
    if (!this.categories.products) return false;
    const result = await this.runMutation(async () => {
      const linkedFiles = this.files.filter(f => f.assetId === asset.id);
      for (const file of linkedFiles) {
        await deleteAssetPhoto(this.moduleId, this.categories, file);
        this.photoUrls.delete(file.id);
      }
      if (asset.recordId) await deleteAsset(this.moduleId, this.categories.products!, asset.recordId);

      this.files = this.files.filter(f => f.assetId !== asset.id);
      this.assets = this.assets.filter(a => a.id !== asset.id);
      this.message = `Asset „${asset.name}“ gelöscht.`;
      return true;
    });
    return Boolean(result);
  }

  async saveLocationItem(input: Omit<InventoryLocation, 'id'> & { id?: string }): Promise<boolean> {
    if (!this.categories.locations) return false;
    const saved = await this.runMutation(async () => {
      const assetId = input.assetId.trim();
      const idError = this.getAssetIdError(assetId, { locationId: input.id });
      if (idError) throw new Error(idError);
      const result = await saveLocation(this.moduleId, this.categories.locations!, {
        ...input,
        assetId,
        id: input.id ?? createId()
      });
      this.locations = input.id
        ? this.locations.map(l => (l.id === result.id ? result : l))
        : [...this.locations, result];
      this.message = `Standort „${result.name}“ gespeichert.`;
      return result;
    });
    return Boolean(saved);
  }

  async removeLocationItem(loc: InventoryLocation): Promise<boolean> {
    if (!this.categories.locations || !loc.recordId) return false;
    const result = await this.runMutation(async () => {
      await deleteLocation(this.moduleId, this.categories.locations!, loc.recordId!);
      this.locations = this.locations.filter(l => l.id !== loc.id);
      if (this.selectedLocationId === loc.id) this.selectedLocationId = null;
      this.message = `Standort „${loc.name}“ gelöscht.`;
      return true;
    });
    return Boolean(result);
  }

  async saveLabelItem(input: Omit<InventoryLabel, 'id'> & { id?: string }): Promise<boolean> {
    if (!this.categories.labels) return false;
    const saved = await this.runMutation(async () => {
      const result = await saveLabel(this.moduleId, this.categories.labels!, {
        ...input,
        id: input.id ?? createId()
      });
      this.labels = input.id ? this.labels.map(l => (l.id === result.id ? result : l)) : [...this.labels, result];
      this.message = `Label „${result.name}“ gespeichert.`;
      return result;
    });
    return Boolean(saved);
  }

  async removeLabelItem(lbl: InventoryLabel): Promise<boolean> {
    if (!this.categories.labels || !lbl.recordId) return false;
    const result = await this.runMutation(async () => {
      await deleteLabel(this.moduleId, this.categories.labels!, lbl.recordId!);
      this.labels = this.labels.filter(l => l.id !== lbl.id);
      if (this.selectedLabelId === lbl.id) this.selectedLabelId = null;
      this.message = `Label „${lbl.name}“ gelöscht.`;
      return true;
    });
    return Boolean(result);
  }

  exportCsv(): void {
    const csv = exportInventoryCsv(this.assets, this.locations, this.labels);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    triggerDownload(url, `technikinventar-${new Date().toISOString().slice(0, 10)}.csv`);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  exportJson(): void {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        locations: this.locations,
        labels: this.labels,
        assets: this.assets,
        files: this.files
      },
      null,
      2
    );
    const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
    triggerDownload(url, `technikinventar-backup-${new Date().toISOString().slice(0, 10)}.json`);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export const inventoryStore = new InventoryStore();
