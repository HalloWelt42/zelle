import type { Bauplan, Bauteil, Station, Vorrat } from './typen.ts'

/**
 * Alle Zahlen des Spiels an einem Ort. Wer die Balance ändert, ändert nur diese Datei und
 * lässt danach `npm run simulation` laufen.
 */

export const STUNDE = 3600
export const MINUTE = 60

/** Mengen wachsen mit "Einheiten je Stunde", gespeichert werden Teile: so bleibt jede Rechnung ganzzahlig. */
export const TEILE = STUNDE

/** Tempo der Arbeitsorte in Promille, 1000 = eine Sekunde Arbeit je Spielsekunde. */
export const VOLLES_TEMPO = 1000

export function arbeitsteile(minuten: number): number {
  return minuten * MINUTE * VOLLES_TEMPO
}

export const GROESSE_MAX = 5
/** Radius je Größe; Oberfläche wächst mit r², Volumen mit r³. */
const RADIUS: readonly number[] = [10, 12, 14, 16, 18]

export function radius(groesse: number): number {
  return RADIUS[groesse - 1] ?? RADIUS[RADIUS.length - 1]!
}
export function plaetzeMembran(groesse: number): number {
  return Math.floor((6 * radius(groesse) ** 2) / 100)
}
export function plaetzeInnen(groesse: number): number {
  return Math.floor((10 * radius(groesse) ** 3) / 1000)
}
export function grundbedarf(groesse: number): number {
  return Math.floor((300 * radius(groesse) ** 3) / 1000)
}
export function fassungsvermoegen(groesse: number): number {
  return Math.floor((500 * radius(groesse) ** 3) / 1000)
}

export const MEMBRAN_BAUTEILE: readonly Bauteil[] = ['glucosetransporter', 'aminotransporter', 'fettrezeptor']
export const INNERE_BAUTEILE: readonly Bauteil[] = ['mitochondrium', 'ribosom', 'er', 'golgi', 'lysosom']

/** Aufnahme je Bauteil und Stunde. */
export const AUFNAHME: Record<Vorrat, { bauteil: Bauteil; menge: number }> = {
  glucose: { bauteil: 'glucosetransporter', menge: 40 },
  aminosaeuren: { bauteil: 'aminotransporter', menge: 60 },
  fettsaeuren: { bauteil: 'fettrezeptor', menge: 50 },
}

export const ENERGIE = {
  /** ATP je Glucose-Molekül: Zellatmung mit Sauerstoff gegen Gärung. */
  atpJeGlucoseAtmung: 30,
  atpJeGlucoseGaerung: 2,
  atpJeMitochondrium: 900,
  atpGaerungHoechstens: 300,
  saeureJeStunde: 20,
  saeureAbbauJeStunde: 12,
  saeureGrenze: 60,
  saeureMax: 100,
  tempoBeiSaeure: 650,
} as const

/** ATP-Verbrauch je Stunde, solange am Arbeitsort etwas läuft. */
export const VERBRAUCH: Record<Station, number> = { zellkern: 150, ribosomen: 180, er: 90, golgi: 90 }
export const VERBRAUCH_REPLIKATION = 600
export const VERBRAUCH_LYSOSOM = 60

export const ZUSTAND_MAX = 100
export const ZUSTAND = {
  erholungJeStunde: 6,
  mangelJeStunde: 14,
  /** Schaden je Stunde und Virus-RNA, in Hundertsteln. */
  schadenJeRna: 40,
  teilungAb: 50,
} as const

export interface Schritt {
  ort: Station
  minuten: number
}
export interface BauplanWerte {
  kosten: Partial<Record<Vorrat, number>>
  route: readonly Schritt[]
}

const proteinFuerMembran: readonly Schritt[] = [
  { ort: 'zellkern', minuten: 10 },
  { ort: 'ribosomen', minuten: 60 },
  { ort: 'er', minuten: 20 },
  { ort: 'golgi', minuten: 20 },
]

export const BAUPLAENE: Record<Bauplan, BauplanWerte> = {
  glucosetransporter: { kosten: { aminosaeuren: 40, fettsaeuren: 10 }, route: proteinFuerMembran },
  aminotransporter: { kosten: { aminosaeuren: 40, fettsaeuren: 10 }, route: proteinFuerMembran },
  fettrezeptor: { kosten: { aminosaeuren: 50, fettsaeuren: 10 }, route: proteinFuerMembran },
  ribosom: {
    kosten: { aminosaeuren: 60 },
    route: [
      { ort: 'zellkern', minuten: 20 },
      { ort: 'ribosomen', minuten: 70 },
    ],
  },
  mitochondrium: {
    kosten: { aminosaeuren: 70, fettsaeuren: 40 },
    route: [
      { ort: 'zellkern', minuten: 15 },
      { ort: 'ribosomen', minuten: 90 },
    ],
  },
  er: {
    kosten: { aminosaeuren: 50, fettsaeuren: 60 },
    route: [
      { ort: 'zellkern', minuten: 10 },
      { ort: 'ribosomen', minuten: 60 },
      { ort: 'er', minuten: 30 },
    ],
  },
  golgi: {
    kosten: { aminosaeuren: 50, fettsaeuren: 60 },
    route: [
      { ort: 'zellkern', minuten: 10 },
      { ort: 'ribosomen', minuten: 60 },
      { ort: 'er', minuten: 30 },
    ],
  },
  lysosom: {
    kosten: { aminosaeuren: 80, fettsaeuren: 50 },
    route: [
      { ort: 'zellkern', minuten: 10 },
      { ort: 'ribosomen', minuten: 70 },
      { ort: 'er', minuten: 25 },
      { ort: 'golgi', minuten: 25 },
    ],
  },
  membran: {
    kosten: { fettsaeuren: 100 },
    route: [
      { ort: 'er', minuten: 60 },
      { ort: 'golgi', minuten: 50 },
    ],
  },
  interferon: {
    kosten: { aminosaeuren: 40 },
    route: [
      { ort: 'zellkern', minuten: 8 },
      { ort: 'ribosomen', minuten: 40 },
      { ort: 'er', minuten: 12 },
      { ort: 'golgi', minuten: 12 },
    ],
  },
  replikation: { kosten: { glucose: 150, aminosaeuren: 150 }, route: [{ ort: 'zellkern', minuten: 300 }] },
  teilung: { kosten: { glucose: 100, fettsaeuren: 100 }, route: [{ ort: 'zellkern', minuten: 60 }] },
}

/** Jede weitere Vergrößerung braucht mehr Membran. */
export function kostenfaktor(plan: Bauplan, groesse: number): number {
  return plan === 'membran' ? groesse : 1
}

export const AUFTRAEGE_HOECHSTENS = 6
/** Anteil der Kosten, den das Recycling bei einem begonnenen Auftrag zurückgibt, in Prozent. */
export const RECYCLING_PROZENT = 50
export const TEILUNG_AB_GROESSE = 4

export const VIRUS = {
  ersteWelle: 4 * STUNDE,
  wellenAbstand: 5 * STUNDE,
  ersteAnzahl: 4,
  mehrJeWelle: 3,
  welleHoechstens: 16,
  andockenAlle: 30 * MINUTE,
  generationAlle: 40 * MINUTE,
  /** Chance je Virus und Andockzeitpunkt, je offenem Fettrezeptor, in Promille. */
  eintrittJeRezeptor: 90,
  eintrittHoechstens: 600,
  /** Chance je Virus und Andockzeitpunkt, vom Schleim weggespült zu werden, in Promille. */
  weggespuelt: 180,
  rnaJeEintritt: 3,
  erkanntAb: 6,
  /** Zuwachs je Generation in Promille des Bestands. */
  zuwachs: 600,
  zuwachsBeiDrosselung: 250,
  interferonFaktor: 350,
  abbauInterferon: 120,
  abbauJeLysosom: 2,
  /** So viele RNA-Kopien belegen die Ribosomen zur Hälfte. */
  halbeRibosomen: 30,
  freisetzungAb: 24,
  rnaJeFreisetzung: 12,
  rnaHoechstens: 400,
  interferonDauer: 8 * STUNDE,
  /** So lange vor dem Ende sorgt der Alarmplan für Nachschub, solange noch Viren in der Zelle sind. */
  interferonNachschub: 2 * STUNDE,
  ansteckungGesund: 500,
  ansteckungGewarnt: 80,
} as const

export const NACHBARN = 8

/** Eigene Proteinherstellung läuft bei Drosselung nur noch mit diesem Tempo, in Promille. */
export const TEMPO_DROSSELUNG = 350
