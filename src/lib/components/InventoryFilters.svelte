<script lang="ts">
  import ArrowDown from '@lucide/svelte/icons/arrow-down';
  import ArrowUp from '@lucide/svelte/icons/arrow-up';
  import Printer from '@lucide/svelte/icons/printer';
  import Settings2 from '@lucide/svelte/icons/settings-2';
  import { resolve } from '$app/paths';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import FileJson from '@lucide/svelte/icons/file-json';
  import FileSpreadsheet from '@lucide/svelte/icons/file-spreadsheet';
  import Download from '@lucide/svelte/icons/download';
  import LayoutGrid from '@lucide/svelte/icons/layout-grid';
  import Plus from '@lucide/svelte/icons/plus';
  import Search from '@lucide/svelte/icons/search';
  import Table2 from '@lucide/svelte/icons/table-2';
  import Tag from '@lucide/svelte/icons/tag';
  import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
  import X from '@lucide/svelte/icons/x';
  import LocationIcon from './LocationIcon.svelte';
  import { formatLocationPath, STATUS_LABELS } from '../inventory';
  import type { AssetSortField, AssetSortOrder, InstanceStatus, InventoryLabel, InventoryLocation } from '../inventory';

  let {
    query = $bindable(),
    selectedLabelId = $bindable(),
    selectedStatus = $bindable(),
    viewMode = $bindable(),
    sortOrder = $bindable(),
    labels,
    canCreateProduct,
    canManageLabels,
    locationId,
    locationFilters = [],
    selectedFilterLocationId = $bindable(''),
    createAssetLabelId,
    locationIsPageScope = false,
    onResetLocation,
    showPrintAction = true,
    onExportCsv,
    onExportJson
  }: {
    query: string;
    selectedLabelId: string | null;
    selectedStatus: InstanceStatus | 'all';
    viewMode: 'cards' | 'table';
    sortOrder: AssetSortOrder;
    labels: InventoryLabel[];
    canCreateProduct: boolean;
    canManageLabels: boolean;
    locationId?: string;
    locationFilters?: InventoryLocation[];
    selectedFilterLocationId?: string;
    createAssetLabelId?: string;
    locationIsPageScope?: boolean;
    onResetLocation?: () => void;
    showPrintAction?: boolean;
    onExportCsv: () => void;
    onExportJson: () => void;
  } = $props();

  let filtersExpanded = $state(false);
  let locationOptions = $derived(locationFilters
    .filter(location => !locationIsPageScope || location.id !== locationId)
    .map(location => ({ id: location.id, path: formatLocationPath(location.id, locationFilters, ' › ') }))
    .sort((a, b) => a.path.localeCompare(b.path, 'de')));
  let activeFilterCount = $derived(Number(selectedStatus !== 'all') + Number(selectedLabelId !== null)
    + Number(Boolean(selectedFilterLocationId)));
  let hasActiveFilters = $derived(Boolean(
    activeFilterCount || query.trim() || (locationId && !locationIsPageScope)
  ));
  let createAssetQuery = $derived([
    locationId && `standort=${encodeURIComponent(locationId)}`,
    createAssetLabelId && `label=${encodeURIComponent(createAssetLabelId)}`
  ].filter(Boolean).join('&'));
  let sortField = $derived(sortOrder.split('-')[0] as AssetSortField);
  let descending = $derived(sortOrder.endsWith('-desc'));
  let sortDirectionHint = $derived(descending
    ? 'Absteigend sortiert. Aufsteigend sortieren.'
    : 'Aufsteigend sortiert. Absteigend sortieren.');
  let exportMenu: HTMLDetailsElement;
  let exportTrigger: HTMLElement;
  let searchInput: HTMLInputElement;

  function resetFilters() {
    query = '';
    if (selectedLabelId !== null) selectedLabelId = null;
    selectedStatus = 'all';
    if (selectedFilterLocationId) selectedFilterLocationId = '';
    onResetLocation?.();
    searchInput.focus();
  }

  function closeExports(restoreFocus = false) {
    if (restoreFocus) exportTrigger.focus();
    exportMenu.open = false;
  }

  function handleExportKey(event: KeyboardEvent) {
    if (event.key === 'Escape' && exportMenu.open) {
      event.preventDefault();
      closeExports(true);
    }
  }

  function runExport(action: () => void) {
    closeExports(true);
    action();
  }
</script>

<div class="toolbar-actions" role="group" aria-label="Inventaraktionen">
  <details class="export-group" bind:this={exportMenu}
    onfocusout={(event) => {
      if (!exportMenu.contains(event.relatedTarget as Node | null)) closeExports();
    }}>
    <summary bind:this={exportTrigger} onkeydown={handleExportKey}>
      <Download size={16} aria-hidden="true" /> Exportieren <ChevronDown size={14} aria-hidden="true" />
    </summary>
    <div class="export-options">
      <button type="button" onkeydown={handleExportKey} onclick={() => runExport(onExportCsv)}>
        <FileSpreadsheet size={16} aria-hidden="true" /> CSV-Tabelle
      </button>
      <button type="button" onkeydown={handleExportKey} onclick={() => runExport(onExportJson)}>
        <FileJson size={16} aria-hidden="true" /> JSON-Datei
      </button>
    </div>
  </details>
  {#if showPrintAction}
    <a href={resolve('/etiketten')} class="btn"><Printer size={16} aria-hidden="true" /> Etiketten drucken</a>
  {/if}

  {#if canCreateProduct}
    <a href={createAssetQuery ? resolve(`/asset/neu?${createAssetQuery}`) : resolve('/asset/neu')} class="btn primary">
      <Plus size={16} aria-hidden="true" /> Neues Asset
    </a>
  {/if}
</div>

<section class="toolbar" class:filtersExpanded aria-label="Suche und Filter">
  <div class="search-row">
    <label class="search-box">
      <Search size={16} aria-hidden="true" />
      <input
        type="search"
        bind:this={searchInput}
        bind:value={query}
        placeholder="Name, Asset-ID oder Standort suchen …"
        aria-label="Inventar durchsuchen" />
      {#if query}
        <button
          type="button"
          class="search-clear"
          title="Suche leeren"
          aria-label="Suche leeren"
          onclick={() => (query = '')}>
          <X size={14} aria-hidden="true" />
        </button>
      {/if}
    </label>

    <button type="button" class="mobile-filter-toggle" aria-expanded={filtersExpanded}
      onclick={() => (filtersExpanded = !filtersExpanded)}>
      <Settings2 size={16} aria-hidden="true" /> Filter{#if activeFilterCount} ({activeFilterCount}){/if}
      <ChevronDown size={14} aria-hidden="true" />
    </button>

    <select bind:value={selectedStatus} aria-label="Nach Status filtern" class="status-select">
      <option value="all">Alle Status</option>
      {#each Object.entries(STATUS_LABELS) as [value, label] (value)}
        <option {value}>{label}</option>
      {/each}
    </select>

    {#if locationOptions.length}
      <select class="location-select" bind:value={selectedFilterLocationId} aria-label="Nach Standort filtern">
        <option value="">{locationIsPageScope ? 'Gesamter Standort' : 'Alle Standorte'}</option>
        {#each locationOptions as { id, path } (id)}
          <option value={id}>{path}</option>
        {/each}
      </select>
    {/if}

    <div class="sort-control">
      <label class="sort-field">
        <span class="sort-label">Sortieren nach</span>
        <select class="filter-select" bind:value={() => sortField, (field: AssetSortField) => (sortOrder = `${field}-${descending ? 'desc' : 'asc'}`)}>
          <option value="name">Name</option>
          <option value="id">Asset-ID</option>
          <option value="quantity">Stückzahl</option>
          <option value="date">Im Bestand seit</option>
        </select>
      </label>
      <button
        type="button"
        class="sort-dir"
        title={sortDirectionHint}
        aria-label={sortDirectionHint}
        onclick={() => (sortOrder = `${sortField}-${descending ? 'asc' : 'desc'}`)}>
        {#if descending}
          <ArrowDown size={16} aria-hidden="true" />
        {:else}
          <ArrowUp size={16} aria-hidden="true" />
        {/if}
      </button>
    </div>

    <div class="view-toggle" role="group" aria-label="Ansicht wechseln">
      <button
        type="button"
        class:active={viewMode === 'cards'}
        aria-pressed={viewMode === 'cards'}
        title="Kartenansicht"
        onclick={() => (viewMode = 'cards')}>
        <LayoutGrid size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        class:active={viewMode === 'table'}
        aria-pressed={viewMode === 'table'}
        title="Tabellenansicht"
        onclick={() => (viewMode = 'table')}>
        <Table2 size={16} aria-hidden="true" />
      </button>
    </div>

    {#if hasActiveFilters}
      <button type="button" onclick={resetFilters}><RotateCcw size={16} aria-hidden="true" /> Filter zurücksetzen</button>
    {/if}
  </div>

  {#if labels.length > 0 || canManageLabels}
    <div class="label-filters">
      <div class="label-header">
        <span class="label-heading"><Tag size={15} aria-hidden="true" /> Labels</span>
        {#if canManageLabels}
          <a href={resolve('/labels')} class="btn icon-btn" title="Labels verwalten"><Settings2 size={15} aria-hidden="true" /> Verwalten</a>
        {/if}
      </div>
      <div class="label-row" role="group" aria-label="Nach Label filtern">
        <button
          type="button"
          class="chip"
          class:active={selectedLabelId === null}
          aria-pressed={selectedLabelId === null}
          onclick={() => (selectedLabelId = null)}>
          Alle
        </button>
        {#each labels as label (label.id)}
          <button
            type="button"
            class="chip"
            class:active={selectedLabelId === label.id}
            aria-pressed={selectedLabelId === label.id}
            onclick={() => (selectedLabelId = selectedLabelId === label.id ? null : label.id)}>
            <span class="dot" style={`background:${label.color}`} aria-hidden="true"></span>
            {#if label.icon}<LocationIcon icon={label.icon} size={13} />{/if}
            {label.name}
          </button>
        {/each}
      </div>
    </div>
  {/if}
</section>

<style>
  .toolbar {
    display: grid;
    gap: var(--space-md);
    padding: var(--space-md);
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
  }
  .search-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-sm);
  }
  .search-box {
    flex: 1 1 18rem;
    display: flex;
    align-items: center;
    gap: var(--space-xs);
    border: 1px solid var(--inventory-border);
    border-radius: var(--control-radius);
    padding-inline: var(--space-sm);
    min-height: var(--control-height);
  }
  .search-box:focus-within {
    outline: 2px solid var(--inventory-accent);
    outline-offset: 2px;
  }
  .search-box input {
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    width: 100%;
    outline: none;
  }
  .search-box input::-webkit-search-cancel-button {
    -webkit-appearance: none;
    appearance: none;
  }
  .search-box input:focus-visible {
    outline: none;
  }
  .search-clear {
    flex: none;
    min-height: 1.5rem;
    width: 1.5rem;
    padding: 0;
    border: 0;
    border-radius: 999px;
    opacity: 0.65;
  }
  .search-clear:hover:enabled {
    opacity: 1;
  }
  .location-select { width: auto; max-width: 100%; min-width: 0; }
  .status-select,
  .filter-select {
    width: auto;
    min-width: 9rem;
    font-size: 1em;
  }
  .sort-control,
  .sort-field {
    display: inline-flex;
    align-items: center;
    gap: var(--space-xs);
  }
  .sort-label {
    font-size: 0.9em;
    opacity: 0.78;
    white-space: nowrap;
  }
  .sort-dir {
    min-width: var(--control-height);
    padding-inline: var(--space-xs);
  }
  .view-toggle {
    display: inline-flex;
    gap: var(--space-xs);
  }
  .view-toggle button.active {
    background: var(--inventory-tint-strong);
    border-color: var(--inventory-accent);
  }
  .label-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-xs);
  }
  .toolbar-actions,
  .label-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-sm);
  }
  .toolbar-actions {
    justify-content: flex-end;
  }
  .export-group {
    position: relative;
  }
  .export-group summary {
    box-sizing: border-box;
    min-height: var(--control-height);
    display: flex;
    align-items: center;
    gap: var(--space-xs);
    padding: var(--space-xs) 0.7rem;
    border: 1px solid var(--inventory-border);
    border-radius: var(--control-radius);
    cursor: pointer;
    list-style: none;
  }
  .export-group summary::-webkit-details-marker {
    display: none;
  }
  .export-group summary:hover,
  .export-group[open] summary {
    background: var(--inventory-tint);
  }
  .export-group summary:focus-visible {
    outline: 2px solid var(--inventory-accent);
    outline-offset: 2px;
  }
  .export-options {
    position: absolute;
    z-index: 2;
    inset-block-start: calc(100% + var(--space-xs));
    inset-inline-end: 0;
    display: grid;
    min-width: max-content;
    padding: var(--space-xs);
    background: Canvas;
    color: CanvasText;
    border: 1px solid var(--inventory-border);
    border-radius: var(--control-radius);
    box-shadow: 0 4px 12px var(--inventory-divider);
  }
  .export-options button {
    justify-content: flex-start;
    border-color: transparent;
  }
  .label-filters {
    display: grid;
    gap: var(--space-sm);
    padding-top: var(--space-md);
    border-top: 1px solid var(--inventory-divider);
  }
  .label-header {
    justify-content: flex-start;
    gap: var(--space-sm);
  }
  .icon-btn {
    min-height: 1.85rem;
    font-size: 0.85em;
    padding: 0.15rem 0.5rem;
  }
  .label-heading {
    display: inline-flex;
    align-items: center;
    gap: var(--space-xs);
    font-weight: 600;
  }
  .chip {
    min-height: 1.75rem;
    padding: 0.15rem 0.55rem;
    font-size: 0.85em;
    border-radius: 999px;
  }
  .chip.active {
    background: var(--inventory-tint-strong);
    border-color: var(--inventory-accent);
    font-weight: 600;
  }
  .dot {
    width: 0.6rem;
    height: 0.6rem;
    border-radius: 999px;
    flex: none;
  }
  .mobile-filter-toggle {
    display: none;
  }
  @media (max-width: 860px) {
    .search-box {
      flex-basis: 100%;
    }
    .mobile-filter-toggle {
      display: inline-flex;
    }
    .toolbar:not(.filtersExpanded) .status-select,
    .toolbar:not(.filtersExpanded) .location-select,
    .toolbar:not(.filtersExpanded) .view-toggle,
    .toolbar:not(.filtersExpanded) .sort-control,
    .toolbar:not(.filtersExpanded) .label-filters {
      display: none;
    }
    .toolbar-actions {
      justify-content: flex-start;
    }
    .export-options {
      inset-inline-start: 0;
      inset-inline-end: auto;
    }
    .chip {
      min-height: 2.5rem;
    }
  }
</style>
