<script lang="ts">
  /*
   * A box for a number that people type in their own way ("18.4 million", "47%", "47,5").
   * What is typed is read as it changes; the box is tidied when it is left. Anything that
   * isn't a number in range is said so in words beside an icon, never by colour alone.
   */
  import { faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
  import Icon from '@eurth/style/components/Icon.svelte';
  import { untrack } from 'svelte';

  let {
    id,
    label,
    value = $bindable(),
    parse,
    format,
    min,
    max,
    whole = false,
    inputmode = 'decimal',
    help = '',
    problem,
    element = $bindable(),
  }: {
    id: string;
    label: string;
    value: number;
    /** Reads what was typed; null when it isn't a number. */
    parse: (text: string) => number | null;
    /** Writes the number as the box shows it at rest. */
    format: (value: number) => string;
    min: number;
    max: number;
    /** Whole numbers only. */
    whole?: boolean;
    inputmode?: 'decimal' | 'numeric' | 'text';
    /** A line under the box. */
    help?: string;
    /** What to say when the entry can't be used. */
    problem: string;
    /** The input itself, for whoever wants to point at it. */
    element?: HTMLInputElement;
  } = $props();

  // Drawn with the number from the first moment, before any script has run in the browser.
  let text = $state(untrack(() => format(value)));
  let focused = $state(false);
  let bad = $state(false);

  // At rest the box shows the number as the calculator has it.
  $effect(() => {
    const shown = format(value);
    if (!focused) {
      text = shown;
      bad = false;
    }
  });

  function typed() {
    const read = parse(text);
    if (read === null || read < min || read > max) {
      bad = true;
      return;
    }
    bad = false;
    value = whole ? Math.round(read) : read;
  }
</script>

<label class="eu-field">
  <span class="eu-label">{label}</span>
  <input
    bind:this={element}
    bind:value={text}
    class="eu-input eu-input--data"
    {inputmode}
    autocomplete="off"
    spellcheck="false"
    aria-invalid={bad}
    aria-describedby="{id}-note"
    oninput={typed}
    onfocus={() => (focused = true)}
    onblur={() => (focused = false)}
  />
  <span id="{id}-note" aria-live="polite">
    {#if bad}
      <span class="eu-error"><Icon icon={faTriangleExclamation} /> {problem}</span>
    {:else if help}
      <span class="eu-help">{help}</span>
    {/if}
  </span>
</label>
