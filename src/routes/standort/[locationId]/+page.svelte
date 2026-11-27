<script lang="ts">
  import LocationPath from '../../../lib/components/LocationPath.svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { SvelteMap } from 'svelte/reactivity';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Boxes from '@lucide/svelte/icons/boxes';
  import Download from '@lucide/svelte/icons/download';
  import Printer from '@lucide/svelte/icons/printer';
  import Pencil from '@lucide/svelte/icons/pencil';
  import AssetIdBadge from '../../../lib/components/AssetIdBadge.svelte';
  import DeleteAction from '../../../lib/components/DeleteAction.svelte';
  import InventoryFilters from '../../../lib/components/InventoryFilters.svelte';
  import type { Asset, AssetSortOrder, InstanceStatus } from '../../../lib/inventory';
  import LocationContents from '../../../lib/components/LocationContents.svelte';
  import LocationIcon from '../../../lib/components/LocationIcon.svelte';
  import { downloadAssetLabel } from '../../../lib/asset-labels';
  import { buildLocationTree, collectLocationSubtreeIds, filterInventoryAssets } from '../../../lib/inventory';
  import { labelSheetPath } from '../../../lib/label-sheet-path';
  import { inventoryStore } from '../../../lib/store.svelte';
  import { formatPageTitle } from '../../../lib/title';

  let reference = $derived(page.params.locationId);
  let location = $derived(
    inventoryStore.locations.find(item => item.id === reference) ??
    inventoryStore.locations.find(item => item.assetId === reference && item.assetId)
  );
  let locationAssets = $derived(location
    ? filterInventoryAssets(inventoryStore.assets, inventoryStore.locations, inventoryStore.labels, {
        locationId: location.id
      }).map(({ asset }) => asset)
    : []);
  let parent = $derived(inventoryStore.locations.find(item => item.id === location?.parentId));
  let selectedFilterLocationId = $state('');
  let locationFilterIds = $derived(location ? collectLocationSubtreeIds(location.id, inventoryStore.locations) : null);
  let locationFilters = $derived(inventoryStore.locations.filter(item => locationFilterIds?.has(item.id)));
  let contentsLocationId = $derived(locationFilterIds?.has(selectedFilterLocationId) ? selectedFilterLocationId : location?.id);
  let tree = $derived(contentsLocationId
    ? buildLocationTree(
        inventoryStore.locations.map(item => item.id === contentsLocationId ? { ...item, parentId: null } : item),
        inventoryStore.assets
      ).find(node => node.location.id === contentsLocationId)
    : undefined);
  $effect(() => {
    void reference;
    selectedFilterLocationId = '';
  });
  let assetsByLocation = $derived.by(() => {
    const index = new SvelteMap<string, Asset[]>();
    for (const asset of inventoryStore.assets) {
      const locations = new Set(asset.placements.map(placement => placement.locationId));
      for (const id of locations) {
        if (!id) continue;
        const assets = index.get(id) ?? [];
        assets.push(asset);
        index.set(id, assets);
      }
    }
    return index;
  });
  let query = $state('');
  let selectedLabelId = $state<string | null>(null);
  let selectedStatus = $state<InstanceStatus | 'all'>('all');
  let viewMode = $state<'cards' | 'table'>('cards');
  let sortOrder = $state<AssetSortOrder>('name-asc');
  let filters = $derived({ query, selectedLabelId, selectedStatus, viewMode, sortOrder });
  let exporting = $state(false);
  let exportError = $state(false);

  async function exportLabel() {
    if (!location?.assetId || exporting) return;
    exporting = true;
    exportError = false;
    try {
      await downloadAssetLabel({ id: location.assetId, name: location.name }, location.id);
    } catch {
      exportError = true;
    } finally {
      exporting = false;
    }
  }

  async function deleteLocation() {
    if (!location) return;
    const destination = parent
      ? resolve('/standort/[locationId]', { locationId: parent.assetId || parent.id })
      : resolve('/');
    const ok = await inventoryStore.removeLocationItem(location);
    if (ok) await goto(destination, { replaceState: true });
  }
</script>

<svelte:head><title>{formatPageTitle(location ? `${location.name} · Inventar` : 'Standort · Inventar')}</title></svelte:head>

<div class="breadcrumb-bar">
  <nav class="breadcrumbs" aria-label="Brotkrumen">
    <a href={resolve('/')} class="btn"><ArrowLeft size={15} aria-hidden="true" /> Übersicht</a>
    {#if parent}
      <span aria-hidden="true">/</span>
      <a href={resolve('/standort/[locationId]', { locationId: parent.assetId || parent.id })}>{parent.name}</a>
    {/if}
    {#if location}
      <span aria-hidden="true">/</span>
      <span aria-current="page">{location.name}</span>
    {/if}
  </nav>
  {#if location}
    <div class="action-row">
      {#if location.assetId}
        <button type="button" disabled={exporting} onclick={exportLabel}>
          <Download size={16} aria-hidden="true" /> Etikett herunterladen
        </button>
      {/if}
      <a class="btn" href={resolve(labelSheetPath({ locationId: location.id }))}>
        <Printer size={16} aria-hidden="true" /> Etikettenbogen
      </a>
      {#if inventoryStore.canManageLocations}
        <a class="btn primary" href={resolve('/standorte/[id]/bearbeiten', { id: location.id })}>
          <Pencil size={16} aria-hidden="true" /> Bearbeiten
        </a>
      {/if}
    </div>
  {/if}
</div>

{#if location}
  {#if exportError}
    <p class="notice error" role="alert">Das Etiketten-PDF konnte nicht erstellt werden.</p>
  {/if}
  <section class="panel" aria-labelledby="location-title">
    <header class="panel-titlebar">
      <div class="action-row">
        <h2 class="section-heading" id="location-title">
          <LocationIcon icon={location.icon} size={17} />
          {location.name}
        </h2>
        {#if location.assetId}
          <AssetIdBadge id={location.assetId} href={resolve('/standort/[locationId]', { locationId: location.assetId })} />
        {/if}
      </div>
    </header>
    <div class="panel-body">
      <p><LocationPath locationId={location.id} locations={inventoryStore.locations} linkSegments="ancestors" /></p>
      {#if location.description}<p>{location.description}</p>{/if}
    </div>
  </section>
  {#if tree}
    <InventoryFilters
      bind:query
      bind:selectedLabelId
      bind:selectedFilterLocationId
      bind:selectedStatus
      bind:viewMode
      bind:sortOrder
      labels={inventoryStore.labels}
      canCreateProduct={inventoryStore.canEditCore}
      canManageLabels={inventoryStore.canManageLabels}
      locationId={location.id}
      {locationFilters}
      locationIsPageScope
      showPrintAction={false}
      onExportCsv={() => inventoryStore.exportCsv(locationAssets)}
      onExportJson={() => inventoryStore.exportJson(locationAssets)} />

    <section class="panel" aria-labelledby="contents-title">
      <header class="panel-titlebar">
        <h2 class="section-heading" id="contents-title"><Boxes size={17} aria-hidden="true" /> Inhalt</h2>
        <span>{tree.totalQuantity} Stück{#if tree.children.length} inkl. Unterstandorte{/if}</span>
      </header>
      <div class="panel-body">
        {#key tree.location.id}
          <LocationContents node={tree} {filters} {assetsByLocation} />
        {/key}
        {#key location.id}
          {#if inventoryStore.canDeleteLocations && location.recordId}
            <DeleteAction
              label={tree.location.id === location.id ? 'Standort löschen' : `„${location.name}“ löschen`}
              prompt={`Standort „${location.name}“ endgültig löschen?`}
              blockedReason={inventoryStore.getLocationDeleteError(location)}
              onDelete={deleteLocation} />
          {/if}
        {/key}
      </div>
    </section>
  {/if}
{:else}
  <p class="notice error" role="alert">Standort „{reference}“ wurde nicht gefunden.</p>
{/if}
