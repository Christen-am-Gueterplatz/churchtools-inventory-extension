export interface LabelSheetFormat {
  id: string;
  manufacturer: string;
  templateCode: string;
  name: string;
  fileSlug: string;
  compatibleProducts: readonly string[];
  width: number;
  height: number;
  columns: number;
  rows: number;
  left: number;
  top: number;
  defaultQrSize: number;
}

export const LABEL_FORMATS: readonly LabelSheetFormat[] = [
  { id: 'avery-3657', manufacturer: 'Avery Zweckform', templateCode: '3657', name: 'Avery Zweckform 3657', fileSlug: 'Avery-3657', compatibleProducts: ['3657', '3657-200', '4780', '6126'], width: 48.5, height: 25.4, columns: 4, rows: 10, left: 8, top: 21.5, defaultQrSize: 18 },
  { id: 'avery-3666', manufacturer: 'Avery Zweckform', templateCode: '3666', name: 'Avery Zweckform 3666', fileSlug: 'Avery-3666', compatibleProducts: ['3666', '3666-10', '3666-200'], width: 38, height: 21.2, columns: 5, rows: 13, left: 10, top: 10.7, defaultQrSize: 15 },
  { id: 'avery-3658', manufacturer: 'Avery Zweckform', templateCode: '3658', name: 'Avery Zweckform 3658', fileSlug: 'Avery-3658', compatibleProducts: ['3658', '3658-10', '3658-200'], width: 64.6, height: 33.8, columns: 3, rows: 8, left: 8.1, top: 13.3, defaultQrSize: 24 },
  { id: 'avery-3474', manufacturer: 'Avery Zweckform', templateCode: '3474', name: 'Avery Zweckform 3474', fileSlug: 'Avery-3474', compatibleProducts: ['3474', '3474-10', '3474-200', '6605'], width: 70, height: 37, columns: 3, rows: 8, left: 0, top: 0.5, defaultQrSize: 26 },
  { id: 'avery-3475', manufacturer: 'Avery Zweckform', templateCode: '3475', name: 'Avery Zweckform 3475', fileSlug: 'Avery-3475', compatibleProducts: ['3475', '3475-200', '6602'], width: 70, height: 36, columns: 3, rows: 8, left: 0, top: 4.5, defaultQrSize: 25 },
  { id: 'avery-3659', manufacturer: 'Avery Zweckform', templateCode: '3659', name: 'Avery Zweckform 3659', fileSlug: 'Avery-3659', compatibleProducts: ['3659', '3659-200'], width: 97, height: 42.3, columns: 2, rows: 6, left: 8, top: 21.6, defaultQrSize: 30 }
];

export const DEFAULT_LABEL_FORMAT_ID = 'avery-3657';
export const avery3657 = LABEL_FORMATS[0];
export const labelsPerSheet = avery3657.columns * avery3657.rows;

export function getLabelFormat(formatId?: string): LabelSheetFormat {
  return LABEL_FORMATS.find(format => format.id === formatId) ?? avery3657;
}

/** Finds a label format matching a template code, format ID, or compatible product number. */
export function findLabelFormatByProduct(query: string): LabelSheetFormat | undefined {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return undefined;
  return LABEL_FORMATS.find(
    (format) =>
      format.id.toLowerCase() === normalized ||
      format.templateCode.toLowerCase() === normalized ||
      format.compatibleProducts.some((code) => code.toLowerCase() === normalized),
  );
}
