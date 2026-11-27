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
    display: inline;
    overflow-wrap: anywhere;
  }
  .path :global(svg) {
    display: inline-block;
    vertical-align: -.15em;
    margin-inline: .15em;
  }
</style>
