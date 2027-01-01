import type { Bauteil, Vorrat } from '../typen.ts'
import { BAUPLAENE, INNERE_BAUTEILE, MEMBRAN_BAUTEILE, TEILE, kostenfaktor, plaetzeInnen, plaetzeMembran } from '../werte.ts'
import { PLAETZE } from './karte.ts'
import { gewebelage, herdAuf, zelleAuf, type Gewebelage } from './lage.ts'
import type { Gewebestand, Koerperzelle, Spezialberuf, Zellplan } from './typen.ts'
import { AUFSCHLAG_PROZENT, DIFFERENZIERUNG, SPEZIALBERUFE, TEILUNG, WARTESCHLANGE, ZELLGROESSE_MAX } from './werte.ts'

/** Kosten, Dauer und Hindernisse aller Aufträge im Gewebe. */

export type Zellhindernis =
  | 'beendet' | 'vorratFehlt' | 'warteschlangeVoll' | 'keinPlatz' | 'hoechsteGroesse' | 'schonUnterwegs'
  | 'nurStammzelle' | 'letzteStammzelle' | 'platzBelegt' | 'zuWeitWeg'

export const istBauteil = (plan: Zellplan): plan is Bauteil =>
  (INNERE_BAUTEILE as readonly string[]).includes(plan) || (MEMBRAN_BAUTEILE as readonly string[]).includes(plan)
export const istBeruf = (plan: Zellplan): plan is Spezialberuf => (SPEZIALBERUFE as readonly string[]).includes(plan)

const geplant = (z: Koerperzelle, plan: Zellplan): number => z.auftraege.filter((a) => a.plan === plan).length

export function zellkosten(s: Gewebestand, z: Koerperzelle, plan: Zellplan): { vorrat: Vorrat; menge: number }[] {
  const liste = (k: Partial<Record<Vorrat, number>>, faktor = 100): { vorrat: Vorrat; menge: number }[] =>
    (Object.entries(k) as [Vorrat, number][]).map(([vorrat, menge]) => ({ vorrat, menge: Math.floor((menge * faktor) / 100) }))
  if (plan === 'teilung') {
    const schonda = s.zellen.length + s.zellen.reduce((n, x) => n + geplant(x, 'teilung'), 0) - 2
    return (Object.keys(TEILUNG.grund) as Vorrat[]).map((v) => ({ vorrat: v, menge: TEILUNG.grund[v] + TEILUNG.jeZelle[v] * Math.max(0, schonda) }))
  }
  if (istBauteil(plan)) return liste(BAUPLAENE[plan].kosten, 100 + AUFSCHLAG_PROZENT * (z.bauteile[plan] + geplant(z, plan) - 1))
  if (plan === 'membran') return liste(BAUPLAENE.membran.kosten, 100 * kostenfaktor('membran', z.groesse))
  return liste(DIFFERENZIERUNG.kosten)
}

/** Die Herstellung läuft durch dieselben Stationen wie in der einzelnen Zelle, hier als eine Dauer zusammengefasst. */
export function zelldauer(lage: Gewebelage, z: Koerperzelle, plan: Zellplan): number {
  const w = lage.zellen.get(z.platz)!
  if (plan === 'teilung') return Math.ceil((TEILUNG.minuten * 60 * 1000) / Math.max(1, w.leistung))
  if (istBeruf(plan)) return DIFFERENZIERUNG.minuten * 60
  const stationen = { zellkern: 1, ribosomen: z.bauteile.ribosom, er: z.bauteile.er, golgi: z.bauteile.golgi }
  const sekunden = BAUPLAENE[plan].route.reduce((n, r) => n + Math.ceil((r.minuten * 60) / stationen[r.ort]), 0)
  return Math.ceil((sekunden * 1000) / w.versorgung)
}

const belegt = (z: Koerperzelle, gruppe: readonly Bauteil[]): number => gruppe.reduce((n, b) => n + z.bauteile[b] + geplant(z, b), 0)
export const plaetzeBelegt = (z: Koerperzelle): { innen: number; membran: number } => ({ innen: belegt(z, INNERE_BAUTEILE), membran: belegt(z, MEMBRAN_BAUTEILE) })

const wirdEtwasAnderes = (z: Koerperzelle): boolean => z.auftraege.some((a) => istBeruf(a.plan))
const stammzellen = (s: Gewebestand): number => s.zellen.filter((z) => z.beruf === 'stammzelle' && !wirdEtwasAnderes(z)).length

/** Frei ist ein Platz ohne eigene Zelle, ohne Erreger und ohne eine Tochterzelle, die schon unterwegs ist. */
export function platzFrei(s: Gewebestand, platz: number): boolean {
  return !zelleAuf(s, platz) && !herdAuf(s, platz) && !s.zellen.some((z) => z.auftraege.some((a) => a.ziel === platz))
}
export const grenztAn = (s: Gewebestand, platz: number): boolean => PLAETZE[platz]!.nachbarn.some((n) => zelleAuf(s, n) !== undefined)

function besonderes(s: Gewebestand, z: Koerperzelle, plan: Zellplan, ziel?: number): Zellhindernis | null {
  if (istBauteil(plan)) {
    const innen = INNERE_BAUTEILE.includes(plan)
    const b = plaetzeBelegt(z)
    return (innen ? b.innen >= plaetzeInnen(z.groesse) : b.membran >= plaetzeMembran(z.groesse)) ? 'keinPlatz' : null
  }
  if (plan === 'membran') return geplant(z, plan) > 0 ? 'schonUnterwegs' : z.groesse >= ZELLGROESSE_MAX ? 'hoechsteGroesse' : null
  if (z.beruf !== 'stammzelle') return 'nurStammzelle'
  if (wirdEtwasAnderes(z)) return 'schonUnterwegs'
  if (istBeruf(plan)) return geplant(z, 'teilung') > 0 ? 'schonUnterwegs' : stammzellen(s) <= 1 ? 'letzteStammzelle' : null
  if (geplant(z, 'teilung') > 0) return 'schonUnterwegs'
  if (ziel === undefined) return null
  return !platzFrei(s, ziel) ? 'platzBelegt' : grenztAn(s, ziel) ? null : 'zuWeitWeg'
}

export function zellhindernis(s: Gewebestand, z: Koerperzelle, plan: Zellplan, ziel?: number): Zellhindernis | null {
  if (s.ausgang === 'verloren') return 'beendet'
  const b = besonderes(s, z, plan, ziel)
  if (b) return b
  if (z.auftraege.length >= WARTESCHLANGE) return 'warteschlangeVoll'
  return zellkosten(s, z, plan).some((k) => s.vorraete[k.vorrat] < k.menge * TEILE) ? 'vorratFehlt' : null
}

/** Der erste Auftrag der Schlange beginnt, falls er noch wartet. Verändert den übergebenen Stand. */
export function beginnen(s: Gewebestand, z: Koerperzelle): void {
  const a = z.auftraege[0]
  if (!a || a.fertig > 0) return
  a.beginn = s.stand
  a.fertig = s.stand + zelldauer(gewebelage(s), z, a.plan)
}
