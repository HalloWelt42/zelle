import type { Bauplan, Schalter, Spielstand } from './typen.ts'
import { hindernis } from './auftraege.ts'
import { beauftragen, umschalten, virenEinlassen, virenVorDieMembran } from './befehle.ts'
import { fortschreiben } from './fortschreiben.ts'
import { gewebeFortschreiben } from './gewebe/ablauf.ts'
import { zellhindernis } from './gewebe/auftraege.ts'
import {
  fresszelleSchicken, fresszelleZurueck, lehrherdSetzen, patrouilleUmschalten, wellenBeginnen, zellapoptose, zelleBeauftragen, zellauftragAbbrechen,
} from './gewebe/befehle.ts'
import { zelleAuf } from './gewebe/lage.ts'
import { neuesGewebe } from './gewebe/start.ts'
import type { Gewebestand, Zellplan } from './gewebe/typen.ts'
import { neuesSpiel } from './start.ts'

/** Das ganze Spiel: erst die eine Zelle der Einführung, nach ihrer Teilung das Gewebe. */
export interface Welt {
  saat: number
  zelle: Spielstand
  gewebe: Gewebestand | null
}

/** Alles, was ein Spieler am Spielstand ändern kann. */
export type Befehl =
  | { art: 'bauen'; plan: Bauplan }
  | { art: 'schalter'; schalter: Schalter }
  | { art: 'auftrag'; platz: number; plan: Zellplan; ziel?: number }
  | { art: 'abbrechen'; platz: number; nummer: number }
  | { art: 'schicken'; platz: number; ziel: number }
  | { art: 'zurueck'; platz: number }
  | { art: 'patrouille' }
  | { art: 'apoptose'; platz: number }

/** Was die Einführung selbst geschehen lässt. */
export type Fuegung = { art: 'virenNahen' } | { art: 'virenDringenEin' } | { art: 'gewebeBeginnt' } | { art: 'herd'; platz: number; last: number } | { art: 'wellenBeginnen' }

export function neueWelt(saat: number): Welt {
  return { saat, zelle: neuesSpiel(saat, false), gewebe: null }
}

export const weltzeit = (w: Welt): number => (w.gewebe ?? w.zelle).stand

export function weiterrechnen(w: Welt, bis: number): Welt {
  return w.gewebe ? { ...w, gewebe: gewebeFortschreiben(w.gewebe, bis) } : { ...w, zelle: fortschreiben(w.zelle, bis) }
}

function imGewebe(g: Gewebestand, b: Befehl): Gewebestand {
  switch (b.art) {
    case 'auftrag': return zelleBeauftragen(g, b.platz, b.plan, b.ziel)
    case 'abbrechen': return zellauftragAbbrechen(g, b.platz, b.nummer)
    case 'schicken': return fresszelleSchicken(g, b.platz, b.ziel)
    case 'zurueck': return fresszelleZurueck(g, b.platz)
    case 'patrouille': return patrouilleUmschalten(g)
    case 'apoptose': return zellapoptose(g, b.platz)
    default: return g
  }
}

/** Liefert dieselbe Welt zurück, wenn der Befehl nicht geht. */
export function ausfuehren(w: Welt, b: Befehl): Welt {
  if (w.gewebe) {
    const gewebe = imGewebe(w.gewebe, b)
    return gewebe === w.gewebe ? w : { ...w, gewebe }
  }
  const zelle = b.art === 'bauen' ? beauftragen(w.zelle, b.plan) : b.art === 'schalter' ? umschalten(w.zelle, b.schalter) : w.zelle
  return zelle === w.zelle ? w : { ...w, zelle }
}

export function fuegen(w: Welt, f: Fuegung): Welt {
  if (f.art === 'virenNahen') return { ...w, zelle: virenVorDieMembran(w.zelle, 6) }
  if (f.art === 'virenDringenEin') return { ...w, zelle: virenEinlassen(w.zelle) }
  if (f.art === 'gewebeBeginnt') return { ...w, gewebe: neuesGewebe(w.saat) }
  if (!w.gewebe) return w
  return { ...w, gewebe: f.art === 'herd' ? lehrherdSetzen(w.gewebe, f.platz, f.last) : wellenBeginnen(w.gewebe) }
}

/** Geht nur gerade nicht, weil noch Vorräte fehlen? Dann hilft Warten. */
export function wartetAufVorrat(w: Welt, b: Befehl): boolean {
  if (b.art === 'bauen') return hindernis(w.zelle, b.plan) === 'vorratFehlt'
  if (b.art !== 'auftrag' || !w.gewebe) return false
  const z = zelleAuf(w.gewebe, b.platz)
  return z !== undefined && zellhindernis(w.gewebe, z, b.plan, b.ziel) === 'vorratFehlt'
}
