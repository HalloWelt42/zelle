import type { Spielstand } from './typen.ts'
import { NACHBARN, TEILE, VIRUS, ZUSTAND_MAX } from './werte.ts'

export const FASSUNG = 1

/** Ohne Viren bleibt es ruhig, bis der Befehl virenKommen sie ruft. */
export function neuesSpiel(saat: number, mitViren = true): Spielstand {
  return {
    fassung: FASSUNG,
    stand: 0,
    wuerfel: saat >>> 0,
    vorraete: { glucose: 200 * TEILE, aminosaeuren: 200 * TEILE, fettsaeuren: 120 * TEILE },
    bauteile: {
      mitochondrium: 1, ribosom: 3, er: 1, golgi: 1, lysosom: 1,
      glucosetransporter: 1, aminotransporter: 1, fettrezeptor: 1,
    },
    groesse: 1,
    dnaVerdoppelt: false,
    auftraege: [],
    naechsteAuftragId: 1,
    schalter: { gaerung: false, rezeptorenEingezogen: false, drosselung: false, alarmplan: false },
    zustand: ZUSTAND_MAX * TEILE,
    saeure: 0,
    virenAussen: 0,
    virusRna: 0,
    befallErkannt: false,
    interferonBis: 0,
    nachbarn: Array.from({ length: NACHBARN }, () => 'gesund' as const),
    ereignisse: mitViren ? [{ faellig: VIRUS.ersteWelle, art: 'welle', nummer: 0 }] : [],
    meldungen: [],
    naechsteMeldung: 1,
    ausgang: null,
  }
}
