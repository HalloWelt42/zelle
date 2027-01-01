import type { Begriff } from './lexikon.ts'

/** Woraus die Zellbestandteile selbst bestehen. Die Schlüssel passen zu den Orten in einzelstuecke.ts. */

export interface Einzelteil { name: string; tut: string }

const MEMBRANSTUECK: Record<string, Einzelteil> = {
  kopf: { name: 'Lipid-Kopf', tut: 'Mag Wasser und zeigt darum nach außen und nach innen.' },
  schwanz: { name: 'Lipid-Schwänze', tut: 'Meiden Wasser und verstecken sich in der Mitte. Darum hält die Doppelschicht von selbst zusammen.' },
}
const TRANSPORTER: Record<string, Einzelteil> = {
  wendel: { name: 'Alpha-Helix', tut: 'Eine Kette aus Aminosäuren, aufgedreht wie eine Feder. Mehrere davon bilden zusammen das Tor.' },
  weg: { name: 'Durchgang', tut: 'Hier kommt genau ein Stoff hindurch, alles andere passt nicht.' },
  schleife: { name: 'Schleife', tut: 'Verbindet die Wendeln, denn das Ganze ist eine einzige lange Kette.' },
  ...MEMBRANSTUECK,
}

export const EINZELTEILE = {
  zellkern: {
    huelle: { name: 'Kernhülle', tut: 'Zwei Membranen mit einem schmalen Spalt dazwischen.' },
    pore: { name: 'Kernpore', tut: 'Ein bewachter Ausgang. Hier verlässt die mRNA den Zellkern.' },
    dna: { name: 'DNA', tut: 'Aufgewickelt auf kleine Proteinspulen, wie Perlen auf einer Schnur. Jede Farbe steht für ein anderes Chromosom.' },
    koerperchen: { name: 'Kernkörperchen', tut: 'Hier entstehen die Teile für neue Ribosomen.' },
  },
  mitochondrium: {
    aussen: { name: 'Äußere Membran', tut: 'Die glatte Hülle.' },
    innen: { name: 'Innere Membran', tut: 'Hier läuft die Zellatmung ab.' },
    falte: { name: 'Cristae', tut: 'Falten der inneren Membran. Sie schaffen viel Fläche auf wenig Platz, und mehr Fläche heißt mehr Energie.' },
    synthase: { name: 'ATP-Synthase', tut: 'Ein winziger Motor, der sich wirklich dreht und dabei ATP auflädt.' },
    matrix: { name: 'Matrix', tut: 'Der Innenraum. Hier werden die Reste der Glucose weiter zerlegt.' },
    dna: { name: 'Eigene DNA', tut: 'Ein kleiner Ring, wie ihn auch Bakterien haben.' },
  },
  ribosom: {
    gross: { name: 'Große Untereinheit', tut: 'Hängt die Aminosäuren aneinander.' },
    klein: { name: 'Kleine Untereinheit', tut: 'Liest die mRNA, immer drei Buchstaben auf einmal.' },
    mrna: { name: 'mRNA', tut: 'Die Abschrift aus dem Zellkern. Mehrere Ribosomen können sie gleichzeitig lesen.' },
    kette: { name: 'Wachsendes Protein', tut: 'Je weiter das Ribosom gelesen hat, desto länger ist die Kette.' },
  },
  er: {
    rau: { name: 'Raues ER', tut: 'Flache Säcke, die alle zusammenhängen.' },
    ribosom: { name: 'Ribosomen', tut: 'Sie machen das ER rau und schieben neue Proteine direkt hinein.' },
    raum: { name: 'Innenraum', tut: 'Hier falten sich Proteine in ihre richtige Form.' },
    glatt: { name: 'Glattes ER', tut: 'Ein Netz aus Röhren ohne Ribosomen. Hier entstehen Fette.' },
  },
  golgi: {
    ankunft: { name: 'Ankunftsseite', tut: 'Hier kommen Vesikel vom ER an.' },
    sack: { name: 'Membransack', tut: 'Auf dem Weg durch den Stapel bekommen Proteine den letzten Schliff, zum Beispiel Zuckerketten.' },
    versand: { name: 'Versandseite', tut: 'Hier wird sortiert, was wohin soll.' },
    vesikel: { name: 'Vesikel', tut: 'Ein Bläschen aus Membran, das seine Fracht ans Ziel bringt.' },
  },
  lysosom: {
    haut: { name: 'Membran', tut: 'Hält die Verdauungsenzyme sicher eingeschlossen.' },
    pumpe: { name: 'Protonenpumpe', tut: 'Macht das Innere sauer. Nur so arbeiten die Enzyme.' },
    enzym: { name: 'Enzyme', tut: 'Zerlegen Proteine, Fette und Erbgut in ihre Bausteine.' },
    rest: { name: 'Altes Zellteil', tut: 'Hier wird gerade ein verbrauchtes Stück der Zelle verdaut.' },
  },
  zellmembran: {
    ...MEMBRANSTUECK,
    zucker: { name: 'Zuckerkette', tut: 'Sitzt nur außen. Daran erkennen sich Zellen gegenseitig.' },
    protein: { name: 'Membranprotein', tut: 'Ein Tor für Stoffe, die nicht durch die Fettschicht kommen.' },
  },
  glucosetransporter: TRANSPORTER,
  aminotransporter: TRANSPORTER,
  fettrezeptor: {
    haken: { name: 'Greifarm', tut: 'Fängt Fettpakete ein. Einige Schnupfenviren halten sich an derselben Stelle fest.' },
    anker: { name: 'Anker', tut: 'Eine einzige Alpha-Helix hält den Rezeptor in der Membran.' },
    schwanz_innen: { name: 'Innerer Schwanz', tut: 'Gibt das Signal, den Rezeptor samt Fracht in die Zelle zu ziehen.' },
    ...MEMBRANSTUECK,
  },
  virus: {
    kapsid: { name: 'Kapsid', tut: 'Die Hülle aus 60 gleichen Bausteinen. Hier ist sie vorn geöffnet, damit du hineinsehen kannst.' },
    ecke: { name: 'Ecke', tut: 'Das Kapsid hat zwölf davon. In der Rinne ringsum passt der Rezeptor deiner Zelle.' },
    rna: { name: 'Virus-RNA', tut: 'Die ganze Bauanleitung: nur rund 7200 Buchstaben. Deine DNA hat etwa 3 Milliarden.' },
  },
  zellskelett: {
    zentriole: { name: 'Zentriole', tut: 'Neun Bündel aus je drei Röhren, im Kreis angeordnet.' },
    roehre: { name: 'Mikrotubulus', tut: 'Eine hohle Röhre aus vielen gleichen Proteinen. Sie kann schnell wachsen und wieder zerfallen.' },
    motor: { name: 'Motorprotein', tut: 'Läuft mit zwei Füßen Schritt für Schritt die Röhre entlang und verbraucht dabei ATP.' },
    fracht: { name: 'Vesikel', tut: 'Die Fracht, zum Beispiel neue Proteine für die Membran.' },
  },
} satisfies Partial<Record<Begriff, Record<string, Einzelteil>>>

export type NahBegriff = keyof typeof EINZELTEILE
export const hatNahansicht = (b: Begriff | null): b is NahBegriff => b !== null && b in EINZELTEILE
export const einzelteile = (b: NahBegriff): [string, Einzelteil][] => Object.entries(EINZELTEILE[b] as Record<string, Einzelteil>)
