export type InstanceStatus = 'active' | 'stored' | 'loaned' | 'defect';

export interface InventoryLocation {
  recordId?: number;
  id: string;
  assetId: string;
  name: string;
  description: string;
  parentId: string | null;
  icon?: string;
}

export interface InventoryLabel {
  recordId?: number;
  id: string;
  name: string;
  color: string;
  description: string;
}

export interface ProductLink {
  label: string;
  url: string;
}

export interface InventoryProduct {
  recordId?: number;
  id: string;
  assetId: string;
  name: string;
  manufacturer: string;
  modelNumber: string;
  totalQuantity?: number;
  purchasePrice: number | null;
  description: string;
  notes: string;
  labelIds: string[];
  links: ProductLink[];
  primaryPhotoId: string | null;
  fileIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface InventoryInstance {
  recordId?: number;
  id: string;
  productId: string;
  locationId: string | null;
  assetId: string;
  quantity: number;
  variant: string;
  serialNumber: string;
  status: InstanceStatus;
  statusNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryFileMeta {
  recordId?: number;
  id: string;
  productId: string;
  kind: 'photo';
  name: string;
  mimeType: string;
  size: number;
  chunkRecordIds: number[];
  inlineDataUrl?: string;
  createdAt: string;
}

export interface LocationTreeNode {
  location: InventoryLocation;
  children: LocationTreeNode[];
  directQuantity: number;
  totalQuantity: number;
  directInstances: number;
  totalInstances: number;
}

export interface ProductSummary {
  product: InventoryProduct;
  instances: InventoryInstance[];
  assignedQuantity: number;
  unassignedQuantity: number;
  totalQuantity: number;
  locationIds: string[];
  hasDefect: boolean;
  hasLoaned: boolean;
}

export const STATUS_LABELS: Record<InstanceStatus, string> = {
  active: 'Aktiv',
  stored: 'Eingelagert',
  loaned: 'Ausgeliehen',
  defect: 'Defekt'
};

export const CHUNK_CHAR_LIMIT = 8800;

/** Builds a hierarchical location tree with aggregated item and quantity counts. */
export function buildLocationTree(
  locations: InventoryLocation[],
  instances: InventoryInstance[]
): LocationTreeNode[] {
  const byId = new Map(locations.map(loc => [loc.id, loc]));
  const childrenMap = new Map<string | null, InventoryLocation[]>();
  for (const loc of locations) {
    const parent = loc.parentId && byId.has(loc.parentId) ? loc.parentId : null;
    const list = childrenMap.get(parent) ?? [];
    list.push(loc);
    childrenMap.set(parent, list);
  }

  const directCountMap = new Map<string, { instances: number; quantity: number }>();
  for (const inst of instances) {
    if (!inst.locationId) continue;
    const entry = directCountMap.get(inst.locationId) ?? { instances: 0, quantity: 0 };
    entry.instances += 1;
    entry.quantity += Math.max(0, inst.quantity || 0);
    directCountMap.set(inst.locationId, entry);
  }

  const sortByName = (a: InventoryLocation, b: InventoryLocation) =>
    a.name.localeCompare(b.name, 'de');

  function buildNode(loc: InventoryLocation, visited: Set<string>): LocationTreeNode {
    const nextVisited = new Set(visited);
    nextVisited.add(loc.id);
    const rawChildren = (childrenMap.get(loc.id) ?? []).filter(child => !nextVisited.has(child.id));
    rawChildren.sort(sortByName);
    const children = rawChildren.map(child => buildNode(child, nextVisited));
    const direct = directCountMap.get(loc.id) ?? { instances: 0, quantity: 0 };
    const totalInstances = direct.instances + children.reduce((sum, c) => sum + c.totalInstances, 0);
    const totalQuantity = direct.quantity + children.reduce((sum, c) => sum + c.totalQuantity, 0);
    return {
      location: loc,
      children,
      directQuantity: direct.quantity,
      totalQuantity,
      directInstances: direct.instances,
      totalInstances
    };
  }

  const roots = [...(childrenMap.get(null) ?? [])].sort(sortByName);
  return roots.map(root => buildNode(root, new Set()));
}

/** Returns a location ID together with all descendant location IDs in the tree. */
export function collectLocationSubtreeIds(
  rootId: string,
  locations: InventoryLocation[]
): Set<string> {
  const result = new Set<string>([rootId]);
  let added = true;
  while (added) {
    added = false;
    for (const loc of locations) {
      if (loc.parentId && result.has(loc.parentId) && !result.has(loc.id)) {
        result.add(loc.id);
        added = true;
      }
    }
  }
  return result;
}

/** Formats the breadcrumb path for a location (e.g., "Großer Saal → Technikecke"). */
export function formatLocationPath(
  locationId: string | null,
  locations: InventoryLocation[]
): string {
  if (!locationId) return 'Ohne Standort';
  const byId = new Map(locations.map(loc => [loc.id, loc]));
  const parts: string[] = [];
  const seen = new Set<string>();
  let current = byId.get(locationId);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    parts.unshift(current.name);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return parts.length ? parts.join(' → ') : 'Ohne Standort';
}

/** Returns total owned stock for a product, respecting unassigned stock when configured. */
export function resolveProductTotalQuantity(
  product: Pick<InventoryProduct, 'totalQuantity'>,
  productInstances: Pick<InventoryInstance, 'quantity'>[]
): { assignedQuantity: number; unassignedQuantity: number; totalQuantity: number } {
  const assignedQuantity = productInstances.reduce((sum, inst) => sum + Math.max(0, inst.quantity || 0), 0);
  const configured =
    typeof product.totalQuantity === 'number' && Number.isFinite(product.totalQuantity) && product.totalQuantity >= 0
      ? Math.round(product.totalQuantity)
      : assignedQuantity;
  const totalQuantity = Math.max(configured, assignedQuantity);
  return {
    assignedQuantity,
    unassignedQuantity: Math.max(0, totalQuantity - assignedQuantity),
    totalQuantity
  };
}

/** Formats an optional EUR purchase price in German locale. */
export function formatPurchasePrice(price: number | null | undefined): string {
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) return '';
  return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(price);
}

/** Computes the next sequential asset ID matching the 000-XXX pattern. */
export function nextAssetId(
  products: Pick<InventoryProduct, 'assetId'>[],
  locations: Pick<InventoryLocation, 'assetId'>[],
  legacyInstances: Pick<InventoryInstance, 'assetId'>[] = []
): string {
  let maxNum = 0;
  for (const item of [...products, ...locations, ...legacyInstances]) {
    const match = /^000-(\d+)$/.exec((item.assetId ?? '').trim());
    if (match) {
      const value = Number(match[1]);
      if (Number.isFinite(value) && value > maxNum) maxNum = value;
    }
  }
  const next = maxNum + 1;
  return `000-${String(next).padStart(3, '0')}`;
}

/** Groups instances under their products and filters by search query, location subtree, label, and status. */
export function filterInventoryProducts(
  products: InventoryProduct[],
  instances: InventoryInstance[],
  locations: InventoryLocation[],
  labels: InventoryLabel[],
  options: {
    query?: string;
    locationId?: string | null;
    labelId?: string | null;
    status?: InstanceStatus | 'all';
  }
): ProductSummary[] {
  const query = (options.query ?? '').trim().toLowerCase();
  const allowedLocations = options.locationId
    ? collectLocationSubtreeIds(options.locationId, locations)
    : null;
  const locationNameMap = new Map(locations.map(l => [l.id, formatLocationPath(l.id, locations).toLowerCase()]));
  const labelNameMap = new Map(labels.map(l => [l.id, l.name.toLowerCase()]));

  const instancesByProduct = new Map<string, InventoryInstance[]>();
  for (const inst of instances) {
    const list = instancesByProduct.get(inst.productId) ?? [];
    list.push(inst);
    instancesByProduct.set(inst.productId, list);
  }

  const summaries: ProductSummary[] = [];

  for (const product of products) {
    if (options.labelId && !product.labelIds.includes(options.labelId)) continue;

    const allProductInstances = instancesByProduct.get(product.id) ?? [];
    const matchingInstances = allProductInstances.filter(inst => {
      if (allowedLocations && (!inst.locationId || !allowedLocations.has(inst.locationId))) {
        return false;
      }
      if (options.status && options.status !== 'all' && inst.status !== options.status) {
        return false;
      }
      return true;
    });

    const hasLocationOrStatusFilter = Boolean(allowedLocations) || (options.status && options.status !== 'all');
    if (hasLocationOrStatusFilter && matchingInstances.length === 0) continue;

    if (query) {
      const productHaystack = [
        product.assetId,
        product.name,
        product.manufacturer,
        product.modelNumber,
        product.description,
        product.notes,
        ...product.labelIds.map(id => labelNameMap.get(id) ?? ''),
        ...product.links.map(l => `${l.label} ${l.url}`)
      ].join(' ').toLowerCase();

      const instanceHaystack = matchingInstances.map(inst => [
        inst.assetId,
        inst.variant,
        inst.serialNumber,
        inst.statusNote,
        inst.locationId ? (locationNameMap.get(inst.locationId) ?? '') : ''
      ].join(' ')).join(' ').toLowerCase();

      if (!productHaystack.includes(query) && !instanceHaystack.includes(query)) continue;
    }

    const assignedQuantity = matchingInstances.reduce((sum, inst) => sum + Math.max(0, inst.quantity || 0), 0);
    const { unassignedQuantity, totalQuantity: fullProductTotal } = resolveProductTotalQuantity(
      product,
      allProductInstances
    );
    const totalQuantity = hasLocationOrStatusFilter ? assignedQuantity : fullProductTotal;
    const locationIds = [...new Set(matchingInstances.map(i => i.locationId).filter((v): v is string => Boolean(v)))];

    summaries.push({
      product,
      instances: [...matchingInstances].sort((a, b) =>
        formatLocationPath(a.locationId, locations).localeCompare(formatLocationPath(b.locationId, locations), 'de')
      ),
      assignedQuantity,
      unassignedQuantity: hasLocationOrStatusFilter ? 0 : unassignedQuantity,
      totalQuantity,
      locationIds,
      hasDefect: matchingInstances.some(i => i.status === 'defect'),
      hasLoaned: matchingInstances.some(i => i.status === 'loaned')
    });
  }

  return summaries.sort((a, b) => a.product.name.localeCompare(b.product.name, 'de'));
}

/** Splits a string into fixed-size chunks safe for ChurchTools KV value limits. */
export function splitIntoChunks(payload: string, chunkSize = CHUNK_CHAR_LIMIT): string[] {
  if (!payload.length) return [''];
  const chunks: string[] = [];
  for (let i = 0; i < payload.length; i += chunkSize) {
    chunks.push(payload.slice(i, i + chunkSize));
  }
  return chunks;
}

/** Parses a hash route like "#/asset/000-004" or "#/product/<id>" or "?asset=000-004". */
export function parseDeepLink(hash: string, search = ''): { assetId?: string; productId?: string; locationId?: string } {
  const cleanHash = hash.replace(/^#\/?/, '');
  const parts = cleanHash.split('/').filter(Boolean);
  if (parts[0] === 'asset' && parts[1]) return { assetId: decodeURIComponent(parts[1]) };
  if (parts[0] === 'product' && parts[1]) return { productId: decodeURIComponent(parts[1]) };
  if (parts[0] === 'location' && parts[1]) return { locationId: decodeURIComponent(parts[1]) };
  if (search) {
    const params = new URLSearchParams(search);
    const asset = params.get('asset');
    if (asset) return { assetId: asset };
    const product = params.get('product');
    if (product) return { productId: product };
  }
  return {};
}

/** Serializes the inventory into a UTF-8 CSV table with one row per stock instance. */
export function exportInventoryCsv(
  products: InventoryProduct[],
  instances: InventoryInstance[],
  locations: InventoryLocation[],
  labels: InventoryLabel[]
): string {
  const productMap = new Map(products.map(p => [p.id, p]));
  const labelMap = new Map(labels.map(l => [l.id, l.name]));
  const escape = (value: string | number) => {
    const str = String(value ?? '');
    return /[";,\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const header = [
    'Asset-ID',
    'Produkt',
    'Hersteller',
    'Modell',
    'Kaufpreis (EUR)',
    'Anzahl',
    'Standort',
    'Ausführung / Notiz',
    'Status',
    'Status-Hinweis',
    'Seriennummer',
    'Labels',
    'Beschreibung',
    'Links'
  ];
  const rows = [header.join(';')];
  const sorted = [...instances].sort((a, b) => {
    const aAsset = productMap.get(a.productId)?.assetId || a.assetId || '';
    const bAsset = productMap.get(b.productId)?.assetId || b.assetId || '';
    return aAsset.localeCompare(bAsset, 'de');
  });
  for (const inst of sorted) {
    const product = productMap.get(inst.productId);
    if (!product) continue;
    rows.push([
      product.assetId || inst.assetId || '',
      product.name,
      product.manufacturer,
      product.modelNumber,
      typeof product.purchasePrice === 'number' ? product.purchasePrice.toFixed(2).replace('.', ',') : '',
      inst.quantity,
      formatLocationPath(inst.locationId, locations),
      inst.variant,
      STATUS_LABELS[inst.status],
      inst.statusNote,
      inst.serialNumber,
      product.labelIds.map(id => labelMap.get(id) ?? '').filter(Boolean).join(', '),
      product.description,
      product.links.map(l => l.url).join(', ')
    ].map(escape).join(';'));
  }
  return '\uFEFF' + rows.join('\r\n');
}
