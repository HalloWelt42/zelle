<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { spiel } from '../ansicht/spiel.svelte.ts'
  import { FUEHRUNG, type Lehrschritt } from '../inhalt/fuehrung.ts'

  /**
   * Legt sich in der Einführung über das ganze Spiel. Hell und erreichbar ist nur, worum es gerade geht.
   * Der Regelkern der Führung prüft in spiel.handeln() noch einmal dasselbe.
   */
  interface Props { lehre: Lehrschritt }
  const { lehre }: Props = $props()

  interface Kasten { links: number; oben: number; rechts: number; unten: number }
  const LUFT = 5
  const ABSTAND = 12
  const BREITE = { mindestens: 280, hoechstens: 430 } as const
  const TELEFON = 760
  /** Größer als jeder Bildschirm, damit beim Ändern der Fenstergröße nie ein Rand frei liegt. */
  const UEBERALL = 20000

  let fenster: HTMLDivElement
  let loecher = $state.raw<Kasten[]>([])
  let lage = $state.raw({ x: 0, y: 0, breite: 320 })
  let fertig = $state(false)

  const ziele = (): HTMLElement[] => lehre.zeigen.flatMap((m) => [...document.querySelectorAll<HTMLElement>(`[data-fuehrung="${m}"]`)])

  /** Holt die gezeigte Stelle ins Bild, auch wenn die Liste erst später fertig ist oder jemand sie wegrollt. */
  function insBildHolen(ziel: HTMLElement | undefined): void {
    const liste = ziel?.closest('.rollfeld')?.getBoundingClientRect()
    if (!ziel || !liste) return
    const z = ziel.getBoundingClientRect()
    const draussen = z.bottom <= liste.top || z.top >= liste.bottom
    const angeschnitten = z.height <= liste.height && (z.top < liste.top - 1 || z.bottom > liste.bottom + 1)
    if (draussen || angeschnitten) ziel.scrollIntoView({ block: 'nearest' })
  }

  function messen(): void {
    insBildHolen(ziele()[0])
    const neu = ziele().map((z): Kasten => {
      const r = z.getBoundingClientRect()
      return { links: Math.max(0, r.left - LUFT), oben: Math.max(0, r.top - LUFT), rechts: Math.min(innerWidth, r.right + LUFT), unten: Math.min(innerHeight, r.bottom + LUFT) }
    }).filter((k) => k.rechts > k.links && k.unten > k.oben)
    if (JSON.stringify(neu) !== JSON.stringify(loecher)) loecher = neu
    const ort = platzieren(neu)
    if (JSON.stringify(ort) !== JSON.stringify(lage)) lage = ort
    fertig = true
  }

  const klemmen = (wert: number, von: number, bis: number): number => Math.max(von, Math.min(wert, bis))

  /** Sucht für das Erklärfenster einen Platz neben dem hellen Ausschnitt, möglichst ohne etwas davon zu verdecken. */
  function platzieren(k: readonly Kasten[]): { x: number; y: number; breite: number } {
    const telefon = innerWidth <= TELEFON
    const um: Kasten = {
      links: Math.min(innerWidth, ...k.map((x) => x.links)), oben: Math.min(innerHeight, ...k.map((x) => x.oben)),
      rechts: Math.max(0, ...k.map((x) => x.rechts)), unten: Math.max(0, ...k.map((x) => x.unten)),
    }
    const passend = (platz: number): number => klemmen(platz - 2 * ABSTAND, BREITE.mindestens, BREITE.hoechstens)
    const hoehe = fenster.offsetHeight
    const mitteY = klemmen((um.oben + um.unten) / 2 - hoehe / 2, ABSTAND, innerHeight - hoehe - ABSTAND)
    if (!telefon && innerWidth - um.rechts >= BREITE.mindestens + 2 * ABSTAND) return { x: um.rechts + ABSTAND, y: mitteY, breite: passend(innerWidth - um.rechts) }
    if (!telefon && um.links >= BREITE.mindestens + 2 * ABSTAND) {
      const breite = passend(um.links)
      return { x: um.links - ABSTAND - breite, y: mitteY, breite }
    }
    const breite = Math.min(BREITE.hoechstens, innerWidth - 2 * ABSTAND)
    const x = klemmen((um.links + um.rechts) / 2 - breite / 2, ABSTAND, innerWidth - breite - ABSTAND)
    const unten = innerHeight - hoehe - ABSTAND
    const orte = [um.unten + ABSTAND, um.oben - hoehe - ABSTAND, unten, ABSTAND].map((y) => klemmen(y, ABSTAND, unten))
    const verdeckt = orte.map((y) => ueberdeckung({ links: x, oben: y, rechts: x + breite, unten: y + hoehe }, k))
    return { x, y: orte[verdeckt.indexOf(Math.min(...verdeckt))]!, breite }
  }

  /** Wie viel vom hellen Ausschnitt an dieser Stelle verdeckt wäre, in Bildpunkten. */
  const ueberdeckung = (f: Kasten, k: readonly Kasten[]): number => k.reduce((summe, x) =>
    summe + Math.max(0, Math.min(f.rechts, x.rechts) - Math.max(f.links, x.links)) * Math.max(0, Math.min(f.unten, x.unten) - Math.max(f.oben, x.oben)), 0)

  const rechteck = (k: Kasten): string => {
    const e = Math.min(9, (k.rechts - k.links) / 2, (k.unten - k.oben) / 2)
    return `M${k.links + e} ${k.oben}H${k.rechts - e}Q${k.rechts} ${k.oben} ${k.rechts} ${k.oben + e}V${k.unten - e}Q${k.rechts} ${k.unten} ${k.rechts - e} ${k.unten}H${k.links + e}Q${k.links} ${k.unten} ${k.links} ${k.unten - e}V${k.oben + e}Q${k.links} ${k.oben} ${k.links + e} ${k.oben}Z`
  }
  const ausschnitt = $derived(`path(evenodd, "M0 0H${UEBERALL}V${UEBERALL}H0Z${loecher.map(rechteck).join('')}")`)

  onMount(() => {
    messen()
    let bild = requestAnimationFrame(function laufen() { messen(); bild = requestAnimationFrame(laufen) })
    return () => cancelAnimationFrame(bild)
  })
  // Jeder neue Schritt holt den Tastaturfokus zu sich.
  $effect(() => {
    void lehre
    let gilt = true
    void tick().then(() => { if (gilt) erreichbar()[0]?.focus({ preventScroll: true }) })
    return () => { gilt = false }
  })

  /** Per Tastatur erreichbar sind nur die verlangte Stelle und die Tasten im Fenster. */
  function erreichbar(): HTMLElement[] {
    const inZielen = lehre.handlung ? ziele().flatMap((z) => (z.matches('button') ? [z] : [...z.querySelectorAll<HTMLElement>('button')])) : []
    return [...inZielen, ...fenster.querySelectorAll<HTMLElement>('button')].filter((t) => !(t as HTMLButtonElement).disabled)
  }
  function taste(e: KeyboardEvent): void {
    const liste = erreichbar()
    const i = liste.indexOf(document.activeElement as HTMLElement)
    if (e.key === 'Tab') {
      e.preventDefault()
      liste.at((i + (e.shiftKey ? -1 : 1)) % Math.max(1, liste.length))?.focus()
    } else if ((e.key === 'Enter' || e.key === ' ') && i < 0) {
      e.preventDefault()
      e.stopPropagation()
    }
  }
</script>

<svelte:window onkeydowncapture={taste} />

<div class="dunkel" style:clip-path={ausschnitt}></div>
{#if !lehre.handlung}<div class="sperre"></div>{/if}

<div class={['fenster', { fertig }]} bind:this={fenster} role="dialog" aria-label={lehre.titel} style:left="{lage.x}px" style:top="{lage.y}px" style:width="{lage.breite}px">
  <h2>{lehre.titel}</h2>
  <p aria-live="polite">{lehre.text}</p>
  {#if lehre.tun}<p class="tun"><i class="fa-solid fa-hand-pointer"></i>{spiel.mangel ? 'Gleich geht es: Es müssen noch Nährstoffe ankommen.' : lehre.tun}</p>{/if}
  <div class="unten">
    <span class="weg" role="progressbar" aria-label="Fortschritt der Einführung" aria-valuenow={spiel.schritt + 1} aria-valuemin="1" aria-valuemax={FUEHRUNG.length}><span style:width="{(100 * (spiel.schritt + 1)) / FUEHRUNG.length}%"></span></span>
    {#if spiel.eingefuehrt}<button class="schlicht" onclick={() => spiel.ueberspringen()}>Überspringen</button>{/if}
    {#if !lehre.handlung}
      <button class="stark" disabled={!spiel.bereit} onclick={() => spiel.weiter()}>{spiel.bereit ? (spiel.schritt === FUEHRUNG.length - 1 ? 'Losspielen' : 'Weiter') : 'Läuft noch'}</button>
    {/if}
  </div>
</div>

<style>
  .dunkel { position: fixed; inset: 0; z-index: 20; background: rgb(12 13 15 / 0.74); }
  .sperre { position: fixed; inset: 0; z-index: 21; }
  .fenster { position: fixed; z-index: 22; background: var(--flaeche-2); border-radius: 10px; padding: 14px 16px; display: grid; gap: 9px; max-height: calc(100dvh - 24px); overflow: auto; visibility: hidden; box-shadow: 0 10px 30px rgb(0 0 0 / 0.4); }
  .fenster.fertig { visibility: visible; }
  h2 { font-size: 1.25rem; line-height: 1.2; }
  .tun { font-weight: 700; display: flex; gap: 10px; align-items: baseline; color: var(--gut); }
  .unten { display: flex; align-items: center; gap: 12px; min-height: 44px; }
  .weg { flex: 1; height: 5px; border-radius: 3px; background: var(--flaeche-3); overflow: hidden; }
  .weg span { display: block; height: 100%; background: var(--text-2); }
  .schlicht { padding: 0 10px; background: var(--flaeche-3); }
  .stark { min-width: 7.2em; }
  .stark:disabled { background: var(--flaeche-3); color: var(--text-2); }
  @media (max-width: 760px), (max-height: 480px) { .fenster { padding: 10px 13px; gap: 6px; } h2 { font-size: 1.1rem; } p { font-size: 0.97rem; line-height: 1.3; } .unten { min-height: 40px; } }
</style>
