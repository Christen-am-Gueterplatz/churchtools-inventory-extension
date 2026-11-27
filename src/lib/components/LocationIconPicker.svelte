<script lang="ts">
  import LocationIcon from './LocationIcon.svelte';
  import { DEFAULT_LOCATION_ICON, LOCATION_ICON_OPTIONS } from '../location-icons';

  let { value = $bindable(DEFAULT_LOCATION_ICON) }: { value: string } = $props();
</script>

<div class="icon-picker" role="group" aria-label="Standort-Icon auswählen">
  {#each LOCATION_ICON_OPTIONS as option (option.id)}
    <button
      type="button"
      class="icon-choice"
      class:selected={(value || DEFAULT_LOCATION_ICON) === option.id}
      aria-pressed={(value || DEFAULT_LOCATION_ICON) === option.id}
      title={option.label}
      onclick={() => (value = option.id)}>
      <LocationIcon icon={option.id} size={16} />
      <span>{option.label}</span>
    </button>
  {/each}
</div>

<style>
  .icon-picker {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }
  .icon-choice {
    min-height: 2rem;
    padding: 0.25rem 0.55rem;
    font-size: 0.85em;
  }
  .icon-choice.selected {
    background: var(--inventory-tint-strong);
    border-color: var(--inventory-accent);
    font-weight: 600;
  }
</style>
