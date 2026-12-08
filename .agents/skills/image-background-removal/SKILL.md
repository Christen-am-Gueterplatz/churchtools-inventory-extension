---
name: image-background-removal
description: >-
  Remove backgrounds from inventory asset photos, convert them to compact transparent WebP
  images (max 640px) with 128px preview thumbnails, and upload them via the Inventory API.
---

# Image Background Removal for Asset Photos

Use this skill to isolate product photos on a transparent background, optimize their file size for ChurchTools KV storage, and update the asset photos cleanly.

## Credentials & Configuration

Store ChurchTools credentials in a **gitignored** `.env` or `.env.local` file in the repository root (never commit secrets):

```env
CT_BASE_URL=https://example.church.tools
CT_LOGIN_TOKEN=your-churchtools-login-token
```

## Dependencies

Run the image processing step with Node.js 24 and:
- `@imgly/background-removal-node` (for segmentation / background removal)
- `sharp` (for alpha trimming, resizing, padding, and WebP encoding)

Install them in a temporary or scratch working directory outside the committed app bundle if they are not part of `package.json`.

## Workflow

1. **Export or collect source photos:**
   - Either fetch existing `files` + `photo-chunks` via the `inventory-api` skill and reassemble `data:image/...;base64,...`, or read local source photos.
2. **Remove background & optimize:**
   - Run `removeBackground(fileUrl, { model: 'medium', output: { format: 'image/png' } })`.
   - Trim transparent borders with `sharp`: `.ensureAlpha().trim({ threshold: 10 })`.
   - Resize to fit inside `620x620` (`withoutEnlargement: true`) and add `10px` transparent padding on all sides (resulting in max `640px` edge length, matching the app's compression target).
   - Encode as transparent WebP: `.webp({ quality: 85, alphaQuality: 90 })`.
   - Generate a `128x128` preview WebP (`fit: 'inside'`, `quality: 75`) for `photo-previews`.
3. **Upload & swap records safely:**
   - Split the main `data:image/webp;base64,...` URL into chunks of at most **8,800 characters** and `POST` them to `photo-chunks`.
   - `POST` the `128px` thumbnail to `photo-previews` (`{ fileId, dataUrl }`).
   - `POST` the new `files` metadata record (`id`, `assetId`, `kind: 'photo'`, `name`, `mimeType: 'image/webp'`, `size`, `chunkRecordIds`, `thumbnailRecordId`, `createdAt`).
   - `PUT` the asset in `products` so `primaryPhotoId` and `fileIds` point to the new `fileId`.
   - Only after the new asset reference is saved, `DELETE` the old `files`, `photo-chunks`, and `photo-previews` records.

## Reusable Script

Use [scripts/remove_bg.mjs](scripts/remove_bg.mjs) (requires `@imgly/background-removal-node` and `sharp` in the Node resolution path):

```sh
node .agents/skills/image-background-removal/scripts/remove_bg.mjs /tmp/source.jpg /tmp/out.webp /tmp/prev.webp
python3 .agents/skills/inventory-api/scripts/inventory_api.py upload-photo 000-012 /tmp/out.webp --preview /tmp/prev.webp
```
