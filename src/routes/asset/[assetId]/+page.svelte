<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import AssetDetailView from '../../../lib/components/AssetDetailView.svelte';
  import { inventoryStore } from '../../../lib/store.svelte';
  import { formatPageTitle } from '../../../lib/title';

  let assetId = $derived(page.params.assetId ?? '');
  let asset = $derived(assetId ? inventoryStore.getAsset(assetId) : undefined);
</script>

<svelte:head><title>{formatPageTitle(asset ? `${asset.id} · ${asset.name} · Inventar` : `Asset ${assetId} · Inventar`)}</title></svelte:head>

{#if asset}
  <AssetDetailView {asset} />
{:else}
  <div class="breadcrumb-bar">
    <a href={resolve('/')} class="btn"><ArrowLeft size={15} aria-hidden="true" /> Zurück zur Übersicht</a>
  </div>
  <p class="notice error" role="alert">Kein Asset mit der ID „{assetId}“ gefunden.</p>
{/if}
