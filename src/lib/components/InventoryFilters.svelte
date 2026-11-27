<script lang="ts">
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
  import { STATUS_LABELS } from '../inventory';
  import type { AssetSortOrder, InstanceStatus, InventoryLabel } from '../inventory';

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
    showPrintAction?: boolean;
    onExportCsv: () => void;
    onExportJson: () => void;
  } = $props();

  let filtersExpanded = $state(false);
  let activeFilterCount = $derived(Number(selectedStatus !== 'all') + Number(selectedLabelId !== null));
  let exportMenu: HTMLDetailsElement;
  let exportTrigger: HTMLElement;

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

<section class="toolbar" class:filtersExpanded aria-label="Suche und Filter">
  <div class="search-row">
    <label class="search-box">
      <Search size={16} aria-hidden="true" />
      <input
        type="search"
        bind:value={query}
        placeholder="Name, Asset-ID oder Standort suchen …"
        aria-label="Inventar durchsuchen" />
    </label>

    <button type="button" class="mobile-filter-toggle" aria-expanded={filtersExpanded}
      onclick={() => (filtersExpanded = !filtersExpanded)}>
      <Settings2 size={16} aria-hidden="true" /> Filter und Aktionen{#if activeFilterCount} ({activeFilterCount}){/if}
      <ChevronDown size={14} aria-hidden="true" />
    </button>

    <select bind:value={selectedStatus} aria-label="Nach Status filtern" class="status-select">
      <option value="all">Alle Status</option>
      {#each Object.entries(STATUS_LABELS) as [value, label] (value)}
        <option {value}>{label}</option>
      {/each}
    </select>

    <label class="sort-control">
      Sortieren nach
      <select bind:value={sortOrder}>
        <option value="name-asc">Name A–Z</option>
        <option value="name-desc">Name Z–A</option>
        <option value="id-asc">Asset-ID aufsteigend</option>
        <option value="id-desc">Asset-ID absteigend</option>
        <option value="quantity-desc">Meiste Stück zuerst</option>
        <option value="quantity-asc">Wenigste Stück zuerst</option>
        <option value="date-desc">Im Bestand seit · Neueste zuerst</option>
        <option value="date-asc">Im Bestand seit · Älteste zuerst</option>
      </select>
    </label>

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

  </div>

  <div class="toolbar-actions">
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
          <FileJson size={16} aria-hidden="true" /> JSON-Backup
        </button>
      </div>
    </details>
    {#if showPrintAction}
      <a href={locationId ? resolve(`/etiketten?standort=${encodeURIComponent(locationId)}`) : resolve('/etiketten')} class="btn"><Printer size={16} aria-hidden="true" /> Etiketten drucken</a>
    {/if}

    {#if canCreateProduct}
      <a href={locationId ? resolve(`/asset/neu?standort=${encodeURIComponent(locationId)}`) : resolve('/asset/neu')} class="btn primary">
        <Plus size={16} aria-hidden="true" /> Neues Asset
      </a>
    {/if}
  </div>

  <div class="label-filters">
    <div class="label-header">
      <span class="label-heading"><Tag size={15} aria-hidden="true" /> Labels</span>
      {#if canManageLabels}
        <a href={resolve('/labels')} class="btn"><Settings2 size={16} aria-hidden="true" /> Labels verwalten</a>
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
          {label.name}
        </button>
      {/each}
    </div>
  </div>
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
  .search-box input {
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    width: 100%;
    outline: none;
  }
  .status-select {
    width: auto;
    min-width: 9rem;
  }
  .sort-control {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-xs);
    font-size: .9em;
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
    inset-inline-start: 0;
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
    justify-content: space-between;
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
    .toolbar:not(.filtersExpanded) .view-toggle,
    .toolbar:not(.filtersExpanded) .sort-control,
    .toolbar:not(.filtersExpanded) .toolbar-actions,
    .toolbar:not(.filtersExpanded) .label-filters {
      display: none;
    }
    .toolbar-actions {
      justify-content: flex-start;
    }
    .chip {
      min-height: 2.5rem;
    }
  }
</style>
