<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Boxes from '@lucide/svelte/icons/boxes';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Printer from '@lucide/svelte/icons/printer';
  import AssetGrid from '../../../lib/components/AssetGrid.svelte';
  import DeleteAction from '../../../lib/components/DeleteAction.svelte';
  import InventoryFilters from '../../../lib/components/InventoryFilters.svelte';
  import LocationIcon from '../../../lib/components/LocationIcon.svelte';
  import { filterInventoryAssets, labelContrastColor } from '../../../lib/inventory';
  import type { AssetSortOrder, InstanceStatus } from '../../../lib/inventory';
  import { labelSheetPath } from '../../../lib/label-sheet-path';
  import { inventoryStore } from '../../../lib/store.svelte';
  import { formatPageTitle } from '../../../lib/title';

  let labelId = $derived(page.params.id);
  let label = $derived(inventoryStore.labels.find(item => item.id === labelId));

  let query = $state('');
  let selectedFilterLocationId = $state('');
  let selectedLabelId = $state<string | null>(null);
  let selectedStatus = $state<InstanceStatus | 'all'>('all');
  let viewMode = $state<'cards' | 'table'>('cards');
  let sortOrder = $state<AssetSortOrder>('name-asc');

  $effect(() => {
    void labelId;
    selectedLabelId = null;
  });

  let labelAssets = $derived(labelId ? inventoryStore.assets.filter(asset => asset.labelIds.includes(labelId)) : []);
  let summaries = $derived(
    label
      ? filterInventoryAssets(labelAssets, inventoryStore.locations, inventoryStore.labels, {
          query,
          locationId: selectedFilterLocationId,
          labelId: selectedLabelId,
          status: selectedStatus
        })
      : []
  );

  let totalQuantity = $derived(summaries.reduce((sum, item) => sum + item.totalQuantity, 0));

  async function deleteLabel() {
    if (!label) return;
    const ok = await inventoryStore.removeLabelItem(label);
    if (ok) await goto(resolve('/labels'), { replaceState: true });
  }
</script>

<svelte:head><title>{formatPageTitle(label ? `${label.name} · Inventar` : 'Label · Inventar')}</title></svelte:head>

<div class="breadcrumb-bar">
  <nav class="breadcrumbs" aria-label="Brotkrumen">
    <a href={resolve('/')} class="btn"><ArrowLeft size={15} aria-hidden="true" /> Übersicht</a>
    <span aria-hidden="true">/</span>
    <a href={resolve('/labels')}>Labels</a>
    {#if label}
      <span aria-hidden="true">/</span>
      <span aria-current="page">{label.name}</span>
    {/if}
  </nav>
  {#if label}
    <div class="action-row">
      <a class="btn" href={resolve(labelSheetPath({ labelId: label.id }))}>
        <Printer size={16} aria-hidden="true" /> Etikettenbogen
      </a>
      {#if inventoryStore.canManageLabels}
        <a class="btn primary" href={resolve('/labels/[id]/bearbeiten', { id: label.id })}>
          <Pencil size={16} aria-hidden="true" /> Bearbeiten
        </a>
      {/if}
    </div>
  {/if}
</div>

{#if label}
  <section class="panel" aria-labelledby="label-title">
    <header class="panel-titlebar">
      <div class="action-row">
        <span
          class="label-badge"
          style={`background:${label.color};color:${labelContrastColor(label.color)}`}>
          {#if label.icon}<LocationIcon icon={label.icon} size={17} />{/if}
        </span>
        <h2 class="section-heading" id="label-title">{label.name}</h2>
      </div>
      <span class="total-badge">
        {summaries.length} {summaries.length === 1 ? 'Artikel' : 'Artikel'} · {totalQuantity} Stück
      </span>
    </header>
    {#if label.description}
      <div class="panel-body">
        <p>{label.description}</p>
      </div>
    {/if}
  </section>

  <InventoryFilters
    bind:query
    bind:selectedLabelId
    bind:selectedFilterLocationId
    bind:selectedStatus
    bind:viewMode
    bind:sortOrder
    labels={inventoryStore.labels.filter(item => item.id !== label.id)}
    locationFilters={inventoryStore.locations}
    canCreateProduct={inventoryStore.canEditCore}
    createAssetLabelId={label.id}
    canManageLabels={false}
    showPrintAction={false}
    onExportCsv={() => inventoryStore.exportCsv(labelAssets)}
    onExportJson={() => inventoryStore.exportJson(labelAssets)} />

  <section class="panel" aria-labelledby="label-contents-title">
    <header class="panel-titlebar">
      <h2 class="section-heading" id="label-contents-title"><Boxes size={17} aria-hidden="true" /> Artikel</h2>
      <span>{totalQuantity} Stück</span>
    </header>
    <div class="panel-body">
      <AssetGrid
        {summaries}
        locations={inventoryStore.locations}
        labels={inventoryStore.labels}
        photoUrls={inventoryStore.photoUrls}
        {viewMode}
        {sortOrder} />

      {#if inventoryStore.canManageLabels && label.recordId}
        <DeleteAction
          label="Label löschen"
          prompt={`Label „${label.name}“ endgültig löschen?`}
          onDelete={deleteLabel} />
      {/if}
    </div>
  </section>
{:else}
  <p class="notice error" role="alert">Label „{labelId}“ wurde nicht gefunden.</p>
{/if}

<style>
  .label-badge {
    width: 2rem;
    height: 2rem;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
  }
  .total-badge {
    font-weight: 600;
    font-size: 0.9em;
    padding: 0.2rem 0.65rem;
    border-radius: 999px;
    background: var(--inventory-tint-strong);
  }
</style>
