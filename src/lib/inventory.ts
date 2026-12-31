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
  icon?: string;
}

export interface ProductLink {
  label: string;
  url: string;
}

export interface AssetPlacement {
  locationId: string | null;
  quantity: number;
  variant: string;
  serialNumber: string;
  status: InstanceStatus;
  statusNote: string;
}

export interface Asset {
  recordId?: number;
  id: string;
  name: string;
  manufacturer: string;
  modelNumber: string;
  totalQuantity: number;
  purchasePrice: number | null;
  inStockSince: string | null;
  description: string;
  notes: string;
  labelIds: string[];
  links: ProductLink[];
  primaryPhotoId: string | null;
  fileIds: string[];
  placements: AssetPlacement[];
  createdAt: string;
  updatedAt: string;
}

export interface InventoryFileMeta {
  recordId?: number;
  id: string;
  assetId: string;
  kind: 'photo';
  name: string;
  mimeType: string;
  size: number;
  chunkRecordIds: number[];
  inlineDataUrl?: string;
  thumbnailRecordId?: number;
  createdAt: string;
}

export interface LocationTreeNode {
  location: InventoryLocation;
  children: LocationTreeNode[];
  directQuantity: number;
  totalQuantity: number;
  directAssets: number;
  totalAssets: number;
}

export interface AssetSummary {
  asset: Asset;
  placements: AssetPlacement[];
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
export const INVENTORY_PAGE_SIZE = 24;

/** Builds a hierarchical location tree with aggregated asset and quantity counts. */
export function buildLocationTree(
  locations: InventoryLocation[],
  assets: Pick<Asset, 'placements'>[]
): LocationTreeNode[] {
  const byId = new Map(locations.map(loc => [loc.id, loc]));
  const childrenMap = new Map<string | null, InventoryLocation[]>();
  for (const loc of locations) {
    const parent = loc.parentId && byId.has(loc.parentId) ? loc.parentId : null;
    const list = childrenMap.get(parent) ?? [];
    list.push(loc);
    childrenMap.set(parent, list);
  }

  const directCountMap = new Map<string, { placements: number; quantity: number }>();
  for (const asset of assets) {
    for (const placement of asset.placements) {
      if (!placement.locationId) continue;
      const entry = directCountMap.get(placement.locationId) ?? { placements: 0, quantity: 0 };
      entry.placements += 1;
      entry.quantity += Math.max(0, placement.quantity || 0);
      directCountMap.set(placement.locationId, entry);
    }
  }

  const sortByName = (a: InventoryLocation, b: InventoryLocation) =>
    a.name.localeCompare(b.name, 'de');

  function buildNode(loc: InventoryLocation, visited: Set<string>): LocationTreeNode {
    const nextVisited = new Set(visited);
    nextVisited.add(loc.id);
    const rawChildren = (childrenMap.get(loc.id) ?? []).filter(child => !nextVisited.has(child.id));
    rawChildren.sort(sortByName);
    const children = rawChildren.map(child => buildNode(child, nextVisited));
    const direct = directCountMap.get(loc.id) ?? { placements: 0, quantity: 0 };
    const totalAssets = direct.placements + children.reduce((sum, c) => sum + c.totalAssets, 0);
    const totalQuantity = direct.quantity + children.reduce((sum, c) => sum + c.totalQuantity, 0);
    return {
      location: loc,
      children,
      directQuantity: direct.quantity,
      totalQuantity,
      directAssets: direct.placements,
      totalAssets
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
export function locationPathParts(locationId: string | null, locations: InventoryLocation[]): string[] {
  if (!locationId) return [];
  const byId = new Map(locations.map(loc => [loc.id, loc]));
  const parts: string[] = [];
  const seen = new Set<string>();
  let current = byId.get(locationId);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    parts.unshift(current.name);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return parts;
}

export function formatLocationPath(locationId: string | null, locations: InventoryLocation[], separator = ' → '): string {
  return locationPathParts(locationId, locations).join(separator) || 'Ohne Standort';
}

/** Returns total owned stock for an asset, respecting unassigned stock when configured. */
export function resolveAssetTotalQuantity(
  asset: Pick<Asset, 'totalQuantity' | 'placements'>
): { assignedQuantity: number; unassignedQuantity: number; totalQuantity: number } {
  const assignedQuantity = asset.placements.reduce((sum, p) => sum + Math.max(0, p.quantity || 0), 0);
  const configured =
    typeof asset.totalQuantity === 'number' && Number.isFinite(asset.totalQuantity) && asset.totalQuantity >= 0
      ? Math.round(asset.totalQuantity)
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

/** Validates and normalizes an optional ISO calendar date string (YYYY-MM-DD). */
export function normalizeInStockSince(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }
  return trimmed;
}

/** Formats an optional ISO in-stock-since date (YYYY-MM-DD) in German locale (DD.MM.YYYY). */
export function formatInStockSince(dateStr: string | null | undefined): string {
  const normalized = normalizeInStockSince(dateStr);
  if (!normalized) return '';
  const [year, month, day] = normalized.split('-');
  return `${day}.${month}.${year}`;
}

export const ASSET_ID_PATTERN = '000-(?:[0-9]{3}|[1-9][0-9]{3,})';
const assetIdPattern = new RegExp(`^${ASSET_ID_PATTERN}$`);

export function assetIdError(id: string, occupiedIds: Iterable<string>): string | null {
  if (!assetIdPattern.test(id)) return 'Bitte gib eine Asset-ID im Format 000-048 ein.';
  for (const occupiedId of occupiedIds) {
    if (id === occupiedId) return `Die Asset-ID „${id}“ ist bereits vergeben.`;
  }
  return null;
}

/** Computes the next sequential asset ID matching the 000-XXX pattern. */
export function nextAssetId(
  assets: Pick<Asset, 'id'>[],
  locations: Pick<InventoryLocation, 'assetId'>[]
): string {
  let maxNum = 0;
  for (const candidate of [...assets.map(a => a.id), ...locations.map(l => l.assetId)]) {
    const match = /^000-(\d+)$/.exec((candidate ?? '').trim());
    if (match) {
      const value = Number(match[1]);
      if (Number.isFinite(value) && value > maxNum) maxNum = value;
    }
  }
  const next = maxNum + 1;
  return `000-${String(next).padStart(3, '0')}`;
}

/** Normalizes names and displayed location paths for case-insensitive search. */
export function normalizeInventorySearch(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replaceAll('ß', 'ss').replace(/\s*[→›]\s*/gu, ' › ').replace(/\s+/gu, ' ').trim();
}

/** Filters assets by search query, location subtree, label, and status. */
export function filterInventoryAssets(
  assets: Asset[],
  locations: InventoryLocation[],
  labels: InventoryLabel[],
  options: {
    query?: string;
    locationId?: string | null;
    includeSubLocations?: boolean;
    labelId?: string | null;
    status?: InstanceStatus | 'all';
  }
): AssetSummary[] {
  const query = normalizeInventorySearch(options.query ?? '');
  const allowedLocations = options.locationId
    ? options.includeSubLocations === false
      ? new Set([options.locationId])
      : collectLocationSubtreeIds(options.locationId, locations)
    : null;
  const locationNameMap = new Map(locations.map(l => [l.id, formatLocationPath(l.id, locations)]));
  const labelNameMap = new Map(labels.map(l => [l.id, l.name]));

  const summaries: AssetSummary[] = [];

  for (const asset of assets) {
    if (options.labelId && !asset.labelIds.includes(options.labelId)) continue;

    const matchingPlacements = asset.placements.filter(placement => {
      if (allowedLocations && (!placement.locationId || !allowedLocations.has(placement.locationId))) {
        return false;
      }
      if (options.status && options.status !== 'all' && placement.status !== options.status) {
        return false;
      }
      return true;
    });

    const hasLocationOrStatusFilter = Boolean(allowedLocations) || (options.status && options.status !== 'all');
    if (hasLocationOrStatusFilter && matchingPlacements.length === 0) continue;

    if (query) {
      const assetHaystack = [
        asset.id,
        asset.name,
        asset.manufacturer,
        asset.modelNumber,
        asset.description,
        asset.notes,
        ...asset.labelIds.map(id => labelNameMap.get(id) ?? ''),
        ...asset.links.map(l => `${l.label} ${l.url}`)
      ].join(' ');

      const placementHaystack = matchingPlacements.map(placement => [
        placement.variant,
        placement.serialNumber,
        placement.statusNote,
        placement.locationId ? (locationNameMap.get(placement.locationId) ?? '') : ''
      ].join(' ')).join(' ');

      if (!normalizeInventorySearch(assetHaystack).includes(query) && !normalizeInventorySearch(placementHaystack).includes(query)) continue;
    }

    const assignedQuantity = matchingPlacements.reduce((sum, p) => sum + Math.max(0, p.quantity || 0), 0);
    const { unassignedQuantity, totalQuantity: fullTotal } = resolveAssetTotalQuantity(asset);
    const totalQuantity = hasLocationOrStatusFilter ? assignedQuantity : fullTotal;
    const locationIds = [...new Set(matchingPlacements.map(p => p.locationId).filter((v): v is string => Boolean(v)))];

    summaries.push({
      asset,
      placements: [...matchingPlacements].sort((a, b) =>
        formatLocationPath(a.locationId, locations).localeCompare(formatLocationPath(b.locationId, locations), 'de')
      ),
      assignedQuantity,
      unassignedQuantity: hasLocationOrStatusFilter ? 0 : unassignedQuantity,
      totalQuantity,
      locationIds,
      hasDefect: matchingPlacements.some(p => p.status === 'defect'),
      hasLoaned: matchingPlacements.some(p => p.status === 'loaned')
    });
  }

  return summaries.sort((a, b) => a.asset.name.localeCompare(b.asset.name, 'de'));
}

export type AssetSortField = 'name' | 'id' | 'quantity' | 'date';
export type AssetSortOrder = `${AssetSortField}-${'asc' | 'desc'}`;

const assetIdCollator = new Intl.Collator('de', { numeric: true });

export function sortAssetSummaries(summaries: AssetSummary[], order: AssetSortOrder): AssetSummary[] {
  const [field, direction] = order.split('-');
  const multiplier = direction === 'desc' ? -1 : 1;
  return summaries.toSorted((a, b) => {
    let comparison: number;
    switch (field) {
      case 'id':
        comparison = assetIdCollator.compare(a.asset.id, b.asset.id);
        break;
      case 'quantity':
        comparison = a.totalQuantity - b.totalQuantity;
        break;
      case 'date': {
        const dateA = a.asset.inStockSince;
        const dateB = b.asset.inStockSince;
        if (Boolean(dateA) !== Boolean(dateB)) return dateA ? -1 : 1;
        comparison = (dateA ?? '').localeCompare(dateB ?? '');
        break;
      }
      default:
        comparison = a.asset.name.localeCompare(b.asset.name, 'de');
    }
    return comparison * multiplier || assetIdCollator.compare(a.asset.id, b.asset.id);
  });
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

/** Parses a hash route like "#/asset/000-004" or "?asset=000-004". */
export function parseDeepLink(hash: string, search = ''): { assetId?: string; locationId?: string } {
  const cleanHash = hash.replace(/^#\/?/, '');
  const parts = cleanHash.split('/').filter(Boolean);
  if ((parts[0] === 'asset' || parts[0] === 'product') && parts[1]) {
    return { assetId: decodeURIComponent(parts[1]) };
  }
  if (parts[0] === 'location' && parts[1]) return { locationId: decodeURIComponent(parts[1]) };
  if (search) {
    const params = new URLSearchParams(search);
    const asset = params.get('asset') ?? params.get('product');
    if (asset) return { assetId: asset };
  }
  return {};
}

/** Extracts an asset or location target from a scanned QR code URL or canonical ID. */
export function parseScannedInventoryTarget(raw: string): { assetId?: string; locationId?: string; id?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return {};
  if (assetIdPattern.test(trimmed)) {
    return { id: trimmed };
  }
  try {
    const url = new URL(trimmed);
    const segments = url.pathname.split('/').filter(Boolean);
    for (let i = 0; i < segments.length - 1; i++) {
      const seg = segments[i];
      const next = decodeURIComponent(segments[i + 1]);
      if ((seg === 'asset' || seg === 'product') && next) return { assetId: next };
      if ((seg === 'standort' || seg === 'location') && next) return { locationId: next };
    }
    return parseDeepLink(url.hash, url.search);
  } catch {
    return {};
  }
}

export function isInventoryLink(url: string): boolean {
  try {
    return ['https:', 'http:'].includes(new URL(url).protocol);
  } catch {
    return false;
  }
}

/** Serializes the inventory into a UTF-8 CSV table with one row per asset placement. */
export function exportInventoryCsv(
  assets: Asset[],
  locations: InventoryLocation[],
  labels: InventoryLabel[]
): string {
  const labelMap = new Map(labels.map(l => [l.id, l.name]));
  const escape = (value: string | number) => {
    const raw = String(value ?? '');
    const str = typeof value === 'string' && (/^\s*[=+@-]/u.test(raw) || /^[\t\r\n]/u.test(raw))
      ? "'" + raw
      : raw;
    return /[";,\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const header = [
    'Asset-ID',
    'Name',
    'Hersteller',
    'Modell',
    'Kaufpreis (EUR)',
    'Im Bestand seit',
    'Gesamtanzahl',
    'Anzahl am Standort',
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
  const sorted = [...assets].sort((a, b) => a.id.localeCompare(b.id, 'de'));
  for (const asset of sorted) {
    const totals = resolveAssetTotalQuantity(asset);
    const price = typeof asset.purchasePrice === 'number' ? asset.purchasePrice.toFixed(2).replace('.', ',') : '';
    const inStockSince = formatInStockSince(asset.inStockSince);
    const assetLabels = asset.labelIds.map(id => labelMap.get(id) ?? '').filter(Boolean).join(', ');
    const assetLinks = asset.links.map(l => l.url).join(', ');

    const entries: AssetPlacement[] = asset.placements.length
      ? asset.placements
      : [{ locationId: null, quantity: totals.totalQuantity, variant: '', serialNumber: '', status: 'active', statusNote: '' }];

    for (const placement of entries) {
      rows.push([
        asset.id,
        asset.name,
        asset.manufacturer,
        asset.modelNumber,
        price,
        inStockSince,
        totals.totalQuantity,
        placement.quantity,
        formatLocationPath(placement.locationId, locations),
        placement.variant,
        STATUS_LABELS[placement.status],
        placement.statusNote,
        placement.serialNumber,
        assetLabels,
        asset.description,
        assetLinks
      ].map(escape).join(';'));
    }

    if (asset.placements.length && totals.unassignedQuantity > 0) {
      rows.push([
        asset.id,
        asset.name,
        asset.manufacturer,
        asset.modelNumber,
        price,
        inStockSince,
        totals.totalQuantity,
        totals.unassignedQuantity,
        'Ohne Standort',
        '',
        STATUS_LABELS.stored,
        '',
        '',
        assetLabels,
        asset.description,
        assetLinks
      ].map(escape).join(';'));
    }
  }
  return '\uFEFF' + rows.join('\r\n');
}

/** Pick dark or white foreground text for a solid hex background color. */
export function labelContrastColor(hex: string): '#111827' | '#ffffff' {
  const clean = hex.trim().replace(/^#/, '');
  const full = clean.length === 3
    ? clean.split('').map(c => c + c).join('')
    : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return '#111827';
  const toLin = (byte: number): number => {
    const c = byte / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const r = toLin(parseInt(full.slice(0, 2), 16));
  const g = toLin(parseInt(full.slice(2, 4), 16));
  const b = toLin(parseInt(full.slice(4, 6), 16));
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.22 ? '#111827' : '#ffffff';
}
