<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import QrCode from '@lucide/svelte/icons/qr-code';
  import SwitchCamera from '@lucide/svelte/icons/switch-camera';
  import X from '@lucide/svelte/icons/x';
  import { onDestroy } from 'svelte';
  import { parseScannedInventoryTarget } from '../inventory';
  import { inventoryStore } from '../store.svelte';

  let open = $state(false);
  let facingMode = $state<'user' | 'environment'>('environment');
  let error = $state('');
  let statusText = $state('Kamera wird gestartet …');
  let videoEl = $state<HTMLVideoElement | undefined>();

  let stream: MediaStream | undefined;
  let rafId = 0;
  let canvas: HTMLCanvasElement | undefined;
  let decodeQr: ((data: Uint8ClampedArray, width: number, height: number) => { data: string } | null) | undefined;

  function stopStream() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (stream) {
      for (const track of stream.getTracks()) track.stop();
      stream = undefined;
    }
    if (videoEl) {
      videoEl.srcObject = null;
    }
  }

  function closeScanner() {
    stopStream();
    open = false;
    error = '';
  }

  async function startCamera(mode: 'user' | 'environment') {
    stopStream();
    error = '';
    statusText = mode === 'user' ? 'Frontkamera aktiv – QR-Code vor die Kamera halten.' : 'Rückkamera aktiv – QR-Code vor die Kamera halten.';

    if (!navigator.mediaDevices?.getUserMedia) {
      error = 'Kamerazugriff wird von diesem Browser nicht unterstützt.';
      return;
    }

    try {
      const [{ default: jsQR }, mediaStream] = await Promise.all([
        decodeQr ? Promise.resolve({ default: decodeQr }) : import('jsqr'),
        navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode } },
          audio: false
        })
      ]);
      decodeQr = jsQR;
      if (!open) {
        for (const track of mediaStream.getTracks()) track.stop();
        return;
      }
      stream = mediaStream;
      if (videoEl) {
        videoEl.srcObject = mediaStream;
        await videoEl.play();
        scanFrame();
      }
    } catch {
      error = 'Kamerazugriff fehlgeschlagen. Bitte Berechtigung prüfen.';
    }
  }

  function handleDecoded(raw: string): boolean {
    const target = parseScannedInventoryTarget(raw);
    if (target.locationId) {
      closeScanner();
      void goto(resolve('/standort/[locationId]', { locationId: target.locationId }));
      return true;
    }
    if (target.assetId) {
      closeScanner();
      void goto(resolve('/asset/[assetId]', { assetId: target.assetId }));
      return true;
    }
    if (target.id) {
      const loc = inventoryStore.locations.find(l => l.assetId === target.id || l.id === target.id);
      closeScanner();
      if (loc) {
        void goto(resolve('/standort/[locationId]', { locationId: loc.assetId || loc.id }));
      } else {
        void goto(resolve('/asset/[assetId]', { assetId: target.id }));
      }
      return true;
    }
    statusText = `Unbekannter QR-Code: ${raw.slice(0, 60)}`;
    return false;
  }

  function scanFrame() {
    if (!open || !videoEl || !decodeQr) return;
    if (videoEl.readyState >= videoEl.HAVE_ENOUGH_DATA && videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
      canvas ??= document.createElement('canvas');
      canvas.width = videoEl.videoWidth;
      canvas.height = videoEl.videoHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const result = decodeQr(imageData.data, imageData.width, imageData.height);
        if (result?.data && handleDecoded(result.data)) return;
      }
    }
    rafId = requestAnimationFrame(scanFrame);
  }

  function openScanner() {
    open = true;
    facingMode = 'environment';
    void startCamera('environment');
  }

  function toggleCamera() {
    facingMode = facingMode === 'user' ? 'environment' : 'user';
    void startCamera(facingMode);
  }

  onDestroy(stopStream);
</script>

<button type="button" class="btn mobile-scanner-btn" onclick={openScanner}>
  <QrCode size={16} aria-hidden="true" /> Scannen
</button>

{#if open}
  <div class="scanner-backdrop" role="presentation" onclick={(e) => { if (e.target === e.currentTarget) closeScanner(); }}>
    <div class="scanner-dialog" role="dialog" aria-modal="true" aria-labelledby="scanner-title">
      <header class="scanner-header">
        <h2 id="scanner-title"><QrCode size={17} aria-hidden="true" /> QR-Code scannen</h2>
        <div class="scanner-actions">
          <button type="button" class="btn" onclick={toggleCamera}>
            <SwitchCamera size={15} aria-hidden="true" />
            {facingMode === 'user' ? 'Rückkamera' : 'Frontkamera'}
          </button>
          <button type="button" class="btn" aria-label="Scanner schließen" onclick={closeScanner}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      </header>

      <div class="scanner-body">
        {#if error}
          <p class="notice error" role="alert">{error}</p>
        {:else}
          <div class="video-frame">
            <video bind:this={videoEl} playsinline muted autoplay></video>
          </div>
          <p class="scanner-status" role="status">{statusText}</p>
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  .mobile-scanner-btn {
    display: none;
  }
  @media (pointer: coarse), (max-width: 860px) {
    .mobile-scanner-btn {
      display: inline-flex;
    }
  }
  .scanner-backdrop {
    position: fixed;
    inset: 0;
    z-index: 1000;
    background: rgba(15, 23, 42, 0.65);
    display: grid;
    place-items: center;
    padding: var(--space-md);
  }
  .scanner-dialog {
    width: min(100%, 28rem);
    background: Canvas;
    color: CanvasText;
    border: 1px solid var(--inventory-border);
    border-radius: var(--control-radius);
    overflow: hidden;
    display: grid;
  }
  .scanner-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-sm);
    padding: 0.75rem 1rem;
    border-bottom: 1px solid var(--inventory-divider);
    background: var(--inventory-surface);
  }
  .scanner-header h2 {
    margin: 0;
    font-size: 1rem;
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
  }
  .scanner-actions {
    display: inline-flex;
    align-items: center;
    gap: var(--space-xs);
  }
  .scanner-body {
    padding: var(--space-md);
    display: grid;
    gap: var(--space-sm);
  }
  .video-frame {
    position: relative;
    width: 100%;
    aspect-ratio: 4 / 3;
    background: #0f172a;
    border-radius: var(--control-radius);
    overflow: hidden;
  }
  video {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .scanner-status {
    margin: 0;
    font-size: 0.9em;
    opacity: 0.8;
    text-align: center;
  }
</style>
