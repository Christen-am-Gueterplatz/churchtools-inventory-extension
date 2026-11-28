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
shorty=$(node -p "require('./package.json').churchtools.shorty")
module_name=$(node -p "require('./package.json').churchtools.name")
previous_shorty=${CT_MIGRATE_FROM_SHORTY:-}

cookie_jar=$(mktemp)
trap 'rm -f "$cookie_jar"' EXIT

request() {
  curl --fail --silent --show-error --max-time 90 --cookie "$cookie_jar" --cookie-jar "$cookie_jar" "$@"
}

echo 'Authenticating with ChurchTools.'
request --header "Authorization: Login $CT_LOGIN_TOKEN" "$base_url/api/whoami?with_session=true" \
  | jq -e '.data.id | numbers' > /dev/null
csrf_token=$(request "$base_url/api/csrftoken" | jq -er '.data | strings | select(length > 0)')

modules=$(request "$base_url/api/custommodules")
module_id=$(printf '%s\n' "$modules" \
  | jq -r --arg shorty "$shorty" '
      [.data[] | select(.shorty == $shorty) | .id] |
      if length > 1 then error("Multiple modules have the same shorty") else .[0] // empty end
    ')

original_module=''
if [[ -n "$previous_shorty" && "$previous_shorty" != "$shorty" ]]; then
  original_module=$(printf '%s\n' "$modules" \
    | jq -c --arg shorty "$previous_shorty" '
        [.data[] | select(.shorty == $shorty)] |
        if length > 1 then error("Multiple legacy modules have the same shorty") else .[0] // empty end
      ')
  if [[ -n "$original_module" ]]; then
    previous_id=$(jq -er '.id | select(type == "number")' <<<"$original_module")
    if [[ -n "$module_id" && "$module_id" != "$previous_id" ]]; then
      echo 'The new module shorty is already in use. No module was changed.' >&2
      exit 1
    fi
    payload=$(jq -c --arg shorty "$shorty" 'del(.id) | .shorty = $shorty' <<<"$original_module")
    echo "Renaming module $previous_id from $previous_shorty to $shorty."
    request --request PUT --header "Csrf-Token: $csrf_token" --json "$payload" \
      "$base_url/api/custommodules/$previous_id" > /dev/null
    module_id=$previous_id
  elif [[ -z "$module_id" ]]; then
    echo 'The legacy module to migrate was not found.' >&2
    exit 1
  fi
fi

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
if ! request --header "Csrf-Token: $csrf_token" --form "files[]=@$archive_path;type=application/zip" \
  "$base_url/api/files/custom_module/$module_id" > /dev/null; then
  if [[ -n "$original_module" ]]; then
    echo 'Upload failed. Restoring the previous module shorty.' >&2
    payload=$(jq -c 'del(.id)' <<<"$original_module")
    request --request PUT --header "Csrf-Token: $csrf_token" --json "$payload" \
      "$base_url/api/custommodules/$module_id" > /dev/null
  fi
  exit 1
fi
echo "Uploaded to $base_url/ccm/$shorty/."
