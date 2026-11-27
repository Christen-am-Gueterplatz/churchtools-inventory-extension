<script lang="ts">
  import Pencil from '@lucide/svelte/icons/pencil';
  import Plus from '@lucide/svelte/icons/plus';
  import Save from '@lucide/svelte/icons/save';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import ModalDialog from './ModalDialog.svelte';
  import { collectLocationSubtreeIds, formatLocationPath } from '../inventory';
  import type { InventoryInstance, InventoryLocation } from '../inventory';

  let {
    locations,
    instances,
    defaultAssetId,
    busy,
    onClose,
    onSave,
    onDelete
  }: {
    locations: InventoryLocation[];
    instances: InventoryInstance[];
    defaultAssetId: string;
    busy: boolean;
    onClose: () => void;
    onSave: (loc: Omit<InventoryLocation, 'id'> & { id?: string }) => void;
    onDelete: (loc: InventoryLocation) => void;
  } = $props();

  let editing = $state<InventoryLocation | null>(null);
  let name = $state('');
  let assetId = $state('');
  let parentId = $state('');
  let description = $state('');
  let localError = $state('');

  $effect(() => {
    if (!editing) assetId = defaultAssetId;
  });

  let sortedLocations = $derived(
    [...locations].sort((a, b) => formatLocationPath(a.id, locations).localeCompare(formatLocationPath(b.id, locations), 'de'))
  );

  let disallowedParents = $derived(
    editing ? collectLocationSubtreeIds(editing.id, locations) : new Set<string>()
  );

  function startEdit(loc: InventoryLocation) {
    localError = '';
    editing = loc;
    name = loc.name;
    assetId = loc.assetId;
    parentId = loc.parentId ?? '';
    description = loc.description;
  }

  function resetForm() {
    localError = '';
    editing = null;
    name = '';
    assetId = defaultAssetId;
    parentId = '';
    description = '';
  }

  function submitForm(event: Event) {
    event.preventDefault();
    if (!name.trim()) {
      localError = 'Bitte gib einen Standortnamen ein.';
      return;
    }
    onSave({
      id: editing?.id,
      recordId: editing?.recordId,
      name: name.trim(),
      assetId: assetId.trim(),
      parentId: parentId || null,
      description: description.trim()
    });
    resetForm();
  }

  function tryDelete(loc: InventoryLocation) {
    localError = '';
    const hasChildren = locations.some(other => other.parentId === loc.id);
    if (hasChildren) {
      localError = `„${loc.name}“ hat noch Unterstandorte. Bitte verschiebe oder lösche diese zuerst.`;
      return;
    }
    const usedCount = instances.filter(inst => inst.locationId === loc.id).length;
    if (usedCount > 0) {
      localError = `„${loc.name}“ wird noch von ${usedCount} Bestandspositionen verwendet.`;
      return;
    }
    onDelete(loc);
  }
</script>

<ModalDialog title="Standorte verwalten" wide={true} {onClose}>
  {#if localError}
    <p class="form-error" role="alert">{localError}</p>
  {/if}

  <form class="loc-form" onsubmit={submitForm}>
    <h3>{editing ? `Standort bearbeiten: ${editing.name}` : 'Neuer Standort'}</h3>
    <div class="two-cols">
      <label>Name * <input type="text" bind:value={name} required placeholder="z. B. Technikschrank" /></label>
      <label>Übergeordneter Standort
        <select bind:value={parentId}>
          <option value="">Keiner (oberste Ebene)</option>
          {#each sortedLocations as loc (loc.id)}
            {#if !disallowedParents.has(loc.id)}
              <option value={loc.id}>{formatLocationPath(loc.id, locations)}</option>
            {/if}
          {/each}
        </select>
      </label>
      <label>Asset-ID <input type="text" bind:value={assetId} placeholder="z. B. 000-048" /></label>
      <label>Beschreibung <input type="text" bind:value={description} placeholder="optional" /></label>
    </div>
    <div class="actions">
      {#if editing}
        <button type="button" onclick={resetForm}>Abbrechen</button>
      {/if}
      <button type="submit" class="primary" disabled={busy}>
        {#if editing}<Save size={15} /> Aktualisieren{:else}<Plus size={15} /> Standort anlegen{/if}
      </button>
    </div>
  </form>

  <ul class="loc-list">
    {#each sortedLocations as loc (loc.id)}
      <li>
        <div>
          <strong>{formatLocationPath(loc.id, locations)}</strong>
          {#if loc.assetId}<code class="id-tag">{loc.assetId}</code>{/if}
        </div>
        <div class="row-actions">
          <button type="button" disabled={busy} title="Bearbeiten" onclick={() => startEdit(loc)}>
            <Pencil size={14} aria-hidden="true" />
          </button>
          <button type="button" disabled={busy} title="Löschen" onclick={() => tryDelete(loc)}>
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </div>
      </li>
    {/each}
  </ul>
</ModalDialog>

<style>
  .loc-form {
    display: grid;
    gap: var(--space-sm);
    padding: var(--space-md);
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
  }
  h3 {
    margin: 0;
    font-size: 0.95rem;
  }
  .two-cols {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr));
    gap: var(--space-sm);
  }
  label {
    display: grid;
    gap: 0.2rem;
    font-weight: 500;
  }
  input {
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
  .actions,
  .row-actions {
    display: flex;
    gap: var(--space-xs);
    justify-content: flex-end;
  }
  .loc-list {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 0.35rem;
  }
  .loc-list li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-sm);
    padding: 0.4rem 0.6rem;
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
  }
  .id-tag {
    margin-inline-start: 0.4rem;
    font-size: 0.8em;
    opacity: 0.75;
  }
  .form-error {
    margin: 0;
    padding: var(--space-sm);
    border: 1px solid #b91c1c;
    border-radius: var(--control-radius);
    color: #b91c1c;
  }
</style>
