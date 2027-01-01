import type { Vorrat } from '../typen.ts'
import { TEILE, ZUSTAND_MAX } from '../werte.ts'
import { beginnen, istBauteil, istBeruf, platzFrei, grenztAn } from './auftraege.ts'
import { GROSSE_WELLE_DAUER, generation, grosseWelle, heimschicken, patrouillieren, welle } from './erreger.ts'
import { PLAETZE } from './karte.ts'
import { gewebe, gewebelage, herdAuf, type Gewebelage } from './lage.ts'
import { melden } from './meldungen.ts'
import { tochterzelle } from './start.ts'
import type { Gewebestand, Koerperzelle, Zellauftrag } from './typen.ts'
import { FRESSZELLE, KERNTEIL, KNOCHENMARK, ZIELLOHN } from './werte.ts'
import { ZIELE } from './ziele.ts'

/** Fortschritt des Gewebes ohne Takt: von Haltepunkt zu Haltepunkt, dazwischen laufen alle Größen linear. */

const VORRAETE: readonly Vorrat[] = ['glucose', 'aminosaeuren', 'fettsaeuren']

const sekundenBis = (wert: number, rate: number, ziel: number): number =>
  rate === 0 || ziel === wert || Math.sign(ziel - wert) !== Math.sign(rate) ? Infinity : Math.ceil((ziel - wert) / rate)

function naechsterHaltepunkt(s: Gewebestand, lage: Gewebelage): number {
  const zeiten: number[] = [...s.herde.map((h) => h.naechste)]
  if (s.naechsteWelle > 0) zeiten.push(s.naechsteWelle)
  if (s.grosseWelle > 0) zeiten.push(s.grosseWelleDa ? s.grosseWelle + GROSSE_WELLE_DAUER : s.grosseWelle)
  if (s.nachschub > 0) zeiten.push(s.nachschub)
  for (const v of VORRAETE) zeiten.push(s.stand + sekundenBis(s.vorraete[v], lage.vorraete[v], lage.vorraete[v] < 0 ? 0 : lage.lager * TEILE))
  for (const z of s.zellen) {
    if (z.auftraege[0]) zeiten.push(z.auftraege[0].fertig)
    if (z.einsatz && z.einsatz.weg !== 'dort') zeiten.push(z.einsatz.ankunft)
    const rate = lage.zellen.get(z.platz)!.zustandJeStunde
    zeiten.push(s.stand + sekundenBis(z.zustand, rate, rate < 0 ? 0 : ZUSTAND_MAX * TEILE))
    if (z.einsatz?.weg === 'dort') zeiten.push(s.stand + sekundenBis(z.zustand, rate, FRESSZELLE.rueckzugUnter * TEILE))
  }
  return Math.min(...zeiten.filter((t) => t > s.stand))
}

function linearWeiter(s: Gewebestand, lage: Gewebelage, sekunden: number): void {
  for (const v of VORRAETE) {
    const neu = s.vorraete[v] + lage.vorraete[v] * sekunden
    s.vorraete[v] = lage.vorraete[v] > 0 ? Math.min(neu, Math.max(s.vorraete[v], lage.lager * TEILE)) : Math.max(0, neu)
  }
  for (const z of s.zellen) z.zustand = Math.min(ZUSTAND_MAX * TEILE, Math.max(0, z.zustand + lage.zellen.get(z.platz)!.zustandJeStunde * sekunden))
  s.stand += sekunden
}

function auftragFertig(s: Gewebestand, z: Koerperzelle, a: Zellauftrag): void {
  const vorher = gewebe(s).length
  const { plan } = a
  if (istBauteil(plan)) {
    z.bauteile[plan]++
    melden(s, 'gebaut', { platz: z.platz, plan })
  } else if (istBeruf(plan)) {
    z.beruf = plan
    z.bauteile[KERNTEIL[plan]]++
    melden(s, 'beruf', { platz: z.platz, plan })
    if (gewebe(s).length > vorher) melden(s, 'gewebe', { platz: z.platz, plan })
  } else if (plan === 'membran') {
    z.groesse++
    melden(s, 'gewachsen', { platz: z.platz })
  } else {
    // Ist der Platz inzwischen befallen, sucht sich die Tochterzelle den nächsten freien.
    const ziel = herdAuf(s, a.ziel!) ? freierNachbarplatz(s) : a.ziel!
    if (ziel === null) return
    s.zellen.push(tochterzelle(ziel))
    melden(s, 'geteilt', { platz: ziel })
  }
}

const freierNachbarplatz = (s: Gewebestand): number | null =>
  PLAETZE.find((p) => platzFrei(s, p.nummer) && (grenztAn(s, p.nummer) || s.zellen.length === 0))?.nummer ?? null

function auftraegeAbschliessen(s: Gewebestand): void {
  for (const z of [...s.zellen]) {
    while (z.auftraege[0] && z.auftraege[0].fertig > 0 && z.auftraege[0].fertig <= s.stand) {
      const a = z.auftraege.shift()!
      auftragFertig(s, z, a)
      beginnen(s, z)
    }
  }
}

function einsaetzeFuehren(s: Gewebestand): void {
  for (const z of s.zellen) {
    const e = z.einsatz
    if (!e) continue
    if (e.weg === 'dort') {
      if (z.zustand <= FRESSZELLE.rueckzugUnter * TEILE) { heimschicken(s, z); melden(s, 'rueckzug', { platz: z.platz }) }
      continue
    }
    if (e.ankunft > s.stand) continue
    if (e.weg === 'zurueck') { z.einsatz = null; continue }
    if (herdAuf(s, e.ziel)) { z.einsatz = { ziel: e.ziel, weg: 'dort', beginn: s.stand, ankunft: 0 }; melden(s, 'angekommen', { platz: e.ziel }) }
    else heimschicken(s, z)
  }
}

function verlustePruefen(s: Gewebestand): void {
  for (const z of s.zellen.filter((x) => x.zustand <= 0)) melden(s, 'zelleVerloren', { platz: z.platz })
  s.zellen = s.zellen.filter((z) => z.zustand > 0)
  if (s.zellen.length === 0) { s.ausgang = 'verloren'; melden(s, 'verloren'); return }
  const hatStammzelle = s.zellen.some((z) => z.beruf === 'stammzelle')
  if (hatStammzelle) { s.nachschub = 0; return }
  if (s.nachschub === 0) { s.nachschub = s.stand + KNOCHENMARK; return }
  if (s.nachschub > s.stand) return
  const ziel = freierNachbarplatz(s)
  s.nachschub = 0
  if (ziel === null) return
  s.zellen.push(tochterzelle(ziel))
  melden(s, 'nachschub', { platz: ziel })
}

function wellenPruefen(s: Gewebestand): void {
  if (s.grosseWelle > 0 && !s.grosseWelleDa && s.grosseWelle <= s.stand) return grosseWelle(s)
  if (s.naechsteWelle > 0 && s.naechsteWelle <= s.stand) welle(s)
  if (!s.grosseWelleDa || s.ausgang !== null) return
  if (s.herde.length === 0) { s.ausgang = 'ueberstanden'; melden(s, 'ueberstanden') }
  else if (s.stand >= s.grosseWelle + GROSSE_WELLE_DAUER) { s.ausgang = 'verloren'; melden(s, 'verloren') }
}

/** Erledigte Ziele werden belohnt, immer nur das nächste in der Reihe. */
export function zielePruefen(s: Gewebestand): void {
  while (ZIELE[s.ziel] && ZIELE[s.ziel]!.stand(s) >= ZIELE[s.ziel]!.soll) {
    for (const v of VORRAETE) s.vorraete[v] += ZIELLOHN * TEILE
    s.ziel++
    melden(s, 'ziel')
  }
}

function faelligesAbwickeln(s: Gewebestand): void {
  auftraegeAbschliessen(s)
  einsaetzeFuehren(s)
  for (const h of [...s.herde].sort((a, b) => a.platz - b.platz)) if (h.naechste <= s.stand && s.herde.includes(h)) generation(s, h)
  verlustePruefen(s)
  if (s.ausgang === 'verloren') return
  wellenPruefen(s)
  patrouillieren(s)
  zielePruefen(s)
}

/** Rechnet den Stand bis zur angegebenen Spielsekunde fort. Verändert den übergebenen Stand nicht. */
export function gewebeFortschreiben(alt: Gewebestand, bis: number): Gewebestand {
  const s = structuredClone(alt)
  while (s.ausgang !== 'verloren' && s.stand < bis) {
    const lage = gewebelage(s)
    const halt = naechsterHaltepunkt(s, lage)
    const ziel = Math.min(bis, halt)
    linearWeiter(s, lage, ziel - s.stand)
    // Zwischen zwei Haltepunkten ist nie etwas fällig, darum bleibt das Ergebnis vom Nachsehen unabhängig.
    if (ziel === halt) faelligesAbwickeln(s)
  }
  return s
}
