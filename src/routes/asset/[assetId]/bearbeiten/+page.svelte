<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import Pencil from '@lucide/svelte/icons/pencil';
  import { resolve } from '$app/paths';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import AssetForm from '../../../../lib/components/AssetForm.svelte';
  import { inventoryStore } from '../../../../lib/store.svelte';
  import type { AssetSaveInput } from '../../../../lib/store.svelte';
  import { formatPageTitle } from '../../../../lib/title';

  let asset = $derived(page.params.assetId ? inventoryStore.getAsset(page.params.assetId) : undefined);

  async function handleSubmit(data: AssetSaveInput) {
    const saved = await inventoryStore.saveAssetItem(data);
    if (saved) void goto(resolve('/asset/[assetId]', { assetId: saved.id }));
  }
</script>

<svelte:head><title>{formatPageTitle(asset ? `Bearbeiten: ${asset.id} · ${asset.name} · Inventar` : 'Asset bearbeiten · Inventar')}</title></svelte:head>

{#if asset}
  {@const backHref = resolve('/asset/[assetId]', { assetId: asset.id })}
  <div class="breadcrumb-bar">
    <nav class="breadcrumbs" aria-label="Brotkrumen">
      <a href={resolve('/')} class="btn"><ArrowLeft size={15} aria-hidden="true" /> Übersicht</a>
      <span aria-hidden="true">/</span>
      <a href={backHref}>{asset.id} · {asset.name}</a>
      <span aria-hidden="true">/</span>
      <span>Bearbeiten</span>
    </nav>
  </div>

  <section class="panel" aria-labelledby="edit-asset-title">
    <header class="panel-titlebar">
      <h2 class="section-heading" id="edit-asset-title"><Pencil size={16} aria-hidden="true" /> Asset bearbeiten: {asset.id} · {asset.name}</h2>
    </header>
    <div class="panel-body">
      <AssetForm
        {asset}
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
  <p class="notice error" role="alert">Das zu bearbeitende Asset wurde nicht gefunden.</p>
{/if}
