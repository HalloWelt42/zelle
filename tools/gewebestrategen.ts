import { gewebeFortschreiben } from '../src/kern/gewebe/ablauf.ts'
import { grenztAn, platzFrei, zellhindernis } from '../src/kern/gewebe/auftraege.ts'
import { fresszelleSchicken, wellenBeginnen, zelleBeauftragen } from '../src/kern/gewebe/befehle.ts'
import { einsatzbereit } from '../src/kern/gewebe/erreger.ts'
import { PLAETZE, entfernung } from '../src/kern/gewebe/karte.ts'
import { gewebelage } from '../src/kern/gewebe/lage.ts'
import { neuesGewebe } from '../src/kern/gewebe/start.ts'
import type { Gewebestand, Koerperzelle, Spezialberuf, Zellplan } from '../src/kern/gewebe/typen.ts'
import { KERNTEIL } from '../src/kern/gewebe/werte.ts'
import { MINUTE, STUNDE } from '../src/kern/werte.ts'

/** Einfache Spielweisen fürs Gewebe. Sie sehen alle paar Spielstunden nach dem Rechten, wie ein Mensch es täte. */

export interface Gewebestratege {
  name: string
  /** Wie oft nachgesehen wird, in Spielminuten. */
  takt: number
  /** Berufe in der Reihenfolge, in der neue Zellen sie bekommen; danach von vorn. */
  berufe: readonly Spezialberuf[]
  /** So viele Kernteile bekommt eine Zelle höchstens. */
  ausbau: number
  kaempft: boolean
}

export const GEWEBESTRATEGEN: readonly Gewebestratege[] = [
  { name: 'ausgewogen', takt: 60, berufe: ['fresszelle', 'schleimhautzelle', 'muskelzelle', 'schleimhautzelle', 'fresszelle', 'schleimhautzelle', 'nervenzelle', 'muskelzelle', 'muskelzelle', 'nervenzelle', 'druesenzelle', 'nervenzelle'], ausbau: 3, kaempft: true },
  { name: 'ausgewogen, alle 3 h', takt: 180, berufe: ['fresszelle', 'schleimhautzelle', 'nervenzelle', 'schleimhautzelle', 'fresszelle', 'schleimhautzelle', 'muskelzelle', 'nervenzelle', 'muskelzelle', 'nervenzelle', 'muskelzelle'], ausbau: 3, kaempft: true },
  { name: 'nur Abwehr', takt: 60, berufe: ['fresszelle'], ausbau: 4, kaempft: true },
  { name: 'nur Mauer', takt: 60, berufe: ['schleimhautzelle'], ausbau: 4, kaempft: false },
  { name: 'ohne Abwehr', takt: 60, berufe: ['muskelzelle', 'druesenzelle', 'nervenzelle'], ausbau: 3, kaempft: false },
  { name: 'nur Wachstum', takt: 60, berufe: [], ausbau: 1, kaempft: false },
]

const verspreche = (s: Gewebestand, z: Koerperzelle, plan: Zellplan, ziel?: number): Gewebestand =>
  zellhindernis(s, z, plan, ziel) ? s : zelleBeauftragen(s, z.platz, plan, ziel)

/** Gleiche Berufe rücken zusammen, Muskelzellen ans Blutgefäß. */
function besterPlatz(s: Gewebestand, beruf: Spezialberuf | undefined): number | undefined {
  const wert = (p: number): number => {
    const ort = PLAETZE[p]!
    const gleiche = ort.nachbarn.filter((n) => s.zellen.some((z) => z.platz === n && z.beruf === beruf)).length
    return gleiche * 3 + (ort.blutgefaess ? (beruf === 'muskelzelle' ? 6 : 1) : 0) - (ort.rand ? 2 : 0)
  }
  return PLAETZE.filter((p) => platzFrei(s, p.nummer) && grenztAn(s, p.nummer)).map((p) => p.nummer).sort((a, b) => wert(b) - wert(a) || a - b)[0]
}

function zug(alt: Gewebestand, st: Gewebestratege): Gewebestand {
  let s = alt
  const spezialisiert = s.zellen.filter((z) => z.beruf !== 'stammzelle' || z.auftraege.some((a) => a.plan in KERNTEIL)).length
  const naechster = st.berufe[spezialisiert % Math.max(1, st.berufe.length)]
  if (st.kaempft) {
    for (const h of s.herde) {
      const nahe = s.zellen.filter((z) => einsatzbereit(z)).sort((a, b) => entfernung(a.platz, h.platz) - entfernung(b.platz, h.platz))[0]
      const schon = s.zellen.filter((z) => z.einsatz?.ziel === h.platz).length
      if (nahe && schon < 1 + Math.floor(h.last / 20)) s = fresszelleSchicken(s, nahe.platz, h.platz)
    }
  }
  const stamm = s.zellen.filter((z) => z.beruf === 'stammzelle' && z.auftraege.length === 0)
  if (naechster && stamm.length > 1) {
    const ort = [...stamm].sort((a, b) => naehe(s, b, naechster) - naehe(s, a, naechster))[0]!
    s = verspreche(s, ort, naechster)
  }
  const lage = gewebelage(s)
  for (const z of s.zellen) {
    const w = lage.zellen.get(z.platz)!
    if (z.auftraege.length > 0) continue
    if (w.versorgung < 1000) s = verspreche(s, z, 'mitochondrium')
    else if (lage.vorraete.glucose < 30 && z.bauteile.glucosetransporter < 3) s = verspreche(s, z, 'glucosetransporter')
    else if (z.beruf === 'stammzelle') {
      const ziel = besterPlatz(s, naechster)
      if (ziel !== undefined) s = verspreche(s, z, 'teilung', ziel)
    } else if (z.bauteile[KERNTEIL[z.beruf]] < st.ausbau) s = verspreche(s, z, KERNTEIL[z.beruf])
  }
  return s
}
const naehe = (s: Gewebestand, z: Koerperzelle, beruf: Spezialberuf): number =>
  PLAETZE[z.platz]!.nachbarn.filter((n) => s.zellen.some((x) => x.platz === n && x.beruf === beruf)).length + (beruf === 'muskelzelle' && PLAETZE[z.platz]!.blutgefaess ? 3 : 0)

export interface Gewebelauf { ende: Gewebestand; zielzeiten: number[]; verloren: number; meisteHerde: number }

export function gewebeSpielen(st: Gewebestratege, saat: number, tage = 14): Gewebelauf {
  let s = wellenBeginnen(neuesGewebe(saat))
  const zielzeiten: number[] = []
  let meisteHerde = 0
  for (let t = st.takt * MINUTE; t <= tage * 24 * STUNDE && s.ausgang === null; t += st.takt * MINUTE) {
    s = zug(gewebeFortschreiben(s, t), st)
    while (zielzeiten.length < s.ziel) zielzeiten.push(t / STUNDE)
    meisteHerde = Math.max(meisteHerde, s.herde.length)
  }
  return { ende: s, zielzeiten, verloren: s.meldungen.filter((m) => m.art === 'zelleVerloren').length, meisteHerde }
}
