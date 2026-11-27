<script lang="ts">
  import Printer from '@lucide/svelte/icons/printer';
  import Settings2 from '@lucide/svelte/icons/settings-2';
  import { resolve } from '$app/paths';
  import Download from '@lucide/svelte/icons/download';
  import LayoutGrid from '@lucide/svelte/icons/layout-grid';
  import Plus from '@lucide/svelte/icons/plus';
  import Search from '@lucide/svelte/icons/search';
  import Table2 from '@lucide/svelte/icons/table-2';
  import Tag from '@lucide/svelte/icons/tag';
  import { STATUS_LABELS } from '../inventory';
  import type { InstanceStatus, InventoryLabel } from '../inventory';

  let {
    query = $bindable(),
    selectedLabelId = $bindable(),
    selectedStatus = $bindable(),
    viewMode = $bindable(),
    labels,
    canCreateProduct,
    canManageLabels,
    locationId,
    onExportCsv,
    onExportJson
  }: {
    query: string;
    selectedLabelId: string | null;
    selectedStatus: InstanceStatus | 'all';
    viewMode: 'cards' | 'table';
    labels: InventoryLabel[];
    canCreateProduct: boolean;
    canManageLabels: boolean;
    locationId?: string;
    onExportCsv: () => void;
    onExportJson: () => void;
  } = $props();
</script>

<section class="toolbar" aria-label="Suche und Filter">
  <div class="search-row">
    <label class="search-box">
      <Search size={16} aria-hidden="true" />
      <input
        type="search"
        bind:value={query}
        placeholder="Suchen nach Name, Asset-ID (z. B. 000-034), Beschreibung, Standort …"
        aria-label="Inventar durchsuchen" />
    </label>

    <select bind:value={selectedStatus} aria-label="Nach Status filtern" class="status-select">
      <option value="all">Alle Status</option>
      {#each Object.entries(STATUS_LABELS) as [value, label] (value)}
        <option {value}>{label}</option>
      {/each}
    </select>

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

    <div class="export-group">
      <button type="button" onclick={onExportCsv} title="Inventar als CSV-Tabelle exportieren">
        <Download size={15} aria-hidden="true" /> CSV
      </button>
      <button type="button" onclick={onExportJson} title="Vollständiges Backup als JSON exportieren">
        <Download size={15} aria-hidden="true" /> JSON
      </button>
    </div>

    <a href={locationId ? resolve(`/etiketten?standort=${encodeURIComponent(locationId)}`) : resolve('/etiketten')} class="btn"><Printer size={16} aria-hidden="true" /> Etiketten drucken</a>

    {#if canCreateProduct}
      <a href={locationId ? resolve(`/asset/neu?standort=${encodeURIComponent(locationId)}`) : resolve('/asset/neu')} class="btn primary">
        <Plus size={16} aria-hidden="true" /> Neues Asset
      </a>
    {/if}
  </div>

  <div class="label-row">
    <span class="label-heading"><Tag size={14} aria-hidden="true" /> Labels:</span>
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
    {#if canManageLabels}
      <a href={resolve('/labels')} class="btn chip manage-btn"><Settings2 size={14} aria-hidden="true" /> Labels verwalten</a>
    {/if}
  </div>
</section>

<style>
  .toolbar {
    display: grid;
    gap: var(--space-sm);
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
  .view-toggle,
  .export-group {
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
  .label-heading {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    font-size: 0.85em;
    opacity: 0.8;
    margin-inline-end: 0.25rem;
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
  .manage-btn {
    border-style: dashed;
  }
</style>
