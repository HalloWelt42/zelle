/** Datenmodell des Spielstands. Alle Zeiten sind ganze Spielsekunden, alle Mengen ganze Zahlen. */

export type Vorrat = 'glucose' | 'aminosaeuren' | 'fettsaeuren'

/** Bauteile, die Platz im Zellplasma oder in der Zellmembran belegen. */
export type Bauteil =
  | 'mitochondrium'
  | 'ribosom'
  | 'er'
  | 'golgi'
  | 'lysosom'
  | 'glucosetransporter'
  | 'aminotransporter'
  | 'fettrezeptor'

/** Arbeitsorte der Proteinherstellung in der Reihenfolge, in der sie im Körper durchlaufen werden. */
export type Station = 'zellkern' | 'ribosomen' | 'er' | 'golgi'

export type Bauplan = Bauteil | 'membran' | 'interferon' | 'replikation' | 'teilung'

export type Schalter = 'gaerung' | 'rezeptorenEingezogen' | 'drosselung' | 'alarmplan'

export type Ausgang = 'geteilt' | 'apoptose' | 'nekrose'

export type NachbarZustand = 'gesund' | 'gewarnt' | 'infiziert'

export interface Auftrag {
  id: number
  plan: Bauplan
  /** Index in der Route des Bauplans. */
  schritt: number
  /** Verbleibende Arbeit am aktuellen Ort, in Arbeitsteilen (siehe werte.ts). */
  rest: number
  /** Ankunft am aktuellen Ort, bestimmt die Reihenfolge der Warteschlange. */
  seit: number
}

export type EreignisArt = 'welle' | 'andocken' | 'generation' | 'interferonEnde'

export interface Ereignis {
  faellig: number
  art: EreignisArt
  /** Nur bei Wellen: die wievielte. */
  nummer?: number
}

export type MeldungArt =
  | 'gebaut'
  | 'welle'
  | 'eingedrungen'
  | 'erkannt'
  | 'befallVorbei'
  | 'interferonAktiv'
  | 'interferonVorbei'
  | 'nachbarInfiziert'
  | 'membranGewachsen'
  | 'dnaVerdoppelt'
  | 'sauer'
  | 'ende'

export interface Meldung {
  nummer: number
  zeit: number
  art: MeldungArt
  plan?: Bauplan
  anzahl?: number
}

export interface Spielstand {
  fassung: number
  /** Bis hierhin ist der Stand gerechnet. */
  stand: number
  wuerfel: number
  /** Vorräte in Teilen (1 Einheit = TEILE). */
  vorraete: Record<Vorrat, number>
  bauteile: Record<Bauteil, number>
  groesse: number
  dnaVerdoppelt: boolean
  auftraege: Auftrag[]
  naechsteAuftragId: number
  schalter: Record<Schalter, boolean>
  /** Zustand der Zelle in Teilen, 0 bis ZUSTAND_MAX Einheiten. */
  zustand: number
  /** Milchsäure in Teilen. */
  saeure: number
  virenAussen: number
  virusRna: number
  befallErkannt: boolean
  interferonBis: number
  nachbarn: NachbarZustand[]
  ereignisse: Ereignis[]
  meldungen: Meldung[]
  naechsteMeldung: number
  ausgang: Ausgang | null
}
