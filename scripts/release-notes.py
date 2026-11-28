import json
import re
from pathlib import Path

version = json.loads(Path("package.json").read_text(encoding="utf-8"))["version"]
changelog = Path("CHANGELOG.md").read_text(encoding="utf-8")
sections = re.split(r"^## ", changelog, flags=re.MULTILINE)[1:]
matches = []

for section in sections:
    heading, _, body = section.partition("\n")
    if heading.strip() == version:
        matches.append(body.strip())

if len(matches) != 1 or not matches[0]:
    raise SystemExit(f"Expected one non-empty '## {version}' section in CHANGELOG.md.")

print(matches[0])
