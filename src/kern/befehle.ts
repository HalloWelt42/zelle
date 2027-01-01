import type { Bauplan, Schalter, Spielstand } from './typen.ts'
import { einreihen, kosten } from './auftraege.ts'
import { beenden } from './fortschreiben.ts'
import { alarmplanAusfuehren, virusDringtEin } from './virus.ts'
import { BAUPLAENE, RECYCLING_PROZENT, TEILE, arbeitsteile } from './werte.ts'

/** Was ein Spieler tun kann. Jeder Befehl liefert einen neuen Stand und lässt den alten unberührt. */

export function beauftragen(alt: Spielstand, plan: Bauplan): Spielstand {
  const s = structuredClone(alt)
  return einreihen(s, plan) ? s : alt
}

/** Unberührte Aufträge geben alles zurück, begonnene nur, was das Recycling der Zelle rettet. */
export function abbrechen(alt: Spielstand, id: number): Spielstand {
  const auftrag = alt.auftraege.find((a) => a.id === id)
  if (!auftrag || alt.ausgang) return alt
  const s = structuredClone(alt)
  const unberuehrt = auftrag.schritt === 0 && auftrag.rest === arbeitsteile(BAUPLAENE[auftrag.plan].route[0]!.minuten)
  const prozent = unberuehrt ? 100 : RECYCLING_PROZENT
  for (const k of kosten(s, auftrag.plan)) s.vorraete[k.vorrat] += Math.floor((k.menge * TEILE * prozent) / 100)
  s.auftraege = s.auftraege.filter((a) => a.id !== id)
  return s
}

export function umschalten(alt: Spielstand, schalter: Schalter): Spielstand {
  if (alt.ausgang || (schalter === 'drosselung' && !alt.befallErkannt)) return alt
  const s = structuredClone(alt)
  s.schalter[schalter] = !s.schalter[schalter]
  if (schalter === 'alarmplan') alarmplanAusfuehren(s)
  return s
}

/** Für die Einführung: Viren treiben vor der Membran, ohne schon einzudringen. */
export function virenVorDieMembran(alt: Spielstand, anzahl: number): Spielstand {
  return alt.ausgang ? alt : { ...structuredClone(alt), virenAussen: anzahl }
}
export function virenEinlassen(alt: Spielstand): Spielstand {
  if (alt.ausgang) return alt
  const s = structuredClone(alt)
  virusDringtEin(s)
  return s
}

export function apoptose(alt: Spielstand): Spielstand {
  if (alt.ausgang || !alt.befallErkannt) return alt
  const s = structuredClone(alt)
  beenden(s, 'apoptose')
  return s
}
