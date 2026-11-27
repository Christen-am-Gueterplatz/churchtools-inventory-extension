<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import ProductDetailView from '../../../lib/components/ProductDetailView.svelte';
  import { inventoryStore } from '../../../lib/store.svelte';

  let product = $derived(page.params.id ? inventoryStore.getProduct(page.params.id) : undefined);
</script>

<svelte:head><title>{product ? `${product.name} · Inventar` : 'Artikel · Inventar'}</title></svelte:head>

{#if product}
  <ProductDetailView {product} />
{:else}
  <div class="breadcrumb-bar">
    <a href={resolve('/')} class="btn"><ArrowLeft size={15} aria-hidden="true" /> Zurück zur Übersicht</a>
  </div>
  <p class="notice error" role="alert">Der angeforderte Artikel wurde nicht gefunden.</p>
{/if}
