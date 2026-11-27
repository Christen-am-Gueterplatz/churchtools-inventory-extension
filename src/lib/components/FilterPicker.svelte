<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import MapPin from '@lucide/svelte/icons/map-pin';
  import Tag from '@lucide/svelte/icons/tag';
  import LocationIcon from './LocationIcon.svelte';

  type Option = { id: string; name: string; path?: string; icon?: string };

  let { options, value = $bindable(''), label, emptyLabel, unknownLabel = '', kind, disabled = false }: {
    options: Option[];
    value?: string;
    label: string;
    emptyLabel: string;
    unknownLabel?: string;
    kind: 'location' | 'label';
    disabled?: boolean;
  } = $props();

  let picker = $state<HTMLDetailsElement>();
  let trigger = $state<HTMLElement>();
  let selected = $derived(options.find(option => option.id === value));
  let currentName = $derived(selected?.name ?? (value ? unknownLabel || emptyLabel : emptyLabel));

  function close(restoreFocus = false) {
    if (restoreFocus) trigger?.focus();
    if (picker) picker.open = false;
  }

  function select(id: string) {
    value = id;
    close(true);
  }

  function handleKey(event: KeyboardEvent) {
    if (!picker) return;
    if (event.key === 'Escape' && picker.open) {
      event.preventDefault();
      close(true);
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    picker.open = true;
    const options = [...picker.querySelectorAll('button')];
    const index = options.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === 'ArrowDown'
      ? (index + 1) % options.length
      : (index <= 0 ? options.length - 1 : index - 1);
    options[next]?.focus();
  }
</script>

{#snippet icon(name?: string)}
  {#if name}<LocationIcon icon={name} size={16} />
  {:else if kind === 'location'}<MapPin size={16} aria-hidden="true" />
  {:else}<Tag size={16} aria-hidden="true" />{/if}
{/snippet}

{#if disabled}
  <button type="button" class="picker-trigger" disabled aria-label={label}>
    {@render icon(selected?.icon)} <span>{currentName}</span> <ChevronDown size={15} aria-hidden="true" />
  </button>
{:else}
  <details class="picker" bind:this={picker} onfocusout={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) close();
  }}>
    <summary class="picker-trigger" bind:this={trigger} onkeydown={handleKey}
      aria-label={`${label}, ${selected?.path ?? currentName}`} title={selected?.path ?? currentName}>
      {@render icon(selected?.icon)} <span>{currentName}</span> <ChevronDown size={15} aria-hidden="true" />
    </summary>
    <div class="picker-options" role="group" aria-label={label}>
      <button type="button" aria-pressed={!value} onclick={() => select('')} onkeydown={handleKey}>
        {@render icon()} <span>{emptyLabel}</span>
        {#if !value}<Check size={15} aria-hidden="true" />{/if}
      </button>
      {#each options as option (option.id)}
        <button type="button" aria-pressed={value === option.id} onclick={() => select(option.id)} onkeydown={handleKey}>
          {@render icon(option.icon)} <span>{option.path ?? option.name}</span>
          {#if value === option.id}<Check size={15} aria-hidden="true" />{/if}
        </button>
      {/each}
    </div>
  </details>
{/if}

<style>
  .picker { position: relative; min-width: 0; max-width: 100%; }
  .picker-trigger {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: flex-start;
    width: 100%;
    min-height: var(--control-height);
    padding: var(--space-xs) .7rem;
    gap: var(--space-xs);
    border: 1px solid var(--inventory-border);
    border-radius: var(--control-radius);
    list-style: none;
  }
  summary.picker-trigger { cursor: pointer; }
  summary::-webkit-details-marker { display: none; }
  summary:focus-visible { outline: 2px solid var(--inventory-accent); outline-offset: 2px; }
  .picker-trigger span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .picker :global(svg) { flex: none; }
  .picker-options {
    position: absolute;
    z-index: 4;
    inset-block-start: calc(100% + var(--space-xs));
    inset-inline-start: 0;
    width: 100%;
    max-height: min(20rem, 55vh);
    overflow: auto;
    box-sizing: border-box;
    padding: var(--space-xs);
    background: Canvas;
    color: CanvasText;
    border: 1px solid var(--inventory-border);
    border-radius: var(--control-radius);
    box-shadow: 0 4px 12px var(--inventory-divider);
  }
  .picker-options button {
    display: flex;
    justify-content: flex-start;
    width: 100%;
    border-color: transparent;
    text-align: start;
    overflow-wrap: anywhere;
  }
  .picker-options button[aria-pressed='true'] { background: var(--inventory-tint-strong); }
  .picker-options button span { flex: 1; }
</style>
