<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import Copy from '@lucide/svelte/icons/copy';
  import Download from '@lucide/svelte/icons/download';
  import ExternalLink from '@lucide/svelte/icons/external-link';
  import FileText from '@lucide/svelte/icons/file-text';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Plus from '@lucide/svelte/icons/plus';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import ModalDialog from './ModalDialog.svelte';
  import { formatLocationPath, STATUS_LABELS } from '../inventory';
  import type {
    InventoryFileMeta,
    InventoryInstance,
    InventoryLabel,
    InventoryLocation,
    InventoryProduct
  } from '../inventory';
  import { formatBytes } from '../media';

  let {
    product,
    instances,
    locations,
    labels,
    files,
    photoUrls,
    highlightAssetId,
    canEdit,
    canDelete,
    busy,
    onClose,
    onEditProduct,
    onDeleteProduct,
    onAddInstance,
    onEditInstance,
    onDeleteInstance,
    onDownloadFile,
    onDeleteFile
  }: {
    product: InventoryProduct;
    instances: InventoryInstance[];
    locations: InventoryLocation[];
    labels: InventoryLabel[];
    files: InventoryFileMeta[];
    photoUrls: Map<string, string>;
    highlightAssetId: string | null;
    canEdit: boolean;
    canDelete: boolean;
    busy: boolean;
    onClose: () => void;
    onEditProduct: () => void;
    onDeleteProduct: () => void;
    onAddInstance: () => void;
    onEditInstance: (instance: InventoryInstance) => void;
    onDeleteInstance: (instance: InventoryInstance) => void;
    onDownloadFile: (file: InventoryFileMeta) => void;
    onDeleteFile: (file: InventoryFileMeta) => void;
  } = $props();

  let confirmingDelete = $state(false);
  let copiedAssetId = $state<string | null>(null);

  let productLabels = $derived(
    product.labelIds
      .map(id => labels.find(l => l.id === id))
      .filter((l): l is InventoryLabel => Boolean(l))
  );
  let photos = $derived(files.filter(f => f.kind === 'photo'));
  let documents = $derived(files.filter(f => f.kind === 'document'));
  let totalQuantity = $derived(instances.reduce((sum, i) => sum + Math.max(0, i.quantity), 0));

  async function copyDeepLink(assetId: string) {
    const base = `${window.location.origin}${window.location.pathname}`;
    const url = `${base}#/asset/${encodeURIComponent(assetId)}`;
    await navigator.clipboard?.writeText(url).catch(() => undefined);
    copiedAssetId = assetId;
    setTimeout(() => {
      if (copiedAssetId === assetId) copiedAssetId = null;
    }, 2000);
  }
</script>

<ModalDialog title={product.name} wide={true} {onClose}>
  <div class="detail-top">
    <div class="photo-gallery">
      {#if photos.length}
        {#each photos as photo (photo.id)}
          {@const src = photoUrls.get(photo.id)}
          <div class="photo-box">
            {#if src}
              <img {src} alt={photo.name || product.name} />
            {:else}
              <span class="muted">Bild wird geladen …</span>
            {/if}
          </div>
        {/each}
      {:else}
        <div class="photo-box muted">Kein Produktbild hinterlegt</div>
      {/if}
    </div>

    <div class="info-col">
      {#if product.manufacturer || product.modelNumber}
        <p class="meta-line">
          <strong>Hersteller / Modell:</strong>
          {[product.manufacturer, product.modelNumber].filter(Boolean).join(' · ')}
        </p>
      {/if}

      <p class="meta-line">
        <strong>Gesamtbestand:</strong> {totalQuantity}× an {instances.length} {instances.length === 1 ? 'Standort' : 'Standorten'}
      </p>

      {#if productLabels.length}
        <div class="label-row">
          {#each productLabels as lbl (lbl.id)}
            <span class="label-pill" style={`--lbl:${lbl.color}`}>{lbl.name}</span>
          {/each}
        </div>
      {/if}

      {#if product.description}
        <div class="text-block">
          <h3>Beschreibung</h3>
          <p>{product.description}</p>
        </div>
      {/if}

      {#if product.notes}
        <div class="text-block">
          <h3>Notizen</h3>
          <p>{product.notes}</p>
        </div>
      {/if}

      {#if product.links.length}
        <div class="text-block">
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
        </div>
      {/if}

      {#if documents.length}
        <div class="text-block">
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
                  <button type="button" disabled={busy} onclick={() => onDownloadFile(doc)}>
                    <Download size={14} aria-hidden="true" /> Öffnen
                  </button>
                  {#if canDelete}
                    <button type="button" disabled={busy} title="Datei löschen" onclick={() => onDeleteFile(doc)}>
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  {/if}
                </span>
              </li>
            {/each}
          </ul>
        </div>
      {/if}
    </div>
  </div>

  <section class="instances-section" aria-labelledby="instances-heading">
    <div class="section-header">
      <h3 id="instances-heading">Standorte & Exemplare</h3>
      {#if canEdit}
        <button type="button" disabled={busy} onclick={onAddInstance}>
          <Plus size={15} aria-hidden="true" /> Weiterer Standort
        </button>
      {/if}
    </div>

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
                    <code>{inst.assetId || '—'}</code>
                    {#if inst.assetId}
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
                    {/if}
                  </div>
                </td>
                <td>{formatLocationPath(inst.locationId, locations)}</td>
                <td><strong>{inst.quantity}×</strong></td>
                <td>
                  {inst.variant || '—'}
                  {#if inst.serialNumber}
                    <div class="serial">SN: {inst.serialNumber}</div>
                  {/if}
                </td>
                <td>
                  <span class={`status-badge status-${inst.status}`}>{STATUS_LABELS[inst.status]}</span>
                  {#if inst.statusNote}
                    <div class="serial">{inst.statusNote}</div>
                  {/if}
                </td>
                <td>
                  <div class="row-actions">
                    {#if canEdit}
                      <button type="button" class="mini-btn" disabled={busy} title="Standortposition bearbeiten" onclick={() => onEditInstance(inst)}>
                        <Pencil size={14} aria-hidden="true" />
                      </button>
                    {/if}
                    {#if canDelete}
                      <button type="button" class="mini-btn" disabled={busy} title="Standortposition löschen" onclick={() => onDeleteInstance(inst)}>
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
  </section>

  <footer class="detail-footer">
    {#if canDelete}
      {#if confirmingDelete}
        <div class="confirm-delete">
          <span>Artikel inklusive aller Standorte und Anhänge löschen?</span>
          <button type="button" class="danger" disabled={busy} onclick={onDeleteProduct}>Endgültig löschen</button>
          <button type="button" onclick={() => (confirmingDelete = false)}>Abbrechen</button>
        </div>
      {:else}
        <button type="button" disabled={busy} onclick={() => (confirmingDelete = true)}>
          <Trash2 size={15} aria-hidden="true" /> Artikel löschen
        </button>
      {/if}
    {/if}

    <div class="footer-right">
      {#if canEdit}
        <button type="button" class="primary" disabled={busy} onclick={onEditProduct}>
          <Pencil size={15} aria-hidden="true" /> Artikel bearbeiten
        </button>
      {/if}
    </div>
  </footer>
</ModalDialog>

<style>
  .detail-top {
    display: grid;
    grid-template-columns: minmax(0, 15rem) minmax(0, 1fr);
    gap: var(--space-lg);
  }
  @media (max-width: 640px) {
    .detail-top {
      grid-template-columns: 1fr;
    }
  }
  .photo-gallery {
    display: grid;
    gap: var(--space-sm);
    align-content: start;
  }
  .photo-box {
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
    min-height: 11rem;
    padding: 0.4rem;
    display: flex;
    align-items: center;
    justify-content: center;
    background: color-mix(in srgb, currentColor 4%, transparent);
  }
  .photo-box img {
    max-width: 100%;
    max-height: 15rem;
    object-fit: contain;
  }
  .info-col {
    display: grid;
    gap: var(--space-md);
    align-content: start;
  }
  .meta-line {
    margin: 0;
  }
  .label-row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }
  .label-pill {
    font-size: 0.8em;
    padding: 0.1rem 0.55rem;
    border-radius: 999px;
    border: 1px solid color-mix(in srgb, var(--lbl) 55%, transparent);
    background: color-mix(in srgb, var(--lbl) 18%, transparent);
  }
  .text-block {
    display: grid;
    gap: 0.25rem;
  }
  .text-block h3,
  .section-header h3 {
    margin: 0;
    font-size: 0.95rem;
    font-weight: 600;
  }
  .text-block p {
    margin: 0;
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
    align-items: center;
    justify-content: space-between;
    gap: var(--space-sm);
    padding: 0.35rem 0.5rem;
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
  }
  .file-info,
  .file-actions,
  .row-actions,
  .asset-cell {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }
  .instances-section {
    display: grid;
    gap: var(--space-sm);
    padding-top: var(--space-md);
    border-top: 1px solid var(--inventory-divider);
  }
  .section-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-sm);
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
    padding: 0.45rem 0.6rem;
    border-bottom: 1px solid var(--inventory-divider);
    text-align: start;
    vertical-align: middle;
  }
  thead {
    background: var(--inventory-tint);
  }
  tr.highlighted {
    background: color-mix(in srgb, var(--inventory-accent) 16%, transparent);
  }
  .serial {
    font-size: 0.8em;
    opacity: 0.75;
  }
  .status-badge {
    font-size: 0.8em;
    padding: 0.1rem 0.45rem;
    border-radius: 999px;
    border: 1px solid var(--inventory-divider);
  }
  .status-defect {
    border-color: #b91c1c;
    color: #b91c1c;
  }
  .status-loaned {
    border-color: #b45309;
    color: #b45309;
  }
  .mini-btn {
    min-height: 1.75rem;
    padding: 0.15rem 0.35rem;
  }
  .detail-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-sm);
    padding-top: var(--space-md);
    border-top: 1px solid var(--inventory-divider);
  }
  .confirm-delete {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-sm);
  }
  .danger {
    background: #b91c1c;
    color: white;
    border-color: #b91c1c;
  }
  .muted {
    opacity: 0.7;
  }
</style>
