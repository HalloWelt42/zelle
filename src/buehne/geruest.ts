import * as THREE from 'three'
import { FARBE } from '../inhalt/farben.ts'
import { bodenhoehe } from './umriss.ts'
import { Modell, knubbel, kugel, schlauch, v } from './werkstatt.ts'

/** Was zwischen den großen Zellbestandteilen liegt: Zellskelett, Zentriolen, freie Proteine und wandernde Vesikel. */

const ROEHREN = 17
const VESIKEL = 20
const FREIE_PROTEINE = 620
const WINKEL = 4.35
const ABSTAND = 5.15
const PASTELL = ['#ff9ec4', '#ffd166', '#8ce99a', '#7cc8ff', '#c3a2ff', '#ffb38a', '#ffffff']

export class Zellgeruest {
  readonly gruppe = new THREE.Group()
  #stoff = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, clearcoat: 0.3, transparent: true })
  #skelett = new THREE.Mesh(new THREE.BufferGeometry(), this.#stoff)
  #proteine = new THREE.InstancedMesh(knubbel(0.1, 0.18, 3, 8), new THREE.MeshStandardMaterial({ roughness: 0.6, transparent: true }), FREIE_PROTEINE)
  #vesikel: THREE.InstancedMesh
  #wege: THREE.CatmullRomCurve3[] = []
  #gebautFuer = 0
  #hilf = new THREE.Object3D()

  constructor() {
    const form = new Modell().dazu(kugel(0.24, 14), '#ffffff')
    // Motorproteine laufen mit zwei Füßen auf der Röhre.
    for (const seite of [-1, 1]) form.dazu(schlauch([v(0, -0.2, 0), v(seite * 0.05, -0.32, 0), v(seite * 0.1, -0.42, 0)], 0.03, 8, false, 5), '#ffe14d')
    this.#vesikel = new THREE.InstancedMesh(form.form(), this.#stoff, VESIKEL)
    const farbe = new THREE.Color()
    for (let i = 0; i < VESIKEL; i++) this.#vesikel.setColorAt(i, farbe.set([FARBE.golgi, FARBE.er, '#ffd166', FARBE.aminosaeuren][i % 4]!))
    for (let i = 0; i < FREIE_PROTEINE; i++) this.#proteine.setColorAt(i, farbe.set(PASTELL[i % PASTELL.length]!))
    for (const n of [this.#vesikel, this.#proteine]) n.frustumCulled = false
    this.#vesikel.castShadow = this.#skelett.castShadow = true
    this.#skelett.receiveShadow = this.#proteine.receiveShadow = true
    this.#skelett.userData.begriff = this.#vesikel.userData.begriff = 'zellskelett'
    this.gruppe.add(this.#skelett, this.#proteine, this.#vesikel)
  }

  /** Ort der Zentriolen, von dort strahlen die Röhren aus. */
  ort(): THREE.Vector3 { return v(Math.cos(WINKEL) * ABSTAND, 0, Math.sin(WINKEL) * ABSTAND) }

  #bauen(radius: number): void {
    this.#gebautFuer = radius
    const m = new Modell()
    const mitte = this.ort()
    this.#wege = Array.from({ length: ROEHREN }, (_, i) => {
      const w = (i / ROEHREN) * Math.PI * 2 + 0.13
      const ende = v(Math.cos(w) * radius * 0.9, 0, Math.sin(w) * radius * 0.9)
      const bogen = 0.5 * Math.sin(i * 2.1)
      return new THREE.CatmullRomCurve3(Array.from({ length: 7 }, (_, k) => {
        const t = k / 6
        const p = mitte.clone().lerp(ende, t)
        p.x += Math.sin(t * Math.PI) * bogen
        p.z += Math.sin(t * Math.PI) * bogen * 0.6
        p.y = bodenhoehe(Math.hypot(p.x, p.z) / radius) + 0.14
        return p
      }))
    })
    this.#wege.forEach((weg, i) => m.dazu(new THREE.TubeGeometry(weg, 50, 0.055, 6), '#34c6a4', i % 2 ? 0.12 : 0.3))
    // Aktinfasern stützen die Membran von innen.
    for (let i = 0; i < 70; i++) {
      const w = (i / 70) * Math.PI * 2
      const r = radius - 1.15 - (i % 3) * 0.22
      const w2 = w + (i % 2 ? 1 : -1) * (1.5 / radius)
      const y = bodenhoehe(r / radius) + 0.12
      const r2 = r - 0.35
      m.dazu(schlauch([v(Math.cos(w) * r, y, Math.sin(w) * r), v(Math.cos(w2) * r2, bodenhoehe(r2 / radius) + 0.1, Math.sin(w2) * r2)], 0.032, 4, false, 5), '#ff8f7a', 0.15)
    }
    // Zwei Zentriolen im rechten Winkel, jede aus neun Dreierbündeln.
    const zentriole = (dreh: number, x: number): void => {
      for (let k = 0; k < 9; k++) {
        const w = (k / 9) * Math.PI * 2
        for (let j = 0; j < 3; j++) {
          const q = w + j * 0.2
          const r = 0.19 + j * 0.05
          const stab = new THREE.CylinderGeometry(0.03, 0.03, 0.62, 6).translate(Math.cos(q) * r, 0, Math.sin(q) * r)
          m.dazu(stab.rotateX(dreh).translate(mitte.x + x, 0.1, mitte.z), '#ffd000', j * 0.18)
        }
      }
    }
    zentriole(0, -0.28)
    zentriole(Math.PI / 2, 0.38)
    this.#skelett.geometry.dispose()
    this.#skelett.geometry = m.form()
    this.#proteineStreuen(radius)
  }

  #proteineStreuen(radius: number): void {
    this.#proteine.count = Math.min(FREIE_PROTEINE, Math.round(2.4 * radius ** 2))
    for (let i = 0; i < this.#proteine.count; i++) {
      const anteil = 0.9 * Math.sqrt((i + 0.5) / this.#proteine.count)
      const w = i * 2.39996 + Math.sin(i * 7.7) * 0.2
      this.#hilf.position.set(Math.cos(w) * anteil * radius, bodenhoehe(anteil) + 0.08, Math.sin(w) * anteil * radius)
      this.#hilf.rotation.set(i, i * 2, 0)
      this.#hilf.scale.setScalar(0.55 + 0.75 * Math.abs(Math.sin(i * 3.1)))
      this.#hilf.updateMatrix()
      this.#proteine.setMatrixAt(i, this.#hilf.matrix)
    }
    this.#proteine.instanceMatrix.needsUpdate = true
  }

  /** Bei Teilung oder Zelltod löst sich das Gerüst auf, sichtbar geht von 1 bis 0. */
  aktualisieren(zielradius: number, radius: number, zeit: number, sichtbar: number): void {
    if (this.#gebautFuer !== zielradius) this.#bauen(zielradius)
    this.gruppe.visible = sichtbar > 0.02
    this.gruppe.scale.set(radius / zielradius, 1, radius / zielradius)
    this.#stoff.opacity = (this.#proteine.material as THREE.MeshStandardMaterial).opacity = sichtbar
    const p = new THREE.Vector3()
    for (let i = 0; i < VESIKEL; i++) {
      const hin = (zeit * (0.035 + (i % 4) * 0.008) + i * 0.37) % 1
      const t = i % 3 === 0 ? 1 - hin : hin
      this.#wege[(i * 5) % ROEHREN]!.getPoint(t, p)
      this.#hilf.position.set(p.x, p.y + 0.42, p.z)
      this.#hilf.rotation.set(0, i, 0.14 * Math.sin(zeit * 6 + i))
      this.#hilf.scale.setScalar(Math.max(0.01, Math.min(1, hin * 9, (1 - hin) * 9)) * (0.75 + (i % 3) * 0.15))
      this.#hilf.updateMatrix()
      this.#vesikel.setMatrixAt(i, this.#hilf.matrix)
    }
    this.#vesikel.instanceMatrix.needsUpdate = true
  }
  trefferVorbereiten(): void { this.#vesikel.boundingSphere = null }
}
