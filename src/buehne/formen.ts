import * as THREE from 'three'
import type { Bauteil } from '../kern/typen.ts'
import { BAUTEIL_FARBE, FARBE } from '../inhalt/farben.ts'
import { Modell, band, glanz, knubbel, kugel, netz, schlauch, ton, v, wendel } from './werkstatt.ts'

/** Modelle der Zellbestandteile, aufgeschnitten wie im Biologiebuch. Jede Funktion baut genau eines. */

const KERNRADIUS = 3
/** Ab diesem Winkel von oben ist die Kernhülle weggeschnitten. */
const SCHNITT = 1.02

export function zellkern(): THREE.Group {
  const g = new THREE.Group()
  const halb = (r: number): THREE.BufferGeometry => new THREE.SphereGeometry(r, 64, 30, 0, Math.PI * 2, SCHNITT, Math.PI - SCHNITT)
  const rand = (r: number, dicke: number): THREE.BufferGeometry =>
    new THREE.TorusGeometry(r * Math.sin(SCHNITT), dicke, 12, 90).rotateX(Math.PI / 2).translate(0, r * Math.cos(SCHNITT), 0)
  const huelle = new Modell()
    .dazu(halb(KERNRADIUS), FARBE.zellkern, 0.12)
    .dazu(halb(KERNRADIUS - 0.3), FARBE.zellkern, -0.38)
    // Die Kernhülle besteht aus zwei Membranen mit einem Spalt dazwischen.
    .dazu(rand(KERNRADIUS, 0.11), FARBE.zellkern, 0.5)
    .dazu(rand(KERNRADIUS - 0.15, 0.1), FARBE.zellkern, -0.15)
    .dazu(rand(KERNRADIUS - 0.32, 0.1), FARBE.zellkern, 0.34)
  kernporen(huelle)
  const nucleolus = knubbel(0.74, 0.1, 2, 28).translate(0.55, 0.35, 0.35)
  huelle.dazu(nucleolus, '#4a0fb8', 0.05)
  for (let i = 0; i < 26; i++) {
    const w = i * 2.39996
    const hoch = 1 - (i / 26) * 0.95
    const r = Math.sqrt(1 - hoch * hoch) * 0.74
    huelle.dazu(kugel(0.085, 12).translate(0.55 + Math.cos(w) * r, 0.35 + hoch * 0.74, 0.35 + Math.sin(w) * r), '#8a55ff', 0.12)
  }
  g.add(huelle.netz(), chromatin())
  g.scale.y = 0.75
  return g
}

/** Jede Pore ist ein Ring aus acht Proteinen, durch den die mRNA den Kern verlässt. */
function kernporen(m: Modell): void {
  const lage = new THREE.Object3D()
  const eine = (w: number, hoch: number, r: number): void => {
    lage.position.set(Math.cos(w) * Math.sin(hoch) * r, Math.cos(hoch) * r, Math.sin(w) * Math.sin(hoch) * r)
    lage.lookAt(0, 0, 0)
    lage.updateMatrix()
    m.dazu(new THREE.CircleGeometry(0.13, 12).translate(0, 0, r < KERNRADIUS ? 0.02 : -0.02).applyMatrix4(lage.matrix), '#22064f')
    for (let k = 0; k < 8; k++) {
      const q = (k / 8) * Math.PI * 2
      m.dazu(kugel(0.055, 6).translate(Math.cos(q) * 0.16, Math.sin(q) * 0.16, 0).applyMatrix4(lage.matrix), FARBE.zellkern, 0.62)
    }
  }
  for (let i = 0; i < 20; i++) eine((i / 20) * Math.PI * 2, 1.25 + (i % 2) * 0.2, KERNRADIUS + 0.02)
  for (let i = 0; i < 16; i++) eine((i / 16) * Math.PI * 2 + 0.1, 1.5 + (i % 3) * 0.24, KERNRADIUS - 0.33)
}

const CHROMATIN = ['#ff4fb0', '#ffd000', '#31d0ff', '#8dff5a', '#ff8a3c', '#ffffff', '#ff6b6b']

/** DNA, aufgewickelt auf Proteinspulen wie Perlen auf einer Schnur. Jede Farbe steht für ein Chromosom. */
function chromatin(): THREE.Mesh {
  const m = new Modell()
  CHROMATIN.forEach((farbe, i) => {
    const w0 = (i / CHROMATIN.length) * Math.PI * 2
    const mitte = v(Math.cos(w0) * 1.15, 0.2, Math.sin(w0) * 1.15)
    const punkte = Array.from({ length: 16 }, (_, k) => {
      const w = k * 1.15 + i
      const r = 0.28 + 0.42 * Math.abs(Math.sin(k * 0.9 + i * 1.3))
      return v(mitte.x + Math.cos(w) * r, 0.3 + 0.4 * Math.sin(k * 1.9 + i), mitte.z + Math.sin(w) * r)
    })
    m.dazu(schlauch(punkte, 0.042, 110, false, 6), farbe, -0.12)
    const kurve = new THREE.CatmullRomCurve3(punkte, false, 'centripetal')
    for (let k = 0; k < 44; k++) {
      const p = kurve.getPointAt((k + 0.5) / 44)
      m.dazu(kugel(0.088, 9).translate(p.x, p.y, p.z), farbe, k % 2 ? 0.05 : 0.2)
    }
  })
  const g = m.netz()
  g.name = 'chromatin'
  return g
}

/** Umriss einer Kapsel entlang der x-Achse, gegen den Uhrzeigersinn. */
function kapselrand(halb: number, r: number, hoehe: number): THREE.Vector3[] {
  return Array.from({ length: 40 }, (_, i) => {
    const w = (i / 40) * Math.PI * 2
    return v(Math.cos(w) * r + Math.sign(Math.cos(w)) * halb, hoehe, Math.sin(w) * r)
  })
}

function mitochondrium(): THREE.Group {
  const g = new THREE.Group()
  const rot = FARBE.mitochondrium
  const halb = 0.68
  const liegend = (r: number, flach: number, y: number): THREE.BufferGeometry =>
    new THREE.CapsuleGeometry(r, halb * 2, 10, 28).rotateZ(Math.PI / 2).scale(1, flach, 1).translate(0, y, 0)
  const m = new Modell()
    .dazu(liegend(0.74, 0.7, 0), rot)
    .dazu(liegend(0.64, 0.3, 0.37), '#ffb07a', 0.22)
    .dazu(schlauch(kapselrand(halb, 0.7, 0.43), 0.07, 120, true), rot, 0.18)
  // Die innere Membran ist eine einzige Linie, die sich immer wieder nach innen faltet: die Cristae.
  const r = 0.55
  const hoch = 0.6
  const innen: THREE.Vector3[] = []
  const falte = (x: number, seite: number): void => {
    for (const [dx, z] of [[-0.085, r], [-0.06, 0], [-0.045, -0.26], [0.045, -0.26], [0.06, 0], [0.085, r]] as const) innen.push(v(x - seite * dx, hoch, seite * z))
  }
  for (let i = 0; i < 5; i++) falte(0.72 - i * 0.36, 1)
  for (let i = 1; i < 6; i++) { const w = Math.PI / 2 + (i / 6) * Math.PI; innen.push(v(-halb - 0.16 + Math.cos(w) * r, hoch, Math.sin(w) * r)) }
  for (let i = 0; i < 5; i++) falte(-0.9 + i * 0.36, -1)
  for (let i = 1; i < 6; i++) { const w = -Math.PI / 2 + (i / 6) * Math.PI; innen.push(v(halb + 0.16 + Math.cos(w) * r, hoch, Math.sin(w) * r)) }
  m.dazu(schlauch(innen, 0.05, 420, true, 7), rot, -0.12)
  // ATP-Synthasen sitzen auf den Falten.
  const kurve = new THREE.CatmullRomCurve3(innen, true, 'centripetal')
  for (let i = 0; i < 64; i++) {
    const p = kurve.getPointAt(i / 64)
    m.dazu(kugel(0.04, 12).translate(p.x, p.y + 0.055, p.z), '#ffe14d')
  }
  // Eigene, ringförmige DNA.
  for (const [x, z] of [[-1.05, 0.06], [1.05, -0.08]] as const) m.dazu(new THREE.TorusGeometry(0.11, 0.025, 6, 18).rotateX(Math.PI / 2).translate(x, 0.6, z), '#1f6bff', 0.1)
  g.add(m.netz())
  return g
}

/** Drei Ribosomen lesen dieselbe mRNA, an jedem hängt eine wachsende Kette aus Aminosäuren. */
function ribosomen(): THREE.Group {
  const g = new THREE.Group()
  const gross = new Modell()
  const klein = new Modell()
  const faeden = new Modell()
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.76
    const z = Math.sin(i * 2) * 0.14
    gross.dazu(knubbel(0.35, 0.13, i * 3 + 1, 20).scale(1.1, 0.9, 0.95).translate(x, 0, z), '#ffffff')
    gross.dazu(knubbel(0.13, 0.1, i, 10).translate(x - 0.27, 0.12, z - 0.2), '#ffffff')
    klein.dazu(knubbel(0.24, 0.15, i * 5 + 2, 18).scale(1.35, 0.85, 0.8).translate(x, 0.08, z + 0.37), '#ffffff')
    for (let k = 0; k < 4 + i * 3; k++) {
      faeden.dazu(kugel(0.062, 12).translate(x + 0.12 * Math.sin(k * 1.5), 0.16, z - 0.38 - k * 0.095), k % 3 === 0 ? '#ffc800' : FARBE.aminosaeuren, k % 2 ? 0.15 : 0)
    }
  }
  const mrna = [v(-1.4, 0.1, 0.34), v(-0.76, 0.24, 0.2), v(0, 0.24, 0.34), v(0.76, 0.24, 0.06), v(1.4, 0.1, 0.26)]
  faeden.dazu(schlauch(mrna, 0.045, 40), '#ff4fb0', 0.1)
  const dunkel = netz(gross.form(), glanz(FARBE.ribosom))
  const hell = netz(klein.form(), glanz(FARBE.ribosom, 0.5))
  ;(dunkel.material as THREE.Material).name = 'dunkel'
  ;(hell.material as THREE.Material).name = 'hell'
  g.add(dunkel, hell, faeden.netz())
  return g
}

const AUF_KREIS = (w: number, r: number, y: number): THREE.Vector3 => v(Math.cos(w) * r, y, Math.sin(w) * r)

/** Ein zusammenhängender, gefalteter Membransack um den Zellkern: raues ER mit Ribosomen, am Ende glattes ER als Röhrennetz. */
export function erAbschnitt(nummer: number): THREE.Group {
  const g = new THREE.Group()
  const start = nummer * 2.4 + 0.5
  const m = new Modell()
  const lagen = [3.5, 4.02, 4.54]
  const weite = 1.72
  const weg: THREE.Vector3[] = []
  lagen.forEach((r, lage) => {
    for (let k = 0; k <= 12; k++) {
      const anteil = lage % 2 ? 1 - k / 12 : k / 12
      weg.push(AUF_KREIS(start + 0.06 + anteil * weite, r + 0.06 * Math.sin(k * 1.7 + lage * 2), -0.12))
    }
    if (lage < 2) weg.push(AUF_KREIS(start + 0.06 + (lage % 2 ? -0.075 : weite + 0.075), r + 0.26, -0.12))
  })
  m.dazu(band(weg, 0.18, 0.36, 210), FARBE.er)
  m.dazu(band(weg.map((p) => p.clone().setY(0.1)), 0.085, 0.17, 210, 0.2), FARBE.er, 0.55)
  lagen.forEach((r, lage) => {
    for (let k = 0; k < 17; k++) {
      const w = start + 0.1 + ((k + 0.5 * (lage % 2)) / 17) * (weite - 0.05)
      const rr = r + 0.06 * Math.sin((lage % 2 ? 12 - (k / 17) * 12 : (k / 17) * 12) * 1.7 + lage * 2)
      for (const seite of [-1, 1]) {
        const p = AUF_KREIS(w + seite * 0.012, rr + seite * 0.2, 0.08)
        m.dazu(kugel(0.078, 7).translate(p.x, p.y, p.z), FARBE.ribosom, seite > 0 ? 0.12 : 0)
      }
    }
  })
  const ab = start + weite + 0.14
  const knoten = [[0, 4.5], [0.14, 4.85], [0.3, 4.55], [0.16, 4.15], [0.34, 3.95], [0.1, 3.7], [0.32, 3.55]].map(([w, r]) => AUF_KREIS(ab + w!, r!, -0.05))
  for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 2], [3, 5], [5, 6], [6, 4]] as const) {
    const mitte = knoten[a]!.clone().lerp(knoten[b]!, 0.5).add(v(0.05, 0.05, -0.04))
    m.dazu(schlauch([knoten[a]!, mitte, knoten[b]!], 0.085, 12), FARBE.er, 0.3)
  }
  for (const k of knoten) m.dazu(kugel(0.11, 10).translate(k.x, k.y, k.z), FARBE.er, 0.3)
  g.add(m.netz())
  return g
}

/** Stapel flacher Säcke: vorn kommen Vesikel vom ER an, hinten schnüren sich fertige ab. */
function golgi(): THREE.Group {
  const g = new THREE.Group()
  const m = new Modell()
  for (let i = 0; i < 5; i++) {
    const breit = 1.5 - Math.abs(i - 1.5) * 0.17
    const mitte = (i - 2) * 0.37
    const kurve = (y: number): THREE.Vector3[] => Array.from({ length: 11 }, (_, k) => {
      const t = (k / 10) * 2 - 1
      return v(t * breit, y, mitte + t * t * 0.55 + 0.03 * Math.sin(k * 2 + i))
    })
    const heller = 0.3 - i * 0.1
    m.dazu(band(kurve(0), 0.135, 0.32, 60), FARBE.golgi, heller)
    m.dazu(band(kurve(0.17), 0.055, 0.16, 60, 0.15), '#ffe9a8', 0.1)
    for (const seite of [-1, 1]) m.dazu(kugel(0.2, 14).scale(1, 1.2, 1).translate(seite * breit, 0, mitte + 0.55), FARBE.golgi, heller)
  }
  const blaeschen = [
    [-1.0, 1.5, 0.19], [-0.35, 1.24, 0.13], [0.15, 1.38, 0.2], [0.75, 1.3, 0.14], [1.15, 1.62, 0.18], [-0.1, 1.72, 0.12],
    [-0.5, -1.2, 0.12], [0.2, -1.28, 0.14], [0.8, -1.08, 0.11], [-1.85, 0.5, 0.13], [1.9, 0.25, 0.14], [1.8, 0.85, 0.1],
  ] as const
  for (const [x, z, r] of blaeschen) m.dazu(kugel(r, 22).translate(x, 0.02, z), FARBE.golgi, z > 0 ? 0.08 : 0.42)
  g.add(m.netz())
  return g
}

/** Durchsichtige Blase mit Protonenpumpen in der Membran, innen Enzyme und halb verdaute Reste. */
function lysosom(): THREE.Group {
  const g = new THREE.Group()
  const innen = new Modell()
  const gruen = FARBE.lysosom
  for (let i = 0; i < 16; i++) {
    const w = i * 2.39996
    const r = 0.62 * Math.sqrt((i + 0.5) / 16)
    innen.dazu(knubbel(0.085 + (i % 3) * 0.02, 0.16, i, 18).translate(Math.cos(w) * r, 0.05 + 0.1 * Math.sin(i), Math.sin(w) * r), ['#0a7a33', '#b6ff6a', '#ffe14d', '#7dffb0'][i % 4]!)
  }
  innen.dazu(new THREE.CapsuleGeometry(0.1, 0.22, 6, 12).rotateZ(1.2).rotateY(0.6).translate(0.16, 0.22, -0.16), FARBE.mitochondrium, 0.1)
  innen.dazu(new THREE.TorusGeometry(0.17, 0.035, 8, 20, 4.4).rotateX(Math.PI / 2).translate(-0.24, 0.24, 0.16), FARBE.er, 0.2)
  for (let i = 0; i < 16; i++) {
    const w = (i / 16) * Math.PI * 2
    innen.dazu(knubbel(0.085, 0.12, i, 16).translate(Math.cos(w) * 0.86, 0.06 * (i % 2 ? 1 : -1), Math.sin(w) * 0.86), gruen, i % 2 ? 0.45 : 0.2)
  }
  innen.dazu(new THREE.TorusGeometry(0.85, 0.045, 8, 50).rotateX(Math.PI / 2), gruen, -0.05)
  const haut = netz(new THREE.SphereGeometry(0.85, 36, 24), glanz(gruen, 0.15, { transparent: true, opacity: 0.34, depthWrite: false }))
  g.add(innen.netz(), haut)
  return g
}

/**
 * Transportproteine sind Bündel aus Wendeln, die die Membran durchqueren und in der Mitte einen Weg frei lassen.
 * Die x-Achse liegt quer zur Membran und zeigt nach außen.
 */
function tor(farbe: string, neigung: number): THREE.Group {
  const g = new THREE.Group()
  const m = new Modell()
  for (const seite of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y = [0.52, 0.34, 0.6][i]!
      const z = seite * (0.27 + i * 0.27)
      const schraeg = seite * neigung * (i - 0.4)
      const stelle = (geo: THREE.BufferGeometry): THREE.BufferGeometry => geo.rotateY(schraeg).translate(0, y, z)
      m.dazu(stelle(wendel(1.5 - i * 0.14, 0.115, 0.058, 5)), farbe, i % 2 ? 0.28 : 0.02)
      m.dazu(stelle(new THREE.CapsuleGeometry(0.07, 1.3 - i * 0.14, 6, 10).rotateZ(Math.PI / 2)), farbe, -0.3)
    }
    // Schleifen verbinden die Wendeln miteinander.
    for (const ende of [-1, 1]) {
      const x = ende * 0.76
      m.dazu(schlauch([v(x, 0.5, seite * 0.27), v(x + ende * 0.16, 0.55, seite * 0.4), v(x * 0.94, 0.4, seite * 0.54)], 0.055, 14), farbe, 0.4)
    }
  }
  g.add(m.netz())
  return g
}

/** Eine einzige lange Kette: kurzer Schwanz innen, eine Wendel durch die Membran, außen der Haken zum Greifen. */
function rezeptor(): THREE.Group {
  const g = new THREE.Group()
  const m = new Modell()
  const rosa = FARBE.fettsaeuren
  m.dazu(wendel(1.35, 0.13, 0.062, 5).translate(0, 0.42, 0), rosa, -0.12)
  m.dazu(new THREE.CapsuleGeometry(0.08, 1.15, 6, 10).rotateZ(Math.PI / 2).translate(0, 0.42, 0), rosa, -0.35)
  m.dazu(schlauch([v(-0.65, 0.42, 0), v(-0.95, 0.4, 0.15), v(-1.15, 0.38, -0.08), v(-1.4, 0.36, 0.06)], 0.06, 20), rosa, 0.15)
  m.dazu(schlauch([v(0.65, 0.42, 0), v(1, 0.44, -0.05), v(1.3, 0.46, -0.2)], 0.08, 14), rosa, 0.1)
  for (let k = 0; k < 6; k++) {
    const w = (k / 6) * Math.PI * 2
    m.dazu(knubbel(0.13, 0.08, k, 10).translate(1.5 + Math.cos(w) * 0.19, 0.48, -0.36 + Math.sin(w) * 0.19), rosa, k % 2 ? 0.1 : 0.35)
  }
  const haken = [v(1.72, 0.5, -0.1), v(1.86, 0.5, 0.12), v(1.88, 0.5, 0.36), v(1.78, 0.5, 0.58), v(1.58, 0.5, 0.72), v(1.34, 0.5, 0.74), v(1.13, 0.5, 0.64)]
  m.dazu(schlauch(haken, 0.05, 30), rosa, -0.2)
  haken.forEach((p, k) => m.dazu(knubbel(0.125, 0.1, k * 2, 10).translate(p.x, p.y, p.z), rosa, k % 2 ? -0.1 : 0.18))
  g.add(m.netz())
  return g
}

export function bauteilForm(art: Exclude<Bauteil, 'er'>): THREE.Group {
  switch (art) {
    case 'mitochondrium': return mitochondrium()
    case 'ribosom': return ribosomen()
    case 'golgi': return golgi()
    case 'lysosom': return lysosom()
    case 'fettrezeptor': return rezeptor()
    case 'glucosetransporter': return tor(BAUTEIL_FARBE[art], 0.1)
    case 'aminotransporter': return tor(BAUTEIL_FARBE[art], -0.14)
  }
}

/** Platzbedarf im Zellplasma, für die Verteilung ohne Überschneidung. */
export const PLATZBEDARF: Partial<Record<Bauteil, number>> = { mitochondrium: 1.7, ribosom: 1.45, golgi: 2, lysosom: 1.15 }

/** Außenzellen sind matt und weich, damit der Blick bei der eigenen Zelle bleibt. */
export function gewebestoff(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: ton('#ffffff'), roughness: 1, metalness: 0, envMapIntensity: 0.55 })
}

/** Eine Nachbarzelle als abgerundeter Abschnitt des Gewebes rund um die eigene Zelle. */
export function nachbarForm(von: number, bis: number, innen: number, aussen: number): THREE.ExtrudeGeometry {
  // Gerundetes Rechteck in Winkel und Abstand, dann auf den Ring gebogen.
  const ecke = 1.5
  const breite = (r: number): number => ecke / r
  const kontur: THREE.Vector2[] = []
  const punkt = (w: number, r: number): void => { kontur.push(new THREE.Vector2(Math.cos(w) * r, Math.sin(w) * r)) }
  const bogen = (w: number, r: number, start: number): void => {
    for (let i = 0; i <= 8; i++) {
      const q = start + (i / 8) * (Math.PI / 2)
      const rr = r + Math.sin(q) * ecke
      punkt(w + Math.cos(q) * breite(rr), rr)
    }
  }
  const kante = (w1: number, w2: number, r: number): void => {
    for (let i = 1; i < 12; i++) punkt(w1 + ((w2 - w1) * i) / 12, r)
  }
  const bIn = breite(innen)
  const bAus = breite(aussen)
  bogen(bis - bAus, aussen - ecke, 0)
  kante(bis - bAus, von + bAus, aussen)
  bogen(von + bAus, aussen - ecke, Math.PI / 2)
  bogen(von + bIn, innen + ecke, Math.PI)
  kante(von + bIn, bis - bIn, innen)
  bogen(bis - bIn, innen + ecke, Math.PI * 1.5)
  const form = new THREE.Shape(kontur)
  return new THREE.ExtrudeGeometry(form, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.7, bevelSize: 0.7, bevelSegments: 8, curveSegments: 12 })
}
