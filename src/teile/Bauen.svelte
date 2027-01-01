<script lang="ts">
  import { spiel } from '../ansicht/spiel.svelte.ts'
  import { BAUPLAN_FARBE } from '../inhalt/farben.ts'
  import { BAUPLAN_TEXT } from '../inhalt/lexikon.ts'
  import { hindernisText } from '../inhalt/texte.ts'
  import { belegt, hindernis, kosten } from '../kern/auftraege.ts'
  import type { Bauplan, Bauteil } from '../kern/typen.ts'
  import { INNERE_BAUTEILE, MEMBRAN_BAUTEILE, TEILE, plaetzeInnen, plaetzeMembran } from '../kern/werte.ts'
  import Gruppe from './Gruppe.svelte'
  import Karte from './Karte.svelte'

  /** Bauaufträge der einzelnen Zelle in der Einführung. */
  const s = $derived(spiel.welt.zelle)
  const gruppen = $derived(
    [
      { name: 'In der Membran', stand: `${belegt(s, MEMBRAN_BAUTEILE)}/${plaetzeMembran(s.groesse)}`, plaene: MEMBRAN_BAUTEILE as readonly Bauplan[] },
      { name: 'Im Zellplasma', stand: `${belegt(s, INNERE_BAUTEILE)}/${plaetzeInnen(s.groesse)}`, plaene: INNERE_BAUTEILE as readonly Bauplan[] },
      { name: 'Ganze Zelle', stand: `Größe ${s.groesse}`, plaene: ['membran', 'replikation', 'teilung'] as readonly Bauplan[] },
    ]
      .map((g) => ({ ...g, plaene: g.plaene.filter((p) => spiel.frei.plaene.has(p)) }))
      .filter((g) => g.plaene.length > 0),
  )
  const anzahl = (plan: Bauplan): string => (plan in s.bauteile ? String(s.bauteile[plan as Bauteil]) : '')
</script>

{#each gruppen as g (g.name)}
  <Gruppe name={g.name} stand={g.stand}>
    {#each g.plaene as plan (plan)}
      {const weg = $derived(hindernis(s, plan))}
      {const preise = $derived(kosten(s, plan))}
      {const fehlt = $derived(preise.filter((k) => s.vorraete[k.vorrat] < k.menge * TEILE).map((k) => k.vorrat))}
      <Karte
        name={BAUPLAN_TEXT[plan].name} symbol={BAUPLAN_TEXT[plan].symbol} farbe={BAUPLAN_FARBE[plan]} marke="plan:{plan}"
        zeile={weg ? hindernisText(weg, fehlt) : BAUPLAN_TEXT[plan].wirkung} gesperrt={weg !== null} anzahl={anzahl(plan)} {preise} {fehlt}
        beiKlick={() => spiel.handeln({ art: 'bauen', plan })}
      />
    {/each}
  </Gruppe>
{/each}
