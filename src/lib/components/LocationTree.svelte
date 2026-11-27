<script lang="ts">
  import { resolve } from '$app/paths';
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
    onSelect
  }: {
    tree: TreeNode[];
    totalQuantity: number;
    selectedLocationId: string | null;
    canManageLocations: boolean;
    onSelect: (id: string | null) => void;
  } = $props();

  const collapsedIds = new SvelteSet<string>();

  function toggleCollapse(id: string) {
    if (collapsedIds.has(id)) collapsedIds.delete(id);
    else collapsedIds.add(id);
  }
</script>

<aside class="panel" aria-labelledby="locations-heading">
  <div class="panel-titlebar">
    <h2 class="section-heading" id="locations-heading"><FolderTree size={17} aria-hidden="true" /> Standorte</h2>
    {#if canManageLocations}
      <a href={resolve('/standorte')} class="btn icon-btn" title="Standorte verwalten">
        <Settings2 size={15} aria-hidden="true" />
        <span>Verwalten</span>
      </a>
    {/if}
  </div>

  <nav class="panel-body tree-body" aria-label="Standorthierarchie">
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
  .icon-btn {
    min-height: 1.85rem;
    font-size: 0.85em;
    padding: 0.15rem 0.5rem;
  }
  .tree-body,
  .tree-root {
    grid-template-columns: minmax(0, 1fr);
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
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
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
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .all-btn :global(svg),
  .all-count {
    flex: none;
  }
  .all-count {
    font-size: 0.8em;
    opacity: 0.75;
    padding: 0.05rem 0.4rem;
    border-radius: 999px;
    background: var(--inventory-tint);
  }
</style>
