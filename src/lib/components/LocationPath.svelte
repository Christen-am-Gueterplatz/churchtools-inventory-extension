<script lang="ts">
  import { resolve } from '$app/paths';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import { locationPathParts } from '../inventory';
  import type { InventoryLocation } from '../inventory';

  let { locationId, locations, linkSegments = false }: {
    locationId: string | null;
    locations: InventoryLocation[];
    linkSegments?: boolean | 'ancestors';
  } = $props();

  let parts = $derived(locationPathParts(locationId, locations));
  let chain = $derived.by(() => {
    if (!linkSegments || !locationId) return [];
    const byId = new Map(locations.map(l => [l.id, l]));
    const result: InventoryLocation[] = [];
    let current = byId.get(locationId);
    while (current && !result.some(l => l.id === current!.id)) {
      result.unshift(current);
      current = current.parentId ? byId.get(current.parentId) : undefined;
    }
    return result;
  });
</script>

{#if linkSegments && chain.length}
  <span class="path" aria-label={chain.map(l => l.name).join(', ')}>
    {#each chain as loc, index (loc.id)}
      {#if index > 0}<ChevronRight size={14} aria-hidden="true" />{/if}
      {#if linkSegments === true || index < chain.length - 1}
        <a class="segment-link" href={resolve('/standort/[locationId]', { locationId: loc.assetId || loc.id })}>{loc.name}</a>
      {:else}
        <span aria-current="location">{loc.name}</span>
      {/if}
    {/each}
  </span>
{:else if parts.length}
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
  .segment-link {
    position: relative;
    z-index: 1;
    color: var(--inventory-accent);
    text-decoration: none;
  }
  .segment-link:hover,
  .segment-link:focus-visible {
    text-decoration: underline;
    text-underline-offset: 2px;
  }
</style>
