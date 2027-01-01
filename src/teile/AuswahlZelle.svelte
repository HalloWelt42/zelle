<script lang="ts">
  import { spiel } from '../ansicht/spiel.svelte.ts'
  import { BERUF_FARBE } from '../inhalt/farben.ts'
  import { BERUF_WIRKUNG, planText, zellhindernisText } from '../inhalt/gewebetexte.ts'
  import { BAUPLAN_TEXT, LEXIKON } from '../inhalt/lexikon.ts'
  import { istBauteil, plaetzeBelegt, zelldauer, zellhindernis, zellkosten } from '../kern/gewebe/auftraege.ts'
  import type { Gewebelage } from '../kern/gewebe/lage.ts'
  import type { Gewebestand, Koerperzelle, Zellplan } from '../kern/gewebe/typen.ts'
  import { KERNTEIL, SPEZIALBERUFE } from '../kern/gewebe/werte.ts'
  import { INNERE_BAUTEILE, MEMBRAN_BAUTEILE, STUNDE, TEILE, plaetzeInnen, plaetzeMembran } from '../kern/werte.ts'
  import Auswahlkopf from './Auswahlkopf.svelte'
  import Gruppe from './Gruppe.svelte'
  import Karte from './Karte.svelte'
  import Kennzahlen from './Kennzahlen.svelte'
  import { halten } from './halten.ts'

  interface Props { gewebe: Gewebestand; lage: Gewebelage; zelle: Koerperzelle }
  const { gewebe, lage, zelle: z }: Props = $props()
  const w = $derived(lage.zellen.get(z.platz)!)
  const kernteil = $derived(KERNTEIL[z.beruf])
  const belegt = $derived(plaetzeBelegt(z))
  const innen = $derived<Zellplan[]>([kernteil, ...INNERE_BAUTEILE.filter((b) => b !== kernteil)])
  const kraft = $derived((w.leistung / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 }))

  const stunden = (s: number): string => `${Math.max(1, Math.round(s / STUNDE))} h`
  const wirkung = (plan: Zellplan): string => {
    if (plan === kernteil) return 'Macht diese Zelle besser'
    if (istBauteil(plan) || plan === 'membran') return BAUPLAN_TEXT[plan].wirkung
    return plan === 'teilung' ? '' : BERUF_WIRKUNG[plan]
  }
  const anteil = (beginn: number, fertig: number): number => Math.min(100, (100 * (gewebe.stand - beginn)) / Math.max(1, fertig - beginn))
  const auftrag = (plan: Zellplan): void => { spiel.handeln({ art: 'auftrag', platz: z.platz, plan }) }
</script>

{#snippet karte(plan: Zellplan)}
  {const t = $derived(planText(plan))}
  {const weg = $derived(zellhindernis(gewebe, z, plan))}
  {const preise = $derived(zellkosten(gewebe, z, plan))}
  {const fehlt = $derived(preise.filter((k) => gewebe.vorraete[k.vorrat] < k.menge * TEILE).map((k) => k.vorrat))}
  <Karte name={t.name} symbol={t.symbol} farbe={t.farbe} marke="auftrag:{plan}" gesperrt={weg !== null} {preise} {fehlt}
    zeile={weg ? zellhindernisText(weg, fehlt) : `${wirkung(plan)}, ${stunden(zelldauer(lage, z, plan))}`} anzahl={istBauteil(plan) ? String(z.bauteile[plan]) : ''} beiKlick={() => auftrag(plan)} />
{/snippet}

<Auswahlkopf name={LEXIKON[z.beruf].name} zeile={BERUF_WIRKUNG[z.beruf]} symbol={LEXIKON[z.beruf].symbol} farbe={BERUF_FARBE[z.beruf]} />
<Kennzahlen werte={[
  { wert: `${Math.ceil(z.zustand / TEILE)} %`, name: 'Zustand', warnung: z.zustand < 50 * TEILE },
  { wert: `${Math.floor(w.versorgung / 10)} %`, name: 'ATP', warnung: w.versorgung < 900 },
  { wert: kraft, name: w.imGewebe ? 'Leistung, im Gewebe' : 'Leistung' },
]} />

{#if spiel.ansicht.innen}
  <button class="blick" data-fuehrung="hinaus" onclick={() => spiel.handeln({ art: 'hinaus' })}><i class="fa-solid fa-hexagon-nodes"></i> Zum Gewebe</button>
{:else}
  <button class="blick" data-fuehrung="hinein" onclick={() => spiel.handeln({ art: 'hinein' })}><i class="fa-solid fa-magnifying-glass-plus"></i> Hineinsehen</button>
{/if}
{#if z.einsatz && z.einsatz.weg !== 'zurueck'}
  <button class="blick" onclick={() => spiel.handeln({ art: 'zurueck', platz: z.platz })}><i class="fa-solid fa-rotate-left"></i> Zurückrufen</button>
{/if}

{#if z.auftraege.length > 0}
  <Gruppe name="In Arbeit">
    {#each z.auftraege as a, i (i)}
      {const t = $derived(planText(a.plan))}
      <div class="arbeit" style:--p="{i === 0 ? anteil(a.beginn, a.fertig) : 0}%">
        <span class="farbsymbol" style:--f={t.farbe}><i class="fa-solid {t.symbol}"></i></span>
        <span class="name">{t.name}</span>
        {#if i === 0}<span class="zahl rest">noch {stunden(a.fertig - gewebe.stand)}</span>
        {:else}<button class="weg" title="Zum Abbrechen 1 s halten" aria-label="{t.name}, zum Abbrechen 1 s halten" {@attach halten(() => spiel.handeln({ art: 'abbrechen', platz: z.platz, nummer: i }))}><i class="fa-solid fa-xmark"></i></button>{/if}
      </div>
    {/each}
  </Gruppe>
{/if}

{#if z.beruf === 'stammzelle'}
  <Gruppe name="Beruf wählen" stand="endgültig">{#each SPEZIALBERUFE as b (b)}{@render karte(b)}{/each}</Gruppe>
  <p class="tipp">Zum Teilen wählst du einen freien Platz neben deinen Zellen.</p>
{/if}
<div data-fuehrung="innenleben">
  <Gruppe name="Innenleben" stand="{belegt.innen}/{plaetzeInnen(z.groesse)}">{#each innen as p (p)}{@render karte(p)}{/each}</Gruppe>
  <Gruppe name="Membran" stand="{belegt.membran}/{plaetzeMembran(z.groesse)}">{#each [...MEMBRAN_BAUTEILE, 'membran'] as Zellplan[] as p (p)}{@render karte(p)}{/each}</Gruppe>
</div>

<style>
  .blick { width: 100%; margin-bottom: 8px; font-weight: 600; }
  .blick i { margin-right: 7px; }
  .arbeit { display: grid; grid-template-columns: 38px minmax(0, 1fr) auto; align-items: center; column-gap: 8px; min-height: 44px; border-radius: var(--ecke); padding: 0 0 0 4px; background: linear-gradient(to right, var(--flaeche-3) var(--p), var(--flaeche) var(--p)); }
  .farbsymbol { font-size: 21px; }
  .name { font-weight: 600; }
  .rest { padding-right: 10px; }
  .weg { width: 44px; touch-action: none; background: linear-gradient(to top, var(--flaeche-3) 50%, var(--flaeche) 50%) 0 0 / 100% 200%; }
  .weg:global([data-gehalten]) { background-position: 0 100%; transition: background-position 1s linear; color: var(--gefahr); }
  .tipp { color: var(--text-2); padding: 0 4px 12px; font-size: 0.95rem; }
</style>
