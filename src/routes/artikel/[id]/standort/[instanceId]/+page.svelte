<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import InstanceForm from '../../../../../lib/components/InstanceForm.svelte';
  import { inventoryStore } from '../../../../../lib/store.svelte';
  import type { InstanceSaveInput } from '../../../../../lib/store.svelte';

  let product = $derived(page.params.id ? inventoryStore.getProduct(page.params.id) : undefined);
  let instance = $derived(
    page.params.instanceId
      ? inventoryStore.instances.find(i => i.id === page.params.instanceId && i.productId === product?.id)
      : undefined
  );

  async function handleSubmit(data: InstanceSaveInput) {
    const saved = await inventoryStore.saveInstanceItem(data);
    if (saved && product) void goto(resolve('/artikel/[id]', { id: product.id }));
  }
</script>

<svelte:head><title>{product ? `Standortposition · ${product.name}` : 'Standortposition'}</title></svelte:head>

{#if product && instance}
  {@const backHref = resolve('/artikel/[id]', { id: product.id })}
  <div class="breadcrumb-bar">
    <nav class="breadcrumbs" aria-label="Brotkrumen">
      <a href={resolve('/')} class="btn"><ArrowLeft size={15} aria-hidden="true" /> Übersicht</a>
      <span aria-hidden="true">/</span>
      <a href={backHref}>{product.name}</a>
      <span aria-hidden="true">/</span>
      <span>Standort {instance.assetId || 'bearbeiten'}</span>
    </nav>
  </div>

  <section class="panel" aria-labelledby="instance-title">
    <header class="panel-titlebar">
      <h2 id="instance-title">Standortposition bearbeiten ({product.name})</h2>
    </header>
    <div class="panel-body">
      <InstanceForm
        productId={product.id}
        {instance}
        locations={inventoryStore.locations}
        defaultAssetId={inventoryStore.suggestedAssetId}
        busy={inventoryStore.mutating}
        cancelHref={backHref}
        onSubmit={handleSubmit} />
    </div>
  </section>
{:else}
  <div class="breadcrumb-bar">
    <a href={resolve('/')} class="btn"><ArrowLeft size={15} aria-hidden="true" /> Zurück zur Übersicht</a>
  </div>
  <p class="notice error" role="alert">Die Standortposition wurde nicht gefunden.</p>
{/if}

<style>
  h2 {
    margin: 0;
    font-size: 1.15rem;
    font-weight: 600;
  }
</style>
