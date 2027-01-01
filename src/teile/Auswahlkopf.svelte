<script lang="ts">
  interface Props { name: string; zeile: string; symbol: string; farbe: string }
  const { name, zeile, symbol, farbe }: Props = $props()
</script>

<div class="kopf">
  <span class="farbsymbol" style:--f={farbe}><i class="fa-solid {symbol}"></i></span>
  <div><h2>{name}</h2><p>{zeile}</p></div>
</div>

<style>
  .kopf { display: flex; gap: 11px; align-items: center; padding: 2px 4px 8px; }
  .farbsymbol { width: 40px; font-size: 32px; }
  h2 { font-size: 1.2rem; line-height: 1.15; }
  p { color: var(--text-2); font-size: 0.95rem; }
</style>
