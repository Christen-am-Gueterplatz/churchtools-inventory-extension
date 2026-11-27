<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import ProductDetailView from '../../../lib/components/ProductDetailView.svelte';
  import { inventoryStore } from '../../../lib/store.svelte';

  let assetId = $derived(page.params.assetId ?? '');
  let product = $derived(assetId ? inventoryStore.findProductByAssetId(assetId) : undefined);
</script>

<svelte:head><title>{product ? `${product.name} (${assetId}) · Inventar` : `Asset ${assetId} · Inventar`}</title></svelte:head>

{#if product}
  <ProductDetailView {product} />
{:else}
  <div class="breadcrumb-bar">
    <a href={resolve('/')} class="btn"><ArrowLeft size={15} aria-hidden="true" /> Zurück zur Übersicht</a>
  </div>
  <p class="notice error" role="alert">Kein Artikel mit der Asset-ID „{assetId}“ gefunden.</p>
{/if}
