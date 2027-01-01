import type { Hindernis } from '../kern/auftraege.ts'
import type { Ausgang, Meldung, Vorrat } from '../kern/typen.ts'
import { TEILUNG_AB_GROESSE, ZUSTAND } from '../kern/werte.ts'
import { BAUPLAN_TEXT, VORRAT_TEXT, type Begriff } from './lexikon.ts'

const HINDERNIS_TEXT: Record<Exclude<Hindernis, 'vorratFehlt'>, string> = {
  beendet: 'Runde beendet',
  warteschlangeVoll: 'Warteschlange voll',
  innenVoll: 'Innen kein Platz',
  membranVoll: 'Membran voll',
  hoechsteGroesse: 'Größer geht nicht',
  schonUnterwegs: 'Läuft schon',
  schonVerdoppelt: 'Erledigt',
  zuKlein: `Ab Größe ${TEILUNG_AB_GROESSE}`,
  dnaFehlt: 'Erst DNA verdoppeln',
  nochBefallen: 'Noch Viren da',
  zuSchwach: `Zustand unter ${ZUSTAND.teilungAb} %`,
  nichtsErkannt: 'Kein Virus erkannt',
}

export function hindernisText(h: Hindernis, fehlt: readonly Vorrat[]): string {
  if (h !== 'vorratFehlt') return HINDERNIS_TEXT[h]
  return `${fehlt.map((v) => VORRAT_TEXT[v].kurz).join(' & ')} fehlt`
}

export interface MeldungText {
  text: string
  symbol: string
  gefahr: boolean
}

export function meldungText(m: Meldung): MeldungText {
  const gut = (text: string, symbol: string): MeldungText => ({ text, symbol, gefahr: false })
  const schlecht = (text: string, symbol: string): MeldungText => ({ text, symbol, gefahr: true })
  switch (m.art) {
    case 'gebaut': return gut(`${BAUPLAN_TEXT[m.plan!].name} fertig`, BAUPLAN_TEXT[m.plan!].symbol)
    case 'membranGewachsen': return gut('Zelle gewachsen', 'fa-maximize')
    case 'dnaVerdoppelt': return gut('DNA verdoppelt', 'fa-dna')
    case 'interferonAktiv': return gut('Interferon wirkt, Nachbarn gewarnt', 'fa-tower-broadcast')
    case 'befallVorbei': return gut('Zelle wieder virenfrei', 'fa-shield-heart')
    case 'welle': return schlecht(`${m.anzahl} Viren vor der Membran`, 'fa-viruses')
    case 'eingedrungen': return schlecht(m.anzahl === 1 ? '1 Virus eingedrungen' : `${m.anzahl} Viren eingedrungen`, 'fa-virus')
    case 'erkannt': return schlecht('Virus erkannt', 'fa-triangle-exclamation')
    case 'interferonVorbei': return schlecht('Interferon lässt nach', 'fa-tower-broadcast')
    case 'nachbarInfiziert': return schlecht('Nachbarzelle befallen', 'fa-people-group')
    case 'sauer': return schlecht('Zu viel Milchsäure, alles wird langsamer', 'fa-fire')
    case 'ende': return gut('Runde beendet', 'fa-flag-checkered')
  }
}

export const AUSGANG_TEXT: Record<Ausgang, { titel: string; text: string; begriff: Begriff }> = {
  geteilt: {
    titel: 'Aus eins mach zwei!',
    text: 'Deine Zelle hat sich geteilt. Beide Tochterzellen haben die vollständige DNA bekommen und können sofort weitermachen.',
    begriff: 'teilung',
  },
  apoptose: {
    titel: 'Tapfer entschieden',
    text: 'Deine Zelle hat sich geordnet abgebaut, bevor das Virus noch mehr Kopien herstellen konnte. Im Körper passiert das jeden Tag, und es rettet die Nachbarn.',
    begriff: 'apoptose',
  },
  nekrose: {
    titel: 'Die Zelle ist geplatzt',
    text: 'Zu viel Schaden auf einmal: Die Membran hält nicht mehr, und die neuen Viren kommen frei. Beim nächsten Mal helfen mehr Lysosomen und ein früher Alarmplan.',
    begriff: 'virus',
  },
}
