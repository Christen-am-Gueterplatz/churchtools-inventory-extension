import { resolve } from '$app/paths';
import type { jsPDF } from 'jspdf';
import type { Asset } from './inventory';

export const avery3657 = { width: 48.5, height: 25.4, columns: 4, rows: 10, left: 8, top: 21.5 };
export const labelsPerSheet = avery3657.columns * avery3657.rows;

type LabelAsset = Pick<Asset, 'id' | 'name'>;
export type LabelEntry = { asset: LabelAsset; copies: number };
export type LabelOptions = {
  firstSlot: number;
  offsetX: number;
  offsetY: number;
  qrSize: number;
  fontSize: number;
  cutGuides: boolean;
};

export const defaultLabelOptions: LabelOptions = {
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

async function renderPdf(entries: LabelEntry[], options: LabelOptions, single: boolean): Promise<jsPDF> {
  const [{ jsPDF }, { create }] = await Promise.all([import('jspdf'), import('qrcode')]);
  const { width, height, columns, left, top } = avery3657;
  const pdf = new jsPDF({
    unit: 'mm',
    format: single ? [width, height] : 'a4',
    orientation: single ? 'landscape' : 'portrait',
    compress: true
  });
  pdf.viewerPreferences({ PrintScaling: 'None', Duplex: 'Simplex' });
  pdf.setProperties({ title: single ? 'Inventaretikett' : 'Inventaretiketten · Avery 3657' });

  let slot = options.firstSlot - 1;
  let sheet = 0;
  const textWidth = width - options.qrSize - 5;
  const lineHeightFactor = 1.19;
  const lineHeight = options.fontSize * 25.4 / 72 * lineHeightFactor;
  const textOptions = { baseline: 'top', lineHeightFactor } as const;
  for (const { asset, copies } of entries) {
    if (!copies) continue;
    const { modules } = create(assetUrl(asset.id), { errorCorrectionLevel: 'M' });
    const moduleSize = options.qrSize / (modules.size + 8);
    const paths = [];
    for (let row = 0; row < modules.size; row++) {
      for (let column = 0; column < modules.size; column++) {
        if (modules.get(row, column)) paths.push({ row: row + 4, column: column + 4 });
      }
    }

    const qrQuietZone = 4 * moduleSize;
    const maxLines = Math.floor((options.qrSize - 2 * qrQuietZone) / lineHeight);
    pdf.setFont('helvetica', 'bold').setFontSize(options.fontSize);
    const idLines = fitText(pdf, asset.id, textWidth, maxLines - 1);
    pdf.setFont('helvetica', 'normal');
    const nameLines = fitText(pdf, asset.name, textWidth, maxLines - idLines.length);

    for (let copy = 0; copy < copies; copy++, slot++) {
      const nextSheet = Math.floor(slot / labelsPerSheet);
      if (nextSheet > sheet) {
        pdf.addPage();
        sheet = nextSheet;
      }
      const cell = slot % labelsPerSheet;
      const x = single ? 0 : left + (cell % columns) * width + options.offsetX;
      const y = single ? 0 : top + Math.floor(cell / columns) * height + options.offsetY;
      if (options.cutGuides) {
        pdf.setDrawColor(170).setLineWidth(0.15).rect(x, y, width, height);
      }
      const qrX = x + 2;
      const qrY = y + (height - options.qrSize) / 2;
      pdf.setFillColor('#000000');
      for (const { row, column } of paths) {
        pdf.rect(qrX + column * moduleSize, qrY + row * moduleSize, moduleSize, moduleSize, 'F');
      }
      const textX = qrX + options.qrSize + 1;
      const textY = qrY + qrQuietZone;
      pdf.setFont('helvetica', 'bold').text(idLines, textX, textY, textOptions);
      pdf.setFont('helvetica', 'normal').text(nameLines, textX, textY + idLines.length * lineHeight, textOptions);
    }
  }
  return pdf;
}

export async function downloadAssetLabel(asset: LabelAsset): Promise<void> {
  const pdf = await renderPdf([{ asset, copies: 1 }], defaultLabelOptions, true);
  pdf.save(`Inventaretikett-${asset.id.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`);
}

export async function createLabelSheet(entries: LabelEntry[], options: LabelOptions): Promise<Blob> {
  const pdf = await renderPdf(entries, options, false);
  return pdf.output('blob');
}
