<script lang="ts">
  import {
    COMMON_ICON_NODES,
    DEFAULT_LOCATION_ICON,
    loadAllLucideIcons
  } from '../location-icons';
  import type { IconCatalog, IconNode } from '../location-icons';

  let { icon, size = 15 }: { icon?: string; size?: number } = $props();

  let extraCatalog = $state<IconCatalog | undefined>();

  let iconId = $derived(icon?.trim() || DEFAULT_LOCATION_ICON);

  $effect(() => {
    if (!(iconId in COMMON_ICON_NODES) && !extraCatalog) {
      void loadAllLucideIcons().then(loaded => {
        extraCatalog = loaded;
      });
    }
  });

  let node = $derived<IconNode>(
    COMMON_ICON_NODES[iconId] ?? extraCatalog?.[iconId] ?? COMMON_ICON_NODES[DEFAULT_LOCATION_ICON]
  );
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true">
  {#each node as [tag, attrs], index (index)}
    <svelte:element this={tag} {...attrs} />
  {/each}
</svg>
