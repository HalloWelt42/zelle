<script lang="ts">
  import type { Marke } from '../inhalt/fuehrung.ts'
  interface Props { werte: readonly { wert: string; name: string; warnung?: boolean }[]; marke?: Marke }
  const { werte, marke }: Props = $props()
</script>

<div class="lage" data-fuehrung={marke} style:--spalten={werte.length}>
  {#each werte as w (w.name)}<div><span class={['zahl', { warnung: w.warnung }]}>{w.wert}</span>{w.name}</div>{/each}
</div>

<style>
  .lage { display: grid; grid-template-columns: repeat(var(--spalten), minmax(0, 1fr)); gap: 5px; margin-bottom: 8px; }
  .lage div { display: flex; flex-direction: column; background: var(--flaeche-2); border-radius: var(--ecke); padding: 7px 9px; font-size: 0.85rem; color: var(--text-2); line-height: 1.2; }
  .lage span { font-size: 1.15rem; font-weight: 700; color: var(--text); white-space: nowrap; }
  .lage span.warnung { color: var(--gefahr); }
</style>
