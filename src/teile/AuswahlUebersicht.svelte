<script lang="ts">
  import { spiel } from '../ansicht/spiel.svelte.ts'
  import { BERUF_FARBE } from '../inhalt/farben.ts'
  import { ERREGER_TEXT, planText } from '../inhalt/gewebetexte.ts'
  import { LEXIKON } from '../inhalt/lexikon.ts'
  import type { Gewebestand, Koerperzelle } from '../kern/gewebe/typen.ts'
  import { TEILE } from '../kern/werte.ts'
  import Gruppe from './Gruppe.svelte'
  import Karte from './Karte.svelte'
  import Schalter from './Schalter.svelte'

  interface Props { gewebe: Gewebestand }
  const { gewebe }: Props = $props()
  const nerven = $derived(gewebe.zellen.some((z) => z.beruf === 'nervenzelle'))
  const tut = (z: Koerperzelle): string =>
    z.auftraege[0] ? planText(z.auftraege[0].plan).name : z.einsatz ? (z.einsatz.weg === 'zurueck' ? 'auf dem Rückweg' : 'im Einsatz') : 'hat nichts zu tun'
  /** Wer nichts zu tun hat, steht oben. */
  const zellen = $derived([...gewebe.zellen].sort((a, b) => Math.min(1, a.auftraege.length) - Math.min(1, b.auftraege.length) || a.platz - b.platz))
</script>

{#if gewebe.herde.length > 0}
  <Gruppe name="Infektionsherde" stand={String(gewebe.herde.length)}>
    {#each [...gewebe.herde].sort((a, b) => b.last - a.last).slice(0, 5) as h (h.platz)}
      {const t = $derived(ERREGER_TEXT[h.art])}
      <Karte name={t.herd} zeile="{h.last} Erreger" symbol={t.symbol} farbe={t.farbe} beiKlick={() => spiel.handeln({ art: 'platz', platz: h.platz })} />
    {/each}
  </Gruppe>
{/if}
{#if nerven}
  <Gruppe name="Nervenzellen">
    <Schalter name="Fresszellen selbst losschicken" folge="zu Herden in ihrer Nähe" symbol="fa-bolt-lightning" farbe={BERUF_FARBE.nervenzelle} an={gewebe.patrouille} umschalten={() => spiel.handeln({ art: 'patrouille' })} />
  </Gruppe>
{/if}
<Gruppe name="Deine Zellen" stand={String(gewebe.zellen.length)}>
  {#each zellen as z (z.platz)}
    <Karte name={LEXIKON[z.beruf].name} zeile={tut(z)} symbol={LEXIKON[z.beruf].symbol} farbe={BERUF_FARBE[z.beruf]} anzahl="{Math.ceil(z.zustand / TEILE)} %" beiKlick={() => spiel.handeln({ art: 'platz', platz: z.platz })} />
  {/each}
</Gruppe>
