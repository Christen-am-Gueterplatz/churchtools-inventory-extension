<script lang="ts">
  import { resolve } from '$app/paths';
  import { tick } from 'svelte';
  import { SvelteSet } from 'svelte/reactivity';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import FolderTree from '@lucide/svelte/icons/folder-tree';
  import Layers from '@lucide/svelte/icons/layers';
  import Settings2 from '@lucide/svelte/icons/settings-2';
  import LocationTreeNode from './LocationTreeNode.svelte';
  import type { LocationTreeNode as TreeNode } from '../inventory';

  let {
    tree,
    totalQuantity,
    selectedLocationId,
    selectedLocationName,
    canManageLocations,
    onSelect
  }: {
    tree: TreeNode[];
    totalQuantity: number;
    selectedLocationId: string | null;
    selectedLocationName?: string;
    canManageLocations: boolean;
    onSelect: (id: string | null) => void;
  } = $props();

  const treeId = $props.id();
  let expanded = $state(false);
  const collapsedIds = new SvelteSet<string>();

  async function selectLocation(id: string | null) {
    const wasExpanded = expanded;
    onSelect(id);
    expanded = false;
    if (wasExpanded) {
      await tick();
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  function toggleCollapse(id: string) {
    if (collapsedIds.has(id)) collapsedIds.delete(id);
    else collapsedIds.add(id);
  }
</script>

<aside class="panel location-panel" class:expanded aria-label="Standorte">
  <div class="panel-titlebar">
    <h2 class="section-heading" id="locations-heading"><FolderTree size={17} aria-hidden="true" /> Standorte</h2>
    <button type="button" class="mobile-location-toggle" aria-expanded={expanded} aria-controls={treeId}
      onclick={() => (expanded = !expanded)}>
      <FolderTree size={16} aria-hidden="true" />
      <span>{selectedLocationName ?? 'Alle Standorte'}</span>
      <ChevronDown size={16} aria-hidden="true" />
    </button>
    {#if canManageLocations}
      <a href={resolve('/standorte')} class="btn icon-btn location-manage" title="Standorte verwalten">
        <Settings2 size={15} aria-hidden="true" />
        <span>Verwalten</span>
      </a>
    {/if}
  </div>

  <nav id={treeId} class="panel-body tree-body" aria-label="Standorthierarchie">
    <ul class="tree-root">
      <li class="tree-item">
        <button
          type="button"
          class="all-btn"
          class:selected={selectedLocationId === null}
          onclick={() => selectLocation(null)}>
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
          onSelect={selectLocation}
          onToggleCollapse={toggleCollapse} />
      {/each}
    </ul>
  </nav>
</aside>

<style>
  .mobile-location-toggle {
    display: none;
  }
  @media (max-width: 860px) {
    h2 {
      display: none;
    }
    .mobile-location-toggle {
      display: flex;
      flex: 1 1 100%;
      justify-content: space-between;
      min-height: 2.75rem;
    }
    .mobile-location-toggle span {
      margin-inline-end: auto;
    }
    .mobile-location-toggle[aria-expanded="true"] :global(svg:last-child) {
      transform: rotate(180deg);
    }
    .location-panel:not(.expanded) .tree-body,
    .location-panel:not(.expanded) .location-manage {
      display: none;
    }
    .location-panel:not(.expanded) :global(.panel-titlebar) {
      border-bottom: 0;
    }
    .location-panel .all-btn {
      min-height: 2.75rem;
    }
  }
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
