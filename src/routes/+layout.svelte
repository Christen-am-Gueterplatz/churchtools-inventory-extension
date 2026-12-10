<script lang="ts">
  import { onMount } from 'svelte';
  import type { Snippet } from 'svelte';
  import { goto } from '$app/navigation';
  import { asset, resolve } from '$app/paths';
  import Boxes from '@lucide/svelte/icons/boxes';
  import QrScannerModal from '../lib/components/QrScannerModal.svelte';
  import Check from '@lucide/svelte/icons/check';
  import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
  import { parseDeepLink } from '../lib/inventory';
  import { inventoryStore } from '../lib/store.svelte';
  import { formatPageTitle } from '../lib/title';

  let { children }: { children: Snippet } = $props();
  const demo = import.meta.env.INVENTORY_DEMO === true;

  function redirectLegacyDeepLink() {
    const target = parseDeepLink(window.location.hash, window.location.search);
    if (target.assetId) {
      void goto(resolve('/asset/[assetId]', { assetId: target.assetId }), { replaceState: true });
    } else if (target.locationId) {
      void goto(resolve('/standort/[locationId]', { locationId: target.locationId }), { replaceState: true });
    }
  }

  function ensureFavicon() {
    for (const el of document.querySelectorAll('link[rel*="icon"]')) {
      const href = el.getAttribute('href') ?? '';
      if (href.startsWith('system/')) el.setAttribute('href', `/${href}`);
    }
    if (!document.querySelector('link[rel="icon"][href="/system/assets/ico/favicon.ico"]')) {
      const link = document.createElement('link');
      link.rel = 'icon';
      link.href = '/system/assets/ico/favicon.ico';
      document.head.appendChild(link);
    }
  }

  onMount(() => {
    if (demo) {
      void import('../lib/demo/theme.css');
      void inventoryStore.init();
      return;
    }
    ensureFavicon();
    void inventoryStore.init().then(() => {
      redirectLegacyDeepLink();
    });
    const onHashChange = () => redirectLegacyDeepLink();
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  });
</script>

<svelte:head>
  <title>{formatPageTitle(demo ? 'Inventar-Demo' : 'Inventar')}</title>
  {#if demo}<link rel="icon" href={asset('favicon.svg')} />{/if}
</svelte:head>

{#if demo}
  <nav class="demo-navigation" aria-label="Demo-Navigation">
    <div class="demo-navigation__inner">
      <a href={resolve('/')}>
        <img src={asset('favicon.svg')} alt="" width="24" height="24" />
        Inventar-Demo
      </a>
      <a href="https://github.com/Christen-am-Gueterplatz/churchtools-inventory-extension/blob/main/docs/BENUTZUNG.md">Benutzeranleitung</a>
    </div>
  </nav>
{/if}

<section class="inventory-ui" aria-labelledby="inventory-title">
  {#if demo}
    <p class="notice demo-notice">
      <span><strong>Demo-Modus</strong> · Mit fiktiven Daten kannst du die Bearbeitung ausprobieren. Änderungen werden nicht gespeichert.</span>
    </p>
  {/if}
  <header class="page-heading">
    <div>
      <h1 id="inventory-title">
        <a href={resolve('/')} class="brand-link">
          <Boxes size={23} aria-hidden="true" />
          <span>Inventar</span>
        </a>
      </h1>
      <p>Verwaltung von Assets, Standorten, Stückzahlen und Dokumentation.</p>
    </div>
    {#if inventoryStore.loaded && inventoryStore.canView}
      <div class="header-right">
        <QrScannerModal />
        <div class="stats-pill" aria-label="Bestandsübersicht">
          <span><strong>{inventoryStore.assets.length}</strong> Assets</span>
          <span>·</span>
          <span><strong>{inventoryStore.totalQuantity}</strong> Stück gesamt</span>
          <span>·</span>
          <span><strong>{inventoryStore.locations.length}</strong> Standorte</span>
        </div>
      </div>
    {/if}
  </header>

  {#if inventoryStore.error}
    <p class="notice error" role="alert">
      <TriangleAlert size={18} aria-hidden="true" />
      <span>{inventoryStore.error}</span>
    </p>
  {/if}
  {#if inventoryStore.message}
    <p class="notice" class:demo-feedback={demo} role="status">
      {#if demo}<TriangleAlert size={18} aria-hidden="true" />{:else}<Check size={18} aria-hidden="true" />{/if}
      <span>{inventoryStore.message}</span>
    </p>
  {/if}

  {#if inventoryStore.busy}
    <p class="notice" role="status">{demo ? 'Beispieldaten werden geladen …' : 'Inventar wird aus ChurchTools geladen …'}</p>
  {:else if !inventoryStore.canView}
    <p class="notice error" role="alert">
      <TriangleAlert size={18} aria-hidden="true" />
      <span>Dir fehlen aktuell die Leserechte für das Modul „Inventar“.</span>
    </p>
  {:else}
    {@render children()}
  {/if}
</section>

<style>
  .inventory-ui .demo-notice {
    margin-bottom: var(--space-md);
    border-color: var(--inventory-accent);
  }
  .inventory-ui {
    --inventory-accent: #0069a8;
    --inventory-accent-hover: #005588;
    --inventory-warning: #b45309;
    --inventory-danger: #b91c1c;
    --inventory-border: color-mix(in srgb, currentColor 24%, transparent);
    --inventory-divider: color-mix(in srgb, currentColor 14%, transparent);
    --inventory-tint: color-mix(in srgb, #55759b 9%, transparent);
    --inventory-tint-strong: color-mix(in srgb, var(--inventory-accent) 16%, transparent);
    --space-xs: 0.25rem;
    --space-sm: 0.5rem;
    --space-md: 0.75rem;
    --space-lg: 1rem;
    --space-xl: 1.5rem;
    --control-height: 2.25rem;
    --control-radius: 0.35rem;
    display: grid;
    gap: var(--space-lg);
    max-width: 82rem;
    margin-inline: auto;
    padding: var(--space-xl) clamp(var(--space-lg), 3vw, 2rem);
  }
  .page-heading {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: var(--space-sm) var(--space-lg);
  }
  h1 {
    margin: 0 0 var(--space-xs);
    font-size: 1.5rem;
    font-weight: 600;
    line-height: 1.3;
  }
  .brand-link {
    display: inline-flex;
    align-items: center;
    gap: var(--space-sm);
    color: inherit;
    text-decoration: none;
  }
  .brand-link:hover {
    color: var(--inventory-accent);
  }
  p {
    margin: 0;
  }
  .header-right {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-sm);
  }
  .stats-pill {
    display: inline-flex;
    flex-wrap: wrap;
    gap: var(--space-sm);
    padding: var(--space-xs) var(--space-md);
    border: 1px solid var(--inventory-divider);
    border-radius: 999px;
    background: var(--inventory-tint);
    font-size: 0.9em;
  }
  .inventory-ui :global(.notice) {
    display: flex;
    align-items: center;
    gap: var(--space-sm);
    padding: var(--space-md) var(--space-lg);
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
    background: var(--inventory-tint);
  }
  .inventory-ui :global(.notice.error) {
    border-color: color-mix(in srgb, var(--inventory-danger) 40%, transparent);
    background: color-mix(in srgb, var(--inventory-danger) 10%, transparent);
  }
  .inventory-ui :global(.panel) {
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
    background: transparent;
    overflow: hidden;
  }
  .inventory-ui :global(.panel-titlebar) {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-sm);
    padding: var(--space-md) var(--space-lg);
    border-bottom: 1px solid var(--inventory-divider);
    background: var(--inventory-tint);
  }
  .inventory-ui :global(.section-heading) {
    display: flex;
    align-items: center;
    gap: var(--space-sm);
    margin: 0;
    font-size: 1.1rem;
    font-weight: 600;
    line-height: 1.35;
  }
  .inventory-ui :global(.section-heading > svg) {
    flex: none;
  }
  .inventory-ui :global(.action-row),
  .inventory-ui :global(.form-actions) {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-sm);
  }
  .inventory-ui :global(.form-actions) {
    justify-content: flex-end;
  }
  .inventory-ui :global(.list-action-danger) {
    color: var(--inventory-danger);
    border-color: color-mix(in srgb, var(--inventory-danger) 55%, transparent);
  }
  .inventory-ui :global(.list-action-danger:hover:enabled) {
    background: color-mix(in srgb, var(--inventory-danger) 10%, transparent);
  }
  .inventory-ui :global(.panel-body) {
    padding: var(--space-lg);
    display: grid;
    gap: var(--space-lg);
  }
  .inventory-ui :global(.breadcrumb-bar) {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-sm);
  }
  .inventory-ui :global(.breadcrumbs) {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.92em;
  }
  .inventory-ui :global(.breadcrumbs a:not(.btn)) {
    color: var(--inventory-accent);
    text-decoration: none;
  }
  .inventory-ui :global(.breadcrumbs a:not(.btn):hover) {
    text-decoration: underline;
  }
  :global(:where(.inventory-ui form select)),
  :global(:where(.inventory-ui form label)) {
    min-width: 0;
  }
  :global(:where(.inventory-ui form select)) {
    width: 100%;
  }
  :global(:where(.inventory-ui select)),
  :global(:where(.inventory-ui button)),
  :global(:where(.inventory-ui a.btn)) {
    box-sizing: border-box;
    max-width: 100%;
    min-height: var(--control-height);
    padding: var(--space-xs) 0.7rem;
    font: inherit;
    font-weight: 400;
    color: inherit;
    background: transparent;
    border: 1px solid var(--inventory-border);
    border-radius: var(--control-radius);
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-xs);
    cursor: pointer;
  }
  :global(:where(.inventory-ui button:hover:enabled)),
  :global(:where(.inventory-ui a.btn:hover)) {
    background: var(--inventory-tint);
  }
  :global(:where(.inventory-ui button:disabled)) {
    cursor: default;
    opacity: 0.5;
  }
  .inventory-ui :global(button.primary),
  .inventory-ui :global(a.btn.primary) {
    background: var(--inventory-accent);
    color: white;
    border-color: var(--inventory-accent);
  }
  .inventory-ui :global(button.primary:hover:enabled),
  .inventory-ui :global(a.btn.primary:hover) {
    background: var(--inventory-accent-hover);
  }
  .inventory-ui :global(button.danger) {
    background: var(--inventory-danger);
    color: white;
    border-color: var(--inventory-danger);
  }
  .inventory-ui :global(button.danger:hover:enabled) {
    background: #991b1b;
  }
  :global(:where(.inventory-ui input[type='search'])),
  :global(:where(.inventory-ui input[type='text'])),
  :global(:where(.inventory-ui input[type='url'])),
  :global(:where(.inventory-ui input[type='number'])),
  :global(:where(.inventory-ui input[type='date'])),
  :global(:where(.inventory-ui textarea)) {
    box-sizing: border-box;
    width: 100%;
    min-height: var(--control-height);
    padding: 0.45rem 0.6rem;
    font: inherit;
    font-weight: 400;
    color: inherit;
    background: transparent;
    border: 1px solid var(--inventory-border);
    border-radius: var(--control-radius);
  }
  .inventory-ui :global(option) {
    color: CanvasText;
    background: Canvas;
  }
  .inventory-ui :global(:is(select, input, textarea, button, a):focus-visible) {
    outline: 2px solid var(--inventory-accent);
    outline-offset: 2px;
  }
</style>
