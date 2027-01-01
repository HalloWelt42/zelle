import * as THREE from 'three'

/** Kameraführung für alle Bühnen, die von oben gezeigt werden: heranholen, verschieben, auf etwas richten. */

const SICHTWINKEL = 32
const EBENE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)

export interface Fuehrung {
  /** Halbe Weite dessen, was ohne Zoom ganz zu sehen sein soll. */
  weite: number
  /** Darauf richtet sich der Blick von selbst. */
  fokus: THREE.Vector3 | null
  /** Wie nah der Blick dabei herangeht, als Anteil der ganzen Entfernung. */
  naehe: number
  /** Anteil der Leinwand, den ein Fenster unten verdeckt. */
  verdecktUnten: number
}

export class Blick {
  readonly kamera = new THREE.PerspectiveCamera(SICHTWINKEL, 1, 1, 600)
  breite = 1
  hoehe = 1
  #ort = new THREE.Vector3()
  #ferne = 60
  #mitte = new THREE.Vector3()
  #zoom = 1
  #weite = 1
  #verdeckt = 0
  /** Nach einer Geste folgt die Kamera sofort, sonst gleitet sie. */
  #eilig = 0
  #strahl = new THREE.Raycaster()

  constructor(private zoomHoechstens: number) {}

  groesse(breite: number, hoehe: number): void {
    this.breite = Math.max(1, breite)
    this.hoehe = Math.max(1, hoehe)
    this.kamera.aspect = this.breite / this.hoehe
    this.kamera.updateProjectionMatrix()
  }

  get #jePixel(): number { return (2 * this.#ferne * Math.tan(THREE.MathUtils.degToRad(SICHTWINKEL / 2))) / this.hoehe }

  /** Vergrößert so, dass der Punkt unter Maus oder Fingern stehen bleibt. Ohne Ort um die Bildmitte. */
  zoomen(faktor: number, x = this.breite / 2, y = this.hoehe / 2): void {
    const neu = Math.min(this.zoomHoechstens, Math.max(1, this.#zoom * faktor))
    const anteil = 1 - this.#zoom / neu
    this.#mitte.x += (x - this.breite / 2) * this.#jePixel * anteil
    this.#mitte.z += (y - this.hoehe / 2) * this.#jePixel * anteil
    this.#zoom = neu
    this.#begrenzen()
  }
  verschieben(dx: number, dy: number): void {
    this.#mitte.x -= dx * this.#jePixel
    this.#mitte.z -= dy * this.#jePixel
    this.#begrenzen()
  }
  ganz(): void {
    this.#zoom = 1
    this.#mitte.set(0, 0, 0)
  }
  /** Was gezeigt wird, bleibt immer im Bild. */
  #begrenzen(): void {
    this.#eilig = 0.5
    this.#mitte.clampLength(0, this.#weite * 1.15 * (1 - 1 / this.#zoom))
  }

  /** Springt beim nächsten Bild ans Ziel, statt hinzugleiten. */
  springen(): void { this.#ferne = 0 }

  fuehren(dt: number, f: Fuehrung): void {
    this.#weite = f.weite
    const ganz = f.weite / Math.tan(THREE.MathUtils.degToRad(SICHTWINKEL / 2)) / Math.min(1, this.kamera.aspect)
    const ziel = f.fokus ? f.fokus.clone().setY(0) : this.#mitte.clone()
    const ferne = f.fokus ? ganz * f.naehe : ganz / (1 - 0.75 * f.verdecktUnten) / this.#zoom
    this.#eilig = Math.max(0, this.#eilig - dt)
    const mix = this.#ferne === 0 ? 1 : Math.min(1, dt * (this.#eilig > 0 ? 14 : 2.6))
    this.#ort.lerp(ziel, mix)
    this.#ferne += (ferne - this.#ferne) * mix
    this.#verdeckt += (f.verdecktUnten - this.#verdeckt) * mix
    if (this.#verdeckt > 0.002) {
      this.kamera.setViewOffset(this.breite, this.hoehe, 0, (this.#verdeckt * this.hoehe) / 2, this.breite, this.hoehe)
    } else if (this.kamera.view?.enabled) this.kamera.clearViewOffset()
    // Fast senkrecht von oben, gerade so weit gekippt, dass Höhen und Schatten sichtbar werden.
    this.kamera.position.set(this.#ort.x, this.#ferne * 0.985, this.#ort.z + this.#ferne * 0.17)
    this.kamera.lookAt(this.#ort)
    this.kamera.updateMatrixWorld()
  }

  aufSchirm(ort: THREE.Vector3): { x: number; y: number } {
    const p = ort.clone().project(this.kamera)
    return { x: ((p.x + 1) / 2) * this.breite, y: ((1 - p.y) / 2) * this.hoehe }
  }
  strahl(x: number, y: number): THREE.Raycaster {
    this.#strahl.setFromCamera(new THREE.Vector2((x / this.breite) * 2 - 1, 1 - (y / this.hoehe) * 2), this.kamera)
    return this.#strahl
  }
  /** Der Ort auf dem Boden unter einem Punkt der Leinwand. */
  amBoden(x: number, y: number): THREE.Vector3 | null {
    return this.strahl(x, y).ray.intersectPlane(EBENE, new THREE.Vector3())
  }
}

/** Sonne von links oben, deren Schatten genau den gezeigten Ausschnitt abdecken. */
export function sonneStellen(licht: THREE.DirectionalLight, R: number): void {
  const weite = R * 3
  licht.position.set(-R * 1.1, R * 2.4, -R)
  const k = licht.shadow.camera
  if (k.right === weite) return
  k.left = k.bottom = -weite
  k.right = k.top = weite
  k.far = R * 7
  k.updateProjectionMatrix()
}
