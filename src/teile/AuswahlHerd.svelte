<script lang="ts">
  import { spiel } from '../ansicht/spiel.svelte.ts'
  import { BERUF_FARBE } from '../inhalt/farben.ts'
  import { ERREGER_TEXT } from '../inhalt/gewebetexte.ts'
  import { LEXIKON } from '../inhalt/lexikon.ts'
  import { bilanz, einsatzbereit } from '../kern/gewebe/erreger.ts'
  import { fresskraft, wegzeit, zelleAuf, type Gewebelage } from '../kern/gewebe/lage.ts'
  import type { Gewebestand, Herd } from '../kern/gewebe/typen.ts'
  import { ERREGER } from '../kern/gewebe/werte.ts'
  import { MINUTE, STUNDE, TEILE } from '../kern/werte.ts'
  import Auswahlkopf from './Auswahlkopf.svelte'
  import Gruppe from './Gruppe.svelte'
  import Karte from './Karte.svelte'
  import Kennzahlen from './Kennzahlen.svelte'
  import { halten } from './halten.ts'

  interface Props { gewebe: Gewebestand; lage: Gewebelage; herd: Herd }
  const { gewebe, lage, herd }: Props = $props()
  const t = $derived(ERREGER_TEXT[herd.art])
  const b = $derived(bilanz(gewebe, lage, herd))
  const eigen = $derived(zelleAuf(gewebe, herd.platz))
  const unterwegs = $derived(gewebe.zellen.filter((z) => z.einsatz?.ziel === herd.platz && z.einsatz.weg === 'hin').length)
  const fresszellen = $derived(
    gewebe.zellen.filter((z) => z.beruf === 'fresszelle' && z.platz !== herd.platz && z.einsatz === null)
      .map((z) => ({ z, weg: wegzeit(lage, z.platz, herd.platz), kraft: fresskraft(lage.zellen.get(z.platz)!) }))
      .sort((x, y) => x.weg - y.weg),
  )
  const dauer = (s: number): string => (s < STUNDE ? `${Math.ceil(s / MINUTE)} min` : `${(s / STUNDE).toLocaleString('de-DE', { maximumFractionDigits: 1 })} h`)
  const ansteckend = $derived(herd.last >= ERREGER[herd.art].steckAnAb)
</script>

<Auswahlkopf name={t.herd} zeile={ansteckend ? 'Steckt die Nachbarplätze an' : `Ansteckend ab ${ERREGER[herd.art].steckAnAb} Erregern`} symbol={t.symbol} farbe={t.farbe} />
<Kennzahlen werte={[
  { wert: String(herd.last), name: 'Erreger', warnung: ansteckend },
  { wert: `+${b.zuwachs}`, name: 'neu je Stunde' },
  { wert: b.abwehr ? `-${b.abwehr}` : '0', name: 'Abwehr je Stunde' },
]} />
<div data-fuehrung="schicken">
  <Gruppe name="Fresszelle schicken" stand={unterwegs > 0 ? `${unterwegs} unterwegs` : ''}>
    {#each fresszellen as f (f.z.platz)}
      {const bereit = $derived(einsatzbereit(f.z))}
      <Karte name={LEXIKON.fresszelle.name} zeile={bereit ? `${dauer(f.weg)} Weg, schafft ${f.kraft} je Stunde` : 'Muss sich erst erholen'} symbol={LEXIKON.fresszelle.symbol} farbe={BERUF_FARBE.fresszelle}
        anzahl="{Math.ceil(f.z.zustand / TEILE)} %" gesperrt={!bereit} beiKlick={() => spiel.handeln({ art: 'schicken', platz: f.z.platz, ziel: herd.platz })} />
    {:else}
      <p>Gerade ist keine Fresszelle frei.</p>
    {/each}
  </Gruppe>
</div>
{#if eigen && gewebe.zellen.length > 1}
  <button class="opfern" {@attach halten(() => spiel.handeln({ art: 'apoptose', platz: herd.platz }))}>
    <i class="fa-solid fa-hand-holding-heart"></i><span><b>Apoptose: 1 s halten</b><br />Die Zelle geht verloren, die Erreger auch</span>
  </button>
{/if}

<style>
  p { color: var(--text-2); padding: 4px; }
  .opfern { display: flex; align-items: center; gap: 12px; width: 100%; padding: 7px 12px; margin-bottom: 12px; text-align: left; line-height: 1.2; touch-action: none; user-select: none; -webkit-user-select: none; background: linear-gradient(to right, var(--flaeche-3) 50%, var(--flaeche) 50%) 100% 0 / 200% 100%; }
  .opfern i { color: #ff5a6e; font-size: 24px; }
  .opfern:global([data-gehalten]) { background-position: 0 0; transition: background-position 1s linear; }
</style>
