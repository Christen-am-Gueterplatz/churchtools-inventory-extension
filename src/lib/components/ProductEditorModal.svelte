<script lang="ts">
  import Plus from '@lucide/svelte/icons/plus';
  import Save from '@lucide/svelte/icons/save';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import ModalDialog from './ModalDialog.svelte';
  import { formatLocationPath, STATUS_LABELS } from '../inventory';
  import type {
    InstanceStatus,
    InventoryLabel,
    InventoryLocation,
    InventoryProduct,
    ProductLink
  } from '../inventory';
  import { compressImageToDataUrl, formatBytes, readFileAsDataUrl } from '../media';

  export interface ProductFormSubmit {
    name: string;
    manufacturer: string;
    modelNumber: string;
    description: string;
    notes: string;
    labelIds: string[];
    links: ProductLink[];
    newPhoto?: { name: string; mimeType: string; size: number; dataUrl: string };
    newDocument?: { name: string; mimeType: string; size: number; dataUrl: string };
    initialInstance?: {
      locationId: string | null;
      assetId: string;
      quantity: number;
      variant: string;
      status: InstanceStatus;
    };
  }

  let {
    product,
    locations,
    labels,
    defaultAssetId,
    defaultLocationId,
    busy,
    onClose,
    onSubmit
  }: {
    product?: InventoryProduct;
    locations: InventoryLocation[];
    labels: InventoryLabel[];
    defaultAssetId: string;
    defaultLocationId: string | null;
    busy: boolean;
    onClose: () => void;
    onSubmit: (data: ProductFormSubmit) => void;
  } = $props();

  let name = $state('');
  let manufacturer = $state('');
  let modelNumber = $state('');
  let description = $state('');
  let notes = $state('');
  let labelIds = $state<string[]>([]);
  let links = $state<ProductLink[]>([]);
  let initLocationId = $state<string>('');
  let initAssetId = $state('');
  let initQuantity = $state(1);
  let initVariant = $state('');
  let initStatus = $state<InstanceStatus>('active');

  $effect(() => {
    name = product?.name ?? '';
    manufacturer = product?.manufacturer ?? '';
    modelNumber = product?.modelNumber ?? '';
    description = product?.description ?? '';
    notes = product?.notes ?? '';
    labelIds = [...(product?.labelIds ?? [])];
    links = product?.links.map(l => ({ ...l })) ?? [];
    initLocationId = defaultLocationId ?? '';
    initAssetId = defaultAssetId;
    initQuantity = 1;
    initVariant = '';
    initStatus = 'active';
  });

  let newPhoto = $state<ProductFormSubmit['newPhoto']>();
  let newDocument = $state<ProductFormSubmit['newDocument']>();
  let localError = $state('');

  let sortedLocations = $derived(
    [...locations].sort((a, b) => formatLocationPath(a.id, locations).localeCompare(formatLocationPath(b.id, locations), 'de'))
  );

  function toggleLabel(id: string) {
    labelIds = labelIds.includes(id) ? labelIds.filter(v => v !== id) : [...labelIds, id];
  }

  function addLinkRow() {
    links = [...links, { label: '', url: '' }];
  }

  function removeLinkRow(index: number) {
    links = links.filter((_, idx) => idx !== index);
  }

  async function handlePhotoPick(event: Event) {
    localError = '';
    const file = (event.currentTarget as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      newPhoto = { name: file.name, mimeType: compressed.mimeType, size: compressed.size, dataUrl: compressed.dataUrl };
    } catch (reason) {
      localError = reason instanceof Error ? reason.message : 'Das Bild konnte nicht geladen werden.';
    }
  }

  async function handleDocumentPick(event: Event) {
    localError = '';
    const file = (event.currentTarget as HTMLInputElement).files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      localError = 'Dateien im ChurchTools-Speicher sind auf maximal 1,5 MB begrenzt.';
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      newDocument = { name: file.name, mimeType: file.type || 'application/octet-stream', size: file.size, dataUrl };
    } catch (reason) {
      localError = reason instanceof Error ? reason.message : 'Die Datei konnte nicht gelesen werden.';
    }
  }

  function submitForm(event: Event) {
    event.preventDefault();
    localError = '';
    if (!name.trim()) {
      localError = 'Bitte gib einen Artikelnamen ein.';
      return;
    }
    onSubmit({
      name: name.trim(),
      manufacturer: manufacturer.trim(),
      modelNumber: modelNumber.trim(),
      description: description.trim(),
      notes: notes.trim(),
      labelIds,
      links: links.map(l => ({ label: l.label.trim(), url: l.url.trim() })).filter(l => l.url),
      newPhoto,
      newDocument,
      initialInstance: product
        ? undefined
        : {
            locationId: initLocationId || null,
            assetId: initAssetId.trim(),
            quantity: Math.max(1, Math.round(initQuantity || 1)),
            variant: initVariant.trim(),
            status: initStatus
          }
    });
  }
</script>

<ModalDialog title={product ? `Artikel bearbeiten: ${product.name}` : 'Neuer Artikel'} wide={true} {onClose}>
  <form class="form-grid" onsubmit={submitForm}>
    {#if localError}
      <p class="form-error" role="alert">{localError}</p>
    {/if}

    <div class="two-cols">
      <label>Name * <input type="text" bind:value={name} required placeholder="z. B. Allen & Heath SQ-5" /></label>
      <label>Hersteller <input type="text" bind:value={manufacturer} placeholder="z. B. Ubiquiti" /></label>
      <label>Modellnummer <input type="text" bind:value={modelNumber} placeholder="optional" /></label>
    </div>

    <label>Beschreibung (Was macht das Gerät genau?)
      <textarea rows="3" bind:value={description} placeholder="Kurze Funktionsbeschreibung …"></textarea>
    </label>

    <label>Notizen
      <textarea rows="2" bind:value={notes} placeholder="Interne Hinweise …"></textarea>
    </label>

    {#if labels.length}
      <div class="field-group">
        <span class="group-title">Labels</span>
        <div class="chip-grid">
          {#each labels as lbl (lbl.id)}
            <button
              type="button"
              class="chip"
              class:active={labelIds.includes(lbl.id)}
              onclick={() => toggleLabel(lbl.id)}>
              <span class="dot" style={`background:${lbl.color}`}></span>
              {lbl.name}
            </button>
          {/each}
        </div>
      </div>
    {/if}

    <div class="field-group">
      <div class="group-header">
        <span class="group-title">Links & Dokumentation</span>
        <button type="button" onclick={addLinkRow}><Plus size={14} aria-hidden="true" /> Link</button>
      </div>
      {#each links as link, idx (idx)}
        <div class="link-row">
          <input type="text" bind:value={link.label} placeholder="Bezeichnung (z. B. Herstellerseite)" />
          <input type="url" bind:value={link.url} placeholder="https://…" />
          <button type="button" title="Link entfernen" onclick={() => removeLinkRow(idx)}>
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </div>
      {/each}
    </div>

    <div class="two-cols">
      <label class="file-input-label">
        <span>{product ? 'Weiteres Foto hochladen' : 'Produktfoto hochladen'}</span>
        <input type="file" accept="image/*" onchange={handlePhotoPick} />
        {#if newPhoto}
          <small>Ausgewählt: {newPhoto.name} ({formatBytes(newPhoto.size)})</small>
        {/if}
      </label>

      <label class="file-input-label">
        <span>Dokument / PDF anhängen (max. 1,5 MB)</span>
        <input type="file" accept=".pdf,.txt,.md,.csv,image/*" onchange={handleDocumentPick} />
        {#if newDocument}
          <small>Ausgewählt: {newDocument.name} ({formatBytes(newDocument.size)})</small>
        {/if}
      </label>
    </div>

    {#if !product}
      <fieldset class="init-box">
        <legend>Erster Standort & Bestand</legend>
        <div class="two-cols">
          <label>Standort
            <select bind:value={initLocationId}>
              <option value="">Ohne Standort</option>
              {#each sortedLocations as loc (loc.id)}
                <option value={loc.id}>{formatLocationPath(loc.id, locations)}</option>
              {/each}
            </select>
          </label>
          <label>Asset-ID <input type="text" bind:value={initAssetId} placeholder="z. B. 000-048" /></label>
          <label>Stückzahl <input type="number" min="1" bind:value={initQuantity} /></label>
          <label>Status
            <select bind:value={initStatus}>
              {#each Object.entries(STATUS_LABELS) as [value, label] (value)}
                <option {value}>{label}</option>
              {/each}
            </select>
          </label>
        </div>
        <label>Ausführung / Standort-Notiz
          <input type="text" bind:value={initVariant} placeholder="z. B. inklusive PoE-Injektor oder Einsatzbeschreibung" />
        </label>
      </fieldset>
    {/if}

    <div class="form-actions">
      <button type="button" onclick={onClose}>Abbrechen</button>
      <button type="submit" class="primary" disabled={busy}>
        <Save size={15} aria-hidden="true" /> Speichern
      </button>
    </div>
  </form>
</ModalDialog>

<style>
  .form-grid {
    display: grid;
    gap: var(--space-md);
  }
  .two-cols {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
    gap: var(--space-sm) var(--space-md);
  }
  label {
    display: grid;
    gap: 0.25rem;
    font-weight: 500;
  }
  textarea,
  input[type='text'],
  input[type='url'],
  input[type='number'] {
    box-sizing: border-box;
    width: 100%;
    padding: 0.4rem 0.55rem;
    font: inherit;
    font-weight: 400;
    color: inherit;
    background: transparent;
    border: 1px solid var(--inventory-border);
    border-radius: var(--control-radius);
  }
  .field-group {
    display: grid;
    gap: 0.4rem;
  }
  .group-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .group-title {
    font-weight: 500;
  }
  .chip-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }
  .chip {
    min-height: 1.85rem;
    padding: 0.15rem 0.6rem;
    border-radius: 999px;
    font-size: 0.85em;
  }
  .chip.active {
    background: var(--inventory-tint-strong);
    border-color: var(--inventory-accent);
    font-weight: 600;
  }
  .dot {
    width: 0.6rem;
    height: 0.6rem;
    border-radius: 999px;
  }
  .link-row {
    display: grid;
    grid-template-columns: 1fr 1.4fr auto;
    gap: var(--space-xs);
  }
  .file-input-label small {
    font-weight: 400;
    opacity: 0.8;
  }
  .init-box {
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
    padding: var(--space-md);
    display: grid;
    gap: var(--space-sm);
  }
  .form-error {
    margin: 0;
    padding: var(--space-sm);
    border: 1px solid #b91c1c;
    border-radius: var(--control-radius);
    color: #b91c1c;
  }
  .form-actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-sm);
    padding-top: var(--space-sm);
    border-top: 1px solid var(--inventory-divider);
  }
</style>
