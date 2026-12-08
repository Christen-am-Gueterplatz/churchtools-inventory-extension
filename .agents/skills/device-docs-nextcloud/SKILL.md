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

## Workflow & Quality Verification

1. **Identify target assets:** Load `products` via `inventory-api` and list assets missing a manual link (using `manufacturer`, `modelNumber`, and `name`).
2. **Search only trusted sources:**
   - Prefer **official manufacturer** support/download pages and official distributor datasheets.
   - **Reject** spam/ad-heavy PDF scraper sites, paywalls, or generic lookalike pages.
3. **Verify exact relevance & content before uploading:**
   - Confirm the PDF matches the **exact** `manufacturer` and `modelNumber` (not a predecessor, MkII, different power/channel variant, or unrelated product).
   - Download the PDF to a temporary path and run the verification script **before** uploading:
     ```sh
     python3 .agents/skills/device-docs-nextcloud/scripts/attach_manual.py /tmp/manual.pdf \
       --keyword "<manufacturer>" --keyword "<modelNumber>" --verify-only
     ```
   - Visually/textually spot-check the first pages (e.g. via `pdftotext` or `read_file`) to ensure it is a genuine, readable user manual or technical datasheet (not a 404 HTML page, empty scan, or pure marketing flyer).
   - Name the file cleanly, e.g. `<assetId>_<manufacturer>-<modelNumber>.pdf` (sanitized ASCII/slug).
4. **Upload, share, and attach via script:**
   ```sh
   python3 .agents/skills/device-docs-nextcloud/scripts/attach_manual.py /tmp/manual.pdf \
     --asset-id 000-012 --keyword "<manufacturer>" --keyword "<modelNumber>"
   ```
   This validates the PDF, uploads via WebDAV (`MKCOL` + `PUT`), creates a read-only public share link (`shareType=3`, `permissions=1` via OCS API), and attaches `{ "label": "Handbuch", "url": "<share-url>" }` to `asset.links`.
