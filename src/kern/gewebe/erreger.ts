import { STUNDE, TEILE } from '../werte.ts'
import { wuerfeln } from '../zufall.ts'
import { PLAETZE, entfernung } from './karte.ts'
import { fresskraft, gedaechtnisschutz, gewebelage, herdAuf, schutz, wegzeit, zelleAuf, zuHause, type Gewebelage } from './lage.ts'
import { melden } from './meldungen.ts'
import type { ErregerArt, Gewebestand, Herd, Koerperzelle } from './typen.ts'
import { EIGENABWEHR_JE_LYSOSOM, ERREGER, FRESSZELLE, GENERATION, IMMUN_DAUER, WELLEN, WIRKUNG } from './werte.ts'

/** Ausbreitung und Abwehr der Erreger. Jede Funktion verändert den übergebenen Stand. */

function wurf(s: Gewebestand): number {
  const w = wuerfeln(s.wuerfel)
  s.wuerfel = w.zustand
  return w.promille
}

const istImmun = (s: Gewebestand, platz: number): boolean => (s.immun[platz] ?? 0) > s.stand

export function herdSetzen(s: Gewebestand, platz: number, art: ErregerArt, last: number): void {
  if (herdAuf(s, platz)) return
  s.herde.push({ platz, art, last, generation: 0, naechste: s.stand + GENERATION })
  const eigen = zelleAuf(s, platz) !== undefined
  melden(s, eigen ? 'befallen' : 'herd', { platz, erreger: art })
}

/** Zieht die nächste Generation eines Herds: Wachstum gegen Abwehr, dann Ansteckung der Nachbarplätze. */
export function generation(s: Gewebestand, h: Herd): void {
  const werte = ERREGER[h.art]
  const lage = gewebelage(s)
  const { zuwachs, abwehr } = bilanz(s, lage, h)
  h.last = Math.min(werte.hoechstens, h.last + zuwachs - abwehr)
  h.generation++
  h.naechste = s.stand + GENERATION
  if (h.last <= 0) return besiegt(s, h, true)
  if (h.generation >= werte.lebensdauer && !zelleAuf(s, h.platz)) return besiegt(s, h, false)
  if (h.last < werte.steckAnAb) return
  for (const n of PLAETZE[h.platz]!.nachbarn) {
    if (herdAuf(s, n) || istImmun(s, n)) continue
    const chance = Math.floor((werte.ansteckung * (1000 - schutz(s, lage, n, h.art)) * (1000 - gedaechtnisschutz(s, h.art))) / 1_000_000)
    if (wurf(s) < chance) herdSetzen(s, n, h.art, Math.ceil(werte.steckAnAb / 4))
  }
}

/** Was die nächste Generation bringt, für Ablauf und Anzeige gleich gerechnet. */
export function bilanz(s: Gewebestand, lage: Gewebelage, h: Herd): { zuwachs: number; abwehr: number } {
  const zuwachs = Math.ceil((h.last * ERREGER[h.art].wachstum * (1000 - gedaechtnisschutz(s, h.art))) / 1_000_000)
  const eigen = zelleAuf(s, h.platz)
  const fresser = s.zellen.filter((z) => (z.einsatz?.weg === 'dort' && z.einsatz.ziel === h.platz) || (z.platz === h.platz && z.beruf === 'fresszelle' && zuHause(z)))
  const abwehr = fresser.reduce((n, z) => n + fresskraft(lage.zellen.get(z.platz)!), 0) + (eigen ? eigen.bauteile.lysosom * EIGENABWEHR_JE_LYSOSOM : 0)
  return { zuwachs, abwehr }
}

/** Nur wer abgewehrt hat, bildet Gedächtniszellen. Ein ausgebrannter Herd hinterlässt bloß geschütztes Gewebe. */
function besiegt(s: Gewebestand, h: Herd, abgewehrt: boolean): void {
  s.herde = s.herde.filter((x) => x !== h)
  s.immun[h.platz] = s.stand + IMMUN_DAUER
  if (abgewehrt) {
    s.gedaechtnis[h.art]++
    melden(s, 'besiegt', { platz: h.platz, erreger: h.art })
  }
  for (const z of s.zellen) if (z.einsatz && z.einsatz.weg !== 'zurueck' && z.einsatz.ziel === h.platz) heimschicken(s, z)
}

export function heimschicken(s: Gewebestand, z: Koerperzelle): void {
  const e = z.einsatz
  if (!e || e.weg === 'zurueck') return
  // Wer noch unterwegs ist, hat nur den schon gelaufenen Weg zurück.
  const dauer = e.weg === 'hin' ? s.stand - e.beginn : wegzeit(gewebelage(s), e.ziel, z.platz)
  z.einsatz = { ziel: e.ziel, weg: 'zurueck', beginn: s.stand, ankunft: s.stand + Math.max(1, dauer) }
}

export function losschicken(s: Gewebestand, z: Koerperzelle, ziel: number): void {
  z.einsatz = { ziel, weg: 'hin', beginn: s.stand, ankunft: s.stand + wegzeit(gewebelage(s), z.platz, ziel) }
}

export const einsatzbereit = (z: Koerperzelle): boolean => z.beruf === 'fresszelle' && zuHause(z) && z.zustand >= (FRESSZELLE.rueckzugUnter + 20) * TEILE

/** Nervenzellen schicken Fresszellen von selbst los, aber nur so weit, wie ihr Netz reicht. */
export function patrouillieren(s: Gewebestand): void {
  if (!s.patrouille || s.herde.length === 0) return
  const lage = gewebelage(s)
  const nerven = s.zellen.filter((z) => z.beruf === 'nervenzelle')
  if (nerven.length === 0) return
  const weite = WIRKUNG.patrouilleGrundweite + Math.floor(lage.nerven / 2000)
  for (const z of s.zellen.filter(einsatzbereit)) {
    if (herdAuf(s, z.platz)) continue
    const ziel = s.herde
      .filter((h) => nerven.some((n) => entfernung(n.platz, h.platz) <= weite))
      .map((h) => ({ h, unterwegs: s.zellen.filter((x) => x.einsatz?.ziel === h.platz && x.einsatz.weg !== 'zurueck').length }))
      .sort((a, b) => a.unterwegs - b.unterwegs || entfernung(z.platz, a.h.platz) - entfernung(z.platz, b.h.platz) || a.h.platz - b.h.platz)[0]
    if (ziel) losschicken(s, z, ziel.h.platz)
  }
}

/**
 * Erreger kommen von außen oder über das Blut. Ist dort kein Platz mehr frei,
 * trifft es die eigene Zelle am Rand, die am schlechtesten geschützt ist.
 */
function eintrittsort(s: Gewebestand, art: ErregerArt): number | null {
  const offen = PLAETZE.filter((p) => (p.rand || p.blutgefaess) && !herdAuf(s, p.nummer) && !istImmun(s, p.nummer)).map((p) => p.nummer)
  const frei = offen.filter((p) => !zelleAuf(s, p))
  const auswahl = frei.length > 0 ? frei : schwaechste(s, offen, art)
  return auswahl.length === 0 ? null : auswahl[wurf(s) % auswahl.length]!
}

function schwaechste(s: Gewebestand, plaetze: readonly number[], art: ErregerArt): readonly number[] {
  const lage = gewebelage(s)
  const werte = plaetze.map((p) => schutz(s, lage, p, art))
  const geringster = Math.min(...werte)
  return plaetze.filter((_, i) => werte[i] === geringster)
}

const artDerWelle = (nummer: number): ErregerArt => (nummer % 3 === 2 ? 'bakterium' : 'virus')

export function welle(s: Gewebestand): void {
  const art = artDerWelle(s.welle)
  const herde = 1 + Math.floor(s.welle / WELLEN.herdeMehrAlle)
  for (let i = 0; i < herde; i++) {
    const ort = eintrittsort(s, art)
    if (ort !== null) herdSetzen(s, ort, art, WELLEN.last + WELLEN.mehrJeWelle * s.welle)
  }
  s.welle++
  s.naechsteWelle = s.stand + WELLEN.abstand
}

export function grosseWelle(s: Gewebestand): void {
  s.grosseWelleDa = true
  // Bis sie vorbei ist, kommt nichts anderes dazwischen.
  s.naechsteWelle = s.stand + WELLEN.abstand * 3
  melden(s, 'grosseWelle')
  for (let i = 0; i < WELLEN.grosseHerde; i++) {
    const art = i % 2 ? 'bakterium' : 'virus'
    const ort = eintrittsort(s, art)
    if (ort !== null) herdSetzen(s, ort, art, WELLEN.grosseLast)
  }
}

/** So lange haben die Spieler Zeit, alle Herde der großen Welle zu besiegen. */
export const GROSSE_WELLE_DAUER = 72 * STUNDE
