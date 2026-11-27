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
      <Check size={13} aria-hidden="true" />
    {:else}
      <Copy size={13} aria-hidden="true" />
    {/if}
  </button>
  <span class="copy-feedback" role="status">{feedback}</span>
</span>

<style>
  .id-actions {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    margin-inline-start: 0.3rem;
  }
  code {
    display: inline-flex;
    align-items: center;
    line-height: 1;
    font-size: 0.9em;
    opacity: 0.78;
  }
  button {
    min-height: 1.65rem;
    min-width: 1.65rem;
    padding: 0.2rem;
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
