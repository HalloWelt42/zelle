import { describe, expect, it } from 'vitest'
import { FUEHRUNG, freigaben, type Bedienung, type Handlung } from '../src/inhalt/fuehrung.ts'
import { LEXIKON } from '../src/inhalt/lexikon.ts'
import { ausfuehren, fuegen, neueWelt, wartetAufVorrat, weiterrechnen, weltzeit, type Befehl, type Welt } from '../src/kern/welt.ts'
import { BAUPLAENE, MINUTE, STUNDE, TEILE } from '../src/kern/werte.ts'

const NUR_ANSICHT: readonly Bedienung['art'][] = ['seite', 'platz', 'hinein', 'hinaus']
const istBefehl = (h: Handlung): h is Befehl => !(NUR_ANSICHT as readonly string[]).includes(h.art)

/** Spielt die Einführung so, wie ein Spieler sie spielen muss. Wartet höchstens zwei Spieltage auf etwas. */
function durchspielen(saat: number, jeSchritt?: (w: Welt, i: number) => void): Welt {
  let w = neueWelt(saat)
  const warteBis = (fertig: (w: Welt) => boolean, wo: string): void => {
    const schluss = weltzeit(w) + 48 * STUNDE
    while (!fertig(w)) {
      expect(weltzeit(w), `bleibt hängen bei "${wo}"`).toBeLessThan(schluss)
      w = weiterrechnen(w, weltzeit(w) + 5 * MINUTE)
    }
  }
  FUEHRUNG.forEach((s, i) => {
    if (s.fuegung) w = fuegen(w, s.fuegung)
    const { handlung } = s
    if (handlung && istBefehl(handlung)) {
      warteBis((x) => !wartetAufVorrat(x, handlung), s.titel)
      const vorher = w
      w = ausfuehren(w, handlung)
      expect(w, `"${s.titel}" lässt sich nicht ausführen`).not.toBe(vorher)
    }
    if (s.warten) warteBis(s.warten.bis, s.titel)
    jeSchritt?.(w, i)
  })
  return w
}

describe('Einführung', () => {
  it('lässt sich mit jeder Saat bis zum Ende spielen, ohne dass etwas verloren geht', () => {
    for (let saat = 1; saat <= 25; saat++) {
      const w = durchspielen(saat * 7919)
      expect(w.zelle.ausgang).toBe('geteilt')
      expect(w.zelle.nachbarn.every((n) => n !== 'infiziert')).toBe(true)
      expect(w.gewebe!.zellen).toHaveLength(3)
      expect(w.gewebe!.gedaechtnis.virus).toBe(1)
      expect(w.gewebe!.naechsteWelle).toBeGreaterThan(w.gewebe!.stand)
    }
  })

  it('hält die Zelle dabei gesund', () => {
    durchspielen(7, (w) => expect(w.zelle.zustand).toBeGreaterThan(60 * TEILE))
  })

  it('zeigt zu jedem Auftrag die Stationen und Vorräte, die er braucht', () => {
    FUEHRUNG.forEach((s, i) => {
      if (s.handlung?.art !== 'bauen') return
      const f = freigaben(i)
      const { plan } = s.handlung
      expect(f.plaene.has(plan)).toBe(true)
      for (const r of BAUPLAENE[plan].route) expect(f.stationen.has(r.ort)).toBe(true)
      for (const v of Object.keys(BAUPLAENE[plan].kosten)) expect(f.anzeigen.has(v as 'glucose')).toBe(true)
    })
  })

  it('sagt bei jeder Handlung, was zu tun ist, und verlangt nie zwei Dinge zugleich', () => {
    for (const s of FUEHRUNG) {
      expect(Boolean(s.tun)).toBe(Boolean(s.handlung))
      expect(Boolean(s.handlung && s.warten)).toBe(false)
      expect(s.zeigen.length).toBeGreaterThan(0)
      if (s.blick) expect(LEXIKON[s.blick]).toBeDefined()
    }
  })
})
