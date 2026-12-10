import type { LoadedInventory } from '../churchtools';
import type { Asset, InventoryFileMeta } from '../inventory';
import { entries, labels, locations } from './data';
import cableCase from './cable-case.webp';
import microphone from './microphone.webp';
import mixer from './mixer.webp';
import multimeter from './multimeter.webp';
import speaker from './speaker.webp';
import spotlight from './spotlight.webp';

const date = '2025-09-15T12:00:00.000Z';
const images = [
  { assetId: '000-001', name: 'Funkmikrofon.webp', url: microphone },
  { assetId: '000-002', name: 'LED-Spot.webp', url: spotlight },
  { assetId: '000-003', name: 'Kompaktmixer.webp', url: mixer },
  { assetId: '000-004', name: 'Kabelkoffer.webp', url: cableCase },
  { assetId: '000-007', name: 'Lautsprecher.webp', url: speaker },
  { assetId: '000-011', name: 'Multimeter.webp', url: multimeter }
];

export function loadDemoInventory(): LoadedInventory {
  const files: InventoryFileMeta[] = images.map(({ assetId, name, url }) => ({
    id: `photo-${assetId}`, assetId, name, kind: 'photo', mimeType: 'image/webp',
    size: 0, inlineDataUrl: url, chunkRecordIds: [], createdAt: date
  }));
  const filesByAsset = new Map(files.map(file => [file.assetId, file.id]));
  const assets: Asset[] = entries.map(entry => {
    const photoId = filesByAsset.get(entry.id);
    return {
      manufacturer: '', modelNumber: '', purchasePrice: null, purchaseDate: null,
      notes: '', links: [], createdAt: date, updatedAt: date, ...entry,
      totalQuantity: entry.placements.reduce((sum, item) => sum + item.quantity, 0),
      primaryPhotoId: photoId ?? null, fileIds: photoId ? [photoId] : []
    };
  });

  return { moduleId: 0, categories: {}, permissions: { view: true }, locations, labels, assets, files };
}
