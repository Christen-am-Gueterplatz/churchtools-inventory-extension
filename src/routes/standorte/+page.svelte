<script lang="ts">
  import { goto } from '$app/navigation';
  import LocationPath from '../../lib/components/LocationPath.svelte';
  import FolderTree from '@lucide/svelte/icons/folder-tree';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Plus from '@lucide/svelte/icons/plus';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import LocationIcon from '../../lib/components/LocationIcon.svelte';
  import { formatLocationPath } from '../../lib/inventory';
  import type { InventoryLocation } from '../../lib/inventory';
  import { formatPageTitle } from '../../lib/title';
  import { inventoryStore } from '../../lib/store.svelte';

  let localError = $state('');

  let sortedLocations = $derived(
    [...inventoryStore.locations].sort((a, b) =>
      formatLocationPath(a.id, inventoryStore.locations).localeCompare(
        formatLocationPath(b.id, inventoryStore.locations),
        'de'
      )
    )
  );

  onMount(() => {
    const id = page.url.searchParams.get('bearbeiten');
    if (id) void goto(resolve('/standorte/[id]/bearbeiten', { id }), { replaceState: true });
  });

  async function tryDelete(loc: InventoryLocation) {
    localError = '';
    if (inventoryStore.locations.some(other => other.parentId === loc.id)) {
      localError = `„${loc.name}“ hat noch Unterstandorte. Bitte verschiebe oder lösche diese zuerst.`;
      return;
    }
    const usedCount = inventoryStore.assets.filter(asset =>
      asset.placements.some(p => p.locationId === loc.id)
    ).length;
    if (usedCount > 0) {
      localError = `„${loc.name}“ wird noch von ${usedCount} Assets verwendet.`;
      return;
    }
    if (window.confirm(`Standort „${loc.name}“ endgültig löschen?`)) {
      await inventoryStore.removeLocationItem(loc);
    }
  }
</script>

<svelte:head><title>{formatPageTitle('Standorte verwalten · Inventar')}</title></svelte:head>

<div class="breadcrumb-bar">
  <nav class="breadcrumbs" aria-label="Brotkrumen">
    <a href={resolve('/')} class="btn"><ArrowLeft size={15} aria-hidden="true" /> Übersicht</a>
    <span aria-hidden="true">/</span>
    <span aria-current="page">Standorte verwalten</span>
  </nav>
</div>

{#if localError}
  <p class="notice error" role="alert">{localError}</p>
{/if}

<section class="panel" aria-labelledby="loc-list-title">
  <header class="panel-titlebar">
    <h2 class="section-heading" id="loc-list-title"><FolderTree size={16} aria-hidden="true" /> Vorhandene Standorte ({sortedLocations.length})</h2>
    <a class="btn primary" href={resolve('/standorte/neu')}><Plus size={16} aria-hidden="true" /> Standort anlegen</a>
  </header>
  <div class="panel-body">
    <ul class="item-list">
      {#each sortedLocations as loc (loc.id)}
        <li>
          <div class="item-main">
            <span class="loc-icon-badge"><LocationIcon icon={loc.icon} size={16} /></span>
            <a href={resolve('/standort/[locationId]', { locationId: loc.assetId || loc.id })}>
              <strong><LocationPath locationId={loc.id} locations={inventoryStore.locations} /></strong>
            </a>
            {#if loc.assetId}<code>{loc.assetId}</code>{/if}
            {#if loc.description}<small>{loc.description}</small>{/if}
          </div>
          <div class="action-row">
            <a class="btn" href={resolve('/standorte/[id]/bearbeiten', { id: loc.id })}>
              <Pencil size={14} aria-hidden="true" /> Bearbeiten
            </a>
            <button type="button" disabled={inventoryStore.mutating} class="list-action-danger" aria-label={`Standort ${loc.name} löschen`} onclick={() => tryDelete(loc)}>
              <Trash2 size={14} aria-hidden="true" /> Löschen
            </button>
          </div>
        </li>
      {/each}
    </ul>
  </div>
</section>

<style>
  .item-list {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: var(--space-sm);
  }
  .item-list li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-sm);
    padding: 0.55rem 0.75rem;
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
  }
  .item-main {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-sm);
  }
  .loc-icon-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.9rem;
    height: 1.9rem;
    border-radius: var(--control-radius);
    background: var(--inventory-tint);
  }
  .item-main code {
    font-size: 0.85em;
    opacity: 0.8;
  }
  .item-main small {
    opacity: 0.75;
  }
</style>
