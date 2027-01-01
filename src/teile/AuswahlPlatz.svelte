<script lang="ts">
  import { spiel } from '../ansicht/spiel.svelte.ts'
  import { FARBE } from '../inhalt/farben.ts'
  import { zellhindernisText } from '../inhalt/gewebetexte.ts'
  import { platzFrei, zelldauer, zellhindernis, zellkosten } from '../kern/gewebe/auftraege.ts'
  import { PLAETZE } from '../kern/gewebe/karte.ts'
  import { diffusion, schutz, type Gewebelage } from '../kern/gewebe/lage.ts'
  import type { Gewebestand } from '../kern/gewebe/typen.ts'
  import { STUNDE, TEILE } from '../kern/werte.ts'
  import Auswahlkopf from './Auswahlkopf.svelte'
  import Karte from './Karte.svelte'
  import Kennzahlen from './Kennzahlen.svelte'

  interface Props { gewebe: Gewebestand; lage: Gewebelage; platz: number }
  const { gewebe, lage, platz }: Props = $props()

  /** Die Stammzelle, die am ehesten liefern kann: erst wer darf, dann wer am schnellsten ist. */
  const mutter = $derived(
    gewebe.zellen.filter((z) => z.beruf === 'stammzelle')
      .map((z) => ({ z, weg: zellhindernis(gewebe, z, 'teilung', platz), dauer: zelldauer(lage, z, 'teilung') }))
      .sort((a, b) => Number(a.weg !== null) - Number(b.weg !== null) || Number(a.weg !== 'vorratFehlt') - Number(b.weg !== 'vorratFehlt') || a.dauer - b.dauer)[0],
  )
  const preise = $derived(mutter ? zellkosten(gewebe, mutter.z, 'teilung') : [])
  const fehlt = $derived(preise.filter((k) => gewebe.vorraete[k.vorrat] < k.menge * TEILE).map((k) => k.vorrat))
  const unterwegs = $derived(!platzFrei(gewebe, platz))
  const immun = $derived(Math.max(0, (gewebe.immun[platz] ?? 0) - gewebe.stand))
  const zeile = $derived(!mutter ? 'Keine Stammzelle da' : mutter.weg === 'schonUnterwegs' ? 'Alle Stammzellen sind beschäftigt' : mutter.weg ? zellhindernisText(mutter.weg, fehlt) : `dauert ${Math.ceil(mutter.dauer / STUNDE)} h`)
</script>

<Auswahlkopf name="Freier Platz" zeile={PLAETZE[platz]!.blutgefaess ? 'Direkt am Blutgefäß' : 'Gesundes Gewebe'} symbol="fa-location-dot" farbe="var(--text-2)" />
<Kennzahlen werte={[
  { wert: `${diffusion(platz) / 10} %`, name: 'Nährstoffe', warnung: diffusion(platz) < 800 },
  { wert: `${Math.floor(schutz(gewebe, lage, platz, 'virus') / 10)} %`, name: 'Schutz vor Viren' },
  ...(immun > 0 ? [{ wert: `${Math.ceil(immun / STUNDE)} h`, name: 'noch immun' }] : []),
]} />
{#if unterwegs}
  <p>Hier siedelt sich bald eine neue Zelle an.</p>
{:else}
  <Karte name="Hier ansiedeln" {zeile} symbol="fa-clone" farbe={FARBE.zellkern} gesperrt={!mutter || mutter.weg !== null} {preise} {fehlt} marke="auftrag:teilung"
    beiKlick={() => mutter && spiel.handeln({ art: 'auftrag', platz: mutter.z.platz, plan: 'teilung', ziel: platz })} />
{/if}

<style>
  p { color: var(--text-2); padding: 4px; }
</style>
