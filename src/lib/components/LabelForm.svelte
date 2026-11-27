<script lang="ts">
  import { goto } from '$app/navigation';
  import Tag from '@lucide/svelte/icons/tag';
  import { resolve } from '$app/paths';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Plus from '@lucide/svelte/icons/plus';
  import Save from '@lucide/svelte/icons/save';
  import type { InventoryLabel } from '../inventory';
  import { inventoryStore } from '../store.svelte';
  import { formatPageTitle } from '../title';
  import LocationIconPicker from './LocationIconPicker.svelte';

  let { editing }: { editing?: InventoryLabel } = $props();
  let name = $state('');
  let color = $state('#425d8b');
  let description = $state('');
  let icon = $state('tag');

  $effect(() => {
    if (editing) {
      name = editing.name;
      color = editing.color || '#425d8b';
      description = editing.description;
      icon = editing.icon || 'tag';
    }
  });

  async function submitForm(event: Event) {
    event.preventDefault();
    if (!name.trim()) return;
    const ok = await inventoryStore.saveLabelItem({
      id: editing?.id,
      recordId: editing?.recordId,
      name: name.trim(),
      color,
      description: description.trim(),
      icon: icon.trim() || undefined
    });
    if (ok) void goto(resolve('/labels'));
  }
</script>

<svelte:head><title>{formatPageTitle(editing ? 'Label bearbeiten · Inventar' : 'Label anlegen · Inventar')}</title></svelte:head>

<div class="breadcrumb-bar">
  <nav class="breadcrumbs" aria-label="Brotkrumen">
    <a href={resolve('/')} class="btn"><ArrowLeft size={15} aria-hidden="true" /> Übersicht</a>
    <span aria-hidden="true">/</span>
    <a href={resolve('/labels')}>Labels</a>
    <span aria-hidden="true">/</span>
    {#if editing}
      <a href={resolve('/labels/[id]', { id: editing.id })}>{editing.name}</a>
      <span aria-hidden="true">/</span>
      <span aria-current="page">Bearbeiten</span>
    {:else}
      <span aria-current="page">Neu</span>
    {/if}
  </nav>
</div>

<section class="panel" aria-labelledby="lbl-form-title">
  <header class="panel-titlebar">
    <h2 class="section-heading" id="lbl-form-title"><Tag size={16} aria-hidden="true" /> {editing ? `Label bearbeiten: ${editing.name}` : 'Neues Label anlegen'}</h2>
  </header>
  <form class="panel-body" onsubmit={submitForm}>
    <div class="row">
      <label class="grow">Name * <input type="text" bind:value={name} required placeholder="z. B. Lichttechnik" /></label>
      <label>Farbe <input type="color" bind:value={color} /></label>
    </div>
    <label>Beschreibung <input type="text" bind:value={description} placeholder="optional" /></label>
    <div class="picker-group">
      <span class="picker-label">Icon</span>
      <LocationIconPicker bind:value={icon} defaultIcon="tag" />
    </div>
    <div class="form-actions">
      <a class="btn" href={resolve('/labels')}>Abbrechen</a>
      <button type="submit" class="primary" disabled={inventoryStore.mutating}>
        {#if editing}<Save size={15} aria-hidden="true" /> Speichern{:else}<Plus size={15} aria-hidden="true" /> Label anlegen{/if}
      </button>
    </div>
  </form>
</section>

<style>
  .row {
    display: flex;
    gap: var(--space-sm);
    align-items: end;
  }
  .grow {
    flex: 1;
  }
  label {
    display: grid;
    gap: 0.25rem;
    font-weight: 500;
  }
  input[type='color'] {
    height: var(--control-height);
    width: 3.5rem;
    padding: 0.15rem;
    background: transparent;
    border: 1px solid var(--inventory-border);
    border-radius: var(--control-radius);
  }
  .picker-group {
    display: grid;
    gap: 0.4rem;
  }
  .picker-label {
    font-weight: 500;
  }
</style>
