#!/usr/bin/env python3
"""Verify a device manual PDF, upload to Nextcloud via WebDAV, share read-only, and attach to an asset."""

from __future__ import annotations

import argparse
import base64
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "inventory-api" / "scripts"))
from inventory_api import build_client, load_env_files  # noqa: E402

BLOCKED_PHRASES = (
    "404 not found",
    "page not found",
    "access denied",
    "cloudflare",
    "enable javascript",
    "verify you are human",
)


def extract_pdf_text(pdf_path: Path) -> str:
    """Extracts text via pdftotext if available, falling back to printable ASCII strings."""
    if shutil.which("pdftotext"):
        proc = subprocess.run(
            ["pdftotext", "-f", "1", "-l", "5", str(pdf_path), "-"],
            capture_output=True,
            text=True,
            check=False,
        )
        if proc.returncode == 0 and proc.stdout.strip():
            return proc.stdout
    raw = pdf_path.read_bytes()[:200_000]
    return " ".join(re.findall(rb"[A-Za-z0-9][A-Za-z0-9 .:/_-]{3,}", raw)).decode("latin1", errors="ignore")


def verify_pdf(pdf_path: Path, keywords: list[str], min_bytes: int = 8000) -> tuple[bool, str]:
    """Validates that a local file is a real, non-empty PDF matching the expected device keywords."""
    if not pdf_path.is_file():
        return False, f"File does not exist: {pdf_path}"
    data = pdf_path.read_bytes()
    if len(data) < min_bytes:
        return False, f"File too small ({len(data)} B < {min_bytes} B); likely broken or placeholder."
    if not data.startswith(b"%PDF-"):
        return False, "Missing %PDF- header (file may be an HTML error page or redirect)."
    text = extract_pdf_text(pdf_path).lower()
    for phrase in BLOCKED_PHRASES:
        if phrase in text:
            return False, f"Blocked error/gate phrase found in content: '{phrase}'"
    missing = [kw for kw in keywords if kw.strip() and kw.lower() not in text]
    if missing:
        return False, f"Expected device keywords not found in first pages: {', '.join(missing)}"
    return True, f"Valid PDF ({len(data)} B), matched keywords: {', '.join(keywords)}"


def nc_request(url: str, method: str, user: str, app_pw: str, data: bytes | None = None, headers: dict[str, str] | None = None) -> bytes:
    auth = base64.b64encode(f"{user}:{app_pw}".encode("utf-8")).decode("ascii")
    req_headers = {"Authorization": f"Basic {auth}", **(headers or {})}
    req = urllib.request.Request(url, data=data, headers=req_headers, method=method)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read()


def upload_and_share(pdf_path: Path, remote_name: str) -> str:
    nc_url = os.environ.get("NEXTCLOUD_URL", "").strip().rstrip("/")
    nc_user = os.environ.get("NEXTCLOUD_USER", "").strip()
    nc_pw = os.environ.get("NEXTCLOUD_APP_PASSWORD", "").strip()
    nc_dir = os.environ.get("NEXTCLOUD_TARGET_DIR", "Technik/Handbuecher").strip().strip("/")
    if not nc_url or not nc_user or not nc_pw:
        raise SystemExit("NEXTCLOUD_URL, NEXTCLOUD_USER, and NEXTCLOUD_APP_PASSWORD must be set.")

    encoded_dir = "/".join(urllib.parse.quote(p) for p in nc_dir.split("/") if p)
    encoded_file = urllib.parse.quote(remote_name)
    dav_base = f"{nc_url}/remote.php/dav/files/{urllib.parse.quote(nc_user)}"

    try:
        nc_request(f"{dav_base}/{encoded_dir}", "MKCOL", nc_user, nc_pw)
    except urllib.error.HTTPError as exc:
        if exc.code not in (200, 201, 405):
            raise

    nc_request(
        f"{dav_base}/{encoded_dir}/{encoded_file}",
        "PUT",
        nc_user,
        nc_pw,
        data=pdf_path.read_bytes(),
        headers={"Content-Type": "application/pdf"},
    )

    body = urllib.parse.urlencode({
        "path": f"/{nc_dir}/{remote_name}",
        "shareType": "3",
        "permissions": "1",
    }).encode("utf-8")
    raw = nc_request(
        f"{nc_url}/ocs/v2.php/apps/files_sharing/api/v1/shares",
        "POST",
        nc_user,
        nc_pw,
        data=body,
        headers={
            "OCS-APIRequest": "true",
            "Accept": "application/json",
            "Content-Type": "application/x-www-form-urlencoded",
        },
    )
    parsed = json.loads(raw.decode("utf-8"))
    share_url = parsed["ocs"]["data"]["url"]
    return str(share_url)


def main() -> None:
    load_env_files()
    parser = argparse.ArgumentParser(description="Verify device manual PDF and optionally upload/link via Nextcloud.")
    parser.add_argument("pdf_path", type=Path)
    parser.add_argument("--asset-id", help="Target asset ID (e.g. 000-012)")
    parser.add_argument("--keyword", action="append", default=[], help="Required keyword in PDF text (repeatable)")
    parser.add_argument("--label", default="Handbuch", help="Link label in ChurchTools (default: Handbuch)")
    parser.add_argument("--remote-name", help="Target filename in Nextcloud")
    parser.add_argument("--verify-only", action="store_true", help="Only validate PDF locally without uploading")
    args = parser.parse_args()

    ok, msg = verify_pdf(args.pdf_path, args.keyword)
    print(msg)
    if not ok:
        raise SystemExit(1)
    if args.verify_only:
        return
    if not args.asset_id:
        raise SystemExit("--asset-id is required unless --verify-only is set.")

    remote_name = args.remote_name or f"{args.asset_id}_{args.pdf_path.name}"
    share_url = upload_and_share(args.pdf_path, remote_name)
    client = build_client()
    products = client.list_values("products")
    asset = next((a for a in products if a.get("id") == args.asset_id), None)
    if not asset:
        raise SystemExit(f"Asset {args.asset_id} not found.")
    links = [lnk for lnk in asset.get("links", []) if lnk.get("url") != share_url]
    links.append({"label": args.label, "url": share_url})
    asset["links"] = links
    client.update_value("products", int(asset["_recordId"]), asset)
    print(f"Attached {args.label}: {share_url} -> {args.asset_id}")


if __name__ == "__main__":
    main()
