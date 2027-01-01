<script lang="ts">
  import { onMount } from 'svelte'
  import { spiel } from '../ansicht/spiel.svelte.ts'
  import { Buehne, type Schild } from '../buehne/buehne.ts'
  import { LEXIKON, type Begriff } from '../inhalt/lexikon.ts'
  import { meldungText } from '../inhalt/texte.ts'
  import type { Spielstand } from '../kern/typen.ts'
  import { gesten } from './gesten.ts'
  import Meldungen from './Meldungen.svelte'

  /** begriffe: welche Namensschilder erlaubt sind, null heißt alle. */
  interface Props { stand: Spielstand; begriffe: ReadonlySet<Begriff> | null; fokus: Begriff | null; gewaehlt: Begriff | null; namen: boolean; ruht: boolean; nachschlagen: (b: Begriff) => void; namenUmschalten: () => void }
  const { stand, begriffe, fokus, gewaehlt, namen, ruht, nachschlagen, namenUmschalten }: Props = $props()

  let rahmen: HTMLDivElement
  let leinwand: HTMLCanvasElement
  let buehne = $state.raw<Buehne | null>(null)
  let schilder = $state.raw<Schild[]>([])
  let zeiger = $state(false)

  const schildname = (b: Begriff): string => (b === 'er' ? 'ER' : LEXIKON[b].name)

  /** Überlappende Schilder weichen dem wichtigeren. Neu entschieden wird nur ab und zu, sonst flackert es. */
  const NEU_ENTSCHEIDEN_ALLE = 40
  let bild = 0
  let verborgen = new Set<Begriff>()
  const KURZ = 1.5
  function schilderOrdnen(alle: Schild[]): Schild[] {
    const imBild = (s: Schild): boolean => s.x > 0 && s.x < rahmen.clientWidth && s.y > 0 && s.y < rahmen.clientHeight
    alle = alle.filter((s) => (begriffe?.has(s.begriff) ?? true) && imBild(s))
    const schrift = parseFloat(getComputedStyle(document.documentElement).fontSize) * 0.86
    const breite = (s: Schild): number => schildname(s.begriff).length * schrift * 0.56 + 38
    const geklemmt = alle.map((s) => ({ ...s, x: Math.min(Math.max(s.x, breite(s) / 2 + 4), rahmen.clientWidth - breite(s) / 2 - 4) }))
    if (bild++ % NEU_ENTSCHEIDEN_ALLE === 0) {
      const sichtbar: Schild[] = []
      verborgen = new Set()
      for (const s of geklemmt) {
        const stoesst = sichtbar.some((a) => Math.abs(a.x - s.x) < (breite(a) + breite(s)) / 2 && Math.abs(a.y - s.y) < schrift * KURZ)
        if (stoesst) verborgen.add(s.begriff)
        else sichtbar.push(s)
      }
    }
    return geklemmt.filter((s) => !verborgen.has(s.begriff))
  }

  onMount(() => {
    const b = new Buehne(leinwand)
    const beobachter = new ResizeObserver(() => b.groesse(rahmen.clientWidth, rahmen.clientHeight))
    beobachter.observe(rahmen)
    b.groesse(rahmen.clientWidth, rahmen.clientHeight)
    b.beiBild = () => { schilder = namen ? schilderOrdnen(b.schilder()) : [] }
    const enden = b.starten()
    buehne = b
    return () => { beobachter.disconnect(); enden() }
  })
  $effect(() => buehne?.zeigen(stand))
  $effect(() => buehne?.fokussieren(fokus))
  $effect(() => buehne?.waehlen(gewaehlt ?? fokus))
  $effect(() => { if (buehne) buehne.verdecktGanz = ruht })
  $effect(() => { if (buehne) buehne.bewegt = spiel.laeuft > 0 || spiel.lehre !== null })

  const unter = (e: MouseEvent): Begriff | null => {
    const r = leinwand.getBoundingClientRect()
    return buehne?.treffer(e.clientX - r.left, e.clientY - r.top) ?? null
  }
</script>

<div class="rahmen" data-fuehrung="buehne" bind:this={rahmen}>
  <canvas class={{ zeiger }}
    bind:this={leinwand} aria-label="Deine Zelle von oben"
    onpointermove={(e) => { if (e.pointerType === 'mouse') zeiger = unter(e) !== null }}
    {@attach gesten({
      ziehen: (dx, dy) => buehne?.verschieben(dx, dy),
      zoomen: (f, x, y) => buehne?.zoomen(f, x, y),
      tippen: (x, y) => { const b = buehne?.treffer(x, y); if (b) nachschlagen(b) },
    })}
  ></canvas>

  {#each schilder as s (s.begriff)}
    <span class="schild" style:left="{s.x}px" style:top="{s.y}px" style:--f={LEXIKON[s.begriff].farbe}><i class="fa-solid {LEXIKON[s.begriff].symbol}"></i>{schildname(s.begriff)}</span>
  {/each}

  <div class="tasten">
    <button class="namen" aria-pressed={namen} title="Namen zeigen" aria-label="Namen zeigen" onclick={namenUmschalten}><i class="fa-solid fa-tag"></i></button>
    <button title="Näher heran" aria-label="Näher heran" onclick={() => buehne?.zoomen(1.5)}><i class="fa-solid fa-plus"></i></button>
    <button title="Weiter weg" aria-label="Weiter weg" onclick={() => buehne?.zoomen(1 / 1.5)}><i class="fa-solid fa-minus"></i></button>
    <button title="Ganze Zelle" aria-label="Ganze Zelle" onclick={() => buehne?.ganz()}><i class="fa-solid fa-expand"></i></button>
  </div>

  <Meldungen meldungen={stand.meldungen.filter((m) => m.art !== 'ende').map((m) => ({ ...m, text: meldungText(m) }))} />
</div>

<style>
  .rahmen { position: relative; overflow: hidden; min-height: 0; min-width: 0; height: 100%; }
  canvas { display: block; width: 100%; height: 100%; touch-action: none; }
  canvas.zeiger { cursor: pointer; }
  .schild { position: absolute; transform: translate(-50%, -50%); pointer-events: none; background: color-mix(in srgb, var(--flaeche) 88%, transparent); font-size: 0.86rem; font-weight: 600; padding: 1px 7px; border-radius: 5px; white-space: nowrap; }
  .schild i { color: var(--f); margin-right: 5px; }
  .tasten { position: absolute; right: 10px; top: 10px; display: grid; gap: 4px; }
  .tasten button { width: 44px; background: var(--flaeche); }
  .tasten .namen[aria-pressed='true'] { background: var(--akzent); color: var(--auf-akzent); }
</style>
