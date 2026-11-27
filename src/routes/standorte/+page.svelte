<script lang="ts">
  import LocationPath from '../../lib/components/LocationPath.svelte';
  import { tick } from 'svelte';
  import AssetIdField from '../../lib/components/AssetIdField.svelte';
  import MapPin from '@lucide/svelte/icons/map-pin';
  import FolderTree from '@lucide/svelte/icons/folder-tree';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Plus from '@lucide/svelte/icons/plus';
  import Save from '@lucide/svelte/icons/save';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import LocationIcon from '../../lib/components/LocationIcon.svelte';
  import LocationIconPicker from '../../lib/components/LocationIconPicker.svelte';
  import { collectLocationSubtreeIds, formatLocationPath } from '../../lib/inventory';
  import type { InventoryLocation } from '../../lib/inventory';
  import { DEFAULT_LOCATION_ICON } from '../../lib/location-icons';
  import { formatPageTitle } from '../../lib/title';
  import { inventoryStore } from '../../lib/store.svelte';

  let editing = $state<InventoryLocation | null>(null);
  let nameInput: HTMLInputElement;
  let name = $state('');
  let assetId = $state('');
  let parentId = $state('');
  let description = $state('');
  let icon = $state(DEFAULT_LOCATION_ICON);
  let localError = $state('');

  $effect(() => {
    if (!editing) assetId = inventoryStore.suggestedAssetId;
  });

  let sortedLocations = $derived(
    [...inventoryStore.locations].sort((a, b) =>
      formatLocationPath(a.id, inventoryStore.locations).localeCompare(
        formatLocationPath(b.id, inventoryStore.locations),
        'de'
      )
    )
  );

  let disallowedParents = $derived(
    editing ? collectLocationSubtreeIds(editing.id, inventoryStore.locations) : new Set<string>()
  );

  async function startEdit(loc: InventoryLocation) {
    localError = '';
    editing = loc;
    name = loc.name;
    assetId = loc.assetId;
    parentId = loc.parentId ?? '';
    description = loc.description;
    icon = loc.icon || DEFAULT_LOCATION_ICON;
    await tick();
    nameInput?.focus();
  }

  onMount(() => {
    const id = page.url.searchParams.get('bearbeiten');
    const location = inventoryStore.locations.find(item => item.id === id);
    if (location) startEdit(location);
  });

  function resetForm() {
    localError = '';
    editing = null;
    name = '';
    assetId = inventoryStore.suggestedAssetId;
    parentId = '';
    description = '';
    icon = DEFAULT_LOCATION_ICON;
  }

  async function submitForm(event: Event) {
    event.preventDefault();
    localError = '';
    if (!name.trim()) {
      localError = 'Bitte gib einen Standortnamen ein.';
      return;
    }
    const ok = await inventoryStore.saveLocationItem({
      id: editing?.id,
      recordId: editing?.recordId,
      name: name.trim(),
      assetId: assetId.trim(),
      parentId: parentId || null,
      description: description.trim(),
      icon: icon || DEFAULT_LOCATION_ICON
    });
    if (ok) resetForm();
  }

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

<section class="panel" aria-labelledby="loc-form-title">
  <header class="panel-titlebar">
    <h2 class="section-heading" id="loc-form-title"><MapPin size={16} aria-hidden="true" /> {editing ? `Standort bearbeiten: ${editing.name}` : 'Neuen Standort anlegen'}</h2>
  </header>
  <form class="panel-body" onsubmit={submitForm}>
    <div class="cols">
      <label>Name * <input type="text" bind:this={nameInput} bind:value={name} required placeholder="z. B. Technikschrank" /></label>
      <label>Übergeordneter Standort
        <select bind:value={parentId}>
          <option value="">Keiner (oberste Ebene)</option>
          {#each sortedLocations as loc (loc.id)}
            {#if !disallowedParents.has(loc.id)}
              <option value={loc.id}>{formatLocationPath(loc.id, inventoryStore.locations)}</option>
            {/if}
          {/each}
        </select>
      </label>
      <AssetIdField bind:value={assetId} currentLocationId={editing?.id} />
      <label>Beschreibung <input type="text" bind:value={description} placeholder="optional" /></label>
    </div>

    <div class="picker-group">
      <span class="picker-label">Icon</span>
      <LocationIconPicker bind:value={icon} />
    </div>

    <div class="form-actions">
      {#if editing}
        <button type="button" onclick={resetForm}>Abbrechen</button>
      {/if}
      <button type="submit" class="primary" disabled={inventoryStore.mutating}>
        {#if editing}<Save size={15} aria-hidden="true" /> Aktualisieren{:else}<Plus size={15} aria-hidden="true" /> Standort anlegen{/if}
      </button>
    </div>
  </form>
</section>

<section class="panel" aria-labelledby="loc-list-title">
  <header class="panel-titlebar">
    <h2 class="section-heading" id="loc-list-title"><FolderTree size={16} aria-hidden="true" /> Vorhandene Standorte ({sortedLocations.length})</h2>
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
            <button type="button" disabled={inventoryStore.mutating} title="Bearbeiten" onclick={() => startEdit(loc)}>
              <Pencil size={14} aria-hidden="true" /> Bearbeiten
            </button>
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
  .cols {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
    gap: var(--space-sm) var(--space-md);
    align-items: start;
  }
  label {
    display: grid;
    gap: 0.25rem;
    font-weight: 500;
  }
  .picker-group {
    display: grid;
    gap: 0.4rem;
  }
  .picker-label {
    font-weight: 500;
  }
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
