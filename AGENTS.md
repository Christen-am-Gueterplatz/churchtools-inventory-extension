# AGENTS.md

Guidelines and technical findings for working in `churchtools-inventory-extension`.

## Language & Git Conventions

- **Code & commits:** Write all code, identifiers, comments, docstrings, and commit messages in **English**.
- **UI copy:** Keep all user-facing strings in **German**.
- **Conventional Commits:** Use `feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `ci:`, or `chore:` prefixes on all commits.
- **Versioning & Releases:** `package.json` (`"version"`) drives GitHub Release tags (`v<version>`). Before pushing user-facing or runtime changes (`feat:`, `fix:`, `refactor:`) to `main`, bump `package.json` using SemVer (`pnpm version patch|minor|major --no-git-tag-version`: `fix:`/`refactor:` → `patch`, `feat:` → `minor`, breaking change → `major`). On `main`, the CI workflow creates `v<version>` with `releases/churchtools-inventory-extension-v<version>.zip` attached (or updates its ZIP if the version tag already exists, e.g. for `docs:`/`ci:` pushes).

## Commands

- `pnpm run dev` — local dev server at `http://localhost:5173/ccm/cagt-inventar/`
- `pnpm run check` — `svelte-kit sync` + `svelte-check`
- `pnpm run lint` — ESLint across TS and Svelte files
- `pnpm test` — unit tests via Node 24 built-in test runner (`node --test --experimental-strip-types tests/*.test.ts`)
- `pnpm run package` — static Vite build (`dist/`) + `scripts/package.py` (`releases/churchtools-inventory-extension-v<version>.zip`)

## Architecture

- `src/routes/+layout.ts`: `ssr = false`, `prerender = true`, `trailingSlash = 'always'`.
- `src/routes/+page.svelte`: Page coordinator that loads inventory categories, permissions, locations, labels, products, instances, and lazy-loaded media from ChurchTools and delegates rendering to `src/lib/components/`:
  - `LocationTree.svelte` & `LocationTreeNode.svelte` — recursive location hierarchy sidebar with aggregated counts
  - `InventoryFilters.svelte` — search, status filter, label chips, view toggle, and CSV/JSON export
  - `ProductGrid.svelte` — card grid and table view of products with aggregated quantities and locations
  - `ProductDetailModal.svelte` — product details, links, downloadable documents, and location instances (with `#/asset/<assetId>` deep-link copy)
  - `ProductEditorModal.svelte`, `InstanceEditorModal.svelte`, `LocationManagerModal.svelte`, `LabelManagerModal.svelte` — CRUD modals
  - `ModalDialog.svelte` — accessible shared modal container
- `src/lib/inventory.ts`: Pure inventory domain types, recursive location tree builder, search/filter engine, asset ID generator, deep-link parser, chunking helpers, and CSV exporter.
- `src/lib/permissions.ts`: ChurchTools custom module category permission helpers.
- `src/lib/media.ts`: Browser-side image compression, FileReader helpers, and file downloads.
- `src/lib/churchtools.ts`: ChurchTools API client, KV-store record parsers, and chunked photo/document persistence (`locations`, `labels`, `products`, `instances`, `files`, `photo-chunks`, `file-chunks`).

## ChurchTools Platform Findings

1. **Static Embedding & CSP (`scripts/package.py`):**
   ChurchTools serves extensions under `/ccm/<shorty>/` and enforces a Content Security Policy that blocks inline `<script>` boot blocks. `package.py` extracts SvelteKit's inline bootstrap script into an external file and zips `dist/` at the archive root.
2. **Deployment (`scripts/deploy.sh`):**
   `scripts/deploy.sh` creates the custom module `cagt-inventar` (`Inventar`) on first upload if it does not exist yet and uploads the packaged ZIP to `/api/files/custom_module/{moduleId}`.
