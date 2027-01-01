import { describe, expect, it } from 'vitest'
import { gewebeFortschreiben } from '../src/kern/gewebe/ablauf.ts'
import { zellhindernis } from '../src/kern/gewebe/auftraege.ts'
import { fresszelleSchicken, lehrherdSetzen, wellenBeginnen, zellapoptose, zelleBeauftragen, zellauftragAbbrechen } from '../src/kern/gewebe/befehle.ts'
import { grosseWelle } from '../src/kern/gewebe/erreger.ts'
import { innenansicht } from '../src/kern/gewebe/innen.ts'
import { PLAETZE, STARTPLATZ, TOCHTERPLATZ, entfernung } from '../src/kern/gewebe/karte.ts'
import { gewebe, gewebelage, herdAuf, zelleAuf } from '../src/kern/gewebe/lage.ts'
import { neuesGewebe, tochterzelle } from '../src/kern/gewebe/start.ts'
import type { Beruf, Gewebestand } from '../src/kern/gewebe/typen.ts'
import { WELLEN } from '../src/kern/gewebe/werte.ts'
import { STUNDE, TEILE } from '../src/kern/werte.ts'
import { FUEHRUNG, ansichtBei, gezeigtAb } from '../src/inhalt/fuehrung.ts'
import { GEWEBESTRATEGEN, gewebeSpielen } from '../tools/gewebestrategen.ts'

const mitZellen = (...zellen: [number, Beruf][]): Gewebestand => ({ ...neuesGewebe(5), zellen: zellen.map(([p, beruf]) => ({ ...tochterzelle(p), beruf })) })
const nachbarn = (p: number): readonly number[] => PLAETZE[p]!.nachbarn

describe('Karte', () => {
  it('ist zusammenhängend, und Nachbarschaft gilt in beide Richtungen', () => {
    for (const p of PLAETZE) {
      expect(entfernung(0, p.nummer)).toBeLessThan(Infinity)
      for (const n of p.nachbarn) expect(nachbarn(n)).toContain(p.nummer)
    }
    expect(nachbarn(STARTPLATZ)).toContain(TOCHTERPLATZ)
  })
})

describe('Gewebe', () => {
  it('kommt zum selben Ergebnis, egal wie oft man nachsieht', () => {
    let s = wellenBeginnen(neuesGewebe(99))
    s = zelleBeauftragen(s, STARTPLATZ, 'fresszelle')
    const ende = 90 * STUNDE
    const direkt = gewebeFortschreiben(s, ende)
    let oft = s
    for (let t = 977; t < ende; t += 977) oft = gewebeFortschreiben(oft, t)
    expect(gewebeFortschreiben(oft, ende)).toEqual(direkt)
  })

  it('lässt Vorräte nie unter null oder auf krumme Werte fallen', () => {
    for (let t = 1; t < 200; t += 13) {
      const s = gewebeFortschreiben(wellenBeginnen(neuesGewebe(t)), t * STUNDE)
      for (const v of Object.values(s.vorraete)) { expect(v).toBeGreaterThanOrEqual(0); expect(Number.isInteger(v)).toBe(true) }
    }
  })

  it('behält immer eine Stammzelle', () => {
    const s = zelleBeauftragen(neuesGewebe(1), STARTPLATZ, 'fresszelle')
    expect(zellhindernis(s, zelleAuf(s, TOCHTERPLATZ)!, 'muskelzelle')).toBe('letzteStammzelle')
    expect(zelleBeauftragen(s, TOCHTERPLATZ, 'muskelzelle')).toBe(s)
  })

  it('gibt beim Abbrechen genau das Bezahlte zurück', () => {
    const a = zelleBeauftragen(neuesGewebe(1), STARTPLATZ, 'ribosom')
    const b = zelleBeauftragen(a, STARTPLATZ, 'ribosom')
    expect(b.vorraete).not.toEqual(a.vorraete)
    expect(zellauftragAbbrechen(b, STARTPLATZ, 1).vorraete).toEqual(a.vorraete)
    expect(zellauftragAbbrechen(b, STARTPLATZ, 0)).toBe(b)
  })

  it('zählt drei gleiche Zellen nebeneinander als Gewebe und macht sie besser', () => {
    const mitte = STARTPLATZ
    const [a, b] = nachbarn(mitte)
    const zwei = mitZellen([mitte, 'muskelzelle'], [a!, 'muskelzelle'], [b!, 'stammzelle'])
    const drei = mitZellen([mitte, 'muskelzelle'], [a!, 'muskelzelle'], [b!, 'muskelzelle'])
    expect(gewebe(zwei)).toHaveLength(0)
    expect(gewebe(drei)).toHaveLength(1)
    expect(gewebelage(drei).zellen.get(mitte)!.leistung).toBeGreaterThan(gewebelage(zwei).zellen.get(mitte)!.leistung)
  })

  it('schickt Fresszellen hin, besiegt den Herd und holt sie heim', () => {
    const ziel = nachbarn(STARTPLATZ).find((n) => n !== TOCHTERPLATZ)!
    let s = lehrherdSetzen(mitZellen([STARTPLATZ, 'fresszelle'], [TOCHTERPLATZ, 'stammzelle']), ziel, 8)
    s = fresszelleSchicken(s, STARTPLATZ, ziel)
    expect(zelleAuf(s, STARTPLATZ)!.einsatz?.weg).toBe('hin')
    s = gewebeFortschreiben(s, 20 * STUNDE)
    expect(s.herde).toHaveLength(0)
    expect(s.gedaechtnis.virus).toBe(1)
    expect(zelleAuf(s, STARTPLATZ)!.einsatz).toBeNull()
  })

  it('bringt die große Welle auch zu dem, der den ganzen Rand zugebaut hat', () => {
    const voll = { ...mitZellen(...PLAETZE.map((p): [number, Beruf] => [p.nummer, 'stammzelle'])) }
    grosseWelle(voll)
    expect(voll.herde).toHaveLength(WELLEN.grosseHerde)
  })

  it('nimmt bei der Apoptose die Erreger mit, aber nie die letzte Zelle', () => {
    const s = lehrherdSetzen(neuesGewebe(1), STARTPLATZ, 30)
    const danach = zellapoptose(s, STARTPLATZ)
    expect(herdAuf(danach, STARTPLATZ)).toBeUndefined()
    expect(danach.zellen).toHaveLength(1)
    const allein = lehrherdSetzen(danach, TOCHTERPLATZ, 30)
    expect(zellapoptose(allein, TOCHTERPLATZ)).toBe(allein)
  })

  it('zeigt jede Zelle auch von innen', () => {
    const s = zelleBeauftragen(neuesGewebe(1), STARTPLATZ, 'lysosom')
    const innen = innenansicht(s, zelleAuf(s, STARTPLATZ)!)
    expect(innen.auftraege[0]?.plan).toBe('lysosom')
    expect(innen.zustand).toBe(100 * TEILE)
  })
})

describe('Balance im Gewebe', () => {
  const quote = (name: string): number => {
    const st = GEWEBESTRATEGEN.find((x) => x.name === name)!
    const laeufe = Array.from({ length: 6 }, (_, i) => gewebeSpielen(st, i * 7919 + 1))
    return laeufe.filter((l) => l.ende.ausgang === 'ueberstanden').length / laeufe.length
  }
  it('belohnt eine ausgewogene Spielweise', () => { expect(quote('ausgewogen')).toBeGreaterThan(0.8) })
  it('verzeiht es, nur alle drei Stunden hinzusehen', () => { expect(quote('ausgewogen, alle 3 h')).toBeGreaterThan(0.6) })
  it('bestraft ein Gewebe ohne Abwehr', () => { expect(quote('ohne Abwehr')).toBeLessThan(0.2) })
})

describe('Ansicht der Einführung', () => {
  it('zeigt beim Tippen auf einen Platz danach genau diesen Platz', () => {
    FUEHRUNG.forEach((s, i) => {
      if (s.handlung?.art === 'platz') expect(ansichtBei(i + 1).platz).toBe(s.handlung.platz)
      if (s.handlung?.art === 'seite') expect(ansichtBei(i + 1).seite).toBe(s.handlung.seite)
      if (s.handlung?.art === 'hinein') expect(ansichtBei(i + 1).innen).toBe(true)
      if (s.handlung?.art === 'hinaus') expect(ansichtBei(i + 1).innen).toBe(false)
    })
  })
  it('erklärt Ziele, große Welle und Tempo, bevor es losgeht', () => {
    for (const marke of ['aufgabe', 'welle', 'tempo'] as const) expect(gezeigtAb(marke)).toBeGreaterThan(0)
  })
})
