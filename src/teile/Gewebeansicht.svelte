<script lang="ts">
  import { onMount } from 'svelte'
  import { spiel } from '../ansicht/spiel.svelte.ts'
  import { Gewebebuehne, type Platzort } from '../buehne/gewebebuehne.ts'
  import { ERREGER_TEXT, gewebemeldungText, planText } from '../inhalt/gewebetexte.ts'
  import { BERUF_FARBE } from '../inhalt/farben.ts'
  import { LEXIKON, type Begriff } from '../inhalt/lexikon.ts'
  import { grenztAn, platzFrei } from '../kern/gewebe/auftraege.ts'
  import { PLAETZE, STARTPLATZ } from '../kern/gewebe/karte.ts'
  import { herdAuf } from '../kern/gewebe/lage.ts'
  import type { Gewebestand } from '../kern/gewebe/typen.ts'
  import { gesten } from './gesten.ts'
  import Meldungen from './Meldungen.svelte'

  interface Props { stand: Gewebestand; platz: number | null; namen: boolean; ruht: boolean; nachschlagen: (b: Begriff) => void; namenUmschalten: () => void }
  const { stand, platz, namen, ruht, nachschlagen, namenUmschalten }: Props = $props()

  let rahmen: HTMLDivElement
  let leinwand: HTMLCanvasElement
  let buehne = $state.raw<Gewebebuehne | null>(null)
  let orte = $state.raw<Platzort[]>([])
  let zeiger = $state(false)
  /** Erst ab dieser Zellgröße in Pixeln passt neben das Symbol auch ein Name. */
  const NAME_AB = 46

  const freie = $derived(new Set(PLAETZE.filter((p) => platzFrei(stand, p.nummer) && grenztAn(stand, p.nummer)).map((p) => p.nummer)))
  /** In der Einführung liegt über dem verlangten Platz eine echte Taste, damit nur sie erreichbar ist. */
  const lehrplatz = $derived(spiel.lehre?.handlung?.art === 'platz' ? spiel.lehre.handlung.platz : null)

  onMount(() => {
    const b = new Gewebebuehne(leinwand)
    const beobachter = new ResizeObserver(() => b.groesse(rahmen.clientWidth, rahmen.clientHeight))
    beobachter.observe(rahmen)
    b.groesse(rahmen.clientWidth, rahmen.clientHeight)
    b.beiBild = () => { orte = PLAETZE.map((p) => b.ort(p.nummer)) }
    const enden = b.starten()
    buehne = b
    return () => { beobachter.disconnect(); enden() }
  })
  $effect(() => buehne?.zeigen(stand))
  $effect(() => buehne?.waehlen(platz))
  $effect(() => buehne?.freieZeigen(freie))
  $effect(() => { if (buehne) buehne.verdecktGanz = ruht })
  $effect(() => { if (buehne) buehne.bewegt = spiel.laeuft > 0 || spiel.lehre !== null })
  // In der Einführung geht der Blick nah heran, sobald es um einzelne Zellen geht.
  $effect(() => { if (buehne) buehne.fokus = spiel.lehre && platz !== null ? STARTPLATZ : null })

  function tippen(x: number, y: number): void {
    const t = buehne?.treffer(x, y)
    if (t === 'blutgefaess') nachschlagen('blutgefaess')
    else if (typeof t === 'number') spiel.handeln({ art: 'platz', platz: t })
    else spiel.nichtsWaehlen()
  }
  const unter = (e: MouseEvent): boolean => {
    const r = leinwand.getBoundingClientRect()
    return (buehne?.treffer(e.clientX - r.left, e.clientY - r.top) ?? null) !== null
  }
  const anteil = (beginn: number, fertig: number): number => Math.min(100, (100 * (stand.stand - beginn)) / Math.max(1, fertig - beginn))
</script>

<div class="rahmen" data-fuehrung="buehne" bind:this={rahmen}>
  <canvas class={{ zeiger }}
    bind:this={leinwand} aria-label="Dein Gewebe von oben"
    onpointermove={(e) => { if (e.pointerType === 'mouse') zeiger = unter(e) }}
    {@attach gesten({
      ziehen: (dx, dy) => buehne?.verschieben(dx, dy),
      zoomen: (f, x, y) => buehne?.zoomen(f, x, y),
      tippen,
    })}
  ></canvas>

  {#if orte.length > 0 && !ruht}
    {#each stand.zellen as z (z.platz)}
      {const o = $derived(orte[z.platz]!)}
      {const a = $derived(z.auftraege[0])}
      {#if namen || a}
        <span class="schild" style:left="{o.x}px" style:top="{o.y + o.radius * 0.86}px" style:--f={BERUF_FARBE[z.beruf]}>
          {#if namen}<i class="fa-solid {LEXIKON[z.beruf].symbol}"></i>{#if o.radius >= NAME_AB}<span class="name">{LEXIKON[z.beruf].name}</span>{/if}{/if}
          {#if a}<span class="arbeit" title={planText(a.plan).name}><i class="fa-solid {planText(a.plan).symbol}" style:color={planText(a.plan).farbe}></i><span class="balken"><span style:width="{anteil(a.beginn, a.fertig)}%"></span></span></span>{/if}
        </span>
      {/if}
    {/each}
    {#if namen}
      {#each stand.herde as h (h.platz)}
        {const o = $derived(orte[h.platz]!)}
        <span class="schild zahl" style:left="{o.x}px" style:top="{o.y - o.radius * 0.72}px" style:--f={ERREGER_TEXT[h.art].farbe}><i class="fa-solid {ERREGER_TEXT[h.art].symbol}"></i>{h.last}</span>
      {/each}
    {/if}
    {#if lehrplatz !== null}
      {const o = $derived(orte[lehrplatz]!)}
      {const weite = $derived(Math.max(48, o.radius * 2))}
      <button class="lehrplatz" data-fuehrung="platz:{lehrplatz}" aria-label={herdAuf(stand, lehrplatz) ? 'Infektionsherd auswählen' : 'Platz auswählen'}
        style:left="{o.x}px" style:top="{o.y}px" style:width="{weite}px" style:height="{weite}px" onclick={() => spiel.handeln({ art: 'platz', platz: lehrplatz })}></button>
    {/if}
  {/if}

  <div class="tasten">
    <button class="namen" aria-pressed={namen} title="Namen zeigen" aria-label="Namen zeigen" onclick={namenUmschalten}><i class="fa-solid fa-tag"></i></button>
    <button title="Näher heran" aria-label="Näher heran" onclick={() => buehne?.zoomen(1.5)}><i class="fa-solid fa-plus"></i></button>
    <button title="Weiter weg" aria-label="Weiter weg" onclick={() => buehne?.zoomen(1 / 1.5)}><i class="fa-solid fa-minus"></i></button>
    <button title="Ganzes Gewebe" aria-label="Ganzes Gewebe" onclick={() => buehne?.ganz()}><i class="fa-solid fa-expand"></i></button>
  </div>
  <Meldungen meldungen={stand.meldungen.map((m) => ({ ...m, text: gewebemeldungText(m) }))} />
</div>

<style>
  .rahmen { position: relative; overflow: hidden; min-height: 0; min-width: 0; height: 100%; }
  canvas { display: block; width: 100%; height: 100%; touch-action: none; }
  canvas.zeiger { cursor: pointer; }
  .schild { position: absolute; transform: translate(-50%, -50%); pointer-events: none; display: flex; align-items: center; gap: 5px; background: color-mix(in srgb, var(--flaeche) 88%, transparent); font-size: 0.82rem; font-weight: 600; padding: 1px 6px; border-radius: 5px; white-space: nowrap; }
  .schild > i { color: color-mix(in oklab, var(--f) 72%, white); }
  .arbeit { display: flex; align-items: center; gap: 4px; }
  .balken { width: 24px; height: 5px; border-radius: 3px; background: var(--flaeche-3); overflow: hidden; }
  .balken span { display: block; height: 100%; background: var(--akzent); }
  .lehrplatz { position: absolute; transform: translate(-50%, -50%); background: none; border-radius: 50%; }
  .lehrplatz:hover:not(:disabled), .lehrplatz:focus-visible { background: rgb(255 255 255 / 0.12); }
  .tasten { position: absolute; right: 10px; top: 10px; display: grid; gap: 4px; }
  .tasten button { width: 44px; background: var(--flaeche); }
  .tasten .namen[aria-pressed='true'] { background: var(--akzent); color: var(--auf-akzent); }
</style>
