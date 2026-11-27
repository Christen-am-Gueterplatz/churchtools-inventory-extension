<script lang="ts">
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import Plus from '@lucide/svelte/icons/plus';
  import { resolve } from '$app/paths';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import AssetForm from '../../../lib/components/AssetForm.svelte';
  import { inventoryStore } from '../../../lib/store.svelte';
  import type { AssetSaveInput } from '../../../lib/store.svelte';
  import { formatPageTitle } from '../../../lib/title';

  let locationId = $derived(page.url.searchParams.get('standort'));
  let location = $derived(inventoryStore.locations.find(item => item.id === locationId));
  let label = $derived(inventoryStore.labels.find(item => item.id === page.url.searchParams.get('label')));
  let backHref = $derived(location
    ? resolve('/standort/[locationId]', { locationId: location.assetId || location.id })
    : label ? resolve('/labels/[id]', { id: label.id }) : resolve('/'));

  async function handleSubmit(data: AssetSaveInput) {
    const saved = await inventoryStore.saveAssetItem(data);
    if (saved) void goto(resolve('/asset/[assetId]', { assetId: saved.id }));
  }
</script>

<svelte:head><title>{formatPageTitle('Neues Asset · Inventar')}</title></svelte:head>

<div class="breadcrumb-bar">
  <nav class="breadcrumbs" aria-label="Brotkrumen">
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- backHref is already resolved. -->
    <a href={backHref} class="btn"><ArrowLeft size={15} aria-hidden="true" /> {location?.name ?? label?.name ?? 'Übersicht'}</a>
    <span aria-hidden="true">/</span>
    <span>Neues Asset</span>
  </nav>
</div>

<section class="panel" aria-labelledby="new-asset-title">
  <header class="panel-titlebar">
    <h2 class="section-heading" id="new-asset-title"><Plus size={16} aria-hidden="true" /> Neues Asset anlegen</h2>
  </header>
  <div class="panel-body">
    <AssetForm
      locations={inventoryStore.locations}
      labels={inventoryStore.labels}
      defaultAssetId={inventoryStore.suggestedAssetId}
      defaultLocationId={location?.id ?? inventoryStore.selectedLocationId}
      defaultLabelId={label?.id}
      busy={inventoryStore.mutating}
      cancelHref={backHref}
      onSubmit={handleSubmit} />
  </div>
</section>
