<script lang="ts">
  import Pagination from './Pagination.svelte';
  import { inventoryStore } from '../store.svelte';
  import { loadVisiblePhoto } from '../visible-photo';
  import LocationIcon from './LocationIcon.svelte';
  import LocationPath from './LocationPath.svelte';
  import { resolve } from '$app/paths';
  import Boxes from '@lucide/svelte/icons/boxes';
  import ExternalLink from '@lucide/svelte/icons/external-link';
  import MapPin from '@lucide/svelte/icons/map-pin';
  import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
  import { INVENTORY_PAGE_SIZE, labelContrastColor, sortAssetSummaries } from '../inventory';
  import type { AssetSortOrder, AssetSummary, InventoryLabel, InventoryLocation } from '../inventory';

  let {
    summaries,
    locations,
    labels,
    viewMode,
    sortOrder = 'name-asc'
  }: {
    summaries: AssetSummary[];
    locations: InventoryLocation[];
    labels: InventoryLabel[];
    viewMode: 'cards' | 'table';
    sortOrder?: AssetSortOrder;
  } = $props();

  let sortedSummaries = $derived(sortAssetSummaries(summaries, sortOrder));
  let page = $state(1);
  const paginationId = $props.id();
  let summariesOnPage = $derived(sortedSummaries.slice((page - 1) * INVENTORY_PAGE_SIZE, page * INVENTORY_PAGE_SIZE));
  $effect(() => {
    void sortedSummaries;
    page = 1;
  });
  let labelMap = $derived(new Map(labels.map(l => [l.id, l])));
</script>

<Pagination total={sortedSummaries.length} bind:page label="Inventar blättern (oben)" id={paginationId} />

{#if !summaries.length}
  <div class="empty-state">
    <Boxes size={28} aria-hidden="true" />
    <p>Keine passenden Assets gefunden.</p>
  </div>
{:else if viewMode === 'cards'}
  <div class="card-grid">
    {#each summariesOnPage as summary (summary.asset.id)}
      {@const thumb = inventoryStore.getThumbnail(summary.asset.primaryPhotoId)}
      <article class="asset-card">
        <div class="card-surface">
          <div class="thumb-wrap" use:loadVisiblePhoto={summary.asset.primaryPhotoId}>
            {#if thumb}
              <img src={thumb} alt={summary.asset.name} loading="lazy" />
            {:else}
              <div class="thumb-placeholder" aria-hidden="true">
                <Boxes size={28} />
              </div>
            {/if}
            <span class="qty-badge">{summary.totalQuantity}×</span>
            {#if summary.hasDefect}
              <span class="alert-badge" title="Defekt gemeldet"><TriangleAlert size={13} /> Defekt</span>
            {/if}
          </div>

          <div class="card-body">
            <div class="asset-chips">
              <span class="asset-chip">{summary.asset.id}</span>
            </div>
            <h3>
              <a href={resolve('/asset/[assetId]', { assetId: summary.asset.id })} class="card-link">
                {summary.asset.name}
              </a>
            </h3>
            {#if summary.asset.manufacturer || summary.asset.modelNumber}
              <p class="subline">{[summary.asset.manufacturer, summary.asset.modelNumber].filter(Boolean).join(' · ')}</p>
            {/if}
            {#if summary.asset.description}
              <p class="description">{summary.asset.description}</p>
            {/if}

            <ul class="location-breakdown">
              {#if summary.placements.length}
                {#each summary.placements as placement, idx (idx)}
                  <li>
                    <MapPin size={13} aria-hidden="true" />
                    <span class="location-quantity">
                      <strong>{placement.quantity}×</strong>
                      <LocationPath locationId={placement.locationId} {locations} linkSegments={true} />
                    </span>
                  </li>
                {/each}
              {/if}
              {#if summary.unassignedQuantity > 0}
                <li>
                  <MapPin size={13} aria-hidden="true" />
                  <span class="location-quantity"><strong>{summary.unassignedQuantity}×</strong><span>Ohne Standort</span></span>
                </li>
              {/if}
              {#if !summary.placements.length && summary.unassignedQuantity === 0}
                <li>
                  <MapPin size={13} aria-hidden="true" />
                  <span>Kein Standort zugewiesen</span>
                </li>
              {/if}
            </ul>

            {#if summary.asset.labelIds.length > 0}
              <div class="meta-footer">
                <div class="label-dots">
                  {#each summary.asset.labelIds as lid (lid)}
                    {@const lbl = labelMap.get(lid)}
                    {#if lbl}
                      <a
                        class="label-pill"
                        href={resolve('/labels/[id]', { id: lbl.id })}
                        style={`--lbl:${lbl.color};--lbl-fg:${labelContrastColor(lbl.color)}`}>
                        {#if lbl.icon}<LocationIcon icon={lbl.icon} size={12} />{/if}
                        {lbl.name}
                      </a>
                    {/if}
                  {/each}
                </div>
              </div>
            {/if}
          </div>
        </div>
      </article>
    {/each}
  </div>
{:else}
  <div class="table-wrap">
    <table class="inventory-table">
      <thead>
        <tr>
          <th>Asset</th>
          <th>Asset-ID</th>
          <th>Gesamt</th>
          <th>Verteilung nach Standort</th>
          <th>Labels</th>
          <th>Links</th>
        </tr>
      </thead>
      <tbody>
        {#each summariesOnPage as summary (summary.asset.id)}
          <tr>
            <td>
              <a href={resolve('/asset/[assetId]', { assetId: summary.asset.id })} class="row-link">
                <strong>{summary.asset.name}</strong>
                {#if summary.asset.description}
                  <small>{summary.asset.description}</small>
                {/if}
              </a>
            </td>
            <td><code>{summary.asset.id}</code></td>
            <td><strong>{summary.totalQuantity}×</strong></td>
            <td>
              <ul class="table-locations">
                {#each summary.placements as placement, idx (idx)}
                  <li class="location-quantity">
                    <strong>{placement.quantity}×</strong>
                    <LocationPath locationId={placement.locationId} {locations} linkSegments={true} />
                  </li>
                {/each}
                {#if summary.unassignedQuantity > 0}
                  <li class="location-quantity"><strong>{summary.unassignedQuantity}×</strong><span>Ohne Standort</span></li>
                {/if}
                {#if !summary.placements.length && summary.unassignedQuantity === 0}
                  <li>—</li>
                {/if}
              </ul>
            </td>
            <td>
              <div class="label-dots">
                {#each summary.asset.labelIds as lid (lid)}
                  {@const lbl = labelMap.get(lid)}
                  {#if lbl}
                    <a
                      class="label-pill"
                      href={resolve('/labels/[id]', { id: lbl.id })}
                      style={`--lbl:${lbl.color};--lbl-fg:${labelContrastColor(lbl.color)}`}>
                      {#if lbl.icon}<LocationIcon icon={lbl.icon} size={12} />{/if}
                      {lbl.name}
                    </a>
                  {/if}
                {/each}
              </div>
            </td>
            <td>
              {#if summary.asset.links.length}
                <span class="link-count"><ExternalLink size={13} aria-hidden="true" /> {summary.asset.links.length}</span>
              {:else}
                —
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}

<Pagination total={sortedSummaries.length} bind:page label="Inventar blättern (unten)" returnTo={paginationId} />

<style>
  .empty-state {
    border: 1px dashed var(--inventory-border);
    border-radius: var(--control-radius);
    padding: 3rem 1rem;
    display: grid;
    justify-items: center;
    gap: var(--space-sm);
    opacity: 0.75;
  }
  .card-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 16.5rem), 1fr));
    gap: var(--space-md);
  }
  .asset-card {
    position: relative;
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
    overflow: hidden;
    display: flex;
  }
  .asset-card:has(.card-link:hover),
  .asset-card:has(.card-link:focus-visible) {
    background: var(--inventory-tint);
  }
  .card-surface {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: stretch;
  }
  .card-link {
    color: inherit;
    text-decoration: none;
  }
  .card-link::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 0;
  }
  .asset-card :global(.segment-link) {
    color: inherit;
  }
  .asset-card :global(.segment-link:hover),
  .asset-card :global(.segment-link:focus-visible) {
    color: var(--inventory-accent);
    text-decoration: none;
  }
  .thumb-wrap {
    position: relative;
    height: 9.5rem;
    background: color-mix(in srgb, currentColor 9%, transparent);
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    border-bottom: 1px solid var(--inventory-divider);
  }
  .thumb-wrap img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    padding: 0.35rem;
  }
  .thumb-placeholder {
    opacity: 0.3;
  }
  .qty-badge {
    position: absolute;
    top: 0.5rem;
    inset-inline-end: 0.5rem;
    background: var(--inventory-accent);
    color: white;
    font-size: 0.8em;
    font-weight: 600;
    padding: 0.15rem 0.45rem;
    border-radius: 999px;
  }
  .alert-badge {
    position: absolute;
    top: 0.5rem;
    inset-inline-start: 0.5rem;
    background: var(--inventory-danger);
    color: white;
    font-size: 0.75em;
    font-weight: 600;
    padding: 0.15rem 0.45rem;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    gap: 0.2rem;
  }
  .card-body {
    padding: var(--space-md);
    display: grid;
    gap: 0.4rem;
    align-content: start;
    flex: 1;
  }
  h3 {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.3;
  }
  .subline,
  .description {
    margin: 0;
  }
  .subline {
    font-size: 0.82em;
    opacity: 0.75;
  }
  .description {
    font-size: 0.88em;
    opacity: 0.85;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .location-breakdown,
  .table-locations {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 0.25rem;
    font-size: 0.9em;
    line-height: 1.25;
    opacity: 0.88;
  }
  .location-breakdown li,
  .location-quantity {
    display: flex;
    align-items: center;
    gap: 0.3rem;
  }
  .location-quantity {
    min-width: 0;
  }
  .location-breakdown li > :global(svg),
  .location-quantity > strong {
    flex: none;
  }
  .meta-footer {
    margin-top: auto;
    padding-top: 0.35rem;
    display: grid;
    gap: 0.35rem;
  }
  .asset-chips,
  .label-dots {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
  }
  .asset-chip {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.8em;
    opacity: 0.75;
  }
  .label-pill {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    font-size: 0.82em;
    font-weight: 500;
    padding: 0.1rem 0.5rem;
    border-radius: 999px;
    background: var(--lbl);
    color: var(--lbl-fg, #111827);
    text-decoration: none;
  }
  .label-pill:hover,
  .label-pill:focus-visible {
    filter: brightness(0.92);
  }
  .table-wrap {
    overflow-x: auto;
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
  }
  .inventory-table {
    width: 100%;
    border-collapse: collapse;
  }
  .inventory-table th,
  .inventory-table td {
    text-align: start;
    padding: var(--space-sm);
    border-bottom: 1px solid var(--inventory-divider);
    vertical-align: top;
  }
  .inventory-table thead {
    background: var(--inventory-tint);
  }
  .inventory-table tbody tr:hover {
    background: var(--inventory-tint);
  }
  .inventory-table td code {
    font-size: 0.85em;
    opacity: 0.75;
    white-space: nowrap;
  }
  .row-link {
    display: grid;
    gap: 0.15rem;
    color: inherit;
    text-decoration: none;
  }
  .row-link:hover strong {
    color: var(--inventory-accent);
  }
  .row-link small {
    opacity: 0.75;
  }
  .link-count {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
  }
</style>
