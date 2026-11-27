<script lang="ts">
  import { onMount } from 'svelte';
  import Boxes from '@lucide/svelte/icons/boxes';
  import Check from '@lucide/svelte/icons/check';
  import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
  import { getCurrentUser } from '../lib/churchtools';
  import type { CurrentUser } from '../lib/churchtools';

  let user = $state<CurrentUser | undefined>();
  let busy = $state(true);
  let error = $state('');

  onMount(() => {
    void (async () => {
      try {
        user = await getCurrentUser();
      } catch (reason) {
        error = reason instanceof Error ? reason.message : 'Verbindung zu ChurchTools fehlgeschlagen.';
      } finally {
        busy = false;
      }
    })();
  });
</script>

<svelte:head><title>Inventar</title></svelte:head>

<section class="inventory-ui" aria-labelledby="inventory-title">
  <header class="page-heading">
    <h1 id="inventory-title"><Boxes size={23} aria-hidden="true" /> Technikinventar</h1>
    <p>Grundgerüst der ChurchTools-Erweiterung für das Technikinventar bei Christen am Güterplatz.</p>
  </header>

  {#if busy}
    <p class="notice" role="status">Verbindung zu ChurchTools wird geprüft …</p>
  {:else if error}
    <p class="notice error" role="alert"><TriangleAlert size={18} aria-hidden="true" /> {error}</p>
  {:else if user}
    <p class="notice" role="status">
      <Check size={18} aria-hidden="true" />
      <span>Verbunden mit ChurchTools als <strong>{user.firstName} {user.lastName}</strong>.</span>
    </p>
  {/if}
</section>

<style>
  .inventory-ui {
    --inventory-border: color-mix(in srgb, currentColor 14%, transparent);
    --inventory-tint: color-mix(in srgb, #55759b 9%, transparent);
    --space-sm: .5rem;
    --space-lg: 1rem;
    --space-xl: 1.5rem;
    display: grid;
    gap: var(--space-lg);
    max-width: 72rem;
    margin-inline: auto;
    padding: var(--space-xl) clamp(var(--space-lg), 3vw, 2rem);
  }
  .page-heading {
    display: grid;
    gap: var(--space-sm);
  }
  h1 {
    display: flex;
    align-items: center;
    gap: var(--space-sm);
    margin: 0;
    font-size: 1.5rem;
    font-weight: 600;
    line-height: 1.3;
  }
  p {
    margin: 0;
  }
  .notice {
    display: flex;
    align-items: center;
    gap: var(--space-sm);
    padding: var(--space-lg);
    border: 1px solid var(--inventory-border);
    border-radius: .25rem;
    background: var(--inventory-tint);
  }
  .notice.error {
    background: color-mix(in srgb, #c9434c 10%, transparent);
  }
</style>
