<script lang="ts">
  import FileText from '@lucide/svelte/icons/file-text';
  import Plus from '@lucide/svelte/icons/plus';
  import Save from '@lucide/svelte/icons/save';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import Upload from '@lucide/svelte/icons/upload';
  import { formatLocationPath, normalizePurchaseDate, STATUS_LABELS } from '../inventory';
  import type {
    Asset,
    AssetPlacement,
    InventoryLabel,
    InventoryLocation,
    ProductLink
  } from '../inventory';
  import { compressImageToDataUrl, formatBytes } from '../media';
  import { inventoryStore } from '../store.svelte';
  import type { AssetSaveInput } from '../store.svelte';

  let {
    asset,
    locations,
    labels,
    defaultAssetId,
    defaultLocationId,
    busy,
    cancelHref,
    onSubmit
  }: {
    asset?: Asset;
    locations: InventoryLocation[];
    labels: InventoryLabel[];
    defaultAssetId: string;
    defaultLocationId: string | null;
    busy: boolean;
    cancelHref: string;
    onSubmit: (data: AssetSaveInput) => void;
  } = $props();

  let assetId = $state('');
  let name = $state('');
  let totalQuantity = $state(1);
  let manufacturer = $state('');
  let modelNumber = $state('');
  let purchasePriceInput = $state('');
  let purchaseDateInput = $state('');
  let description = $state('');
  let notes = $state('');
  let labelIds = $state<string[]>([]);
  let links = $state<ProductLink[]>([]);
  let placements = $state<AssetPlacement[]>([]);

  $effect(() => {
    assetId = asset?.id ?? defaultAssetId;
    name = asset?.name ?? '';
    const assignedFromPlacements = (asset?.placements ?? []).reduce(
      (sum, p) => sum + Math.max(0, p.quantity || 0),
      0
    );
    totalQuantity = asset ? Math.max(asset.totalQuantity, assignedFromPlacements, 1) : 1;
    manufacturer = asset?.manufacturer ?? '';
    modelNumber = asset?.modelNumber ?? '';
    purchasePriceInput =
      typeof asset?.purchasePrice === 'number' && Number.isFinite(asset.purchasePrice)
        ? String(asset.purchasePrice).replace('.', ',')
        : '';
    purchaseDateInput = asset?.purchaseDate ?? '';
    description = asset?.description ?? '';
    notes = asset?.notes ?? '';
    labelIds = [...(asset?.labelIds ?? [])];
    links = asset?.links.map(l => ({ ...l })) ?? [];
    placements = asset
      ? asset.placements.map(p => ({ ...p }))
      : [
          {
            locationId: defaultLocationId,
            quantity: 1,
            variant: '',
            serialNumber: '',
            status: 'active',
            statusNote: ''
          }
        ];
  });

  let newPhoto = $state<AssetSaveInput['newPhoto']>();
  let removePhoto = $state(false);
  let photoInputEl = $state<HTMLInputElement | null>(null);
  let localError = $state('');

  $effect(() => {
    void asset?.id;
    newPhoto = undefined;
    removePhoto = false;
    if (photoInputEl) photoInputEl.value = '';
  });

  let existingPhotos = $derived(asset ? inventoryStore.getAssetPhotos(asset.id) : []);
  let primaryPhoto = $derived(
    existingPhotos.find(p => p.id === asset?.primaryPhotoId) ?? existingPhotos[0] ?? null
  );
  let existingPhotoUrl = $derived(
    primaryPhoto ? (inventoryStore.photoUrls.get(primaryPhoto.id) ?? null) : null
  );
  let previewPhotoUrl = $derived(newPhoto ? newPhoto.dataUrl : removePhoto ? null : existingPhotoUrl);
  let hasActivePhoto = $derived(Boolean(newPhoto) || (!removePhoto && Boolean(primaryPhoto)));
  let previewPhotoLabel = $derived(
    newPhoto
      ? `${newPhoto.name} (${formatBytes(newPhoto.size)})`
      : primaryPhoto
        ? primaryPhoto.name
        : ''
  );

  let sortedLocations = $derived(
    [...locations].sort((a, b) => formatLocationPath(a.id, locations).localeCompare(formatLocationPath(b.id, locations), 'de'))
  );
  let assignedSum = $derived(
    placements.reduce((sum, row) => sum + Math.max(0, Math.round(row.quantity || 0)), 0)
  );
  let parsedTotal = $derived(Math.max(0, Math.round(Number(totalQuantity) || 0)));
  let remainingUnassigned = $derived(parsedTotal - assignedSum);

  function toggleLabel(id: string) {
    labelIds = labelIds.includes(id) ? labelIds.filter(v => v !== id) : [...labelIds, id];
  }

  function addLinkRow() {
    links = [...links, { label: '', url: '' }];
  }

  function removeLinkRow(index: number) {
    links = links.filter((_, idx) => idx !== index);
  }

  function addPlacementRow() {
    const suggestedQty = remainingUnassigned > 0 ? remainingUnassigned : 1;
    placements = [
      ...placements,
      {
        locationId: placements.length === 0 ? defaultLocationId : null,
        quantity: suggestedQty,
        variant: '',
        serialNumber: '',
        status: 'active',
        statusNote: ''
      }
    ];
  }

  function removePlacementRow(index: number) {
    placements = placements.filter((_, idx) => idx !== index);
  }

  async function handlePhotoPick(event: Event) {
    localError = '';
    const file = (event.currentTarget as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      newPhoto = { name: file.name, mimeType: compressed.mimeType, size: compressed.size, dataUrl: compressed.dataUrl };
      removePhoto = false;
    } catch (reason) {
      localError = reason instanceof Error ? reason.message : 'Das Bild konnte nicht geladen werden.';
    }
  }

  function handlePhotoDelete() {
    newPhoto = undefined;
    removePhoto = true;
    if (photoInputEl) photoInputEl.value = '';
  }

  function parsePurchasePrice(raw: string): { value: number | null; valid: boolean } {
    const trimmed = raw.trim();
    if (!trimmed) return { value: null, valid: true };
    const normalized = trimmed.replace(/\s+/g, '').replace(',', '.');
    const num = Number(normalized);
    if (!Number.isFinite(num) || num < 0) return { value: null, valid: false };
    return { value: Math.round(num * 100) / 100, valid: true };
  }

  function submitForm(event: Event) {
    event.preventDefault();
    localError = '';
    const trimmedId = assetId.trim();
    if (!trimmedId) {
      localError = 'Bitte gib eine Asset-ID ein (z. B. 000-048).';
      return;
    }
    if (!name.trim()) {
      localError = 'Bitte gib einen Namen ein.';
      return;
    }
    if (parsedTotal < 1) {
      localError = 'Die Gesamtanzahl muss mindestens 1 betragen.';
      return;
    }
    if (assignedSum > parsedTotal) {
      localError = `Die verteilte Anzahl (${assignedSum}) übersteigt die Gesamtanzahl (${parsedTotal}).`;
      return;
    }
    const price = parsePurchasePrice(purchasePriceInput);
    if (!price.valid) {
      localError = 'Bitte gib einen gültigen Kaufpreis in Euro ein (z. B. 249,90).';
      return;
    }
    const trimmedDate = purchaseDateInput.trim();
    const purchaseDate = trimmedDate ? normalizePurchaseDate(trimmedDate) : null;
    if (trimmedDate && !purchaseDate) {
      localError = 'Bitte gib ein gültiges Datum für „Im Bestand seit“ ein.';
      return;
    }

    onSubmit({
      previousId: asset?.id,
      id: trimmedId,
      name: name.trim(),
      manufacturer: manufacturer.trim(),
      modelNumber: modelNumber.trim(),
      totalQuantity: parsedTotal,
      purchasePrice: price.value,
      purchaseDate,
      description: description.trim(),
      notes: notes.trim(),
      labelIds,
      links: links.map(l => ({ label: l.label.trim(), url: l.url.trim() })).filter(l => l.url),
      newPhoto,
      removePhoto: removePhoto && !newPhoto,
      placements: placements.map(p => ({
        locationId: p.locationId || null,
        quantity: Math.max(1, Math.round(p.quantity || 1)),
        variant: p.variant.trim(),
        serialNumber: p.serialNumber.trim(),
        status: p.status,
        statusNote: p.statusNote.trim()
      }))
    });
  }
</script>

<form class="form-grid" onsubmit={submitForm}>
  {#if localError}
    <p class="notice error" role="alert">{localError}</p>
  {/if}

  <div class="cols">
    <label>Asset-ID * <input type="text" bind:value={assetId} required placeholder="z. B. 000-048" /></label>
    <label>Name * <input type="text" bind:value={name} required placeholder="z. B. Allen & Heath SQ-5" /></label>
    <label>Gesamtanzahl * <input type="number" min="1" bind:value={totalQuantity} required /></label>
  </div>

  <div class="cols">
    <label>Hersteller <input type="text" bind:value={manufacturer} placeholder="z. B. Ubiquiti" /></label>
    <label>Modellnummer <input type="text" bind:value={modelNumber} placeholder="optional" /></label>
    <label>Kaufpreis (€) <input type="text" inputmode="decimal" bind:value={purchasePriceInput} placeholder="z. B. 249,00" /></label>
    <label>Im Bestand seit <input type="date" bind:value={purchaseDateInput} /></label>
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
      <button type="button" onclick={addLinkRow}><Plus size={14} aria-hidden="true" /> Link hinzufügen</button>
    </div>
    <small class="field-hint">PDFs und Handbücher am besten auf Nextcloud ablegen und hier verlinken.</small>
    {#each links as link, idx (idx)}
      <div class="link-row">
        <input type="text" bind:value={link.label} placeholder="Bezeichnung (z. B. Handbuch / Nextcloud-PDF)" />
        <input type="url" bind:value={link.url} placeholder="https://…" />
        <button type="button" title="Link entfernen" onclick={() => removeLinkRow(idx)}>
          <Trash2 size={14} aria-hidden="true" />
        </button>
      </div>
    {/each}
  </div>

  <div class="field-group">
    <div class="group-header">
      <span class="group-title">Asset-Bild</span>
      <input
        bind:this={photoInputEl}
        type="file"
        accept="image/*"
        class="sr-only"
        onchange={handlePhotoPick}
      />
      <div class="photo-actions">
        <button type="button" onclick={() => photoInputEl?.click()}>
          <Upload size={14} aria-hidden="true" />
          {hasActivePhoto ? 'Bild austauschen' : 'Bild auswählen'}
        </button>
        {#if hasActivePhoto}
          <button type="button" class="danger" onclick={handlePhotoDelete}>
            <Trash2 size={14} aria-hidden="true" />
            Bild löschen
          </button>
        {/if}
      </div>
    </div>

    {#if hasActivePhoto}
      <div class="photo-editor">
        <div class="photo-preview">
          {#if previewPhotoUrl}
            <img src={previewPhotoUrl} alt={name || 'Asset-Vorschau'} />
          {:else}
            <span class="field-hint">Bild wird geladen …</span>
          {/if}
        </div>
        <div class="photo-meta">
          <small class="field-hint">{previewPhotoLabel}</small>
          {#if newPhoto}
            <small class="field-hint">Wird beim Speichern übernommen.</small>
          {/if}
        </div>
      </div>
    {:else}
      <small class="field-hint">
        {removePhoto && primaryPhoto
          ? 'Das aktuelle Bild wird beim Speichern gelöscht.'
          : 'Kein Bild hinterlegt.'}
      </small>
    {/if}
  </div>

  <fieldset class="init-box">
    <legend>Standortverteilung ({assignedSum} von {parsedTotal} Stück verteilt)</legend>
    <div class="alloc-bar">
      {#if remainingUnassigned > 0}
        <small class="field-hint">Noch <strong>{remainingUnassigned}×</strong> keinem Standort zugewiesen.</small>
      {:else if remainingUnassigned < 0}
        <div class="alloc-warning">
          <small>Verteilte Summe ({assignedSum}) übersteigt Gesamtanzahl ({parsedTotal}).</small>
          <button type="button" class="mini-btn" onclick={() => (totalQuantity = assignedSum)}>
            Gesamtanzahl auf {assignedSum} setzen
          </button>
        </div>
      {:else}
        <small class="field-hint">Alle {parsedTotal} Stück sind Standorten zugeordnet.</small>
      {/if}
      <button type="button" onclick={addPlacementRow}><Plus size={14} aria-hidden="true" /> Standort hinzufügen</button>
    </div>

    {#each placements as placement, idx (placement)}
      <div class="alloc-card">
        <div class="alloc-main">
          <label>Standort
            <select bind:value={placement.locationId}>
              <option value={null}>Ohne Standort</option>
              {#each sortedLocations as loc (loc.id)}
                <option value={loc.id}>{formatLocationPath(loc.id, locations)}</option>
              {/each}
            </select>
          </label>
          <label>Anzahl
            <input type="number" min="1" bind:value={placement.quantity} />
          </label>
          <label>Status
            <select bind:value={placement.status}>
              {#each Object.entries(STATUS_LABELS) as [value, label] (value)}
                <option {value}>{label}</option>
              {/each}
            </select>
          </label>
          <button type="button" class="remove-alloc" title="Standortzuordnung entfernen" aria-label="Standortzuordnung entfernen" onclick={() => removePlacementRow(idx)}>
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </div>
        <details class="alloc-details">
          <summary>
            <span><FileText size={14} aria-hidden="true" /> Seriennummer und Notizen</span>
            {#if placement.variant || placement.serialNumber || placement.statusNote}
              <small>Einträge vorhanden</small>
            {/if}
          </summary>
          <div class="cols">
            <label>Ausführung / Standort-Notiz
              <textarea rows="2" bind:value={placement.variant} placeholder="z. B. Deckenmontage, im Koffer …"></textarea>
            </label>
            <label>Seriennummer
              <input type="text" bind:value={placement.serialNumber} placeholder="optional" />
            </label>
            <label>Status-Hinweis
              <textarea rows="2" bind:value={placement.statusNote} placeholder="z. B. Fehlerbeschreibung"></textarea>
            </label>
          </div>
        </details>
      </div>
    {/each}
  </fieldset>

  <div class="form-actions">
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
    <a href={cancelHref} class="btn">Abbrechen</a>
    <button type="submit" class="primary" disabled={busy}>
      <Save size={15} aria-hidden="true" /> Speichern
    </button>
  </div>
</form>

<style>
  .form-grid {
    display: grid;
    gap: var(--space-md);
  }
  .cols {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
    gap: var(--space-sm) var(--space-md);
  }
  label {
    display: grid;
    gap: 0.3rem;
    font-weight: 500;
  }
  .field-group {
    display: grid;
    gap: 0.45rem;
  }
  .group-header,
  .alloc-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-sm);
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
    padding: 0.15rem 0.65rem;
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
    grid-template-columns: 1fr 1.5fr auto;
    gap: var(--space-xs);
  }
  .alloc-card {
    display: grid;
    gap: var(--space-sm);
    padding: var(--space-sm);
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
  }
  .alloc-main {
    display: grid;
    grid-template-columns: minmax(0, 1.8fr) 6.5rem minmax(0, 1fr) auto;
    gap: var(--space-sm);
    align-items: end;
  }
  .alloc-details {
    border-top: 1px solid var(--inventory-divider);
  }
  .alloc-details summary {
    padding: var(--space-sm) 0 var(--space-xs);
    cursor: pointer;
    color: var(--inventory-accent);
  }
  .alloc-details summary span {
    display: inline-flex;
    align-items: center;
    gap: var(--space-xs);
  }
  .alloc-details summary small {
    margin-inline-start: var(--space-sm);
    color: CanvasText;
  }
  .alloc-details[open] .cols {
    padding-top: var(--space-sm);
    align-items: start;
  }
  .alloc-details textarea {
    resize: vertical;
  }
  .alloc-warning {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-sm);
    color: var(--inventory-danger);
    font-weight: 500;
  }
  .mini-btn {
    min-height: 1.85rem;
    padding: 0.2rem 0.55rem;
    font-size: 0.85em;
  }
  @media (max-width: 640px) {
    .link-row {
      grid-template-columns: 1fr;
    }
    .alloc-main {
      grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) auto;
    }
    .alloc-main label:first-child {
      grid-column: 1 / -1;
    }
  }
  .photo-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-xs);
  }
  .photo-editor {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-md);
  }
  .photo-preview {
    width: 120px;
    height: 90px;
    border-radius: var(--control-radius);
    border: 1px solid var(--inventory-divider);
    background: var(--inventory-tint);
    display: grid;
    place-items: center;
    overflow: hidden;
    flex-shrink: 0;
  }
  .photo-preview img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
  }
  .photo-meta {
    display: grid;
    gap: 0.25rem;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
  .field-hint {
    font-weight: 400;
    opacity: 0.78;
  }
  .init-box {
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
    padding: var(--space-md);
    display: grid;
    gap: var(--space-sm);
    margin: 0;
  }
  .form-actions {
    padding-top: var(--space-md);
    border-top: 1px solid var(--inventory-divider);
  }
</style>
