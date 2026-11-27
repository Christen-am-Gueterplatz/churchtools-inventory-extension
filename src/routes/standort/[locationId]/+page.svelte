<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Boxes from '@lucide/svelte/icons/boxes';
  import Download from '@lucide/svelte/icons/download';
  import Pencil from '@lucide/svelte/icons/pencil';
  import AssetGrid from '../../../lib/components/AssetGrid.svelte';
  import LocationIcon from '../../../lib/components/LocationIcon.svelte';
  import { downloadAssetLabel } from '../../../lib/asset-labels';
  import { filterInventoryAssets, formatLocationPath } from '../../../lib/inventory';
  import { inventoryStore } from '../../../lib/store.svelte';
  import { formatPageTitle } from '../../../lib/title';

  let reference = $derived(page.params.locationId);
  let location = $derived(
    inventoryStore.locations.find(item => item.id === reference) ??
    inventoryStore.locations.find(item => item.assetId === reference && item.assetId)
  );
  let parent = $derived(inventoryStore.locations.find(item => item.id === location?.parentId));
  let children = $derived(inventoryStore.locations
    .filter(item => item.parentId === location?.id)
    .sort((a, b) => a.name.localeCompare(b.name, 'de')));
  let contents = $derived(location
    ? filterInventoryAssets(inventoryStore.assets, inventoryStore.locations, inventoryStore.labels, { locationId: location.id })
    : []);
  let quantity = $derived(contents.reduce((total, item) => total + item.totalQuantity, 0));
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
</script>

<svelte:head><title>{formatPageTitle(location ? `${location.name} · Inventar` : 'Standort · Inventar')}</title></svelte:head>

<div class="breadcrumb-bar">
  <nav class="breadcrumbs" aria-label="Brotkrumen">
    <a href={resolve('/')} class="btn"><ArrowLeft size={15} aria-hidden="true" /> Übersicht</a>
    {#if parent}
      <span aria-hidden="true">/</span>
      <a href={resolve('/standort/[locationId]', { locationId: parent.id })}>{parent.name}</a>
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
      {#if inventoryStore.canManageLocations}
        <a class="btn primary" href={resolve(`/standorte?bearbeiten=${encodeURIComponent(location.id)}`)}>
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
      <h2 class="section-heading" id="location-title">
        <LocationIcon icon={location.icon} size={17} />
        <span>{location.name}{#if location.assetId} · <code>{location.assetId}</code>{/if}</span>
      </h2>
    </header>
    <div class="panel-body">
      <p>{formatLocationPath(location.id, inventoryStore.locations)}</p>
      {#if location.description}<p>{location.description}</p>{/if}
      {#if children.length}
        <div class="action-row" aria-label="Unterstandorte" role="group">
          {#each children as child (child.id)}
            <a class="btn" href={resolve('/standort/[locationId]', { locationId: child.id })}>
              <LocationIcon icon={child.icon} size={15} /> {child.name}
            </a>
          {/each}
        </div>
      {/if}
    </div>
  </section>
  <section class="panel" aria-labelledby="contents-title">
    <header class="panel-titlebar">
      <h2 class="section-heading" id="contents-title"><Boxes size={17} aria-hidden="true" /> Inhalt</h2>
      <span>{quantity} Stück{#if children.length} inkl. Unterstandorte{/if}</span>
    </header>
    <div class="panel-body">
      {#if contents.length}
        <AssetGrid summaries={contents} locations={inventoryStore.locations} labels={inventoryStore.labels}
          photoUrls={inventoryStore.photoUrls} viewMode="table" />
      {:else}
        <p>Diesem Standort sind noch keine Artikel zugeordnet.</p>
      {/if}
    </div>
  </section>
{:else}
  <p class="notice error" role="alert">Standort „{reference}“ wurde nicht gefunden.</p>
{/if}
