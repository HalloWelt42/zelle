<script lang="ts">
  import { spiel } from '../ansicht/spiel.svelte.ts'
  import { FARBE, VORRAT_FARBE } from '../inhalt/farben.ts'
  import type { Anzeige, Marke } from '../inhalt/fuehrung.ts'
  import { VORRAT_TEXT, type Begriff } from '../inhalt/lexikon.ts'
  import { gesundheit } from '../kern/gewebe/lage.ts'
  import type { Gewebestand } from '../kern/gewebe/typen.ts'
  import type { Spielstand, Vorrat } from '../kern/typen.ts'
  import { TEILE, fassungsvermoegen } from '../kern/werte.ts'

  interface Props { nachschlagen: (b: Begriff) => void }
  const { nachschlagen }: Props = $props()

  interface Feld { id: string; begriff: Begriff; symbol: string; farbe: string; name: string; wert: string; dazu: string; warnung: boolean }

  const vorzeichen = (n: number): string => (n > 0 ? `+${n}` : String(n))
  const vorratsfelder = (menge: Record<Vorrat, number>, rate: Record<Vorrat, number>, platz: number): Feld[] =>
    (['glucose', 'aminosaeuren', 'fettsaeuren'] as Vorrat[]).map((v) => ({
      id: v, begriff: VORRAT_TEXT[v].begriff, symbol: VORRAT_TEXT[v].symbol, farbe: VORRAT_FARBE[v], name: VORRAT_TEXT[v].name,
      wert: String(Math.floor(menge[v] / TEILE)),
      dazu: menge[v] >= platz * TEILE ? 'voll' : `${vorzeichen(rate[v])}/h`,
      warnung: menge[v] === 0,
    }))

  function zellfelder(s: Spielstand): Feld[] {
    const r = spiel.werte
    const gesunde = s.nachbarn.filter((n) => n !== 'infiziert').length
    return [
      ...vorratsfelder(s.vorraete, r.vorraete, fassungsvermoegen(s.groesse)),
      { id: 'atp', begriff: 'atp', symbol: 'fa-battery-full', farbe: FARBE.atp, name: 'ATP', wert: `${Math.floor(r.energie.versorgung / 10)} %`, dazu: `${r.energie.atmung + r.energie.gaerung}/${r.energie.bedarf}`, warnung: r.energie.versorgung < 900 } as Feld,
      { id: 'zustand', begriff: 'zellmembran', symbol: 'fa-heart', farbe: '#e0245e', name: 'Zustand', wert: `${Math.ceil(s.zustand / TEILE)} %`, dazu: r.zustand === 0 ? 'stabil' : `${vorzeichen(r.zustand)}/h`, warnung: s.zustand < 50 * TEILE } as Feld,
      { id: 'nachbarn', begriff: 'nachbarzelle', symbol: 'fa-people-group', farbe: '#ff7a45', name: 'Nachbarn', wert: `${gesunde}/${s.nachbarn.length}`, dazu: 'gesund', warnung: gesunde < s.nachbarn.length } as Feld,
    ].filter((f) => spiel.frei.anzeigen.has(f.id as Anzeige))
  }

  function gewebefelder(g: Gewebestand): Feld[] {
    const l = spiel.lage!
    const eigene = g.herde.filter((h) => g.zellen.some((z) => z.platz === h.platz)).length
    return [
      ...vorratsfelder(g.vorraete, l.vorraete, l.lager),
      { id: 'zellen', begriff: 'gewebe', symbol: 'fa-hexagon-nodes', farbe: FARBE.zellmembran, name: 'Zellen', wert: String(g.zellen.length), dazu: l.gewebe.length > 0 ? `${l.gewebe.length} Gewebe` : '', warnung: false },
      { id: 'herde', begriff: 'virus', symbol: 'fa-viruses', farbe: FARBE.virus, name: 'Herde', wert: String(g.herde.length), dazu: eigene > 0 ? `${eigene} bei dir` : '', warnung: eigene > 0 },
      { id: 'gesundheit', begriff: 'nachbarzelle', symbol: 'fa-heart', farbe: '#e0245e', name: 'Gesund', wert: `${gesundheit(g)} %`, dazu: '', warnung: gesundheit(g) < 80 },
    ]
  }
  const felder = $derived(spiel.gewebe ? gewebefelder(spiel.gewebe) : zellfelder(spiel.welt.zelle))
</script>

<div class="leiste" data-fuehrung={'vorraete' satisfies Marke}>
  {#each felder as a (a.id)}
    <button onclick={() => nachschlagen(a.begriff)} title={a.name} aria-label="{a.name}: {a.wert} {a.dazu}" data-fuehrung="anzeige:{a.id}">
      <span class="farbsymbol" style:--f={a.farbe}><i class="fa-solid {a.symbol}"></i></span>
      <span class="werte">
        <span class="name">{a.name}</span>
        <span class={['zahl wert', { warnung: a.warnung }]}>{a.wert}</span>
        <span class="zahl dazu">{a.dazu}</span>
      </span>
    </button>
  {/each}
</div>

<style>
  .leiste { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 4px; padding: 4px 10px; background: var(--flaeche); min-height: 56px; }
  button { display: flex; align-items: center; gap: 6px; padding: 5px 6px; text-align: left; min-width: 0; }
  .farbsymbol { width: 27px; height: 32px; font-size: 23px; }
  .werte { display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 5px; align-items: baseline; min-width: 0; line-height: 1.15; }
  .name { grid-column: 1 / -1; font-size: 0.82rem; color: var(--text-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .wert { font-weight: 700; font-size: 1.1rem; white-space: nowrap; }
  .wert.warnung { color: var(--gefahr); }
  .dazu { font-size: 0.82rem; color: var(--text-2); white-space: nowrap; overflow: hidden; min-height: 1.15em; }
  @media (max-width: 1180px) { .werte { grid-template-columns: minmax(0, 1fr); } .leiste { min-height: 68px; } }
  @media (max-width: 760px) {
    .leiste { grid-template-columns: repeat(3, minmax(0, 1fr)); padding: 4px 6px; min-height: 100px; align-content: start; }
    .name { display: none; }
    button { padding: 3px 5px; gap: 6px; }
    .farbsymbol { width: 25px; height: 28px; font-size: 19px; }
    .werte { grid-template-columns: auto minmax(0, 1fr); column-gap: 6px; }
  }
  @media (max-height: 480px) and (orientation: landscape) {
    .leiste { grid-template-columns: repeat(3, minmax(0, 1fr)); padding: 4px 6px 4px 0; align-content: center; min-height: 72px; }
    .leiste button { min-height: 30px; padding: 2px 5px; gap: 6px; }
    .farbsymbol { width: 22px; height: 24px; font-size: 17px; }
    .name { display: none; }
    .werte { grid-template-columns: auto minmax(0, 1fr); column-gap: 6px; }
  }
</style>
