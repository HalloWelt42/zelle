import type { Beruf } from '../kern/gewebe/typen.ts'
import type { Bauplan, Bauteil, Vorrat } from '../kern/typen.ts'

/** Eine Farbe je Zellbestandteil, gültig für Bühne und Oberfläche. */
export const FARBE = {
  zellkern: '#7a3cff',
  ribosom: '#1f6bff',
  er: '#ff3d9a',
  golgi: '#ff9500',
  mitochondrium: '#f23a2e',
  lysosom: '#12b04c',
  zellmembran: '#00b3c4',
  zellskelett: '#1fb894',
  glucose: '#ffc800',
  aminosaeuren: '#29b6ff',
  fettsaeuren: '#ff8fc7',
  virus: '#9ed600',
  interferon: '#b44dff',
  atp: '#ffb300',
  bakterium: '#a25bff',
  blut: '#d6354a',
} as const

export const VORRAT_FARBE: Record<Vorrat, string> = {
  glucose: FARBE.glucose,
  aminosaeuren: FARBE.aminosaeuren,
  fettsaeuren: FARBE.fettsaeuren,
}

export const BAUTEIL_FARBE: Record<Bauteil, string> = {
  mitochondrium: FARBE.mitochondrium,
  ribosom: FARBE.ribosom,
  er: FARBE.er,
  golgi: FARBE.golgi,
  lysosom: FARBE.lysosom,
  glucosetransporter: FARBE.glucose,
  aminotransporter: FARBE.aminosaeuren,
  fettrezeptor: FARBE.fettsaeuren,
}

export const BAUPLAN_FARBE: Record<Bauplan, string> = {
  ...BAUTEIL_FARBE,
  membran: FARBE.zellmembran,
  interferon: FARBE.interferon,
  replikation: FARBE.zellkern,
  teilung: FARBE.zellkern,
}

/** Jeder Beruf trägt die Farbe seines wichtigsten Zellbestandteils, nur die Nervenzelle bekommt eine eigene. */
export const BERUF_FARBE: Record<Beruf, string> = {
  stammzelle: FARBE.zellkern,
  fresszelle: FARBE.lysosom,
  schleimhautzelle: FARBE.golgi,
  druesenzelle: FARBE.er,
  muskelzelle: FARBE.mitochondrium,
  nervenzelle: '#ffd60a',
}
