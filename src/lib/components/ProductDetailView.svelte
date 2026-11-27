<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Check from '@lucide/svelte/icons/check';
  import Copy from '@lucide/svelte/icons/copy';
  import Download from '@lucide/svelte/icons/download';
  import ExternalLink from '@lucide/svelte/icons/external-link';
  import FileText from '@lucide/svelte/icons/file-text';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Plus from '@lucide/svelte/icons/plus';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import LocationIcon from './LocationIcon.svelte';
  import { formatLocationPath, STATUS_LABELS } from '../inventory';
  import type { InventoryFileMeta, InventoryInstance, InventoryLabel, InventoryProduct } from '../inventory';
  import { formatBytes } from '../media';
  import { inventoryStore } from '../store.svelte';

  let {
    product,
    highlightAssetId = null
  }: {
    product: InventoryProduct;
    highlightAssetId?: string | null;
  } = $props();

  let confirmingDelete = $state(false);
  let copiedAssetId = $state<string | null>(null);

  let instances = $derived(inventoryStore.getProductInstances(product.id));
  let files = $derived(inventoryStore.getProductFiles(product.id));
  let productLabels = $derived(
    product.labelIds
      .map(id => inventoryStore.labels.find(l => l.id === id))
      .filter((l): l is InventoryLabel => Boolean(l))
  );
  let photos = $derived(files.filter(f => f.kind === 'photo'));
  let documents = $derived(files.filter(f => f.kind === 'document'));
  let totalQuantity = $derived(instances.reduce((sum, i) => sum + Math.max(0, i.quantity), 0));

  async function copyDeepLink(assetId: string) {
    const path = resolve('/asset/[assetId]', { assetId });
    const url = `${window.location.origin}${path}`;
    await navigator.clipboard?.writeText(url).catch(() => undefined);
    copiedAssetId = assetId;
    setTimeout(() => {
      if (copiedAssetId === assetId) copiedAssetId = null;
    }, 2000);
  }

  async function deleteProduct() {
    const ok = await inventoryStore.removeProductItem(product);
    if (ok) void goto(resolve('/'));
  }

  async function deleteInstance(inst: InventoryInstance) {
    await inventoryStore.removeInstanceItem(inst);
  }

  async function deleteFile(file: InventoryFileMeta) {
    await inventoryStore.removeFile(product, file);
  }
</script>

<div class="breadcrumb-bar">
  <nav class="breadcrumbs" aria-label="Brotkrumen">
    <a href={resolve('/')} class="btn"><ArrowLeft size={15} aria-hidden="true" /> Übersicht</a>
    <span aria-hidden="true">/</span>
    <span>{product.name}</span>
  </nav>

  <div class="header-actions">
    {#if inventoryStore.canEditCore}
      <a href={resolve('/artikel/[id]/bearbeiten', { id: product.id })} class="btn primary">
        <Pencil size={15} aria-hidden="true" /> Bearbeiten
      </a>
    {/if}
  </div>
</div>

<article class="panel">
  <header class="panel-titlebar">
    <div>
      <h2>{product.name}</h2>
      {#if product.manufacturer || product.modelNumber}
        <p class="subtitle">{[product.manufacturer, product.modelNumber].filter(Boolean).join(' · ')}</p>
      {/if}
    </div>
    <span class="total-badge">
      {totalQuantity}× an {instances.length} {instances.length === 1 ? 'Standort' : 'Standorten'}
    </span>
  </header>

  <div class="panel-body">
    <div class="detail-grid">
      <div class="photo-column">
        {#if photos.length}
          {#each photos as photo (photo.id)}
            {@const src = inventoryStore.photoUrls.get(photo.id)}
            <div class="photo-frame">
              {#if src}
                <img {src} alt={photo.name || product.name} />
              {:else}
                <span class="muted">Bild wird geladen …</span>
              {/if}
            </div>
          {/each}
        {:else}
          <div class="photo-frame muted">Kein Produktbild hinterlegt</div>
        {/if}
      </div>

      <div class="info-column">
        {#if productLabels.length}
          <div class="label-row">
            {#each productLabels as lbl (lbl.id)}
              <span class="label-pill" style={`--lbl:${lbl.color}`}>{lbl.name}</span>
            {/each}
          </div>
        {/if}

        {#if product.description}
          <section class="info-block">
            <h3>Beschreibung</h3>
            <p>{product.description}</p>
          </section>
        {/if}

        {#if product.notes}
          <section class="info-block">
            <h3>Notizen</h3>
            <p>{product.notes}</p>
          </section>
        {/if}

        {#if product.links.length}
          <section class="info-block">
            <h3>Links & Dokumentation</h3>
            <ul class="link-list">
              {#each product.links as link, idx (`${link.url}-${idx}`)}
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

        {#if documents.length}
          <section class="info-block">
            <h3>Dateien & Handbücher</h3>
            <ul class="file-list">
              {#each documents as doc (doc.id)}
                <li>
                  <span class="file-info">
                    <FileText size={15} aria-hidden="true" />
                    <span>{doc.name}</span>
                    <small>({formatBytes(doc.size)})</small>
                  </span>
                  <span class="file-actions">
                    <button type="button" disabled={inventoryStore.mutating} onclick={() => inventoryStore.downloadFile(doc)}>
                      <Download size={14} aria-hidden="true" /> Öffnen
                    </button>
                    {#if inventoryStore.canDeleteCore}
                      <button type="button" disabled={inventoryStore.mutating} title="Datei löschen" onclick={() => deleteFile(doc)}>
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    {/if}
                  </span>
                </li>
              {/each}
            </ul>
          </section>
        {/if}
      </div>
    </div>
  </div>
</article>

<section class="panel" aria-labelledby="instances-heading">
  <header class="panel-titlebar">
    <h3 id="instances-heading">Standorte & Exemplare</h3>
    {#if inventoryStore.canEditCore}
      <a href={resolve('/artikel/[id]/standort', { id: product.id })} class="btn">
        <Plus size={15} aria-hidden="true" /> Weiterer Standort
      </a>
    {/if}
  </header>

  <div class="panel-body">
    {#if instances.length}
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Asset-ID</th>
              <th>Standort</th>
              <th>Menge</th>
              <th>Ausführung / Hinweis</th>
              <th>Status</th>
              <th>Aktionen</th>
            </tr>
          </thead>
          <tbody>
            {#each instances as inst (inst.id)}
              <tr class:highlighted={highlightAssetId === inst.assetId}>
                <td>
                  <div class="asset-cell">
                    {#if inst.assetId}
                      <a href={resolve('/asset/[assetId]', { assetId: inst.assetId })} class="asset-link">
                        <code>{inst.assetId}</code>
                      </a>
                      <button
                        type="button"
                        class="mini-btn"
                        title="Direktlink für QR-Code kopieren"
                        onclick={() => copyDeepLink(inst.assetId)}>
                        {#if copiedAssetId === inst.assetId}
                          <Check size={13} aria-hidden="true" />
                        {:else}
                          <Copy size={13} aria-hidden="true" />
                        {/if}
                      </button>
                    {:else}
                      <code>—</code>
                    {/if}
                  </div>
                </td>
                <td>
                  <span class="location-cell">
                    <LocationIcon icon={inventoryStore.locations.find(l => l.id === inst.locationId)?.icon} size={14} />
                    <span>{formatLocationPath(inst.locationId, inventoryStore.locations)}</span>
                  </span>
                </td>
                <td><strong>{inst.quantity}×</strong></td>
                <td>
                  {inst.variant || '—'}
                  {#if inst.serialNumber}
                    <div class="submeta">SN: {inst.serialNumber}</div>
                  {/if}
                </td>
                <td>
                  <span class={`status-badge status-${inst.status}`}>{STATUS_LABELS[inst.status]}</span>
                  {#if inst.statusNote}
                    <div class="submeta">{inst.statusNote}</div>
                  {/if}
                </td>
                <td>
                  <div class="row-actions">
                    {#if inventoryStore.canEditCore}
                      <a
                        href={resolve('/artikel/[id]/standort/[instanceId]', { id: product.id, instanceId: inst.id })}
                        class="btn mini-btn"
                        title="Standortposition bearbeiten">
                        <Pencil size={14} aria-hidden="true" />
                      </a>
                    {/if}
                    {#if inventoryStore.canDeleteCore}
                      <button
                        type="button"
                        class="mini-btn"
                        disabled={inventoryStore.mutating}
                        title="Standortposition löschen"
                        onclick={() => deleteInstance(inst)}>
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    {/if}
                  </div>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else}
      <p class="muted">Diesem Artikel sind noch keine Standorte zugeordnet.</p>
    {/if}

    {#if inventoryStore.canDeleteCore}
      <div class="danger-zone">
        {#if confirmingDelete}
          <span>Artikel inklusive aller Standorte und Anhänge endgültig löschen?</span>
          <div class="row-actions">
            <button type="button" class="danger" disabled={inventoryStore.mutating} onclick={deleteProduct}>
              Endgültig löschen
            </button>
            <button type="button" onclick={() => (confirmingDelete = false)}>Abbrechen</button>
          </div>
        {:else}
          <button type="button" disabled={inventoryStore.mutating} onclick={() => (confirmingDelete = true)}>
            <Trash2 size={15} aria-hidden="true" /> Artikel löschen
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
  .link-list,
  .file-list {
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
  .file-list li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-sm);
    padding: 0.45rem 0.65rem;
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
  }
  .file-info,
  .file-actions,
  .row-actions,
  .asset-cell,
  .header-actions,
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
  tr.highlighted {
    background: var(--inventory-tint-strong);
  }
  .asset-link {
    color: var(--inventory-accent);
    text-decoration: none;
  }
  .asset-link:hover {
    text-decoration: underline;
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
    border-color: #b45309;
    color: #b45309;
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
