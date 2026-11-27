<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import CircleAlert from '@lucide/svelte/icons/circle-alert';
  import { ASSET_ID_PATTERN } from '../inventory';
  import { inventoryStore } from '../store.svelte';

  let { value = $bindable(), currentAssetId, currentLocationId }: {
    value: string;
    currentAssetId?: string;
    currentLocationId?: string;
  } = $props();
  const hintId = $props.id() + '-hint';
  let input = $state<HTMLInputElement>();
  let error = $derived(inventoryStore.getAssetIdError(value, {
    assetId: currentAssetId,
    locationId: currentLocationId
  }));

  $effect(() => input?.setCustomValidity(error ?? ''));
</script>

<label>
  Asset-ID *
  <input type="text" bind:this={input} bind:value required pattern={ASSET_ID_PATTERN}
    placeholder="z. B. 000-048" aria-describedby={hintId} aria-invalid={!!error} />
  <small id={hintId} class:invalid={!!error} aria-live="polite">
    {#if error}
      <CircleAlert size={14} aria-hidden="true" />
      {error}
    {:else}
      <Check size={14} aria-hidden="true" />
      {value === currentAssetId || currentLocationId && inventoryStore.locations.some(location =>
        location.id === currentLocationId && location.assetId === value) ? 'Gültige Asset-ID' : 'Asset-ID ist frei'}
    {/if}
  </small>
</label>

<style>
  label {
    display: grid;
    align-content: start;
    gap: var(--space-xs);
    font-weight: 500;
    min-width: 0;
  }
  small {
    display: flex;
    align-items: center;
    gap: var(--space-xs);
    font-weight: 400;
  }
  small.invalid {
    color: var(--inventory-danger);
  }
  input[aria-invalid='true'] {
    border-color: var(--inventory-danger);
  }
</style>
