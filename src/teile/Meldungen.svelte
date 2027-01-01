<script lang="ts">
  import { spiel } from '../ansicht/spiel.svelte.ts'
  import type { MeldungText } from '../inhalt/texte.ts'
  import { MINUTE } from '../kern/werte.ts'

  interface Props { meldungen: readonly { nummer: number; zeit: number; text: MeldungText }[] }
  const { meldungen }: Props = $props()
  const SICHTBAR = 45 * MINUTE
  const neueste = $derived(meldungen.filter((m) => spiel.zeit - m.zeit < SICHTBAR * Math.max(1, spiel.laeuft)).slice(-3))
</script>

<div class="meldungen" aria-live="polite">
  {#each neueste as m (m.nummer)}
    <div class={['meldung', { gefahr: m.text.gefahr }]}><i class="fa-solid {m.text.symbol}"></i>{m.text.text}</div>
  {/each}
</div>

<style>
  .meldungen { position: absolute; left: 10px; bottom: 10px; display: grid; gap: 4px; justify-items: start; pointer-events: none; }
  .meldung { background: var(--flaeche); padding: 5px 11px; border-radius: var(--ecke); font-weight: 600; }
  .meldung i { margin-right: 8px; color: var(--gut); }
  .meldung.gefahr i { color: var(--gefahr); }
  @media (max-width: 760px), (max-height: 480px) { .meldung:not(:last-child) { display: none; } }
</style>
