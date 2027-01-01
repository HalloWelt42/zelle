import type { Zellhindernis } from '../kern/gewebe/auftraege.ts'
import type { Beruf, ErregerArt, GewebeMeldung, Zellplan } from '../kern/gewebe/typen.ts'
import { ZELLGROESSE_MAX } from '../kern/gewebe/werte.ts'
import type { Ziel } from '../kern/gewebe/ziele.ts'
import type { Vorrat } from '../kern/typen.ts'
import { BAUTEIL_FARBE, BERUF_FARBE, FARBE } from './farben.ts'
import { BAUPLAN_TEXT, LEXIKON, VORRAT_TEXT, type Begriff } from './lexikon.ts'
import type { MeldungText } from './texte.ts'

/** Texte rund um das Gewebe: Berufe, Ziele, Hindernisse und Meldungen. */

export const BERUF_WIRKUNG: Record<Beruf, string> = {
  stammzelle: 'besiedelt neue Plätze',
  fresszelle: 'vertilgt Erreger',
  schleimhautzelle: 'schützt die Plätze daneben',
  druesenzelle: 'macht die Zellen daneben besser',
  muskelzelle: 'mehr Nährstoffe, nur am Blutgefäß',
  nervenzelle: 'warnt früher, schickt Fresszellen',
}

/** So heißt das Gewebe, das aus drei gleichen Zellen entsteht. */
export const GEWEBE_NAME: Partial<Record<Beruf, string>> = {
  schleimhautzelle: 'Epithelgewebe',
  druesenzelle: 'Drüsengewebe',
  muskelzelle: 'Muskelgewebe',
  nervenzelle: 'Nervengewebe',
}

export const ERREGER_TEXT: Record<ErregerArt, { name: string; herd: string; symbol: string; farbe: string }> = {
  virus: { name: 'Viren', herd: 'Virenherd', symbol: 'fa-virus', farbe: FARBE.virus },
  bakterium: { name: 'Bakterien', herd: 'Bakterienherd', symbol: 'fa-bacterium', farbe: FARBE.bakterium },
}

const istBeruf = (plan: Zellplan): plan is Exclude<Beruf, 'stammzelle'> => plan in BERUF_FARBE

export function planText(plan: Zellplan): { name: string; symbol: string; farbe: string; begriff: Begriff } {
  if (istBeruf(plan)) return { name: LEXIKON[plan].name, symbol: LEXIKON[plan].symbol, farbe: BERUF_FARBE[plan], begriff: plan }
  if (plan === 'teilung') return { name: 'Zellteilung', symbol: 'fa-clone', farbe: FARBE.zellkern, begriff: 'teilung' }
  const t = BAUPLAN_TEXT[plan]
  return { name: t.name, symbol: t.symbol, farbe: plan === 'membran' ? FARBE.zellmembran : BAUTEIL_FARBE[plan], begriff: t.begriff }
}

const HINDERNIS: Record<Exclude<Zellhindernis, 'vorratFehlt'>, string> = {
  beendet: 'Runde beendet',
  warteschlangeVoll: 'Warteschlange voll',
  keinPlatz: 'Kein Platz, erst wachsen',
  hoechsteGroesse: `Größe ${ZELLGROESSE_MAX} ist das Höchste`,
  schonUnterwegs: 'Läuft schon',
  nurStammzelle: 'Nur Stammzellen können das',
  letzteStammzelle: 'Letzte Stammzelle, erst teilen',
  platzBelegt: 'Platz ist nicht frei',
  zuWeitWeg: 'Zu weit weg',
}
export const zellhindernisText = (h: Zellhindernis, fehlt: readonly Vorrat[]): string =>
  h === 'vorratFehlt' ? `${fehlt.map((v) => VORRAT_TEXT[v].kurz).join(' & ')} fehlt` : HINDERNIS[h]

export const ZIEL_TEXT: Record<Ziel, { titel: string; hinweis: string; begriff: Begriff }> = {
  ersterBeruf: { titel: 'Gib einer Zelle einen Beruf', hinweis: 'Wähle eine Stammzelle aus.', begriff: 'stammzelle' },
  dreiZellen: { titel: 'Wachse auf drei Zellen', hinweis: 'Wähle einen freien Platz neben deinen Zellen.', begriff: 'teilung' },
  ersteAbwehr: { titel: 'Besiege einen Herd', hinweis: 'Schicke eine Fresszelle hin.', begriff: 'fresszelle' },
  spezialisieren: { titel: 'Bau einen Beruf aus', hinweis: 'Gib einer Zelle drei Stück von ihrem wichtigsten Bestandteil.', begriff: 'ribosom' },
  dreiBerufe: { titel: 'Drei verschiedene Berufe', hinweis: 'Schleimhautzellen schützen, Muskelzellen versorgen.', begriff: 'schleimhautzelle' },
  erstesGewebe: { titel: 'Bilde dein erstes Gewebe', hinweis: 'Drei gleiche Zellen nebeneinander, außer Fress- und Stammzellen.', begriff: 'gewebe' },
  zehnZellen: { titel: 'Wachse auf zehn Zellen', hinweis: 'Weit weg vom Blutgefäß kommt wenig Nahrung an.', begriff: 'blutgefaess' },
  dreiSiege: { titel: 'Besiege vier Herde', hinweis: 'Jeder Sieg stärkt dein Gedächtnis gegen diese Erreger.', begriff: 'gedaechtnis' },
  zweiGewebe: { titel: 'Zwei verschiedene Gewebe', hinweis: 'Zum Beispiel Epithel- und Muskelgewebe.', begriff: 'gewebe' },
  organ: { titel: 'Werde ein Organ', hinweis: 'Drei verschiedene Gewebe, die miteinander verbunden sind.', begriff: 'organ' },
  grosseWelle: { titel: 'Überstehe die große Welle', hinweis: 'Besiege danach alle Herde innerhalb von drei Tagen.', begriff: 'virus' },
}

export function gewebemeldungText(m: GewebeMeldung): MeldungText {
  const gut = (text: string, symbol: string): MeldungText => ({ text, symbol, gefahr: false })
  const schlecht = (text: string, symbol: string): MeldungText => ({ text, symbol, gefahr: true })
  switch (m.art) {
    case 'gebaut': return gut(`${planText(m.plan!).name} fertig`, planText(m.plan!).symbol)
    case 'geteilt': return gut('Neue Stammzelle', 'fa-clone')
    case 'beruf': return gut(`Neuer Beruf: ${planText(m.plan!).name}`, planText(m.plan!).symbol)
    case 'gewachsen': return gut('Zelle gewachsen', 'fa-maximize')
    case 'gewebe': return gut(`${GEWEBE_NAME[m.plan as Beruf] ?? 'Gewebe'} gebildet`, 'fa-hexagon-nodes')
    case 'ziel': return gut('Ziel erreicht, Nährstoffe erhalten', 'fa-flag-checkered')
    case 'besiegt': return gut(`${ERREGER_TEXT[m.erreger!].herd} besiegt`, 'fa-shield-heart')
    case 'angekommen': return gut('Fresszelle ist vor Ort', 'fa-shield-virus')
    case 'nachschub': return gut('Das Knochenmark schickt eine Stammzelle', 'fa-seedling')
    case 'ueberstanden': return gut('Große Welle überstanden', 'fa-trophy')
    case 'herd': return schlecht(`Neuer ${ERREGER_TEXT[m.erreger!].herd}`, ERREGER_TEXT[m.erreger!].symbol)
    case 'befallen': return schlecht(`Eigene Zelle befallen: ${ERREGER_TEXT[m.erreger!].name}`, ERREGER_TEXT[m.erreger!].symbol)
    case 'rueckzug': return schlecht('Fresszelle geschwächt, kommt zurück', 'fa-rotate-left')
    case 'zelleVerloren': return schlecht('Zelle verloren', 'fa-heart-crack')
    case 'grosseWelle': return schlecht('Die große Welle ist da', 'fa-viruses')
    case 'verloren': return schlecht('Die Erreger haben gewonnen', 'fa-viruses')
  }
}
