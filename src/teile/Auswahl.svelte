<script lang="ts">
  import { spiel } from '../ansicht/spiel.svelte.ts'
  import { herdAuf, zelleAuf, type Gewebelage } from '../kern/gewebe/lage.ts'
  import type { Gewebestand } from '../kern/gewebe/typen.ts'
  import AuswahlHerd from './AuswahlHerd.svelte'
  import AuswahlPlatz from './AuswahlPlatz.svelte'
  import AuswahlUebersicht from './AuswahlUebersicht.svelte'
  import AuswahlZelle from './AuswahlZelle.svelte'

  /** Alles zu dem, was im Gewebe gerade ausgewählt ist: eigene Zelle, Herd, freier Platz oder nichts. */
  interface Props { gewebe: Gewebestand; lage: Gewebelage }
  const { gewebe, lage }: Props = $props()
  const platz = $derived(spiel.ansicht.platz)
  const zelle = $derived(platz === null ? undefined : zelleAuf(gewebe, platz))
  const herd = $derived(platz === null ? undefined : herdAuf(gewebe, platz))
</script>

<div data-fuehrung="auswahl">
  {#if platz === null}
    <AuswahlUebersicht {gewebe} />
  {:else}
    {#if herd}<AuswahlHerd {gewebe} {lage} {herd} />{/if}
    {#if zelle}<AuswahlZelle {gewebe} {lage} {zelle} />{:else if !herd}<AuswahlPlatz {gewebe} {lage} {platz} />{/if}
  {/if}
</div>
