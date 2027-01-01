import * as THREE from 'three'
import type { Auftrag, Ausgang, Bauteil, NachbarZustand, Spielstand, Vorrat } from '../kern/typen.ts'
import { stationVon, virusAnteil } from '../kern/raten.ts'
import { AUFNAHME, INNERE_BAUTEILE, MEMBRAN_BAUTEILE, radius } from '../kern/werte.ts'
import { BAUPLAN_FARBE, FARBE } from '../inhalt/farben.ts'
import type { Begriff } from '../inhalt/lexikon.ts'
import { Blick, sonneStellen } from './blick.ts'
import { PLATZBEDARF, bauteilForm, erAbschnitt, gewebestoff, nachbarForm, zellkern } from './formen.ts'
import { Zellgeruest } from './geruest.ts'
import { malerEinrichten } from './maler.ts'
import { Membran } from './membran.ts'
import { strangGeometrie } from './molekuele.ts'
import { Befall, Signal, Strom } from './teilchen.ts'
import { Schale, Umriss } from './umriss.ts'
import { glanz } from './werkstatt.ts'

/** Zeigt einen Spielstand als Zelle von oben. Kennt keine Regeln und verändert nie den Stand. */

const GRUNDRADIUS = 10
/** Bei der Apoptose schrumpft eine Zelle geordnet, bei der Nekrose schwillt sie an und platzt. */
const SCHLUSSGROESSE: Record<Ausgang, number> = { geteilt: 1, apoptose: 0.72, nekrose: 1.1 }
/** Kleine Zellbestandteile werden größer gezeigt, als sie im Verhältnis wären, sonst erkennt man sie nicht. */
const VERGROESSERUNG = 1.22

interface Stueck { art: Bauteil; form: THREE.Group; anteil: number; winkel: number; alter: number }
interface Fracht { form: THREE.Group; ziel: THREE.Vector3; gesehen: boolean }

export interface Schild { begriff: Begriff; x: number; y: number }

const WELT = { grund: '#232529', plasmaMitte: '#2c6fb0', plasmaRand: '#123a78', nachbar: '#4b4f57', licht: 2.3, umgebung: 0.32 } as const
const ZOOM_HOECHSTENS = 7
/** Die Umgebung bleibt grau. Ihren Zustand zeigt eine Nachbarzelle nur am Zellkern. */
const NACHBARKERN: Record<Exclude<NachbarZustand, 'gesund'>, string> = { gewarnt: '#2d5f94', infiziert: '#7ba306' }

const BEGRIFF: Partial<Record<Bauteil, Begriff>> = { ribosom: 'ribosom' }
const begriffVon = (art: Bauteil): Begriff => BEGRIFF[art] ?? (art as Begriff)

export class Buehne {
  #renderer: THREE.WebGLRenderer
  #szene = new THREE.Scene()
  #blick = new Blick(ZOOM_HOECHSTENS)
  #licht = new THREE.DirectionalLight('#ffffff', WELT.licht)
  #umriss = new Umriss()
  #schale: Schale
  #membran = new Membran()
  #geruest = new Zellgeruest()
  #kern = zellkern()
  /** Erscheint erst bei der Teilung: jede Tochterzelle bekommt einen eigenen Zellkern. */
  #tochterkern = zellkern()
  #gewebe = new THREE.Group()
  #nachbarn: { koerper: THREE.MeshStandardMaterial; kern: THREE.MeshStandardMaterial }[] = []
  #innen = new THREE.Group()
  #stuecke: Stueck[] = []
  #fracht = new Map<number, Fracht>()
  #stroeme: Strom[] = (['glucose', 'aminosaeuren', 'fettsaeuren'] as Vorrat[]).map((v) => new Strom(v))
  #befall = new Befall()
  #signal = new Signal()
  #stand: Spielstand | null = null
  #meldung = 0
  #rezeptorTiefe = 0
  #fokus: Begriff | null = null
  #gewaehlt: Begriff | null = null
  /** Wie weit die Membran nach einer Nekrose auseinandergetrieben ist, 0 bis 1. */
  #bruch = 0
  /** Nach einem neuen Stand springen Farben, statt langsam überzugehen. */
  #sofort = true
  /** Anteil der Leinwand, den ein Fenster unten verdeckt: der Blick rückt entsprechend nach. */
  verdecktUnten = 0
  #zuletzt = 0
  #laeuft = 0
  bewegt = true
  /** Solange eine Einzelansicht davorliegt, muss die Zelle nicht gezeichnet werden. */
  verdecktGanz = false
  beiBild: (() => void) | null = null

  constructor(leinwand: HTMLCanvasElement) {
    this.#renderer = malerEinrichten(leinwand, this.#szene, WELT.umgebung)
    this.#szene.background = new THREE.Color(WELT.grund)
    this.#licht.castShadow = true
    this.#licht.shadow.mapSize.set(2048, 2048)
    this.#licht.shadow.radius = 5
    this.#licht.shadow.normalBias = 0.05
    this.#szene.add(this.#licht, this.#licht.target)

    this.#schale = new Schale(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, clearcoat: 0.25, side: THREE.DoubleSide }))
    this.#schale.faerben(new THREE.Color(WELT.plasmaMitte), new THREE.Color(WELT.plasmaRand))
    this.#kern.userData.begriff = 'zellkern'
    this.#kern.position.y = this.#tochterkern.position.y = 0.1
    this.#tochterkern.userData.begriff = 'zellkern'
    this.#tochterkern.visible = false
    this.#innen.add(this.#schale.netz, ...this.#membran.netze, this.#geruest.gruppe, this.#kern, this.#tochterkern)
    this.#innen.add(...this.#stroeme.map((s) => s.netz), this.#befall.aussen, this.#befall.rna, this.#befall.kopien, this.#signal.netz)
    for (const n of [this.#befall.aussen, this.#befall.rna, this.#befall.kopien]) n.userData.begriff = 'virus'
    this.#szene.add(this.#gewebe, this.#innen)
    this.#gewebeBauen()
  }

  #gewebeBauen(): void {
    const anzahl = 8
    for (let i = 0; i < anzahl; i++) {
      const von = (i / anzahl) * Math.PI * 2 + 0.2
      const bis = von + (Math.PI * 2) / anzahl
      const koerper = gewebestoff()
      const kern = gewebestoff()
      const netz = new THREE.Mesh(nachbarForm(von + 0.085, bis - 0.085, 14.6, 25), koerper)
      netz.rotation.x = Math.PI / 2
      netz.position.y = -0.4
      netz.receiveShadow = true
      netz.castShadow = true
      const mitte = (von + bis) / 2
      const kugel = new THREE.Mesh(new THREE.SphereGeometry(1.7, 32, 20), kern)
      kugel.position.set(Math.cos(mitte) * 18.3, -0.1, Math.sin(mitte) * 18.3)
      kugel.scale.y = 0.55
      kugel.castShadow = true
      const g = new THREE.Group()
      g.add(netz, kugel)
      g.userData.begriff = 'nachbarzelle'
      this.#gewebe.add(g)
      this.#nachbarn.push({ koerper, kern })
    }
    const boden = new THREE.Mesh(new THREE.CircleGeometry(200, 48), new THREE.MeshStandardMaterial({ color: WELT.grund, roughness: 1 }))
    boden.rotation.x = -Math.PI / 2
    boden.position.y = -2.2
    boden.receiveShadow = true
    this.#szene.add(boden)
  }

  groesse(breite: number, hoehe: number): void {
    this.#blick.groesse(breite, hoehe)
    this.#renderer.setPixelRatio(Math.min(2, devicePixelRatio))
    this.#renderer.setSize(this.#blick.breite, this.#blick.hoehe, false)
  }
  zoomen(faktor: number, x?: number, y?: number): void { this.#blick.zoomen(faktor, x, y) }
  verschieben(dx: number, dy: number): void { this.#blick.verschieben(dx, dy) }
  ganz(): void { this.#blick.ganz() }

  fokussieren(begriff: Begriff | null): void { this.#fokus = begriff }
  waehlen(begriff: Begriff | null): void { this.#gewaehlt = begriff }

  /** Übernimmt einen neuen Spielstand: was fehlt, kommt hinzu, was neu gemeldet wurde, wird gespielt. */
  zeigen(s: Spielstand): void {
    if (!this.#stand || s.stand < this.#stand.stand || s.naechsteMeldung < this.#stand.naechsteMeldung) this.#vonVorn(s)
    this.#stand = s
    const neue = s.meldungen.filter((m) => m.nummer > this.#meldung)
    this.#meldung = s.naechsteMeldung - 1
    for (const m of neue) if (m.art === 'interferonAktiv') this.#signal.ausloesen()
    this.#befall.abgleichen(s, neue.reduce((n, m) => n + (m.art === 'eingedrungen' ? m.anzahl ?? 0 : 0), 0))
    for (const art of [...MEMBRAN_BAUTEILE, ...INNERE_BAUTEILE]) {
      for (let i = this.#stuecke.filter((x) => x.art === art).length; i < s.bauteile[art]; i++) this.#hinzufuegen(art, i)
    }
    this.#ribosomenFaerben(s)
    this.#frachtAbgleichen(s.auftraege)
  }

  #vonVorn(s: Spielstand): void {
    for (const x of this.#stuecke) this.#innen.remove(x.form)
    for (const f of this.#fracht.values()) this.#innen.remove(f.form)
    this.#stuecke = []
    this.#fracht.clear()
    this.#befall.leeren()
    this.#meldung = s.naechsteMeldung - 1
    this.#umriss.radius = radius(s.groesse)
    this.#umriss.einschnuerung = 0
    this.#sofort = true
  }

  #hinzufuegen(art: Bauteil, nummer: number): void {
    const form = art === 'er' ? erAbschnitt(nummer) : bauteilForm(art)
    form.userData.begriff = begriffVon(art)
    const ort = MEMBRAN_BAUTEILE.includes(art)
      ? { anteil: 1, winkel: this.#stuecke.filter((x) => MEMBRAN_BAUTEILE.includes(x.art)).length * 2.39996 + 0.9 }
      : art === 'er' ? { anteil: 0, winkel: 0 } : this.#freierOrt(art)
    form.rotation.y = MEMBRAN_BAUTEILE.includes(art) || art === 'er' ? 0 : (this.#stuecke.length * 1.9) % (Math.PI * 2)
    form.scale.setScalar(0.001)
    this.#innen.add(form)
    this.#stuecke.push({ art, form, ...ort, alter: 0 })
  }

  /** Sucht unter vielen gestreuten Orten den mit dem größten Abstand zu allem, was schon da ist. */
  #freierOrt(art: Bauteil): { anteil: number; winkel: number } {
    const R = this.#stand ? radius(this.#stand.groesse) : GRUNDRADIUS
    const eigen = PLATZBEDARF[art] ?? 1
    let bester = { anteil: 0.7, winkel: 0 }
    let luftBester = -Infinity
    for (let i = 0; i < 420; i++) {
      const winkel = i * 2.39996
      const innen = (5.35 + eigen * 0.75) / R
      const aussen = (R - 1.15 - eigen) / R
      const anteil = innen + Math.max(0, aussen - innen) * Math.sqrt((i * 0.6180339) % 1)
      const x = Math.cos(winkel) * anteil * R
      const z = Math.sin(winkel) * anteil * R
      let luft = 2.2
      for (const s of this.#stuecke) {
        const bedarf = PLATZBEDARF[s.art]
        if (bedarf === undefined) continue
        luft = Math.min(luft, Math.hypot(x - Math.cos(s.winkel) * s.anteil * R, z - Math.sin(s.winkel) * s.anteil * R) - eigen - bedarf)
      }
      if (luft > luftBester) {
        luftBester = luft
        bester = { anteil, winkel }
      }
    }
    return bester
  }

  /** So viele Ribosomen, wie das Virus belegt, tragen die Farbe des Virus. */
  #ribosomenFaerben(s: Spielstand): void {
    const ribosomen = this.#stuecke.filter((x) => x.art === 'ribosom')
    const belegt = Math.round((ribosomen.length * virusAnteil(s)) / 1000)
    ribosomen.forEach((r, i) => {
      const farbe = i < belegt ? FARBE.virus : FARBE.ribosom
      if (r.form.userData.farbe === farbe) return
      r.form.userData.farbe = farbe
      r.form.traverse((o) => {
        const mat = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined
        if (mat?.name === 'dunkel') mat.color.set(farbe)
        if (mat?.name === 'hell') mat.color.set(farbe).lerp(new THREE.Color('#ffffff'), 0.5)
      })
    })
  }

  #frachtAbgleichen(auftraege: readonly Auftrag[]): void {
    for (const f of this.#fracht.values()) f.gesehen = false
    auftraege.forEach((a, i) => {
      const ort = stationVon(a)
      const verpackt = ort === 'er' || ort === 'golgi'
      let f = this.#fracht.get(a.id)
      if (!f) {
        const form = new THREE.Group()
        const farbe = BAUPLAN_FARBE[a.plan]
        const strang = new THREE.Mesh(strangGeometrie(0.1), glanz(farbe))
        strang.name = 'strang'
        const blase = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 18), glanz(farbe, 0.15))
        blase.name = 'blase'
        strang.castShadow = blase.castShadow = true
        form.add(strang, blase)
        form.position.set(0, 2.2, 0)
        this.#innen.add(form)
        f = { form, ziel: new THREE.Vector3(), gesehen: true }
        this.#fracht.set(a.id, f)
      }
      f.gesehen = true
      f.form.getObjectByName('strang')!.visible = !verpackt
      f.form.getObjectByName('blase')!.visible = verpackt
      this.#stationsort(ort, f.ziel)
      f.ziel.x += Math.cos(i * 2.1) * 0.75
      f.ziel.z += Math.sin(i * 2.1) * 0.75
      f.ziel.y = 2
    })
    for (const [id, f] of this.#fracht) {
      if (f.gesehen) continue
      this.#innen.remove(f.form)
      this.#fracht.delete(id)
    }
  }

  #stationsort(ort: 'zellkern' | 'ribosomen' | 'er' | 'golgi', ziel: THREE.Vector3): void {
    if (ort === 'zellkern') ziel.set(0, 2, 0)
    else if (ort === 'er') ziel.set(Math.cos(1.5) * 4.1, 1, Math.sin(1.5) * 4.1)
    else {
      const art: Bauteil = ort === 'golgi' ? 'golgi' : 'ribosom'
      const s = this.#stuecke.find((x) => x.art === art)
      if (s) ziel.copy(s.form.position)
    }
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
    const u = this.#umriss
    const fluss = this.bewegt ? dt : 0
    u.zeit += dt
    u.radius += (radius(s.groesse) * SCHLUSSGROESSE[s.ausgang ?? 'geteilt'] - u.radius) * Math.min(1, dt * 1.5)
    const einschnueren = s.ausgang === 'geteilt' ? 1 : 0
    u.einschnuerung += (einschnueren - u.einschnuerung) * Math.min(1, dt * 0.9)
    this.#bruch = s.ausgang === 'nekrose' ? Math.min(1, this.#bruch + dt * 0.5) : 0
    this.#schale.aktualisieren(u)
    this.#membran.aktualisieren(u, this.#stuecke.filter((x) => x.anteil === 1).map((x) => x.winkel), this.#bruch)
    this.#geruest.aktualisieren(radius(s.groesse), u.radius, u.zeit, Math.max(0, 1 - Math.max(u.einschnuerung, this.#bruch) * 4))
    this.#rezeptorTiefe += ((s.schalter.rezeptorenEingezogen ? 1 : 0) - this.#rezeptorTiefe) * Math.min(1, dt * 3)
    this.#stueckeSetzen(u, dt)
    this.#kernBewegen(s, dt)
    for (const strom of this.#stroeme) {
      const art = AUFNAHME[strom.vorrat].bauteil
      const tore = this.#stuecke.filter((x) => x.art === art).map((x) => x.winkel)
      strom.aktualisieren(u, tore, !s.ausgang && !(art === 'fettrezeptor' && s.schalter.rezeptorenEingezogen), fluss)
    }
    this.#befall.aktualisieren(u, s, fluss)
    this.#signal.aktualisieren(u, dt)
    for (const f of this.#fracht.values()) f.form.position.lerp(f.ziel, Math.min(1, dt * 2.4))
    this.#nachbarnFaerben(s, dt)
    this.#kameraFuehren(dt)
    this.#renderer.render(this.#szene, this.#blick.kamera)
  }

  #stueckeSetzen(u: Umriss, dt: number): void {
    for (const x of this.#stuecke) {
      x.alter += dt
      const t = Math.min(1, x.alter / 0.7)
      const auf = t < 1 ? 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2 : 1
      const betont = this.#gewaehlt === begriffVon(x.art) ? 1.14 + 0.05 * Math.sin(u.zeit * 4) : 1
      x.form.scale.setScalar(Math.max(0.001, auf) * betont * (x.art === 'er' ? 1 : VERGROESSERUNG))
      if (x.art === 'er') {
        x.form.position.x = this.#kernabstand * (this.#stuecke.filter((y) => y.art === 'er').indexOf(x) % 2 ? -1 : 1)
        continue
      }
      if (x.anteil === 1) {
        const tief = x.art === 'fettrezeptor' ? -2.1 * this.#rezeptorTiefe : 0
        u.punkt(x.winkel, tief, 0.2, x.form.position)
        x.form.rotation.y = -x.winkel
        continue
      }
      u.punkt(x.winkel, 0, 0, x.form.position).multiplyScalar(x.anteil)
      x.form.position.y = 0.12 * Math.sin(u.zeit * 0.9 + x.winkel * 5) - 0.2
    }
  }

  get #kernabstand(): number { return this.#umriss.einschnuerung * this.#umriss.radius * 0.66 }

  #kernBewegen(s: Spielstand, dt: number): void {
    const chromatin = this.#kern.getObjectByName('chromatin')!
    const kopiert = s.auftraege.some((a) => a.plan === 'replikation')
    chromatin.rotation.y += dt * (kopiert ? 1.1 : 0.12)
    const ziel = s.dnaVerdoppelt ? 1.3 : 1
    chromatin.scale.lerp(new THREE.Vector3(ziel, ziel, ziel), Math.min(1, dt * 2))
    const betont = this.#gewaehlt === 'zellkern' ? 1.06 + 0.02 * Math.sin(this.#umriss.zeit * 4) : 1
    const klein = betont * (1 - 0.12 * this.#umriss.einschnuerung)
    this.#kern.scale.set(klein, 0.75 * klein, klein)
    this.#tochterkern.scale.copy(this.#kern.scale)
    this.#tochterkern.visible = this.#kernabstand > 0.05
    this.#kern.position.x = this.#kernabstand
    this.#tochterkern.position.x = -this.#kernabstand
  }

  #nachbarnFaerben(s: Spielstand, dt: number): void {
    const mix = this.#sofort ? 1 : Math.min(1, dt * 2)
    this.#sofort = false
    this.#nachbarn.forEach((n, i) => {
      const zustand = s.nachbarn[i] ?? 'gesund'
      n.koerper.color.lerp(new THREE.Color(WELT.nachbar), mix)
      const kern = zustand === 'gesund' ? new THREE.Color(WELT.nachbar).multiplyScalar(0.72) : new THREE.Color(NACHBARKERN[zustand])
      n.kern.color.lerp(kern, mix)
    })
    const weite = this.#umriss.radius / GRUNDRADIUS
    this.#gewebe.scale.set(weite, 1, weite)
  }

  #kameraFuehren(dt: number): void {
    const R = this.#umriss.radius
    this.#blick.fuehren(dt, { weite: R * 1.2 + 1, fokus: this.#fokus ? this.#ort(this.#fokus) : null, naehe: 0.48, verdecktUnten: this.verdecktUnten })
    sonneStellen(this.#licht, R)
  }

  #ort(begriff: Begriff): THREE.Vector3 | null {
    if (begriff === 'zellkern') return new THREE.Vector3(this.#kernabstand, 1, 0)
    if (begriff === 'er') return new THREE.Vector3(Math.cos(1.5) * 4.1 + this.#kernabstand, 0.3, Math.sin(1.5) * 4.1)
    if (begriff === 'zellmembran') return this.#umriss.punkt(4.1, 0, 0.5)
    if (begriff === 'zellskelett') return this.#geruest.gruppe.visible ? this.#geruest.ort().multiplyScalar(this.#umriss.radius / radius(this.#stand?.groesse ?? 1)) : null
    const s = this.#stuecke.find((x) => begriffVon(x.art) === begriff)
    return s ? s.form.position.clone() : null
  }

  /** Bildschirmorte für die Namensschilder, je Begriff eines. */
  schilder(): Schild[] {
    const begriffe: Begriff[] = [
      'zellkern', 'er', 'golgi', 'mitochondrium', 'ribosom', 'lysosom', 'zellmembran', 'glucosetransporter', 'aminotransporter', 'fettrezeptor', 'zellskelett',
    ]
    return begriffe.flatMap((begriff) => {
      const ort = this.#ort(begriff)
      if (!ort) return []
      this.#schildVersetzen(begriff, ort)
      return [{ begriff, ...this.#blick.aufSchirm(ort) }]
    })
  }

  /** Schilder stehen neben dem, was sie benennen: an der Membran weiter außen, sonst darunter. */
  #schildVersetzen(begriff: Begriff, ort: THREE.Vector3): void {
    const aussen = begriff === 'zellmembran' || (MEMBRAN_BAUTEILE as readonly string[]).includes(begriff)
    if (aussen) ort.multiplyScalar(1 + 2.1 / this.#umriss.radius)
    else ort.z += begriff === 'zellkern' ? 0 : begriff === 'er' ? 1.5 : 1.75
  }

  /** Was liegt unter diesem Punkt der Leinwand? */
  treffer(x: number, y: number): Begriff | null {
    // Form und Anzahl ändern sich laufend, alte Hüllkugeln würden Treffer verschlucken.
    this.#schale.netz.geometry.boundingSphere = null
    this.#membran.trefferVorbereiten()
    this.#geruest.trefferVorbereiten()
    for (const n of [this.#befall.aussen, this.#befall.rna, this.#befall.kopien]) n.boundingSphere = null
    for (const t of this.#blick.strahl(x, y).intersectObjects([this.#innen, this.#gewebe], true)) {
      for (let o: THREE.Object3D | null = t.object; o; o = o.parent) {
        if (o.userData.begriff) return o.userData.begriff as Begriff
      }
      if (t.object === this.#schale.netz) return null
    }
    return null
  }
}
