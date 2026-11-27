import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildLocationTree,
  collectLocationSubtreeIds,
  exportInventoryCsv,
  filterInventoryAssets,
  formatLocationPath,
  formatPurchaseDate,
  formatPurchasePrice,
  labelContrastColor,
  nextAssetId,
  assetIdError,
  isInventoryLink,
  normalizePurchaseDate,
  parseDeepLink,
  parseScannedInventoryTarget,
  resolveAssetTotalQuantity,
  splitIntoChunks
} from '../src/lib/inventory.ts';
import {
  COMMON_ICON_NODES,
  DEFAULT_LOCATION_ICON,
  getLocationIconOption,
  searchLucideIcons
} from '../src/lib/location-icons.ts';
import type { Asset, InventoryLabel, InventoryLocation } from '../src/lib/inventory.ts';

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

const assets: Asset[] = [
  {
    id: '000-004',
    name: 'Unifi U7 Pro',
    manufacturer: 'Ubiquiti',
    modelNumber: 'U7-Pro',
    totalQuantity: 4,
    purchasePrice: 189.5,
    purchaseDate: '2025-03-14',
    description: 'WLAN Access Point',
    notes: '',
    labelIds: ['net'],
    links: [{ label: 'Produkt', url: 'https://ui.com' }],
    primaryPhotoId: null,
    fileIds: [],
    placements: [
      {
        locationId: 'saal',
        quantity: 2,
        variant: 'Access Points für den Saal',
        serialNumber: '',
        status: 'active',
        statusNote: ''
      },
      {
        locationId: 'keller',
        quantity: 1,
        variant: 'Access Point für den Keller',
        serialNumber: '',
        status: 'defect',
        statusNote: 'Netzteil defekt'
      }
    ],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z'
  },
  {
    id: '000-001',
    name: 'SQ-5',
    manufacturer: 'Allen & Heath',
    modelNumber: '',
    totalQuantity: 1,
    purchasePrice: null,
    purchaseDate: null,
    description: 'Digitalmischpult',
    notes: '',
    labelIds: ['ton'],
    links: [],
    primaryPhotoId: null,
    fileIds: [],
    placements: [
      {
        locationId: 'te',
        quantity: 1,
        variant: '',
        serialNumber: 'SQ5-123',
        status: 'active',
        statusNote: ''
      }
    ],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z'
  }
];

test('buildLocationTree aggregates quantities recursively across descendants', () => {
  const tree = buildLocationTree(locations, assets);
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

test('filterInventoryAssets filters by subtree, label, status, and search query', () => {
  const bySaal = filterInventoryAssets(assets, locations, labels, { locationId: 'saal' });
  assert.equal(bySaal.length, 2);
  const u7InSaal = bySaal.find(s => s.asset.id === '000-004')!;
  assert.equal(u7InSaal.totalQuantity, 2);

  const directlyInSaal = filterInventoryAssets(assets, locations, labels, {
    locationId: 'saal',
    includeSubLocations: false
  });
  assert.deepEqual(directlyInSaal.map(s => [s.asset.id, s.totalQuantity]), [['000-004', 2]]);

  const byDefect = filterInventoryAssets(assets, locations, labels, { status: 'defect' });
  assert.equal(byDefect.length, 1);
  assert.equal(byDefect[0].asset.id, '000-004');
  assert.equal(byDefect[0].placements[0].locationId, 'keller');

  const byAssetQuery = filterInventoryAssets(assets, locations, labels, { query: '000-001' });
  assert.equal(byAssetQuery.length, 1);
  assert.equal(byAssetQuery[0].asset.name, 'SQ-5');

  for (const query of ['Großer Saal → Technikecke', 'GROSSER SAAL › Technikecke']) {
    assert.deepEqual(filterInventoryAssets(assets, locations, labels, { query }).map(({ asset }) => asset.id), ['000-001']);
  }

  const fullU7 = filterInventoryAssets(assets, locations, labels, {}).find(s => s.asset.id === '000-004')!;
  assert.equal(fullU7.totalQuantity, 4);
  assert.equal(fullU7.assignedQuantity, 3);
  assert.equal(fullU7.unassignedQuantity, 1);
  assert.deepEqual(resolveAssetTotalQuantity(assets[0]), {
    assignedQuantity: 3,
    unassignedQuantity: 1,
    totalQuantity: 4
  });
  assert.match(formatPurchasePrice(189.5), /189,50/);
  assert.equal(normalizePurchaseDate('2025-03-14'), '2025-03-14');
  assert.equal(normalizePurchaseDate('2025-02-30'), null);
  assert.equal(formatPurchaseDate('2025-03-14'), '14.03.2025');
  assert.equal(formatPurchaseDate(null), '');
});

test('nextAssetId finds max numeric suffix across assets and locations', () => {
  assert.equal(nextAssetId(assets, locations), '000-046');
  assert.equal(nextAssetId([], []), '000-001');
});

test('assetIdError requires a canonical ID and rejects IDs occupied by assets or locations', () => {
  const occupied = [...assets.map(asset => asset.id), ...locations.map(location => location.assetId)];
  assert.equal(assetIdError('000-047', occupied), null);
  assert.equal(assetIdError('000-1000', occupied), null);
  for (const id of ['', '123', '000-01', '000-0047']) {
    assert.match(assetIdError(id, occupied) ?? '', /Format/);
  }
  for (const id of ['000-004', '000-036']) {
    assert.match(assetIdError(id, occupied) ?? '', /bereits vergeben/);
  }
});

test('splitIntoChunks, parseDeepLink, and exportInventoryCsv behave deterministically', () => {
  assert.deepEqual(splitIntoChunks('abcdef', 2), ['ab', 'cd', 'ef']);
  assert.deepEqual(splitIntoChunks('', 10), ['']);
  assert.deepEqual(parseDeepLink('#/asset/000-034'), { assetId: '000-034' });
  assert.deepEqual(parseDeepLink('', '?asset=000-004'), { assetId: '000-004' });

  const csv = exportInventoryCsv(assets, locations, labels);
  assert.match(csv, /000-004;Unifi U7 Pro;Ubiquiti;U7-Pro;"189,50";14\.03\.2025;4;2;Großer Saal/);
  assert.match(csv, /000-004;Unifi U7 Pro;.*Defekt;Netzteil defekt/);
  assert.match(csv, /000-004;Unifi U7 Pro;.*4;1;Ohne Standort/);
});

test('inventory links accept HTTP(S) and CSV exports formula-like text as text', () => {
  assert.equal(isInventoryLink('https://example.com/manual.pdf'), true);
  assert.equal(isInventoryLink('http://example.com/manual.pdf'), true);
  assert.equal(isInventoryLink('file:///manual.pdf'), false);
  assert.equal(isInventoryLink('/manual.pdf'), false);
  const csv = exportInventoryCsv([{ ...assets[0], name: '=1+1', description: '  +42' }], locations, labels);
  assert.match(csv, /;'=1\+1;/);
  assert.match(csv, /;' {2}\+42(?:;|$)/m);
});

test('getLocationIconOption and searchLucideIcons resolve icons by name', () => {
  assert.equal(getLocationIconOption('warehouse').id, 'warehouse');
  assert.equal(getLocationIconOption('projector').id, 'projector');
  assert.equal(getLocationIconOption(undefined).id, DEFAULT_LOCATION_ICON);

  const byExact = searchLucideIcons(COMMON_ICON_NODES, 'wifi');
  assert.equal(byExact[0], 'wifi');
});

test('labelContrastColor picks readable foreground text for dark and light label colors', () => {
  assert.equal(labelContrastColor('#1d4ed8'), '#ffffff');
  assert.equal(labelContrastColor('#000000'), '#ffffff');
  assert.equal(labelContrastColor('#facc15'), '#111827');
  assert.equal(labelContrastColor('#22c55e'), '#111827');
  assert.equal(labelContrastColor('#fff'), '#111827');
});

test('parseScannedInventoryTarget extracts asset, standort, and canonical IDs', () => {
  assert.deepEqual(
    parseScannedInventoryTarget('https://guepla4.church.tools/ccm/cagt-inventar/asset/000-004/'),
    { assetId: '000-004' }
  );
  assert.deepEqual(
    parseScannedInventoryTarget('https://guepla4.church.tools/ccm/cagt-inventar/standort/000-037/'),
    { locationId: '000-037' }
  );
  assert.deepEqual(parseScannedInventoryTarget('000-011'), { id: '000-011' });
  assert.deepEqual(parseScannedInventoryTarget('https://example.com/other'), {});
});
