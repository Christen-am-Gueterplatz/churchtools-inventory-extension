<script lang="ts">
  import Save from '@lucide/svelte/icons/save';
  import { formatLocationPath, STATUS_LABELS } from '../inventory';
  import type { InstanceStatus, InventoryInstance, InventoryLocation } from '../inventory';
  import type { InstanceSaveInput } from '../store.svelte';

  let {
    productId,
    instance,
    locations,
    defaultAssetId,
    busy,
    cancelHref,
    onSubmit
  }: {
    productId: string;
    instance?: InventoryInstance;
    locations: InventoryLocation[];
    defaultAssetId: string;
    busy: boolean;
    cancelHref: string;
    onSubmit: (data: InstanceSaveInput) => void;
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
      id: instance?.id,
      productId,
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

<form class="form-grid" onsubmit={submitForm}>
  <label>Standort
    <select bind:value={locationId}>
      <option value="">Ohne Standort</option>
      {#each sortedLocations as loc (loc.id)}
        <option value={loc.id}>{formatLocationPath(loc.id, locations)}</option>
      {/each}
    </select>
  </label>

  <div class="cols">
    <label>Asset-ID <input type="text" bind:value={assetId} placeholder="z. B. 000-048" /></label>
    <label>Stückzahl <input type="number" min="1" bind:value={quantity} /></label>
  </div>

  <label>Ausführung / Standort-Notiz
    <input type="text" bind:value={variant} placeholder="z. B. Deckenmontage, inkl. Netzteil …" />
  </label>

  <div class="cols">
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
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
    gap: var(--space-sm) var(--space-md);
  }
  label {
    display: grid;
    gap: 0.3rem;
    font-weight: 500;
  }
  .form-actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-sm);
    padding-top: var(--space-md);
    border-top: 1px solid var(--inventory-divider);
  }
</style>
