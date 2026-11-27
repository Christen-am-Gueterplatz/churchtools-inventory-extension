<script lang="ts">
  import Save from '@lucide/svelte/icons/save';
  import ModalDialog from './ModalDialog.svelte';
  import { formatLocationPath, STATUS_LABELS } from '../inventory';
  import type { InstanceStatus, InventoryInstance, InventoryLocation } from '../inventory';

  export interface InstanceFormSubmit {
    locationId: string | null;
    assetId: string;
    quantity: number;
    variant: string;
    serialNumber: string;
    status: InstanceStatus;
    statusNote: string;
  }

  let {
    productName,
    instance,
    locations,
    defaultAssetId,
    busy,
    onClose,
    onSubmit
  }: {
    productName: string;
    instance?: InventoryInstance;
    locations: InventoryLocation[];
    defaultAssetId: string;
    busy: boolean;
    onClose: () => void;
    onSubmit: (data: InstanceFormSubmit) => void;
  } = $props();

  let locationId = $state('');
  let assetId = $state('');
  let quantity = $state(1);
  let variant = $state('');
  let serialNumber = $state('');
  let status = $state<InstanceStatus>('active');
  let statusNote = $state('');

  $effect(() => {
    locationId = instance?.locationId ?? '';
    assetId = instance?.assetId ?? defaultAssetId;
    quantity = instance?.quantity ?? 1;
    variant = instance?.variant ?? '';
    serialNumber = instance?.serialNumber ?? '';
    status = instance?.status ?? 'active';
    statusNote = instance?.statusNote ?? '';
  });

  let sortedLocations = $derived(
    [...locations].sort((a, b) => formatLocationPath(a.id, locations).localeCompare(formatLocationPath(b.id, locations), 'de'))
  );

  function submitForm(event: Event) {
    event.preventDefault();
    onSubmit({
      locationId: locationId || null,
      assetId: assetId.trim(),
      quantity: Math.max(1, Math.round(quantity || 1)),
      variant: variant.trim(),
      serialNumber: serialNumber.trim(),
      status,
      statusNote: statusNote.trim()
    });
  }
</script>

<ModalDialog
  title={instance ? `Standortposition bearbeiten (${productName})` : `Weiterer Standort für ${productName}`}
  {onClose}>
  <form class="form-grid" onsubmit={submitForm}>
    <label>Standort
      <select bind:value={locationId}>
        <option value="">Ohne Standort</option>
        {#each sortedLocations as loc (loc.id)}
          <option value={loc.id}>{formatLocationPath(loc.id, locations)}</option>
        {/each}
      </select>
    </label>

    <div class="two-cols">
      <label>Asset-ID <input type="text" bind:value={assetId} placeholder="z. B. 000-048" /></label>
      <label>Stückzahl <input type="number" min="1" bind:value={quantity} /></label>
    </div>

    <label>Ausführung / Standort-Notiz
      <input type="text" bind:value={variant} placeholder="z. B. Deckenmontage, inkl. Netzteil …" />
    </label>

    <div class="two-cols">
      <label>Status
        <select bind:value={status}>
          {#each Object.entries(STATUS_LABELS) as [value, label] (value)}
            <option {value}>{label}</option>
          {/each}
        </select>
      </label>
      <label>Seriennummer <input type="text" bind:value={serialNumber} placeholder="optional" /></label>
    </div>

    <label>Status-Hinweis
      <input type="text" bind:value={statusNote} placeholder="z. B. Ausgeliehen an … oder Fehlerbeschreibung" />
    </label>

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
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
    gap: var(--space-sm) var(--space-md);
  }
  label {
    display: grid;
    gap: 0.25rem;
    font-weight: 500;
  }
  input {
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
  .form-actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-sm);
    padding-top: var(--space-sm);
    border-top: 1px solid var(--inventory-divider);
  }
</style>
