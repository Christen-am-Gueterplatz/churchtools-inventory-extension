import json
import re
import unittest
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile


class PackageTests(unittest.TestCase):
    def test_release_archive_runs_under_churchtools_csp(self):
        manifest = json.loads(Path("package.json").read_text(encoding="utf-8"))
        path = Path("releases") / f"{manifest['name']}-v{manifest['version']}.zip"
        base = f"/ccm/{manifest['churchtools']['shorty']}/"

        with ZipFile(path) as archive:
            html = archive.read("index.html").decode()
            scripts = re.findall(r"<script\b([^>]*)>(.*?)</script>", html, re.DOTALL)
            self.assertTrue(scripts)
            self.assertTrue(all(not body.strip() for _, body in scripts))
            (bootstrap,) = re.findall(
                rf'src="{re.escape(base)}(_app/[^"]+-bootstrap-[a-f0-9]+\.js)"', html
            )
            script = archive.read(bootstrap)
            self.assertTrue(bootstrap.endswith(f"-{sha256(script).hexdigest()[:16]}.js"))
            self.assertIn(b"document.currentScript.parentElement", script)
            self.assertIn(b'inventar-root', script)
            self.assertTrue(any(name.startswith("_app/immutable/") for name in archive.namelist()))
            self.assertFalse(any(name.endswith(".map") for name in archive.namelist()))
