import { TEILE } from '../werte.ts'
import { beginnen, zellhindernis, zellkosten } from './auftraege.ts'
import { zielePruefen } from './ablauf.ts'
import { einsatzbereit, heimschicken, herdSetzen, losschicken } from './erreger.ts'
import { herdAuf, zelleAuf } from './lage.ts'
import { melden } from './meldungen.ts'
import { ersteWelleNach } from './start.ts'
import type { Gewebestand, Zellplan } from './typen.ts'

/** Was ein Spieler im Gewebe tun kann. Jeder Befehl liefert einen neuen Stand und lässt den alten unberührt. */

export function zelleBeauftragen(alt: Gewebestand, platz: number, plan: Zellplan, ziel?: number): Gewebestand {
  const s = structuredClone(alt)
  const z = zelleAuf(s, platz)
  if (!z || (plan === 'teilung' && ziel === undefined) || zellhindernis(s, z, plan, ziel)) return alt
  const bezahlt = zellkosten(s, z, plan)
  for (const k of bezahlt) s.vorraete[k.vorrat] -= k.menge * TEILE
  z.auftraege.push({ plan, beginn: 0, fertig: 0, bezahlt, ...(ziel === undefined ? {} : { ziel }) })
  beginnen(s, z)
  return s
}

/** Nur wartende Aufträge lassen sich ohne Verlust zurücknehmen, der laufende nicht mehr. */
export function zellauftragAbbrechen(alt: Gewebestand, platz: number, nummer: number): Gewebestand {
  if (nummer < 1 || !zelleAuf(alt, platz)?.auftraege[nummer]) return alt
  const s = structuredClone(alt)
  const z = zelleAuf(s, platz)!
  const [a] = z.auftraege.splice(nummer, 1)
  for (const k of a!.bezahlt) s.vorraete[k.vorrat] += k.menge * TEILE
  return s
}

export function fresszelleSchicken(alt: Gewebestand, platz: number, ziel: number): Gewebestand {
  const s = structuredClone(alt)
  const z = zelleAuf(s, platz)
  if (!z || !einsatzbereit(z) || !herdAuf(s, ziel) || ziel === platz) return alt
  losschicken(s, z, ziel)
  return s
}

export function fresszelleZurueck(alt: Gewebestand, platz: number): Gewebestand {
  const s = structuredClone(alt)
  const z = zelleAuf(s, platz)
  if (!z?.einsatz || z.einsatz.weg === 'zurueck') return alt
  heimschicken(s, z)
  return s
}

export function patrouilleUmschalten(alt: Gewebestand): Gewebestand {
  return { ...structuredClone(alt), patrouille: !alt.patrouille }
}

/** Eine befallene Zelle opfert sich und nimmt ihre Erreger mit. Die letzte Zelle kann das nicht. */
export function zellapoptose(alt: Gewebestand, platz: number): Gewebestand {
  if (!zelleAuf(alt, platz) || !herdAuf(alt, platz) || alt.zellen.length <= 1) return alt
  const s = structuredClone(alt)
  s.zellen = s.zellen.filter((z) => z.platz !== platz)
  s.herde = s.herde.filter((h) => h.platz !== platz)
  for (const z of s.zellen) if (z.einsatz?.ziel === platz) heimschicken(s, z)
  melden(s, 'zelleVerloren', { platz })
  return s
}

/** Für die Einführung: genau ein schwacher Herd an einem bekannten Ort. */
export function lehrherdSetzen(alt: Gewebestand, platz: number, last: number): Gewebestand {
  const s = structuredClone(alt)
  herdSetzen(s, platz, 'virus', last)
  return s
}

/** Ab jetzt ist es ernst: Wellen und die große Welle bekommen ihre Termine. */
export function wellenBeginnen(alt: Gewebestand): Gewebestand {
  if (alt.naechsteWelle > 0) return alt
  const s = { ...structuredClone(alt), ...ersteWelleNach(alt.stand) }
  zielePruefen(s)
  return s
}
