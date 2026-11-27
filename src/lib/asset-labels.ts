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

    pdf.setFont('helvetica', 'bold').setFontSize(options.fontSize);
    const idLines: string[] = pdf.splitTextToSize(asset.id, textWidth);
    pdf.setFont('helvetica', 'normal');
    const nameLines: string[] = pdf.splitTextToSize(asset.name, textWidth);
    const lineHeight = options.fontSize * 0.42;
    const remainingLines = Math.max(0, Math.floor((height - 4) / lineHeight) - idLines.length);
    if (remainingLines && nameLines.length > remainingLines) {
      nameLines.length = remainingLines;
      let lastLine = nameLines[remainingLines - 1];
      while (lastLine && pdf.getTextWidth(lastLine + '…') > textWidth) lastLine = lastLine.slice(0, -1);
      nameLines[remainingLines - 1] = lastLine.trimEnd() + '…';
    }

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
      const textY = y + 4;
      pdf.setFont('helvetica', 'bold').text(idLines, textX, textY, { lineHeightFactor: 1.19 });
      const visibleName = nameLines.slice(0, remainingLines);
      if (visibleName.length) {
        pdf.setFont('helvetica', 'normal').text(visibleName, textX, textY + idLines.length * lineHeight, { lineHeightFactor: 1.19 });
      }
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
