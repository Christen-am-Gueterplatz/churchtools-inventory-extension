<script lang="ts">
  import Pagination from '../../lib/components/Pagination.svelte';
  import { loadVisiblePhoto } from '../../lib/visible-photo';
  import QuantityInput from '../../lib/components/QuantityInput.svelte';
  import FilterPicker from '../../lib/components/FilterPicker.svelte';
  import LocationIcon from '../../lib/components/LocationIcon.svelte';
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
  import Package from '@lucide/svelte/icons/package';
  import MapPin from '@lucide/svelte/icons/map-pin';
  import MapPinOff from '@lucide/svelte/icons/map-pin-off';
  import ListChecks from '@lucide/svelte/icons/list-checks';
  import Printer from '@lucide/svelte/icons/printer';
  import EyeOff from '@lucide/svelte/icons/eye-off';
  import Filter from '@lucide/svelte/icons/filter';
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
    normalizeInventorySearch,
    INVENTORY_PAGE_SIZE,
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
  let sheetHeading: HTMLHeadingElement;
  let scope = $derived(page.url.searchParams.get('artikel'));
  let locationId = $state(page.url.searchParams.get('standort') ?? '');
  let labelId = $state(page.url.searchParams.get('label') ?? '');
  let status = $state(readStatus(page.url.searchParams.get('status')));
  let entryType = $state<'all' | 'assets' | 'locations'>(page.url.searchParams.has('label') ? 'assets' : 'all');
  let clearedDefaults = $state(false);
  let hasListFilters = $derived(Boolean(query.trim() || locationId || labelId || status !== 'all' || entryType !== 'all'));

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
  let initialLocationIds = $derived.by(() => {
    const initialLocationId = page.url.searchParams.get('standort');
    return initialLocationId ? collectLocationSubtreeIds(initialLocationId, inventoryStore.locations) : null;
  });
  let includeLocationsByDefault = $derived(!scope && !page.url.searchParams.get('label')
    && !page.url.searchParams.get('suche')?.trim() && readStatus(page.url.searchParams.get('status')) === 'all');
  let locationOptions = $derived(inventoryStore.locations
    .map(location => ({ location, path: formatLocationPath(location.id, inventoryStore.locations) }))
    .sort((a, b) => a.path.localeCompare(b.path, 'de')));
  let locationFilterOptions = $derived(locationOptions.map(({ location, path }) => ({
    ...location, path: path.replaceAll(' → ', ' › ')
  })));
  let unknownLocation = $derived(Boolean(locationId && !inventoryStore.locations.some(item => item.id === locationId)));
  let unknownLabel = $derived(Boolean(labelId && !inventoryStore.labels.some(item => item.id === labelId)));
  let locationEntries = $derived(locationOptions
    .filter(({ location }) => location.assetId.trim())
    .map(({ location, path }) => ({
      locationId: location.id,
      icon: location.icon,
      asset: { id: location.assetId, name: location.name },
      path,
      copies: locationCopies[location.id] ?? Number(
        !clearedDefaults && includeLocationsByDefault && (!initialLocationIds || initialLocationIds.has(location.id))
      )
    })));
  let entries = $derived([...assetEntries, ...locationEntries]
    .sort((a, b) => byAssetId.compare(a.asset.id, b.asset.id)));
  let matchingQuantities = $derived(new Map(
    filterInventoryAssets(inventoryStore.assets, inventoryStore.locations, inventoryStore.labels, {
      query, locationId, labelId, status
    }).map(({ asset, totalQuantity }) => [asset.id, totalQuantity])
  ));
  let visibleEntries = $derived(entryType === 'locations' ? [] : assetEntries
    .filter(({ asset }) => matchingQuantities.has(asset.id))
    .sort((a, b) => Number(b.asset.id === scope) - Number(a.asset.id === scope) || byAssetId.compare(a.asset.id, b.asset.id)));
  let visibleLocations = $derived.by(() => {
    if (entryType === 'assets') return [];
    const search = normalizeInventorySearch(query);
    const allowedLocations = locationId ? collectLocationSubtreeIds(locationId, inventoryStore.locations) : null;
    return locationEntries.filter(entry =>
      (!allowedLocations || allowedLocations.has(entry.locationId)) &&
      normalizeInventorySearch(`${entry.path} ${entry.asset.id}`).includes(search)
    );
  });
  let assetPage = $state(1);
  let locationPage = $state(1);
  let assetsOnPage = $derived(visibleEntries.slice((assetPage - 1) * INVENTORY_PAGE_SIZE, assetPage * INVENTORY_PAGE_SIZE));
  let locationsOnPage = $derived(visibleLocations.slice((locationPage - 1) * INVENTORY_PAGE_SIZE, locationPage * INVENTORY_PAGE_SIZE));

  $effect(() => {
    void query;
    void locationId;
    void labelId;
    void status;
    void entryType;
    assetPage = 1;
    locationPage = 1;
  });

  let allVisibleLocationsSelected = $derived(visibleLocations.every(({ copies }) => copies > 0));
  let visibleCount = $derived(visibleEntries.length + visibleLocations.length);
  const isValidQuantity = (copies: number) => Number.isSafeInteger(copies) && copies >= 0 && copies <= 9999;
  let visibleItems = $derived([...visibleEntries, ...visibleLocations]);
  let visibleSelectedCount = $derived(visibleItems.filter(({ copies }) => copies !== 0).length);
  let hiddenSelectedCount = $derived(entries.filter(({ copies }) => copies > 0 && isValidQuantity(copies)).length
    - visibleItems.filter(({ copies }) => copies > 0 && isValidQuantity(copies)).length);
  let invalidCount = $derived(entries.filter(({ copies }) => !isValidQuantity(copies)).length);
  let hiddenInvalidCount = $derived(invalidCount - visibleItems.filter(({ copies }) => !isValidQuantity(copies)).length);
  let count = $derived(entries.reduce((total, { copies }) => total + (isValidQuantity(copies) ? copies : 0), 0));
  let sheets = $derived(count && Math.ceil((count + options.firstSlot - 1) / perSheet));
  let valid = $derived(
    Number.isInteger(options.firstSlot) && options.firstSlot >= 1 && options.firstSlot <= perSheet &&
    Number.isFinite(options.offsetX) && Math.abs(options.offsetX) <= 5 &&
    Number.isFinite(options.offsetY) && Math.abs(options.offsetY) <= 5 &&
    options.qrSize >= 12 && options.qrSize <= maxQrSize && options.fontSize >= 6 && options.fontSize <= 9 &&
    invalidCount === 0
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

  function setVisibleCopies(mode: 'stock' | 'one' | 'none') {
    const copies = Number(mode !== 'none');
    for (const { asset } of visibleEntries) {
      overrides[asset.id] = mode === 'stock' ? matchingQuantities.get(asset.id) ?? 0 : copies;
    }
    for (const { locationId } of visibleLocations) locationCopies[locationId] = copies;
  }

  function toggleVisibleLocations() {
    const deselect = allVisibleLocationsSelected;
    for (const { locationId, copies } of visibleLocations) {
      locationCopies[locationId] = deselect ? 0 : Math.max(1, copies);
    }
  }

  function keepVisibleSelection() {
    const nextAssets = Object.fromEntries(visibleEntries.map(({ asset, copies }) => [asset.id, copies]));
    const nextLocations = Object.fromEntries(visibleLocations.map(({ locationId, copies }) => [locationId, copies]));
    clearedDefaults = true;
    overrides = nextAssets;
    locationCopies = nextLocations;
  }

  function clearSelection() {
    clearedDefaults = true;
    overrides = {};
    locationCopies = {};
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
              <option value="all">Assets und Standorte</option>
              <option value="assets">Nur Assets</option>
              <option value="locations">Nur Standorte</option>
            </select>
          </label>
          <div class="picker-field">
            <span class="field-label"><MapPin size={15} aria-hidden="true" /> Standort inkl. Unterstandorte</span>
            <FilterPicker options={locationFilterOptions} bind:value={locationId} kind="location"
              label="Standort inkl. Unterstandorte" emptyLabel="Alle Standorte" unknownLabel="Unbekannter Standort" />
          </div>
          <div class="picker-field">
            <span class="field-label"><Tag size={15} aria-hidden="true" /> Asset-Label</span>
            <FilterPicker options={inventoryStore.labels} bind:value={labelId} kind="label"
              label="Asset-Label" emptyLabel="Alle Labels" unknownLabel="Unbekanntes Label" disabled={entryType === 'locations'} />
          </div>
          <label>
            <span class="field-label"><Activity size={15} aria-hidden="true" /> Asset-Status</span>
            <select bind:value={status} disabled={entryType === 'locations'}>
              <option value="all">Alle Status</option>
              {#each Object.entries(STATUS_LABELS) as [value, label] (value)}
                <option {value}>{label}</option>
              {/each}
            </select>
          </label>
        </div>
        {#if unknownLocation}
          <p class="selection-hint" role="status">Der Standort aus dem Link wurde nicht gefunden. Wähle einen anderen Standort oder setze die Filter zurück.</p>
        {/if}
        {#if unknownLabel && entryType !== 'locations'}
          <p class="selection-hint" role="status">Das Label aus dem Link wurde nicht gefunden. Wähle ein anderes Label oder setze die Filter zurück.</p>
        {/if}
        <div class="action-row">
          {#if hasListFilters}
            <button type="button" onclick={() => {
              query = '';
              locationId = '';
              labelId = '';
              status = 'all';
              entryType = 'all';
            }}><RotateCcw size={15} aria-hidden="true" /> Filter zurücksetzen</button>
          {/if}
        </div>
      </section>
      <div class="selection-controls">
        <div class="selection-summary" aria-live="polite">
          <h3 class="section-heading"><ListChecks size={16} aria-hidden="true" /> Druckauswahl</h3>
          <span class="results-count">{visibleCount} Treffer · {count} Etiketten</span>
          <button type="button" class="preview-jump" onclick={() => sheetHeading.focus()}>
            <FileText size={16} aria-hidden="true" /> Zur Bogenvorschau
          </button>
        </div>
        <div class="action-row" role="group" aria-label="Druckmenge der sichtbaren Treffer">
          <button type="button" onclick={() => setVisibleCopies('stock')} disabled={!visibleEntries.length}
            title="Je Asset nach gefiltertem Bestand, je Standort ein Etikett">
            <Layers size={16} aria-hidden="true" /> Nach Bestand
          </button>
          <button type="button" onclick={() => setVisibleCopies('one')} disabled={!visibleCount}>
            <ListChecks size={16} aria-hidden="true" /> Je Treffer eins
          </button>
          <button type="button" onclick={() => setVisibleCopies('none')} disabled={!visibleSelectedCount}>
            <Eraser size={16} aria-hidden="true" /> Treffer abwählen
          </button>
          {#if hiddenSelectedCount || hiddenInvalidCount}
            <button type="button" onclick={clearSelection}>
              <Eraser size={16} aria-hidden="true" /> Gesamte Auswahl leeren
            </button>
          {/if}
        </div>
        {#if visibleEntries.length > INVENTORY_PAGE_SIZE || visibleLocations.length > INVENTORY_PAGE_SIZE}
          <p class="selection-hint">Die Auswahlaktionen gelten für alle Filtertreffer auf allen Seiten.</p>
        {/if}
        {#if hiddenSelectedCount || hiddenInvalidCount}
          <div class="hidden-selection">
            <div aria-live="polite">
              {#if hiddenSelectedCount}
                <p class="selection-hint"><EyeOff size={15} aria-hidden="true" /> {hiddenSelectedCount} ausgeblendete {hiddenSelectedCount === 1 ? 'Eintrag ist' : 'Einträge sind'} zum Druck ausgewählt.</p>
              {/if}
              {#if hiddenInvalidCount}
                <p class="selection-hint"><EyeOff size={15} aria-hidden="true" /> Ungültige Druckmenge bei {hiddenInvalidCount} ausgeblendeten {hiddenInvalidCount === 1 ? 'Eintrag' : 'Einträgen'}. Diese Mengen lassen sich hier zurücksetzen.</p>
              {/if}
            </div>
            <button type="button" onclick={keepVisibleSelection}>
              <Eraser size={15} aria-hidden="true" /> Ausgeblendete abwählen
            </button>
          </div>
        {/if}
      </div>
      <div class="selection-list">
        {#if visibleEntries.length}
          <section aria-labelledby="device-labels-heading">
            <h4 class="section-heading" id="device-labels-heading"><Package size={16} aria-hidden="true" /> Assets ({visibleEntries.length})</h4>
            <Pagination total={visibleEntries.length} bind:page={assetPage} label="Assets blättern (oben)" id="asset-print-pages" />
            <div class="label-grid">
              {#each assetsOnPage as { asset, copies } (asset.id)}
                {@const thumb = inventoryStore.getThumbnail(asset.primaryPhotoId)}
                {@const stock = matchingQuantities.get(asset.id) ?? 0}
                <article class="label-card">
                  <div class="label-card-main">
                    <span class="label-thumb" use:loadVisiblePhoto={asset.primaryPhotoId}>
                      {#if thumb}<img src={thumb} alt="" loading="lazy" />{:else}<Package size={21} aria-hidden="true" />{/if}
                    </span>
                    <div>
                      <strong>{asset.name}</strong>
                      <small>{asset.id} · {stock} im gefilterten Bestand</small>
                    </div>
                  </div>
                  {@render quantityControls(`${asset.name} (${asset.id})`, copies, stock || 1, (value) => (overrides[asset.id] = value))}
                </article>
              {/each}
            </div>
            <Pagination total={visibleEntries.length} bind:page={assetPage} label="Assets blättern (unten)" returnTo="asset-print-pages" />
          </section>
        {/if}
        {#if visibleLocations.length}
          <section aria-labelledby="location-labels-heading">
            <div class="location-section-heading">
              <h4 class="section-heading" id="location-labels-heading"><MapPin size={16} aria-hidden="true" /> Standorte ({visibleLocations.length})</h4>
              <button type="button" onclick={toggleVisibleLocations}>
                {#if allVisibleLocationsSelected}
                  <MapPinOff size={16} aria-hidden="true" /> Standorttreffer abwählen
                {:else}
                  <MapPin size={16} aria-hidden="true" /> Standorttreffer auswählen
                {/if}
              </button>
            </div>
            <Pagination total={visibleLocations.length} bind:page={locationPage} label="Standorte blättern (oben)" id="location-print-pages" />
            <div class="label-grid">
              {#each locationsOnPage as { asset, locationId, icon, path, copies } (locationId)}
                <article class="label-card">
                  <div class="label-card-main">
                    <span class="label-thumb"><LocationIcon {icon} size={21} /></span>
                    <div>
                      <strong><LocationPath {locationId} locations={inventoryStore.locations} /></strong>
                      <small>{asset.id}</small>
                    </div>
                  </div>
                  {@render quantityControls(`Standort ${path} (${asset.id})`, copies, 1, (value) => (locationCopies[locationId] = value))}
                </article>
              {/each}
            </div>
            <Pagination total={visibleLocations.length} bind:page={locationPage} label="Standorte blättern (unten)" returnTo="location-print-pages" />
          </section>
        {/if}
        {#if !visibleCount}<p class="selection-hint"><Search size={16} aria-hidden="true" /> Keine passenden Einträge. Prüfe die Filter.</p>{/if}
      </div>
    </div>
  </section>
  <section class="panel" aria-labelledby="sheet-heading">
    <header class="panel-titlebar">
      <h2 class="section-heading" id="sheet-heading" tabindex="-1" bind:this={sheetHeading}><Printer size={16} aria-hidden="true" /> {activeFormat.name}</h2>
      <select
        aria-label="Etikettenformat auswählen"
        value={activeFormat.id}
        onchange={(event) => selectFormat(event.currentTarget.value)}>
        {#each LABEL_FORMATS as format (format.id)}
          <option value={format.id}>{format.width.toLocaleString('de-DE')} × {format.height.toLocaleString('de-DE')} mm – {format.columns * format.rows} Etiketten ({format.name})</option>
        {/each}
      </select>
    </header>
    <div class="panel-body">
      <p>A4 · {perSheet} Etiketten · {activeFormat.width.toLocaleString('de-DE')} × {activeFormat.height.toLocaleString('de-DE')} mm</p>
      <p class="format-compat">Kompatible Artikelnummern: {activeFormat.compatibleProducts.join(', ')}</p>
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

{#snippet quantityControls(name: string, copies: number, defaultCopies: number, update: (value: number) => void)}
  <div class="quantity-controls">
    <label class="print-switch">
      <input type="checkbox" checked={copies > 0} aria-label={`${name} drucken`}
        onchange={(event) => update(event.currentTarget.checked ? defaultCopies : 0)} />
      Drucken
    </label>
    <div class="quantity-field">
      <span>Anzahl</span>
      <QuantityInput label={`Druckmenge für ${name}`} value={copies} max={9999}
        invalid={!isValidQuantity(copies)} onValueChange={update} />
    </div>
  </div>
{/snippet}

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
  .hidden-selection {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--space-sm);
    padding-top: var(--space-sm);
    border-top: 1px solid var(--inventory-divider);
  }
  .results-count { padding: .2rem .55rem; border-radius: 999px; background: var(--inventory-tint-strong); font-size: .85em; }
  .filter-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-sm); }
  .filter-fields label, .picker-field { display: grid; gap: var(--space-xs); min-width: 0; }
  .filter-fields select { width: 100%; min-width: 0; }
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
  .selection-list { display: grid; gap: var(--space-lg); }
  .selection-list h4 { margin: 0 0 var(--space-sm); }
  .location-section-heading {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-sm);
    margin-bottom: var(--space-sm);
  }
  .location-section-heading h4 { margin: 0; }
  .label-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
    gap: var(--space-sm);
  }
  .label-card {
    display: grid;
    grid-template-rows: 1fr auto;
    gap: var(--space-sm);
    min-width: 0;
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
    padding: var(--space-sm);
  }
  .label-card-main { display: flex; align-items: flex-start; gap: var(--space-sm); overflow-wrap: anywhere; }
  .label-card-main small { display: block; margin-top: var(--space-xs); }
  .label-thumb {
    position: relative;
    flex: 0 0 3rem;
    height: 3rem;
    display: grid;
    place-items: center;
    overflow: hidden;
    border-radius: var(--control-radius);
    background: var(--inventory-tint);
  }
  .label-thumb img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .quantity-controls {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: var(--space-xs);
    padding-top: var(--space-xs);
    border-top: 1px solid var(--inventory-divider);
  }
  .print-switch, .quantity-field { display: inline-flex; align-items: center; gap: var(--space-xs); }
  .format-compat { margin: 0; font-size: 0.875rem; opacity: 0.8; }
  .preview-jump { display: none; }
  @media (max-width: 420px) { .filter-fields { grid-template-columns: minmax(0, 1fr); } }
  @media (max-width: 760px) {
    .print-layout { grid-template-columns: 1fr; grid-template-areas: "selection" "sheet"; }
    .preview-jump { display: inline-flex; }
  }
</style>
