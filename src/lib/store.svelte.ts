import { SvelteMap } from 'svelte/reactivity';
import {
  deleteInstance,
  deleteLabel,
  deleteLocation,
  deleteProduct,
  deleteProductFile,
  loadChunkedMediaCategory,
  loadInventory,
  saveInstance,
  saveLabel,
  saveLocation,
  saveProduct,
  uploadProductFile
} from './churchtools';
import type { CategoryShorty } from './churchtools';
import {
  buildLocationTree,
  exportInventoryCsv,
  filterInventoryProducts,
  nextAssetId
} from './inventory';
import type {
  InstanceStatus,
  InventoryFileMeta,
  InventoryInstance,
  InventoryLabel,
  InventoryLocation,
  InventoryProduct,
  ProductLink
} from './inventory';
import { triggerDownload } from './media';
import { canViewInventory, getCategoryPermissions } from './permissions';
import type { CustomModulePermissions } from './permissions';

export interface ProductSaveInput {
  id?: string;
  name: string;
  manufacturer: string;
  modelNumber: string;
  description: string;
  notes: string;
  labelIds: string[];
  links: ProductLink[];
  newPhoto?: { name: string; mimeType: string; size: number; dataUrl: string };
  newDocument?: { name: string; mimeType: string; size: number; dataUrl: string };
  initialInstance?: {
    locationId: string | null;
    assetId: string;
    quantity: number;
    variant: string;
    status: InstanceStatus;
  };
}

export interface InstanceSaveInput {
  id?: string;
  productId: string;
  locationId: string | null;
  assetId: string;
  quantity: number;
  variant: string;
  serialNumber: string;
  status: InstanceStatus;
  statusNote: string;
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
  products = $state<InventoryProduct[]>([]);
  instances = $state<InventoryInstance[]>([]);
  files = $state<InventoryFileMeta[]>([]);

  readonly photoUrls = new SvelteMap<string, string>();
  readonly documentUrls = new SvelteMap<string, string>();
  private documentsLoaded = false;

  query = $state('');
  selectedLocationId = $state<string | null>(null);
  selectedLabelId = $state<string | null>(null);
  selectedStatus = $state<InstanceStatus | 'all'>('all');
  viewMode = $state<'cards' | 'table'>('cards');

  get canView() {
    return canViewInventory(this.permissions);
  }

  get productPerms() {
    return getCategoryPermissions(this.permissions, this.categories.products);
  }

  get instancePerms() {
    return getCategoryPermissions(this.permissions, this.categories.instances);
  }

  get locationPerms() {
    return getCategoryPermissions(this.permissions, this.categories.locations);
  }

  get labelPerms() {
    return getCategoryPermissions(this.permissions, this.categories.labels);
  }

  get canEditCore() {
    return (
      this.productPerms.canCreate &&
      this.productPerms.canEdit &&
      this.instancePerms.canCreate &&
      this.instancePerms.canEdit
    );
  }

  get canDeleteCore() {
    return this.productPerms.canDelete && this.instancePerms.canDelete;
  }

  get canManageLocations() {
    return this.locationPerms.canCreate && this.locationPerms.canEdit;
  }

  get canManageLabels() {
    return this.labelPerms.canCreate && this.labelPerms.canEdit;
  }

  get locationTree() {
    return buildLocationTree(this.locations, this.instances);
  }

  get totalQuantity() {
    return this.instances.reduce((sum, inst) => sum + Math.max(0, inst.quantity || 0), 0);
  }

  get summaries() {
    return filterInventoryProducts(this.products, this.instances, this.locations, this.labels, {
      query: this.query,
      locationId: this.selectedLocationId,
      labelId: this.selectedLabelId,
      status: this.selectedStatus
    });
  }

  get suggestedAssetId() {
    return nextAssetId(this.instances, this.locations);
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
      this.products = data.products;
      this.instances = data.instances;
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

  getProduct(productId: string): InventoryProduct | undefined {
    return this.products.find(p => p.id === productId);
  }

  getProductInstances(productId: string): InventoryInstance[] {
    return this.instances
      .filter(i => i.productId === productId)
      .sort((a, b) => a.assetId.localeCompare(b.assetId, 'de'));
  }

  getProductFiles(productId: string): InventoryFileMeta[] {
    return this.files.filter(f => f.productId === productId);
  }

  findInstanceByAssetId(assetId: string): InventoryInstance | undefined {
    return this.instances.find(i => i.assetId === assetId);
  }

  async saveProductItem(input: ProductSaveInput): Promise<InventoryProduct | undefined> {
    const productCatId = this.categories.products;
    const instanceCatId = this.categories.instances;
    if (!productCatId || !instanceCatId) {
      this.error = 'Die Speicherkategorien für Artikel fehlen oder sind nicht freigegeben.';
      return undefined;
    }

    return this.runMutation(async () => {
      const existing = input.id ? this.getProduct(input.id) : undefined;
      const now = new Date().toISOString();
      const targetId = existing?.id ?? createId();
      let primaryPhotoId = existing?.primaryPhotoId ?? null;
      const fileIds = [...(existing?.fileIds ?? [])];

      if (input.newPhoto) {
        const photoMeta = await uploadProductFile(this.moduleId, this.categories, {
          id: createId(),
          productId: targetId,
          kind: 'photo',
          ...input.newPhoto
        });
        this.files = [...this.files, photoMeta];
        this.photoUrls.set(photoMeta.id, input.newPhoto.dataUrl);
        fileIds.push(photoMeta.id);
        if (!primaryPhotoId) primaryPhotoId = photoMeta.id;
      }

      if (input.newDocument) {
        const docMeta = await uploadProductFile(this.moduleId, this.categories, {
          id: createId(),
          productId: targetId,
          kind: 'document',
          ...input.newDocument
        });
        this.files = [...this.files, docMeta];
        this.documentUrls.set(docMeta.id, input.newDocument.dataUrl);
        fileIds.push(docMeta.id);
      }

      const savedProduct = await saveProduct(this.moduleId, productCatId, {
        recordId: existing?.recordId,
        id: targetId,
        name: input.name,
        manufacturer: input.manufacturer,
        modelNumber: input.modelNumber,
        description: input.description,
        notes: input.notes,
        labelIds: input.labelIds,
        links: input.links,
        primaryPhotoId,
        fileIds,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now
      });

      if (existing) {
        this.products = this.products.map(p => (p.id === savedProduct.id ? savedProduct : p));
        this.message = `Artikel „${savedProduct.name}“ gespeichert.`;
      } else {
        this.products = [...this.products, savedProduct];
        if (input.initialInstance) {
          const savedInst = await saveInstance(this.moduleId, instanceCatId, {
            id: createId(),
            productId: savedProduct.id,
            locationId: input.initialInstance.locationId,
            assetId: input.initialInstance.assetId,
            quantity: input.initialInstance.quantity,
            variant: input.initialInstance.variant,
            serialNumber: '',
            status: input.initialInstance.status,
            statusNote: '',
            createdAt: now,
            updatedAt: now
          });
          this.instances = [...this.instances, savedInst];
        }
        this.message = `Artikel „${savedProduct.name}“ angelegt.`;
      }
      return savedProduct;
    });
  }

  async removeProductItem(product: InventoryProduct): Promise<boolean> {
    if (!this.categories.products || !this.categories.instances) return false;
    const result = await this.runMutation(async () => {
      const linkedInstances = this.instances.filter(i => i.productId === product.id);
      const linkedFiles = this.files.filter(f => f.productId === product.id);
      for (const file of linkedFiles) {
        await deleteProductFile(this.moduleId, this.categories, file);
      }
      for (const inst of linkedInstances) {
        if (inst.recordId) await deleteInstance(this.moduleId, this.categories.instances!, inst.recordId);
      }
      if (product.recordId) await deleteProduct(this.moduleId, this.categories.products!, product.recordId);

      this.files = this.files.filter(f => f.productId !== product.id);
      this.instances = this.instances.filter(i => i.productId !== product.id);
      this.products = this.products.filter(p => p.id !== product.id);
      this.message = `Artikel „${product.name}“ gelöscht.`;
      return true;
    });
    return Boolean(result);
  }

  async saveInstanceItem(input: InstanceSaveInput): Promise<InventoryInstance | undefined> {
    if (!this.categories.instances) return undefined;
    return this.runMutation(async () => {
      const existing = input.id ? this.instances.find(i => i.id === input.id) : undefined;
      const now = new Date().toISOString();
      const saved = await saveInstance(this.moduleId, this.categories.instances!, {
        recordId: existing?.recordId,
        id: existing?.id ?? createId(),
        productId: input.productId,
        locationId: input.locationId,
        assetId: input.assetId,
        quantity: input.quantity,
        variant: input.variant,
        serialNumber: input.serialNumber,
        status: input.status,
        statusNote: input.statusNote,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now
      });
      this.instances = existing
        ? this.instances.map(i => (i.id === saved.id ? saved : i))
        : [...this.instances, saved];
      this.message = 'Standortposition gespeichert.';
      return saved;
    });
  }

  async removeInstanceItem(inst: InventoryInstance): Promise<boolean> {
    if (!this.categories.instances || !inst.recordId) return false;
    const result = await this.runMutation(async () => {
      await deleteInstance(this.moduleId, this.categories.instances!, inst.recordId!);
      this.instances = this.instances.filter(i => i.id !== inst.id);
      this.message = 'Standortposition gelöscht.';
      return true;
    });
    return Boolean(result);
  }

  async downloadFile(file: InventoryFileMeta): Promise<void> {
    await this.runMutation(async () => {
      let dataUrl = file.inlineDataUrl ?? this.documentUrls.get(file.id) ?? this.photoUrls.get(file.id);
      if (!dataUrl) {
        if (!this.documentsLoaded) {
          const loaded = await loadChunkedMediaCategory(
            this.moduleId,
            this.categories['file-chunks'],
            this.permissions
          );
          for (const [id, url] of loaded.entries()) this.documentUrls.set(id, url);
          this.documentsLoaded = true;
        }
        dataUrl = this.documentUrls.get(file.id);
      }
      if (!dataUrl) throw new Error('Die Dateidaten konnten nicht geladen werden.');
      triggerDownload(dataUrl, file.name);
    });
  }

  async removeFile(product: InventoryProduct, file: InventoryFileMeta): Promise<void> {
    if (!this.categories.products) return;
    await this.runMutation(async () => {
      await deleteProductFile(this.moduleId, this.categories, file);
      this.files = this.files.filter(f => f.id !== file.id);
      this.photoUrls.delete(file.id);
      this.documentUrls.delete(file.id);
      const nextPrimary =
        product.primaryPhotoId === file.id
          ? (this.files.find(f => f.productId === product.id && f.kind === 'photo')?.id ?? null)
          : product.primaryPhotoId;
      const updated = await saveProduct(this.moduleId, this.categories.products!, {
        ...product,
        primaryPhotoId: nextPrimary,
        fileIds: product.fileIds.filter(id => id !== file.id),
        updatedAt: new Date().toISOString()
      });
      this.products = this.products.map(p => (p.id === updated.id ? updated : p));
      this.message = `Datei „${file.name}“ gelöscht.`;
    });
  }

  async saveLocationItem(input: Omit<InventoryLocation, 'id'> & { id?: string }): Promise<boolean> {
    if (!this.categories.locations) return false;
    const saved = await this.runMutation(async () => {
      const result = await saveLocation(this.moduleId, this.categories.locations!, {
        ...input,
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
    const csv = exportInventoryCsv(this.products, this.instances, this.locations, this.labels);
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
        products: this.products,
        instances: this.instances,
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
