import type { Auftrag, Ausgang, Ereignis, Spielstand, Station } from './typen.ts'
import { melden } from './meldungen.ts'
import { STATIONEN, raten, schlange, type Raten } from './raten.ts'
import { interferonEndet, interferonWirkt, virenDockenAn, virusVermehrtSich, welleTrifftEin } from './virus.ts'
import { BAUPLAENE, ENERGIE, TEILE, ZUSTAND_MAX, arbeitsteile, fassungsvermoegen } from './werte.ts'

/**
 * Fortschritt ohne Takt: zwischen zwei Haltepunkten laufen alle Größen linear. Gesucht wird der
 * nächste Haltepunkt (Vorrat leer oder voll, Auftrag fertig, Ereignis fällig), bis dorthin wird in
 * einem Schritt gerechnet. Ob man oft oder selten nachsieht, ändert am Ergebnis nichts.
 */

const RANG: Record<Ereignis['art'], number> = { interferonEnde: 0, generation: 1, andocken: 2, welle: 3 }

function sekundenBis(teile: number, rate: number, ziel: number): number {
  if (rate === 0) return Infinity
  const weg = ziel - teile
  return weg === 0 || Math.sign(weg) !== Math.sign(rate) ? Infinity : Math.ceil(weg / rate)
}

function naechsterHaltepunkt(s: Spielstand, r: Raten): number {
  const abstaende: number[] = s.ereignisse.map((e) => e.faellig - s.stand)
  const voll = fassungsvermoegen(s.groesse) * TEILE
  for (const v of ['glucose', 'aminosaeuren', 'fettsaeuren'] as const) {
    abstaende.push(sekundenBis(s.vorraete[v], r.vorraete[v], r.vorraete[v] < 0 ? 0 : voll))
  }
  abstaende.push(sekundenBis(s.zustand, r.zustand, r.zustand < 0 ? 0 : ZUSTAND_MAX * TEILE))
  abstaende.push(sekundenBis(s.saeure, r.saeure, r.saeure < 0 ? 0 : ENERGIE.saeureMax * TEILE))
  const grenze = ENERGIE.saeureGrenze * TEILE
  // Nach unten ist die Grenze erst mit dem ersten Teil darunter unterschritten.
  abstaende.push(sekundenBis(s.saeure, r.saeure, r.saeure < 0 ? grenze - 1 : grenze))
  for (const ort of STATIONEN) {
    const erster = schlange(s, ort)[0]
    if (erster && r.tempo[ort] > 0) abstaende.push(Math.ceil(erster.rest / r.tempo[ort]))
  }
  return s.stand + Math.max(0, Math.min(...abstaende))
}

function begrenzt(wert: number, rate: number, sekunden: number, hoechstens: number): number {
  const neu = wert + rate * sekunden
  if (rate > 0) return Math.min(neu, Math.max(wert, hoechstens))
  return Math.max(0, neu)
}

function linearWeiter(s: Spielstand, r: Raten, sekunden: number): void {
  if (sekunden <= 0) return
  const voll = fassungsvermoegen(s.groesse) * TEILE
  const warSauer = r.sauer
  for (const v of ['glucose', 'aminosaeuren', 'fettsaeuren'] as const) {
    s.vorraete[v] = begrenzt(s.vorraete[v], r.vorraete[v], sekunden, voll)
  }
  s.zustand = begrenzt(s.zustand, r.zustand, sekunden, ZUSTAND_MAX * TEILE)
  s.saeure = begrenzt(s.saeure, r.saeure, sekunden, ENERGIE.saeureMax * TEILE)
  for (const ort of STATIONEN) {
    const erster = schlange(s, ort)[0]
    if (erster) erster.rest = Math.max(0, erster.rest - r.tempo[ort] * sekunden)
  }
  s.stand += sekunden
  if (!warSauer && s.saeure >= ENERGIE.saeureGrenze * TEILE) melden(s, 'sauer')
}

export function beenden(s: Spielstand, ausgang: Ausgang): void {
  s.ausgang = ausgang
  melden(s, 'ende')
}

function auftragFertig(s: Spielstand, a: Auftrag): void {
  s.auftraege = s.auftraege.filter((x) => x.id !== a.id)
  switch (a.plan) {
    case 'membran':
      s.groesse++
      melden(s, 'membranGewachsen')
      return
    case 'interferon':
      interferonWirkt(s)
      return
    case 'replikation':
      s.dnaVerdoppelt = true
      melden(s, 'dnaVerdoppelt')
      return
    case 'teilung':
      beenden(s, 'geteilt')
      return
    default:
      s.bauteile[a.plan]++
      melden(s, 'gebaut', { plan: a.plan })
  }
}

function stationAbschliessen(s: Spielstand, ort: Station): boolean {
  const erster = schlange(s, ort)[0]
  if (!erster || erster.rest > 0) return false
  const naechster = BAUPLAENE[erster.plan].route[erster.schritt + 1]
  if (!naechster) {
    auftragFertig(s, erster)
    return true
  }
  erster.schritt++
  erster.rest = arbeitsteile(naechster.minuten)
  erster.seit = s.stand
  return true
}

function ereignisAbwickeln(s: Spielstand, e: Ereignis): void {
  s.ereignisse = s.ereignisse.filter((x) => x !== e)
  switch (e.art) {
    case 'welle':
      return welleTrifftEin(s, e.nummer ?? 0)
    case 'andocken':
      return virenDockenAn(s)
    case 'generation':
      return virusVermehrtSich(s)
    case 'interferonEnde':
      return interferonEndet(s)
  }
}

/** Alles, was genau jetzt fällig ist: erst Fertigstellungen, dann Ereignisse nach festem Rang. */
function faelligesAbwickeln(s: Spielstand): void {
  if (s.zustand <= 0) return beenden(s, 'nekrose')
  for (const ort of STATIONEN) {
    while (!s.ausgang && stationAbschliessen(s, ort));
  }
  while (!s.ausgang) {
    const faellig = s.ereignisse
      .filter((e) => e.faellig <= s.stand)
      .sort((a, b) => a.faellig - b.faellig || RANG[a.art] - RANG[b.art])[0]
    if (!faellig) return
    ereignisAbwickeln(s, faellig)
  }
}

/** Rechnet den Stand bis zur angegebenen Spielsekunde fort. Verändert den übergebenen Stand nicht. */
export function fortschreiben(alt: Spielstand, bis: number): Spielstand {
  const s = structuredClone(alt)
  if (s.ausgang) return s
  faelligesAbwickeln(s)
  while (!s.ausgang && s.stand < bis) {
    const r = raten(s)
    linearWeiter(s, r, Math.min(bis, naechsterHaltepunkt(s, r)) - s.stand)
    faelligesAbwickeln(s)
  }
  return s
}
