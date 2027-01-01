import type { Attachment } from 'svelte/attachments'

/** Mausrad, Ziehen, zwei Finger und Tippen, einheitlich für alle Ansichten. Orte in Pixeln der Leinwand. */
export interface Gesten {
  ziehen: (dx: number, dy: number) => void
  zoomen: (faktor: number, x: number, y: number) => void
  tippen?: (x: number, y: number) => void
  doppelt?: () => void
}

/** Ab so vielen Pixeln ist es ein Ziehen und kein Tippen mehr. */
const WACKELN = 7
const RAD = 0.0016

export function gesten(g: Gesten): Attachment<HTMLElement> {
  return (flaeche) => {
    const finger = new Map<number, { x: number; y: number }>()
    let weg = 0
    const steuerung = new AbortController()
    const { signal } = steuerung
    const ort = (e: MouseEvent): { x: number; y: number } => {
      const r = flaeche.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    const abstand = (): number => {
      const [a, b] = [...finger.values()]
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
    }
    flaeche.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return
      if (finger.size === 0) weg = 0
      finger.set(e.pointerId, ort(e))
      try { flaeche.setPointerCapture(e.pointerId) } catch { /* Zeiger ist schon wieder weg */ }
    }, { signal })
    flaeche.addEventListener('pointermove', (e) => {
      const alt = finger.get(e.pointerId)
      if (!alt) return
      const neu = ort(e)
      const vorher = abstand()
      finger.set(e.pointerId, neu)
      weg += Math.hypot(neu.x - alt.x, neu.y - alt.y)
      if (weg < WACKELN) return
      g.ziehen((neu.x - alt.x) / finger.size, (neu.y - alt.y) / finger.size)
      if (finger.size === 2 && vorher > 0) {
        const [a, b] = [...finger.values()] as [{ x: number; y: number }, { x: number; y: number }]
        g.zoomen(abstand() / vorher, (a.x + b.x) / 2, (a.y + b.y) / 2)
      }
    }, { signal })
    const los = (e: PointerEvent): void => {
      const da = finger.delete(e.pointerId)
      if (da && e.type === 'pointerup' && finger.size === 0 && weg < WACKELN) { const o = ort(e); g.tippen?.(o.x, o.y) }
    }
    flaeche.addEventListener('pointerup', los, { signal })
    flaeche.addEventListener('pointercancel', los, { signal })
    flaeche.addEventListener('dblclick', () => g.doppelt?.(), { signal })
    flaeche.addEventListener('wheel', (e) => {
      e.preventDefault()
      const o = ort(e)
      g.zoomen(Math.exp(-e.deltaY * RAD * (e.ctrlKey ? 5 : 1)), o.x, o.y)
    }, { signal, passive: false })
    return () => steuerung.abort()
  }
}
