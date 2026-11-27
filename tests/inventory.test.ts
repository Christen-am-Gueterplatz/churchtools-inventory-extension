import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildLocationTree,
  collectLocationSubtreeIds,
  exportInventoryCsv,
  filterInventoryProducts,
  formatLocationPath,
  formatPurchasePrice,
  nextAssetId,
  parseDeepLink,
  resolveProductTotalQuantity,
  splitIntoChunks
} from '../src/lib/inventory.ts';
import {
  COMMON_ICON_NODES,
  DEFAULT_LOCATION_ICON,
  getLocationIconOption,
  LOCATION_ICON_OPTIONS,
  searchLucideIcons
} from '../src/lib/location-icons.ts';
import type { InventoryInstance, InventoryLabel, InventoryLocation, InventoryProduct } from '../src/lib/inventory.ts';

const locations: InventoryLocation[] = [
  { id: 'saal', assetId: '000-036', name: 'Großer Saal', description: '', parentId: null },
  { id: 'te', assetId: '000-037', name: 'Technikecke', description: '', parentId: 'saal' },
  { id: 'schrank', assetId: '000-045', name: 'Schrank Technikecke', description: '', parentId: 'te' },
  { id: 'keller', assetId: '000-040', name: 'Keller', description: '', parentId: null }
];

const labels: InventoryLabel[] = [
  { id: 'net', name: 'Netzwerk', color: '#075cf2', description: '' },
  { id: 'ton', name: 'Tontechnik', color: '#fe4bc4', description: '' }
];

const products: InventoryProduct[] = [
  {
    id: 'p-u7',
    assetId: '000-004',
    name: 'Unifi U7 Pro',
    manufacturer: 'Ubiquiti',
    modelNumber: 'U7-Pro',
    totalQuantity: 4,
    purchasePrice: 189.5,
    description: 'WLAN Access Point',
    notes: '',
    labelIds: ['net'],
    links: [{ label: 'Produkt', url: 'https://ui.com' }],
    primaryPhotoId: null,
    fileIds: [],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z'
  },
  {
    id: 'p-sq5',
    assetId: '000-001',
    name: 'SQ-5',
    manufacturer: 'Allen & Heath',
    modelNumber: '',
    totalQuantity: 1,
    purchasePrice: null,
    description: 'Digitalmischpult',
    notes: '',
    labelIds: ['ton'],
    links: [],
    primaryPhotoId: null,
    fileIds: [],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z'
  }
];

const instances: InventoryInstance[] = [
  {
    id: 'i-1',
    productId: 'p-u7',
    locationId: 'saal',
    assetId: '000-004',
    quantity: 2,
    variant: 'Access Points für den Saal',
    serialNumber: '',
    status: 'active',
    statusNote: '',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z'
  },
  {
    id: 'i-2',
    productId: 'p-u7',
    locationId: 'keller',
    assetId: '000-047',
    quantity: 1,
    variant: 'Access Point für den Keller',
    serialNumber: '',
    status: 'defect',
    statusNote: 'Netzteil defekt',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z'
  },
  {
    id: 'i-3',
    productId: 'p-sq5',
    locationId: 'te',
    assetId: '000-001',
    quantity: 1,
    variant: '',
    serialNumber: 'SQ5-123',
    status: 'active',
    statusNote: '',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z'
  }
];

test('buildLocationTree aggregates quantities recursively across descendants', () => {
  const tree = buildLocationTree(locations, instances);
  assert.equal(tree.length, 2);
  const saalNode = tree.find(node => node.location.id === 'saal')!;
  assert.equal(saalNode.directQuantity, 2);
  assert.equal(saalNode.totalQuantity, 3);
  assert.equal(saalNode.children[0].location.id, 'te');
  assert.equal(saalNode.children[0].totalQuantity, 1);
});

test('collectLocationSubtreeIds and formatLocationPath handle nested trees and cycles', () => {
  const subtree = collectLocationSubtreeIds('saal', locations);
  assert.deepEqual([...subtree].sort(), ['saal', 'schrank', 'te']);
  assert.equal(formatLocationPath('schrank', locations), 'Großer Saal → Technikecke → Schrank Technikecke');
  assert.equal(formatLocationPath(null, locations), 'Ohne Standort');
});

test('filterInventoryProducts filters by subtree, label, status, and search query', () => {
  const bySaal = filterInventoryProducts(products, instances, locations, labels, { locationId: 'saal' });
  assert.equal(bySaal.length, 2);
  const u7InSaal = bySaal.find(s => s.product.id === 'p-u7')!;
  assert.equal(u7InSaal.totalQuantity, 2);

  const byDefect = filterInventoryProducts(products, instances, locations, labels, { status: 'defect' });
  assert.equal(byDefect.length, 1);
  assert.equal(byDefect[0].instances[0].assetId, '000-047');

  const byAssetQuery = filterInventoryProducts(products, instances, locations, labels, { query: '000-001' });
  assert.equal(byAssetQuery.length, 1);
  assert.equal(byAssetQuery[0].product.name, 'SQ-5');

  const fullU7 = filterInventoryProducts(products, instances, locations, labels, {}).find(s => s.product.id === 'p-u7')!;
  assert.equal(fullU7.totalQuantity, 4);
  assert.equal(fullU7.assignedQuantity, 3);
  assert.equal(fullU7.unassignedQuantity, 1);
  assert.deepEqual(resolveProductTotalQuantity(products[0], [instances[0], instances[1]]), {
    assignedQuantity: 3,
    unassignedQuantity: 1,
    totalQuantity: 4
  });
  assert.match(formatPurchasePrice(189.5), /189,50/);
});

test('nextAssetId finds max numeric suffix across products and locations', () => {
  assert.equal(nextAssetId(products, locations, instances), '000-048');
  assert.equal(nextAssetId(products, locations), '000-046');
  assert.equal(nextAssetId([], []), '000-001');
});

test('splitIntoChunks, parseDeepLink, and exportInventoryCsv behave deterministically', () => {
  assert.deepEqual(splitIntoChunks('abcdef', 2), ['ab', 'cd', 'ef']);
  assert.deepEqual(splitIntoChunks('', 10), ['']);
  assert.deepEqual(parseDeepLink('#/asset/000-034'), { assetId: '000-034' });
  assert.deepEqual(parseDeepLink('', '?asset=000-004'), { assetId: '000-004' });

  const csv = exportInventoryCsv(products, instances, locations, labels);
  assert.match(csv, /000-004;Unifi U7 Pro;Ubiquiti;U7-Pro;"189,50";2;Großer Saal/);
  assert.match(csv, /000-004;Unifi U7 Pro;.*Defekt;Netzteil defekt/);
});

test('getLocationIconOption and searchLucideIcons resolve icons and German keywords', () => {
  assert.equal(LOCATION_ICON_OPTIONS.length >= 12, true);
  assert.equal(getLocationIconOption('warehouse').label, 'Keller / Lager');
  assert.equal(getLocationIconOption('projector').id, 'projector');
  assert.equal(getLocationIconOption(undefined).id, DEFAULT_LOCATION_ICON);

  const byGerman = searchLucideIcons(COMMON_ICON_NODES, 'keller');
  assert.equal(byGerman.includes('warehouse'), true);

  const byExact = searchLucideIcons(COMMON_ICON_NODES, 'wifi');
  assert.equal(byExact[0], 'wifi');
});
