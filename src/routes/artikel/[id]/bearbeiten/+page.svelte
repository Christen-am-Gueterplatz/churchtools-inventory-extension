<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import ProductForm from '../../../../lib/components/ProductForm.svelte';
  import { inventoryStore } from '../../../../lib/store.svelte';
  import type { ProductSaveInput } from '../../../../lib/store.svelte';

  let product = $derived(page.params.id ? inventoryStore.getProduct(page.params.id) : undefined);

  async function handleSubmit(data: ProductSaveInput) {
    const saved = await inventoryStore.saveProductItem(data);
    if (saved) void goto(resolve('/artikel/[id]', { id: saved.id }));
  }
</script>

<svelte:head><title>{product ? `Bearbeiten: ${product.name}` : 'Artikel bearbeiten'}</title></svelte:head>

{#if product}
  {@const backHref = resolve('/artikel/[id]', { id: product.id })}
  <div class="breadcrumb-bar">
    <nav class="breadcrumbs" aria-label="Brotkrumen">
      <a href={resolve('/')} class="btn"><ArrowLeft size={15} aria-hidden="true" /> Übersicht</a>
      <span aria-hidden="true">/</span>
      <a href={backHref}>{product.name}</a>
      <span aria-hidden="true">/</span>
      <span>Bearbeiten</span>
    </nav>
  </div>

  <section class="panel" aria-labelledby="edit-product-title">
    <header class="panel-titlebar">
      <h2 id="edit-product-title">Artikel bearbeiten: {product.name}</h2>
    </header>
    <div class="panel-body">
      <ProductForm
        {product}
        instances={inventoryStore.getProductInstances(product.id)}
        locations={inventoryStore.locations}
        labels={inventoryStore.labels}
        defaultAssetId={inventoryStore.suggestedAssetId}
        defaultLocationId={inventoryStore.selectedLocationId}
        busy={inventoryStore.mutating}
        cancelHref={backHref}
        onSubmit={handleSubmit} />
    </div>
  </section>
{:else}
  <div class="breadcrumb-bar">
    <a href={resolve('/')} class="btn"><ArrowLeft size={15} aria-hidden="true" /> Zurück zur Übersicht</a>
  </div>
  <p class="notice error" role="alert">Der zu bearbeitende Artikel wurde nicht gefunden.</p>
{/if}

<style>
  h2 {
    margin: 0;
    font-size: 1.15rem;
    font-weight: 600;
  }
</style>
