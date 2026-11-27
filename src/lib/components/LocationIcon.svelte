<script lang="ts">
  import Archive from '@lucide/svelte/icons/archive';
  import AudioLines from '@lucide/svelte/icons/audio-lines';
  import Baby from '@lucide/svelte/icons/baby';
  import Briefcase from '@lucide/svelte/icons/briefcase';
  import Building2 from '@lucide/svelte/icons/building-2';
  import DoorOpen from '@lucide/svelte/icons/door-open';
  import MapPin from '@lucide/svelte/icons/map-pin';
  import Mic from '@lucide/svelte/icons/mic';
  import Shapes from '@lucide/svelte/icons/shapes';
  import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
  import Users from '@lucide/svelte/icons/users';
  import Utensils from '@lucide/svelte/icons/utensils';
  import Video from '@lucide/svelte/icons/video';
  import Warehouse from '@lucide/svelte/icons/warehouse';
  import Wifi from '@lucide/svelte/icons/wifi';
  import Zap from '@lucide/svelte/icons/zap';
  import { getLocationIconOption } from '../location-icons';

  let { icon, size = 15 }: { icon?: string; size?: number } = $props();

  let iconId = $derived(getLocationIconOption(icon).id);
</script>

{#if iconId === 'building-2'}
  <Building2 {size} aria-hidden="true" />
{:else if iconId === 'users'}
  <Users {size} aria-hidden="true" />
{:else if iconId === 'sliders-horizontal'}
  <SlidersHorizontal {size} aria-hidden="true" />
{:else if iconId === 'archive'}
  <Archive {size} aria-hidden="true" />
{:else if iconId === 'zap'}
  <Zap {size} aria-hidden="true" />
{:else if iconId === 'mic'}
  <Mic {size} aria-hidden="true" />
{:else if iconId === 'utensils'}
  <Utensils {size} aria-hidden="true" />
{:else if iconId === 'baby'}
  <Baby {size} aria-hidden="true" />
{:else if iconId === 'shapes'}
  <Shapes {size} aria-hidden="true" />
{:else if iconId === 'warehouse'}
  <Warehouse {size} aria-hidden="true" />
{:else if iconId === 'door-open'}
  <DoorOpen {size} aria-hidden="true" />
{:else if iconId === 'audio-lines'}
  <AudioLines {size} aria-hidden="true" />
{:else if iconId === 'video'}
  <Video {size} aria-hidden="true" />
{:else if iconId === 'wifi'}
  <Wifi {size} aria-hidden="true" />
{:else if iconId === 'briefcase'}
  <Briefcase {size} aria-hidden="true" />
{:else}
  <MapPin {size} aria-hidden="true" />
{/if}
