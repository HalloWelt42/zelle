import { wuerfeln } from '../zufall.ts'

/**
 * Die Plätze des Gewebes: ein Wabenraster, leicht verschoben, damit es gewachsen aussieht. Ein Blutgefäß
 * ragt von links bis in die Mitte hinein. Die Karte ist für alle Runden gleich.
 */

export interface Platz {
  nummer: number
  x: number
  y: number
  nachbarn: readonly number[]
  blutgefaess: boolean
  /** Abstand zum Blutgefäß in Plätzen, 1 liegt direkt daran. */
  abstand: number
  /** Am Rand des Ausschnitts kommen Erreger an. */
  rand: boolean
}

const WEITE = 4
const WACKELN = 0.13
const GEFAESS: readonly (readonly [number, number])[] = [[-4, 2], [-3, 2], [-2, 1], [-1, 1], [0, 0]]
const RICHTUNGEN: readonly (readonly [number, number])[] = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]]

const schluessel = (q: number, r: number): string => `${q},${r}`

function erzeugen(): { plaetze: Platz[]; gefaess: { x: number; y: number }[] } {
  const gefaess = new Set(GEFAESS.map(([q, r]) => schluessel(q, r)))
  const waben: { q: number; r: number }[] = []
  for (let r = -WEITE; r <= WEITE; r++) {
    for (let q = -WEITE; q <= WEITE; q++) {
      if (Math.abs(q + r) <= WEITE && !gefaess.has(schluessel(q, r))) waben.push({ q, r })
    }
  }
  const nummer = new Map(waben.map((w, i) => [schluessel(w.q, w.r), i]))
  let wuerfel = 42
  const wackeln = (): number => {
    const wurf = wuerfeln(wuerfel)
    wuerfel = wurf.zustand
    return (wurf.promille / 500 - 1) * WACKELN
  }
  const mitte = (q: number, r: number): { x: number; y: number } => ({ x: q * (Math.sqrt(3) / 2), y: r + q / 2 })
  const plaetze = waben.map(({ q, r }, i): Platz => {
    const m = mitte(q, r)
    const um = RICHTUNGEN.map(([dq, dr]) => schluessel(q + dq, r + dr))
    return {
      nummer: i,
      x: m.x + wackeln(),
      y: m.y + wackeln(),
      nachbarn: um.flatMap((k) => nummer.get(k) ?? []),
      blutgefaess: um.some((k) => gefaess.has(k)),
      abstand: Math.min(...GEFAESS.map(([a, b]) => Math.max(Math.abs(q - a), Math.abs(r - b), Math.abs(q + r - a - b)))),
      rand: Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) === WEITE,
    }
  })
  return { plaetze, gefaess: GEFAESS.map(([q, r]) => mitte(q, r)) }
}

const karte = erzeugen()
export const PLAETZE: readonly Platz[] = karte.plaetze
/** Verlauf des Blutgefäßes, von außen nach innen. */
export const GEFAESSVERLAUF: readonly { x: number; y: number }[] = karte.gefaess

/** Schritte von einem Platz zu jedem anderen. */
function schritteVon(start: number): number[] {
  const weite = PLAETZE.map(() => Infinity)
  weite[start] = 0
  const offen = [start]
  for (let i = 0; i < offen.length; i++) {
    for (const n of PLAETZE[offen[i]!]!.nachbarn) {
      if (weite[n] !== Infinity) continue
      weite[n] = weite[offen[i]!]! + 1
      offen.push(n)
    }
  }
  return weite
}
const ENTFERNUNG = PLAETZE.map((p) => schritteVon(p.nummer))
export const entfernung = (a: number, b: number): number => ENTFERNUNG[a]![b]!

/** Hier beginnt die erste Zelle: am Blutgefäß, aber nicht am Rand. */
const naechsterPlatz = (x: number, y: number): number =>
  [...PLAETZE].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]!.nummer
export const STARTPLATZ = naechsterPlatz(0, -1)
export const TOCHTERPLATZ = naechsterPlatz(-0.87, -0.5)
