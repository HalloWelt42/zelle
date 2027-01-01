import type { Spielstand } from './typen.ts'
import { einreihen } from './auftraege.ts'
import { melden } from './meldungen.ts'
import { VIRUS } from './werte.ts'
import { wuerfeln } from './zufall.ts'

/** Ablauf des Befalls: jede Funktion behandelt genau ein fälliges Ereignis und plant das nächste. */

function trifft(s: Spielstand, promille: number): boolean {
  const wurf = wuerfeln(s.wuerfel)
  s.wuerfel = wurf.zustand
  return wurf.promille < promille
}

function planen(s: Spielstand, art: 'andocken' | 'generation', abstand: number): void {
  if (s.ereignisse.some((e) => e.art === art)) return
  s.ereignisse.push({ faellig: s.stand + abstand, art })
}

export function welleTrifftEin(s: Spielstand, nummer: number): void {
  const infizierte = s.nachbarn.filter((n) => n === 'infiziert').length
  const anzahl = Math.min(VIRUS.welleHoechstens, VIRUS.ersteAnzahl + VIRUS.mehrJeWelle * nummer) + infizierte
  s.virenAussen += anzahl
  s.ereignisse.push({ faellig: s.stand + VIRUS.wellenAbstand, art: 'welle', nummer: nummer + 1 })
  planen(s, 'andocken', VIRUS.andockenAlle)
  melden(s, 'welle', { anzahl })
}

export function eintrittschance(s: Spielstand): number {
  if (s.schalter.rezeptorenEingezogen) return 0
  return Math.min(VIRUS.eintrittHoechstens, VIRUS.eintrittJeRezeptor * s.bauteile.fettrezeptor)
}

export function virenDockenAn(s: Spielstand): void {
  const chance = eintrittschance(s)
  let eingedrungen = 0
  let uebrig = 0
  for (let i = 0; i < s.virenAussen; i++) {
    if (trifft(s, chance)) eingedrungen++
    else if (!trifft(s, VIRUS.weggespuelt)) uebrig++
  }
  s.virenAussen = uebrig
  if (eingedrungen > 0) {
    s.virusRna = Math.min(VIRUS.rnaHoechstens, s.virusRna + eingedrungen * VIRUS.rnaJeEintritt)
    melden(s, 'eingedrungen', { anzahl: eingedrungen })
    planen(s, 'generation', VIRUS.generationAlle)
    erkennen(s)
  }
  if (s.virenAussen > 0) planen(s, 'andocken', VIRUS.andockenAlle)
}

function erkennen(s: Spielstand): void {
  if (s.befallErkannt || s.virusRna < VIRUS.erkanntAb) return
  s.befallErkannt = true
  melden(s, 'erkannt')
  alarmplanAusfuehren(s)
}

/** Echte Zellen stellen Interferon von selbst her, sobald sie ein Virus erkennen. */
export function alarmplanAusfuehren(s: Spielstand): void {
  if (s.schalter.alarmplan && s.befallErkannt && s.interferonBis - s.stand <= VIRUS.interferonNachschub) einreihen(s, 'interferon')
}

/** Zuwachs und Abbau der nächsten Generation, getrennt ausgewiesen, damit die Oberfläche beides zeigen kann. */
export function naechsteGeneration(s: Spielstand): { zuwachs: number; abbau: number } {
  const geschuetzt = s.interferonBis > s.stand
  const grund = s.schalter.drosselung ? VIRUS.zuwachsBeiDrosselung : VIRUS.zuwachs
  const promille = geschuetzt ? Math.floor((grund * VIRUS.interferonFaktor) / 1000) : grund
  return {
    zuwachs: Math.ceil((s.virusRna * promille) / 1000),
    abbau: s.bauteile.lysosom * VIRUS.abbauJeLysosom + (geschuetzt ? Math.ceil((s.virusRna * VIRUS.abbauInterferon) / 1000) : 0),
  }
}

export function virusVermehrtSich(s: Spielstand): void {
  const { zuwachs, abbau } = naechsteGeneration(s)
  s.virusRna = Math.min(VIRUS.rnaHoechstens, Math.max(0, s.virusRna + zuwachs - abbau))
  if (s.virusRna === 0) {
    if (s.befallErkannt) melden(s, 'befallVorbei')
    s.befallErkannt = false
    s.schalter.drosselung = false
    return
  }
  erkennen(s)
  // Fehlte beim Erkennen ein Vorrat oder ein freier Platz, versucht es der Alarmplan hier erneut.
  alarmplanAusfuehren(s)
  if (s.virusRna >= VIRUS.freisetzungAb) virenFreisetzen(s)
  planen(s, 'generation', VIRUS.generationAlle)
}

function virenFreisetzen(s: Spielstand): void {
  for (let i = 0; i < Math.floor(s.virusRna / VIRUS.rnaJeFreisetzung); i++) {
    const wurf = wuerfeln(s.wuerfel)
    s.wuerfel = wurf.zustand
    const ziel = wurf.promille % s.nachbarn.length
    const zustand = s.nachbarn[ziel]!
    if (zustand === 'infiziert') continue
    if (!trifft(s, zustand === 'gewarnt' ? VIRUS.ansteckungGewarnt : VIRUS.ansteckungGesund)) continue
    s.nachbarn[ziel] = 'infiziert'
    melden(s, 'nachbarInfiziert')
  }
}

export function interferonWirkt(s: Spielstand): void {
  s.interferonBis = s.stand + VIRUS.interferonDauer
  s.nachbarn = s.nachbarn.map((n) => (n === 'gesund' ? 'gewarnt' : n))
  s.ereignisse = s.ereignisse.filter((e) => e.art !== 'interferonEnde')
  s.ereignisse.push({ faellig: s.interferonBis, art: 'interferonEnde' })
  melden(s, 'interferonAktiv')
}

export function interferonEndet(s: Spielstand): void {
  s.nachbarn = s.nachbarn.map((n) => (n === 'gewarnt' ? 'gesund' : n))
  melden(s, 'interferonVorbei')
  alarmplanAusfuehren(s)
}

/** Für die Einführung: genau ein Befall, stark genug, dass die Zelle ihn sofort bemerkt. */
export function virusDringtEin(s: Spielstand): void {
  const anzahl = Math.ceil(VIRUS.erkanntAb / VIRUS.rnaJeEintritt)
  s.virenAussen = 0
  s.virusRna += anzahl * VIRUS.rnaJeEintritt
  melden(s, 'eingedrungen', { anzahl })
  planen(s, 'generation', VIRUS.generationAlle)
  erkennen(s)
}
