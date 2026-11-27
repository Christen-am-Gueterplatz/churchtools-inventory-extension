<script lang="ts">
  import LocationPath from '../../lib/components/LocationPath.svelte';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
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
    resolveAssetTotalQuantity,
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
  let quantityMode = $state<'stock' | 'one' | 'none' | 'article'>('article');
  let cells = $derived(Array.from({ length: perSheet }, (_, index) => labelPosition(index, defaultLabelOptions, activeFormat)));
  let previewIndex = $state(0);
  let overrides = $state<Record<string, number | undefined>>({});
  let query = $state(page.url.searchParams.get('suche') ?? '');
  let locationCopies = $state<Record<string, number>>({});
  let busy = $state(false);
  let error = $state('');
  let scope = $derived(page.url.searchParams.get('artikel'));
  let locationScope = $derived(page.url.searchParams.get('standort'));
  let labelScope = $derived(page.url.searchParams.get('label'));
  let rawStatusScope = $derived(page.url.searchParams.get('status'));
  let statusScope = $derived<InstanceStatus | 'all'>(
    rawStatusScope && rawStatusScope in STATUS_LABELS ? (rawStatusScope as InstanceStatus) : 'all'
  );
  let queryScope = $derived((page.url.searchParams.get('suche') ?? '').trim());
  let scopedLocation = $derived(inventoryStore.locations.find(location => location.id === locationScope));
  let scopedLabel = $derived(inventoryStore.labels.find(label => label.id === labelScope));
  let scopedLocationIds = $derived(locationScope
    ? collectLocationSubtreeIds(locationScope, inventoryStore.locations)
    : null);
  let hasFilterScope = $derived(Boolean(locationScope || labelScope || statusScope !== 'all' || queryScope));
  let matchedAssetIds = $derived.by(() => {
    if (!hasFilterScope) return null;
    const filtered = filterInventoryAssets(
      inventoryStore.assets,
      inventoryStore.locations,
      inventoryStore.labels,
      {
        query: queryScope,
        locationId: locationScope,
        includeSubLocations: true,
        labelId: labelScope,
        status: statusScope
      }
    );
    return new Set(filtered.map(item => item.asset.id));
  });
  const byAssetId = new Intl.Collator('de', { numeric: true });
  let assets = $derived([...inventoryStore.assets].sort((a, b) => byAssetId.compare(a.id, b.id)));
  let assetEntries = $derived(assets.map(asset => {
    const stock = resolveAssetTotalQuantity(asset).totalQuantity;
    const scopedStock = scopedLocationIds
      ? asset.placements.reduce((count, placement) =>
          placement.locationId && scopedLocationIds.has(placement.locationId)
            ? count + Math.max(0, placement.quantity || 0)
            : count, 0)
      : stock;
    const matchesScope = matchedAssetIds ? matchedAssetIds.has(asset.id) : true;
    const defaultCopies = quantityMode === 'none'
      || (quantityMode === 'article' && scope && scope !== asset.id)
      || (quantityMode === 'article' && hasFilterScope && !matchesScope)
      ? 0
      : quantityMode === 'one'
        ? Number(matchesScope && (!scopedLocationIds || scopedStock > 0))
        : (hasFilterScope && !matchesScope ? 0 : scopedStock);
    const copies = overrides[asset.id] ?? defaultCopies;
    return { asset, stock, scopedStock, matchesScope, copies };
  }));
  let locationEntries = $derived(inventoryStore.locations
    .filter(location => location.assetId.trim())
    .map(location => ({
      locationId: location.id,
      asset: { id: location.assetId, name: location.name },
      path: formatLocationPath(location.id, inventoryStore.locations),
      copies: locationCopies[location.id] ?? 0
    })));
  let allLocationsSelected = $derived(locationEntries.length > 0 && locationEntries.every(({ copies }) => copies > 0));
  let entries = $derived([...assetEntries, ...locationEntries]
    .sort((a, b) => byAssetId.compare(a.asset.id, b.asset.id)));
  let visibleEntries = $derived.by(() => {
    const search = query.trim().toLocaleLowerCase('de');
    return assetEntries
      .filter(({ asset }) => `${asset.name} ${asset.id}`.toLocaleLowerCase('de').includes(search))
      .sort((a, b) => hasFilterScope
        ? Number(b.matchesScope) - Number(a.matchesScope)
        : Number(b.asset.id === scope) - Number(a.asset.id === scope));
  });
  let visibleLocations = $derived(locationEntries
    .filter(({ asset, path }) => `${path} ${asset.id}`.toLocaleLowerCase('de').includes(query.trim().toLocaleLowerCase('de')))
    .sort((a, b) => byAssetId.compare(a.asset.id, b.asset.id)));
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

  function setAll(mode: 'stock' | 'one' | 'none') {
    quantityMode = mode;
    overrides = {};
  }

  function toggleAllLocations() {
    locationCopies = allLocationsSelected ? {} : Object.fromEntries(
      locationEntries.map(({ locationId }) => [locationId, 1])
    );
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
      <h2 class="section-heading" id="articles-heading"><ListChecks size={16} aria-hidden="true" /> Artikel und Druckmenge</h2>
    </header>
    <div class="panel-body">
      <div class="selection-controls">
        <div role="group" aria-labelledby="asset-selection-heading">
          <h3 id="asset-selection-heading">Geräte</h3>
          <div class="action-row">
            <button type="button" class="btn" onclick={() => setAll('stock')}>
              <Layers size={16} aria-hidden="true" /> Nach Stückzahl
            </button>
            <button type="button" class="btn" onclick={() => setAll('one')}>
              <Package size={16} aria-hidden="true" /> Eins je Artikel
            </button>
            <button type="button" class="btn" onclick={() => setAll('none')}>
              <Eraser size={16} aria-hidden="true" /> Geräte abwählen
            </button>
          </div>
        </div>
        <div role="group" aria-labelledby="location-selection-heading">
          <h3 id="location-selection-heading">Standorte</h3>
          <button type="button" disabled={!locationEntries.length} onclick={toggleAllLocations}>
            {#if allLocationsSelected}
              <MapPinOff size={16} aria-hidden="true" /> Alle Standorte abwählen
            {:else}
              <MapPin size={16} aria-hidden="true" /> Je ein Standortetikett
            {/if}
          </button>
        </div>
      </div>
      {#if scopedLocation}
        <p>Vorauswahl für <LocationPath locationId={scopedLocation.id} locations={inventoryStore.locations} /> inklusive Unterstandorten.</p>
      {:else if locationScope}
        <p class="notice error" role="alert">Der gewählte Standort wurde nicht gefunden.</p>
      {/if}
      {#if scopedLabel}
        <p>Vorauswahl für Label <strong>{scopedLabel.name}</strong>.</p>
      {:else if labelScope}
        <p class="notice error" role="alert">Das gewählte Label wurde nicht gefunden.</p>
      {/if}
      {#if statusScope !== 'all'}
        <p>Vorauswahl gefiltert nach Status <strong>{STATUS_LABELS[statusScope]}</strong>.</p>
      {/if}
      <label class="search">Artikel und Standorte suchen <input type="search" bind:value={query} /></label>
      <div class="selection-list" role="region" aria-label="Druckmengen für Artikel und Standorte" tabindex="0">
        <div>
          {#each visibleEntries as { asset, stock, scopedStock, copies } (asset.id)}
            <label class="article">
              <span><strong>{asset.name}</strong><br /><small>{asset.id} · {#if locationScope}{scopedStock} am Standort{:else}{stock} im Bestand{/if}</small></span>
              <input
                aria-label={`Druckmenge für ${asset.name} (${asset.id})`}
                type="number" min="0" max="9999" step="1" value={copies}
                oninput={(event) => {
                  const input = event.currentTarget;
                  overrides[asset.id] = input.value ? input.valueAsNumber : 0;
                }} />
            </label>
          {:else}
            <p>Keine Artikel gefunden.</p>
          {/each}
        </div>
        <section aria-labelledby="location-labels-heading">
          <h3 class="section-heading" id="location-labels-heading">Standortetiketten</h3>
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
          {:else}
            <p>Keine Standorte mit Asset-ID gefunden.</p>
          {/each}
        </section>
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
        <summary>Druckeinstellungen</summary>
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
        <h3>Bogenvorschau</h3>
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
  .selection-controls { display: grid; gap: var(--space-md); }
  .selection-controls h3 { margin: 0 0 var(--space-xs); font-size: .95rem; }
  .print-layout { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-areas: "sheet selection"; gap: var(--space-md); align-items: start; }
  section[aria-labelledby="sheet-heading"] { grid-area: sheet; }
  section[aria-labelledby="sheet-heading"] .panel-body { gap: var(--space-sm); }
  section[aria-labelledby="sheet-heading"] .panel-body p { margin: 0; }
  section[aria-labelledby="articles-heading"] { grid-area: selection; }
  .print-settings summary { cursor: pointer; color: var(--inventory-accent); }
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
    padding: var(--space-xs) var(--space-sm);
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
  }
  .selection-list section {
    margin-top: var(--space-md);
  }
  .selection-list:focus-visible {
    outline: 2px solid var(--inventory-accent);
    outline-offset: 2px;
  }
  .article { display: grid; grid-template-columns: minmax(0, 1fr) 5rem; gap: var(--space-lg); align-items: center; padding: var(--space-sm) 0; border-bottom: 1px solid var(--inventory-divider); }
  @media (max-width: 760px) { .print-layout { grid-template-columns: 1fr; grid-template-areas: "selection" "sheet"; } }
</style>
