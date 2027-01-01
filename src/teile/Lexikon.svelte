<script lang="ts">
  import { einzelteile, hatNahansicht } from '../inhalt/einzelteile.ts'
  import { LEXIKON, type Begriff } from '../inhalt/lexikon.ts'
  import { spiel } from '../ansicht/spiel.svelte.ts'
  import { halten } from './halten.ts'
  interface Props { begriff: Begriff | null; waehlen: (b: Begriff | null) => void }
  const { begriff, waehlen }: Props = $props()
  const alle = Object.entries(LEXIKON) as [Begriff, (typeof LEXIKON)[Begriff]][]
  const eintrag = $derived(begriff ? LEXIKON[begriff] : null)
</script>

{#if eintrag}
  <article>
    <button class="zurueck" onclick={() => waehlen(null)}><i class="fa-solid fa-chevron-left"></i> Alle Begriffe</button>
    <div class="kopf">
      <span class="farbsymbol gross" style:--f={eintrag.farbe}><i class="fa-solid {eintrag.symbol}"></i></span>
      <div><h2>{eintrag.name}</h2><p class="spitz">{eintrag.spitzname}</p></div>
    </div>
    <p>{eintrag.text}</p>
    {#if hatNahansicht(begriff)}
      <h3>Woraus es besteht</h3>
      <ol>
        {#each einzelteile(begriff) as [schluessel, t] (schluessel)}<li><b>{t.name}:</b> {t.tut}</li>{/each}
      </ol>
    {/if}
    <h3>Im Spiel</h3>
    <p>{eintrag.imSpiel}</p>
    <h3>In echt</h3>
    <p>{eintrag.inEcht}</p>
  </article>
{:else}
  <div class="liste">
    {#each alle as [schluessel, e] (schluessel)}
      <button onclick={() => waehlen(schluessel)}>
        <span class="farbsymbol" style:--f={e.farbe}><i class="fa-solid {e.symbol}"></i></span>
        <span class="text"><span class="name">{e.name}</span><span class="spitz">{e.spitzname}</span></span>
      </button>
    {/each}
  </div>
  <button class="vonvorn" {@attach halten(() => spiel.neuesGewebe())}><i class="fa-solid fa-hexagon-nodes"></i> Neues Gewebe: 1 s halten</button>
  <button class="vonvorn" {@attach halten(() => spiel.einfuehrungVonVorn())}><i class="fa-solid fa-rotate-left"></i> Einführung von vorn: 1 s halten</button>
{/if}

<style>
  article { display: grid; gap: 8px; }
  .zurueck { justify-self: start; padding: 0 12px; }
  .kopf { display: flex; gap: 12px; align-items: center; }
  .gross { width: 52px; height: 52px; font-size: 40px; }
  h2 { font-size: 1.25rem; line-height: 1.15; overflow-wrap: anywhere; }
  h3 { font-size: 1rem; margin-top: 4px; }
  ol { margin: 0; padding-left: 1.5em; display: grid; gap: 5px; }
  li::marker { color: var(--text-2); font-weight: 600; }
  .spitz { color: var(--text-2); }
  .vonvorn { width: 100%; margin-top: 10px; touch-action: none; user-select: none; -webkit-user-select: none; background: linear-gradient(to right, var(--flaeche-3) 50%, var(--flaeche) 50%) 100% 0 / 200% 100%; }
  .vonvorn:global([data-gehalten]) { background-position: 0 0; transition: background-position 1s linear; }
  .liste { display: grid; gap: 5px; }
  .liste button { display: flex; align-items: center; gap: 10px; padding: 6px; text-align: left; background: var(--flaeche); }
  .liste .farbsymbol { width: 36px; height: 38px; font-size: 23px; }
  .text { display: flex; flex-direction: column; line-height: 1.2; min-width: 0; }
  .name { font-weight: 700; overflow-wrap: anywhere; }
  .text .spitz { font-size: 0.9rem; }
</style>
