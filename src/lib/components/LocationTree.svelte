<script lang="ts">
  import { SvelteSet } from 'svelte/reactivity';
  import FolderTree from '@lucide/svelte/icons/folder-tree';
  import Layers from '@lucide/svelte/icons/layers';
  import Settings2 from '@lucide/svelte/icons/settings-2';
  import LocationTreeNode from './LocationTreeNode.svelte';
  import type { LocationTreeNode as TreeNode } from '../inventory';

  let {
    tree,
    totalQuantity,
    selectedLocationId,
    canManageLocations,
    onSelect,
    onManageLocations
  }: {
    tree: TreeNode[];
    totalQuantity: number;
    selectedLocationId: string | null;
    canManageLocations: boolean;
    onSelect: (id: string | null) => void;
    onManageLocations: () => void;
  } = $props();

  const collapsedIds = new SvelteSet<string>();

  function toggleCollapse(id: string) {
    if (collapsedIds.has(id)) collapsedIds.delete(id);
    else collapsedIds.add(id);
  }
</script>

<aside class="location-panel" aria-labelledby="locations-heading">
  <div class="panel-header">
    <h2 id="locations-heading"><FolderTree size={17} aria-hidden="true" /> Standorte</h2>
    {#if canManageLocations}
      <button type="button" class="icon-btn" title="Standorte verwalten" onclick={onManageLocations}>
        <Settings2 size={15} aria-hidden="true" />
        <span>Verwalten</span>
      </button>
    {/if}
  </div>

  <nav aria-label="Standorthierarchie">
    <ul class="tree-root">
      <li class="tree-item">
        <button
          type="button"
          class="all-btn"
          class:selected={selectedLocationId === null}
          onclick={() => onSelect(null)}>
          <Layers size={15} aria-hidden="true" />
          <span class="all-name">Alle Standorte</span>
          <span class="all-count">{totalQuantity}</span>
        </button>
      </li>
      {#each tree as node (node.location.id)}
        <LocationTreeNode
          {node}
          {selectedLocationId}
          {collapsedIds}
          onSelect={onSelect}
          onToggleCollapse={toggleCollapse} />
      {/each}
    </ul>
  </nav>
</aside>

<style>
  .location-panel {
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
    padding: var(--space-md);
    display: grid;
    gap: var(--space-sm);
    align-content: start;
  }
  .panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-sm);
    padding-bottom: var(--space-sm);
    border-bottom: 1px solid var(--inventory-divider);
  }
  h2 {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
    display: flex;
    align-items: center;
    gap: var(--space-xs);
  }
  .icon-btn {
    min-height: 1.85rem;
    font-size: 0.85em;
    padding: 0.15rem 0.5rem;
  }
  .tree-root {
    margin: 0;
    padding: 0;
    display: grid;
    gap: 2px;
  }
  .tree-item {
    list-style: none;
  }
  .all-btn {
    width: 100%;
    min-height: 2rem;
    border: 0;
    background: transparent;
    padding: 0.25rem 0.5rem;
    display: flex;
    align-items: center;
    gap: 0.45rem;
    text-align: start;
    justify-content: flex-start;
  }
  .all-btn.selected {
    background: var(--inventory-tint-strong);
    font-weight: 600;
  }
  .all-name {
    flex: 1;
  }
  .all-count {
    font-size: 0.8em;
    opacity: 0.75;
    padding: 0.05rem 0.4rem;
    border-radius: 999px;
    background: var(--inventory-tint);
  }
</style>
