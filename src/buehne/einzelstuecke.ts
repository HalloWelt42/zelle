import * as THREE from 'three'
import type { NahBegriff } from '../inhalt/einzelteile.ts'
import { FARBE } from '../inhalt/farben.ts'
import { bauteilForm, erAbschnitt, zellkern } from './formen.ts'
import { lipid, zuckerkette } from './membran.ts'
import { virusGeometrie } from './molekuele.ts'
import { BUNT, Modell, kugel, netz, schlauch, v } from './werkstatt.ts'

/** Zellbestandteile für die Einzelansicht, mit den Orten ihrer Teile. Die Schlüssel passen zu einzelteile.ts. */

export interface Einzelstueck {
  form: THREE.Object3D
  /** Halbmesser, nach dem sich der Abstand der Kamera richtet. */
  radius: number
  orte: Record<string, THREE.Vector3>
  /** Neigung zu Beginn: 0 = von der Seite, 1.57 = genau von oben. */
  neigung: number
}

const polar = (w: number, r: number, y: number): THREE.Vector3 => v(Math.cos(w) * r, y, Math.sin(w) * r)

const LIPIDABSTAND = 0.36
/** Ein Stück Membran im Raum: oben ist außen, in der Mitte bleibt Platz für ein Protein. */
function membranstueck(protein: 'glucosetransporter' | 'aminotransporter' | 'fettrezeptor', zucker: boolean): THREE.Group {
  const g = new THREE.Group()
  const orte: [number, number][] = []
  for (let i = -7; i <= 7; i++) {
    for (let k = -4; k <= 4; k++) {
      const x = (i + (k % 2) * 0.5) * LIPIDABSTAND
      const z = k * LIPIDABSTAND * 0.88
      if (Math.hypot(x, z * (protein === 'fettrezeptor' ? 1 : 0.72)) > (protein === 'fettrezeptor' ? 0.3 : 0.62)) orte.push([x, z])
    }
  }
  const lage = new THREE.Object3D()
  const schicht = (oben: boolean): THREE.InstancedMesh => {
    const n = new THREE.InstancedMesh(lipid(), BUNT, orte.length)
    orte.forEach(([x, z], i) => {
      lage.position.set(x, 0, z)
      lage.rotation.set(0, 0, (oben ? 1 : -1) * (Math.PI / 2 + 0.07 * Math.sin(i * 2.3)))
      lage.updateMatrix()
      n.setMatrixAt(i, lage.matrix)
    })
    n.castShadow = n.receiveShadow = true
    return n
  }
  g.add(schicht(true), schicht(false))
  const p = bauteilForm(protein)
  p.children.forEach((c) => { c.position.y -= protein === 'fettrezeptor' ? 0.42 : 0.47 })
  p.rotation.z = Math.PI / 2
  p.scale.setScalar(1.05)
  g.add(p)
  if (zucker) {
    for (const [x, z] of [[-1.9, 0.6], [1.7, -0.7], [2.1, 0.9], [-1.3, -1.0]] as const) {
      const kette = netz(zuckerkette(), BUNT)
      kette.rotation.z = Math.PI / 2
      kette.rotation.y = x
      kette.position.set(x, 0, z)
      g.add(kette)
    }
  }
  return g
}
const LIPIDORTE = { kopf: v(-1.8, 0.62, 1.25), schwanz: v(-1.1, 0.02, 1.32) }

function tor(protein: 'glucosetransporter' | 'aminotransporter'): Einzelstueck {
  return {
    form: membranstueck(protein, false), radius: 2.5, neigung: 0.5,
    orte: { wendel: v(0, 0.62, 0.6), weg: v(0.05, 0.75, 0), schleife: v(-0.05, 0.95, -0.42), ...LIPIDORTE },
  }
}

function skelett(): THREE.Group {
  const g = new THREE.Group()
  const m = new Modell()
  const zentriole = (setzen: (geo: THREE.BufferGeometry) => THREE.BufferGeometry): void => {
    for (let k = 0; k < 9; k++) {
      const w = (k / 9) * Math.PI * 2
      for (let j = 0; j < 3; j++) {
        const r = 0.5 + j * 0.125
        const q = w + j * 0.19
        m.dazu(setzen(new THREE.CylinderGeometry(0.075, 0.075, 1.5, 12).translate(Math.cos(q) * r, 0, Math.sin(q) * r)), '#ffd000', j * 0.2)
      }
    }
  }
  zentriole((geo) => geo.translate(-1.9, 0, 0))
  zentriole((geo) => geo.rotateZ(Math.PI / 2).translate(0, 0, 0))
  // Eine Röhre aus der Nähe: Tubulin-Paare in 13 Längsreihen.
  const mitte = v(0.2, -0.55, 1.35)
  for (let i = 0; i < 34; i++) {
    for (let k = 0; k < 13; k++) {
      const w = (k / 13) * Math.PI * 2
      m.dazu(kugel(0.075, 8).translate(mitte.x - 2.3 + i * 0.135 + k * 0.01, mitte.y + Math.cos(w) * 0.27, mitte.z + Math.sin(w) * 0.27), '#34c6a4', i % 2 ? 0.35 : 0)
    }
  }
  const x = 1.1
  m.dazu(kugel(0.55, 30).translate(x, 1.15, mitte.z), FARBE.golgi, 0.15)
  for (const seite of [-1, 1]) {
    m.dazu(schlauch([v(x, 0.6, mitte.z), v(x + seite * 0.1, 0.3, mitte.z), v(x + seite * 0.24, 0, mitte.z), v(x + seite * 0.26, -0.18, mitte.z)], 0.055, 20), '#ffe14d')
    m.dazu(kugel(0.13, 14).scale(1.4, 0.8, 1).translate(x + seite * 0.3, -0.2, mitte.z), '#ff5a3c', 0.1)
  }
  for (let i = 0; i < 9; i++) {
    const w = (i / 9) * Math.PI * 2 + 0.3
    m.dazu(schlauch([polar(w, 1.1, -0.2).add(v(-0.8, 0, -0.3)), polar(w, 1.9, -0.4).add(v(-0.8, 0, -0.3)), polar(w, 2.7, -0.5).add(v(-0.8, 0, -0.3))], 0.045, 16), '#34c6a4', 0.1)
  }
  g.add(m.netz())
  return g
}

export function einzelstueck(begriff: NahBegriff): Einzelstueck {
  switch (begriff) {
    case 'zellkern': {
      const pore = (w: number, hoch: number, r: number): THREE.Vector3 => v(Math.cos(w) * Math.sin(hoch) * r, Math.cos(hoch) * r * 0.75, Math.sin(w) * Math.sin(hoch) * r)
      return {
        form: zellkern(), radius: 3.1, neigung: 1.05,
        orte: { huelle: polar(0.7, 2.5, 1.2), pore: pore(4.81, 1.5, 2.68), dna: v(-0.75, 0.55, 0.9), koerperchen: v(0.55, 0.85, 0.35) },
      }
    }
    case 'mitochondrium': return {
      form: bauteilForm(begriff), radius: 1.5, neigung: 0.95,
      orte: { aussen: v(0.5, 0.48, 0.7), innen: v(-1.3, 0.6, 0.32), falte: v(0.36, 0.64, 0.05), synthase: v(-0.36, 0.67, -0.2), matrix: v(1.2, 0.58, 0.22), dna: v(-1.05, 0.63, 0.06) },
    }
    case 'ribosom': return {
      form: bauteilForm(begriff), radius: 1.5, neigung: 0.95,
      orte: { gross: v(0, 0.3, -0.05), klein: v(0.76, 0.25, 0.45), mrna: v(-1.3, 0.14, 0.33), kette: v(0.8, 0.2, -0.95) },
    }
    case 'er': {
      const form = new THREE.Group()
      const abschnitt = erAbschnitt(0)
      const mitte = v(0.1, 0, 3.5)
      abschnitt.position.copy(mitte).negate()
      form.add(abschnitt)
      const hier = (w: number, r: number, y: number): THREE.Vector3 => polar(w, r, y).sub(mitte)
      return {
        form, radius: 3.15, neigung: 0.95,
        orte: { rau: hier(1.45, 4.66, 0.1), ribosom: hier(0.95, 3.72, 0.14), raum: hier(1.75, 4.02, 0.28), glatt: hier(2.55, 4.2, 0) },
      }
    }
    case 'golgi': return {
      form: bauteilForm(begriff), radius: 2, neigung: 0.95,
      orte: { ankunft: v(0.3, 0.3, -0.74), sack: v(-0.9, 0.33, 0.22), versand: v(0.5, 0.3, 0.8), vesikel: v(0.15, 0.2, 1.38) },
    }
    case 'lysosom': return {
      form: bauteilForm(begriff), radius: 1.05, neigung: 0.9,
      orte: { haut: v(-0.45, 0.62, -0.35), pumpe: v(0.86, 0, 0), enzym: v(-0.3, 0.15, -0.32), rest: v(0.16, 0.3, -0.16) },
    }
    case 'zellmembran': return {
      form: membranstueck('glucosetransporter', true), radius: 2.6, neigung: 0.42,
      orte: { ...LIPIDORTE, zucker: v(2.1, 1.15, 0.9), protein: v(0, 0.7, 0.5) },
    }
    case 'glucosetransporter': return tor(begriff)
    case 'aminotransporter': return tor(begriff)
    case 'fettrezeptor': return {
      form: membranstueck(begriff, false), radius: 2.6, neigung: 0.35,
      orte: { haken: v(-0.08, 1.95, 0.35), anker: v(0, 0.45, 0.1), schwanz_innen: v(0, -1.35, 0), ...LIPIDORTE },
    }
    case 'virus': return {
      form: netz(virusGeometrie(true), BUNT), radius: 0.66, neigung: 0.75,
      orte: { kapsid: v(-0.42, 0.1, 0.16), ecke: v(0, -0.27, 0.43), rna: v(0.05, 0.2, 0.1) },
    }
    case 'zellskelett': return {
      form: skelett(), radius: 2.8, neigung: 0.6,
      orte: { zentriole: v(-1.9, 0.76, 0.5), roehre: v(-1.3, -0.3, 1.4), motor: v(1.1, 0.25, 1.4), fracht: v(1.1, 1.5, 1.6) },
    }
  }
}
