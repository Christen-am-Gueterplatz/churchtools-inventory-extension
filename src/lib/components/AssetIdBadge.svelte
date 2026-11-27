<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import Copy from '@lucide/svelte/icons/copy';

  let { id, href }: { id: string; href: string } = $props();
  let feedback = $state('');
  let copied = $state(false);

  async function copyLink() {
    copied = false;
    try {
      await navigator.clipboard.writeText(new URL(href, window.location.origin).href);
      copied = true;
      feedback = 'Direktlink kopiert.';
    } catch {
      feedback = 'Der Direktlink konnte nicht kopiert werden.';
    }
  }
</script>

<span class="id-actions">
  <code>{id}</code>
  <button type="button" aria-label="Direktlink kopieren" title={feedback || 'Direktlink kopieren'} onclick={copyLink}>
    {#if copied}
      <Check size={15} aria-hidden="true" />
    {:else}
      <Copy size={15} aria-hidden="true" />
    {/if}
  </button>
  <span class="copy-feedback" role="status">{feedback}</span>
</span>

<style>
  .id-actions {
    display: inline-flex;
    align-items: center;
    gap: var(--space-xs);
  }
  code {
    padding: var(--space-xs) var(--space-sm);
    border: 1px solid var(--inventory-divider);
    border-radius: var(--control-radius);
    background: var(--inventory-tint);
  }
  button {
    min-width: var(--control-height);
    padding-inline: var(--space-xs);
  }
  .copy-feedback {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
