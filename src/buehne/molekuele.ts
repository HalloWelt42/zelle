import * as THREE from 'three'
import type { Vorrat } from '../kern/typen.ts'
import { FARBE } from '../inhalt/farben.ts'
import { Modell, knubbel, kugel, schlauch, v } from './werkstatt.ts'

/** Kleine Dinge, die in großer Zahl auftreten: Viren, RNA-Stränge und Nährstoffe. */

const OEFFNUNG = v(0.25, 0.8, 0.55)

function virusRna(m: Modell): void {
  m.dazu(new THREE.SphereGeometry(0.31, 40, 28), FARBE.virus, -0.72)
  const punkte = Array.from({ length: 46 }, (_, i) => {
    const hoch = 1 - ((i + 0.5) / 46) * 2
    const r = 0.37 + 0.045 * Math.sin(i * 1.7)
    const s = Math.sqrt(1 - hoch * hoch)
    return v(Math.cos(i * 1.25) * s * r, hoch * r, Math.sin(i * 1.25) * s * r)
  })
  m.dazu(schlauch(punkte, 0.022, 620, false, 8), '#ffd000', 0.05)
}

/**
 * Schnupfenviren haben weder Hülle noch Stacheln, sondern eine Kapsel aus 60 gleichen Bausteinen.
 * An den zwölf Ecken stehen je fünf davon etwas vor.
 */
export function virusGeometrie(nah = false): THREE.BufferGeometry {
  const m = new Modell()
  if (nah) virusRna(m)
  else m.dazu(new THREE.IcosahedronGeometry(0.4, 1), FARBE.virus, -0.3)
  const perle = (ort: THREE.Vector3, r: number, farbe: string, heller: number): void => {
    // Aus der Nähe ist das Kapsid vorn offen, damit man die RNA darin sieht.
    if (nah && ort.angleTo(OEFFNUNG) < 0.85) return
    if (nah) m.dazu(knubbel(r * 1.12, 0.12, ort.x * 9 + ort.y * 5, 14).translate(ort.x, ort.y, ort.z), farbe, heller)
    else m.dazu(new THREE.OctahedronGeometry(r, 0).lookAt(ort).translate(ort.x, ort.y, ort.z), farbe, heller)
  }
  const grund = new THREE.IcosahedronGeometry(1, 0).attributes.position!
  const ecken = new Map<string, THREE.Vector3>()
  for (let i = 0; i < grund.count; i++) {
    const e = new THREE.Vector3().fromBufferAttribute(grund, i)
    ecken.set(e.toArray().map((x) => x.toFixed(2)).join(), e)
  }
  for (let i = 0; i < grund.count; i += 3) {
    const mitte = [0, 1, 2].reduce((s, k) => s.add(new THREE.Vector3().fromBufferAttribute(grund, i + k)), new THREE.Vector3()).normalize()
    perle(mitte.multiplyScalar(0.4), 0.13, FARBE.virus, 0.35)
  }
  for (const e of ecken.values()) {
    const quer = new THREE.Vector3(e.y, e.z, e.x).cross(e).normalize()
    const laengs = e.clone().cross(quer)
    for (let k = 0; k < 5; k++) {
      const w = (k / 5) * Math.PI * 2
      const ort = e.clone().multiplyScalar(0.46).addScaledVector(quer, Math.cos(w) * 0.115).addScaledVector(laengs, Math.sin(w) * 0.115)
      perle(ort, 0.085, FARBE.virus, 0)
    }
    perle(e.clone().multiplyScalar(0.49), 0.06, '#ff3b5c', 0)
  }
  return m.form()
}

export function strangGeometrie(dicke = 0.06): THREE.BufferGeometry {
  return schlauch(Array.from({ length: 9 }, (_, k) => v((k - 4) * 0.17, 0, Math.sin(k * 1.6) * 0.15)), dicke, 36)
}

/** Nährstoffe in ihrer erkennbaren Gestalt: Sechserring, Aminosäure mit Seitenkette, Fettsäure mit langem Schwanz. */
export function molekuelGeometrie(art: Vorrat): THREE.BufferGeometry {
  const m = new Modell()
  const farbe = FARBE[art]
  if (art === 'glucose') {
    for (let k = 0; k < 6; k++) {
      const w = (k / 6) * Math.PI * 2
      m.dazu(kugel(0.085, 8).translate(Math.cos(w) * 0.15, 0, Math.sin(w) * 0.15), k === 0 ? '#ff5a3c' : farbe)
    }
    m.dazu(kugel(0.07, 8).translate(-0.29, 0.03, 0.06), farbe, 0.25)
  } else if (art === 'aminosaeuren') {
    m.dazu(kugel(0.12, 10), farbe)
    m.dazu(kugel(0.085, 8).translate(0.17, 0, 0.04), '#1f6bff', 0.1)
    m.dazu(kugel(0.085, 8).translate(-0.15, 0, 0.1), '#ff5a3c', 0.1)
    m.dazu(kugel(0.1, 8).translate(0, 0.03, -0.18), farbe, 0.4)
  } else {
    m.dazu(kugel(0.11, 10).translate(0.28, 0, 0), farbe, -0.1)
    m.dazu(schlauch(Array.from({ length: 8 }, (_, k) => v(0.2 - k * 0.085, 0, k % 2 ? 0.045 : -0.045)), 0.04, 24), farbe, 0.25)
  }
  return m.form()
}
