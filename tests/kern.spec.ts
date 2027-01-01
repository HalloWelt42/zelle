import { describe, expect, it } from 'vitest'
import type { Spielstand } from '../src/kern/typen.ts'
import { hindernis } from '../src/kern/auftraege.ts'
import { abbrechen, apoptose, beauftragen, umschalten } from '../src/kern/befehle.ts'
import { fortschreiben } from '../src/kern/fortschreiben.ts'
import { raten, schlange } from '../src/kern/raten.ts'
import { neuesSpiel } from '../src/kern/start.ts'
import { BAUPLAENE, MINUTE, STUNDE, TEILE, VIRUS, plaetzeInnen, plaetzeMembran } from '../src/kern/werte.ts'
import { STRATEGEN, spielen } from '../tools/strategen.ts'

const reich = (saat = 1): Spielstand => {
  const s = neuesSpiel(saat)
  s.vorraete = { glucose: 450 * TEILE, aminosaeuren: 450 * TEILE, fettsaeuren: 450 * TEILE }
  return s
}
const ohneViren = (s: Spielstand): Spielstand => ({ ...s, ereignisse: [] })

describe('Zeit ohne Takt', () => {
  it('liefert dasselbe Ergebnis, egal wie oft nachgesehen wird', () => {
    for (let saat = 1; saat <= 12; saat++) {
      let start = beauftragen(beauftragen(beauftragen(reich(saat), 'mitochondrium'), 'lysosom'), 'glucosetransporter')
      start = umschalten(umschalten(start, 'gaerung'), 'alarmplan')
      const ziel = 30 * STUNDE
      const aufEinmal = fortschreiben(start, ziel)
      for (const schritt of [61, 997, 3600]) {
        let s = start
        for (let t = schritt; t < ziel; t += schritt) s = fortschreiben(s, t)
        expect(fortschreiben(s, ziel)).toEqual(aufEinmal)
      }
    }
  })

  it('verändert den übergebenen Stand nicht und rechnet nur mit ganzen Zahlen', () => {
    const s = beauftragen(reich(), 'ribosom')
    const vorher = structuredClone(s)
    const danach = fortschreiben(s, 12345)
    expect(s).toEqual(vorher)
    for (const wert of [...Object.values(danach.vorraete), danach.zustand, danach.saeure, ...danach.auftraege.map((a) => a.rest)]) {
      expect(Number.isInteger(wert)).toBe(true)
    }
  })
})

describe('Energie', () => {
  it('holt aus einem Glucose-Molekül bei der Atmung 30 ATP, bei der Gärung 2', () => {
    const e = raten(umschalten(beauftragen(reich(), 'ribosom'), 'gaerung')).energie
    expect(e.glucoseJeStunde).toBe(Math.ceil(e.atmung / 30) + Math.ceil(e.gaerung / 2))
  })
  it('macht bei leerem Glucosevorrat langsamer, aber nie negativ', () => {
    const s = ohneViren(umschalten(reich(), 'gaerung'))
    s.vorraete.glucose = 0
    s.bauteile.mitochondrium = 5
    s.bauteile.ribosom = 8
    const danach = fortschreiben(beauftragen(s, 'ribosom'), 5 * STUNDE)
    expect(danach.vorraete.glucose).toBeGreaterThanOrEqual(0)
  })
})

describe('Herstellung', () => {
  it('schickt ein Membranprotein über Zellkern, Ribosomen, ER und Golgi-Apparat', () => {
    expect(BAUPLAENE.fettrezeptor.route.map((r) => r.ort)).toEqual(['zellkern', 'ribosomen', 'er', 'golgi'])
    const s = fortschreiben(ohneViren(beauftragen(reich(), 'fettrezeptor')), 10 * MINUTE)
    expect(schlange(s, 'ribosomen')).toHaveLength(1)
    const fertig = fortschreiben(s, 3 * STUNDE)
    expect(fertig.bauteile.fettrezeptor).toBe(2)
    expect(fertig.auftraege).toHaveLength(0)
  })
  it('gibt unberührte Aufträge ganz zurück, begonnene zur Hälfte', () => {
    const vorher = reich()
    const s = beauftragen(vorher, 'ribosom')
    expect(abbrechen(s, 1).vorraete).toEqual(vorher.vorraete)
    const begonnen = fortschreiben(s, 5 * MINUTE)
    expect(abbrechen(begonnen, 1).vorraete.aminosaeuren - begonnen.vorraete.aminosaeuren).toBe(30 * TEILE)
  })
  it('nennt das Hindernis statt still nichts zu tun', () => {
    expect(hindernis(neuesSpiel(1), 'interferon')).toBe('nichtsErkannt')
    expect(hindernis(neuesSpiel(1), 'teilung')).toBe('dnaFehlt')
    const voll = reich()
    voll.bauteile.ribosom = 20
    expect(hindernis(voll, 'ribosom')).toBe('innenVoll')
  })
})

describe('Größe', () => {
  it('lässt den Platz innen schneller wachsen als die Membran', () => {
    for (let g = 2; g <= 5; g++) {
      expect(plaetzeInnen(g) / plaetzeInnen(g - 1)).toBeGreaterThan(plaetzeMembran(g) / plaetzeMembran(g - 1))
    }
  })
})

describe('Virus', () => {
  const befallen = (rna: number): Spielstand => {
    const s = reich()
    s.virusRna = rna
    s.befallErkannt = true
    s.ereignisse = [{ faellig: VIRUS.generationAlle, art: 'generation' }]
    return s
  }
  it('kommt bei eingezogenen Rezeptoren nicht hinein', () => {
    for (let saat = 1; saat <= 30; saat++) {
      const s = fortschreiben(umschalten(neuesSpiel(saat), 'rezeptorenEingezogen'), 20 * STUNDE)
      expect(s.virusRna).toBe(0)
    }
  })
  it('belegt Ribosomen und bremst die eigene Herstellung', () => {
    expect(raten(befallen(30)).virusAnteil).toBe(500)
    expect(raten(befallen(30)).tempo.ribosomen).toBeLessThan(raten(befallen(0)).tempo.ribosomen)
  })
  it('vermehrt sich mit Interferon langsamer', () => {
    const ohne = fortschreiben(befallen(60), 3 * STUNDE)
    const mit = fortschreiben({ ...befallen(60), interferonBis: 8 * STUNDE }, 3 * STUNDE)
    expect(mit.virusRna).toBeLessThan(ohne.virusRna)
  })
  it('löst mit Alarmplan von selbst Interferon aus, auch wenn niemand zusieht', () => {
    const s = fortschreiben(umschalten(befallen(20), 'alarmplan'), 4 * STUNDE)
    expect(s.meldungen.some((m) => m.art === 'interferonAktiv')).toBe(true)
  })
  it('lässt sich durch Apoptose stoppen, aber nur wenn es erkannt ist', () => {
    expect(apoptose(neuesSpiel(1)).ausgang).toBeNull()
    expect(apoptose(befallen(60)).ausgang).toBe('apoptose')
  })
})

describe('Balance', () => {
  const quote = (name: string, ausgang: string): number => {
    const stratege = STRATEGEN.find((x) => x.name === name)!
    const ende = Array.from({ length: 40 }, (_, i) => spielen(stratege, i * 7919 + 1))
    return ende.filter((s) => s.ausgang === ausgang).length / ende.length
  }
  it('belohnt Abwehr und Ausbau zusammen, nicht eines allein', () => {
    expect(quote('ausgewogen', 'geteilt')).toBeGreaterThan(0.7)
    expect(quote('sorglos', 'geteilt')).toBeLessThan(0.3)
    expect(quote('nur Abwehr, kein Ausbau', 'geteilt')).toBe(0)
  })
  it('lässt gute Vorbereitung auch ohne ständiges Nachsehen gewinnen', () => {
    expect(quote('vorbereitet, schaut selten', 'geteilt')).toBeGreaterThan(0.5)
  })
})
