import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** Werkzeuge zum Modellieren: Grundformen, Werkstoffe und das Zusammenfügen vieler Teile zu einem Netz. */

const HELL = new THREE.Color('#ffffff')
const TIEF = new THREE.Color('#1a0030')

export const v = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z)

/** Positive Werte hellen auf, negative dunkeln ab. */
export function ton(farbe: THREE.ColorRepresentation, heller = 0): THREE.Color {
  return new THREE.Color(farbe).lerp(heller >= 0 ? HELL : TIEF, Math.abs(heller))
}

export function glanz(farbe: THREE.ColorRepresentation, heller = 0, dazu: THREE.MeshPhysicalMaterialParameters = {}): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({ color: ton(farbe, heller), roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.3, ...dazu })
}

/** Ein Werkstoff für alle bunten Modelle, die Farbe steckt in den Eckpunkten. */
export const BUNT = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3, side: THREE.DoubleSide })

export function schlauch(punkte: THREE.Vector3[], dicke: number, teile = 60, zu = false, rund = 8): THREE.BufferGeometry {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkte, zu, 'centripetal'), teile, dicke, rund, zu)
}

/** Flacher Hohlraum mit gerundeten Enden, hochkant entlang einer Kurve: so sehen angeschnittene Membransäcke aus. */
export function band(punkte: THREE.Vector3[], breite: number, hoehe: number, teile = 60, rundung = breite): THREE.BufferGeometry {
  const kurve = new THREE.CatmullRomCurve3(punkte, false, 'centripetal')
  const laenge = kurve.getLength()
  const rund = 12
  const pos: number[] = []
  const index: number[] = []
  for (let i = 0; i <= teile; i++) {
    const t = i / teile
    const p = kurve.getPointAt(t)
    const richtung = kurve.getTangentAt(t)
    const quer = v(-richtung.z, 0, richtung.x).normalize()
    const rest = Math.min(1, (Math.min(t, 1 - t) * laenge) / rundung)
    const voll = Math.max(0.05, Math.sqrt(1 - (1 - rest) ** 2))
    for (let j = 0; j < rund; j++) {
      const q = (j / rund) * Math.PI * 2
      const b = Math.cos(q) * breite * voll
      pos.push(p.x + quer.x * b, p.y + Math.sin(q) * hoehe * voll, p.z + quer.z * b)
      if (i < teile) {
        const a = i * rund + j
        const c = i * rund + ((j + 1) % rund)
        index.push(a, a + rund, c, c, a + rund, c + rund)
      }
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}

/** Proteine sind knubbelig: verschiebt die Oberfläche einer Kugel in weichen Beulen. */
export function knubbel(radius: number, beulen = 0.16, saat = 0, feinheit = 16): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, feinheit, Math.round(feinheit * 0.7))
  const pos = geo.attributes.position!
  const p = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).divideScalar(radius)
    const f = Math.sin(p.x * 4.1 + saat) * Math.sin(p.y * 4.7 + saat * 1.7) + Math.sin(p.z * 5.3 + saat * 2.3) * Math.sin(p.x * 3.3 - saat)
    p.multiplyScalar(radius * (1 + beulen * f))
    pos.setXYZ(i, p.x, p.y, p.z)
  }
  geo.computeVertexNormals()
  return geo
}

/** Alpha-Helix: die Wendel, aus der Membranproteine bestehen. Liegt entlang der x-Achse. */
export function wendel(laenge: number, radius: number, dicke: number, windungen: number): THREE.BufferGeometry {
  const schritte = windungen * 8
  const punkte = Array.from({ length: schritte + 1 }, (_, i) => {
    const w = (i / 8) * Math.PI * 2
    return v((i / schritte - 0.5) * laenge, Math.cos(w) * radius, Math.sin(w) * radius)
  })
  return schlauch(punkte, dicke, schritte * 2, false, 6)
}

export const kugel = (radius: number, feinheit = 12): THREE.BufferGeometry =>
  new THREE.SphereGeometry(radius, feinheit, Math.max(4, Math.round(feinheit * 0.7)))

export function netz(geo: THREE.BufferGeometry, mat: THREE.Material): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat)
  m.castShadow = true
  m.receiveShadow = true
  return m
}

/** Sammelt viele farbige Teile und verschmilzt sie zu einer einzigen Form. */
export class Modell {
  #teile: THREE.BufferGeometry[] = []

  dazu(geo: THREE.BufferGeometry, farbe: THREE.ColorRepresentation, heller = 0): this {
    const anzahl = geo.attributes.position!.count
    const c = ton(farbe, heller)
    const farben = new Float32Array(anzahl * 3)
    for (let i = 0; i < anzahl; i++) c.toArray(farben, i * 3)
    geo.setAttribute('color', new THREE.BufferAttribute(farben, 3))
    geo.deleteAttribute('uv')
    if (!geo.index) geo.setIndex(Array.from({ length: anzahl }, (_, i) => i))
    this.#teile.push(geo)
    return this
  }
  form(): THREE.BufferGeometry {
    return mergeGeometries(this.#teile)
  }
  netz(mat: THREE.Material = BUNT): THREE.Mesh {
    return netz(this.form(), mat)
  }
}
