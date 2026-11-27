<script lang="ts">
  import { onMount } from 'svelte';
  import { SvelteMap } from 'svelte/reactivity';
  import Boxes from '@lucide/svelte/icons/boxes';
  import Check from '@lucide/svelte/icons/check';
  import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
  import InstanceEditorModal from '../lib/components/InstanceEditorModal.svelte';
  import type { InstanceFormSubmit } from '../lib/components/InstanceEditorModal.svelte';
  import InventoryFilters from '../lib/components/InventoryFilters.svelte';
  import LabelManagerModal from '../lib/components/LabelManagerModal.svelte';
  import LocationManagerModal from '../lib/components/LocationManagerModal.svelte';
  import LocationTree from '../lib/components/LocationTree.svelte';
  import ProductDetailModal from '../lib/components/ProductDetailModal.svelte';
  import ProductEditorModal from '../lib/components/ProductEditorModal.svelte';
  import ProductGrid from '../lib/components/ProductGrid.svelte';
  import type { ProductFormSubmit } from '../lib/components/ProductEditorModal.svelte';
  import {
    deleteInstance,
    deleteLabel,
    deleteLocation,
    deleteProduct,
    deleteProductFile,
    loadChunkedMediaCategory,
    loadInventory,
    saveInstance,
    saveLabel,
    saveLocation,
    saveProduct,
    uploadProductFile
  } from '../lib/churchtools';
  import type { CategoryShorty } from '../lib/churchtools';
  import {
    buildLocationTree,
    exportInventoryCsv,
    filterInventoryProducts,
    nextAssetId,
    parseDeepLink
  } from '../lib/inventory';
  import type {
    InstanceStatus,
    InventoryFileMeta,
    InventoryInstance,
    InventoryLabel,
    InventoryLocation,
    InventoryProduct
  } from '../lib/inventory';
  import { triggerDownload } from '../lib/media';
  import { canViewInventory, getCategoryPermissions } from '../lib/permissions';
  import type { CustomModulePermissions } from '../lib/permissions';

  let moduleId = $state(0);
  let categories = $state<Partial<Record<CategoryShorty, number>>>({});
  let permissions = $state<CustomModulePermissions>({});

  let locations = $state<InventoryLocation[]>([]);
  let labels = $state<InventoryLabel[]>([]);
  let products = $state<InventoryProduct[]>([]);
  let instances = $state<InventoryInstance[]>([]);
  let files = $state<InventoryFileMeta[]>([]);

  const photoUrls = new SvelteMap<string, string>();
  const documentUrls = new SvelteMap<string, string>();
  let documentsLoaded = false;

  let query = $state('');
  let selectedLocationId = $state<string | null>(null);
  let selectedLabelId = $state<string | null>(null);
  let selectedStatus = $state<InstanceStatus | 'all'>('all');
  let viewMode = $state<'cards' | 'table'>('cards');

  let openProductId = $state<string | null>(null);
  let highlightAssetId = $state<string | null>(null);
  let editingProduct = $state<InventoryProduct | undefined>();
  let showProductEditor = $state(false);
  let instanceModalTarget = $state<{ product: InventoryProduct; instance?: InventoryInstance } | null>(null);
  let showLocationManager = $state(false);
  let showLabelManager = $state(false);

  let busy = $state(true);
  let mutating = $state(false);
  let error = $state('');
  let message = $state('');

  let productPerms = $derived(getCategoryPermissions(permissions, categories.products));
  let instancePerms = $derived(getCategoryPermissions(permissions, categories.instances));
  let locationPerms = $derived(getCategoryPermissions(permissions, categories.locations));
  let labelPerms = $derived(getCategoryPermissions(permissions, categories.labels));
  let canEditCore = $derived(
    productPerms.canCreate && productPerms.canEdit && instancePerms.canCreate && instancePerms.canEdit
  );
  let canDeleteCore = $derived(productPerms.canDelete && instancePerms.canDelete);
  let canManageLocations = $derived(locationPerms.canCreate && locationPerms.canEdit);
  let canManageLabels = $derived(labelPerms.canCreate && labelPerms.canEdit);

  let locationTree = $derived(buildLocationTree(locations, instances));
  let totalQuantity = $derived(instances.reduce((sum, inst) => sum + Math.max(0, inst.quantity || 0), 0));
  let summaries = $derived(
    filterInventoryProducts(products, instances, locations, labels, {
      query,
      locationId: selectedLocationId,
      labelId: selectedLabelId,
      status: selectedStatus
    })
  );
  let openProduct = $derived(openProductId ? products.find(p => p.id === openProductId) : undefined);
  let openProductInstances = $derived(
    openProduct
      ? instances.filter(i => i.productId === openProduct.id).sort((a, b) => a.assetId.localeCompare(b.assetId, 'de'))
      : []
  );
  let openProductFiles = $derived(openProduct ? files.filter(f => f.productId === openProduct.id) : []);
  let suggestedAssetId = $derived(nextAssetId(instances, locations));

  function createId(): string {
    return typeof crypto?.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  function applyDeepLink() {
    const target = parseDeepLink(window.location.hash, window.location.search);
    if (target.assetId) {
      const match = instances.find(i => i.assetId === target.assetId);
      if (match) {
        openProductId = match.productId;
        highlightAssetId = match.assetId;
      }
      return;
    }
    if (target.productId) {
      const match = products.find(p => p.id === target.productId);
      if (match) {
        openProductId = match.id;
        highlightAssetId = null;
      }
      return;
    }
    if (target.locationId && locations.some(l => l.id === target.locationId)) {
      selectedLocationId = target.locationId;
    }
  }

  async function runMutation(task: () => Promise<void>) {
    error = '';
    message = '';
    mutating = true;
    try {
      await task();
    } catch (reason) {
      error = reason instanceof Error ? reason.message : 'Der Vorgang ist fehlgeschlagen.';
    } finally {
      mutating = false;
    }
  }

  onMount(() => {
    void (async () => {
      try {
        const loaded = await loadInventory();
        moduleId = loaded.moduleId;
        categories = loaded.categories;
        permissions = loaded.permissions;
        locations = loaded.locations;
        labels = loaded.labels;
        products = loaded.products;
        instances = loaded.instances;
        files = loaded.files;
        for (const f of loaded.files) {
          if (f.kind === 'photo' && f.inlineDataUrl) photoUrls.set(f.id, f.inlineDataUrl);
        }
        applyDeepLink();
        void loadChunkedMediaCategory(loaded.moduleId, loaded.categories['photo-chunks'], loaded.permissions).then(map => {
          for (const [id, dataUrl] of map.entries()) photoUrls.set(id, dataUrl);
        });
      } catch (reason) {
        error = reason instanceof Error ? reason.message : 'Inventar konnte nicht geladen werden.';
      } finally {
        busy = false;
      }
    })();

    const onHashChange = () => applyDeepLink();
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  });

  function openProductDetail(productId: string) {
    openProductId = productId;
    highlightAssetId = null;
  }

  async function handleProductSubmit(form: ProductFormSubmit) {
    const productCatId = categories.products;
    const instanceCatId = categories.instances;
    if (!productCatId || !instanceCatId) {
      error = 'Die Speicherkategorien für Artikel fehlen oder sind nicht freigegeben.';
      return;
    }

    await runMutation(async () => {
      const now = new Date().toISOString();
      const targetId = editingProduct?.id ?? createId();
      let primaryPhotoId = editingProduct?.primaryPhotoId ?? null;
      const fileIds = [...(editingProduct?.fileIds ?? [])];

      if (form.newPhoto) {
        const photoMeta = await uploadProductFile(moduleId, categories, {
          id: createId(),
          productId: targetId,
          kind: 'photo',
          ...form.newPhoto
        });
        files = [...files, photoMeta];
        photoUrls.set(photoMeta.id, form.newPhoto.dataUrl);
        fileIds.push(photoMeta.id);
        if (!primaryPhotoId) primaryPhotoId = photoMeta.id;
      }

      if (form.newDocument) {
        const docMeta = await uploadProductFile(moduleId, categories, {
          id: createId(),
          productId: targetId,
          kind: 'document',
          ...form.newDocument
        });
        files = [...files, docMeta];
        documentUrls.set(docMeta.id, form.newDocument.dataUrl);
        fileIds.push(docMeta.id);
      }

      const savedProduct = await saveProduct(moduleId, productCatId, {
        recordId: editingProduct?.recordId,
        id: targetId,
        name: form.name,
        manufacturer: form.manufacturer,
        modelNumber: form.modelNumber,
        description: form.description,
        notes: form.notes,
        labelIds: form.labelIds,
        links: form.links,
        primaryPhotoId,
        fileIds,
        createdAt: editingProduct?.createdAt ?? now,
        updatedAt: now
      });

      if (editingProduct) {
        products = products.map(p => (p.id === savedProduct.id ? savedProduct : p));
        message = `Artikel „${savedProduct.name}“ gespeichert.`;
      } else {
        products = [...products, savedProduct];
        if (form.initialInstance) {
          const savedInst = await saveInstance(moduleId, instanceCatId, {
            id: createId(),
            productId: savedProduct.id,
            locationId: form.initialInstance.locationId,
            assetId: form.initialInstance.assetId,
            quantity: form.initialInstance.quantity,
            variant: form.initialInstance.variant,
            serialNumber: '',
            status: form.initialInstance.status,
            statusNote: '',
            createdAt: now,
            updatedAt: now
          });
          instances = [...instances, savedInst];
        }
        message = `Artikel „${savedProduct.name}“ angelegt.`;
      }

      showProductEditor = false;
      editingProduct = undefined;
      openProductId = savedProduct.id;
    });
  }

  async function handleDeleteProduct() {
    const product = openProduct;
    if (!product || !categories.products || !categories.instances) return;
    await runMutation(async () => {
      const linkedInstances = instances.filter(i => i.productId === product.id);
      const linkedFiles = files.filter(f => f.productId === product.id);
      for (const file of linkedFiles) {
        await deleteProductFile(moduleId, categories, file);
      }
      for (const inst of linkedInstances) {
        if (inst.recordId) await deleteInstance(moduleId, categories.instances!, inst.recordId);
      }
      if (product.recordId) await deleteProduct(moduleId, categories.products!, product.recordId);

      files = files.filter(f => f.productId !== product.id);
      instances = instances.filter(i => i.productId !== product.id);
      products = products.filter(p => p.id !== product.id);
      openProductId = null;
      message = `Artikel „${product.name}“ gelöscht.`;
    });
  }

  async function handleInstanceSubmit(form: InstanceFormSubmit) {
    const target = instanceModalTarget;
    if (!target || !categories.instances) return;
    await runMutation(async () => {
      const now = new Date().toISOString();
      const saved = await saveInstance(moduleId, categories.instances!, {
        recordId: target.instance?.recordId,
        id: target.instance?.id ?? createId(),
        productId: target.product.id,
        locationId: form.locationId,
        assetId: form.assetId,
        quantity: form.quantity,
        variant: form.variant,
        serialNumber: form.serialNumber,
        status: form.status,
        statusNote: form.statusNote,
        createdAt: target.instance?.createdAt ?? now,
        updatedAt: now
      });
      instances = target.instance
        ? instances.map(i => (i.id === saved.id ? saved : i))
        : [...instances, saved];
      instanceModalTarget = null;
      message = 'Standortposition gespeichert.';
    });
  }

  async function handleDeleteInstance(inst: InventoryInstance) {
    if (!categories.instances || !inst.recordId) return;
    await runMutation(async () => {
      await deleteInstance(moduleId, categories.instances!, inst.recordId!);
      instances = instances.filter(i => i.id !== inst.id);
      message = 'Standortposition gelöscht.';
    });
  }

  async function handleDownloadFile(file: InventoryFileMeta) {
    await runMutation(async () => {
      let dataUrl = file.inlineDataUrl ?? documentUrls.get(file.id) ?? photoUrls.get(file.id);
      if (!dataUrl) {
        if (!documentsLoaded) {
          const loaded = await loadChunkedMediaCategory(moduleId, categories['file-chunks'], permissions);
          for (const [id, url] of loaded.entries()) documentUrls.set(id, url);
          documentsLoaded = true;
        }
        dataUrl = documentUrls.get(file.id);
      }
      if (!dataUrl) throw new Error('Die Dateidaten konnten nicht geladen werden.');
      triggerDownload(dataUrl, file.name);
    });
  }

  async function handleDeleteFile(file: InventoryFileMeta) {
    if (!openProduct || !categories.products) return;
    await runMutation(async () => {
      await deleteProductFile(moduleId, categories, file);
      files = files.filter(f => f.id !== file.id);
      photoUrls.delete(file.id);
      documentUrls.delete(file.id);
      const updated = await saveProduct(moduleId, categories.products!, {
        ...openProduct,
        primaryPhotoId: openProduct.primaryPhotoId === file.id ? null : openProduct.primaryPhotoId,
        fileIds: openProduct.fileIds.filter(id => id !== file.id),
        updatedAt: new Date().toISOString()
      });
      products = products.map(p => (p.id === updated.id ? updated : p));
      message = `Datei „${file.name}“ gelöscht.`;
    });
  }

  async function handleSaveLocation(input: Omit<InventoryLocation, 'id'> & { id?: string }) {
    if (!categories.locations) return;
    await runMutation(async () => {
      const saved = await saveLocation(moduleId, categories.locations!, {
        ...input,
        id: input.id ?? createId()
      });
      locations = input.id ? locations.map(l => (l.id === saved.id ? saved : l)) : [...locations, saved];
      message = `Standort „${saved.name}“ gespeichert.`;
    });
  }

  async function handleDeleteLocation(loc: InventoryLocation) {
    if (!categories.locations || !loc.recordId) return;
    await runMutation(async () => {
      await deleteLocation(moduleId, categories.locations!, loc.recordId!);
      locations = locations.filter(l => l.id !== loc.id);
      if (selectedLocationId === loc.id) selectedLocationId = null;
      message = `Standort „${loc.name}“ gelöscht.`;
    });
  }

  async function handleSaveLabel(input: Omit<InventoryLabel, 'id'> & { id?: string }) {
    if (!categories.labels) return;
    await runMutation(async () => {
      const saved = await saveLabel(moduleId, categories.labels!, {
        ...input,
        id: input.id ?? createId()
      });
      labels = input.id ? labels.map(l => (l.id === saved.id ? saved : l)) : [...labels, saved];
      message = `Label „${saved.name}“ gespeichert.`;
    });
  }

  async function handleDeleteLabel(lbl: InventoryLabel) {
    if (!categories.labels || !lbl.recordId) return;
    await runMutation(async () => {
      await deleteLabel(moduleId, categories.labels!, lbl.recordId!);
      labels = labels.filter(l => l.id !== lbl.id);
      if (selectedLabelId === lbl.id) selectedLabelId = null;
      message = `Label „${lbl.name}“ gelöscht.`;
    });
  }

  function exportCsv() {
    const csv = exportInventoryCsv(products, instances, locations, labels);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    triggerDownload(url, `technikinventar-${new Date().toISOString().slice(0, 10)}.csv`);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportJson() {
    const payload = JSON.stringify({ exportedAt: new Date().toISOString(), locations, labels, products, instances, files }, null, 2);
    const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
    triggerDownload(url, `technikinventar-backup-${new Date().toISOString().slice(0, 10)}.json`);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
</script>

<svelte:head><title>Inventar</title></svelte:head>

<section class="inventory-ui" aria-labelledby="inventory-title">
  <header class="page-heading">
    <div>
      <h1 id="inventory-title"><Boxes size={23} aria-hidden="true" /> Technikinventar</h1>
      <p>Verwaltung von Geräten, Standorten, Stückzahlen und Dokumentationen bei Christen am Güterplatz.</p>
    </div>
    <div class="stats-pill" aria-label="Bestandsübersicht">
      <span><strong>{products.length}</strong> Artikel</span>
      <span>·</span>
      <span><strong>{totalQuantity}</strong> Stück gesamt</span>
      <span>·</span>
      <span><strong>{locations.length}</strong> Standorte</span>
    </div>
  </header>

  {#if error}
    <p class="notice error" role="alert"><TriangleAlert size={18} aria-hidden="true" /> {error}</p>
  {/if}
  {#if message}
    <p class="notice" role="status"><Check size={18} aria-hidden="true" /> {message}</p>
  {/if}
  {#if busy}
    <p class="notice" role="status">Inventar wird aus ChurchTools geladen …</p>
  {:else if !canViewInventory(permissions)}
    <p class="notice error" role="alert">
      <TriangleAlert size={18} aria-hidden="true" /> Dir fehlen aktuell die Leserechte für das Modul „Inventar“.
    </p>
  {:else}
    <div class="workspace-grid">
      <LocationTree
        tree={locationTree}
        {totalQuantity}
        {selectedLocationId}
        {canManageLocations}
        onSelect={(id) => (selectedLocationId = id)}
        onManageLocations={() => (showLocationManager = true)} />

      <div class="main-col">
        <InventoryFilters
          bind:query
          bind:selectedLabelId
          bind:selectedStatus
          bind:viewMode
          {labels}
          canCreateProduct={canEditCore}
          {canManageLabels}
          onCreateProduct={() => {
            editingProduct = undefined;
            showProductEditor = true;
          }}
          onManageLabels={() => (showLabelManager = true)}
          onExportCsv={exportCsv}
          onExportJson={exportJson} />

        <ProductGrid
          {summaries}
          {locations}
          {labels}
          {photoUrls}
          {viewMode}
          onOpenProduct={openProductDetail} />
      </div>
    </div>
  {/if}
</section>

{#if openProduct}
  <ProductDetailModal
    product={openProduct}
    instances={openProductInstances}
    {locations}
    {labels}
    files={openProductFiles}
    {photoUrls}
    {highlightAssetId}
    canEdit={canEditCore}
    canDelete={canDeleteCore}
    busy={mutating}
    onClose={() => {
      openProductId = null;
      highlightAssetId = null;
    }}
    onEditProduct={() => {
      editingProduct = openProduct;
      showProductEditor = true;
    }}
    onDeleteProduct={handleDeleteProduct}
    onAddInstance={() => (instanceModalTarget = { product: openProduct })}
    onEditInstance={(inst) => (instanceModalTarget = { product: openProduct, instance: inst })}
    onDeleteInstance={handleDeleteInstance}
    onDownloadFile={handleDownloadFile}
    onDeleteFile={handleDeleteFile} />
{/if}

{#if showProductEditor}
  <ProductEditorModal
    product={editingProduct}
    {locations}
    {labels}
    defaultAssetId={suggestedAssetId}
    defaultLocationId={selectedLocationId}
    busy={mutating}
    onClose={() => {
      showProductEditor = false;
      editingProduct = undefined;
    }}
    onSubmit={handleProductSubmit} />
{/if}

{#if instanceModalTarget}
  <InstanceEditorModal
    productName={instanceModalTarget.product.name}
    instance={instanceModalTarget.instance}
    {locations}
    defaultAssetId={suggestedAssetId}
    busy={mutating}
    onClose={() => (instanceModalTarget = null)}
    onSubmit={handleInstanceSubmit} />
{/if}

{#if showLocationManager}
  <LocationManagerModal
    {locations}
    {instances}
    defaultAssetId={suggestedAssetId}
    busy={mutating}
    onClose={() => (showLocationManager = false)}
    onSave={handleSaveLocation}
    onDelete={handleDeleteLocation} />
{/if}

{#if showLabelManager}
  <LabelManagerModal
    {labels}
    busy={mutating}
    onClose={() => (showLabelManager = false)}
    onSave={handleSaveLabel}
    onDelete={handleDeleteLabel} />
{/if}

<style>
  .inventory-ui {
    --inventory-accent: #0069a8;
    --inventory-border: color-mix(in srgb, currentColor 24%, transparent);
    --inventory-divider: color-mix(in srgb, currentColor 14%, transparent);
    --inventory-tint: color-mix(in srgb, #55759b 9%, transparent);
    --inventory-tint-strong: color-mix(in srgb, #0069a8 16%, transparent);
    --space-xs: 0.25rem;
    --space-sm: 0.5rem;
    --space-md: 0.75rem;
    --space-lg: 1rem;
    --space-xl: 1.5rem;
    --control-height: 2.25rem;
    --control-radius: 0.3rem;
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
    display: flex;
    align-items: center;
    gap: var(--space-sm);
    margin: 0 0 var(--space-xs);
    font-size: 1.5rem;
    font-weight: 600;
    line-height: 1.3;
  }
  p {
    margin: 0;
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
  .workspace-grid {
    display: grid;
    grid-template-columns: minmax(15rem, 18rem) minmax(0, 1fr);
    gap: var(--space-lg);
    align-items: start;
  }
  @media (max-width: 860px) {
    .workspace-grid {
      grid-template-columns: 1fr;
    }
  }
  .main-col {
    display: grid;
    gap: var(--space-md);
    min-width: 0;
  }
  .notice {
    display: flex;
    align-items: center;
    gap: var(--space-sm);
    padding: var(--space-md) var(--space-lg);
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
    background: var(--inventory-tint);
  }
  .notice.error {
    background: color-mix(in srgb, #c9434c 10%, transparent);
  }
  .inventory-ui :global(select),
  .inventory-ui :global(button),
  :global(.modal-card select),
  :global(.modal-card button) {
    box-sizing: border-box;
    max-width: 100%;
    min-height: var(--control-height);
    padding: var(--space-xs) var(--space-sm);
    font: inherit;
    font-weight: 400;
    color: inherit;
    background: transparent;
    border: 1px solid var(--inventory-border);
    border-radius: var(--control-radius);
  }
  .inventory-ui :global(button),
  :global(.modal-card button) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-xs);
    cursor: pointer;
  }
  .inventory-ui :global(button:hover:enabled),
  :global(.modal-card button:hover:enabled) {
    background: var(--inventory-tint);
  }
  .inventory-ui :global(button:disabled),
  :global(.modal-card button:disabled) {
    cursor: default;
    opacity: 0.5;
  }
  .inventory-ui :global(button.primary),
  :global(.modal-card button.primary) {
    background: var(--inventory-accent);
    color: white;
    border-color: var(--inventory-accent);
  }
  .inventory-ui :global(button.primary:hover:enabled),
  :global(.modal-card button.primary:hover:enabled) {
    background: #005588;
  }
  .inventory-ui :global(option),
  :global(.modal-card option) {
    color: CanvasText;
    background: Canvas;
  }
  .inventory-ui :global(:is(select, input, textarea, button):focus-visible),
  :global(.modal-card :is(select, input, textarea, button):focus-visible) {
    outline: 2px solid var(--inventory-accent);
    outline-offset: 2px;
  }
</style>
