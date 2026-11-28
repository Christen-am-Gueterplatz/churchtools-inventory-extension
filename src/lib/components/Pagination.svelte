<script lang="ts">
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import { tick } from 'svelte';
  import { INVENTORY_PAGE_SIZE } from '../inventory';

  let { total, page = $bindable(1), label, id, returnTo }: {
    total: number;
    page?: number;
    label: string;
    id?: string;
    returnTo?: string;
  } = $props();

  let pageCount = $derived(Math.ceil(total / INVENTORY_PAGE_SIZE));
  let firstItem = $derived((page - 1) * INVENTORY_PAGE_SIZE + 1);

  async function changePage(delta: number) {
    page += delta;
    if (!returnTo) return;
    await tick();
    const start = document.getElementById(returnTo);
    start?.focus({ preventScroll: true });
    start?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
</script>

{#if pageCount > 1}
  <nav class="pagination" aria-label={label} {id} tabindex="-1">
    <button type="button" disabled={page <= 1} onclick={() => changePage(-1)}>
      <ChevronLeft size={16} aria-hidden="true" /> Zurück
    </button>
    <span aria-live={returnTo ? undefined : 'polite'}>{firstItem}–{Math.min(firstItem + INVENTORY_PAGE_SIZE - 1, total)} von {total}</span>
    <button type="button" disabled={page >= pageCount} onclick={() => changePage(1)}>
      Weiter <ChevronRight size={16} aria-hidden="true" />
    </button>
  </nav>
{/if}

<style>
  .pagination {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: var(--space-sm);
    margin-block: var(--space-sm);
    scroll-margin-block-start: 5rem;
  }
  .pagination span { font-size: .9em; }
</style>
