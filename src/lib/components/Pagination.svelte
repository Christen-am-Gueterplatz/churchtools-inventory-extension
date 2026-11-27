<script lang="ts">
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import { INVENTORY_PAGE_SIZE } from '../inventory';

  let { total, page = $bindable(1), label }: {
    total: number;
    page?: number;
    label: string;
  } = $props();

  let pageCount = $derived(Math.ceil(total / INVENTORY_PAGE_SIZE));
  let firstItem = $derived((page - 1) * INVENTORY_PAGE_SIZE + 1);
</script>

{#if pageCount > 1}
  <nav class="pagination" aria-label={label}>
    <button type="button" disabled={page <= 1} onclick={() => (page -= 1)}>
      <ChevronLeft size={16} aria-hidden="true" /> Zurück
    </button>
    <span aria-live="polite">{firstItem}–{Math.min(firstItem + INVENTORY_PAGE_SIZE - 1, total)} von {total}</span>
    <button type="button" disabled={page >= pageCount} onclick={() => (page += 1)}>
      Weiter <ChevronRight size={16} aria-hidden="true" />
    </button>
  </nav>
{/if}

<style>
  .pagination {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--space-sm);
    margin-block: var(--space-sm);
  }
  .pagination span { font-size: .9em; }
</style>
