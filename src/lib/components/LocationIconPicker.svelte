<script lang="ts">
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import ChevronUp from '@lucide/svelte/icons/chevron-up';
  import Search from '@lucide/svelte/icons/search';
  import LocationIcon from './LocationIcon.svelte';
  import {
    COMMON_ICON_NODES,
    DEFAULT_LOCATION_ICON,
    getLocationIconOption,
    loadAllLucideIcons,
    searchLucideIcons
  } from '../location-icons';
  import type { IconCatalog } from '../location-icons';

  let { value = $bindable(DEFAULT_LOCATION_ICON) }: { value: string } = $props();

  let open = $state(false);
  let searchQuery = $state('');
  let limit = $state(96);
  let catalog = $state<IconCatalog | undefined>();
  let loadingCatalog = $state(false);

  let selectedId = $derived(value?.trim() || DEFAULT_LOCATION_ICON);
  let selectedMeta = $derived(getLocationIconOption(selectedId));

  let activeCatalog = $derived(catalog ?? COMMON_ICON_NODES);
  let totalCount = $derived(Object.keys(activeCatalog).length);
  let matchingNames = $derived(searchLucideIcons(activeCatalog, searchQuery, limit));

  async function togglePicker() {
    open = !open;
    if (open && !catalog && !loadingCatalog) {
      loadingCatalog = true;
      try {
        catalog = await loadAllLucideIcons();
      } finally {
        loadingCatalog = false;
      }
    }
  }

  function selectIcon(id: string) {
    value = id;
    open = false;
  }
</script>

<div class="picker-wrap">
  <div class="picker-trigger-row">
    <button
      type="button"
      class="picker-trigger"
      aria-expanded={open}
      onclick={togglePicker}>
      <span class="preview-badge"><LocationIcon icon={selectedId} size={17} /></span>
      <span class="trigger-text">
        <strong>{selectedMeta.label}</strong>
        {#if selectedMeta.label !== selectedId}
          <small>{selectedId}</small>
        {/if}
      </span>
      {#if open}
        <ChevronUp size={16} aria-hidden="true" />
      {:else}
        <ChevronDown size={16} aria-hidden="true" />
      {/if}
    </button>
  </div>

  {#if open}
    <div class="picker-panel">
      <div class="picker-search-row">
        <label class="search-box">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            bind:value={searchQuery}
            oninput={() => (limit = 96)}
            placeholder="Icon suchen (z. B. camera, speaker, keller, licht, strom …)"
            aria-label="Lucide-Icon suchen" />
        </label>
        <span class="count-hint">
          {loadingCatalog ? 'Lade alle Icons …' : `${totalCount} Icons verfügbar`}
        </span>
      </div>

      {#if matchingNames.length}
        <div class="icon-grid" role="group" aria-label="Verfügbare Icons">
          {#each matchingNames as iconName (iconName)}
            {@const isSelected = selectedId === iconName}
            {@const node = activeCatalog[iconName]}
            <button
              type="button"
              class="icon-tile"
              class:selected={isSelected}
              title={iconName}
              aria-label={iconName}
              aria-pressed={isSelected}
              onclick={() => selectIcon(iconName)}>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true">
                {#each node as [tag, attrs], index (index)}
                  <svelte:element this={tag} {...attrs} />
                {/each}
              </svg>
              <span class="tile-label">{iconName}</span>
            </button>
          {/each}
        </div>
        {#if matchingNames.length >= limit && limit < totalCount}
          <div class="load-more-row">
            <button type="button" onclick={() => (limit += 96)}>Weitere Icons anzeigen</button>
          </div>
        {/if}
      {:else}
        <p class="empty-hint">Kein passendes Icon für „{searchQuery}“ gefunden.</p>
      {/if}
    </div>
  {/if}
</div>

<style>
  .picker-wrap {
    display: grid;
    gap: var(--space-sm);
  }
  .picker-trigger-row {
    display: flex;
    align-items: center;
  }
  .picker-trigger {
    justify-content: flex-start;
    gap: var(--space-sm);
    min-width: min(100%, 18rem);
    padding: 0.35rem 0.65rem;
  }
  .preview-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.75rem;
    height: 1.75rem;
    border-radius: var(--control-radius);
    background: var(--inventory-tint);
  }
  .trigger-text {
    flex: 1;
    text-align: start;
    display: flex;
    align-items: baseline;
    gap: 0.45rem;
  }
  .trigger-text small {
    opacity: 0.7;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.8em;
  }
  .picker-panel {
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
    padding: var(--space-md);
    display: grid;
    gap: var(--space-sm);
    background: color-mix(in srgb, currentColor 2%, transparent);
  }
  .picker-search-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-sm);
  }
  .search-box {
    flex: 1 1 16rem;
    display: flex;
    align-items: center;
    gap: var(--space-xs);
    border: 1px solid var(--inventory-border);
    border-radius: var(--control-radius);
    padding-inline: var(--space-sm);
    min-height: var(--control-height);
  }
  .search-box input {
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    width: 100%;
    outline: none;
  }
  .count-hint {
    font-size: 0.82em;
    opacity: 0.75;
  }
  .icon-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(5.5rem, 1fr));
    gap: 0.35rem;
    max-height: 18rem;
    overflow-y: auto;
    padding: 2px;
  }
  .icon-tile {
    flex-direction: column;
    min-height: 4rem;
    padding: 0.4rem 0.25rem;
    gap: 0.25rem;
  }
  .icon-tile.selected {
    background: var(--inventory-tint-strong);
    border-color: var(--inventory-accent);
  }
  .tile-label {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.72em;
    opacity: 0.85;
  }
  .load-more-row {
    display: flex;
    justify-content: center;
  }
  .empty-hint {
    margin: 0;
    opacity: 0.75;
  }
</style>
