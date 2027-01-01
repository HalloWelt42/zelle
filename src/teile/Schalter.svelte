<script lang="ts">
  import type { Marke } from '../inhalt/fuehrung.ts'
  interface Props { name: string; folge: string; symbol: string; farbe: string; an: boolean; marke?: Marke; umschalten: () => void }
  const { name, folge, symbol, farbe, an, marke, umschalten }: Props = $props()
</script>

<button class="regler" role="switch" aria-checked={an} data-fuehrung={marke} onclick={umschalten}>
  <span class="farbsymbol" style:--f={farbe}><i class="fa-solid {symbol}"></i></span>
  <span class="text"><span class="name">{name}</span><span class="zeile">{folge}</span></span>
  <span class={['wippe', { an }]}><span></span></span>
</button>

<style>
  .regler { display: grid; grid-template-columns: 38px minmax(0, 1fr) auto; gap: 10px; align-items: center; text-align: left; padding: 6px 10px 6px 6px; background: var(--flaeche); min-height: 56px; width: 100%; }
  .farbsymbol { width: 38px; height: 42px; font-size: 25px; }
  .text { display: flex; flex-direction: column; line-height: 1.2; }
  .name { font-weight: 700; }
  .zeile { color: var(--text-2); font-size: 0.9rem; }
  .wippe { width: 48px; height: 28px; border-radius: 14px; background: var(--flaeche-3); padding: 3px; }
  .wippe span { display: block; width: 22px; height: 22px; border-radius: 50%; background: var(--flaeche); transition: transform 0.15s; }
  .wippe.an { background: var(--gut); }
  .wippe.an span { transform: translateX(20px); }
</style>
