<script lang="ts">
  import LocationPath from './LocationPath.svelte';
  import { goto } from '$app/navigation';
  import Download from '@lucide/svelte/icons/download';
  import Printer from '@lucide/svelte/icons/printer';
  import MapPin from '@lucide/svelte/icons/map-pin';
  import { resolve } from '$app/paths';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Check from '@lucide/svelte/icons/check';
  import Copy from '@lucide/svelte/icons/copy';
  import ExternalLink from '@lucide/svelte/icons/external-link';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import { assetUrl, downloadAssetLabel } from '../asset-labels';
  import LocationIcon from './LocationIcon.svelte';
  import {
    formatLocationPath,
    formatPurchaseDate,
    formatPurchasePrice,
    resolveAssetTotalQuantity,
    STATUS_LABELS
  } from '../inventory';
  import type { Asset, InventoryLabel } from '../inventory';
  import { inventoryStore } from '../store.svelte';

  let { asset }: { asset: Asset } = $props();

  let labelError = $state(false);
  let exportingLabel = $state(false);
  let confirmingDelete = $state(false);
  let copiedAssetId = $state(false);

  let photos = $derived(inventoryStore.getAssetPhotos(asset.id));
  let primaryPhoto = $derived(photos.find(p => p.id === asset.primaryPhotoId) ?? photos[0] ?? null);
  let assetLabels = $derived(
    asset.labelIds
      .map(id => inventoryStore.labels.find(l => l.id === id))
      .filter((l): l is InventoryLabel => Boolean(l))
  );
  let sortedPlacements = $derived(
    [...asset.placements].sort((a, b) =>
      formatLocationPath(a.locationId, inventoryStore.locations).localeCompare(
        formatLocationPath(b.locationId, inventoryStore.locations),
        'de'
      )
    )
  );
  let stockTotals = $derived(resolveAssetTotalQuantity(asset));
  let formattedPrice = $derived(formatPurchasePrice(asset.purchasePrice));
  let formattedPurchaseDate = $derived(formatPurchaseDate(asset.purchaseDate));

  async function copyDeepLink() {
    const url = assetUrl(asset.id);
    await navigator.clipboard?.writeText(url).catch(() => undefined);
    copiedAssetId = true;
    setTimeout(() => {
      copiedAssetId = false;
    }, 2000);
  }

  async function exportLabel() {
    exportingLabel = true;
    labelError = false;
    try {
      await downloadAssetLabel(asset);
    } catch {
      labelError = true;
    } finally {
      exportingLabel = false;
    }
  }

  async function deleteAsset() {
    const ok = await inventoryStore.removeAssetItem(asset);
    if (ok) void goto(resolve('/'));
  }
</script>

<div class="breadcrumb-bar">
  <nav class="breadcrumbs" aria-label="Brotkrumen">
    <a href={resolve('/')} class="btn"><ArrowLeft size={15} aria-hidden="true" /> Übersicht</a>
    <span aria-hidden="true">/</span>
    <span>{asset.id} · {asset.name}</span>
  </nav>

  <div class="action-row">
    <button type="button" class="btn" disabled={exportingLabel} onclick={exportLabel}><Download size={16} aria-hidden="true" /> Etikett herunterladen</button>
    <a class="btn" href={resolve(`/etiketten?artikel=${encodeURIComponent(asset.id)}`)}><Printer size={16} aria-hidden="true" /> Etikettenbogen</a>
    {#if inventoryStore.canEditCore}
      <a href={resolve('/asset/[assetId]/bearbeiten', { assetId: asset.id })} class="btn primary">
        <Pencil size={15} aria-hidden="true" /> Bearbeiten
      </a>
    {/if}
  </div>
</div>

{#if labelError}<p class="notice error" role="alert">Das Etiketten-PDF konnte nicht erstellt werden.</p>{/if}

<article class="panel">
  <header class="panel-titlebar">
    <div>
      <div class="title-with-asset">
        <h2>{asset.name}</h2>
        <span class="asset-cell">
          <code>{asset.id}</code>
          <button
            type="button"
            class="mini-btn"
            title="Direktlink für QR-Code kopieren"
            onclick={copyDeepLink}>
            {#if copiedAssetId}
              <Check size={13} aria-hidden="true" />
            {:else}
              <Copy size={13} aria-hidden="true" />
            {/if}
          </button>
        </span>
      </div>
      {#if asset.manufacturer || asset.modelNumber}
        <p class="subtitle">{[asset.manufacturer, asset.modelNumber].filter(Boolean).join(' · ')}</p>
      {/if}
    </div>
    <span class="total-badge">
      {stockTotals.totalQuantity} Stück gesamt · {sortedPlacements.length} {sortedPlacements.length === 1 ? 'Standort' : 'Standorte'}
    </span>
  </header>

  <div class="panel-body">
    <div class="detail-grid">
      <div class="photo-column">
        {#if primaryPhoto}
          {@const src = inventoryStore.photoUrls.get(primaryPhoto.id)}
          <div class="photo-frame">
            {#if src}
              <img {src} alt={primaryPhoto.name || asset.name} />
            {:else}
              <span class="muted">Bild wird geladen …</span>
            {/if}
          </div>
        {:else}
          <div class="photo-frame muted">Kein Bild hinterlegt</div>
        {/if}
      </div>

      <div class="info-column">
        {#if assetLabels.length}
          <div class="label-row">
            {#each assetLabels as lbl (lbl.id)}
              <span class="label-pill" style={`--lbl:${lbl.color}`}>{lbl.name}</span>
            {/each}
          </div>
        {/if}

        {#if formattedPrice}
          <section class="info-block">
            <h3>Kaufpreis</h3>
            <p>{formattedPrice}</p>
          </section>
        {/if}

        {#if formattedPurchaseDate}
          <section class="info-block">
            <h3>Im Bestand seit</h3>
            <p>{formattedPurchaseDate}</p>
          </section>
        {/if}

        {#if asset.description || asset.notes}
          <div class="info-block">
            <h3>Beschreibung</h3>
            <p class="multiline-text">{[asset.description, asset.notes].filter(Boolean).join('\n\n')}</p>
          </div>
        {/if}

        {#if asset.links.length}
          <section class="info-block">
            <h3>Links & Dokumentation</h3>
            <ul class="link-list">
              {#each asset.links as link, idx (`${link.url}-${idx}`)}
                <li>
                  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
                  <a href={link.url} target="_blank" rel="external noopener noreferrer">
                    <ExternalLink size={14} aria-hidden="true" />
                    <span>{link.label || link.url}</span>
                  </a>
                </li>
              {/each}
            </ul>
          </section>
        {/if}
      </div>
    </div>
  </div>
</article>

<section class="panel" aria-labelledby="placements-heading">
  <header class="panel-titlebar">
    <div>
      <h3 class="section-heading" id="placements-heading"><MapPin size={16} aria-hidden="true" /> Standortverteilung ({stockTotals.assignedQuantity} von {stockTotals.totalQuantity} Stück)</h3>
      {#if stockTotals.unassignedQuantity > 0}
        <p class="subtitle">{stockTotals.unassignedQuantity}× noch keinem Standort zugewiesen</p>
      {/if}
    </div>
    {#if inventoryStore.canEditCore}
      <a href={resolve('/asset/[assetId]/bearbeiten', { assetId: asset.id })} class="btn">
        <Pencil size={15} aria-hidden="true" /> Verteilung bearbeiten
      </a>
    {/if}
  </header>

  <div class="panel-body">
    {#if sortedPlacements.length}
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Standort</th>
              <th>Menge</th>
              <th>Notizen</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {#each sortedPlacements as placement, idx (idx)}
              <tr>
                <td>
                  <span class="location-cell">
                    <LocationIcon icon={inventoryStore.locations.find(l => l.id === placement.locationId)?.icon} size={14} />
                    <LocationPath locationId={placement.locationId} locations={inventoryStore.locations} />
                  </span>
                </td>
                <td><strong>{placement.quantity}×</strong></td>
                <td>
                  <div class="multiline-text">{placement.variant || '—'}</div>
                  {#if placement.serialNumber}
                    <div class="submeta">SN: {placement.serialNumber}</div>
                  {/if}
                </td>
                <td>
                  <span class={`status-badge status-${placement.status}`}>{STATUS_LABELS[placement.status]}</span>
                  {#if placement.statusNote}
                    <div class="submeta">{placement.statusNote}</div>
                  {/if}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else}
      <p class="muted">Diesem Asset sind noch keine Standorte zugeordnet.</p>
    {/if}

    {#if inventoryStore.canDeleteCore}
      <div class="danger-zone">
        {#if confirmingDelete}
          <span>Asset inklusive aller Standortzuordnungen und Fotos endgültig löschen?</span>
          <div class="row-actions">
            <button type="button" class="danger" disabled={inventoryStore.mutating} onclick={deleteAsset}>
              <Trash2 size={15} aria-hidden="true" /> Endgültig löschen
            </button>
            <button type="button" onclick={() => (confirmingDelete = false)}>Abbrechen</button>
          </div>
        {:else}
          <button type="button" class="list-action-danger" disabled={inventoryStore.mutating} onclick={() => (confirmingDelete = true)}>
            <Trash2 size={15} aria-hidden="true" /> Asset löschen
          </button>
        {/if}
      </div>
    {/if}
  </div>
</section>

<style>
  h2,
  h3 {
    margin: 0;
  }
  h2 {
    font-size: 1.2rem;
    font-weight: 600;
  }
  .title-with-asset {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-sm);
  }
  .subtitle {
    margin-top: 0.2rem;
    opacity: 0.75;
    font-size: 0.92em;
  }
  .total-badge {
    font-weight: 600;
    font-size: 0.9em;
    padding: 0.2rem 0.65rem;
    border-radius: 999px;
    background: var(--inventory-tint-strong);
  }
  .detail-grid {
    display: grid;
    grid-template-columns: minmax(0, 18rem) minmax(0, 1fr);
    gap: var(--space-xl);
    align-items: start;
  }
  @media (max-width: 740px) {
    .detail-grid {
      grid-template-columns: 1fr;
    }
  }
  .photo-column {
    display: grid;
    gap: var(--space-sm);
  }
  .photo-frame {
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
    min-height: 12rem;
    padding: var(--space-sm);
    display: flex;
    align-items: center;
    justify-content: center;
    background: color-mix(in srgb, currentColor 4%, transparent);
  }
  .photo-frame img {
    max-width: 100%;
    max-height: 18rem;
    object-fit: contain;
  }
  .info-column {
    display: grid;
    gap: var(--space-md);
  }
  .label-row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }
  .label-pill {
    font-size: 0.82em;
    padding: 0.12rem 0.55rem;
    border-radius: 999px;
    border: 1px solid color-mix(in srgb, var(--lbl) 55%, transparent);
    background: color-mix(in srgb, var(--lbl) 18%, transparent);
  }
  .info-block {
    display: grid;
    gap: 0.3rem;
  }
  .info-block h3 {
    font-size: 0.95rem;
    font-weight: 600;
  }
  .info-block p {
    white-space: pre-wrap;
  }
  .link-list {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 0.35rem;
  }
  .link-list a {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    color: var(--inventory-accent);
    word-break: break-all;
  }
  .row-actions,
  .asset-cell,
  .location-cell {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
  }
  .table-wrap {
    overflow-x: auto;
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
  }
  table {
    width: 100%;
    border-collapse: collapse;
  }
  th,
  td {
    padding: 0.55rem 0.7rem;
    border-bottom: 1px solid var(--inventory-divider);
    text-align: start;
    vertical-align: middle;
  }
  thead {
    background: var(--inventory-tint);
  }
  .multiline-text {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .submeta {
    font-size: 0.8em;
    opacity: 0.75;
  }
  .status-badge {
    font-size: 0.8em;
    padding: 0.1rem 0.5rem;
    border-radius: 999px;
    border: 1px solid var(--inventory-divider);
  }
  .status-defect {
    border-color: var(--inventory-danger);
    color: var(--inventory-danger);
  }
  .status-loaned {
    border-color: var(--inventory-warning);
    color: var(--inventory-warning);
  }
  .mini-btn {
    min-height: 1.85rem;
    padding: 0.2rem 0.45rem;
  }
  .danger-zone {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-sm);
    padding-top: var(--space-md);
    border-top: 1px solid var(--inventory-divider);
  }
  .muted {
    opacity: 0.7;
  }
</style>
