<script lang="ts">
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import { locationPathParts } from '../inventory';
  import type { InventoryLocation } from '../inventory';

  let { locationId, locations }: {
    locationId: string | null;
    locations: InventoryLocation[];
  } = $props();

  let parts = $derived(locationPathParts(locationId, locations));
</script>

{#if parts.length}
  <span class="path" aria-label={parts.join(', ')}>
    {#each parts as part, index (index)}
      {#if index > 0}<ChevronRight size={14} aria-hidden="true" />{/if}
      <span>{part}</span>
    {/each}
  </span>
{:else}
  Ohne Standort
{/if}

<style>
  .path {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    column-gap: var(--space-xs);
    row-gap: 0.05rem;
    line-height: 1.25;
    vertical-align: middle;
    overflow-wrap: anywhere;
  }
  .path :global(svg) {
    flex: none;
  }
</style>
