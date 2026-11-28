#!/usr/bin/env bash
set -euo pipefail

: "${CT_BASE_URL:?Set the GitHub Actions variable CT_BASE_URL.}"
: "${CT_LOGIN_TOKEN:?Set the GitHub Actions secret CT_LOGIN_TOKEN.}"

base_url=${CT_BASE_URL%/}
if [[ ! "$base_url" =~ ^https://[a-zA-Z0-9.-]+$ ]]; then
  echo 'CT_BASE_URL must be an HTTPS origin without a path.' >&2
  exit 1
fi

package_name=$(node -p "require('./package.json').name")
version=$(node -p "require('./package.json').version")
archive_path="releases/${package_name}-v${version}.zip"
test -r "$archive_path"
shorty=${CT_MODULE_SHORTY:-$(node -p "require('./package.json').churchtools.shorty")}
if [[ ! "$shorty" =~ ^[a-z0-9][a-z0-9_-]*$ ]]; then
  echo 'Invalid ChurchTools module shorty.' >&2
  exit 1
fi
module_name=$(node -p "require('./package.json').churchtools.name")

python3 - "$archive_path" "$shorty" <<'PY'
import sys
from zipfile import ZipFile

archive_path, shorty = sys.argv[1:]
with ZipFile(archive_path) as archive:
    if f'src="/ccm/{shorty}/_app/inventory-bootstrap-'.encode() not in archive.read("index.html"):
        raise SystemExit("The ZIP was built for a different ChurchTools module shorty.")
PY

cookie_jar=$(mktemp)
trap 'rm -f "$cookie_jar"' EXIT

request() {
  curl --fail --silent --show-error --max-time 90 --cookie "$cookie_jar" --cookie-jar "$cookie_jar" "$@"
}

echo 'Authenticating with ChurchTools.'
request --header "Authorization: Login $CT_LOGIN_TOKEN" "$base_url/api/whoami?with_session=true" \
  | jq -e '.data.id | numbers' > /dev/null
csrf_token=$(request "$base_url/api/csrftoken" | jq -er '.data | strings | select(length > 0)')

module_id=$(request "$base_url/api/custommodules" \
  | jq -r --arg shorty "$shorty" '
      [.data[] | select(.shorty == $shorty) | .id] |
      if length > 1 then error("Multiple modules have the same shorty") else .[0] // empty end
    ')

if [[ -z "$module_id" ]]; then
  echo "Creating ChurchTools module $shorty."
  payload=$(jq -n --arg name "$module_name" --arg shorty "$shorty" \
    '{name: $name, shorty: $shorty, sortKey: 80000, inMenu: true, description: ""}')
  module_id=$(request --header "Csrf-Token: $csrf_token" --json "$payload" \
    "$base_url/api/custommodules" | jq -er '.data.id')
fi

if [[ ! "$module_id" =~ ^[1-9][0-9]*$ ]]; then
  echo 'ChurchTools did not return a valid module ID.' >&2
  exit 1
fi

echo "Uploading the extension package to module $module_id ($shorty)."
request --header "Csrf-Token: $csrf_token" --form "files[]=@$archive_path;type=application/zip" \
  "$base_url/api/files/custom_module/$module_id" > /dev/null
echo "Uploaded to $base_url/ccm/$shorty/."
