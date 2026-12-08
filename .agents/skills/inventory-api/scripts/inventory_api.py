#!/usr/bin/env python3
"""Reusable ChurchTools Inventory Extension KV-store CLI/client (stdlib only)."""

from __future__ import annotations

import argparse
import base64
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

CHUNK_CHAR_LIMIT = 8800


def load_env_files() -> None:
    """Loads .env and .env.local from the repository root without overriding shell env."""
    for name in (".env", ".env.local"):
        path = Path.cwd() / name
        if not path.is_file():
            continue
        for raw_line in path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = value


class InventoryClient:
    """Minimal REST client for ChurchTools custom-module KV categories."""

    def __init__(self, base_url: str, token: str, shorty: str = "inventar") -> None:
        self.base_url = base_url.rstrip("/")
        self.token = token
        self.shorty = shorty
        self._module_id: int | None = None
        self._categories: dict[str, int] | None = None

    def request(self, path: str, method: str = "GET", payload: Any = None) -> Any:
        url = f"{self.base_url}{path}"
        headers = {
            "Authorization": f"Login {self.token}",
            "Accept": "application/json",
        }
        data = None
        if payload is not None:
            headers["Content-Type"] = "application/json"
            data = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        req = urllib.request.Request(url, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                raw = resp.read().decode("utf-8")
                return json.loads(raw) if raw else None
        except urllib.error.HTTPError as exc:
            body = exc.read().decode("utf-8", errors="replace")
            raise RuntimeError(f"HTTP {exc.code} {method} {path}: {body}") from exc

    @property
    def module_id(self) -> int:
        if self._module_id is None:
            res = self.request("/api/custommodules")
            modules = res.get("data", []) if isinstance(res, dict) else res
            match = next((m for m in modules if m.get("shorty") == self.shorty), None)
            if not match:
                raise RuntimeError(f"Custom module '{self.shorty}' not found.")
            self._module_id = int(match["id"])
        return self._module_id

    @property
    def categories(self) -> dict[str, int]:
        if self._categories is None:
            res = self.request(f"/api/custommodules/{self.module_id}/customdatacategories")
            rows = res.get("data", []) if isinstance(res, dict) else res
            self._categories = {str(r["shorty"]): int(r["id"]) for r in rows}
        return self._categories

    def list_values(self, category: str) -> list[dict[str, Any]]:
        cat_id = self.categories[category]
        all_rows: list[dict[str, Any]] = []
        page = 1
        while True:
            res = self.request(
                f"/api/custommodules/{self.module_id}/customdatacategories/{cat_id}/customdatavalues?page={page}&limit=200"
            )
            rows = res.get("data", []) if isinstance(res, dict) else res
            all_rows.extend(rows)
            last_page = ((res.get("meta") or {}).get("pagination") or {}).get("lastPage", 1) if isinstance(res, dict) else 1
            if page >= int(last_page or 1):
                break
            page += 1
        parsed: list[dict[str, Any]] = []
        for row in all_rows:
            val = json.loads(row["value"]) if isinstance(row.get("value"), str) else row.get("value")
            if isinstance(val, dict):
                val["_recordId"] = row["id"]
            parsed.append(val)
        return parsed

    def create_value(self, category: str, payload: dict[str, Any]) -> dict[str, Any]:
        cat_id = self.categories[category]
        clean = {k: v for k, v in payload.items() if k != "_recordId"}
        res = self.request(
            f"/api/custommodules/{self.module_id}/customdatacategories/{cat_id}/customdatavalues",
            method="POST",
            payload={"dataCategoryId": cat_id, "value": json.dumps(clean, ensure_ascii=False, separators=(",", ":"))},
        )
        return res.get("data", res)

    def update_value(self, category: str, record_id: int, payload: dict[str, Any]) -> dict[str, Any]:
        cat_id = self.categories[category]
        clean = {k: v for k, v in payload.items() if k != "_recordId"}
        res = self.request(
            f"/api/custommodules/{self.module_id}/customdatacategories/{cat_id}/customdatavalues/{record_id}",
            method="PUT",
            payload={
                "id": record_id,
                "dataCategoryId": cat_id,
                "value": json.dumps(clean, ensure_ascii=False, separators=(",", ":")),
            },
        )
        return res.get("data", res)

    def delete_value(self, category: str, record_id: int) -> None:
        cat_id = self.categories[category]
        self.request(
            f"/api/custommodules/{self.module_id}/customdatacategories/{cat_id}/customdatavalues/{record_id}",
            method="DELETE",
        )


def build_client() -> InventoryClient:
    load_env_files()
    base_url = os.environ.get("CT_BASE_URL", "").strip()
    token = os.environ.get("CT_LOGIN_TOKEN", "").strip()
    shorty = os.environ.get("CT_MODULE_SHORTY", "inventar").strip() or "inventar"
    if not base_url or not token:
        raise SystemExit("CT_BASE_URL and CT_LOGIN_TOKEN must be set (in .env/.env.local or environment).")
    return InventoryClient(base_url, token, shorty)


def main() -> None:
    parser = argparse.ArgumentParser(description="ChurchTools Inventory API helper")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_list = sub.add_parser("list", help="List parsed records in a category")
    p_list.add_argument("category", choices=["locations", "labels", "products", "files", "photo-chunks", "photo-previews"])

    p_link = sub.add_parser("add-link", help="Attach or update a link on an asset")
    p_link.add_argument("asset_id")
    p_link.add_argument("label")
    p_link.add_argument("url")

    p_photo = sub.add_parser("upload-photo", help="Upload a WebP photo (+ optional preview) and set as primaryPhotoId")
    p_photo.add_argument("asset_id")
    p_photo.add_argument("webp_path")
    p_photo.add_argument("--preview", help="Optional 128px preview WebP path")

    args = parser.parse_args()
    client = build_client()

    if args.cmd == "list":
        print(json.dumps(client.list_values(args.category), ensure_ascii=False, indent=2))
        return

    if args.cmd == "add-link":
        products = client.list_values("products")
        asset = next((a for a in products if a.get("id") == args.asset_id), None)
        if not asset:
            raise SystemExit(f"Asset {args.asset_id} not found.")
        links = [lnk for lnk in asset.get("links", []) if lnk.get("url") != args.url]
        links.append({"label": args.label, "url": args.url})
        asset["links"] = links
        client.update_value("products", int(asset["_recordId"]), asset)
        print(f"Updated {args.asset_id} with link {args.label}: {args.url}")
        return

    if args.cmd == "upload-photo":
        img_bytes = Path(args.webp_path).read_bytes()
        data_url = "data:image/webp;base64," + base64.b64encode(img_bytes).decode("ascii")
        file_id = f"photo-{args.asset_id}-{os.urandom(4).hex()}"
        chunk_ids = [
            int(client.create_value("photo-chunks", {
                "schemaVersion": 1,
                "fileId": file_id,
                "index": idx,
                "data": data_url[i:i + CHUNK_CHAR_LIMIT],
            })["id"])
            for idx, i in enumerate(range(0, len(data_url), CHUNK_CHAR_LIMIT))
        ]
        preview_id = None
        if args.preview:
            prev_bytes = Path(args.preview).read_bytes()
            prev_url = "data:image/webp;base64," + base64.b64encode(prev_bytes).decode("ascii")
            preview_id = int(client.create_value("photo-previews", {"fileId": file_id, "dataUrl": prev_url})["id"])

        meta = {
            "id": file_id,
            "assetId": args.asset_id,
            "kind": "photo",
            "name": Path(args.webp_path).name,
            "mimeType": "image/webp",
            "size": len(img_bytes),
            "chunkRecordIds": chunk_ids,
        }
        if preview_id is not None:
            meta["thumbnailRecordId"] = preview_id
        client.create_value("files", meta)

        products = client.list_values("products")
        asset = next((a for a in products if a.get("id") == args.asset_id), None)
        if not asset:
            raise SystemExit(f"Asset {args.asset_id} not found.")
        asset["primaryPhotoId"] = file_id
        asset["fileIds"] = [file_id] + [fid for fid in asset.get("fileIds", []) if fid != file_id]
        client.update_value("products", int(asset["_recordId"]), asset)
        print(f"Uploaded {file_id} for {args.asset_id} ({len(img_bytes)} B, {len(chunk_ids)} chunks)")


if __name__ == "__main__":
    main()
