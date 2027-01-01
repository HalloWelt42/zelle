import type { Spielstand } from '../typen.ts'
import { TEILE, ZUSTAND_MAX } from '../werte.ts'
import { STARTPLATZ, TOCHTERPLATZ } from './karte.ts'
import type { Gewebestand, Koerperzelle } from './typen.ts'
import { TOCHTERZELLE, WELLEN } from './werte.ts'

export const GEWEBE_FASSUNG = 1

export function tochterzelle(platz: number): Koerperzelle {
  return { platz, beruf: 'stammzelle', groesse: 1, bauteile: { ...TOCHTERZELLE }, zustand: ZUSTAND_MAX * TEILE, auftraege: [], einsatz: null }
}

/** Nach der ersten Teilung: zwei gleiche Stammzellen. Wellen kommen erst, wenn der Befehl wellenBeginnen sie ruft. */
export function neuesGewebe(saat: number): Gewebestand {
  return {
    fassung: GEWEBE_FASSUNG,
    stand: 0,
    wuerfel: saat >>> 0,
    vorraete: { glucose: 300 * TEILE, aminosaeuren: 350 * TEILE, fettsaeuren: 350 * TEILE },
    zellen: [tochterzelle(STARTPLATZ), tochterzelle(TOCHTERPLATZ)],
    herde: [],
    immun: {},
    gedaechtnis: { virus: 0, bakterium: 0 },
    welle: 0,
    naechsteWelle: 0,
    grosseWelle: 0,
    grosseWelleDa: false,
    nachschub: 0,
    patrouille: true,
    ziel: 0,
    meldungen: [],
    naechsteMeldung: 1,
    ausgang: null,
  }
}

/** Die Zelle aus der Einführung ist im Gewebe dieselbe Art von Zelle, nur ihr Stand endet mit der Teilung. */
export const darfInsGewebe = (s: Spielstand): boolean => s.ausgang === 'geteilt'
export const ersteWelleNach = (stand: number): { naechsteWelle: number; grosseWelle: number } => ({ naechsteWelle: stand + WELLEN.erste, grosseWelle: stand + WELLEN.grosse })
