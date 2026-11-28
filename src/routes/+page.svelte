<script lang="ts">
  import AssetGrid from '../lib/components/AssetGrid.svelte';
  import InventoryFilters from '../lib/components/InventoryFilters.svelte';
  import LocationTree from '../lib/components/LocationTree.svelte';
  import type { AssetSortOrder } from '../lib/inventory';
  import { inventoryStore } from '../lib/store.svelte';

  let sortOrder = $state<AssetSortOrder>('name-asc');
</script>

<div class="workspace-grid">
  <LocationTree
    tree={inventoryStore.locationTree}
    totalQuantity={inventoryStore.totalQuantity}
    selectedLocationId={inventoryStore.selectedLocationId}
    selectedLocationName={inventoryStore.locations.find(location => location.id === inventoryStore.selectedLocationId)?.name}
    canManageLocations={inventoryStore.canManageLocations}
    onSelect={(id) => (inventoryStore.selectedLocationId = id)} />

  <div class="main-col">
    <InventoryFilters
      bind:query={inventoryStore.query}
      bind:selectedLabelId={inventoryStore.selectedLabelId}
      bind:selectedStatus={inventoryStore.selectedStatus}
      bind:viewMode={inventoryStore.viewMode}
      bind:sortOrder
      labels={inventoryStore.labels}
      locationId={inventoryStore.selectedLocationId ?? undefined}
      onResetLocation={() => (inventoryStore.selectedLocationId = null)}
      canCreateProduct={inventoryStore.canEditCore}
      canManageLabels={inventoryStore.canManageLabels}
      onExportCsv={() => inventoryStore.exportCsv()}
      onExportJson={() => inventoryStore.exportJson()} />

    <AssetGrid
      summaries={inventoryStore.summaries}
      locations={inventoryStore.locations}
      labels={inventoryStore.labels}
      viewMode={inventoryStore.viewMode}
      {sortOrder} />
  </div>
</div>

<style>
  .workspace-grid {
    display: grid;
    grid-template-columns: minmax(15rem, 18rem) minmax(0, 1fr);
    gap: var(--space-lg);
    align-items: start;
  }
  .main-col {
    display: grid;
    gap: var(--space-md);
    min-width: 0;
  }
  @media (max-width: 860px) {
    .workspace-grid {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-md);
    }
    .main-col {
      display: contents;
    }
    .main-col > :global(.toolbar-actions) {
      grid-area: 1 / 1;
    }
  }
</style>
