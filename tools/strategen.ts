import type { Bauplan, Spielstand } from '../src/kern/typen.ts'
import { belegt, hindernis } from '../src/kern/auftraege.ts'
import { apoptose, beauftragen, umschalten } from '../src/kern/befehle.ts'
import { fortschreiben } from '../src/kern/fortschreiben.ts'
import { raten } from '../src/kern/raten.ts'
import { neuesSpiel } from '../src/kern/start.ts'
import { INNERE_BAUTEILE, MINUTE, STUNDE, plaetzeInnen } from '../src/kern/werte.ts'

/** Rational spielende Gegner des Zufalls: so sieht man, ob Entscheidungen zählen. */
export interface Stratege {
  name: string
  abwehr: 'keine' | 'spaet' | 'klug'
  /** Wunschliste, von vorn nach hinten abgearbeitet. */
  ziel: (s: Spielstand) => Bauplan | null
  /** Alle wie viele Spielminuten nachgesehen wird. */
  blickAlle: number
}

const fehlt = (s: Spielstand, plan: keyof Spielstand['bauteile'], soll: number): boolean =>
  s.bauteile[plan] + s.auftraege.filter((a) => a.plan === plan).length < soll

function aufbau(s: Spielstand, lysosomen: number, zielGroesse: number): Bauplan | null {
  if (raten(s).energie.versorgung < 1000 && fehlt(s, 'mitochondrium', 2 + s.groesse)) return 'mitochondrium'
  if (fehlt(s, 'aminotransporter', 2)) return 'aminotransporter'
  if (fehlt(s, 'glucosetransporter', 2)) return 'glucosetransporter'
  if (fehlt(s, 'mitochondrium', 2)) return 'mitochondrium'
  if (fehlt(s, 'fettrezeptor', 2)) return 'fettrezeptor'
  if (fehlt(s, 'lysosom', Math.min(lysosomen, 1 + s.groesse))) return 'lysosom'
  if (s.groesse >= 3 && fehlt(s, 'fettrezeptor', 3)) return 'fettrezeptor'
  if (s.groesse >= 2 && fehlt(s, 'glucosetransporter', s.groesse + 1)) return 'glucosetransporter'
  if (s.groesse >= 2 && fehlt(s, 'mitochondrium', s.groesse + 1)) return 'mitochondrium'
  if (s.groesse >= 2 && fehlt(s, 'er', 2)) return 'er'
  if (s.groesse >= 2 && fehlt(s, 'golgi', 2)) return 'golgi'
  if (s.groesse < zielGroesse && !s.auftraege.some((a) => a.plan === 'membran')) return 'membran'
  if (belegt(s, INNERE_BAUTEILE) < plaetzeInnen(s.groesse) - 2 && fehlt(s, 'ribosom', 3 + s.groesse)) return 'ribosom'
  if (s.groesse >= zielGroesse) return s.dnaVerdoppelt ? 'teilung' : 'replikation'
  return null
}

export const STRATEGEN: readonly Stratege[] = [
  { name: 'sorglos', abwehr: 'keine', ziel: (s) => aufbau(s, 1, 4), blickAlle: 15 },
  { name: 'reagiert spät', abwehr: 'spaet', ziel: (s) => aufbau(s, 1, 4), blickAlle: 15 },
  { name: 'ausgewogen', abwehr: 'klug', ziel: (s) => aufbau(s, 2, 4), blickAlle: 15 },
  { name: 'vorbereitet, schaut selten', abwehr: 'klug', ziel: (s) => aufbau(s, 4, 4), blickAlle: 120 },
  { name: 'Festung', abwehr: 'klug', ziel: (s) => aufbau(s, 5, 4), blickAlle: 15 },
  { name: 'Riese', abwehr: 'klug', ziel: (s) => aufbau(s, 2, 5), blickAlle: 15 },
  { name: 'nur Abwehr, kein Ausbau', abwehr: 'klug', ziel: () => null, blickAlle: 15 },
]

function abwehren(alt: Spielstand, art: Stratege['abwehr']): Spielstand {
  let s = alt
  if (art === 'keine') return s
  if (art === 'klug' && !s.schalter.alarmplan) s = umschalten(s, 'alarmplan')
  const schwelle = art === 'klug' ? 6 : 40
  const geschuetzt = s.interferonBis > s.stand
  if (s.befallErkannt && s.virusRna >= schwelle && !geschuetzt) s = beauftragen(s, 'interferon')
  const drosseln = s.virusRna >= (art === 'klug' ? 45 : 80) && !s.auftraege.some((a) => a.plan === 'interferon')
  if (drosseln !== s.schalter.drosselung) s = umschalten(s, 'drosselung')
  if (art === 'klug') {
    // Die Tür bleibt offen, solange Interferon und Lysosomen den Nachschub verkraften.
    const verkraftbar = s.virusRna < 12 && (geschuetzt || s.virenAussen <= 2 * s.bauteile.lysosom)
    const zu = s.virenAussen > 0 && !verkraftbar
    if (zu !== s.schalter.rezeptorenEingezogen) s = umschalten(s, 'rezeptorenEingezogen')
  }
  return s.zustand < 4 * STUNDE ? apoptose(s) : s
}

export function spielen(stratege: Stratege, saat: number, hoechstensStunden = 72): Spielstand {
  let s = neuesSpiel(saat)
  while (!s.ausgang && s.stand < hoechstensStunden * STUNDE) {
    s = abwehren(s, stratege.abwehr)
    for (let i = 0; i < 6; i++) {
      const wunsch = stratege.ziel(s)
      if (!wunsch || hindernis(s, wunsch)) break
      s = beauftragen(s, wunsch)
    }
    const knapp = raten(s).energie.versorgung < 900 && s.saeure < 40 * STUNDE
    if (knapp !== s.schalter.gaerung && (knapp || s.saeure > 50 * STUNDE || raten(s).energie.atmung >= raten(s).energie.bedarf)) {
      s = umschalten(s, 'gaerung')
    }
    s = fortschreiben(s, s.stand + stratege.blickAlle * MINUTE)
  }
  return s
}
