<script lang="ts">
  import type { Snippet } from 'svelte'
  interface Props { titel: string; farbe: string; symbol: string; unten?: boolean; children: Snippet; tasten: Snippet }
  const { titel, farbe, symbol, unten = false, children, tasten }: Props = $props()
</script>

<div class={['lage', { unten }]}>
  <div class="fenster" role="dialog" aria-label={titel}>
    <div class="kopf"><span class="farbsymbol" style:--f={farbe}><i class="fa-solid {symbol}"></i></span><h2>{titel}</h2></div>
    <div class="inhalt">{@render children()}</div>
    <div class="tasten">{@render tasten()}</div>
  </div>
</div>

<style>
  .lage { position: absolute; inset: 0; display: grid; place-items: center; padding: 14px; z-index: 5; pointer-events: none; }
  .lage.unten { place-items: end center; }
  .fenster { pointer-events: auto; background: var(--flaeche); border-radius: 10px; padding: 16px; width: min(34rem, 100%); max-height: 100%; overflow: auto; display: grid; gap: 12px; box-shadow: 0 12px 40px rgb(30 0 50 / 0.35); }
  .kopf { display: flex; align-items: center; gap: 12px; }
  .farbsymbol { width: 44px; height: 44px; font-size: 34px; }
  h2 { font-size: 1.3rem; line-height: 1.2; }
  .inhalt { display: grid; gap: 10px; }
  .tasten { display: flex; gap: 8px; justify-content: flex-end; align-items: center; }
  /* Am Telefon ist die Bühne zu klein für ein Fenster: es liegt über der Bedienung, die Zelle bleibt frei. */
  @media (max-width: 760px), (max-height: 480px) {
    .lage, .lage.unten { position: fixed; place-items: end center; padding: 8px 8px calc(8px + env(safe-area-inset-bottom)); }
  }
</style>
