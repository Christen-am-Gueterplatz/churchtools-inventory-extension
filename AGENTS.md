# AGENTS.md

Guidelines and technical findings for working in `churchtools-inventory-extension`.

## Language & Git Conventions

- **Code & commits:** Write all code, identifiers, comments, docstrings, and commit messages in **English**.
- **UI copy:** Keep all user-facing strings in **German**.
- **Conventional Commits:** Use `feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `ci:`, or `chore:` prefixes on all commits.
- **Changelog:** Update [CHANGELOG.md](CHANGELOG.md) for each release-relevant change. Write concise German notes under `## <version>` using the version from `package.json`. When bumping the version, add a new section above the older releases. When updating an existing release without a bump, add to its current section. CI uses that exact section as the GitHub Release body.
- **Versioning & Releases:** `package.json` (`"version"`) drives GitHub Release tags (`v<version>`). Before pushing user-facing or runtime changes (`feat:`, `fix:`, `refactor:`) to `main`, bump `package.json` using SemVer (`pnpm version patch|minor|major --no-git-tag-version`: `fix:`/`refactor:` → `patch`, `feat:` → `minor`, breaking change → `major`). On `main`, the CI workflow creates `v<version>` with `releases/churchtools-inventory-extension-v<version>.zip` attached (or updates its ZIP if the version tag already exists, e.g. for `docs:`/`ci:` pushes).

## Commands

- `pnpm run dev` — local dev server at `http://localhost:5173/ccm/inventar/`
- `pnpm run check` — `svelte-kit sync` + `svelte-check`
- `pnpm run lint` — ESLint across TS and Svelte files
- `pnpm test` — unit tests via Node 24 built-in test runner (`node --test --experimental-strip-types tests/*.test.ts`)
- `pnpm run package` — static Vite build (`dist/`) + `scripts/package.py` (`releases/churchtools-inventory-extension-v<version>.zip`)

## Architecture

- `src/routes/+layout.ts`: `ssr = false`, `prerender = false`, `trailingSlash = 'always'` (SPA mode with `fallback: 'index.html'`, served by ChurchTools for all `/ccm/inventar/*` subpaths).
- `src/routes/+layout.svelte`: Shared layout shell, design tokens, global control styles, and initialization of `inventoryStore`.
- `src/lib/store.svelte.ts`: Shared Svelte 5 reactive state and CRUD mutations (`inventoryStore`).
- `src/routes/`: Sub-pages (`+page.svelte`, `asset/neu/`, `asset/[assetId]/`, `asset/[assetId]/bearbeiten/`, `standorte/`, `labels/`).
- `src/lib/components/`:
  - `LocationTree.svelte` & `LocationTreeNode.svelte` — recursive location hierarchy sidebar with aggregated counts
  - `InventoryFilters.svelte` — search, status filter, label chips, view toggle, and CSV/JSON export
  - `AssetGrid.svelte` — card grid and table view of assets linking to `/asset/<id>/` with per-location quantity breakdown
  - `AssetDetailView.svelte` — full asset details, links, purchase price, and location placements (with `/asset/<id>/` deep-link copy)
  - `AssetForm.svelte` — unified asset and location-distribution form
- `src/lib/inventory.ts`: Pure inventory domain types (`Asset`, `AssetPlacement`), recursive location tree builder, search/filter engine, asset ID generator, deep-link parser, chunking helpers, and CSV exporter.
- `src/lib/permissions.ts`: ChurchTools custom module category permission helpers.
- `src/lib/media.ts`: Browser-side image compression, FileReader helpers, and file downloads.
- `src/lib/churchtools.ts`: ChurchTools API client, KV-store record parsers, and chunked photo persistence (`locations`, `labels`, `products` [assets], `files`, `photo-chunks`).

## ChurchTools Platform Findings

1. **Static Embedding & CSP (`scripts/package.py`):**
   ChurchTools serves extensions under `/ccm/<shorty>/` and enforces a Content Security Policy that blocks inline `<script>` boot blocks. `package.py` extracts SvelteKit's inline bootstrap script into an external file and zips `dist/` at the archive root.
2. **Deployment (`scripts/deploy.sh`):**
   `scripts/deploy.sh` creates the custom module `inventar` (`Inventar`) on first upload if it does not exist yet and uploads the packaged ZIP to `/api/files/custom_module/{moduleId}`.
