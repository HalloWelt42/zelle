import type { Attachment } from 'svelte/attachments'

export const HALTEZEIT_MS = 1000

/**
 * Löst erst nach einer Sekunde Halten aus, mit Finger, Maus oder Tastatur. Solange gehalten wird,
 * trägt die Taste data-gehalten. Der Klick nach einem ausgelösten Halten wird verschluckt.
 */
export function halten(ausloesen: () => void): Attachment<HTMLButtonElement> {
  return (taste) => {
    let uhr: ReturnType<typeof setTimeout> | undefined
    let ausgeloest = false
    const los = (): void => {
      clearTimeout(uhr)
      uhr = undefined
      delete taste.dataset.gehalten
    }
    const fest = (): void => {
      if (uhr !== undefined || taste.disabled) return
      ausgeloest = false
      taste.dataset.gehalten = ''
      uhr = setTimeout(() => { los(); ausgeloest = true; ausloesen() }, HALTEZEIT_MS)
    }
    const schlucken = (e: Event): void => {
      if (!ausgeloest) return
      ausgeloest = false
      e.stopImmediatePropagation()
      e.preventDefault()
    }
    const steuerung = new AbortController()
    const { signal } = steuerung
    taste.addEventListener('pointerdown', fest, { signal })
    for (const art of ['pointerup', 'pointerleave', 'pointercancel', 'keyup', 'blur'] as const) taste.addEventListener(art, los, { signal })
    taste.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') fest() }, { signal })
    taste.addEventListener('contextmenu', (e) => e.preventDefault(), { signal })
    taste.addEventListener('click', schlucken, { signal, capture: true })
    return () => { los(); steuerung.abort() }
  }
}
