import * as THREE from 'three'
import type { Spielstand, Vorrat } from '../kern/typen.ts'
import { molekuelGeometrie, strangGeometrie, virusGeometrie } from './molekuele.ts'
import type { Umriss } from './umriss.ts'
import { BUNT, glanz } from './werkstatt.ts'

const hilf = new THREE.Object3D()
const punkt = new THREE.Vector3()

/** Molekülstrom durch die Tore eines Vorrats. */
export class Strom {
  readonly netz: THREE.InstancedMesh
  #teilchen: { tor: number; weg: number; tempo: number; seite: number }[]
  static readonly JE_TOR = 7
  static readonly HOECHSTENS = 105

  constructor(readonly vorrat: Vorrat) {
    this.netz = new THREE.InstancedMesh(molekuelGeometrie(vorrat), BUNT, Strom.HOECHSTENS)
    this.netz.castShadow = true
    this.netz.frustumCulled = false
    this.#teilchen = Array.from({ length: Strom.HOECHSTENS }, (_, i) => ({
      tor: i, weg: Math.random(), tempo: 0.13 + Math.random() * 0.09, seite: Math.random() * 2 - 1,
    }))
  }

  aktualisieren(u: Umriss, tore: readonly number[], offen: boolean, dt: number): void {
    const anzahl = offen ? Math.min(Strom.HOECHSTENS, tore.length * Strom.JE_TOR) : 0
    this.netz.count = anzahl
    for (let i = 0; i < anzahl; i++) {
      const t = this.#teilchen[i]!
      t.weg = (t.weg + dt * t.tempo) % 1
      const winkel = tore[t.tor % tore.length]!
      const abstand = 2.9 - t.weg * 6.6
      const streuung = Math.abs(abstand) < 0.9 ? 0.02 : 0.16 * Math.min(1, (Math.abs(abstand) - 0.9) / 1.6)
      u.punkt(winkel + t.seite * streuung, abstand, 0.35, hilf.position)
      const rand = Math.min(1, t.weg * 8, (1 - t.weg) * 5)
      hilf.scale.setScalar(rand * 1.45)
      hilf.rotation.set(0.5, u.zeit * 0.8 + i, 0.3)
      hilf.updateMatrix()
      this.netz.setMatrixAt(i, hilf.matrix)
    }
    this.netz.instanceMatrix.needsUpdate = true
  }
}

interface Virusteilchen { winkel: number; abstand: number; ziel: number; drift: number; lage: 'da' | 'hinein' | 'weg' }

/** Viren vor der Membran und die Virus-RNA im Zellplasma. */
export class Befall {
  readonly aussen: THREE.InstancedMesh
  readonly rna: THREE.InstancedMesh
  readonly kopien: THREE.InstancedMesh
  #viren: Virusteilchen[] = []
  #orte: { winkel: number; anteil: number; dreh: number }[]
  static readonly AUSSEN = 48
  static readonly INNEN = 70

  constructor() {
    const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, clearcoat: 0.6, flatShading: true })
    this.aussen = new THREE.InstancedMesh(virusGeometrie(), mat, Befall.AUSSEN)
    this.kopien = new THREE.InstancedMesh(virusGeometrie(), mat, Befall.INNEN)
    this.rna = new THREE.InstancedMesh(strangGeometrie(0.07), glanz('#9ed600'), Befall.INNEN)
    for (const n of [this.aussen, this.kopien, this.rna]) {
      n.castShadow = true
      n.frustumCulled = false
      n.count = 0
    }
    this.#orte = Array.from({ length: Befall.INNEN }, (_, i) => ({
      winkel: i * 2.39996 + 0.7, anteil: 0.45 + 0.43 * Math.sqrt(((i * 7) % Befall.INNEN) / Befall.INNEN), dreh: i * 1.7,
    }))
  }

  abgleichen(s: Spielstand, eingedrungen: number): void {
    for (let i = 0; i < eingedrungen; i++) {
      const v = this.#viren.find((x) => x.lage === 'da')
      if (v) v.lage = 'hinein'
    }
    const da = this.#viren.filter((v) => v.lage === 'da')
    for (let i = Math.min(s.virenAussen, Befall.AUSSEN); i < da.length; i++) da[i]!.lage = 'weg'
    for (let i = da.length; i < Math.min(s.virenAussen, Befall.AUSSEN - 8); i++) {
      this.#viren.push({
        winkel: Math.random() * Math.PI * 2, abstand: 7 + Math.random() * 3, ziel: 0.95 + Math.random() * 1.3,
        drift: (Math.random() - 0.5) * 0.09, lage: 'da',
      })
    }
  }
  leeren(): void { this.#viren = [] }

  aktualisieren(u: Umriss, s: Spielstand, dt: number): void {
    for (const v of this.#viren) {
      v.winkel += v.drift * dt
      const ziel = v.lage === 'da' ? v.ziel : v.lage === 'hinein' ? -3.5 : 9
      v.abstand += Math.sign(ziel - v.abstand) * Math.min(Math.abs(ziel - v.abstand), dt * 1.7)
    }
    this.#viren = this.#viren.filter((v) => !(v.lage === 'hinein' && v.abstand <= -3.4) && !(v.lage === 'weg' && v.abstand >= 8.9)).slice(0, Befall.AUSSEN)
    this.aussen.count = this.#viren.length
    this.#viren.forEach((v, i) => {
      u.punkt(v.winkel, v.abstand + 0.12 * Math.sin(u.zeit * 2 + i), 0.5, hilf.position)
      hilf.rotation.set(u.zeit * 0.5 + i, u.zeit * 0.4, i)
      hilf.scale.setScalar(v.lage === 'hinein' ? Math.max(0.01, Math.min(1, (v.abstand + 3.5) / 2.5)) : 1.15)
      hilf.updateMatrix()
      this.aussen.setMatrixAt(i, hilf.matrix)
    })
    this.aussen.instanceMatrix.needsUpdate = true
    this.#innen(this.rna, u, Math.ceil(s.virusRna / 2), 0, 1)
    this.#innen(this.kopien, u, Math.floor(s.virusRna / 6), 31, 0.75)
  }

  #innen(netz: THREE.InstancedMesh, u: Umriss, anzahl: number, versatz: number, groesse: number): void {
    netz.count = Math.min(Befall.INNEN, anzahl)
    for (let i = 0; i < netz.count; i++) {
      const o = this.#orte[(i + versatz) % Befall.INNEN]!
      u.punkt(o.winkel + 0.05 * Math.sin(u.zeit * 0.7 + i), 0, 0, punkt)
      hilf.position.copy(punkt).multiplyScalar(o.anteil)
      hilf.position.y = 0.75 + 0.12 * Math.sin(u.zeit * 1.3 + i)
      hilf.rotation.set(0, o.dreh + 0.3 * Math.sin(u.zeit + i), 0)
      hilf.scale.setScalar(groesse)
      hilf.updateMatrix()
      netz.setMatrixAt(i, hilf.matrix)
    }
    netz.instanceMatrix.needsUpdate = true
  }
}

/** Interferon breitet sich als Ring aus vielen Botenstoff-Kügelchen aus. */
export class Signal {
  readonly netz: THREE.InstancedMesh
  #alter = Infinity
  static readonly ANZAHL = 90
  constructor() {
    this.netz = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 10, 8), glanz('#b44dff', 0.15), Signal.ANZAHL)
    this.netz.frustumCulled = false
    this.netz.count = 0
  }
  ausloesen(): void { this.#alter = 0 }
  aktualisieren(u: Umriss, dt: number): void {
    this.#alter += dt
    const dauer = 4.5
    this.netz.count = this.#alter < dauer ? Signal.ANZAHL : 0
    for (let i = 0; i < this.netz.count; i++) {
      const welle = (i % 3) * 0.5
      const t = Math.max(0, this.#alter - welle) / (dauer - 1)
      u.punkt((i / Signal.ANZAHL) * Math.PI * 2 * 3.03, t * 9, 0.9, hilf.position)
      hilf.rotation.set(0, 0, 0)
      hilf.scale.setScalar(Math.max(0.001, Math.min(1, t * 8) * (1 - t)) * 1.4)
      hilf.updateMatrix()
      this.netz.setMatrixAt(i, hilf.matrix)
    }
    this.netz.instanceMatrix.needsUpdate = true
  }
}
