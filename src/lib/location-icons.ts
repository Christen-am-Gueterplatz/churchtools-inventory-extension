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

const OPTION_MAP = new Map(LOCATION_ICON_OPTIONS.map(opt => [opt.id, opt]));

/** Resolves a stored location icon ID to its option metadata, falling back to map-pin. */
export function getLocationIconOption(iconId?: string): LocationIconOption {
  if (iconId) {
    const match = OPTION_MAP.get(iconId);
    if (match) return match;
  }
  return LOCATION_ICON_OPTIONS[0];
}
