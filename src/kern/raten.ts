import type { Auftrag, Spielstand, Station, Vorrat } from './typen.ts'
import {
  AUFNAHME, BAUPLAENE, ENERGIE, TEILE, TEMPO_DROSSELUNG, VERBRAUCH, VERBRAUCH_LYSOSOM, VERBRAUCH_REPLIKATION, VIRUS,
  VOLLES_TEMPO, ZUSTAND, ZUSTAND_MAX, fassungsvermoegen, grundbedarf,
} from './werte.ts'

/** Alles, was sich aus einem Spielstand ableiten lässt. Reine Funktionen, nichts davon wird gespeichert. */

export const STATIONEN: readonly Station[] = ['zellkern', 'ribosomen', 'er', 'golgi']

export function stationVon(auftrag: Auftrag): Station {
  return BAUPLAENE[auftrag.plan].route[auftrag.schritt]!.ort
}

const vorrang = (a: Auftrag): number => (a.plan === 'interferon' ? 0 : 1)

/** Warteschlange eines Arbeitsorts, der erste Auftrag ist in Arbeit. Das Alarmsignal Interferon hat Vorfahrt. */
export function schlange(s: Spielstand, ort: Station): Auftrag[] {
  return s.auftraege
    .filter((a) => stationVon(a) === ort)
    .sort((a, b) => vorrang(a) - vorrang(b) || a.seit - b.seit || a.id - b.id)
}

export interface Energie {
  bedarf: number
  atmung: number
  gaerung: number
  /** Versorgung in Promille des Bedarfs. */
  versorgung: number
  glucoseJeStunde: number
  grund: number
}

export interface Raten {
  energie: Energie
  /** Nettoänderung je Stunde in Einheiten. */
  vorraete: Record<Vorrat, number>
  aufnahme: Record<Vorrat, number>
  zustand: number
  saeure: number
  /** Arbeitsteile je Spielsekunde. */
  tempo: Record<Station, number>
  /** Anteil der Ribosomen, den das Virus belegt, in Promille. */
  virusAnteil: number
  sauer: boolean
}

export function virusAnteil(s: Spielstand): number {
  return s.virusRna === 0 ? 0 : Math.floor((1000 * s.virusRna) / (s.virusRna + VIRUS.halbeRibosomen))
}

function aufnahme(s: Spielstand, vorrat: Vorrat): number {
  if (vorrat === 'fettsaeuren' && s.schalter.rezeptorenEingezogen) return 0
  return s.bauteile[AUFNAHME[vorrat].bauteil] * AUFNAHME[vorrat].menge
}

function bedarfAnAtp(s: Spielstand): number {
  let bedarf = grundbedarf(s.groesse)
  const kern = schlange(s, 'zellkern')[0]
  if (kern) bedarf += kern.plan === 'replikation' ? VERBRAUCH_REPLIKATION : VERBRAUCH.zellkern
  if (schlange(s, 'ribosomen').length > 0 || s.virusRna > 0) bedarf += VERBRAUCH.ribosomen * s.bauteile.ribosom
  if (schlange(s, 'er').length > 0) bedarf += VERBRAUCH.er * s.bauteile.er
  if (schlange(s, 'golgi').length > 0) bedarf += VERBRAUCH.golgi * s.bauteile.golgi
  if (s.virusRna > 0) bedarf += VERBRAUCH_LYSOSOM * s.bauteile.lysosom
  return bedarf
}

function energie(s: Spielstand, glucoseAufnahme: number): Energie {
  const bedarf = bedarfAnAtp(s)
  const leer = s.vorraete.glucose <= 0
  let atmung = Math.min(bedarf, s.bauteile.mitochondrium * ENERGIE.atpJeMitochondrium)
  let glucoseAtmung = Math.ceil(atmung / ENERGIE.atpJeGlucoseAtmung)
  if (leer && glucoseAtmung > glucoseAufnahme) {
    glucoseAtmung = glucoseAufnahme
    atmung = glucoseAtmung * ENERGIE.atpJeGlucoseAtmung
  }
  let gaerung = 0
  let glucoseGaerung = 0
  if (s.schalter.gaerung) {
    gaerung = Math.min(Math.max(0, bedarf - atmung), ENERGIE.atpGaerungHoechstens)
    glucoseGaerung = Math.ceil(gaerung / ENERGIE.atpJeGlucoseGaerung)
    const uebrig = glucoseAufnahme - glucoseAtmung
    if (leer && glucoseGaerung > uebrig) {
      glucoseGaerung = Math.max(0, uebrig)
      gaerung = glucoseGaerung * ENERGIE.atpJeGlucoseGaerung
    }
  }
  return {
    bedarf,
    atmung,
    gaerung,
    versorgung: Math.min(1000, Math.floor((1000 * (atmung + gaerung)) / bedarf)),
    glucoseJeStunde: glucoseAtmung + glucoseGaerung,
    grund: grundbedarf(s.groesse),
  }
}

function zustandRate(s: Spielstand, e: Energie): number {
  const schaden = Math.ceil((s.virusRna * ZUSTAND.schadenJeRna) / 100)
  const mangel = e.atmung + e.gaerung < e.grund ? ZUSTAND.mangelJeStunde : 0
  const erholung = mangel === 0 && s.virusRna === 0 ? ZUSTAND.erholungJeStunde : 0
  return gedeckelt(s.zustand, erholung - schaden - mangel, ZUSTAND_MAX)
}

/** Am Anschlag ändert sich nichts mehr in diese Richtung. */
function gedeckelt(teile: number, rate: number, hoechstens: number): number {
  if (rate > 0 && teile >= hoechstens * TEILE) return 0
  if (rate < 0 && teile <= 0) return 0
  return rate
}

export function raten(s: Spielstand): Raten {
  const auf: Record<Vorrat, number> = {
    glucose: aufnahme(s, 'glucose'),
    aminosaeuren: aufnahme(s, 'aminosaeuren'),
    fettsaeuren: aufnahme(s, 'fettsaeuren'),
  }
  const e = energie(s, auf.glucose)
  const sauer = s.saeure >= ENERGIE.saeureGrenze * TEILE
  const grundtempo = Math.floor((e.versorgung * (sauer ? ENERGIE.tempoBeiSaeure : 1000)) / 1000)
  const anteil = virusAnteil(s)
  const drossel = s.schalter.drosselung ? TEMPO_DROSSELUNG : 1000
  const platz = fassungsvermoegen(s.groesse)
  const tempo = (anzahl: number): number => Math.floor((VOLLES_TEMPO * anzahl * grundtempo) / 1000)
  return {
    energie: e,
    aufnahme: auf,
    vorraete: {
      glucose: gedeckelt(s.vorraete.glucose, auf.glucose - e.glucoseJeStunde, platz),
      aminosaeuren: gedeckelt(s.vorraete.aminosaeuren, auf.aminosaeuren, platz),
      fettsaeuren: gedeckelt(s.vorraete.fettsaeuren, auf.fettsaeuren, platz),
    },
    zustand: zustandRate(s, e),
    saeure: gedeckelt(s.saeure, e.gaerung > 0 ? ENERGIE.saeureJeStunde : -ENERGIE.saeureAbbauJeStunde, ENERGIE.saeureMax),
    tempo: {
      zellkern: tempo(1),
      ribosomen: Math.floor((Math.floor((tempo(s.bauteile.ribosom) * (1000 - anteil)) / 1000) * drossel) / 1000),
      er: tempo(s.bauteile.er),
      golgi: tempo(s.bauteile.golgi),
    },
    virusAnteil: anteil,
    sauer,
  }
}
