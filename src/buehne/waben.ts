import * as THREE from 'three'
import { GEFAESSVERLAUF, PLAETZE } from '../kern/gewebe/karte.ts'

/** Macht aus den Plätzen der Karte gewachsene Zellumrisse: jede Zelle reicht bis zur halben Strecke zu ihren Nachbarn. */

/** So viele Einheiten der Bühne liegen zwischen zwei Plätzen. */
export const MASSSTAB = 10
const LUECKE = 0.55
const RINGE = 10

export type Punkt = { x: number; y: number }

/** Das Blutgefäß kommt von weit her, auch dort liegt keine Zelle auf ihm. */
const ZUFLUSS: readonly Punkt[] = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ x: GEFAESSVERLAUF[0]!.x - i * (Math.sqrt(3) / 2), y: GEFAESSVERLAUF[0]!.y + (i % 2 ? 0.5 : 0) }))
/** Alle Orte des Gefäßes, von außen nach innen. */
export const GEFAESS: readonly Punkt[] = [...[...ZUFLUSS].reverse(), ...GEFAESSVERLAUF]

/** Platz in der Karte auf die Bühne: y der Karte zeigt auf dem Schirm nach unten. */
export const aufBuehne = (p: Punkt, hoehe = 0): THREE.Vector3 => new THREE.Vector3(p.x * MASSSTAB, hoehe, p.y * MASSSTAB)

/** Ringe aus Stützpunkten rund um die Karte, damit auch Randzellen geschlossen sind und das Gewebe weitergeht. */
interface Umgebungspunkt extends Punkt { ring: number }
function umgebung(): Umgebungspunkt[] {
  const punkte: Umgebungspunkt[] = []
  for (let q = -RINGE; q <= RINGE; q++) {
    for (let r = -RINGE; r <= RINGE; r++) {
      if (Math.abs(q + r) > RINGE) continue
      const ring = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r))
      // Leicht versetzt, aber immer gleich, damit auch das übrige Gewebe gewachsen aussieht.
      const p = { x: q * (Math.sqrt(3) / 2) + 0.12 * Math.sin(q * 5.1 + r * 2.7), y: r + q / 2 + 0.12 * Math.sin(r * 4.3 - q * 3.1), ring }
      const belegt = [...PLAETZE, ...GEFAESS].some((a) => Math.hypot(a.x - p.x, a.y - p.y) < 0.5)
      if (!belegt) punkte.push(p)
    }
  }
  return punkte
}

/** Schneidet vom Vieleck alles ab, was näher an b als an a liegt, und lässt dazwischen einen Spalt. */
function kappen(vieleck: Punkt[], a: Punkt, b: Punkt, spalt: number): Punkt[] {
  const d = Math.hypot(b.x - a.x, b.y - a.y)
  const nx = (b.x - a.x) / d
  const ny = (b.y - a.y) / d
  const grenze = d / 2 - spalt
  const abstand = (p: Punkt): number => (p.x - a.x) * nx + (p.y - a.y) * ny - grenze
  return vieleck.flatMap((p, i) => {
    const n = vieleck[(i + 1) % vieleck.length]!
    const dp = abstand(p)
    const dn = abstand(n)
    const schnitt = { x: p.x + ((n.x - p.x) * dp) / (dp - dn), y: p.y + ((n.y - p.y) * dp) / (dp - dn) }
    if (dp <= 0) return dn <= 0 ? [p] : [p, schnitt]
    return dn <= 0 ? [schnitt] : []
  })
}

/** Rundet Ecken ab, indem jede Kante an beiden Enden gekürzt wird. Erst knapp, dann feiner, so bleiben die Zellen prall. */
function runden(vieleck: Punkt[], kuerzen: readonly number[] = [0.16, 0.25, 0.25]): Punkt[] {
  const [k, ...rest] = kuerzen
  if (k === undefined) return vieleck
  return runden(vieleck.flatMap((p, i) => {
    const n = vieleck[(i + 1) % vieleck.length]!
    return [{ x: p.x * (1 - k) + n.x * k, y: p.y * (1 - k) + n.y * k }, { x: p.x * k + n.x * (1 - k), y: p.y * k + n.y * (1 - k) }]
  }), rest)
}

/** Umriss um den eigenen Mittelpunkt, schon im Maßstab der Bühne. */
function umriss(a: Punkt, alle: readonly Punkt[]): Punkt[] {
  const kasten = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => ({ x: a.x + x! * 1.1, y: a.y + y! * 1.1 }))
  const spalt = LUECKE / 2 / MASSSTAB
  const zelle = alle.filter((b) => b !== a && Math.hypot(b.x - a.x, b.y - a.y) < 2.2).reduce((v, b) => kappen(v, a, b, spalt), kasten)
  return runden(zelle).map((p) => ({ x: (p.x - a.x) * MASSSTAB, y: (p.y - a.y) * MASSSTAB }))
}

const UMGEBUNG = umgebung()
const ALLE: readonly Punkt[] = [...PLAETZE, ...GEFAESS, ...UMGEBUNG]
export const PLATZUMRISSE: readonly Punkt[][] = PLAETZE.map((p) => umriss(p, ALLE))
const ERSTER_RING = Math.min(...UMGEBUNG.map((p) => p.ring))
/** Der äußerste Ring stützt bloß die Form. Ferne sagt, wie weit eine Zelle außerhalb liegt, von 0 bis 1. */
export const RANDZELLEN: readonly { mitte: Punkt; umriss: Punkt[]; ferne: number }[] = UMGEBUNG
  .filter((p) => p.ring < RINGE)
  .map((p) => ({ mitte: p, umriss: umriss(p, ALLE), ferne: (p.ring - ERSTER_RING) / (RINGE - 1 - ERSTER_RING) }))

/** Ein flaches Kissen mit weichem Rand. Liegt in der Ebene, oben ist +y. */
export function kissen(umrissPunkte: readonly Punkt[], hoehe: number, rand: number): THREE.BufferGeometry {
  const form = new THREE.Shape(umrissPunkte.map((p) => new THREE.Vector2(p.x, p.y)))
  const geo = new THREE.ExtrudeGeometry(form, { depth: Math.max(0.01, hoehe - rand), bevelEnabled: true, bevelThickness: rand, bevelSize: rand, bevelOffset: -rand, bevelSegments: 5, curveSegments: 1 })
  geo.rotateX(Math.PI / 2)
  return geo
}
