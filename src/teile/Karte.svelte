<script lang="ts">
  import type { Marke } from '../inhalt/fuehrung.ts'
  import { VORRAT_FARBE } from '../inhalt/farben.ts'
  import { VORRAT_TEXT } from '../inhalt/lexikon.ts'
  import type { Vorrat } from '../kern/typen.ts'

  /** Eine Sache, die man in Auftrag geben kann: Symbol, Name, Wirkung, Preis. */
  interface Props {
    name: string
    zeile: string
    symbol: string
    farbe: string
    gesperrt?: boolean
    anzahl?: string
    preise?: readonly { vorrat: Vorrat; menge: number }[]
    fehlt?: readonly Vorrat[]
    marke?: Marke
    beiKlick: () => void
  }
  const { name, zeile, symbol, farbe, gesperrt = false, anzahl = '', preise = [], fehlt = [], marke, beiKlick }: Props = $props()
</script>

<button class="karte" disabled={gesperrt} data-fuehrung={marke} onclick={beiKlick}>
  <span class="farbsymbol" style:--f={farbe}><i class="fa-solid {symbol}"></i></span>
  <span class="text"><span class="name">{name}</span><span class={['zeile', { warnung: gesperrt }]}>{zeile}</span></span>
  <span class="anzahl zahl">{anzahl}</span>
  <span class="preise">
    {#each preise as k (k.vorrat)}
      <span class={['preis zahl', { fehlt: fehlt.includes(k.vorrat) }]} title={VORRAT_TEXT[k.vorrat].name}>
        <i class="fa-solid {VORRAT_TEXT[k.vorrat].symbol}" style:color={VORRAT_FARBE[k.vorrat]}></i>{k.menge}
      </span>
    {/each}
  </span>
</button>

<style>
  .karte { display: grid; grid-template-columns: 38px minmax(0, 1fr) auto; column-gap: 10px; align-items: center; padding: 6px 9px 6px 6px; text-align: left; background: var(--flaeche); width: 100%; }
  .farbsymbol { width: 38px; height: 42px; font-size: 25px; grid-row: span 2; }
  .text { display: flex; flex-direction: column; line-height: 1.2; min-width: 0; grid-row: span 2; }
  .name { font-weight: 700; }
  .zeile { color: var(--text-2); font-size: 0.9rem; }
  .zeile.warnung { color: var(--gefahr); }
  .anzahl { font-weight: 700; text-align: right; min-height: 1.3em; }
  .preise { display: flex; gap: 9px; justify-content: flex-end; }
  .preis { font-size: 0.9rem; white-space: nowrap; }
  .preis i { margin-right: 4px; }
  .preis.fehlt { color: var(--gefahr); font-weight: 700; }
  .karte:disabled .farbsymbol { opacity: 0.45; }
  .karte:disabled .name { color: var(--text-2); }
</style>
