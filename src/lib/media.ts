/** Formats a byte size into a compact German human-readable label. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
}

/** Reads an arbitrary File object as a base64 data URL. */
export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Die Datei konnte nicht gelesen werden.'));
    };
    reader.onerror = () => reject(new Error('Die Datei konnte nicht gelesen werden.'));
    reader.readAsDataURL(file);
  });
}

/** Compresses a raster image in the browser to fit cleanly in ChurchTools KV storage. */
export async function compressImageToDataUrl(
  file: File,
  maxEdge = 640,
  quality = 0.78
): Promise<{ dataUrl: string; mimeType: string; size: number; thumbnailDataUrl?: string }> {
  const rawUrl = await readFileAsDataUrl(file);
  if (file.type === 'image/svg+xml') {
    return { dataUrl: rawUrl, mimeType: file.type, size: file.size };
  }

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Das Bild konnte nicht verarbeitet werden.'));
    img.src = rawUrl;
  });

  const scale = Math.min(1, maxEdge / Math.max(image.width || 1, image.height || 1));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { dataUrl: rawUrl, mimeType: file.type, size: file.size };
  ctx.drawImage(image, 0, 0, width, height);

  const webp = canvas.toDataURL('image/webp', quality);
  const mimeType = webp.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';
  const candidate = mimeType === 'image/webp' ? webp : canvas.toDataURL('image/jpeg', quality);
  const chosen = candidate.length < rawUrl.length ? candidate : rawUrl;
  const chosenMime = chosen === rawUrl ? (file.type || mimeType) : mimeType;
  const approxBytes = Math.round((chosen.split(',')[1]?.length ?? 0) * 0.75);
  let thumbnailDataUrl: string | undefined;
  // Keep the preview small enough to include in the existing file metadata record.
  for (const edge of [128, 96, 64, 32]) {
    const scale = Math.min(1, edge / Math.max(width, height));
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const thumbnail = canvas.toDataURL(mimeType, 0.6);
    if (thumbnail.length <= 3000) {
      thumbnailDataUrl = thumbnail;
      break;
    }
  }
  return { dataUrl: chosen, mimeType: chosenMime, size: approxBytes, thumbnailDataUrl };
}

/** Triggers a browser download for a text or data URL payload. */
export function triggerDownload(url: string, filename: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
}
