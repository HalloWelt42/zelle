<script lang="ts">
  import { GEWEBE_NAME, ZIEL_TEXT } from '../inhalt/gewebetexte.ts'
  import { FARBE } from '../inhalt/farben.ts'
  import { LEXIKON } from '../inhalt/lexikon.ts'
  import { gedaechtnisschutz, type Gewebelage } from '../kern/gewebe/lage.ts'
  import type { Gewebestand } from '../kern/gewebe/typen.ts'
  import { ZIELLOHN } from '../kern/gewebe/werte.ts'
  import { ZIELE } from '../kern/gewebe/ziele.ts'
  import Gruppe from './Gruppe.svelte'
  import Kennzahlen from './Kennzahlen.svelte'

  interface Props { gewebe: Gewebestand; lage: Gewebelage }
  const { gewebe, lage }: Props = $props()
  const verbuende = $derived(lage.gewebe.map((v) => ({ name: GEWEBE_NAME[v.beruf]!, zellen: v.plaetze.length, beruf: v.beruf, schluessel: v.plaetze[0]! })))

  /** Um so viel schwächer trifft ein Erreger, den die Abwehr schon kennt. */
  function schutz(erreger: 'virus' | 'bakterium'): string {
    const prozent = gedaechtnisschutz(gewebe, erreger) / 10
    return prozent ? `-${prozent} %` : '0 %'
  }
</script>

<Gruppe name="Ziele" stand="{gewebe.ziel}/{ZIELE.length}">
  {#each ZIELE as z, i (z.id)}
    {const t = $derived(ZIEL_TEXT[z.id])}
    {const geschafft = $derived(i < gewebe.ziel)}
    <div class={['ziel', { geschafft, dran: i === gewebe.ziel }]}>
      <span class="farbsymbol" style:--f={geschafft ? 'var(--gut)' : LEXIKON[t.begriff].farbe}><i class="fa-solid {geschafft ? 'fa-check' : LEXIKON[t.begriff].symbol}"></i></span>
      <span class="text"><span class="name">{t.titel}</span>{#if i === gewebe.ziel}<span class="zeile">{t.hinweis} Lohn: {ZIELLOHN} von jedem Nährstoff.</span>{/if}</span>
      <span class="zahl">{geschafft || z.soll === 1 ? '' : `${Math.min(z.soll, z.stand(gewebe))}/${z.soll}`}</span>
    </div>
  {/each}
</Gruppe>

<Gruppe name="Gedächtnis gegen Erreger">
  <Kennzahlen werte={[
    { wert: schutz('virus'), name: `Viren, ${gewebe.gedaechtnis.virus} Siege` },
    { wert: schutz('bakterium'), name: `Bakterien, ${gewebe.gedaechtnis.bakterium} Siege` },
  ]} />
</Gruppe>

{#if verbuende.length > 0}
  <Gruppe name="Deine Gewebe" stand={String(verbuende.length)}>
    {#each verbuende as v (v.schluessel)}
      <div class="ziel">
        <span class="farbsymbol" style:--f={LEXIKON[v.beruf].farbe ?? FARBE.zellmembran}><i class="fa-solid {LEXIKON[v.beruf].symbol}"></i></span>
        <span class="text"><span class="name">{v.name}</span></span><span class="zahl">{v.zellen} Zellen</span>
      </div>
    {/each}
  </Gruppe>
{/if}

<style>
  .ziel { display: grid; grid-template-columns: 34px minmax(0, 1fr) auto; gap: 10px; align-items: center; background: var(--flaeche); border-radius: var(--ecke); padding: 5px 10px 5px 6px; min-height: 42px; }
  .ziel.dran { background: var(--flaeche-2); }
  .farbsymbol { font-size: 21px; }
  .text { display: flex; flex-direction: column; line-height: 1.2; min-width: 0; }
  .name { font-weight: 600; }
  .geschafft .name { color: var(--text-2); }
  .zeile { color: var(--text-2); font-size: 0.9rem; }
  .zahl { font-weight: 600; color: var(--text-2); }
</style>
