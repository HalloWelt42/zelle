import * as THREE from 'three'
import { FARBE } from '../inhalt/farben.ts'
import { Wulst, type Umriss } from './umriss.ts'
import { BUNT, Modell, glanz, knubbel, kugel, schlauch, v } from './werkstatt.ts'

/** Die Zellmembran als Doppelschicht: Köpfe der Lipide zeigen nach außen und innen, die Schwänze zueinander. */

const ABSTAND = 0.325
const HOECHSTENS = 460
/** So viel Platz lassen die Lipide einem Transportprotein zu beiden Seiten. */
const TORBREITE = 0.82
const JEDES_WIEVIELTE_MIT_ZUCKER = 7

export function lipid(): THREE.BufferGeometry {
  const m = new Modell().dazu(kugel(0.17, 10).translate(0.55, 0, 0), FARBE.zellmembran, 0.42)
  for (const seite of [-1, 1]) {
    m.dazu(schlauch([v(0.45, 0, seite * 0.05), v(0.25, 0.02, seite * 0.085), v(0.05, -0.01, seite * 0.07)], 0.036, 5, false, 5), '#ffe08a', 0.1)
  }
  return m.form()
}

/** Zuckerketten außen auf der Membran: daran erkennen sich Zellen gegenseitig. */
export function zuckerkette(): THREE.BufferGeometry {
  const m = new Modell()
  const glieder = [[0.72, 0], [0.88, 0.03], [1.04, 0], [1.18, 0.13], [1.31, 0.22], [1.18, -0.13], [1.33, -0.2]] as const
  glieder.forEach(([x, z], i) => m.dazu(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 6).translate(x, 0.08, z), i < 3 ? '#35d07f' : i % 2 ? '#ffc800' : '#ff8fc7', 0.08))
  return m.form()
}

function belegen(geo: THREE.BufferGeometry, anzahl: number): THREE.InstancedMesh {
  const n = new THREE.InstancedMesh(geo, BUNT, anzahl)
  n.castShadow = true
  n.receiveShadow = true
  n.frustumCulled = false
  return n
}

export class Membran {
  readonly netze: THREE.Object3D[]
  readonly #kern = new Wulst(glanz(FARBE.zellmembran, -0.12), 0, 0.6, -0.16)
  readonly #aussen = belegen(lipid(), HOECHSTENS)
  readonly #innen = belegen(lipid(), HOECHSTENS)
  readonly #zucker = belegen(zuckerkette(), Math.ceil(HOECHSTENS / JEDES_WIEVIELTE_MIT_ZUCKER))
  readonly #stuetzen = belegen(knubbel(0.13, 0.15, 4, 9), 80)
  readonly #hilf = new THREE.Object3D()

  constructor() {
    this.netze = [this.#kern.netz, this.#aussen, this.#innen, this.#zucker, this.#stuetzen]
    for (const n of this.netze) n.userData.begriff = 'zellmembran'
    const farbe = new THREE.Color()
    const toene = ['#ffffff', '#d9fbff', '#ffffff', '#b9f2e4', '#e6f4ff']
    for (const n of [this.#aussen, this.#innen]) for (let i = 0; i < HOECHSTENS; i++) n.setColorAt(i, farbe.set(toene[(i * 7) % 5]!))
    const stuetzen = ['#ff9d5c', '#b48cff', '#5cc8ff', '#ff86b8']
    const bunt = this.#stuetzen.geometry
    bunt.setAttribute('color', new THREE.BufferAttribute(new Float32Array(bunt.attributes.position!.count * 3).fill(1), 3))
    for (let i = 0; i < 80; i++) this.#stuetzen.setColorAt(i, farbe.set(stuetzen[i % 4]!))
  }

  /** Bruch treibt die Lipide nach einer Nekrose auseinander, tore sind Winkel, an denen Proteine sitzen. */
  aktualisieren(u: Umriss, tore: readonly number[], bruch: number): void {
    this.#kern.aktualisieren(u)
    this.#kern.netz.visible = bruch < 0.3
    const anzahl = Math.min(HOECHSTENS, Math.round((Math.PI * 2 * u.radius) / ABSTAND))
    const frei = (w: number): boolean => !tore.some((t) => Math.abs(Math.atan2(Math.sin(w - t), Math.cos(w - t))) * u.radius < TORBREITE)
    const zaehler = { aussen: 0, innen: 0, zucker: 0, stuetzen: 0 }
    for (let i = 0; i < anzahl; i++) {
      const w = (i / anzahl) * Math.PI * 2
      if (!frei(w)) continue
      const richtung = u.normale(w)
      const wackeln = 0.05 * Math.sin(u.zeit * 1.7 + i * 1.9)
      const weg = bruch * 3.2 * Math.abs(Math.sin(i * 12.9))
      this.#setzen(this.#aussen, zaehler.aussen++, u, w, weg, 0.42, richtung + wackeln)
      this.#setzen(this.#innen, zaehler.innen++, u, w, -weg * 0.6, 0.38, richtung + Math.PI - wackeln)
      if (i % JEDES_WIEVIELTE_MIT_ZUCKER === 3) this.#setzen(this.#zucker, zaehler.zucker++, u, w, weg, 0.42, richtung + wackeln * 2)
      if (i % 9 === 5 && zaehler.stuetzen < 80) this.#setzen(this.#stuetzen, zaehler.stuetzen++, u, w, -0.82 - weg, 0.3, richtung)
    }
    for (const [n, k] of [[this.#aussen, zaehler.aussen], [this.#innen, zaehler.innen], [this.#zucker, zaehler.zucker], [this.#stuetzen, zaehler.stuetzen]] as const) {
      n.count = k
      n.instanceMatrix.needsUpdate = true
    }
  }

  #setzen(ziel: THREE.InstancedMesh, i: number, u: Umriss, w: number, versatz: number, hoehe: number, richtung: number): void {
    u.punkt(w, versatz, hoehe, this.#hilf.position)
    this.#hilf.rotation.y = -richtung
    this.#hilf.updateMatrix()
    ziel.setMatrixAt(i, this.#hilf.matrix)
  }

  /** Lage und Anzahl ändern sich laufend, alte Hüllkugeln würden Treffer verschlucken. */
  trefferVorbereiten(): void {
    this.#kern.netz.geometry.boundingSphere = null
    for (const n of [this.#aussen, this.#innen, this.#zucker, this.#stuetzen]) n.boundingSphere = null
  }
}
