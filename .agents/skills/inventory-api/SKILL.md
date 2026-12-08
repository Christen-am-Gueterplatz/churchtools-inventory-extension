---
name: inventory-api
description: >-
  Interact with the ChurchTools Inventory Extension REST API (custom modules KV store):
  read, create, update, and delete locations, labels, assets, file metadata, photo chunks,
  and photo previews using CT_BASE_URL and CT_LOGIN_TOKEN.
---

# ChurchTools Inventory API

Use this skill when reading or mutating inventory data directly against a ChurchTools instance (for migrations, bulk updates, audits, photo uploads, or link updates).

## Credentials & Configuration

Store credentials in a **gitignored** `.env` or `.env.local` file in the repository root (`.gitignore` already ignores `.env` and `.env.*`) or export them in your shell. **Never commit tokens or `.env` files.**

```env
CT_BASE_URL=https://example.church.tools
CT_LOGIN_TOKEN=your-churchtools-login-token
# Optional: override if the module uses a custom shorty instead of "inventar"
CT_MODULE_SHORTY=inventar
```

- Authenticate every request with header `Authorization: Login <CT_LOGIN_TOKEN>` and `Accept: application/json`.
- For JSON writes (`POST`, `PUT`), send `Content-Type: application/json`.

## Module & Category Discovery

1. List custom modules:
   `GET {CT_BASE_URL}/api/custommodules`
   Find the module whose `shorty` matches `CT_MODULE_SHORTY` (default `inventar`) and note its numeric `id` (`moduleId`).
2. List data categories for the module:
   `GET {CT_BASE_URL}/api/custommodules/{moduleId}/customdatacategories`
   Standard category shorties:
   - `locations` — hierarchical locations (`InventoryLocation`)
   - `labels` — colored labels (`InventoryLabel`)
   - `products` — assets (`Asset`, including `links`, `labelIds`, `primaryPhotoId`, `fileIds`, `placements`)
   - `files` — photo metadata (`InventoryFileMeta`)
   - `photo-chunks` — base64 data URL slices (`schemaVersion: 1`, `fileId`, `index`, `data`)
   - `photo-previews` — small `128px` thumbnail data URLs (`fileId`, `dataUrl`)

## Reading & Writing Records

- **Paginate all reads:** Request `GET /api/custommodules/{moduleId}/customdatacategories/{catId}/customdatavalues?page=1&limit=200` and iterate through `meta.pagination.lastPage` if > 1.
- **Record payload:** Each row has `{ id, dataCategoryId, value }`, where `value` is a JSON-encoded string.
- **Create:** `POST /api/custommodules/{moduleId}/customdatacategories/{catId}/customdatavalues` with `{ "dataCategoryId": <catId>, "value": "<json>" }`.
- **Update:** `PUT /api/custommodules/{moduleId}/customdatacategories/{catId}/customdatavalues/{recordId}` with `{ "id": <recordId>, "dataCategoryId": <catId>, "value": "<json>" }`.
- **Delete:** `DELETE /api/custommodules/{moduleId}/customdatacategories/{catId}/customdatavalues/{recordId}`.

## Domain Rules to Preserve

- **Canonical IDs:** Assets and locations share the `000-xxx` number space (e.g. `000-048`). Check both `products` and `locations` before assigning a new ID.
- **Chunking photos:** Split `data:image/webp;base64,...` strings into chunks of at most **8,800 characters** (`CHUNK_CHAR_LIMIT = 8800` in [inventory.ts](src/lib/inventory.ts)), write each chunk to `photo-chunks`, collect their numeric `recordId`s in `chunkRecordIds`, and write metadata to `files`.
- **Links:** Only store valid `http://` or `https://` URLs in `asset.links` (`{ label, url }`).
- **Safe updates:** Always re-read the target `products` record before updating so unrelated fields (`placements`, `notes`, `purchasePrice`, etc.) are preserved.

## Reusable Script

Use [scripts/inventory_api.py](scripts/inventory_api.py) (Python 3 stdlib, auto-loads `.env` / `.env.local`):

```sh
python3 .agents/skills/inventory-api/scripts/inventory_api.py list products
python3 .agents/skills/inventory-api/scripts/inventory_api.py add-link 000-012 "Handbuch" "https://..."
python3 .agents/skills/inventory-api/scripts/inventory_api.py upload-photo 000-012 /tmp/out.webp --preview /tmp/prev.webp
```
