<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { createLabelSheet, defaultLabelOptions, labelsPerSheet } from '../../lib/asset-labels';
  import { resolveAssetTotalQuantity } from '../../lib/inventory';
  import { inventoryStore } from '../../lib/store.svelte';
  import { formatPageTitle } from '../../lib/title';

  let options = $state({ ...defaultLabelOptions });
  let quantityMode = $state<'stock' | 'one' | 'none' | 'article'>('article');
  const slots = Array.from({ length: labelsPerSheet }, (_, index) => index + 1);
  let overrides = $state<Record<string, number | undefined>>({});
  let query = $state('');
  let busy = $state(false);
  let error = $state('');
  let scope = $derived(page.url.searchParams.get('artikel'));
  const byAssetId = new Intl.Collator('de', { numeric: true });
  let assets = $derived([...inventoryStore.assets].sort((a, b) => byAssetId.compare(a.id, b.id)));
  let entries = $derived(assets.map(asset => {
    const stock = resolveAssetTotalQuantity(asset).totalQuantity;
    const defaultCopies = quantityMode === 'none' || (quantityMode === 'article' && scope && scope !== asset.id)
      ? 0
      : quantityMode === 'one' ? 1 : stock;
    const copies = overrides[asset.id] ?? defaultCopies;
    return { asset, stock, copies };
  }));
  let visibleEntries = $derived.by(() => {
    const search = query.trim().toLocaleLowerCase('de');
    return entries
      .filter(({ asset }) => `${asset.name} ${asset.id}`.toLocaleLowerCase('de').includes(search))
      .sort((a, b) => Number(b.asset.id === scope) - Number(a.asset.id === scope));
  });
  let count = $derived(entries.reduce((total, { copies }) => total + copies, 0));
  let sheets = $derived(count && Math.ceil((count + options.firstSlot - 1) / labelsPerSheet));
  let valid = $derived(
    Number.isInteger(options.firstSlot) && options.firstSlot >= 1 && options.firstSlot <= labelsPerSheet &&
    Number.isFinite(options.offsetX) && Math.abs(options.offsetX) <= 5 &&
    Number.isFinite(options.offsetY) && Math.abs(options.offsetY) <= 5 &&
    options.qrSize >= 16 && options.qrSize <= 22 && options.fontSize >= 6 && options.fontSize <= 9 &&
    entries.every(({ copies }) => Number.isSafeInteger(copies) && copies >= 0 && copies <= 9999)
  );

  function setAll(mode: 'stock' | 'one' | 'none') {
    quantityMode = mode;
    overrides = {};
  }

  async function exportSheet(preview: boolean) {
    if (!count || !valid || busy) return;
    const tab = preview ? window.open('about:blank', '_blank') : null;
    if (preview && !tab) {
      error = 'Die PDF-Vorschau konnte nicht geöffnet werden. Bitte erlaube Pop-ups oder lade das PDF herunter.';
      return;
    }
    if (tab) tab.opener = null;
    busy = true;
    error = '';
    try {
      const blob = await createLabelSheet(entries, { ...options });
      const url = URL.createObjectURL(blob);
      if (tab) {
        tab.location.replace(url);
      } else {
        const link = document.createElement('a');
        link.href = url;
        link.download = 'Inventaretiketten-Avery-3657.pdf';
        link.click();
      }
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      tab?.close();
      error = 'Das Etiketten-PDF konnte nicht erstellt werden.';
    } finally {
      busy = false;
    }
  }
</script>

<svelte:head><title>{formatPageTitle('Etiketten drucken · Inventar')}</title></svelte:head>

<a class="btn" href={resolve('/')}>Zurück zur Übersicht</a>
<h2>Etiketten drucken</h2>
<div class="print-layout">
  <section class="panel" aria-labelledby="sheet-heading">
    <h3 id="sheet-heading">Avery Zweckform 3657</h3>
    <p>A4 · 40 Etiketten · 48,5 × 25,4 mm</p>
    <div class="settings">
      <label>Erste Position <input type="number" min="1" max="40" bind:value={options.firstSlot} /></label>
      <label>QR-Größe (mm) <input type="number" min="16" max="22" bind:value={options.qrSize} /></label>
      <label>Horizontaler Versatz (mm) <input type="number" min="-5" max="5" step="0.1" bind:value={options.offsetX} /></label>
      <label>Vertikaler Versatz (mm) <input type="number" min="-5" max="5" step="0.1" bind:value={options.offsetY} /></label>
      <label>Schriftgröße (pt) <input type="number" min="6" max="9" bind:value={options.fontSize} /></label>
    </div>
    <label class="guides"><input type="checkbox" bind:checked={options.cutGuides} /> Schnittlinien für den Probedruck</label>
    <div class="sheet-map" aria-hidden="true">
      {#each slots as slot (slot)}
        <span class:filled={slot >= options.firstSlot && slot < options.firstSlot + count}>{slot}</span>
      {/each}
    </div>
    <p aria-live="polite">{count} Etiketten auf {sheets} {sheets === 1 ? 'Bogen' : 'Bögen'}</p>
    <div class="actions">
      <button type="button" class="btn primary" disabled={!count || !valid || busy} onclick={() => exportSheet(true)}>PDF öffnen und drucken</button>
      <button type="button" class="btn" disabled={!count || !valid || busy} onclick={() => exportSheet(false)}>PDF herunterladen</button>
    </div>
    <p>Einseitig in tatsächlicher Größe (100 %) drucken. Den Sitz zuerst auf Normalpapier prüfen.</p>
    {#if !valid}<p class="notice error" role="alert">Bitte prüfe die Eingabebereiche und Stückzahlen.</p>{/if}
    {#if error}<p class="notice error" role="alert">{error}</p>{/if}
  </section>

  <section class="panel" aria-labelledby="articles-heading">
    <h3 id="articles-heading">Artikel und Druckmenge</h3>
    <div class="actions">
      <button type="button" class="btn" onclick={() => setAll('stock')}>Nach Bestand</button>
      <button type="button" class="btn" onclick={() => setAll('one')}>Je ein Etikett</button>
      <button type="button" class="btn" onclick={() => setAll('none')}>Alle abwählen</button>
    </div>
    <label class="search">Artikel suchen <input type="search" bind:value={query} /></label>
    {#each visibleEntries as { asset, stock, copies } (asset.id)}
      <label class="article">
        <span><strong>{asset.name}</strong><br /><small>{asset.id} · {stock} im Bestand</small></span>
        <input
          aria-label={`Druckmenge für ${asset.name} (${asset.id})`}
          type="number" min="0" max="9999" step="1" value={copies}
          oninput={(event) => {
            const input = event.currentTarget;
            overrides[asset.id] = input.value ? input.valueAsNumber : 0;
          }} />
      </label>
    {:else}
      <p>Keine Artikel gefunden.</p>
    {/each}
  </section>
</div>

<style>
  .print-layout { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-md); align-items: start; }
  .panel { padding: var(--space-md); }
  .settings { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .75rem; }
  .settings label, .search { display: grid; gap: .25rem; }
  input { min-width: 0; }
  .guides, .search { margin: 1rem 0; }
  .guides { display: flex; align-items: center; gap: .5rem; }
  .sheet-map { display: grid; grid-template-columns: repeat(4, 1fr); gap: 2px; max-width: 19rem; }
  .sheet-map span { border: 1px solid currentColor; border-radius: .2rem; text-align: center; padding: .15rem; opacity: .4; }
  .sheet-map .filled { opacity: 1; background: #e2ecff; color: #143a7a; }
  .actions { display: flex; flex-wrap: wrap; gap: .5rem; }
  .article { display: grid; grid-template-columns: minmax(0, 1fr) 5rem; gap: 1rem; align-items: center; padding: .65rem 0; border-bottom: 1px solid var(--border, #d7dce2); }
  @media (max-width: 760px) { .print-layout { grid-template-columns: 1fr; } }
</style>
