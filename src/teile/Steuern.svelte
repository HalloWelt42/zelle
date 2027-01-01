<script lang="ts">
  import { spiel } from '../ansicht/spiel.svelte.ts'
  import { FARBE } from '../inhalt/farben.ts'
  import { naechsteGeneration } from '../kern/virus.ts'
  import Kennzahlen from './Kennzahlen.svelte'
  import Schalter from './Schalter.svelte'

  const s = $derived(spiel.welt.zelle)
  const generation = $derived(naechsteGeneration(s))
</script>

<Kennzahlen marke="virenlage" werte={[
  { wert: String(s.virenAussen), name: 'vor der Membran' },
  { wert: String(s.virusRna), name: 'Kopien innen' },
  { wert: s.virusRna ? `+${generation.zuwachs} -${generation.abbau}` : '0', name: 'nächste Generation' },
]} />
<Schalter name="Alarmplan" folge="Interferon startet von selbst" symbol="fa-bell" farbe={FARBE.interferon} an={s.schalter.alarmplan} marke="schalter:alarmplan"
  umschalten={() => spiel.handeln({ art: 'schalter', schalter: 'alarmplan' })} />
