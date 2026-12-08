#!/usr/bin/env node
/**
 * Remove background from a product photo, trim transparent margins, resize to <= 640px WebP,
 * and generate a <= 128px preview WebP.
 *
 * Usage:
 *   node remove_bg.mjs <input-image> <output-webp> [output-preview-webp]
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { removeBackground } from '@imgly/background-removal-node';

const [inputPath, outputPath, previewPath] = process.argv.slice(2);
if (!inputPath || !outputPath) {
  console.error('Usage: node remove_bg.mjs <input-image> <output-webp> [output-preview-webp]');
  process.exit(1);
}

const tmpPng = path.join(os.tmpdir(), `bg-in-${process.pid}.png`);
try {
  const pngBuf = await sharp(inputPath).png().toBuffer();
  fs.writeFileSync(tmpPng, pngBuf);

  const blob = await removeBackground(pathToFileURL(tmpPng).href, {
    model: 'medium',
    output: { format: 'image/png' },
  });
  const cutoutBuf = Buffer.from(await blob.arrayBuffer());

  const mainWebp = await sharp(cutoutBuf)
    .ensureAlpha()
    .trim({ threshold: 10 })
    .resize(620, 620, { fit: 'inside', withoutEnlargement: true })
    .extend({
      top: 10,
      bottom: 10,
      left: 10,
      right: 10,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .webp({ quality: 85, alphaQuality: 90 })
    .toBuffer({ resolveWithObject: true });

  fs.mkdirSync(path.dirname(path.resolve(outputPath)), { recursive: true });
  fs.writeFileSync(outputPath, mainWebp.data);
  console.log(`Main: ${outputPath} (${mainWebp.info.width}x${mainWebp.info.height}, ${mainWebp.data.length} B)`);

  if (previewPath) {
    const prevWebp = await sharp(mainWebp.data)
      .resize(128, 128, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 75, alphaQuality: 85 })
      .toBuffer({ resolveWithObject: true });
    fs.mkdirSync(path.dirname(path.resolve(previewPath)), { recursive: true });
    fs.writeFileSync(previewPath, prevWebp.data);
    console.log(`Preview: ${previewPath} (${prevWebp.info.width}x${prevWebp.info.height}, ${prevWebp.data.length} B)`);
  }
} finally {
  fs.rmSync(tmpPng, { force: true });
}
