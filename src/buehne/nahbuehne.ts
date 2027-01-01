import * as THREE from 'three'
import type { NahBegriff } from '../inhalt/einzelteile.ts'
import { einzelstueck, type Einzelstueck } from './einzelstuecke.ts'
import { malerEinrichten } from './maler.ts'

/** Zeigt ein einzelnes Zellbestandteil groß, drehbar und mit den Bildschirmorten seiner Teile. */

const SICHTWINKEL = 30
const ZOOM = { von: 0.7, bis: 4 } as const

export interface Teilort { schluessel: string; x: number; y: number }

export class Nahbuehne {
  #maler: THREE.WebGLRenderer
  #szene = new THREE.Scene()
  #kamera = new THREE.PerspectiveCamera(SICHTWINKEL, 1, 0.05, 100)
  #halter = new THREE.Group()
  #stueck: Einzelstueck
  #drehung = 0.25
  #neigung: number
  #zoom = 1
  #zoomIst = 0.6
  #zeit = 0
  #zuletzt = 0
  #laeuft = 0
  /** Wiegt sich leicht hin und her, bis jemand selbst dreht. */
  #wiegen = true
  #breite = 1
  #hoehe = 1
  #nutzbar = 1
  beiBild: (() => void) | null = null

  constructor(leinwand: HTMLCanvasElement, begriff: NahBegriff) {
    this.#maler = malerEinrichten(leinwand, this.#szene, 0.5)
    this.#szene.background = new THREE.Color('#232529')
    this.#stueck = einzelstueck(begriff)
    this.#neigung = this.#stueck.neigung
    this.#halter.add(this.#stueck.form)
    this.#szene.add(this.#halter)
    const r = this.#stueck.radius
    const licht = new THREE.DirectionalLight('#ffffff', 2.6)
    licht.position.set(-r * 2, r * 4, r * 2)
    licht.castShadow = true
    licht.shadow.mapSize.set(2048, 2048)
    licht.shadow.normalBias = 0.01 * r
    const k = licht.shadow.camera
    k.left = k.bottom = -r * 1.5
    k.right = k.top = r * 1.5
    k.far = r * 10
    const gegen = new THREE.DirectionalLight('#8fb4ff', 0.7)
    gegen.position.set(r * 3, r, -r * 2)
    this.#szene.add(licht, gegen)
  }

  /** Rand ist der Platz links und rechts, den die Beschriftung braucht. */
  groesse(breite: number, hoehe: number, rand: number): void {
    this.#nutzbar = Math.max(0.3, (breite - 2 * rand) / Math.max(1, hoehe))
    this.#breite = Math.max(1, breite)
    this.#hoehe = Math.max(1, hoehe)
    this.#maler.setPixelRatio(Math.min(2, devicePixelRatio))
    this.#maler.setSize(this.#breite, this.#hoehe, false)
    this.#kamera.aspect = this.#breite / this.#hoehe
    this.#kamera.updateProjectionMatrix()
  }
  drehen(dx: number, dy: number): void {
    this.#wiegen = false
    this.#drehung += dx * 0.009
    this.#neigung = Math.min(1.55, Math.max(-1.2, this.#neigung + dy * 0.009))
  }
  zoomen(faktor: number): void { this.#zoom = Math.min(ZOOM.bis, Math.max(ZOOM.von, this.#zoom * faktor)) }

  orte(): Teilort[] {
    const p = new THREE.Vector3()
    return Object.entries(this.#stueck.orte).map(([schluessel, ort]) => {
      p.copy(ort)
      this.#halter.localToWorld(p).project(this.#kamera)
      return { schluessel, x: ((p.x + 1) / 2) * this.#breite, y: ((1 - p.y) / 2) * this.#hoehe }
    })
  }

  starten(): () => void {
    const bild = (zeit: number): void => {
      this.#laeuft = requestAnimationFrame(bild)
      const dt = Math.min(0.05, (zeit - this.#zuletzt) / 1000)
      this.#zuletzt = zeit
      this.#zeichnen(dt)
      this.beiBild?.()
    }
    this.#laeuft = requestAnimationFrame(bild)
    return () => {
      cancelAnimationFrame(this.#laeuft)
      this.#stueck.form.traverse((o) => (o as THREE.Mesh).geometry?.dispose())
      this.#maler.dispose()
      this.#maler.forceContextLoss()
    }
  }

  #zeichnen(dt: number): void {
    this.#zeit += dt
    this.#zoomIst += (this.#zoom - this.#zoomIst) * Math.min(1, dt * 9)
    this.#halter.rotation.y = this.#drehung + (this.#wiegen ? 0.16 * Math.sin(this.#zeit * 0.6) : 0)
    const seite = Math.min(1, this.#nutzbar)
    const ferne = (this.#stueck.radius * 1.12) / Math.sin(THREE.MathUtils.degToRad(SICHTWINKEL / 2)) / seite / this.#zoomIst
    this.#kamera.position.set(0, Math.sin(this.#neigung) * ferne, Math.cos(this.#neigung) * ferne)
    this.#kamera.lookAt(0, 0, 0)
    this.#maler.render(this.#szene, this.#kamera)
  }
}
