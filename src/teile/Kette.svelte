<script lang="ts">
  import { spiel } from '../ansicht/spiel.svelte.ts'
  import { BAUPLAN_FARBE, FARBE } from '../inhalt/farben.ts'
  import { BAUPLAN_TEXT, LEXIKON, STATION_TEXT, type Begriff } from '../inhalt/lexikon.ts'
  import type { Auftrag, Station } from '../kern/typen.ts'
  import { STATIONEN, schlange } from '../kern/raten.ts'
  import { BAUPLAENE, arbeitsteile } from '../kern/werte.ts'

  interface Props { nachschlagen: (b: Begriff) => void }
  const { nachschlagen }: Props = $props()

  const fortschritt = (a: Auftrag): number => 1 - a.rest / arbeitsteile(BAUPLAENE[a.plan].route[a.schritt]!.minuten)

  function tempoText(ort: Station): string {
    if (ort === 'ribosomen' && spiel.werte.virusAnteil > 0) return `${Math.round(spiel.werte.virusAnteil / 10)} % Virus`
    const t = spiel.werte.tempo[ort] / 1000
    return `Tempo ${t.toLocaleString('de-DE', { maximumFractionDigits: 1 })}`
  }
</script>

<section class="kette" data-fuehrung="kette" aria-label="Herstellung">
  {#each STATIONEN.filter((o) => spiel.frei.stationen.has(o)) as ort, i (ort)}
    {const auftraege = $derived(schlange(spiel.welt.zelle, ort))}
    {const virus = $derived(ort === 'ribosomen' && spiel.werte.virusAnteil > 0)}
    {#if i > 0}<i class="fa-solid fa-chevron-right pfeil" aria-hidden="true"></i>{/if}
    <div class="station" data-fuehrung="station:{ort}">
      <button class="kopf" aria-label={STATION_TEXT[ort].name} onclick={() => nachschlagen(STATION_TEXT[ort].begriff)}>
        <span class="farbsymbol" style:--f={STATION_TEXT[ort].farbe}><i class="fa-solid {LEXIKON[STATION_TEXT[ort].begriff].symbol}"></i></span><span class="name">{STATION_TEXT[ort].name}</span>
        <span class={['tempo zahl', { virus }]} style:--f={FARBE.virus}>{tempoText(ort)}</span>
      </button>
      <div class="plaetze">
        {#each auftraege as a, k (a.id)}
          <span class="auftrag" style:--f={BAUPLAN_FARBE[a.plan]} style:--p="{k === 0 ? fortschritt(a) * 100 : 0}%" title={BAUPLAN_TEXT[a.plan].name}>
            <i class="fa-solid {BAUPLAN_TEXT[a.plan].symbol}"></i>
          </span>
        {:else}
          <span class="leerlauf">{STATION_TEXT[ort].tut}</span>
        {/each}
      </div>
    </div>
  {/each}
</section>

<style>
  .kette { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) auto minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 5px; padding: 6px 10px; background: var(--flaeche); }
  .pfeil { color: var(--text-2); font-size: 13px; }
  .station { background: var(--flaeche-2); border-radius: var(--ecke); overflow: hidden; }
  .kopf { display: flex; align-items: center; gap: 7px; width: 100%; min-height: 34px; padding: 0 8px; border-radius: 0; font-weight: 700; }
  .kopf .farbsymbol { font-size: 19px; }
  .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tempo { margin-left: auto; color: var(--text-2); font-size: 0.82rem; font-weight: 600; white-space: nowrap; }
  .tempo.virus { color: color-mix(in oklab, var(--f) 62%, var(--text)); font-weight: 700; }
  .plaetze { display: flex; gap: 4px; padding: 4px; height: 52px; align-items: center; overflow: hidden; }
  .leerlauf { color: var(--text-2); padding-left: 5px; font-size: 0.9rem; }
  .auftrag {
    display: grid; place-items: center; border-radius: var(--ecke); width: 44px; height: 44px; flex: 0 1 44px; min-width: 20px; color: var(--f); font-size: 22px;
    background: linear-gradient(to top, var(--flaeche-3) var(--p), var(--flaeche) var(--p));
  }
  /* Unter dieser Breite passen Name und Tempo nicht nebeneinander, der Name geht vor. */
  @media (max-width: 1180px) {
    .kopf:has(.virus) .farbsymbol { display: none; }
    .tempo:not(.virus) { display: none; }
    .tempo.virus { font-size: 0; width: 12px; height: 12px; border-radius: 50%; flex: none; background: var(--f); }
  }
  @media (max-width: 760px) {
    .kette { padding: 4px 6px; gap: 2px; }
    .pfeil { font-size: 9px; }
    .kopf { padding: 0 5px; }
    .name { font-size: 0.76rem; }
    .leerlauf { font-size: 0.8rem; padding-left: 2px; white-space: nowrap; }
    .kopf .farbsymbol { display: none; }
  }
  @media (max-height: 480px) and (orientation: landscape) {
    .kette { padding: 3px 6px; }
    .kopf { min-height: 26px; padding: 0 6px; }
    .kopf .farbsymbol { display: none; }
    .name { font-size: 0.86rem; }
    .plaetze { height: 44px; padding: 3px; }
    .auftrag { height: 38px; width: 38px; }
  }
</style>
