import * as THREE from 'three'
import type { Bauteil } from '../kern/typen.ts'
import { PLAETZE } from '../kern/gewebe/karte.ts'
import { herdAuf, zelleAuf } from '../kern/gewebe/lage.ts'
import type { Gewebestand, Herd, Koerperzelle } from '../kern/gewebe/typen.ts'
import { BAUTEIL_FARBE, BERUF_FARBE, FARBE } from '../inhalt/farben.ts'
import { Blick, sonneStellen } from './blick.ts'
import { gewebestoff } from './formen.ts'
import { malerEinrichten } from './maler.ts'
import { virusGeometrie } from './molekuele.ts'
import { GEFAESS, MASSSTAB, PLATZUMRISSE, RANDZELLEN, aufBuehne, kissen } from './waben.ts'
import { BUNT, Modell, knubbel, kugel, netz, schlauch } from './werkstatt.ts'

/** Zeigt das ganze Gewebe von oben. Kennt keine Regeln und verändert nie den Stand. */

const WELT = { grund: '#1e2023', rand: '#35383d', platz: '#4b4f57', frei: '#5d626b', gewaehlt: '#8b919b', licht: 2.3, umgebung: 0.34 } as const
const WEITE = 4.75 * MASSSTAB
const ZOOM_HOECHSTENS = 5
/** Größe einer Zelle im Verhältnis zu ihrem Platz. */
const ZELLMASS: readonly number[] = [0.9, 0.9, 0.95, 1]
const TEILCHEN_HOECHSTENS = 26
const BLUTKOERPERCHEN = 90
/** Richtungen, in die sich das Gefäß am Ende verzweigt. */
const KAPILLAREN: readonly number[] = [-1.05, 0, 1.05]

interface Zellform { schluessel: string; gruppe: THREE.Group; alter: number }
interface Herdform { art: Herd['art']; menge: THREE.InstancedMesh; anzahl: number }

/** Ein Ort innerhalb eines Platzes, für den ein Schild oder eine Marke gebraucht wird. */
export interface Platzort { platz: number; x: number; y: number; radius: number }

export class Gewebebuehne {
  #renderer: THREE.WebGLRenderer
  #szene = new THREE.Scene()
  #blick = new Blick(ZOOM_HOECHSTENS)
  #licht = new THREE.DirectionalLight('#ffffff', WELT.licht)
  #boeden: THREE.MeshStandardMaterial[] = []
  #zellen = new Map<number, Zellform>()
  #herde = new Map<number, Herdform>()
  #streifen = new Map<number, THREE.Mesh>()
  #blut: { netz: THREE.InstancedMesh; kurve: THREE.Curve<THREE.Vector3> }
  #formen = { virus: virusGeometrie().scale(1.5, 1.5, 1.5), bakterium: bakterium() }
  #stand: Gewebestand | null = null
  #gewaehlt: number | null = null
  #frei: ReadonlySet<number> = new Set()
  #zeit = 0
  #zuletzt = 0
  #laeuft = 0
  bewegt = true
  /** Solange das Innere einer Zelle davorliegt, muss nichts gezeichnet werden. */
  verdecktGanz = false
  /** Darauf richtet sich der Blick, sonst ist alles zu sehen. */
  fokus: number | null = null
  beiBild: (() => void) | null = null

  constructor(leinwand: HTMLCanvasElement) {
    this.#renderer = malerEinrichten(leinwand, this.#szene, WELT.umgebung)
    this.#szene.background = new THREE.Color(WELT.grund)
    this.#licht.castShadow = true
    this.#licht.shadow.mapSize.set(2048, 2048)
    this.#licht.shadow.radius = 4
    this.#licht.shadow.normalBias = 0.12
    this.#szene.add(this.#licht, this.#licht.target)
    sonneStellen(this.#licht, WEITE * 0.5)
    this.#landschaft()
    this.#blut = this.#blutgefaess()
    this.#blick.springen()
  }

  #landschaft(): void {
    const aussen = new Modell()
    for (const r of RANDZELLEN) {
      const ort = aufBuehne(r.mitte, -0.5)
      const farbe = new THREE.Color(WELT.rand).lerp(new THREE.Color(WELT.grund), 0.25 + 0.75 * r.ferne)
      aussen.dazu(kissen(r.umriss, 1.6, 1.1).translate(ort.x, ort.y, ort.z), farbe)
    }
    this.#szene.add(aussen.netz(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })))
    PLAETZE.forEach((p, i) => {
      const stoff = gewebestoff()
      stoff.color.set(WELT.platz)
      const m = netz(kissen(PLATZUMRISSE[i]!, 1.8, 1.2), stoff)
      m.position.copy(aufBuehne(p))
      this.#szene.add(m)
      this.#boeden.push(stoff)
    })
  }

  /** Das Gefäß liegt zwischen den Zellen und verzweigt sich am Ende in feine Kapillaren. */
  #blutgefaess(): { netz: THREE.InstancedMesh; kurve: THREE.Curve<THREE.Vector3> } {
    const punkte = GEFAESS.map((p) => aufBuehne(p))
    const ende = punkte.at(-1)!
    const rot = (dunkler: number): THREE.Color => new THREE.Color(FARBE.blut).lerp(new THREE.Color('#14060a'), dunkler)
    const grund = new THREE.MeshStandardMaterial({ color: rot(0.66), roughness: 1 })
    const wand = new THREE.MeshStandardMaterial({ color: rot(0.28), roughness: 0.75 })
    const flach = (geo: THREE.BufferGeometry, hoehe: number): THREE.BufferGeometry => geo.scale(1, 0.18, 1).translate(0, hoehe, 0)
    const teile = [
      netz(flach(schlauch(punkte, 4.1, 240, false, 24), -0.55), wand), netz(flach(kugel(4.1, 28).translate(ende.x, 0, ende.z), -0.55), wand),
      netz(flach(schlauch(punkte, 3.3, 240, false, 24), -0.3), grund), netz(flach(kugel(3.3, 28).translate(ende.x, 0, ende.z), -0.3), grund),
      ...KAPILLAREN.map((w) => {
        const schritt = (weite: number, dreh: number): THREE.Vector3 => ende.clone().add(new THREE.Vector3(Math.cos(w + dreh) * weite, -0.1, Math.sin(w + dreh) * weite))
        return netz(schlauch([schritt(2.5, 0), schritt(5.6, 0.1), schritt(10, -0.12), schritt(15, 0.14)], 0.42, 40, false, 8), wand)
      }),
    ]
    const zelle = new THREE.TorusGeometry(0.62, 0.38, 12, 22).rotateX(Math.PI / 2)
    const blut = new THREE.InstancedMesh(zelle, new THREE.MeshPhysicalMaterial({ color: '#f2495e', roughness: 0.5, clearcoat: 0.3 }), BLUTKOERPERCHEN)
    blut.frustumCulled = false
    this.#szene.add(...teile, blut)
    return { netz: blut, kurve: new THREE.CatmullRomCurve3(punkte, false, 'centripetal') }
  }

  groesse(breite: number, hoehe: number): void {
    this.#blick.groesse(breite, hoehe)
    this.#renderer.setPixelRatio(Math.min(2, devicePixelRatio))
    this.#renderer.setSize(this.#blick.breite, this.#blick.hoehe, false)
  }
  zoomen(faktor: number, x?: number, y?: number): void { this.#blick.zoomen(faktor, x, y) }
  verschieben(dx: number, dy: number): void { this.#blick.verschieben(dx, dy) }
  ganz(): void { this.#blick.ganz() }

  waehlen(platz: number | null): void { this.#gewaehlt = platz }
  /** Plätze, auf denen sich gerade jemand ansiedeln könnte, sind etwas heller. */
  freieZeigen(plaetze: ReadonlySet<number>): void { this.#frei = plaetze }

  zeigen(s: Gewebestand): void {
    this.#stand = s
    for (const z of s.zellen) this.#zelleAbgleichen(z)
    for (const [platz, f] of this.#zellen) if (!zelleAuf(s, platz)) { this.#szene.remove(f.gruppe); this.#zellen.delete(platz) }
    for (const h of s.herde) this.#herdAbgleichen(h)
    for (const [platz, f] of this.#herde) if (!herdAuf(s, platz)) { this.#szene.remove(f.menge); f.menge.dispose(); this.#herde.delete(platz) }
    this.#streifenAbgleichen(s)
  }

  #zelleAbgleichen(z: Koerperzelle): void {
    const schluessel = `${z.beruf} ${z.groesse} ${Object.values(z.bauteile).join()}`
    const alt = this.#zellen.get(z.platz)
    if (alt?.schluessel === schluessel) return
    if (alt) this.#szene.remove(alt.gruppe)
    const gruppe = zellgestalt(z)
    gruppe.position.copy(aufBuehne(PLAETZE[z.platz]!, 1.3))
    this.#szene.add(gruppe)
    this.#zellen.set(z.platz, { schluessel, gruppe, alter: alt ? alt.alter : 0 })
  }

  #herdAbgleichen(h: Herd): void {
    let f = this.#herde.get(h.platz)
    if (f && f.art !== h.art) { this.#szene.remove(f.menge); f = undefined }
    if (!f) {
      const menge = new THREE.InstancedMesh(this.#formen[h.art], BUNT, TEILCHEN_HOECHSTENS)
      menge.frustumCulled = false
      menge.castShadow = true
      this.#szene.add(menge)
      f = { art: h.art, menge, anzahl: 0 }
      this.#herde.set(h.platz, f)
    }
    f.anzahl = Math.min(TEILCHEN_HOECHSTENS, 2 + Math.ceil(h.last / 3.2))
  }

  /** Fresszellen im Einsatz kriechen sichtbar vom eigenen Platz zum Herd und zurück. */
  #streifenAbgleichen(s: Gewebestand): void {
    const unterwegs = new Set(s.zellen.filter((z) => z.einsatz).map((z) => z.platz))
    for (const platz of unterwegs) {
      if (this.#streifen.has(platz)) continue
      const m = new Modell().dazu(knubbel(2.3, 0.2, platz, 30).scale(1, 0.5, 1), FARBE.lysosom, -0.1)
      for (let i = 0; i < 5; i++) m.dazu(kugel(0.5).translate(Math.cos(i * 1.26) * 1.2, 0.95, Math.sin(i * 1.26) * 1.2), FARBE.lysosom, 0.55)
      m.dazu(kugel(0.85, 18).translate(0, 0.9, 0), FARBE.zellkern, 0.1)
      const koerper = m.netz()
      this.#szene.add(koerper)
      this.#streifen.set(platz, koerper)
    }
    for (const [platz, m] of this.#streifen) if (!unterwegs.has(platz)) { this.#szene.remove(m); m.geometry.dispose(); this.#streifen.delete(platz) }
  }

  starten(): () => void {
    const bild = (zeit: number): void => {
      this.#laeuft = requestAnimationFrame(bild)
      const dt = Math.min(0.05, (zeit - this.#zuletzt) / 1000)
      this.#zuletzt = zeit
      if (!this.verdecktGanz) this.#zeichnen(dt)
      this.beiBild?.()
    }
    this.#laeuft = requestAnimationFrame(bild)
    return () => {
      cancelAnimationFrame(this.#laeuft)
      this.#renderer.dispose()
    }
  }

  #zeichnen(dt: number): void {
    const s = this.#stand
    if (!s) return
    this.#zeit += dt
    this.#boedenFaerben(s, dt)
    for (const [platz, f] of this.#zellen) {
      f.alter += dt
      const t = Math.min(1, f.alter / 0.8)
      const auf = 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2
      const atmen = 1 + 0.008 * Math.sin(this.#zeit * 1.6 + platz)
      f.gruppe.scale.setScalar(Math.max(0.001, auf) * atmen)
      // Wer unterwegs ist, lässt seinen Platz leer zurück.
      f.gruppe.visible = !this.#streifen.has(platz)
    }
    this.#herdeBewegen()
    this.#streifenBewegen(s, dt)
    this.#blutBewegen()
    const fokus = this.fokus === null ? null : aufBuehne(PLAETZE[this.fokus]!)
    this.#blick.fuehren(dt, { weite: WEITE, fokus, naehe: 0.52, verdecktUnten: 0 })
    this.#renderer.render(this.#szene, this.#blick.kamera)
  }

  #boedenFaerben(s: Gewebestand, dt: number): void {
    const mix = Math.min(1, dt * 6)
    this.#boeden.forEach((b, platz) => {
      const herd = herdAuf(s, platz)
      const farbe = new THREE.Color(this.#frei.has(platz) ? WELT.frei : WELT.platz)
      if (herd) farbe.lerp(new THREE.Color(FARBE[herd.art]), 0.35)
      if (platz === this.#gewaehlt) farbe.lerp(new THREE.Color(WELT.gewaehlt), 0.85)
      b.color.lerp(farbe, mix)
    })
  }

  #herdeBewegen(): void {
    const lage = new THREE.Object3D()
    for (const [platz, f] of this.#herde) {
      const mitte = aufBuehne(PLAETZE[platz]!, this.#zellen.has(platz) ? 4.2 : 2.1)
      for (let i = 0; i < f.anzahl; i++) {
        const winkel = i * 2.39996 + platz
        const weite = 3.5 * Math.sqrt((i + 0.4) / TEILCHEN_HOECHSTENS)
        const zittern = this.bewegt ? 0.22 : 0
        lage.position.set(
          mitte.x + Math.cos(winkel) * weite + zittern * Math.sin(this.#zeit * 1.9 + i * 1.7),
          mitte.y,
          mitte.z + Math.sin(winkel) * weite + zittern * Math.cos(this.#zeit * 1.6 + i * 2.3))
        lage.rotation.set(0, winkel * 3 + this.#zeit * 0.3, 0)
        lage.updateMatrix()
        f.menge.setMatrixAt(i, lage.matrix)
      }
      f.menge.count = f.anzahl
      f.menge.instanceMatrix.needsUpdate = true
    }
  }

  #streifenBewegen(s: Gewebestand, dt: number): void {
    for (const [platz, m] of this.#streifen) {
      const e = zelleAuf(s, platz)?.einsatz
      if (!e) continue
      const daheim = aufBuehne(PLAETZE[platz]!, 2.6)
      const ziel = aufBuehne(PLAETZE[e.ziel]!, 2.9)
      const anteil = e.weg === 'dort' ? 1 : Math.min(1, (s.stand - e.beginn) / Math.max(1, e.ankunft - e.beginn))
      const ort = e.weg === 'zurueck' ? ziel.lerp(daheim, anteil) : daheim.lerp(ziel, anteil)
      if (e.weg === 'dort') ort.add(new THREE.Vector3(Math.cos(this.#zeit * 0.8 + platz) * 1.9, 0, Math.sin(this.#zeit * 0.8 + platz) * 1.9))
      // Der Stand kommt mehrmals je Sekunde, dazwischen gleitet die Zelle weiter.
      if (m.position.lengthSq() === 0) m.position.copy(ort)
      m.position.lerp(ort, Math.min(1, dt * 7))
      const puls = Math.sin(this.#zeit * 3.2 + platz) * 0.07
      m.scale.set(1 + puls, 1, 1 - puls)
    }
  }

  #blutBewegen(): void {
    const lage = new THREE.Object3D()
    const fluss = this.bewegt ? this.#zeit * 0.014 : 0
    for (let i = 0; i < BLUTKOERPERCHEN; i++) {
      const t = (i / BLUTKOERPERCHEN + fluss) % 1
      this.#blut.kurve.getPointAt(t, lage.position)
      lage.position.x += Math.sin(i * 7.3) * 0.9
      lage.position.z += Math.cos(i * 4.1) * 1.9
      lage.position.y = 0.95
      lage.rotation.set(Math.sin(i * 3.1) * 0.5, i, Math.cos(i * 1.3) * 0.5)
      lage.scale.setScalar(Math.min(1, (1 - t) * 9, t * 9))
      lage.updateMatrix()
      this.#blut.netz.setMatrixAt(i, lage.matrix)
    }
    this.#blut.netz.instanceMatrix.needsUpdate = true
  }

  /** Bildschirmort eines Platzes und sein ungefährer Halbmesser in Pixeln. */
  ort(platz: number): Platzort {
    const mitte = aufBuehne(PLAETZE[platz]!, 1.5)
    const { x, y } = this.#blick.aufSchirm(mitte)
    const rand = this.#blick.aufSchirm(mitte.add(new THREE.Vector3(MASSSTAB / 2, 0, 0)))
    return { platz, x, y, radius: rand.x - x }
  }

  /** Was liegt unter diesem Punkt? Ein Platz, das Blutgefäß oder nichts. */
  treffer(x: number, y: number): number | 'blutgefaess' | null {
    const boden = this.#blick.amBoden(x, y)
    if (!boden) return null
    const p = { x: boden.x / MASSSTAB, y: boden.z / MASSSTAB }
    const weg = (a: { x: number; y: number }): number => Math.hypot(a.x - p.x, a.y - p.y)
    const platz = PLAETZE.reduce((a, b) => (weg(b) < weg(a) ? b : a))
    if (GEFAESS.some((g) => weg(g) < weg(platz))) return 'blutgefaess'
    return weg(platz) < 0.75 ? platz.nummer : null
  }
}

/** Kleine Kapseln mit einem Geißelfaden. */
function bakterium(): THREE.BufferGeometry {
  const m = new Modell().dazu(new THREE.CapsuleGeometry(0.42, 1, 8, 18).rotateZ(Math.PI / 2), FARBE.bakterium, 0.08)
  const faden = Array.from({ length: 7 }, (_, i) => new THREE.Vector3(-0.85 - i * 0.2, 0, Math.sin(i * 1.5) * 0.18))
  return m.dazu(schlauch(faden, 0.06, 24, false, 6), FARBE.bakterium, 0.45).form()
}

/** Eine eigene Zelle aus der Ferne: Membran und Zellplasma in der Farbe des Berufs, darin die Zellbestandteile. */
function zellgestalt(z: Koerperzelle): THREE.Group {
  const mass = ZELLMASS[z.groesse] ?? 1
  const farbe = BERUF_FARBE[z.beruf]
  const umriss = PLATZUMRISSE[z.platz]!.map((p) => ({ x: p.x * mass, y: p.y * mass }))
  const m = new Modell()
    .dazu(kissen(umriss, 1.7, 1.1), farbe, -0.42)
    .dazu(schlauch(umriss.map((p) => new THREE.Vector3(p.x * 0.93, 0.6, p.y * 0.93)), 0.5, 120, true, 10), farbe, 0.2)
    .dazu(kugel(1.5, 28).scale(1, 0.7, 1).translate(0, 1.25, 0), farbe, 0.32)
    .dazu(kugel(0.5, 14).translate(0.35, 2, -0.2), farbe, -0.3)
  let i = 0
  for (const [art, anzahl] of Object.entries(z.bauteile) as [Bauteil, number][]) {
    const klein = art === 'glucosetransporter' || art === 'aminotransporter' || art === 'fettrezeptor'
    if (klein) continue
    for (let k = 0; k < anzahl; k++, i++) {
      const winkel = i * 2.39996 + z.platz
      const weite = (2.15 + 0.75 * ((i * 0.618) % 1)) * mass
      const form = art === 'mitochondrium' ? new THREE.CapsuleGeometry(0.36, 0.6, 6, 12).rotateX(Math.PI / 2).rotateY(winkel) : kugel(art === 'ribosom' ? 0.34 : 0.5)
      m.dazu(form.translate(Math.cos(winkel) * weite, 1.35, Math.sin(winkel) * weite), BAUTEIL_FARBE[art], 0.25)
    }
  }
  const gruppe = new THREE.Group()
  gruppe.add(m.netz())
  return gruppe
}
