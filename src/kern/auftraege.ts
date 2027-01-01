import type { Bauplan, Bauteil, Spielstand, Vorrat } from './typen.ts'
import {
  AUFTRAEGE_HOECHSTENS, BAUPLAENE, GROESSE_MAX, INNERE_BAUTEILE, MEMBRAN_BAUTEILE, TEILE, TEILUNG_AB_GROESSE, ZUSTAND,
  arbeitsteile, kostenfaktor, plaetzeInnen, plaetzeMembran,
} from './werte.ts'

/** Aufträge prüfen und einreihen, für Befehle des Spielers und für den Alarmplan der Zelle. */

export type Hindernis =
  | 'beendet' | 'warteschlangeVoll' | 'vorratFehlt' | 'innenVoll' | 'membranVoll' | 'hoechsteGroesse'
  | 'schonUnterwegs' | 'schonVerdoppelt' | 'zuKlein' | 'dnaFehlt' | 'nochBefallen' | 'zuSchwach' | 'nichtsErkannt'

const istBauteil = (plan: Bauplan): plan is Bauteil =>
  (INNERE_BAUTEILE as readonly Bauplan[]).includes(plan) || (MEMBRAN_BAUTEILE as readonly Bauplan[]).includes(plan)

export function belegt(s: Spielstand, gruppe: readonly Bauteil[]): number {
  const gebaut = gruppe.reduce((summe, b) => summe + s.bauteile[b], 0)
  return gebaut + s.auftraege.filter((a) => (gruppe as readonly Bauplan[]).includes(a.plan)).length
}

export function kosten(s: Spielstand, plan: Bauplan): { vorrat: Vorrat; menge: number }[] {
  const faktor = kostenfaktor(plan, s.groesse)
  return (Object.entries(BAUPLAENE[plan].kosten) as [Vorrat, number][]).map(([vorrat, menge]) => ({
    vorrat,
    menge: menge * faktor,
  }))
}

function besonderesHindernis(s: Spielstand, plan: Bauplan): Hindernis | null {
  const unterwegs = s.auftraege.some((a) => a.plan === plan)
  switch (plan) {
    case 'membran':
      if (unterwegs) return 'schonUnterwegs'
      return s.groesse >= GROESSE_MAX ? 'hoechsteGroesse' : null
    case 'interferon':
      if (unterwegs) return 'schonUnterwegs'
      return s.befallErkannt ? null : 'nichtsErkannt'
    case 'replikation':
      if (s.dnaVerdoppelt) return 'schonVerdoppelt'
      return unterwegs ? 'schonUnterwegs' : null
    case 'teilung':
      if (unterwegs) return 'schonUnterwegs'
      if (!s.dnaVerdoppelt) return 'dnaFehlt'
      if (s.groesse < TEILUNG_AB_GROESSE) return 'zuKlein'
      if (s.virusRna > 0) return 'nochBefallen'
      return s.zustand < ZUSTAND.teilungAb * TEILE ? 'zuSchwach' : null
    default:
      return null
  }
}

export function hindernis(s: Spielstand, plan: Bauplan): Hindernis | null {
  if (s.ausgang) return 'beendet'
  const besonderes = besonderesHindernis(s, plan)
  if (besonderes) return besonderes
  if (istBauteil(plan)) {
    const innen = INNERE_BAUTEILE.includes(plan)
    if (innen && belegt(s, INNERE_BAUTEILE) >= plaetzeInnen(s.groesse)) return 'innenVoll'
    if (!innen && belegt(s, MEMBRAN_BAUTEILE) >= plaetzeMembran(s.groesse)) return 'membranVoll'
  }
  if (s.auftraege.length >= AUFTRAEGE_HOECHSTENS) return 'warteschlangeVoll'
  return kosten(s, plan).some((k) => s.vorraete[k.vorrat] < k.menge * TEILE) ? 'vorratFehlt' : null
}

/** Reiht einen Auftrag ein, wenn nichts dagegen spricht. Verändert den übergebenen Stand. */
export function einreihen(s: Spielstand, plan: Bauplan): boolean {
  if (hindernis(s, plan)) return false
  for (const k of kosten(s, plan)) s.vorraete[k.vorrat] -= k.menge * TEILE
  s.auftraege.push({
    id: s.naechsteAuftragId++,
    plan,
    schritt: 0,
    rest: arbeitsteile(BAUPLAENE[plan].route[0]!.minuten),
    seit: s.stand,
  })
  return true
}
