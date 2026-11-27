import { CHUNK_CHAR_LIMIT, splitIntoChunks } from './inventory.ts';
import type {
  InstanceStatus,
  InventoryFileMeta,
  InventoryInstance,
  InventoryLabel,
  InventoryLocation,
  InventoryProduct,
  ProductLink
} from './inventory.ts';
import { canCreateInventoryCategories, getCategoryPermissions } from './permissions.ts';
import type { CustomModulePermissions } from './permissions.ts';

export const MODULE_SHORTY = 'cagt-inventar';

export const CATEGORY_SPECS = [
  { shorty: 'locations', name: 'Standorte', description: 'Hierarchische Standorte des Technikinventars.' },
  { shorty: 'labels', name: 'Labels', description: 'Farbige Kategorien und Labels für Artikel.' },
  { shorty: 'products', name: 'Artikelstamm', description: 'Produktdefinitionen mit Beschreibung, Links und Anhängen.' },
  { shorty: 'instances', name: 'Bestand', description: 'Konkrete Artikel-Bestände je Standort mit Asset-ID.' },
  { shorty: 'files', name: 'Dateimetadaten', description: 'Metadaten für Produktfotos.' },
  { shorty: 'photo-chunks', name: 'Foto-Daten', description: 'Komprimierte Bilddaten für Produktfotos.' }
] as const;

export type CategoryShorty = (typeof CATEGORY_SPECS)[number]['shorty'];

export interface CurrentUser {
  id: number;
  firstName: string;
  lastName: string;
  email?: string;
}

interface Envelope<T> {
  data: T;
  meta?: { pagination?: { lastPage?: number } };
}

interface CategoryRecord {
  id: number;
  shorty: string;
  name: string;
}

export interface StoredValue {
  id: number;
  dataCategoryId?: number;
  value: string;
}

interface ChunkPayload {
  schemaVersion: 1;
  fileId: string;
  index: number;
  data: string;
}

export interface LoadedInventory {
  moduleId: number;
  categories: Partial<Record<CategoryShorty, number>>;
  permissions: CustomModulePermissions;
  locations: InventoryLocation[];
  labels: InventoryLabel[];
  products: InventoryProduct[];
  instances: InventoryInstance[];
  files: InventoryFileMeta[];
}

/** Error raised for non-OK or unauthenticated ChurchTools API responses. */
export class ChurchToolsError extends Error {
  readonly status: number;

  constructor(status: number, message?: string) {
    super(
      message ??
        (status === 401
          ? 'Bitte öffne das Inventar in einer angemeldeten ChurchTools-Sitzung.'
          : status === 403
            ? 'Für diesen Vorgang fehlen dir die ChurchTools-Berechtigungen.'
            : `ChurchTools meldet einen Fehler (HTTP ${status}).`)
    );
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<Envelope<T>> {
  const response = await fetch('/api' + path, { cache: 'no-store', ...init, credentials: 'same-origin' });
  if (!response.ok) throw new ChurchToolsError(response.status);
  if (response.status === 204) return { data: undefined as T };
  if (!response.headers.get('content-type')?.includes('json')) throw new ChurchToolsError(401);
  return response.json();
}

async function list<T>(path: string): Promise<T[]> {
  const separator = path.includes('?') ? '&' : '?';
  const first = await request<T[]>(`${path}${separator}page=1&limit=200`);
  const values = [...first.data];
  const lastPage = first.meta?.pagination?.lastPage ?? 1;
  for (let page = 2; page <= lastPage; page++) {
    const next = await request<T[]>(`${path}${separator}page=${page}&limit=200`);
    values.push(...next.data);
  }
  return values;
}

async function write<T>(path: string, method: 'POST' | 'PUT' | 'DELETE', payload?: object): Promise<T> {
  const { data: csrf } = await request<string>('/csrftoken');
  const headers: Record<string, string> = { 'CSRF-Token': csrf };
  if (payload !== undefined) headers['Content-Type'] = 'application/json';
  return (
    await request<T>(path, {
      method,
      headers,
      body: payload !== undefined ? JSON.stringify(payload) : undefined
    })
  ).data;
}

/** Fetches the currently authenticated ChurchTools user for the active browser session. */
export async function getCurrentUser(): Promise<CurrentUser> {
  const { data } = await request<CurrentUser>('/whoami');
  return data;
}

/** Fetches global custom module permissions for the current user. */
export async function getInventoryPermissions(): Promise<CustomModulePermissions> {
  const { data } = await request<Record<string, CustomModulePermissions>>('/permissions/global');
  return data[MODULE_SHORTY] ?? {};
}

/** Resolves the custom module ID for cagt-inventar. */
export async function getInventoryModuleId(): Promise<number> {
  const modules = await list<{ id: number; shorty: string }>('/custommodules');
  const match = modules.find(item => item.shorty === MODULE_SHORTY);
  if (!match) {
    throw new Error('Das ChurchTools-Modul „Inventar“ wurde nicht gefunden.');
  }
  return match.id;
}

function parseJsonRecord<T>(record: StoredValue, validate: (raw: Record<string, unknown>) => T | undefined): T | undefined {
  try {
    const parsed = JSON.parse(record.value);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return undefined;
    return validate(parsed as Record<string, unknown>);
  } catch {
    return undefined;
  }
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

/** Parses a stored location JSON record into an InventoryLocation. */
export function parseLocation(record: StoredValue): InventoryLocation | undefined {
  return parseJsonRecord(record, raw => {
    const id = asString(raw.id);
    const name = asString(raw.name).trim();
    if (!id || !name) return undefined;
    return {
      recordId: record.id,
      id,
      assetId: asString(raw.assetId),
      name,
      description: asString(raw.description),
      parentId: typeof raw.parentId === 'string' && raw.parentId ? raw.parentId : null,
      icon: typeof raw.icon === 'string' && raw.icon ? raw.icon : undefined
    };
  });
}

/** Parses a stored label JSON record into an InventoryLabel. */
export function parseLabel(record: StoredValue): InventoryLabel | undefined {
  return parseJsonRecord(record, raw => {
    const id = asString(raw.id);
    const name = asString(raw.name).trim();
    if (!id || !name) return undefined;
    return {
      recordId: record.id,
      id,
      name,
      color: asString(raw.color, '#425d8b'),
      description: asString(raw.description)
    };
  });
}

/** Parses a stored product JSON record into an InventoryProduct. */
export function parseProduct(record: StoredValue): InventoryProduct | undefined {
  return parseJsonRecord(record, raw => {
    const id = asString(raw.id);
    const name = asString(raw.name).trim();
    if (!id || !name) return undefined;
    const links: ProductLink[] = Array.isArray(raw.links)
      ? raw.links
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .map(item => ({ label: asString(item.label), url: asString(item.url) }))
          .filter(item => item.url)
      : [];
    const purchasePrice =
      typeof raw.purchasePrice === 'number' && Number.isFinite(raw.purchasePrice) && raw.purchasePrice >= 0
        ? raw.purchasePrice
        : null;
    const totalQuantity =
      typeof raw.totalQuantity === 'number' && Number.isFinite(raw.totalQuantity) && raw.totalQuantity >= 0
        ? Math.round(raw.totalQuantity)
        : undefined;
    return {
      recordId: record.id,
      id,
      assetId: asString(raw.assetId),
      name,
      manufacturer: asString(raw.manufacturer),
      modelNumber: asString(raw.modelNumber),
      totalQuantity,
      purchasePrice,
      description: asString(raw.description),
      notes: asString(raw.notes),
      labelIds: Array.isArray(raw.labelIds) ? raw.labelIds.filter((v): v is string => typeof v === 'string') : [],
      links,
      primaryPhotoId: typeof raw.primaryPhotoId === 'string' && raw.primaryPhotoId ? raw.primaryPhotoId : null,
      fileIds: Array.isArray(raw.fileIds) ? raw.fileIds.filter((v): v is string => typeof v === 'string') : [],
      createdAt: asString(raw.createdAt),
      updatedAt: asString(raw.updatedAt)
    };
  });
}

const VALID_STATUSES: InstanceStatus[] = ['active', 'stored', 'loaned', 'defect'];

/** Parses a stored stock instance JSON record into an InventoryInstance. */
export function parseInstance(record: StoredValue): InventoryInstance | undefined {
  return parseJsonRecord(record, raw => {
    const id = asString(raw.id);
    const productId = asString(raw.productId);
    if (!id || !productId) return undefined;
    const statusRaw = asString(raw.status, 'active') as InstanceStatus;
    const qty = typeof raw.quantity === 'number' && Number.isFinite(raw.quantity) ? Math.max(0, Math.round(raw.quantity)) : 1;
    return {
      recordId: record.id,
      id,
      productId,
      locationId: typeof raw.locationId === 'string' && raw.locationId ? raw.locationId : null,
      assetId: asString(raw.assetId),
      quantity: qty,
      variant: asString(raw.variant),
      serialNumber: asString(raw.serialNumber),
      status: VALID_STATUSES.includes(statusRaw) ? statusRaw : 'active',
      statusNote: asString(raw.statusNote),
      createdAt: asString(raw.createdAt),
      updatedAt: asString(raw.updatedAt)
    };
  });
}

/** Parses a stored photo metadata JSON record into an InventoryFileMeta. */
export function parseFileMeta(record: StoredValue): InventoryFileMeta | undefined {
  return parseJsonRecord(record, raw => {
    const id = asString(raw.id);
    const productId = asString(raw.productId);
    if (!id || !productId || raw.kind !== 'photo') return undefined;
    return {
      recordId: record.id,
      id,
      productId,
      kind: 'photo',
      name: asString(raw.name, 'Foto'),
      mimeType: asString(raw.mimeType, 'application/octet-stream'),
      size: typeof raw.size === 'number' && Number.isFinite(raw.size) ? raw.size : 0,
      chunkRecordIds: Array.isArray(raw.chunkRecordIds)
        ? raw.chunkRecordIds.filter((v): v is number => typeof v === 'number' && Number.isInteger(v))
        : [],
      inlineDataUrl: typeof raw.inlineDataUrl === 'string' ? raw.inlineDataUrl : undefined,
      createdAt: asString(raw.createdAt)
    };
  });
}

/** Parses a stored chunk JSON record into index and base64 slice. */
export function parseChunk(record: StoredValue): { recordId: number; fileId: string; index: number; data: string } | undefined {
  return parseJsonRecord(record, raw => {
    const fileId = asString(raw.fileId);
    const data = asString(raw.data);
    if (!fileId || typeof raw.index !== 'number') return undefined;
    return { recordId: record.id, fileId, index: raw.index, data };
  });
}

async function ensureCategories(
  moduleId: number,
  permissions: CustomModulePermissions
): Promise<Partial<Record<CategoryShorty, number>>> {
  const basePath = `/custommodules/${moduleId}/customdatacategories`;
  const existing = await list<CategoryRecord>(basePath);
  const byShorty: Partial<Record<CategoryShorty, number>> = {};
  for (const cat of existing) {
    if (CATEGORY_SPECS.some(spec => spec.shorty === cat.shorty)) {
      byShorty[cat.shorty as CategoryShorty] = cat.id;
    }
  }
  if (canCreateInventoryCategories(permissions)) {
    for (const spec of CATEGORY_SPECS) {
      if (!byShorty[spec.shorty]) {
        const created = await write<CategoryRecord>(basePath, 'POST', {
          customModuleId: moduleId,
          shorty: spec.shorty,
          name: spec.name,
          description: spec.description
        });
        byShorty[spec.shorty] = created.id;
      }
    }
  }
  return byShorty;
}

async function loadCategoryRecords<T>(
  moduleId: number,
  categoryId: number | undefined,
  permissions: CustomModulePermissions,
  parser: (record: StoredValue) => T | undefined
): Promise<T[]> {
  if (!categoryId || !getCategoryPermissions(permissions, categoryId).canView) return [];
  const raw = await list<StoredValue>(`/custommodules/${moduleId}/customdatacategories/${categoryId}/customdatavalues`);
  return raw.map(parser).filter((item): item is T => item !== undefined);
}

/** Loads core inventory data and permissions from ChurchTools. */
export async function loadInventory(): Promise<LoadedInventory> {
  const [moduleId, initialPermissions] = await Promise.all([
    getInventoryModuleId(),
    getInventoryPermissions()
  ]);
  const categories = await ensureCategories(moduleId, initialPermissions);
  // Refresh permissions after creating missing categories so newly created IDs are reflected.
  const permissions = await getInventoryPermissions();

  const [locations, labels, products, instances, files] = await Promise.all([
    loadCategoryRecords(moduleId, categories.locations, permissions, parseLocation),
    loadCategoryRecords(moduleId, categories.labels, permissions, parseLabel),
    loadCategoryRecords(moduleId, categories.products, permissions, parseProduct),
    loadCategoryRecords(moduleId, categories.instances, permissions, parseInstance),
    loadCategoryRecords(moduleId, categories.files, permissions, parseFileMeta)
  ]);

  return { moduleId, categories, permissions, locations, labels, products, instances, files };
}

/** Loads all chunked payloads from `photo-chunks` keyed by fileId. */
export async function loadChunkedMediaCategory(
  moduleId: number,
  categoryId: number | undefined,
  permissions: CustomModulePermissions
): Promise<Map<string, string>> {
  if (!categoryId || !getCategoryPermissions(permissions, categoryId).canView) return new Map();
  const raw = await list<StoredValue>(`/custommodules/${moduleId}/customdatacategories/${categoryId}/customdatavalues`);
  const grouped = new Map<string, Array<{ index: number; data: string }>>();
  for (const row of raw) {
    const chunk = parseChunk(row);
    if (!chunk) continue;
    const listForFile = grouped.get(chunk.fileId) ?? [];
    listForFile.push({ index: chunk.index, data: chunk.data });
    grouped.set(chunk.fileId, listForFile);
  }
  const result = new Map<string, string>();
  for (const [fileId, chunks] of grouped.entries()) {
    chunks.sort((a, b) => a.index - b.index);
    result.set(fileId, chunks.map(c => c.data).join(''));
  }
  return result;
}

async function saveJsonRecord<T extends { recordId?: number }>(
  moduleId: number,
  categoryId: number,
  entity: T
): Promise<number> {
  const basePath = `/custommodules/${moduleId}/customdatacategories/${categoryId}/customdatavalues`;
  const payload = { ...entity };
  delete payload.recordId;
  const serialized = JSON.stringify(payload);
  if (serialized.length > 10000) {
    throw new Error('Der Datensatz überschreitet das 10.000-Zeichen-Limit von ChurchTools.');
  }
  if (entity.recordId) {
    const updated = await write<StoredValue>(`${basePath}/${entity.recordId}`, 'PUT', {
      dataCategoryId: categoryId,
      value: serialized
    });
    return updated?.id ?? entity.recordId;
  }
  const created = await write<StoredValue>(basePath, 'POST', {
    dataCategoryId: categoryId,
    value: serialized
  });
  return created.id;
}

async function deleteRecord(moduleId: number, categoryId: number, recordId: number): Promise<void> {
  await write<void>(`/custommodules/${moduleId}/customdatacategories/${categoryId}/customdatavalues/${recordId}`, 'DELETE');
}

export async function saveLocation(moduleId: number, categoryId: number, location: InventoryLocation): Promise<InventoryLocation> {
  const recordId = await saveJsonRecord(moduleId, categoryId, { ...location, schemaVersion: 1 });
  return { ...location, recordId };
}

export async function deleteLocation(moduleId: number, categoryId: number, recordId: number): Promise<void> {
  await deleteRecord(moduleId, categoryId, recordId);
}

export async function saveLabel(moduleId: number, categoryId: number, label: InventoryLabel): Promise<InventoryLabel> {
  const recordId = await saveJsonRecord(moduleId, categoryId, { ...label, schemaVersion: 1 });
  return { ...label, recordId };
}

export async function deleteLabel(moduleId: number, categoryId: number, recordId: number): Promise<void> {
  await deleteRecord(moduleId, categoryId, recordId);
}

export async function saveProduct(moduleId: number, categoryId: number, product: InventoryProduct): Promise<InventoryProduct> {
  const recordId = await saveJsonRecord(moduleId, categoryId, { ...product, schemaVersion: 1 });
  return { ...product, recordId };
}

export async function deleteProduct(moduleId: number, categoryId: number, recordId: number): Promise<void> {
  await deleteRecord(moduleId, categoryId, recordId);
}

export async function saveInstance(moduleId: number, categoryId: number, instance: InventoryInstance): Promise<InventoryInstance> {
  const recordId = await saveJsonRecord(moduleId, categoryId, { ...instance, schemaVersion: 1 });
  return { ...instance, recordId };
}

export async function deleteInstance(moduleId: number, categoryId: number, recordId: number): Promise<void> {
  await deleteRecord(moduleId, categoryId, recordId);
}

/** Stores a product photo across chunked KV entries plus metadata in `files`. */
export async function uploadProductFile(
  moduleId: number,
  categories: Partial<Record<CategoryShorty, number>>,
  input: {
    id: string;
    productId: string;
    kind: 'photo';
    name: string;
    mimeType: string;
    size: number;
    dataUrl: string;
  }
): Promise<InventoryFileMeta> {
  const filesCatId = categories.files;
  const chunkCatId = categories['photo-chunks'];
  if (!filesCatId || !chunkCatId) {
    throw new Error('Die Speicherkategorien für Dateien sind nicht verfügbar.');
  }

  const chunkBasePath = `/custommodules/${moduleId}/customdatacategories/${chunkCatId}/customdatavalues`;
  const parts = splitIntoChunks(input.dataUrl, CHUNK_CHAR_LIMIT);
  const chunkRecordIds: number[] = [];

  try {
    for (const [index, part] of parts.entries()) {
      const payload: ChunkPayload = { schemaVersion: 1, fileId: input.id, index, data: part };
      const created = await write<StoredValue>(chunkBasePath, 'POST', {
        dataCategoryId: chunkCatId,
        value: JSON.stringify(payload)
      });
      chunkRecordIds.push(created.id);
    }

    const meta: InventoryFileMeta = {
      id: input.id,
      productId: input.productId,
      kind: input.kind,
      name: input.name,
      mimeType: input.mimeType,
      size: input.size,
      chunkRecordIds,
      createdAt: new Date().toISOString()
    };
    const recordId = await saveJsonRecord(moduleId, filesCatId, { ...meta, schemaVersion: 1 });
    return { ...meta, recordId };
  } catch (error) {
    for (const chunkId of chunkRecordIds) {
      await deleteRecord(moduleId, chunkCatId, chunkId).catch(() => undefined);
    }
    throw error;
  }
}

/** Deletes a stored photo metadata entry and all of its chunk records. */
export async function deleteProductFile(
  moduleId: number,
  categories: Partial<Record<CategoryShorty, number>>,
  file: InventoryFileMeta
): Promise<void> {
  const chunkCatId = categories['photo-chunks'];
  if (chunkCatId) {
    for (const chunkId of file.chunkRecordIds) {
      await deleteRecord(moduleId, chunkCatId, chunkId).catch(() => undefined);
    }
  }
  if (categories.files && file.recordId) {
    await deleteRecord(moduleId, categories.files, file.recordId);
  }
}
