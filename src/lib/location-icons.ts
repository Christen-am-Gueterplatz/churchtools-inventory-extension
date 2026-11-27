export type IconNodeElement = readonly [string, Record<string, string | number>];
export type IconNode = readonly IconNodeElement[];
export type IconCatalog = Record<string, IconNode>;

export interface LocationIconOption {
  id: string;
  label: string;
}

export const DEFAULT_LOCATION_ICON = 'map-pin';

export const LOCATION_ICON_OPTIONS: readonly LocationIconOption[] = [
  { id: 'map-pin', label: 'Standard' },
  { id: 'building-2', label: 'Etage / Gebäude' },
  { id: 'users', label: 'Saal / Raum' },
  { id: 'sliders-horizontal', label: 'Technikecke' },
  { id: 'archive', label: 'Schrank / Rack' },
  { id: 'zap', label: 'Schaltschrank' },
  { id: 'mic', label: 'Pult / Bühne' },
  { id: 'utensils', label: 'Küche' },
  { id: 'baby', label: 'Babyraum' },
  { id: 'shapes', label: 'Schulungsraum' },
  { id: 'warehouse', label: 'Keller / Lager' },
  { id: 'door-open', label: 'Eingang / Flur' },
  { id: 'audio-lines', label: 'Tontechnik' },
  { id: 'video', label: 'Video / Kamera' },
  { id: 'wifi', label: 'Netzwerk' },
  { id: 'briefcase', label: 'Case / Koffer' }
];

export const COMMON_ICON_NODES: IconCatalog = {
  'map-pin': [
    ['path', { d: 'M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0' }],
    ['circle', { cx: '12', cy: '10', r: '3' }]
  ],
  'building-2': [
    ['path', { d: 'M10 12h4' }],
    ['path', { d: 'M10 8h4' }],
    ['path', { d: 'M14 21v-3a2 2 0 0 0-4 0v3' }],
    ['path', { d: 'M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2' }],
    ['path', { d: 'M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16' }]
  ],
  users: [
    ['path', { d: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2' }],
    ['path', { d: 'M16 3.128a4 4 0 0 1 0 7.744' }],
    ['path', { d: 'M22 21v-2a4 4 0 0 0-3-3.87' }],
    ['circle', { cx: '9', cy: '7', r: '4' }]
  ],
  'sliders-horizontal': [
    ['path', { d: 'M10 5H3' }],
    ['path', { d: 'M12 19H3' }],
    ['path', { d: 'M14 3v4' }],
    ['path', { d: 'M16 17v4' }],
    ['path', { d: 'M21 12h-9' }],
    ['path', { d: 'M21 19h-5' }],
    ['path', { d: 'M21 5h-7' }],
    ['path', { d: 'M8 10v4' }],
    ['path', { d: 'M8 12H3' }]
  ],
  archive: [
    ['rect', { width: '20', height: '5', x: '2', y: '3', rx: '1' }],
    ['path', { d: 'M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8' }],
    ['path', { d: 'M10 12h4' }]
  ],
  zap: [
    ['path', { d: 'M15.914 4a1.5 1.5 0 00-2.474-1.561l-9 9A1.5 1.5 0 005.5 14h4.002a.5.5 0 01.471.666L8.086 20a1.5 1.5 0 002.475 1.56l9-9A1.5 1.5 0 0018.5 10h-3.997a.5.5 0 01-.472-.667z' }]
  ],
  mic: [
    ['path', { d: 'M12 19v3' }],
    ['path', { d: 'M19 10v2a7 7 0 0 1-14 0v-2' }],
    ['rect', { x: '9', y: '2', width: '6', height: '13', rx: '3' }]
  ],
  utensils: [
    ['path', { d: 'M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2' }],
    ['path', { d: 'M7 2v20' }],
    ['path', { d: 'M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7' }]
  ],
  baby: [
    ['path', { d: 'M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5' }],
    ['path', { d: 'M15 12h.01' }],
    ['path', { d: 'M19.38 6.813A9 9 0 0 1 20.8 10.2a2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1' }],
    ['path', { d: 'M9 12h.01' }]
  ],
  shapes: [
    ['path', { d: 'M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z' }],
    ['rect', { x: '3', y: '14', width: '7', height: '7', rx: '1' }],
    ['circle', { cx: '17.5', cy: '17.5', r: '3.5' }]
  ],
  warehouse: [
    ['path', { d: 'M18 21V10a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v11' }],
    ['path', { d: 'M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 1.132-1.803l7.95-3.974a2 2 0 0 1 1.837 0l7.948 3.974A2 2 0 0 1 22 8z' }],
    ['path', { d: 'M6 13h12' }],
    ['path', { d: 'M6 17h12' }]
  ],
  'door-open': [
    ['path', { d: 'M10 21H2' }],
    ['path', { d: 'M10 3H7a2 2 0 00-2 2v16' }],
    ['path', { d: 'M14 12h.01' }],
    ['path', { d: 'M19 21V5a2 2 0 00-1.675-1.974l-6.163-1.013A1 1 0 0010 3v18a1 1 0 001.124.992z' }],
    ['path', { d: 'M22 21h-3' }]
  ],
  'audio-lines': [
    ['path', { d: 'M2 10v3' }],
    ['path', { d: 'M6 6v11' }],
    ['path', { d: 'M10 3v18' }],
    ['path', { d: 'M14 8v7' }],
    ['path', { d: 'M18 5v13' }],
    ['path', { d: 'M22 10v3' }]
  ],
  video: [
    ['path', { d: 'm16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5' }],
    ['rect', { x: '2', y: '6', width: '14', height: '12', rx: '2' }]
  ],
  wifi: [
    ['path', { d: 'M12 20h.01' }],
    ['path', { d: 'M2 8.82a15 15 0 0 1 20 0' }],
    ['path', { d: 'M5 12.859a10 10 0 0 1 14 0' }],
    ['path', { d: 'M8.5 16.429a5 5 0 0 1 7 0' }]
  ],
  briefcase: [
    ['path', { d: 'M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16' }],
    ['rect', { width: '20', height: '14', x: '2', y: '6', rx: '2' }]
  ]
};

const GERMAN_TO_ENGLISH_TERMS: Record<string, string[]> = {
  schrank: ['archive', 'cabinet', 'box', 'server'],
  keller: ['warehouse', 'box', 'package'],
  lager: ['warehouse', 'package', 'boxes', 'archive'],
  saal: ['users', 'church', 'landmark', 'theater'],
  raum: ['door', 'home', 'building', 'users', 'shapes'],
  etage: ['building', 'layers'],
  gebäude: ['building', 'home', 'landmark'],
  kirche: ['church', 'cross', 'landmark'],
  strom: ['zap', 'plug', 'power', 'battery'],
  schaltschrank: ['zap', 'plug', 'toggle', 'cpu'],
  licht: ['lamp', 'lightbulb', 'sun', 'spotlight'],
  ton: ['audio', 'volume', 'speaker', 'mic', 'music', 'headphones'],
  mikro: ['mic'],
  kamera: ['camera', 'video', 'webcam'],
  bild: ['monitor', 'tv', 'projector', 'screen', 'image'],
  monitor: ['monitor', 'tv'],
  beamer: ['projector', 'cast'],
  küche: ['utensils', 'coffee', 'cup', 'refrigerator'],
  tür: ['door'],
  koffer: ['briefcase', 'luggage'],
  netzwerk: ['wifi', 'router', 'network', 'ethernet', 'globe'],
  wlan: ['wifi', 'router', 'radio'],
  schlüssel: ['key'],
  schloss: ['lock'],
  werkzeug: ['wrench', 'hammer', 'screwdriver'],
  kabel: ['cable', 'plug', 'usb'],
  akku: ['battery'],
  batterie: ['battery'],
  tisch: ['table'],
  stuhl: ['armchair', 'chair'],
  buch: ['book'],
  drucker: ['printer'],
  pult: ['mic', 'lectern', 'presentation']
};

const OPTION_MAP = new Map(LOCATION_ICON_OPTIONS.map(opt => [opt.id, opt]));

let cachedAllIcons: IconCatalog | undefined;
let catalogPromise: Promise<IconCatalog> | undefined;

/** Resolves a stored location icon ID to its curated label if available. */
export function getLocationIconOption(iconId?: string): LocationIconOption {
  if (iconId) {
    const match = OPTION_MAP.get(iconId);
    if (match) return match;
    return { id: iconId, label: iconId };
  }
  return LOCATION_ICON_OPTIONS[0];
}

/** Lazy-loads the full Lucide icon node catalog once and caches it in memory. */
export async function loadAllLucideIcons(): Promise<IconCatalog> {
  if (cachedAllIcons) return cachedAllIcons;
  if (!catalogPromise) {
    catalogPromise = import('./lucide-all.json').then(mod => {
      cachedAllIcons = (mod.default ?? mod) as unknown as IconCatalog;
      return cachedAllIcons;
    });
  }
  return catalogPromise;
}

/** Searches the Lucide icon catalog by icon name and common German keywords. */
export function searchLucideIcons(catalog: IconCatalog, rawQuery: string, limit = 96): string[] {
  const query = rawQuery.trim().toLowerCase();
  const names = Object.keys(catalog);
  if (!query) {
    const featured = LOCATION_ICON_OPTIONS.map(opt => opt.id).filter(id => id in catalog);
    const featuredSet = new Set(featured);
    const rest = names.filter(name => !featuredSet.has(name));
    return [...featured, ...rest].slice(0, limit);
  }

  const extraTerms = Object.entries(GERMAN_TO_ENGLISH_TERMS)
    .filter(([de]) => de.includes(query) || query.includes(de))
    .flatMap(([, en]) => en);

  const terms = [query, ...extraTerms];
  const exact: string[] = [];
  const prefix: string[] = [];
  const partial: string[] = [];

  for (const name of names) {
    if (name === query) {
      exact.push(name);
    } else if (terms.some(term => name.startsWith(term))) {
      prefix.push(name);
    } else if (terms.some(term => name.includes(term))) {
      partial.push(name);
    }
  }

  return [...exact, ...prefix, ...partial].slice(0, limit);
}
