<script lang="ts">
  import { onMount } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import { Nahbuehne, type Teilort } from '../buehne/nahbuehne.ts'
  import { einzelteile, type NahBegriff } from '../inhalt/einzelteile.ts'
  import { LEXIKON } from '../inhalt/lexikon.ts'
  import { gesten } from './gesten.ts'

  interface Props { begriff: NahBegriff; schliessen: () => void }
  const { begriff, schliessen }: Props = $props()

  /** Beschriftung steht links und rechts am Rand, eine Linie führt zum Teil. */
  interface Schild extends Teilort { nummer: number; name: string; rechts: boolean; platz: number }
  const schmal = new MediaQuery('(max-width: 760px), (max-height: 480px)')
  let rahmen: HTMLDivElement
  let leinwand: HTMLCanvasElement
  let buehne: Nahbuehne | null = null
  let schilder = $state.raw<Schild[]>([])
  let breite = $state(1)
  let hoehe = $state(1)
  const RAND = 12
  const rand = $derived(schmal.current ? 34 : 180)

  let plaetze = new Map<string, { rechts: boolean; platz: number }>()
  /** Verteilt die Schilder neu. Während des Drehens bleiben sie stehen, nur die Linien wandern mit. */
  function verteilen(): void {
    if (!buehne) return
    const orte = buehne.orte().sort((a, b) => a.x - b.x)
    const mitte = Math.ceil(orte.length / 2)
    plaetze = new Map()
    for (const [seite, rechts] of [[orte.slice(0, mitte), false], [orte.slice(mitte), true]] as const) {
      seite.sort((a, b) => a.y - b.y).forEach((o, i) => plaetze.set(o.schluessel, { rechts, platz: (i + 1) / (seite.length + 1) }))
    }
  }

  onMount(() => {
    const teile = einzelteile(begriff)
    const b = (buehne = new Nahbuehne(leinwand, begriff))
    const messen = (): void => {
      breite = rahmen.clientWidth
      hoehe = rahmen.clientHeight
      b.groesse(breite, hoehe, rand)
    }
    const beobachter = new ResizeObserver(messen)
    beobachter.observe(rahmen)
    messen()
    let bilder = 0
    b.beiBild = () => {
      if (++bilder === 2) verteilen()
      const orte = new Map(b.orte().map((o) => [o.schluessel, o]))
      schilder = teile.flatMap(([schluessel, t], i) => {
        const o = orte.get(schluessel)
        const p = plaetze.get(schluessel)
        return o && p ? [{ ...o, ...p, nummer: i + 1, name: t.name }] : []
      })
    }
    const enden = b.starten()
    return () => { beobachter.disconnect(); enden() }
  })

  const randX = (s: Schild): number => (s.rechts ? breite - rand : rand)
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') schliessen() }} />

<div class="nah" bind:this={rahmen} role="dialog" aria-label="{LEXIKON[begriff].name} von nahem">
  <canvas bind:this={leinwand} onpointerup={verteilen}
    {@attach gesten({ ziehen: (dx, dy) => buehne?.drehen(dx, dy), zoomen: (f) => buehne?.zoomen(f) })}></canvas>
  <svg aria-hidden="true" width={breite} height={hoehe}>
    {#each schilder as s (s.schluessel)}
      <line x1={randX(s)} y1={s.platz * hoehe} x2={s.x} y2={s.y} />
      <circle cx={s.x} cy={s.y} r="3.5" />
    {/each}
  </svg>
  {#each schilder as s (s.schluessel)}
    <span class="teil" style:top="{s.platz * hoehe}px" style:left={s.rechts ? `${randX(s)}px` : null} style:right={s.rechts ? null : `${breite - randX(s)}px`}>
      <b class="zahl">{s.nummer}</b>{#if !schmal.current}{s.name}{/if}
    </span>
  {/each}
  <h2 style:left="{RAND}px">{LEXIKON[begriff].name}</h2>
  <div class="tasten">
    <button title="Größer" aria-label="Größer" onclick={() => buehne?.zoomen(1.4)}><i class="fa-solid fa-plus"></i></button>
    <button title="Kleiner" aria-label="Kleiner" onclick={() => buehne?.zoomen(1 / 1.4)}><i class="fa-solid fa-minus"></i></button>
  </div>
  <button class="zurueck" aria-label="Zurück zur Zelle" onclick={schliessen}><i class="fa-solid {schmal.current ? 'fa-xmark' : 'fa-arrow-left'}"></i><span>Zurück zur Zelle</span></button>
</div>

<style>
  .nah { position: absolute; inset: 0; z-index: 4; overflow: hidden; background: #232529; }
  canvas { display: block; width: 100%; height: 100%; touch-action: none; cursor: grab; }
  canvas:active { cursor: grabbing; }
  svg { position: absolute; inset: 0; pointer-events: none; }
  line { stroke: var(--text-2); stroke-width: 1.2; }
  circle { fill: var(--text); }
  h2 { position: absolute; top: 14px; font-size: 1.3rem; pointer-events: none; }
  .teil { position: absolute; transform: translateY(-50%); pointer-events: none; font-weight: 600; white-space: nowrap; padding: 2px 7px; border-radius: 5px; background: color-mix(in srgb, #232529 80%, transparent); }
  .teil b { color: var(--text-2); margin-right: 6px; }
  .tasten { position: absolute; right: 10px; top: 10px; display: grid; gap: 4px; }
  .tasten button { width: 44px; }
  button { background: var(--flaeche); }
  .zurueck { position: absolute; left: 50%; bottom: 12px; transform: translateX(-50%); padding: 0 16px; font-weight: 600; white-space: nowrap; }
  .zurueck i { margin-right: 8px; }
  @media (max-width: 760px), (max-height: 480px) {
    h2 { font-size: 1.05rem; top: 8px; }
    .teil { padding: 2px 5px; }
    .teil b { margin: 0; color: var(--text); }
    /* Hier zoomen zwei Finger, und jeder Streifen Platz gehört dem Modell. */
    .tasten, .zurueck span { display: none; }
    .zurueck { left: auto; right: 10px; top: 10px; bottom: auto; transform: none; width: 44px; padding: 0; }
    .zurueck i { margin: 0; }
  }
</style>
