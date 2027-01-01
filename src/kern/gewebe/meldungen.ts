import type { GewebeMeldung, GewebeMeldungArt, Gewebestand } from './typen.ts'

const MELDUNGEN_HOECHSTENS = 60

export function melden(s: Gewebestand, art: GewebeMeldungArt, dazu: Pick<GewebeMeldung, 'platz' | 'plan' | 'erreger'> = {}): void {
  s.meldungen.push({ nummer: s.naechsteMeldung++, zeit: s.stand, art, ...dazu })
  if (s.meldungen.length > MELDUNGEN_HOECHSTENS) s.meldungen.splice(0, s.meldungen.length - MELDUNGEN_HOECHSTENS)
}
