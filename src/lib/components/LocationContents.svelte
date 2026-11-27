<script lang="ts">
  import { resolve } from '$app/paths';
  import { SvelteSet } from 'svelte/reactivity';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import AssetGrid from './AssetGrid.svelte';
  import LocationContents from './LocationContents.svelte';
  import LocationIcon from './LocationIcon.svelte';
  import { filterInventoryAssets } from '../inventory';
  import type { Asset, AssetSortOrder, InstanceStatus, LocationTreeNode } from '../inventory';
  import { inventoryStore } from '../store.svelte';

  let { node, filters, assetsByLocation }: {
    node: LocationTreeNode;
    assetsByLocation: ReadonlyMap<string, Asset[]>;
    filters: {
      query: string;
      selectedLabelId: string | null;
      selectedStatus: InstanceStatus | 'all';
      viewMode: 'cards' | 'table';
      sortOrder: AssetSortOrder;
    };
  } = $props();
  const branchId = $props.id();
  const collapsed = new SvelteSet<string>();

  function toggleBranch(id: string) {
    if (collapsed.has(id)) collapsed.delete(id);
    else collapsed.add(id);
  }

  let articles = $derived(filterInventoryAssets(
    assetsByLocation.get(node.location.id) ?? [],
    inventoryStore.locations,
    inventoryStore.labels,
    {
      locationId: node.location.id,
      includeSubLocations: false,
      query: filters.query,
      labelId: filters.selectedLabelId,
      status: filters.selectedStatus
    }
  ));
</script>

{#if articles.length}
  <AssetGrid summaries={articles} locations={inventoryStore.locations} labels={inventoryStore.labels}
    photoUrls={inventoryStore.photoUrls} viewMode={filters.viewMode} sortOrder={filters.sortOrder} />
{:else if !node.children.length}
  <p>{node.directAssets ? 'Keine Artikel für die gewählten Filter gefunden.' : 'Diesem Standort sind noch keine Artikel zugeordnet.'}</p>
{/if}

{#each node.children as child (child.location.id)}
  {@const id = `${branchId}-${child.location.id}`}
  {@const expanded = !collapsed.has(child.location.id)}
  <div class="panel">
    <div class="branch-header" class:expanded>
      <button type="button" class="branch-toggle" aria-expanded={expanded} aria-controls={id}
        onclick={() => toggleBranch(child.location.id)}>
        {#if expanded}
          <ChevronDown size={16} aria-hidden="true" />
        {:else}
          <ChevronRight size={16} aria-hidden="true" />
        {/if}
        <LocationIcon icon={child.location.icon} size={16} />
        <span class="branch-name">
          {child.location.name} <span class="branch-quantity" title="Stück inklusive Unterstandorte">({child.totalQuantity})</span>
        </span>
      </button>
      <a class="btn branch-link" href={resolve('/standort/[locationId]', { locationId: child.location.assetId || child.location.id })}
        title="Standort öffnen" aria-label={`Standort ${child.location.name} öffnen`}>
        <ArrowUpRight size={16} aria-hidden="true" />
      </a>
    </div>
    <div class="panel-body branch-body" {id} hidden={!expanded}>
      <LocationContents node={child} {filters} {assetsByLocation} />
    </div>
  </div>
{/each}

<style>
  .branch-header {
    display: flex;
    align-items: center;
    gap: var(--space-xs);
    padding-inline-end: var(--space-sm);
    background: var(--inventory-tint);
  }
  .branch-header.expanded {
    border-bottom: 1px solid var(--inventory-divider);
  }
  .branch-toggle {
    flex: 1;
    min-width: 0;
    min-height: 2.75rem;
    justify-content: flex-start;
    padding: var(--space-sm) var(--space-md);
    border: 0;
    text-align: start;
    gap: var(--space-sm);
  }
  .branch-toggle :global(svg),
  .branch-link {
    flex: none;
  }
  .branch-name {
    overflow-wrap: anywhere;
    font-weight: 600;
  }
  .branch-quantity {
    font-size: .9em;
    font-weight: 400;
    white-space: nowrap;
  }
  .branch-link {
    width: var(--control-height);
    padding: 0;
  }
  .branch-body[hidden] {
    display: none;
  }
  @media (max-width: 540px) {
    .branch-toggle { gap: var(--space-xs); }
    .branch-link { width: 2.75rem; min-height: 2.75rem; }
    .branch-body { padding: var(--space-sm); }
  }
</style>
