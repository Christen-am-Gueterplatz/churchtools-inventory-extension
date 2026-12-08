---
name: device-docs-nextcloud
description: >-
  Find official device manuals and datasheets, upload them to Nextcloud via WebDAV,
  create a public read-only share link, and attach the link to the asset via the Inventory API.
  Only relevant if your church uses Nextcloud; otherwise adapt the upload step to your cloud provider.
---

# Device Documentation to Nextcloud

Use this skill to locate missing PDF manuals/datasheets for inventory assets, store them in Nextcloud, and link them on the asset in ChurchTools.

> **Note:** Nextcloud is only relevant if your church or organization uses Nextcloud. If you use a different cloud storage provider (e.g. Google Drive, OneDrive, SharePoint, or ChurchTools Wiki), adapt the upload and share-link step to that provider and keep the resulting `https://` link in `asset.links`.

## Credentials & Configuration

Store all credentials in a **gitignored** `.env` or `.env.local` file in the repository root (never commit secrets):

```env
CT_BASE_URL=https://example.church.tools
CT_LOGIN_TOKEN=your-churchtools-login-token

NEXTCLOUD_URL=https://cloud.example.org
NEXTCLOUD_USER=inventory-bot
NEXTCLOUD_APP_PASSWORD=your-nextcloud-app-password
NEXTCLOUD_TARGET_DIR=Technik/Handbuecher
```

Use a dedicated Nextcloud **App Password** (created under Nextcloud Security settings) rather than a main user password.

## Workflow

1. **Identify target assets:** Load `products` via the `inventory-api` skill and list assets missing a manual link (using `manufacturer`, `modelNumber`, and `name`).
2. **Find & verify the PDF:**
   - Search for the official manufacturer manual or datasheet matching the exact `manufacturer` and `modelNumber`.
   - Download the PDF to a temporary directory and verify that it starts with `%PDF-` and actually describes the exact model (not a generic catalog or wrong variant).
   - Name the file cleanly, e.g. `<assetId>_<manufacturer>-<modelNumber>.pdf` (sanitized ASCII/slug).
3. **Upload to Nextcloud (WebDAV):**
   - Ensure the target directory exists (`MKCOL {NEXTCLOUD_URL}/remote.php/dav/files/{NEXTCLOUD_USER}/{NEXTCLOUD_TARGET_DIR}`).
   - Upload with `PUT {NEXTCLOUD_URL}/remote.php/dav/files/{NEXTCLOUD_USER}/{NEXTCLOUD_TARGET_DIR}/{filename}` using HTTP Basic Auth (`NEXTCLOUD_USER:NEXTCLOUD_APP_PASSWORD`).
4. **Create public read-only share link (OCS API):**
   - `POST {NEXTCLOUD_URL}/ocs/v2.php/apps/files_sharing/api/v1/shares`
   - Headers: `OCS-APIRequest: true`, `Accept: application/json`, Basic Auth.
   - Form/JSON body: `path=/{NEXTCLOUD_TARGET_DIR}/{filename}`, `shareType=3` (public link), `permissions=1` (read-only).
   - Read `ocs.data.url` from the response.
5. **Attach link to the asset:**
   - Update the asset's `links` array via `PUT` on `products` (preserving all existing links and fields), adding `{ "label": "Handbuch", "url": "<share-url>" }`.
