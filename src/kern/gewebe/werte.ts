import type { Bauteil, Vorrat } from '../typen.ts'
import { STUNDE } from '../werte.ts'
import type { Beruf, ErregerArt, Spezialberuf } from './typen.ts'

/** Alle Zahlen des Gewebes. Wer hier etwas ändert, lässt danach `npm run simulation` laufen. */

/** Der Zellbestandteil, auf den es im jeweiligen Beruf ankommt. */
export const KERNTEIL: Record<Beruf, Bauteil> = {
  stammzelle: 'ribosom',
  fresszelle: 'lysosom',
  schleimhautzelle: 'golgi',
  druesenzelle: 'er',
  muskelzelle: 'mitochondrium',
  nervenzelle: 'ribosom',
}

export const SPEZIALBERUFE: readonly Spezialberuf[] = ['fresszelle', 'schleimhautzelle', 'druesenzelle', 'muskelzelle', 'nervenzelle']

/** Diese Berufe bilden ein Gewebe. Fresszellen wandern und gehören zu keinem. */
export const GEWEBEBERUFE: readonly Beruf[] = ['schleimhautzelle', 'druesenzelle', 'muskelzelle', 'nervenzelle']
export const GEWEBE_AB = 3

export const TOCHTERZELLE: Record<Bauteil, number> = {
  mitochondrium: 1, ribosom: 2, er: 1, golgi: 1, lysosom: 1, glucosetransporter: 1, aminotransporter: 1, fettrezeptor: 1,
}
export const ZELLGROESSE_MAX = 3

export const ENERGIE_JE_BAUTEIL = 100
/** Schlechter als das läuft eine Zelle auch ohne Glucose nicht, in Promille. */
export const VERSORGUNG_MINDESTENS = 250

export const WIRKUNG = {
  /** Promille, um die ein Gewebe jede seiner Zellen verbessert. */
  gewebe: 500,
  /** Je Leistungspunkt, in Promille. */
  botenstoff: 90,
  botenstoffHoechstens: 600,
  durchblutung: 70,
  durchblutungHoechstens: 800,
  schleim: 160,
  schleimHoechstens: 850,
  tempoDerFresszellen: 200,
  /** So viele Stunden früher sieht man eine Welle je Leistungspunkt der Nervenzellen. */
  warnungStunden: 3,
  patrouilleGrundweite: 3,
} as const

/**
 * Nährstoffe wandern nur kurze Strecken von selbst durchs Gewebe. Je weiter weg vom Blutgefäß, desto weniger kommt an.
 * Index ist der Abstand in Plätzen, 1 liegt direkt daran. Angaben in Promille.
 */
export const DIFFUSION: readonly number[] = [1500, 1500, 1000, 700, 450]

export const LAGER = { grund: 400, jeZelle: 160 } as const

export const TEILUNG = {
  minuten: 600,
  grund: { glucose: 60, aminosaeuren: 90, fettsaeuren: 90 } satisfies Record<Vorrat, number>,
  jeZelle: { glucose: 12, aminosaeuren: 55, fettsaeuren: 55 } satisfies Record<Vorrat, number>,
} as const

export const DIFFERENZIERUNG = { minuten: 150, kosten: { aminosaeuren: 60, fettsaeuren: 40 } } as const

/** Aufschlag je schon vorhandenem gleichen Zellbestandteil, in Prozent. */
export const AUFSCHLAG_PROZENT = 35
export const WARTESCHLANGE = 3

export const HEILUNG_JE_STUNDE = 5
export const HUNGER_JE_STUNDE = 3

export const FRESSZELLE = {
  wegMinuten: 40,
  /** Abwehr je Leistungspunkt und Generation. */
  kraft: 4,
  rueckzugUnter: 30,
  /** Schaden je Stunde, in Promille der Erregermenge. */
  schaden: 60,
} as const
/** Auch ruhende Lysosomen wehren sich in der eigenen Zelle. */
export const EIGENABWEHR_JE_LYSOSOM = 1

interface ErregerWerte {
  wachstum: number
  hoechstens: number
  steckAnAb: number
  /** Chance je Nachbarplatz und Generation, in Promille. */
  ansteckung: number
  /** Schaden je Stunde an der befallenen Zelle, in Promille der Menge. */
  schaden: number
  /** Giftstoffe schaden auch Nachbarzellen, in Promille der Menge. */
  gift: number
  /** Nach so vielen Generationen ist ein Herd im fremden Gewebe ausgebrannt. */
  lebensdauer: number
}

export const ERREGER: Record<ErregerArt, ErregerWerte> = {
  virus: { wachstum: 220, hoechstens: 90, steckAnAb: 20, ansteckung: 24, schaden: 130, gift: 0, lebensdauer: 48 },
  bakterium: { wachstum: 260, hoechstens: 110, steckAnAb: 50, ansteckung: 14, schaden: 70, gift: 25, lebensdauer: 90 },
}
export const GENERATION = STUNDE
export const IMMUN_DAUER = 72 * STUNDE
/** Interferon aus einer befallenen eigenen Zelle warnt ihre Nachbarn vor Viren, in Promille. */
export const INTERFERON_SCHUTZ = 500
export const GEDAECHTNIS = { jeSieg: 60, hoechstens: 600 } as const

export const WELLEN = {
  abstand: 24 * STUNDE,
  /** So lange nach dem ersten gelernten Herd kommt die erste echte Welle. */
  erste: 20 * STUNDE,
  last: 8,
  mehrJeWelle: 4,
  /** Jede wievielte Welle bringt einen Herd mehr. */
  herdeMehrAlle: 3,
  grosse: 240 * STUNDE,
  grosseHerde: 6,
  grosseLast: 50,
} as const

export const KNOCHENMARK = 12 * STUNDE
/** Lohn für ein Ziel, in Einheiten je Vorrat. */
export const ZIELLOHN = 120
