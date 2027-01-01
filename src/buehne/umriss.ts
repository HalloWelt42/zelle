import * as THREE from 'three'

/** Gestalt der Zelle von oben: leicht unrunder Rand, der sich langsam bewegt und sich bei der Teilung einschnürt. */
export class Umriss {
  radius = 10
  zeit = 0
  einschnuerung = 0

  r(winkel: number): number {
    const wellig = 1 + 0.03 * Math.sin(3 * winkel + 0.6 + this.zeit * 0.25) + 0.02 * Math.sin(5 * winkel + 2 - this.zeit * 0.2)
    const e = this.einschnuerung
    const quer = Math.sin(winkel) ** 2
    return this.radius * wellig * (1 + 0.3 * e * Math.cos(2 * winkel)) * (1 - 0.72 * e * quer ** 5)
  }
  /** Richtung, die an dieser Stelle senkrecht aus der Membran zeigt. */
  normale(winkel: number): number {
    const d = 0.01
    return winkel - Math.atan2((this.r(winkel + d) - this.r(winkel - d)) / (2 * d), this.r(winkel))
  }
  punkt(winkel: number, versatz = 0, hoehe = 0, ziel = new THREE.Vector3()): THREE.Vector3 {
    const r = this.r(winkel) + versatz
    return ziel.set(Math.cos(winkel) * r, hoehe, Math.sin(winkel) * r)
  }
}

const TIEFE = 1.7
/** Höhe des Zellbodens bei einem Anteil des Radius, von der Mitte 0 bis zum Rand 1. */
export function bodenhoehe(anteil: number): number { return -TIEFE * (1 - Math.min(1, anteil) ** 4) }

const RUNDUM = 180
const QUER = 10

/** Wulst entlang des Umrisses, wird je Bild an Ort und Stelle neu berechnet statt neu angelegt. */
export class Wulst {
  readonly netz: THREE.Mesh
  #geo = new THREE.BufferGeometry()
  #pos = new Float32Array(RUNDUM * QUER * 3)
  constructor(material: THREE.Material, private versatz: number, private dicke: number, private hoehe: number) {
    const index: number[] = []
    for (let i = 0; i < RUNDUM; i++) {
      for (let j = 0; j < QUER; j++) {
        const a = i * QUER + j
        const b = ((i + 1) % RUNDUM) * QUER + j
        const c = ((i + 1) % RUNDUM) * QUER + ((j + 1) % QUER)
        const d = i * QUER + ((j + 1) % QUER)
        index.push(a, d, b, b, d, c)
      }
    }
    this.#geo.setAttribute('position', new THREE.BufferAttribute(this.#pos, 3))
    this.#geo.setIndex(index)
    this.netz = new THREE.Mesh(this.#geo, material)
    this.netz.castShadow = true
    this.netz.receiveShadow = true
    this.netz.frustumCulled = false
  }
  aktualisieren(u: Umriss): void {
    let k = 0
    for (let i = 0; i < RUNDUM; i++) {
      const w = (i / RUNDUM) * Math.PI * 2
      const r = u.r(w) + this.versatz
      for (let j = 0; j < QUER; j++) {
        const q = (j / QUER) * Math.PI * 2
        const rr = r + Math.cos(q) * this.dicke
        this.#pos[k++] = Math.cos(w) * rr
        this.#pos[k++] = this.hoehe + Math.sin(q) * this.dicke
        this.#pos[k++] = Math.sin(w) * rr
      }
    }
    this.#geo.attributes.position!.needsUpdate = true
    this.#geo.computeVertexNormals()
  }
}

const RINGE = 10

/** Boden der aufgeschnittenen Zelle: eine flache Schale aus Zellplasma. */
export class Schale {
  readonly netz: THREE.Mesh
  #geo = new THREE.BufferGeometry()
  #pos = new Float32Array((RINGE * RUNDUM + 1) * 3)
  #farbe = new Float32Array((RINGE * RUNDUM + 1) * 3)
  constructor(material: THREE.Material) {
    const index: number[] = []
    for (let i = 0; i < RUNDUM; i++) {
      const n = (i + 1) % RUNDUM
      index.push(0, 1 + n, 1 + i)
      for (let r = 0; r < RINGE - 1; r++) {
        const a = 1 + r * RUNDUM + i
        const b = 1 + r * RUNDUM + n
        const c = a + RUNDUM
        const d = b + RUNDUM
        index.push(a, b, c, b, d, c)
      }
    }
    this.#geo.setAttribute('position', new THREE.BufferAttribute(this.#pos, 3))
    this.#geo.setAttribute('color', new THREE.BufferAttribute(this.#farbe, 3))
    this.#geo.setIndex(index)
    this.netz = new THREE.Mesh(this.#geo, material)
    this.netz.receiveShadow = true
    this.netz.frustumCulled = false
  }
  faerben(mitte: THREE.Color, rand: THREE.Color): void {
    const c = new THREE.Color()
    mitte.toArray(this.#farbe, 0)
    for (let r = 0; r < RINGE; r++) {
      c.lerpColors(mitte, rand, ((r + 1) / RINGE) ** 2)
      for (let i = 0; i < RUNDUM; i++) c.toArray(this.#farbe, (1 + r * RUNDUM + i) * 3)
    }
    this.#geo.attributes.color!.needsUpdate = true
  }
  aktualisieren(u: Umriss): void {
    this.#pos.set([0, -TIEFE, 0], 0)
    for (let i = 0; i < RUNDUM; i++) {
      const w = (i / RUNDUM) * Math.PI * 2
      const aussen = u.r(w)
      for (let r = 0; r < RINGE; r++) {
        const anteil = (r + 1) / RINGE
        this.#pos.set([Math.cos(w) * aussen * anteil, bodenhoehe(anteil), Math.sin(w) * aussen * anteil], (1 + r * RUNDUM + i) * 3)
      }
    }
    this.#geo.attributes.position!.needsUpdate = true
    this.#geo.computeVertexNormals()
  }
}
