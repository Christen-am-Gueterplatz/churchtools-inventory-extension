<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import ProductForm from '../../../lib/components/ProductForm.svelte';
  import { inventoryStore } from '../../../lib/store.svelte';
  import type { ProductSaveInput } from '../../../lib/store.svelte';

  async function handleSubmit(data: ProductSaveInput) {
    const saved = await inventoryStore.saveProductItem(data);
    if (saved) void goto(resolve('/artikel/[id]', { id: saved.id }));
  }
</script>

<svelte:head><title>Neuer Artikel · Inventar</title></svelte:head>

<div class="breadcrumb-bar">
  <nav class="breadcrumbs" aria-label="Brotkrumen">
    <a href={resolve('/')} class="btn"><ArrowLeft size={15} aria-hidden="true" /> Übersicht</a>
    <span aria-hidden="true">/</span>
    <span>Neuer Artikel</span>
  </nav>
</div>

<section class="panel" aria-labelledby="new-product-title">
  <header class="panel-titlebar">
    <h2 id="new-product-title">Neuen Artikel anlegen</h2>
  </header>
  <div class="panel-body">
    <ProductForm
      locations={inventoryStore.locations}
      labels={inventoryStore.labels}
      defaultAssetId={inventoryStore.suggestedAssetId}
      defaultLocationId={inventoryStore.selectedLocationId}
      busy={inventoryStore.mutating}
      cancelHref={resolve('/')}
      onSubmit={handleSubmit} />
  </div>
</section>

<style>
  h2 {
    margin: 0;
    font-size: 1.15rem;
    font-weight: 600;
  }
</style>
