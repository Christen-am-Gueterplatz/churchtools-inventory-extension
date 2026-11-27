<script lang="ts">
  import LocationPath from '../../lib/components/LocationPath.svelte';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import Download from '@lucide/svelte/icons/download';
  import Eraser from '@lucide/svelte/icons/eraser';
  import Layers from '@lucide/svelte/icons/layers';
  import MapPinOff from '@lucide/svelte/icons/map-pin-off';
  import Package from '@lucide/svelte/icons/package';
  import MapPin from '@lucide/svelte/icons/map-pin';
  import ListChecks from '@lucide/svelte/icons/list-checks';
  import Printer from '@lucide/svelte/icons/printer';
  import EyeOff from '@lucide/svelte/icons/eye-off';
  import Filter from '@lucide/svelte/icons/filter';
  import Info from '@lucide/svelte/icons/info';
  import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
  import Search from '@lucide/svelte/icons/search';
  import Settings2 from '@lucide/svelte/icons/settings-2';
  import Tag from '@lucide/svelte/icons/tag';
  import Activity from '@lucide/svelte/icons/activity';
  import FileText from '@lucide/svelte/icons/file-text';
  import {
    createLabelSheet,
    createSheetPreview,
    defaultLabelOptions,
    getLabelFormat,
    LABEL_FORMATS,
    labelPosition
  } from '../../lib/asset-labels';
  import {
    collectLocationSubtreeIds,
    filterInventoryAssets,
    formatLocationPath,
    STATUS_LABELS
  } from '../../lib/inventory';
  import type { InstanceStatus } from '../../lib/inventory';
  import { triggerDownload } from '../../lib/media';
  import { inventoryStore } from '../../lib/store.svelte';
  import { formatPageTitle } from '../../lib/title';

  let options = $state({ ...defaultLabelOptions });
  let activeFormat = $derived(getLabelFormat(options.formatId));
  let perSheet = $derived(activeFormat.columns * activeFormat.rows);
  let maxQrSize = $derived(Math.floor(activeFormat.height - 4));
  let cells = $derived(Array.from({ length: perSheet }, (_, index) => labelPosition(index, defaultLabelOptions, activeFormat)));
  let previewIndex = $state(0);
  let overrides = $state<Record<string, number | undefined>>({});
  let query = $state(page.url.searchParams.get('suche') ?? '');
  let locationCopies = $state<Record<string, number>>({});
  let busy = $state(false);
  let error = $state('');
  let scope = $derived(page.url.searchParams.get('artikel'));
  let locationId = $state(page.url.searchParams.get('standort') ?? '');
  let labelId = $state(page.url.searchParams.get('label') ?? '');
  let status = $state(readStatus(page.url.searchParams.get('status')));
  let entryType = $state<'all' | 'assets' | 'locations'>('all');
  let selectedOnly = $state(false);
  let clearedDefaults = $state(false);
  let hasListFilters = $derived(Boolean(query.trim() || locationId || labelId || status !== 'all' || entryType !== 'all' || selectedOnly));

  function readStatus(value: string | null): InstanceStatus | 'all' {
    return value && Object.hasOwn(STATUS_LABELS, value) ? value as InstanceStatus : 'all';
  }

  const byAssetId = new Intl.Collator('de', { numeric: true });
  let initialQuantities = $derived.by(() => new Map(
    filterInventoryAssets(inventoryStore.assets, inventoryStore.locations, inventoryStore.labels, {
      query: page.url.searchParams.get('suche') ?? '',
      locationId: page.url.searchParams.get('standort'),
      labelId: page.url.searchParams.get('label'),
      status: readStatus(page.url.searchParams.get('status'))
    }).map(({ asset, totalQuantity }) => [asset.id, totalQuantity])
  ));
  let assetEntries = $derived(inventoryStore.assets.map(asset => ({
    asset,
    copies: overrides[asset.id] ?? (clearedDefaults || (scope && scope !== asset.id) ? 0 : initialQuantities.get(asset.id) ?? 0)
  })));
  let locationOptions = $derived(inventoryStore.locations
    .map(location => ({ location, path: formatLocationPath(location.id, inventoryStore.locations) }))
    .sort((a, b) => a.path.localeCompare(b.path, 'de')));
  let locationEntries = $derived(locationOptions
    .filter(({ location }) => location.assetId.trim())
    .map(({ location, path }) => ({
      locationId: location.id,
      asset: { id: location.assetId, name: location.name },
      path,
      copies: locationCopies[location.id] ?? 0
    })));
  let entries = $derived([...assetEntries, ...locationEntries]
    .sort((a, b) => byAssetId.compare(a.asset.id, b.asset.id)));
  let matchingQuantities = $derived(new Map(
    filterInventoryAssets(inventoryStore.assets, inventoryStore.locations, inventoryStore.labels, {
      query, locationId, labelId, status
    }).map(({ asset, totalQuantity }) => [asset.id, totalQuantity])
  ));
  let visibleEntries = $derived(entryType === 'locations' ? [] : assetEntries
    .filter(({ asset, copies }) => matchingQuantities.has(asset.id) && (!selectedOnly || copies > 0))
    .sort((a, b) => Number(b.asset.id === scope) - Number(a.asset.id === scope) || byAssetId.compare(a.asset.id, b.asset.id)));
  let visibleLocations = $derived.by(() => {
    if (entryType === 'assets' || (entryType === 'all' && (labelId || status !== 'all'))) return [];
    const search = query.trim().toLowerCase();
    const allowedLocations = locationId ? collectLocationSubtreeIds(locationId, inventoryStore.locations) : null;
    return locationEntries.filter(entry =>
      (!allowedLocations || allowedLocations.has(entry.locationId)) &&
      (!selectedOnly || entry.copies > 0) &&
      (`${entry.path} ${entry.asset.id}`.toLowerCase().includes(search) ||
        entry.path.replaceAll(' → ', ' › ').toLowerCase().includes(search))
    );
  });
  let allVisibleLocationsSelected = $derived(visibleLocations.length > 0 && visibleLocations.every(({ copies }) => copies > 0));
  let visibleCount = $derived(visibleEntries.length + visibleLocations.length);
  let hiddenSelectedCount = $derived(
    entries.filter(({ copies }) => copies > 0).length -
    [...visibleEntries, ...visibleLocations].filter(({ copies }) => copies > 0).length
  );
  let count = $derived(entries.reduce((total, { copies }) => total + copies, 0));
  let sheets = $derived(count && Math.ceil((count + options.firstSlot - 1) / perSheet));
  let valid = $derived(
    Number.isInteger(options.firstSlot) && options.firstSlot >= 1 && options.firstSlot <= perSheet &&
    Number.isFinite(options.offsetX) && Math.abs(options.offsetX) <= 5 &&
    Number.isFinite(options.offsetY) && Math.abs(options.offsetY) <= 5 &&
    options.qrSize >= 12 && options.qrSize <= maxQrSize && options.fontSize >= 6 && options.fontSize <= 9 &&
    entries.every(({ copies }) => Number.isSafeInteger(copies) && copies >= 0 && copies <= 9999)
  );

  function selectFormat(formatId: string) {
    options.formatId = formatId;
    const nextFormat = getLabelFormat(formatId);
    const nextPerSheet = nextFormat.columns * nextFormat.rows;
    if (options.firstSlot > nextPerSheet) options.firstSlot = nextPerSheet;
    options.qrSize = nextFormat.defaultQrSize;
  }

  let previewPage = $derived(Math.max(0, Math.min(previewIndex, sheets - 1)));
  let preview = $derived(valid && count ? createSheetPreview(entries, { ...options }, previewPage) : null);

  function setVisibleAssets(mode: 'stock' | 'one' | 'none') {
    for (const { asset } of visibleEntries) {
      overrides[asset.id] = mode === 'stock' ? matchingQuantities.get(asset.id) ?? 0 : Number(mode === 'one');
    }
  }

  function toggleVisibleLocations() {
    const copies = Number(!allVisibleLocationsSelected);
    for (const { locationId } of visibleLocations) locationCopies[locationId] = copies;
  }

  function selectOnlyVisible() {
    const nextAssets = Object.fromEntries(visibleEntries.map(({ asset }) => [asset.id, 1]));
    const nextLocations = Object.fromEntries(visibleLocations.map(({ locationId }) => [locationId, 1]));
    clearedDefaults = true;
    overrides = nextAssets;
    locationCopies = nextLocations;
  }

  async function exportSheet() {
    if (!count || !valid || busy) return;
    busy = true;
    error = '';
    try {
      const blob = await createLabelSheet(entries, { ...options });
      const url = URL.createObjectURL(blob);
      triggerDownload(url, `Inventaretiketten-${activeFormat.fileSlug}.pdf`);
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      error = 'Das Etiketten-PDF konnte nicht erstellt werden.';
    } finally {
      busy = false;
    }
  }

</script>

<svelte:head><title>{formatPageTitle('Etiketten drucken · Inventar')}</title></svelte:head>

<div class="breadcrumb-bar">
  <nav class="breadcrumbs" aria-label="Brotkrumen">
    <a class="btn" href={resolve('/')}><ArrowLeft size={15} aria-hidden="true" /> Übersicht</a>
    <span aria-hidden="true">/</span>
    <span aria-current="page">Etiketten drucken</span>
  </nav>
</div>
<div class="print-layout">
  <section class="panel" aria-labelledby="articles-heading">
    <header class="panel-titlebar">
      <h2 class="section-heading" id="articles-heading"><ListChecks size={16} aria-hidden="true" /> Etiketten auswählen</h2>
    </header>
    <div class="panel-body">
      <section class="label-filters" aria-labelledby="label-filter-heading">
        <h3 class="section-heading" id="label-filter-heading"><Filter size={16} aria-hidden="true" /> Liste filtern</h3>
        <label class="search">
          <span class="field-label"><Search size={15} aria-hidden="true" /> Suche</span>
          <input type="search" placeholder="Name, Asset-ID oder Standort …" bind:value={query} />
        </label>
        <div class="filter-fields">
          <label>
            <span class="field-label"><Layers size={15} aria-hidden="true" /> Etikettentyp</span>
            <select bind:value={entryType}>
              <option value="all">Geräte und Standorte</option>
              <option value="assets">Nur Geräte</option>
              <option value="locations">Nur Standorte</option>
            </select>
          </label>
          <label>
            <span class="field-label"><MapPin size={15} aria-hidden="true" /> Standort</span>
            <select bind:value={locationId}>
              <option value="">Alle Standorte</option>
              {#each locationOptions as { location, path } (location.id)}
                <option value={location.id}>{path.replaceAll(' → ', ' › ')}</option>
              {/each}
            </select>
          </label>
          <label>
            <span class="field-label"><Tag size={15} aria-hidden="true" /> Geräte-Label</span>
            <select bind:value={labelId} disabled={entryType === 'locations'}>
              <option value="">Alle Labels</option>
              {#each inventoryStore.labels as label (label.id)}
                <option value={label.id}>{label.name}</option>
              {/each}
            </select>
          </label>
          <label>
            <span class="field-label"><Activity size={15} aria-hidden="true" /> Geräte-Status</span>
            <select bind:value={status} disabled={entryType === 'locations'}>
              <option value="all">Alle Status</option>
              {#each Object.entries(STATUS_LABELS) as [value, label] (value)}
                <option {value}>{label}</option>
              {/each}
            </select>
          </label>
        </div>
        <div class="action-row">
          <label class="guides selected-only"><input type="checkbox" bind:checked={selectedOnly} /> Nur meine Druckauswahl anzeigen</label>
          {#if hasListFilters}
            <button type="button" onclick={() => {
              query = '';
              locationId = '';
              labelId = '';
              status = 'all';
              entryType = 'all';
              selectedOnly = false;
            }}><RotateCcw size={15} aria-hidden="true" /> Filter zurücksetzen</button>
          {/if}
        </div>
      </section>
      <div class="selection-controls">
        <div class="selection-summary" aria-live="polite">
          <h3 class="section-heading"><ListChecks size={16} aria-hidden="true" /> Druckauswahl</h3>
          <span class="results-count">{visibleCount} Treffer</span>
          {#if hiddenSelectedCount}
            <p class="selection-hint"><EyeOff size={15} aria-hidden="true" /> {hiddenSelectedCount} ausgeblendete {hiddenSelectedCount === 1 ? 'Eintrag bleibt' : 'Einträge bleiben'} zum Druck ausgewählt.</p>
          {/if}
        </div>
        <div class="action-row">
          <button type="button" onclick={selectOnlyVisible} disabled={!visibleCount} aria-describedby="replace-selection-hint">
            <ListChecks size={16} aria-hidden="true" /> Nur Treffer übernehmen
          </button>
          <button type="button" disabled={!count} onclick={() => {
            clearedDefaults = true;
            overrides = {};
            locationCopies = {};
          }}>
            <Eraser size={16} aria-hidden="true" /> Auswahl leeren
          </button>
        </div>
        <p class="selection-hint" id="replace-selection-hint"><Info size={15} aria-hidden="true" /> Ein Etikett pro sichtbarem Treffer. Die bisherige Auswahl wird ersetzt.</p>
      </div>
      <div class="selection-list" role="region" aria-label="Druckmengen für Artikel und Standorte">
        {#if visibleEntries.length}
          <section aria-labelledby="device-labels-heading">
            <div class="list-heading">
              <h4 class="section-heading" id="device-labels-heading"><Package size={16} aria-hidden="true" /> Sichtbare Geräte</h4>
              <span>Etiketten</span>
            </div>
            <div class="action-row">
              <button type="button" onclick={() => setVisibleAssets('stock')}><Layers size={16} aria-hidden="true" /> Je Stück eins</button>
              <button type="button" onclick={() => setVisibleAssets('one')}><Package size={16} aria-hidden="true" /> Je Gerät eins</button>
              <button type="button" onclick={() => setVisibleAssets('none')}><Eraser size={16} aria-hidden="true" /> Geräte abwählen</button>
            </div>
            {#each visibleEntries as { asset, copies } (asset.id)}
              <label class="article">
                <span><strong>{asset.name}</strong><br /><small>{asset.id} · {matchingQuantities.get(asset.id)} passende Stück</small></span>
                <input
                  aria-label={`Druckmenge für ${asset.name} (${asset.id})`}
                  type="number" min="0" max="9999" step="1" value={copies}
                  oninput={(event) => {
                    const input = event.currentTarget;
                    overrides[asset.id] = input.value ? input.valueAsNumber : 0;
                  }} />
              </label>
            {/each}
          </section>
        {/if}
        {#if visibleLocations.length}
          <section aria-labelledby="location-labels-heading">
            <div class="list-heading">
              <h4 class="section-heading" id="location-labels-heading"><MapPin size={16} aria-hidden="true" /> Sichtbare Standorte</h4>
              <span>Etiketten</span>
            </div>
            <button type="button" onclick={toggleVisibleLocations}>
              {#if allVisibleLocationsSelected}
                <MapPinOff size={16} aria-hidden="true" /> Standorte abwählen
              {:else}
                <MapPin size={16} aria-hidden="true" /> Je Standort eins
              {/if}
            </button>
            {#each visibleLocations as { asset, locationId, path, copies } (locationId)}
              <label class="article">
                <span><strong><LocationPath {locationId} locations={inventoryStore.locations} /></strong><br /><small>{asset.id}</small></span>
                <input
                  aria-label={`Druckmenge für Standort ${path} (${asset.id})`}
                  type="number" min="0" max="9999" step="1" value={copies}
                  oninput={(event) => {
                    const input = event.currentTarget;
                    locationCopies[locationId] = input.value ? input.valueAsNumber : 0;
                  }} />
              </label>
            {/each}
          </section>
        {/if}
        {#if !visibleCount}<p class="selection-hint"><Search size={16} aria-hidden="true" /> Keine passenden Einträge. Prüfe die Filter.</p>{/if}
      </div>
    </div>
  </section>
  <section class="panel" aria-labelledby="sheet-heading">
    <header class="panel-titlebar">
      <h2 class="section-heading" id="sheet-heading"><Printer size={16} aria-hidden="true" /> {activeFormat.name}</h2>
      <select
        aria-label="Etikettenformat auswählen"
        value={activeFormat.id}
        onchange={(event) => selectFormat(event.currentTarget.value)}>
        {#each LABEL_FORMATS as format (format.id)}
          <option value={format.id}>{format.name} ({format.columns * format.rows}×)</option>
        {/each}
      </select>
    </header>
    <div class="panel-body">
      <p>A4 · {perSheet} Etiketten · {activeFormat.width.toLocaleString('de-DE')} × {activeFormat.height.toLocaleString('de-DE')} mm</p>
      <details class="print-settings">
        <summary>
          <Settings2 size={16} aria-hidden="true" />
          <span>Druckeinstellungen</span>
          <span class="settings-chevron"><ChevronDown size={15} aria-hidden="true" /></span>
        </summary>
        <div class="settings">
          <label>Erste Position <input type="number" min="1" max={perSheet} bind:value={options.firstSlot} /></label>
          <label>QR-Größe (mm) <input type="number" min="12" max={maxQrSize} bind:value={options.qrSize} /></label>
          <label>Horizontaler Versatz (mm) <input type="number" min="-5" max="5" step="0.1" bind:value={options.offsetX} /></label>
          <label>Vertikaler Versatz (mm) <input type="number" min="-5" max="5" step="0.1" bind:value={options.offsetY} /></label>
          <label>Schriftgröße (pt) <input type="number" min="6" max="9" bind:value={options.fontSize} /></label>
        </div>
        <label class="guides"><input type="checkbox" bind:checked={options.cutGuides} /> Schnittlinien für den Probedruck</label>
      </details>
      <p aria-live="polite">{count} Etiketten auf {sheets} {sheets === 1 ? 'Bogen' : 'Bögen'}</p>
      <div class="action-row">
        <button type="button" class="btn primary" disabled={!count || !valid || busy} onclick={exportSheet}><Download size={16} aria-hidden="true" /> PDF zum Drucken herunterladen</button>
      </div>
      <div class="preview-heading">
        <h3 class="section-heading"><FileText size={16} aria-hidden="true" /> Bogenvorschau</h3>
        {#if valid && sheets > 1}
          <div class="action-row">
            <button type="button" class="btn" disabled={previewPage === 0}
              onclick={() => (previewIndex = previewPage - 1)}><ChevronLeft size={16} aria-hidden="true" /> Zurück</button>
            <span aria-live="polite">Bogen {previewPage + 1} von {sheets}</span>
            <button type="button" class="btn" disabled={previewPage >= sheets - 1}
              onclick={() => (previewIndex = previewPage + 1)}>Weiter <ChevronRight size={16} aria-hidden="true" /></button>
          </div>
        {/if}
      </div>
      {#if preview}
        {#await preview}
          <p role="status">Vorschau wird erstellt …</p>
        {:then labels}
          <svg class="sheet-preview" viewBox="0 0 210 297" role="img"
            aria-label={`Etikettenvorschau, Bogen ${previewPage + 1} von ${sheets}`}>
            {#each cells as cell, index (index)}
              <rect class="cell-outline" x={cell.x} y={cell.y} width={activeFormat.width} height={activeFormat.height} />
            {/each}
            {#each labels as { slot, x, y, label, qrPath, asset } (slot)}
              <g transform={`translate(${x} ${y})`}>
                <title>{asset.id} · {asset.name}</title>
                {#if options.cutGuides}
                  <rect class="cut-guide" width={activeFormat.width} height={activeFormat.height} />
                {/if}
                <path d={qrPath} shape-rendering="crispEdges" />
                <text font-size={label.fontHeight}>
                  {#each label.idLines as line, index (index)}
                    <tspan x={label.textX} y={label.textY + index * label.lineHeight} font-weight="bold">{line}</tspan>
                  {/each}
                  {#each label.nameLines as line, index (index)}
                    <tspan x={label.textX} y={label.textY + (index + label.idLines.length) * label.lineHeight}>{line}</tspan>
                  {/each}
                </text>
              </g>
            {/each}
          </svg>
        {:catch}
          <p class="notice error" role="alert">Die Bogenvorschau konnte nicht erstellt werden.</p>
        {/await}
      {:else if valid}
        <p>Keine Etiketten ausgewählt.</p>
      {/if}
      <p>PDF öffnen und einseitig in tatsächlicher Größe (100 %) drucken. Den Sitz zuerst auf Normalpapier prüfen.</p>
      {#if !valid}<p class="notice error" role="alert">Bitte prüfe die Eingabebereiche und Stückzahlen.</p>{/if}
      {#if error}<p class="notice error" role="alert">{error}</p>{/if}
    </div>
  </section>
</div>

<style>
  .label-filters {
    display: grid;
    gap: var(--space-sm);
    padding: var(--space-md);
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
  }
  .label-filters h3, .selection-summary h3 { margin: 0; }
  .selection-controls { display: grid; gap: var(--space-sm); }
  .field-label, .selection-hint { display: flex; align-items: flex-start; gap: var(--space-xs); }
  .field-label { align-items: center; font-weight: 600; font-size: .9em; }
  .selection-hint :global(svg) { flex: none; margin-top: .15em; }
  .selection-hint { margin: 0; font-size: .88em; }
  .selection-summary { display: flex; align-items: center; flex-wrap: wrap; gap: var(--space-sm); }
  .selection-summary .selection-hint { flex-basis: 100%; }
  .results-count { padding: .2rem .55rem; border-radius: 999px; background: var(--inventory-tint-strong); font-size: .85em; }
  .filter-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-sm); }
  .filter-fields label { display: grid; gap: var(--space-xs); min-width: 0; }
  .filter-fields select { width: 100%; min-width: 0; }
  .selected-only { margin: 0; }
  .list-heading {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-sm);
    margin-bottom: var(--space-sm);
  }
  .list-heading h4 { margin: 0; }
  .list-heading span { font-size: .85em; }
  .print-layout { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-areas: "sheet selection"; gap: var(--space-md); align-items: start; }
  section[aria-labelledby="sheet-heading"] { grid-area: sheet; }
  section[aria-labelledby="sheet-heading"] .panel-body { gap: var(--space-sm); }
  section[aria-labelledby="sheet-heading"] .panel-body p { margin: 0; }
  section[aria-labelledby="articles-heading"] { grid-area: selection; }
  .print-settings summary {
    display: flex;
    align-items: center;
    gap: var(--space-xs);
    width: fit-content;
    cursor: pointer;
    color: var(--inventory-accent);
    list-style: none;
  }
  .print-settings summary::-webkit-details-marker { display: none; }
  .settings-chevron { display: flex; }
  .print-settings[open] .settings-chevron { transform: rotate(180deg); }
  .print-settings[open] summary { margin-bottom: var(--space-sm); }
  .settings { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-md); }
  .settings label, .search { display: grid; gap: .25rem; }
  input { min-width: 0; }
  .guides { display: flex; align-items: center; gap: .5rem; margin-top: var(--space-md); }
  .preview-heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-sm); }
  .preview-heading h3 { margin: 0; font-size: 1rem; }
  .sheet-preview { display: block; width: 100%; max-width: 38rem; background: white; border: 1px solid var(--inventory-divider); border-radius: var(--control-radius); fill: black; font-family: Helvetica, Arial, sans-serif; }
  .cell-outline { fill: none; stroke: #d6dce3; stroke-width: .2; }
  .cut-guide { fill: none; stroke: #aaa; stroke-width: .15; }
  .selection-list {
    max-height: min(55vh, 28rem);
    overflow-y: auto;
    padding: var(--space-sm);
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
  }
  .selection-list section + section {
    margin-top: var(--space-md);
  }
  .selection-list:focus-visible {
    outline: 2px solid var(--inventory-accent);
    outline-offset: 2px;
  }
  .article { display: grid; grid-template-columns: minmax(0, 1fr) 5rem; gap: var(--space-lg); align-items: center; padding: var(--space-sm) 0; border-bottom: 1px solid var(--inventory-divider); }
  .article > span { overflow-wrap: anywhere; }
  .article:last-child { border-bottom: 0; }
  @media (max-width: 420px) { .filter-fields { grid-template-columns: minmax(0, 1fr); } }
  @media (max-width: 760px) { .print-layout { grid-template-columns: 1fr; grid-template-areas: "selection" "sheet"; } }
</style>
