import type { Meldung, MeldungArt, Spielstand } from './typen.ts'

const MELDUNGEN_HOECHSTENS = 60

export function melden(s: Spielstand, art: MeldungArt, dazu: Pick<Meldung, 'plan' | 'anzahl'> = {}): void {
  s.meldungen.push({ nummer: s.naechsteMeldung++, zeit: s.stand, art, ...dazu })
  if (s.meldungen.length > MELDUNGEN_HOECHSTENS) s.meldungen.splice(0, s.meldungen.length - MELDUNGEN_HOECHSTENS)
}
