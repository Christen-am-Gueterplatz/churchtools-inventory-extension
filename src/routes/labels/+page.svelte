<script lang="ts">
  import Tags from '@lucide/svelte/icons/tags';
  import { resolve } from '$app/paths';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Plus from '@lucide/svelte/icons/plus';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import LocationIcon from '../../lib/components/LocationIcon.svelte';
  import { inventoryStore } from '../../lib/store.svelte';
  import { formatPageTitle } from '../../lib/title';

  let sortedLabels = $derived(
    [...inventoryStore.labels].sort((a, b) => a.name.localeCompare(b.name, 'de'))
  );

</script>

<svelte:head><title>{formatPageTitle('Labels verwalten · Inventar')}</title></svelte:head>

<div class="breadcrumb-bar">
  <nav class="breadcrumbs" aria-label="Brotkrumen">
    <a href={resolve('/')} class="btn"><ArrowLeft size={15} aria-hidden="true" /> Übersicht</a>
    <span aria-hidden="true">/</span>
    <span aria-current="page">Labels verwalten</span>
  </nav>
</div>

<section class="panel" aria-labelledby="lbl-list-title">
  <header class="panel-titlebar">
    <h2 class="section-heading" id="lbl-list-title"><Tags size={16} aria-hidden="true" /> Vorhandene Labels ({sortedLabels.length})</h2>
    <a class="btn primary" href={resolve('/labels/neu')}><Plus size={16} aria-hidden="true" /> Label anlegen</a>
  </header>
  <div class="panel-body">
    <ul class="item-list">
      {#each sortedLabels as lbl (lbl.id)}
        <li>
          <a class="lbl-link" href={resolve('/labels/[id]', { id: lbl.id })}>
            <span class="dot" style={`background:${lbl.color}`}></span>
            {#if lbl.icon}<LocationIcon icon={lbl.icon} size={14} />{/if}
            <strong>{lbl.name}</strong>
            {#if lbl.description}<small>{lbl.description}</small>{/if}
          </a>
          <span class="action-row">
            <a class="btn" href={resolve('/labels/[id]/bearbeiten', { id: lbl.id })}>
              <Pencil size={14} aria-hidden="true" /> Bearbeiten
            </a>
            {#if !inventoryStore.isDemo}
              <button type="button" disabled={inventoryStore.mutating} class="list-action-danger" aria-label={`Label ${lbl.name} löschen`} onclick={() => {
                if (window.confirm(`Label „${lbl.name}“ endgültig löschen?`)) void inventoryStore.removeLabelItem(lbl);
              }}>
                <Trash2 size={14} aria-hidden="true" /> Löschen
              </button>
            {/if}
          </span>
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
  .lbl-link {
    display: inline-flex;
    align-items: center;
    gap: var(--space-sm);
    color: inherit;
    text-decoration: none;
  }
  .lbl-link:hover strong,
  .lbl-link:focus-visible strong {
    color: var(--inventory-accent);
  }
  .dot {
    width: 0.85rem;
    height: 0.85rem;
    border-radius: 999px;
  }
</style>
