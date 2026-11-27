<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import LabelForm from '../../../../lib/components/LabelForm.svelte';
  import { inventoryStore } from '../../../../lib/store.svelte';

  let editing = $derived(inventoryStore.labels.find(item => item.id === page.params.id));
</script>

{#if editing}
  {#key editing.id}<LabelForm {editing} />{/key}
{:else}
  <div class="breadcrumb-bar">
    <a class="btn" href={resolve('/labels')}><ArrowLeft size={15} aria-hidden="true" /> Labels</a>
  </div>
  <p class="notice error" role="alert">Label wurde nicht gefunden.</p>
{/if}
