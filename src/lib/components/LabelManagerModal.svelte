<script lang="ts">
  import Pencil from '@lucide/svelte/icons/pencil';
  import Plus from '@lucide/svelte/icons/plus';
  import Save from '@lucide/svelte/icons/save';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import ModalDialog from './ModalDialog.svelte';
  import type { InventoryLabel } from '../inventory';

  let {
    labels,
    busy,
    onClose,
    onSave,
    onDelete
  }: {
    labels: InventoryLabel[];
    busy: boolean;
    onClose: () => void;
    onSave: (label: Omit<InventoryLabel, 'id'> & { id?: string }) => void;
    onDelete: (label: InventoryLabel) => void;
  } = $props();

  let editing = $state<InventoryLabel | null>(null);
  let name = $state('');
  let color = $state('#425d8b');
  let description = $state('');

  let sortedLabels = $derived([...labels].sort((a, b) => a.name.localeCompare(b.name, 'de')));

  function startEdit(lbl: InventoryLabel) {
    editing = lbl;
    name = lbl.name;
    color = lbl.color || '#425d8b';
    description = lbl.description;
  }

  function resetForm() {
    editing = null;
    name = '';
    color = '#425d8b';
    description = '';
  }

  function submitForm(event: Event) {
    event.preventDefault();
    if (!name.trim()) return;
    onSave({
      id: editing?.id,
      recordId: editing?.recordId,
      name: name.trim(),
      color,
      description: description.trim()
    });
    resetForm();
  }
</script>

<ModalDialog title="Labels verwalten" {onClose}>
  <form class="lbl-form" onsubmit={submitForm}>
    <div class="row">
      <label class="grow">Name * <input type="text" bind:value={name} required placeholder="z. B. Lichttechnik" /></label>
      <label>Farbe <input type="color" bind:value={color} /></label>
    </div>
    <label>Beschreibung <input type="text" bind:value={description} placeholder="optional" /></label>
    <div class="actions">
      {#if editing}
        <button type="button" onclick={resetForm}>Abbrechen</button>
      {/if}
      <button type="submit" class="primary" disabled={busy}>
        {#if editing}<Save size={15} /> Aktualisieren{:else}<Plus size={15} /> Label anlegen{/if}
      </button>
    </div>
  </form>

  <ul class="lbl-list">
    {#each sortedLabels as lbl (lbl.id)}
      <li>
        <span class="lbl-name">
          <span class="dot" style={`background:${lbl.color}`}></span>
          <strong>{lbl.name}</strong>
          {#if lbl.description}<small>{lbl.description}</small>{/if}
        </span>
        <span class="row-actions">
          <button type="button" disabled={busy} title="Bearbeiten" onclick={() => startEdit(lbl)}>
            <Pencil size={14} aria-hidden="true" />
          </button>
          <button type="button" disabled={busy} title="Löschen" onclick={() => onDelete(lbl)}>
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </span>
      </li>
    {/each}
  </ul>
</ModalDialog>

<style>
  .lbl-form {
    display: grid;
    gap: var(--space-sm);
    padding: var(--space-md);
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
  }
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
    gap: 0.2rem;
    font-weight: 500;
  }
  input[type='text'] {
    box-sizing: border-box;
    width: 100%;
    padding: 0.4rem 0.55rem;
    font: inherit;
    font-weight: 400;
    color: inherit;
    background: transparent;
    border: 1px solid var(--inventory-border);
    border-radius: var(--control-radius);
  }
  input[type='color'] {
    height: var(--control-height);
    width: 3.2rem;
    padding: 0.15rem;
    background: transparent;
    border: 1px solid var(--inventory-border);
    border-radius: var(--control-radius);
  }
  .actions,
  .row-actions {
    display: flex;
    gap: var(--space-xs);
    justify-content: flex-end;
  }
  .lbl-list {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 0.35rem;
  }
  .lbl-list li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-sm);
    padding: 0.4rem 0.6rem;
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
  }
  .lbl-name {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
  }
  .dot {
    width: 0.75rem;
    height: 0.75rem;
    border-radius: 999px;
  }
</style>
