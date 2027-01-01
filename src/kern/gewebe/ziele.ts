import { PLAETZE } from './karte.ts'
import { gewebe, gruppen } from './lage.ts'
import type { Gewebestand } from './typen.ts'
import { KERNTEIL } from './werte.ts'

/** Die Ziele in fester Reihenfolge. Jedes baut auf dem vorigen auf, eines ist immer das nächste. */

export type Ziel =
  | 'ersterBeruf' | 'dreiZellen' | 'ersteAbwehr' | 'spezialisieren' | 'dreiBerufe' | 'erstesGewebe' | 'zehnZellen'
  | 'dreiSiege' | 'zweiGewebe' | 'organ' | 'grosseWelle'

const verschiedene = (s: Gewebestand): number => new Set(s.zellen.map((z) => z.beruf).filter((b) => b !== 'stammzelle')).size
const siege = (s: Gewebestand): number => s.gedaechtnis.virus + s.gedaechtnis.bakterium

/** Ein Organ: drei verschiedene Gewebe, die aneinandergrenzen. */
export function organgewebe(s: Gewebestand): number {
  const verbuende = gewebe(s)
  return Math.max(0, ...gruppen(s, () => true).map((g) => {
    const plaetze = new Set(g.map((z) => z.platz))
    return new Set(verbuende.filter((v) => plaetze.has(v.plaetze[0]!)).map((v) => v.beruf)).size
  }))
}

export interface Zielregel { id: Ziel; stand: (s: Gewebestand) => number; soll: number }
export const ZIELE: readonly Zielregel[] = [
  { id: 'ersterBeruf', soll: 1, stand: verschiedene },
  { id: 'dreiZellen', soll: 3, stand: (s) => s.zellen.length },
  { id: 'ersteAbwehr', soll: 1, stand: siege },
  { id: 'spezialisieren', soll: 3, stand: (s) => Math.max(0, ...s.zellen.filter((z) => z.beruf !== 'stammzelle').map((z) => z.bauteile[KERNTEIL[z.beruf]])) },
  { id: 'dreiBerufe', soll: 3, stand: verschiedene },
  { id: 'erstesGewebe', soll: 1, stand: (s) => gewebe(s).length },
  { id: 'zehnZellen', soll: 10, stand: (s) => s.zellen.length },
  { id: 'dreiSiege', soll: 4, stand: siege },
  { id: 'zweiGewebe', soll: 2, stand: (s) => new Set(gewebe(s).map((v) => v.beruf)).size },
  { id: 'organ', soll: 3, stand: organgewebe },
  { id: 'grosseWelle', soll: 1, stand: (s) => (s.ausgang === 'ueberstanden' ? 1 : 0) },
]
export const PLATZANZAHL = PLAETZE.length
