import { resolve } from '$app/paths';
import type { jsPDF } from 'jspdf';
import type { create as createQr } from 'qrcode';
import type { Asset } from './inventory';

export interface LabelSheetFormat {
  id: string;
  name: string;
  fileSlug: string;
  width: number;
  height: number;
  columns: number;
  rows: number;
  left: number;
  top: number;
  defaultQrSize: number;
}

export const LABEL_FORMATS: readonly LabelSheetFormat[] = [
  { id: 'avery-3657', name: 'Avery Zweckform 3657', fileSlug: 'Avery-3657', width: 48.5, height: 25.4, columns: 4, rows: 10, left: 8, top: 21.5, defaultQrSize: 18 },
  { id: 'avery-3666', name: 'Avery Zweckform 3666', fileSlug: 'Avery-3666', width: 38, height: 21.2, columns: 5, rows: 13, left: 10, top: 10.7, defaultQrSize: 15 },
  { id: 'avery-3658', name: 'Avery Zweckform 3658', fileSlug: 'Avery-3658', width: 64.6, height: 33.8, columns: 3, rows: 8, left: 8.1, top: 13.3, defaultQrSize: 24 },
  { id: 'avery-3474', name: 'Avery Zweckform 3474', fileSlug: 'Avery-3474', width: 70, height: 37, columns: 3, rows: 8, left: 0, top: 0.5, defaultQrSize: 26 },
  { id: 'avery-3475', name: 'Avery Zweckform 3475', fileSlug: 'Avery-3475', width: 70, height: 36, columns: 3, rows: 8, left: 0, top: 4.5, defaultQrSize: 25 },
  { id: 'avery-3659', name: 'Avery Zweckform 3659', fileSlug: 'Avery-3659', width: 97, height: 42.3, columns: 2, rows: 6, left: 8, top: 21.6, defaultQrSize: 30 }
];

export const DEFAULT_LABEL_FORMAT_ID = 'avery-3657';
export const avery3657 = LABEL_FORMATS[0];
export const labelsPerSheet = avery3657.columns * avery3657.rows;

export function getLabelFormat(formatId?: string): LabelSheetFormat {
  return LABEL_FORMATS.find(format => format.id === formatId) ?? avery3657;
}

type LabelAsset = Pick<Asset, 'id' | 'name'>;
export type LabelEntry = { asset: LabelAsset; copies: number; locationId?: string };
export type LabelOptions = {
  formatId?: string;
  firstSlot: number;
  offsetX: number;
  offsetY: number;
  qrSize: number;
  fontSize: number;
  cutGuides: boolean;
};

export const defaultLabelOptions: LabelOptions = {
  formatId: DEFAULT_LABEL_FORMAT_ID,
  firstSlot: 1,
  offsetX: 0,
  offsetY: 0,
  qrSize: 18,
  fontSize: 8,
  cutGuides: false
};

export function assetUrl(assetId: string): string {
  return new URL(resolve('/asset/[assetId]', { assetId }), window.location.origin).href;
}

function fitText(pdf: jsPDF, text: string, width: number, maxLines: number): string[] {
  const lines: string[] = pdf.splitTextToSize(text, width);
  if (lines.length <= maxLines) return lines;

  lines.length = maxLines;
  let lastLine = lines[maxLines - 1].trimEnd();
  while (lastLine && pdf.getTextWidth(lastLine + '…') > width) {
    lastLine = lastLine.slice(0, -1).trimEnd();
  }
  lines[maxLines - 1] = lastLine + '…';
  return lines;
}

const lineHeightFactor = 1.19;

export function labelPosition(
  slot: number,
  options: Pick<LabelOptions, 'offsetX' | 'offsetY' | 'formatId'>,
  format: LabelSheetFormat = getLabelFormat(options.formatId)
) {
  const { width, height, columns, rows, left, top } = format;
  const perSheet = columns * rows;
  const cell = slot % perSheet;
  return {
    x: left + (cell % columns) * width + options.offsetX,
    y: top + Math.floor(cell / columns) * height + options.offsetY
  };
}

function layoutLabel(
  pdf: jsPDF,
  create: typeof createQr,
  entry: LabelEntry,
  options: LabelOptions,
  format: LabelSheetFormat
) {
  const { asset, locationId } = entry;
  const { width, height } = format;
  const { qrSize, fontSize } = options;
  const url = locationId
    ? new URL(resolve('/standort/[locationId]', { locationId: asset.id }), window.location.origin).href
    : assetUrl(asset.id);
  const { modules: matrix } = create(url, { errorCorrectionLevel: 'M' });
  const moduleSize = qrSize / (matrix.size + 8);
  const qrLeft = 2 + 4 * moduleSize;
  const qrTop = (height - qrSize) / 2 + 4 * moduleSize;
  const modules = [];
  for (let row = 0; row < matrix.size; row++) {
    for (let column = 0; column < matrix.size; column++) {
      if (matrix.get(row, column)) {
        modules.push({ x: qrLeft + column * moduleSize, y: qrTop + row * moduleSize });
      }
    }
  }

  const fontHeight = fontSize * 25.4 / 72;
  const lineHeight = fontHeight * lineHeightFactor;
  const maxLines = Math.floor(matrix.size * moduleSize / lineHeight);
  const textWidth = width - qrSize - 5;
  pdf.setFont('helvetica', 'bold').setFontSize(fontSize);
  const idLines = fitText(pdf, asset.id, textWidth, maxLines - 1);
  pdf.setFont('helvetica', 'normal');
  const nameLines = fitText(pdf, asset.name, textWidth, maxLines - idLines.length);
  return {
    modules, moduleSize, fontHeight, lineHeight, idLines, nameLines,
    textX: qrSize + 3,
    textY: qrTop + fontHeight * (2 - lineHeightFactor)
  };
}

export async function createSheetPreview(entries: LabelEntry[], options: LabelOptions, sheet: number) {
  const [{ jsPDF }, { create }] = await Promise.all([import('jspdf'), import('qrcode')]);
  const format = getLabelFormat(options.formatId);
  const perSheet = format.columns * format.rows;
  const pdf = new jsPDF({ unit: 'mm' });
  const first = sheet * perSheet;
  const end = first + perSheet;
  const labels = [];
  let next = options.firstSlot - 1;
  for (const entry of entries) {
    const { copies } = entry;
    if (next >= end) break;
    const from = Math.max(next, first);
    next += copies;
    const to = Math.min(next, end);
    if (from >= to) continue;

    const label = layoutLabel(pdf, create, entry, options, format);
    const qrPath = label.modules.map(({ x, y }) =>
      `M${x} ${y}h${label.moduleSize}v${label.moduleSize}h-${label.moduleSize}z`
    ).join('');
    for (let slot = from; slot < to; slot++) {
      labels.push({ slot, ...labelPosition(slot, options, format), label, qrPath, asset: entry.asset });
    }
  }
  return labels;
}

async function renderPdf(entries: LabelEntry[], options: LabelOptions, single: boolean): Promise<jsPDF> {
  const [{ jsPDF }, { create }] = await Promise.all([import('jspdf'), import('qrcode')]);
  const format = getLabelFormat(options.formatId);
  const perSheet = format.columns * format.rows;
  const { width, height } = format;
  const pdf = new jsPDF({
    unit: 'mm',
    format: single ? [width, height] : 'a4',
    orientation: single ? 'landscape' : 'portrait',
    compress: true
  });
  pdf.viewerPreferences({ PrintScaling: 'None', Duplex: 'Simplex' });
  pdf.setProperties({ title: single ? 'Inventaretikett' : `Inventaretiketten · ${format.name}` });

  let slot = options.firstSlot - 1;
  let sheet = 0;
  for (const entry of entries) {
    const { copies } = entry;
    if (!copies) continue;
    const label = layoutLabel(pdf, create, entry, options, format);
    for (let copy = 0; copy < copies; copy++, slot++) {
      const nextSheet = Math.floor(slot / perSheet);
      if (nextSheet > sheet) {
        pdf.addPage();
        sheet = nextSheet;
      }
      const { x, y } = single ? { x: 0, y: 0 } : labelPosition(slot, options, format);
      if (options.cutGuides) {
        pdf.setDrawColor(170).setLineWidth(0.15).rect(x, y, width, height);
      }
      pdf.setFillColor('#000000');
      for (const module of label.modules) {
        pdf.rect(x + module.x, y + module.y, label.moduleSize, label.moduleSize, 'F');
      }
      const textOptions = { lineHeightFactor };
      pdf.setFont('helvetica', 'bold').text(label.idLines, x + label.textX, y + label.textY, textOptions);
      pdf.setFont('helvetica', 'normal').text(
        label.nameLines, x + label.textX, y + label.textY + label.idLines.length * label.lineHeight, textOptions
      );
    }
  }
  return pdf;
}

export async function downloadAssetLabel(asset: LabelAsset, locationId?: string): Promise<void> {
  const pdf = await renderPdf([{ asset, copies: 1, locationId }], defaultLabelOptions, true);
  pdf.save(`Inventaretikett-${asset.id.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`);
}

export async function createLabelSheet(entries: LabelEntry[], options: LabelOptions): Promise<Blob> {
  const pdf = await renderPdf(entries, options, false);
  return pdf.output('blob');
}
