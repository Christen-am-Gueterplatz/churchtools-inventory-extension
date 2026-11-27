<script lang="ts">
  import Minus from '@lucide/svelte/icons/minus';
  import Plus from '@lucide/svelte/icons/plus';

  let { value, label, min = 0, max, required = false, invalid = false, onValueChange }: {
    value: number | undefined;
    label: string;
    min?: number;
    max?: number;
    required?: boolean;
    invalid?: boolean;
    onValueChange: (value: number) => void;
  } = $props();

  let numericValue = $derived(value !== undefined && Number.isFinite(value) ? value : min);
  let upperLimit = $derived(max ?? Number.MAX_SAFE_INTEGER);

  function adjust(delta: number) {
    onValueChange(Math.min(upperLimit, Math.max(min, Math.round(numericValue) + delta)));
  }
</script>

<div class="quantity-stepper" role="group" aria-label={label}>
  <button type="button" aria-label={`${label} verringern`} disabled={numericValue <= min} onclick={() => adjust(-1)}>
    <Minus size={15} aria-hidden="true" />
  </button>
  <input type="number" {min} {max} step="1" {required} inputmode="numeric" aria-label={label}
    aria-invalid={invalid} value={value}
    oninput={(event) => onValueChange(event.currentTarget.value ? event.currentTarget.valueAsNumber : 0)} />
  <button type="button" aria-label={`${label} erhöhen`} disabled={numericValue >= upperLimit} onclick={() => adjust(1)}>
    <Plus size={15} aria-hidden="true" />
  </button>
</div>

<style>
  .quantity-stepper {
    display: inline-flex;
    align-items: stretch;
    justify-self: start;
    max-width: 100%;
  }
  .quantity-stepper button {
    min-width: var(--control-height);
    padding-inline: var(--space-xs);
  }
  .quantity-stepper button:first-child { border-start-end-radius: 0; border-end-end-radius: 0; }
  .quantity-stepper button:last-child { border-start-start-radius: 0; border-end-start-radius: 0; }
  .quantity-stepper input {
    box-sizing: border-box;
    min-width: 0;
    width: 3.25rem;
    min-height: var(--control-height);
    padding-inline: .15rem;
    border-inline: 0;
    border-radius: 0;
    text-align: center;
    appearance: textfield;
  }
  .quantity-stepper input:focus-visible { position: relative; z-index: 1; }
  .quantity-stepper input[aria-invalid="true"] { border-color: var(--inventory-danger); }
  input::-webkit-inner-spin-button, input::-webkit-outer-spin-button { appearance: none; margin: 0; }
</style>
