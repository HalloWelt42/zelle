import type { Spielstand } from '../typen.ts'
import { neuesSpiel } from '../start.ts'
import { BAUPLAENE, arbeitsteile } from '../werte.ts'
import { istBauteil } from './auftraege.ts'
import { PLAETZE } from './karte.ts'
import { herdAuf } from './lage.ts'
import type { Gewebestand, Koerperzelle, Zellauftrag } from './typen.ts'

/** Zeigt eine Zelle des Gewebes von innen: übersetzt sie in den Spielstand einer einzelnen Zelle. */
export function innenansicht(s: Gewebestand, z: Koerperzelle): Spielstand {
  const herd = herdAuf(s, z.platz)
  return {
    ...neuesSpiel(z.platz, false),
    stand: s.stand,
    groesse: z.groesse,
    bauteile: { ...z.bauteile },
    zustand: z.zustand,
    virusRna: herd?.art === 'virus' ? Math.max(1, herd.last) : 0,
    befallErkannt: herd !== undefined,
    dnaVerdoppelt: z.auftraege[0]?.plan === 'teilung',
    auftraege: z.auftraege[0] ? station(s.stand, z.auftraege[0]) : [],
    nachbarn: PLAETZE[z.platz]!.nachbarn.map((n) => (herdAuf(s, n) ? 'infiziert' : 'gesund')),
  }
}

/** An welcher Station ein laufender Auftrag gerade steckt, geschätzt nach dem Anteil der vergangenen Zeit. */
function station(stand: number, a: Zellauftrag): Spielstand['auftraege'] {
  const plan = istBauteil(a.plan) || a.plan === 'membran' ? a.plan : 'replikation'
  const { route } = BAUPLAENE[plan]
  const gesamt = route.reduce((n, r) => n + r.minuten, 0)
  let uebrig = ((stand - a.beginn) / Math.max(1, a.fertig - a.beginn)) * gesamt
  let schritt = 0
  while (schritt < route.length - 1 && uebrig >= route[schritt]!.minuten) uebrig -= route[schritt++]!.minuten
  return [{ id: a.beginn + 1, plan, schritt, rest: arbeitsteile(route[schritt]!.minuten), seit: a.beginn }]
}
