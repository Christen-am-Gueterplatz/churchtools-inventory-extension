<script lang="ts">
  import { resolve } from '$app/paths';
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import LocationIcon from './LocationIcon.svelte';
  import LocationTreeNode from './LocationTreeNode.svelte';
  import type { LocationTreeNode as TreeNode } from '../inventory';

  let {
    node,
    selectedLocationId,
    collapsedIds,
    depth = 0,
    onSelect,
    onToggleCollapse
  }: {
    node: TreeNode;
    selectedLocationId: string | null;
    collapsedIds: Set<string>;
    depth?: number;
    onSelect: (id: string | null) => void;
    onToggleCollapse: (id: string) => void;
  } = $props();

  let hasChildren = $derived(node.children.length > 0);
  let collapsed = $derived(collapsedIds.has(node.location.id));
  let selected = $derived(selectedLocationId === node.location.id);
</script>

<li class="tree-item">
  <div class="tree-row" class:selected style={`--depth:${depth}`}>
    {#if hasChildren}
      <button
        type="button"
        class="chevron"
        aria-label={collapsed ? `${node.location.name} aufklappen` : `${node.location.name} einklappen`}
        aria-expanded={!collapsed}
        onclick={() => onToggleCollapse(node.location.id)}>
        {#if collapsed}
          <ChevronRight size={15} aria-hidden="true" />
        {:else}
          <ChevronDown size={15} aria-hidden="true" />
        {/if}
      </button>
    {:else}
      <span class="chevron-spacer" aria-hidden="true"></span>
    {/if}

    <button
      type="button"
      class="node-btn"
      aria-current={selected ? 'true' : undefined}
      onclick={() => onSelect(node.location.id)}>
      <span class="node-icon"><LocationIcon icon={node.location.icon} size={14} /></span>
      <span class="node-name">{node.location.name}</span>
      <span class="node-count" title="Gesamtstückzahl an diesem Standort inklusive Unterstandorte">
        {node.totalQuantity}
      </span>
    </button>
    <a class="btn detail-link" href={resolve('/standort/[locationId]', { locationId: node.location.assetId || node.location.id })}
      aria-label={`Standort ${node.location.name} öffnen`} title="Standort öffnen">
      <ArrowUpRight size={14} aria-hidden="true" />
    </a>
  </div>

  {#if hasChildren && !collapsed}
    <ul class="tree-children">
      {#each node.children as child (child.location.id)}
        <LocationTreeNode
          node={child}
          {selectedLocationId}
          {collapsedIds}
          depth={depth + 1}
          {onSelect}
          {onToggleCollapse} />
      {/each}
    </ul>
  {/if}
</li>

<style>
  .detail-link {
    flex: none;
    min-height: 1.75rem;
    padding: var(--space-xs);
    border-color: transparent;
  }
  .tree-item {
    list-style: none;
  }
  .tree-row {
    display: flex;
    align-items: center;
    gap: 2px;
    padding-inline-start: calc(var(--depth, 0) * 0.9rem);
    border-radius: var(--control-radius);
  }
  .tree-row.selected {
    background: var(--inventory-tint-strong);
  }
  .chevron {
    flex: none;
    width: 1.65rem;
    height: 1.65rem;
    min-height: 1.65rem;
    padding: 0;
    border: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    border-radius: var(--control-radius);
  }
  .chevron :global(svg),
  .node-icon {
    flex: none;
    display: inline-flex;
    align-items: center;
  }
  .chevron-spacer {
    flex: none;
    width: 1.65rem;
  }
  .node-btn {
    flex: 1;
    min-width: 0;
    min-height: 1.85rem;
    padding: 0.2rem 0.45rem;
    border: 0;
    background: transparent;
    display: flex;
    align-items: center;
    gap: 0.4rem;
    text-align: start;
    justify-content: flex-start;
  }
  .node-btn:hover {
    background: transparent;
  }
  .chevron:hover {
    background: var(--inventory-tint);
  }
  @media (hover: hover) {
    .tree-row:not(.selected):has(> .node-btn:hover) {
      background: var(--inventory-tint);
    }
  }
  .node-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .node-count {
    flex: none;
    font-size: 0.8em;
    opacity: 0.75;
    padding: 0.05rem 0.4rem;
    border-radius: 999px;
    background: var(--inventory-tint);
  }
  .tree-children {
    margin: 0;
    padding: 0;
  }
  @media (max-width: 860px) {
    .node-btn,
    .chevron,
    .detail-link {
      min-height: 2.75rem;
    }
    .chevron,
    .chevron-spacer,
    .detail-link {
      width: 2rem;
    }
  }
</style>
