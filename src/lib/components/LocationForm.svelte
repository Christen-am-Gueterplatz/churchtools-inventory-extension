<script lang="ts">
  import { goto } from '$app/navigation';
  import AssetIdField from '../components/AssetIdField.svelte';
  import MapPin from '@lucide/svelte/icons/map-pin';
  import { resolve } from '$app/paths';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Plus from '@lucide/svelte/icons/plus';
  import Save from '@lucide/svelte/icons/save';
  import LocationIconPicker from '../components/LocationIconPicker.svelte';
  import { collectLocationSubtreeIds, formatLocationPath } from '../inventory';
  import type { InventoryLocation } from '../inventory';
  import { DEFAULT_LOCATION_ICON } from '../location-icons';
  import { formatPageTitle } from '../title';
  import { inventoryStore } from '../store.svelte';

  let { editing }: { editing?: InventoryLocation } = $props();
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

  $effect(() => {
    if (editing) {
      name = editing.name;
      assetId = editing.assetId;
      parentId = editing.parentId ?? '';
      description = editing.description;
      icon = editing.icon || DEFAULT_LOCATION_ICON;
    }
  });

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
    if (ok) void goto(resolve('/standorte'));
  }
</script>

<svelte:head><title>{formatPageTitle(editing ? 'Standort bearbeiten · Inventar' : 'Standort anlegen · Inventar')}</title></svelte:head>

<div class="breadcrumb-bar">
  <nav class="breadcrumbs" aria-label="Brotkrumen">
    <a href={resolve('/')} class="btn"><ArrowLeft size={15} aria-hidden="true" /> Übersicht</a>
    <span aria-hidden="true">/</span>
    <a href={resolve('/standorte')}>Standorte</a>
    <span aria-hidden="true">/</span>
    {#if editing}
      <a href={resolve('/standort/[locationId]', { locationId: editing.assetId || editing.id })}>{editing.name}</a>
      <span aria-hidden="true">/</span>
      <span aria-current="page">Bearbeiten</span>
    {:else}
      <span aria-current="page">Neu</span>
    {/if}
  </nav>
</div>

{#if localError}<p class="notice error" role="alert">{localError}</p>{/if}

<section class="panel" aria-labelledby="loc-form-title">
  <header class="panel-titlebar">
    <h2 class="section-heading" id="loc-form-title"><MapPin size={16} aria-hidden="true" /> {editing ? `Standort bearbeiten: ${editing.name}` : 'Neuen Standort anlegen'}</h2>
  </header>
  <form class="panel-body" onsubmit={submitForm}>
    <div class="cols">
      <label>Name * <input type="text" bind:value={name} required placeholder="z. B. Technikschrank" /></label>
      <label>Übergeordneter Standort
        <select bind:value={parentId}>
          <option value="">Keiner (oberste Ebene)</option>
          {#each sortedLocations as loc (loc.id)}
            {#if !disallowedParents.has(loc.id)}
              <option value={loc.id}>{formatLocationPath(loc.id, inventoryStore.locations, ' › ')}</option>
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
      <a class="btn" href={resolve('/standorte')}>Abbrechen</a>
      <button type="submit" class="primary" disabled={inventoryStore.mutating}>
        {#if editing}<Save size={15} aria-hidden="true" /> Speichern{:else}<Plus size={15} aria-hidden="true" /> Standort anlegen{/if}
      </button>
    </div>
  </form>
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
</style>
