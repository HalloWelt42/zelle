/** Gesäter Würfel: der Zustand steckt im Spielstand, derselbe Stand liefert immer dieselbe Zukunft. */
export function wuerfeln(zustand: number): { zustand: number; promille: number } {
  const naechster = (zustand + 0x6d2b79f5) >>> 0
  let t = naechster
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  const zahl = (t ^ (t >>> 14)) >>> 0
  return { zustand: naechster, promille: zahl % 1000 }
}
