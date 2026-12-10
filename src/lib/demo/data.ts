import type { Asset, AssetPlacement, InventoryLabel, InventoryLocation } from '../inventory';

export const locations: InventoryLocation[] = [
  { id: 'hall', assetId: '000-101', name: 'Veranstaltungssaal', description: 'Saal für Proben und Veranstaltungen.', parentId: null, icon: 'users' },
  { id: 'stage', assetId: '000-102', name: 'Bühne', description: 'Fest aufgebautes Material.', parentId: 'hall', icon: 'mic' },
  { id: 'desk', assetId: '000-103', name: 'Regie', description: 'Steuerung für Ton und Bild.', parentId: 'hall', icon: 'sliders-horizontal' },
  { id: 'store', assetId: '000-104', name: 'Materiallager', description: 'Lager für mobile Ausrüstung.', parentId: null, icon: 'warehouse' },
  { id: 'rack', assetId: '000-105', name: 'Ausleihregal', description: 'Material zur Ausleihe.', parentId: 'store', icon: 'archive' },
  { id: 'workshop', assetId: '000-106', name: 'Werkstatt', description: 'Werkzeug und Geräte zur Wartung.', parentId: null, icon: 'wrench' }
];

export const labels: InventoryLabel[] = [
  { id: 'audio', name: 'Audio', color: '#008577', description: 'Mikrofone, Mischpulte und Zubehör.', icon: 'volume-2' },
  { id: 'light', name: 'Beleuchtung', color: '#b45309', description: 'Scheinwerfer und Lichtzubehör.', icon: 'lightbulb' },
  { id: 'event', name: 'Veranstaltung', color: '#1d6094', description: 'Mobile Ausstattung für Veranstaltungen.', icon: 'calendar' },
  { id: 'tools', name: 'Werkzeug', color: '#7c3aed', description: 'Werkstatt- und Montagematerial.', icon: 'wrench' }
];

function placement(locationId: string, quantity: number, status: AssetPlacement['status'], variant = ''): AssetPlacement {
  return { locationId, quantity, status, variant, serialNumber: '', statusNote: '' };
}

type DemoAsset = Pick<Asset, 'id' | 'name' | 'description' | 'labelIds' | 'placements'> &
  Partial<Pick<Asset, 'manufacturer' | 'modelNumber' | 'purchasePrice' | 'purchaseDate'>>;

export const entries: DemoAsset[] = [
  { id: '000-001', name: 'Auralis Funkmikrofon', manufacturer: 'Auralis', modelNumber: 'FM-20', description: 'Kabelloses Handmikrofon für Moderation und Sprachbeiträge.', labelIds: ['audio', 'event'], placements: [placement('stage', 2, 'active', 'Im Bühnenkoffer'), placement('rack', 1, 'stored', 'Reserve')] },
  { id: '000-002', name: 'Lichtfalter LED-Spot', manufacturer: 'Lichtfalter', modelNumber: 'LS-8', description: 'Kompakter Scheinwerfer mit einstellbarer Farbtemperatur.', labelIds: ['light', 'event'], placements: [placement('stage', 4, 'active')] },
  { id: '000-003', name: 'Tonhain Kompaktmixer', manufacturer: 'Tonhain', modelNumber: 'Mix 6', description: 'Mischpult für Proben und mobile Einsätze.', labelIds: ['audio'], placements: [placement('desk', 1, 'active'), placement('rack', 1, 'stored')] },
  { id: '000-004', name: 'Kabelkoffer Signal', description: 'Sortierter Satz Signalkabel für Auf- und Abbau.', labelIds: ['audio', 'event'], placements: [placement('rack', 2, 'stored')] },
  { id: '000-005', name: 'Montagesatz Feinwerk', description: 'Werkzeugset für die Einrichtung kleiner Aufbauten.', labelIds: ['tools'], placements: [placement('workshop', 1, 'active')] },
  { id: '000-006', name: 'Stativ Lichtfalter', description: 'Höhenverstellbares Stativ für kompakte Leuchten.', labelIds: ['light'], placements: [placement('store', 3, 'stored')] },
  { id: '000-007', name: 'Mobiler Lautsprecher', description: 'Akkubetriebener Lautsprecher für Treffen im Freien.', labelIds: ['audio', 'event'], placements: [placement('rack', 1, 'loaned'), placement('store', 1, 'stored')] },
  { id: '000-008', name: 'Faltbare Projektionsleinwand', description: 'Leinwand mit Transporttasche für Filmabende.', labelIds: ['event'], placements: [placement('rack', 1, 'stored')] },
  { id: '000-009', name: 'Kompakte Kabelbrücke', description: 'Deckt Leitungen in Laufwegen ab.', labelIds: ['event'], placements: [placement('stage', 3, 'active'), placement('store', 2, 'stored')] },
  { id: '000-010', name: 'Mobiler Stromverteiler', description: 'Verteiler mit beschädigter Anschlussbuchse. Liegt zur Wartung bereit.', labelIds: ['event', 'tools'], placements: [placement('workshop', 1, 'defect')] },
  { id: '000-011', name: 'Digitales Multimeter', description: 'Messgerät mit Prüfleitungen im Schutzetui.', labelIds: ['tools'], placements: [placement('workshop', 2, 'active')] },
  { id: '000-012', name: 'Lichtsteuerpult', description: 'Steuert die Bühnenbeleuchtung aus der Regie.', labelIds: ['light'], purchasePrice: 189, purchaseDate: '2025-09-10', placements: [placement('desk', 1, 'active')] }
];
