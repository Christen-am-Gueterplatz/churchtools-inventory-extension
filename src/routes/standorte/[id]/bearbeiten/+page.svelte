<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import LocationForm from '../../../../lib/components/LocationForm.svelte';
  import { inventoryStore } from '../../../../lib/store.svelte';

  let editing = $derived(inventoryStore.locations.find(item => item.id === page.params.id));
</script>

{#if editing}
  {#key editing.id}<LocationForm {editing} />{/key}
{:else}
  <div class="breadcrumb-bar">
    <a class="btn" href={resolve('/standorte')}><ArrowLeft size={15} aria-hidden="true" /> Standorte</a>
  </div>
  <p class="notice error" role="alert">Standort wurde nicht gefunden.</p>
{/if}
