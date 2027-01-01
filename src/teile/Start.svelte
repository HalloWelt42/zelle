<script lang="ts">
  import { spiel } from '../ansicht/spiel.svelte.ts'
  import { FUEHRUNG } from '../inhalt/fuehrung.ts'
  import { STUNDE } from '../kern/werte.ts'
  import { halten } from './halten.ts'

  /** Empfang vor jeder Sitzung: neu beginnen oder dort weitermachen, wo man aufgehört hat. */
  const stand = $derived.by(() => {
    const g = spiel.gewebe
    if (spiel.lehre) return `Einführung, Schritt ${spiel.schritt + 1} von ${FUEHRUNG.length}`
    return g ? `Tag ${Math.floor(g.stand / STUNDE / 24) + 1}, ${g.zellen.length} Zellen` : ''
  })
  const logo = `${import.meta.env.BASE_URL}favicon.svg`
</script>

<div class="start">
  <div class="mitte">
    <div class="titel"><img src={logo} alt="" width="76" height="76" /><h1>Zelle</h1></div>
    <p class="ziel">Werde von einer einzelnen Zelle zum Organ und überstehe die große Welle der Krankheitserreger.</p>
    {#if spiel.hatStand}
      <button class="stark gross" onclick={() => spiel.beginnen()}>Weiterspielen<span class="stand">{stand}</span></button>
      <button class="neu" {@attach halten(() => spiel.einfuehrungVonVorn())}>Neu anfangen: 1 s halten</button>
    {:else}
      <button class="stark gross" onclick={() => spiel.beginnen()}>Spiel starten</button>
    {/if}
    <p class="hinweis">Dein Spielstand bleibt in diesem Browser.</p>
  </div>
  <div class="fuss"><seiten-teilen></seiten-teilen><seiten-fuss></seiten-fuss></div>
</div>

<style>
  .start { position: fixed; inset: 0; z-index: 30; overflow: auto; display: grid; grid-template-rows: 1fr auto; background: rgb(18 19 22 / 0.88); padding: calc(14px + env(safe-area-inset-top)) 16px calc(6px + env(safe-area-inset-bottom)); }
  .mitte { display: grid; gap: 14px; align-content: center; justify-self: center; width: min(25rem, 100%); text-align: center; }
  .titel { display: flex; align-items: center; justify-content: center; gap: 16px; }
  h1 { font-size: 3.4rem; line-height: 1; }
  .ziel { font-size: 1.12rem; margin-bottom: 8px; }
  .gross { min-height: 60px; font-size: 1.2rem; display: grid; place-content: center; }
  .stand { font-size: 0.92rem; font-weight: 400; }
  .neu { touch-action: none; user-select: none; -webkit-user-select: none; min-height: 50px; background: linear-gradient(to right, var(--flaeche-3) 50%, var(--flaeche-2) 50%) 100% 0 / 200% 100%; }
  .neu:global([data-gehalten]) { background-position: 0 0; transition: background-position 1s linear; }
  .hinweis { color: var(--text-2); font-size: 0.95rem; }
  .fuss { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; }
  @media (max-height: 480px) {
    .mitte { gap: 8px; }
    img { width: 44px; height: 44px; }
    h1 { font-size: 2.2rem; }
    .ziel { font-size: 1rem; margin-bottom: 0; }
    .gross { min-height: 52px; }
    .neu { min-height: 44px; }
  }
</style>
