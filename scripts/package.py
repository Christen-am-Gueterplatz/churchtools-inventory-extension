import hashlib
import json
import os
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

meta = json.loads(Path("package.json").read_text(encoding="utf-8"))
package_name = meta["name"]
version = meta["version"]
shorty = os.getenv("CT_MODULE_SHORTY") or meta["churchtools"]["shorty"]
if not re.fullmatch(r"[a-z0-9][a-z0-9_-]*", shorty):
    raise SystemExit("Invalid ChurchTools module shorty.")

build_dir = Path("dist")
entry_path = build_dir / "index.html"
archive_path = Path(f"releases/{package_name}-v{version}.zip")

if not entry_path.is_file():
    raise SystemExit("Missing dist/index.html. Run pnpm run build first.")

# ChurchTools allows same-origin scripts but blocks the inline SvelteKit bootstrap.
# ChurchTools also copies the script to the document head. Start only in our wrapper.
html = entry_path.read_text(encoding="utf-8")
bootstrap_pattern = re.compile(r"<script>(.*?)</script>", re.DOTALL)
bootstraps = list(bootstrap_pattern.finditer(html))
if len(bootstraps) != 1 or "document.currentScript.parentElement" not in bootstraps[0][1]:
    raise SystemExit("Expected one SvelteKit bootstrap script in dist/index.html.")

bootstrap = bootstraps[0]
script = (
    'if (document.currentScript?.parentElement?.id === "inventar-root") {\n'
    + bootstrap[1]
    + "\n}\n"
).encode("utf-8")
digest = hashlib.sha256(script).hexdigest()[:16]
script_path = f"_app/inventory-bootstrap-{digest}.js"
script_tag = f'<script src="/ccm/{shorty}/{script_path}"></script>'
html = html[:bootstrap.start()] + script_tag + html[bootstrap.end():]

archive_path.parent.mkdir(exist_ok=True)
with ZipFile(archive_path, "w", compression=ZIP_DEFLATED) as archive:
    archive.writestr("index.html", html)
    archive.write("LICENSE")
    archive.writestr(script_path, script)
    for path in sorted(build_dir.rglob("*")):
        if path.is_file() and path != entry_path and path.suffix != ".map":
            archive.write(path, path.relative_to(build_dir))

with ZipFile(archive_path) as archive:
    bad_entry = archive.testzip()
    if bad_entry:
        raise SystemExit(f"Invalid ZIP entry: {bad_entry}")

print(f"Created {archive_path}")
