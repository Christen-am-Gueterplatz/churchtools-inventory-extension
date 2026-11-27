<script lang="ts">
  import { tick } from 'svelte';
  import Tag from '@lucide/svelte/icons/tag';
  import Tags from '@lucide/svelte/icons/tags';
  import { resolve } from '$app/paths';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Plus from '@lucide/svelte/icons/plus';
  import Save from '@lucide/svelte/icons/save';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import type { InventoryLabel } from '../../lib/inventory';
  import { inventoryStore } from '../../lib/store.svelte';
  import { formatPageTitle } from '../../lib/title';

  let editing = $state<InventoryLabel | null>(null);
  let nameInput: HTMLInputElement;
  let name = $state('');
  let color = $state('#425d8b');
  let description = $state('');

  let sortedLabels = $derived(
    [...inventoryStore.labels].sort((a, b) => a.name.localeCompare(b.name, 'de'))
  );

  async function startEdit(lbl: InventoryLabel) {
    editing = lbl;
    name = lbl.name;
    color = lbl.color || '#425d8b';
    description = lbl.description;
    await tick();
    nameInput?.focus();
  }

  function resetForm() {
    editing = null;
    name = '';
    color = '#425d8b';
    description = '';
  }

  async function submitForm(event: Event) {
    event.preventDefault();
    if (!name.trim()) return;
    const ok = await inventoryStore.saveLabelItem({
      id: editing?.id,
      recordId: editing?.recordId,
      name: name.trim(),
      color,
      description: description.trim()
    });
    if (ok) resetForm();
  }
</script>

<svelte:head><title>{formatPageTitle('Labels verwalten · Inventar')}</title></svelte:head>

<div class="breadcrumb-bar">
  <nav class="breadcrumbs" aria-label="Brotkrumen">
    <a href={resolve('/')} class="btn"><ArrowLeft size={15} aria-hidden="true" /> Übersicht</a>
    <span aria-hidden="true">/</span>
    <span aria-current="page">Labels verwalten</span>
  </nav>
</div>

<section class="panel" aria-labelledby="lbl-form-title">
  <header class="panel-titlebar">
    <h2 class="section-heading" id="lbl-form-title"><Tag size={16} aria-hidden="true" /> {editing ? `Label bearbeiten: ${editing.name}` : 'Neues Label anlegen'}</h2>
  </header>
  <form class="panel-body" onsubmit={submitForm}>
    <div class="row">
      <label class="grow">Name * <input type="text" bind:this={nameInput} bind:value={name} required placeholder="z. B. Lichttechnik" /></label>
      <label>Farbe <input type="color" bind:value={color} /></label>
    </div>
    <label>Beschreibung <input type="text" bind:value={description} placeholder="optional" /></label>
    <div class="form-actions">
      {#if editing}
        <button type="button" onclick={resetForm}>Abbrechen</button>
      {/if}
      <button type="submit" class="primary" disabled={inventoryStore.mutating}>
        {#if editing}<Save size={15} aria-hidden="true" /> Aktualisieren{:else}<Plus size={15} aria-hidden="true" /> Label anlegen{/if}
      </button>
    </div>
  </form>
</section>

<section class="panel" aria-labelledby="lbl-list-title">
  <header class="panel-titlebar">
    <h2 class="section-heading" id="lbl-list-title"><Tags size={16} aria-hidden="true" /> Vorhandene Labels ({sortedLabels.length})</h2>
  </header>
  <div class="panel-body">
    <ul class="item-list">
      {#each sortedLabels as lbl (lbl.id)}
        <li>
          <span class="lbl-name">
            <span class="dot" style={`background:${lbl.color}`}></span>
            <strong>{lbl.name}</strong>
            {#if lbl.description}<small>{lbl.description}</small>{/if}
          </span>
          <span class="action-row">
            <button type="button" disabled={inventoryStore.mutating} title="Bearbeiten" onclick={() => startEdit(lbl)}>
              <Pencil size={14} aria-hidden="true" /> Bearbeiten
            </button>
            <button type="button" disabled={inventoryStore.mutating} class="list-action-danger" aria-label={`Label ${lbl.name} löschen`} onclick={() => {
              if (window.confirm(`Label „${lbl.name}“ endgültig löschen?`)) void inventoryStore.removeLabelItem(lbl);
            }}>
              <Trash2 size={14} aria-hidden="true" /> Löschen
            </button>
          </span>
        </li>
      {/each}
    </ul>
  </div>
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
  .lbl-name {
    display: inline-flex;
    align-items: center;
    gap: var(--space-sm);
  }
  .dot {
    width: 0.85rem;
    height: 0.85rem;
    border-radius: 999px;
  }
</style>
