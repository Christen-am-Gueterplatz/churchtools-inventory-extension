<script lang="ts">
  import type { Snippet } from 'svelte';
  import X from '@lucide/svelte/icons/x';

  let {
    title,
    wide = false,
    onClose,
    children
  }: {
    title: string;
    wide?: boolean;
    onClose: () => void;
    children: Snippet;
  } = $props();

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<div
  class="modal-backdrop"
  role="presentation"
  onclick={(event) => {
    if (event.target === event.currentTarget) onClose();
  }}>
  <div class="modal-card" class:wide role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <header class="modal-header">
      <h2 id="modal-title">{title}</h2>
      <button type="button" class="close-btn" aria-label="Dialog schließen" onclick={onClose}>
        <X size={18} aria-hidden="true" />
      </button>
    </header>
    <div class="modal-body">
      {@render children()}
    </div>
  </div>
</div>

<style>
  .modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 1000;
    background: rgba(15, 23, 42, 0.55);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
  }
  .modal-card {
    background: Canvas;
    color: CanvasText;
    border: 1px solid var(--inventory-border);
    border-radius: 0.45rem;
    width: min(100%, 40rem);
    max-height: 90vh;
    display: flex;
    flex-direction: column;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
  }
  .modal-card.wide {
    width: min(100%, 56rem);
  }
  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-sm);
    padding: var(--space-md) var(--space-lg);
    border-bottom: 1px solid var(--inventory-divider);
  }
  h2 {
    margin: 0;
    font-size: 1.15rem;
    font-weight: 600;
  }
  .close-btn {
    min-height: 2rem;
    min-width: 2rem;
    padding: 0.25rem;
    border-color: transparent;
  }
  .modal-body {
    padding: var(--space-lg);
    overflow-y: auto;
    display: grid;
    gap: var(--space-md);
  }
</style>
