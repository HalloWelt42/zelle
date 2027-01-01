import type { Bauteil, Vorrat } from '../typen.ts'

/** Datenmodell des Gewebes. Wie in der Zelle: ganze Spielsekunden, Mengen in Teilen, keine Zufallsquelle außer dem Würfel. */

export type Beruf = 'stammzelle' | 'fresszelle' | 'schleimhautzelle' | 'druesenzelle' | 'muskelzelle' | 'nervenzelle'
export type Spezialberuf = Exclude<Beruf, 'stammzelle'>

export type ErregerArt = 'virus' | 'bakterium'

export type Zellplan = Bauteil | 'membran' | 'teilung' | Spezialberuf

export interface Zellauftrag {
  plan: Zellplan
  /** Beginn und Ende stehen fest, sobald der Auftrag an der Reihe ist. Wer wartet, hat beides auf 0. */
  beginn: number
  fertig: number
  /** Was der Auftrag gekostet hat, für die Rückgabe. */
  bezahlt: { vorrat: Vorrat; menge: number }[]
  /** Nur bei der Teilung: wohin die Tochterzelle kommt. */
  ziel?: number
}

/** Eine Fresszelle unterwegs. Ihr Platz im Gewebe bleibt ihr erhalten. */
export interface Einsatz {
  ziel: number
  weg: 'hin' | 'dort' | 'zurueck'
  beginn: number
  /** Ankunft am Ziel oder wieder zu Hause, vor Ort 0. */
  ankunft: number
}

export interface Koerperzelle {
  /** Jeder Platz trägt höchstens eine Zelle, darum ist er zugleich ihre Kennung. */
  platz: number
  beruf: Beruf
  groesse: number
  bauteile: Record<Bauteil, number>
  zustand: number
  auftraege: Zellauftrag[]
  einsatz: Einsatz | null
}

export interface Herd {
  platz: number
  art: ErregerArt
  /** Menge der Erreger. */
  last: number
  generation: number
  naechste: number
}

export type GewebeMeldungArt =
  | 'gebaut' | 'geteilt' | 'beruf' | 'gewachsen' | 'herd' | 'befallen' | 'besiegt' | 'zelleVerloren' | 'angekommen'
  | 'rueckzug' | 'nachschub' | 'gewebe' | 'ziel' | 'grosseWelle' | 'ueberstanden' | 'verloren'

export interface GewebeMeldung {
  nummer: number
  zeit: number
  art: GewebeMeldungArt
  platz?: number
  plan?: Zellplan
  erreger?: ErregerArt
}

export type Gewebeausgang = 'ueberstanden' | 'verloren'

export interface Gewebestand {
  fassung: number
  stand: number
  wuerfel: number
  vorraete: Record<Vorrat, number>
  zellen: Koerperzelle[]
  herde: Herd[]
  /** Bis wann ein Platz nach einer Infektion geschützt ist. */
  immun: Record<number, number>
  /** Abgewehrte Herde je Art: Gedächtniszellen erkennen den Erreger wieder. */
  gedaechtnis: Record<ErregerArt, number>
  welle: number
  /** 0 heißt: noch keine Welle geplant. */
  naechsteWelle: number
  grosseWelle: number
  grosseWelleDa: boolean
  /** Ankunft einer neuen Stammzelle aus dem Knochenmark, wenn keine mehr da ist. */
  nachschub: number
  patrouille: boolean
  /** Index des nächsten offenen Ziels. */
  ziel: number
  meldungen: GewebeMeldung[]
  naechsteMeldung: number
  ausgang: Gewebeausgang | null
}
