<script lang="ts">
  import { resolve } from '$app/paths';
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
  <details open class="panel">
    <summary>
      <span class="summary-name">
        <LocationIcon icon={child.location.icon} size={16} />
        {child.location.name}
      </span>
      <span class="summary-quantity">{child.totalQuantity} Stück</span>
    </summary>
    <div class="panel-body">
      <a class="btn location-link" href={resolve('/standort/[locationId]', { locationId: child.location.assetId || child.location.id })}>
        Standort öffnen <ArrowUpRight size={14} aria-hidden="true" />
      </a>
      <LocationContents node={child} {filters} {assetsByLocation} />
    </div>
  </details>
{/each}

<style>
  summary {
    padding: var(--space-md) var(--space-lg);
    background: var(--inventory-tint);
    cursor: pointer;
  }
  details[open] > summary {
    border-bottom: 1px solid var(--inventory-divider);
  }
  .summary-name,
  .summary-quantity {
    display: inline-flex;
    align-items: center;
    gap: var(--space-xs);
    margin-inline-start: var(--space-xs);
  }
  .summary-name {
    font-weight: 600;
  }
  .summary-quantity {
    font-size: .9em;
  }
  .location-link {
    justify-self: start;
  }
</style>
