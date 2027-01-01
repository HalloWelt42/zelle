<script lang="ts">
  import { onMount } from 'svelte'
  import { spiel, type Seite } from './ansicht/spiel.svelte.ts'
  import { hatNahansicht, type NahBegriff } from './inhalt/einzelteile.ts'
  import { FARBE } from './inhalt/farben.ts'
  import type { Begriff } from './inhalt/lexikon.ts'
  import { gesundheit } from './kern/gewebe/lage.ts'
  import { STUNDE } from './kern/werte.ts'
  import Aufgabe from './teile/Aufgabe.svelte'
  import Auswahl from './teile/Auswahl.svelte'
  import Bauen from './teile/Bauen.svelte'
  import Fenster from './teile/Fenster.svelte'
  import Fuehrung from './teile/Fuehrung.svelte'
  import Gewebeansicht from './teile/Gewebeansicht.svelte'
  import Kette from './teile/Kette.svelte'
  import Kopf from './teile/Kopf.svelte'
  import Lexikon from './teile/Lexikon.svelte'
  import Nahansicht from './teile/Nahansicht.svelte'
  import Start from './teile/Start.svelte'
  import Steuern from './teile/Steuern.svelte'
  import Vorraete from './teile/Vorraete.svelte'
  import Zellansicht from './teile/Zellansicht.svelte'
  import Ziele from './teile/Ziele.svelte'

  const SEITEN: readonly { id: Seite; name: string; symbol: string }[] = [
    { id: 'bauen', name: 'Bauen', symbol: 'fa-hammer' },
    { id: 'steuern', name: 'Steuern', symbol: 'fa-sliders' },
    { id: 'zelle', name: 'Gewebe', symbol: 'fa-hexagon-nodes' },
    { id: 'ziele', name: 'Ziele', symbol: 'fa-flag-checkered' },
    { id: 'lexikon', name: 'Lexikon', symbol: 'fa-book-open' },
  ]
  let begriff = $state<Begriff | null>(null)
  let namen = $state(true)
  let nah = $state<NahBegriff | null>(null)
  /** Ausgang der Runde, dessen Fenster schon weggeklickt ist. */
  let endeGesehen = $state(false)

  $effect(() => { spiel.angehalten = nah !== null })
  onMount(() => spiel.starten())

  const gewebe = $derived(spiel.gewebe)
  const seite = $derived(spiel.ansicht.seite)
  const seiten = $derived(SEITEN.filter((s) => {
    if (s.id === 'bauen') return !gewebe
    if (s.id === 'steuern') return !gewebe && spiel.gezeigt('seite:steuern')
    if (s.id === 'zelle') return gewebe !== null
    return gewebe !== null && !spiel.lehre
  }))
  const ausgang = $derived(!spiel.lehre && !endeGesehen ? (gewebe?.ausgang ?? null) : null)

  function nachschlagen(b: Begriff | null): void {
    if (!spiel.handeln({ art: 'seite', seite: 'lexikon' })) return
    begriff = b
    nah = hatNahansicht(b) ? b : null
  }
  function seiteWechseln(ziel: Seite): void {
    if (ziel === 'lexikon' && seite === 'lexikon') begriff = null
    // Ein zweiter Klick auf "Gewebe" führt von der einzelnen Zelle zurück zur Übersicht.
    if (ziel === 'zelle' && seite === 'zelle') spiel.nichtsWaehlen()
    nah = null
    spiel.handeln({ art: 'seite', seite: ziel })
  }
  function neu(): void {
    spiel.neuesGewebe()
    begriff = null
    nah = null
    endeGesehen = false
  }
</script>

<div class="app" inert={!spiel.begonnen}>
  <Kopf />
  <Vorraete {nachschlagen} />
  <main>
    <div class="links">
      <div class="buehne">
        {#if gewebe}
          <div class={['ebene', { hinten: spiel.zelle !== null }]}>
            <Gewebeansicht stand={gewebe} platz={spiel.ansicht.platz} {namen} ruht={nah !== null || spiel.zelle !== null} {nachschlagen} namenUmschalten={() => (namen = !namen)} />
          </div>
        {/if}
        {#if spiel.zelle}
          {#key gewebe ? spiel.ansicht.platz : 'einzeln'}
            <div class="ebene">
              <Zellansicht stand={spiel.zelle} begriffe={spiel.lehre && !gewebe ? spiel.frei.begriffe : null} fokus={spiel.lehre?.blick ?? null} gewaehlt={seite === 'lexikon' ? begriff : null}
                {namen} ruht={nah !== null} {nachschlagen} namenUmschalten={() => (namen = !namen)} />
            </div>
          {/key}
        {/if}

        {#if nah}
          {#key nah}<Nahansicht begriff={nah} schliessen={() => (nah = null)} />{/key}
        {:else if gewebe && ausgang}
          <Fenster unten titel={ausgang === 'ueberstanden' ? 'Große Welle überstanden!' : 'Die Erreger haben gewonnen'} farbe={ausgang === 'ueberstanden' ? FARBE.atp : FARBE.virus} symbol={ausgang === 'ueberstanden' ? 'fa-trophy' : 'fa-viruses'}>
            <p>{ausgang === 'ueberstanden'
              ? 'Dein Gewebe hat alle Herde besiegt und ist jetzt gegen viele Erreger gewappnet. Du kannst weiterspielen und noch größer werden.'
              : 'Diesmal waren es zu viele Herde auf einmal. Mehr Fresszellen, Schleimhautzellen am Rand und eine Nervenzelle als Warnung helfen dir beim nächsten Mal.'}</p>
            <dl>
              <div><dt>Spielzeit</dt><dd class="zahl">{Math.round(gewebe.stand / STUNDE)} h</dd></div>
              <div><dt>Zellen</dt><dd class="zahl">{gewebe.zellen.length}</dd></div>
              <div><dt>Gesund</dt><dd class="zahl">{gesundheit(gewebe)} %</dd></div>
            </dl>
            {#snippet tasten()}
              <button class="schlicht" onclick={() => (endeGesehen = true)}>{ausgang === 'ueberstanden' ? 'Weiterspielen' : 'Gewebe ansehen'}</button>
              <button class="stark" onclick={neu}>Neues Gewebe</button>
            {/snippet}
          </Fenster>
        {/if}
      </div>
      {#if !gewebe && spiel.frei.stationen.size > 0}<Kette {nachschlagen} />{/if}
    </div>
    <aside>
      <div class="oben">
        {#if gewebe && spiel.gezeigt('aufgabe')}<Aufgabe {gewebe} />{/if}
        {#if seiten.length > 1}
          <div class="tabs" role="tablist" style:--spalten={seiten.length}>
            {#each seiten as s (s.id)}
              <button class={{ an: seite === s.id }} role="tab" aria-selected={seite === s.id} data-fuehrung="seite:{s.id}" onclick={() => seiteWechseln(s.id)}>
                <i class="fa-solid {s.symbol}"></i> {s.name}
              </button>
            {/each}
          </div>
        {/if}
      </div>
      <div class="rollfeld">
        {#if seite === 'lexikon'}<Lexikon {begriff} waehlen={nachschlagen} />
        {:else if gewebe && spiel.lage}
          {#if seite === 'ziele'}<Ziele {gewebe} lage={spiel.lage} />{:else}<Auswahl {gewebe} lage={spiel.lage} />{/if}
        {:else if seite === 'steuern'}<Steuern />{:else}<Bauen />{/if}
      </div>
    </aside>
  </main>
</div>
{#if !spiel.begonnen}<Start />{:else if spiel.lehre}<Fuehrung lehre={spiel.lehre} />{/if}

<style>
  .app { height: 100dvh; display: grid; grid-template-columns: auto minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }
  main { grid-column: 1 / -1; display: grid; grid-template-columns: minmax(0, 1fr) clamp(20rem, 27vw, 27rem); min-height: 0; }
  .links { display: grid; grid-template-rows: minmax(0, 1fr) auto; min-height: 0; min-width: 0; }
  .buehne { position: relative; min-height: 0; }
  .ebene { position: absolute; inset: 0; }
  .ebene.hinten { visibility: hidden; }
  aside { display: grid; grid-template-rows: auto minmax(0, 1fr); min-height: 0; min-width: 0; }
  .oben { padding: 8px 8px 0; display: grid; gap: 6px; }
  .tabs { display: grid; grid-template-columns: repeat(var(--spalten), minmax(0, 1fr)); gap: 4px; }
  .tabs button { padding: 0 4px; font-weight: 600; white-space: nowrap; overflow: hidden; }
  .tabs button.an { background: var(--akzent); color: var(--auf-akzent); }
  .rollfeld { overflow-y: auto; padding: 8px 8px calc(10px + env(safe-area-inset-bottom)); }
  .schlicht { padding: 0 14px; }
  dl { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin: 0; }
  dl div { background: var(--flaeche-2); border-radius: var(--ecke); padding: 7px 10px; }
  dt { color: var(--text-2); font-size: 0.88rem; }
  dd { margin: 0; font-size: 1.25rem; font-weight: 700; }
  @media (max-width: 1180px) and (min-height: 481px) { .app { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto minmax(0, 1fr); } }
  @media (max-width: 760px) {
    main { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 11fr) minmax(0, 9fr); }
    .oben { padding: 4px 6px 0; gap: 4px; }
    .rollfeld { padding: 6px 6px calc(8px + env(safe-area-inset-bottom)); }
  }
  @media (max-height: 480px) and (orientation: landscape) {
    main { grid-template-columns: minmax(0, 1fr) minmax(0, 20rem); }
    .oben { padding-top: 4px; gap: 4px; }
  }
</style>
