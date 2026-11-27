<script lang="ts">
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import { inventoryStore } from '../store.svelte';

  let { label, prompt, blockedReason = '', onDelete }: {
    label: string;
    prompt: string;
    blockedReason?: string;
    onDelete: () => Promise<void>;
  } = $props();

  let confirming = $state(false);
</script>

<div class="delete-action">
  {#if confirming && !blockedReason}
    <span>{prompt}</span>
    <div class="action-row">
      <button type="button" class="danger" disabled={inventoryStore.mutating} onclick={onDelete}>
        <Trash2 size={15} aria-hidden="true" /> Endgültig löschen
      </button>
      <button type="button" disabled={inventoryStore.mutating} onclick={() => (confirming = false)}>Abbrechen</button>
    </div>
  {:else}
    <button type="button" class="list-action-danger" disabled={inventoryStore.mutating} onclick={() => (confirming = true)}>
      <Trash2 size={15} aria-hidden="true" /> {label}
    </button>
    {#if confirming && blockedReason}
      <p class="notice error" role="alert">{blockedReason}</p>
    {/if}
  {/if}
</div>

<style>
  .delete-action {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-sm);
    margin-top: var(--space-md);
    padding-top: var(--space-md);
    border-top: 1px solid var(--inventory-divider);
  }
  .delete-action .notice {
    flex-basis: 100%;
    margin: 0;
  }
</style>
