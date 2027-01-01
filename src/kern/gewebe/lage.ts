import type { Bauteil, Vorrat } from '../typen.ts'
import { AUFNAHME, ENERGIE, INNERE_BAUTEILE, STUNDE, TEILE, ZUSTAND_MAX, grundbedarf } from '../werte.ts'
import { PLAETZE, entfernung } from './karte.ts'
import type { Beruf, ErregerArt, Gewebestand, Herd, Koerperzelle } from './typen.ts'
import {
  DIFFUSION, ENERGIE_JE_BAUTEIL, ERREGER, FRESSZELLE, GEDAECHTNIS, GEWEBEBERUFE, GEWEBE_AB, HEILUNG_JE_STUNDE, HUNGER_JE_STUNDE,
  INTERFERON_SCHUTZ, KERNTEIL, LAGER, VERSORGUNG_MINDESTENS, WIRKUNG,
} from './werte.ts'

/** Alles, was sich aus dem Gewebe ableiten lässt. Reine Funktionen, nichts davon wird gespeichert. */

export const zelleAuf = (s: Gewebestand, platz: number): Koerperzelle | undefined => s.zellen.find((z) => z.platz === platz)
export const herdAuf = (s: Gewebestand, platz: number): Herd | undefined => s.herde.find((h) => h.platz === platz)
export const zuHause = (z: Koerperzelle): boolean => z.einsatz === null

/** Zusammenhängende Gruppen von Zellen, für die die Bedingung gilt. */
export function gruppen(s: Gewebestand, gehoertDazu: (z: Koerperzelle) => boolean): Koerperzelle[][] {
  const offen = new Map(s.zellen.filter(gehoertDazu).map((z) => [z.platz, z]))
  const ergebnis: Koerperzelle[][] = []
  while (offen.size > 0) {
    const gruppe = [offen.values().next().value!]
    offen.delete(gruppe[0]!.platz)
    for (let i = 0; i < gruppe.length; i++) {
      for (const n of PLAETZE[gruppe[i]!.platz]!.nachbarn) {
        const z = offen.get(n)
        if (!z) continue
        offen.delete(n)
        gruppe.push(z)
      }
    }
    ergebnis.push(gruppe)
  }
  return ergebnis
}

export interface Gewebeverbund { beruf: Beruf; plaetze: number[] }
/** Ab drei gleichen Zellen nebeneinander arbeiten sie als Gewebe. */
export function gewebe(s: Gewebestand): Gewebeverbund[] {
  return GEWEBEBERUFE.flatMap((beruf) =>
    gruppen(s, (z) => z.beruf === beruf).filter((g) => g.length >= GEWEBE_AB).map((g) => ({ beruf, plaetze: g.map((z) => z.platz) })))
}

export interface Zellwerte {
  bedarf: number
  angebot: number
  /** In Promille des Bedarfs. */
  versorgung: number
  botenstoff: number
  imGewebe: boolean
  /** 1000 entspricht einem voll versorgten Kernteil. */
  leistung: number
  zustandJeStunde: number
}

export interface Gewebelage {
  zellen: Map<number, Zellwerte>
  gewebe: Gewebeverbund[]
  vorraete: Record<Vorrat, number>
  lager: number
  /** Promille mehr Nährstoffe durch Muskelzellen am Blutgefäß. */
  durchblutung: number
  nerven: number
}

const teileInnen = (z: Koerperzelle): number => INNERE_BAUTEILE.reduce((n, b: Bauteil) => n + (b === 'mitochondrium' ? 0 : z.bauteile[b]), 0)

function energie(z: Koerperzelle, hungert: boolean): Pick<Zellwerte, 'bedarf' | 'angebot' | 'versorgung'> {
  const bedarf = grundbedarf(z.groesse) + ENERGIE_JE_BAUTEIL * teileInnen(z)
  const angebot = z.bauteile.mitochondrium * ENERGIE.atpJeMitochondrium
  const versorgung = Math.min(1000, Math.floor((1000 * angebot) / bedarf))
  return { bedarf, angebot, versorgung: hungert ? Math.max(VERSORGUNG_MINDESTENS, Math.floor(versorgung / 2)) : versorgung }
}

const begrenzt = (wert: number, hoechstens: number): number => Math.min(wert, hoechstens)

export function lagerplatz(s: Gewebestand): number { return LAGER.grund + LAGER.jeZelle * s.zellen.length }

export function gewebelage(s: Gewebestand): Gewebelage {
  const verbuende = gewebe(s)
  const imVerbund = new Set(verbuende.flatMap((v) => v.plaetze))
  const hungert = s.vorraete.glucose <= 0
  const grund = new Map(s.zellen.map((z) => [z.platz, energie(z, hungert)]))
  const roh = (z: Koerperzelle): number => {
    const punkte = z.bauteile[KERNTEIL[z.beruf]] * grund.get(z.platz)!.versorgung
    return imVerbund.has(z.platz) ? Math.floor((punkte * (1000 + WIRKUNG.gewebe)) / 1000) : punkte
  }
  const gewicht = new Map(s.zellen.map((z) => [z.platz, roh(z)]))
  const botenstoff = (z: Koerperzelle): number => z.beruf === 'druesenzelle' ? 0 : begrenzt(
    PLAETZE[z.platz]!.nachbarn.reduce((n, p) => n + (zelleAuf(s, p)?.beruf === 'druesenzelle' ? Math.floor((gewicht.get(p)! * WIRKUNG.botenstoff) / 1000) : 0), 0),
    WIRKUNG.botenstoffHoechstens)
  const zellen = new Map<number, Zellwerte>()
  for (const z of s.zellen) {
    const boten = botenstoff(z)
    zellen.set(z.platz, {
      ...grund.get(z.platz)!, botenstoff: boten, imGewebe: imVerbund.has(z.platz),
      leistung: Math.floor((gewicht.get(z.platz)! * (1000 + boten)) / 1000),
      zustandJeStunde: zustandsrate(s, z, hungert),
    })
  }
  const summe = (beruf: Beruf, wo: (z: Koerperzelle) => boolean = () => true): number =>
    s.zellen.filter((z) => z.beruf === beruf && wo(z)).reduce((n, z) => n + zellen.get(z.platz)!.leistung, 0)
  const durchblutung = begrenzt(Math.floor((summe('muskelzelle', (z) => PLAETZE[z.platz]!.blutgefaess) * WIRKUNG.durchblutung) / 1000), WIRKUNG.durchblutungHoechstens)
  return { zellen, gewebe: verbuende, durchblutung, nerven: summe('nervenzelle'), lager: lagerplatz(s), vorraete: vorratsraten(s, zellen, durchblutung) }
}

/** Wie viel von den Nährstoffen an diesem Platz ankommt, in Promille. */
export const diffusion = (platz: number): number => DIFFUSION[Math.min(PLAETZE[platz]!.abstand, DIFFUSION.length - 1)]!

function vorratsraten(s: Gewebestand, zellen: Map<number, Zellwerte>, durchblutung: number): Record<Vorrat, number> {
  const voll = lagerplatz(s) * TEILE
  const aufnahme = (v: Vorrat): number => s.zellen.reduce((n, z) => {
    const menge = z.bauteile[AUFNAHME[v].bauteil] * AUFNAHME[v].menge
    return n + Math.floor((Math.floor((menge * diffusion(z.platz)) / 1000) * (1000 + durchblutung)) / 1000)
  }, 0)
  const verbrauch = [...zellen.values()].reduce((n, w) => n + Math.ceil(Math.min(w.bedarf, w.angebot) / ENERGIE.atpJeGlucoseAtmung), 0)
  const amAnschlag = (v: Vorrat, rate: number): number =>
    (rate > 0 && s.vorraete[v] >= voll) || (rate < 0 && s.vorraete[v] <= 0) ? 0 : rate
  return {
    glucose: amAnschlag('glucose', aufnahme('glucose') - verbrauch),
    aminosaeuren: amAnschlag('aminosaeuren', aufnahme('aminosaeuren')),
    fettsaeuren: amAnschlag('fettsaeuren', aufnahme('fettsaeuren')),
  }
}

const anteil = (last: number, promille: number): number => Math.ceil((last * promille) / 1000)

function zustandsrate(s: Gewebestand, z: Koerperzelle, hungert: boolean): number {
  const daheim = herdAuf(s, z.platz)
  let schaden = daheim ? anteil(daheim.last, ERREGER[daheim.art].schaden) : 0
  for (const n of PLAETZE[z.platz]!.nachbarn) {
    const h = herdAuf(s, n)
    if (h) schaden += anteil(h.last, ERREGER[h.art].gift)
  }
  const gegner = z.einsatz?.weg === 'dort' ? herdAuf(s, z.einsatz.ziel) : undefined
  if (gegner) schaden += anteil(gegner.last, FRESSZELLE.schaden)
  const rate = (hungert ? -HUNGER_JE_STUNDE : schaden === 0 ? HEILUNG_JE_STUNDE : 0) - schaden
  return rate > 0 && z.zustand >= ZUSTAND_MAX * TEILE ? 0 : rate
}

/** Wie gut ein Platz vor Ansteckung geschützt ist, in Promille. */
export function schutz(s: Gewebestand, lage: Gewebelage, platz: number, art: ErregerArt): number {
  const umkreis = [platz, ...PLAETZE[platz]!.nachbarn]
  let wert = umkreis.reduce((n, p) => n + (zelleAuf(s, p)?.beruf === 'schleimhautzelle' ? Math.floor((lage.zellen.get(p)!.leistung * WIRKUNG.schleim) / 1000) : 0), 0)
  const gewarnt = art === 'virus' && PLAETZE[platz]!.nachbarn.some((p) => zelleAuf(s, p) && herdAuf(s, p)?.art === 'virus')
  if (gewarnt) wert += INTERFERON_SCHUTZ
  return begrenzt(wert, WIRKUNG.schleimHoechstens)
}

export function fresskraft(w: Zellwerte): number { return Math.floor((w.leistung * FRESSZELLE.kraft) / 1000) }

export function gedaechtnisschutz(s: Gewebestand, art: ErregerArt): number {
  return begrenzt(s.gedaechtnis[art] * GEDAECHTNIS.jeSieg, GEDAECHTNIS.hoechstens)
}

export function wegzeit(lage: Gewebelage, von: number, nach: number): number {
  const sekunden = Math.max(1, entfernung(von, nach)) * FRESSZELLE.wegMinuten * 60
  return Math.ceil((sekunden * 1000) / (1000 + Math.floor((lage.nerven * WIRKUNG.tempoDerFresszellen) / 1000)))
}

/** Ab wann Nervenzellen die nächste Welle melden. 0, solange nichts zu sehen ist. */
export function warnung(s: Gewebestand, lage: Gewebelage): number {
  const vorlauf = Math.floor((lage.nerven * WIRKUNG.warnungStunden * STUNDE) / 1000)
  return s.naechsteWelle > 0 && lage.nerven > 0 && s.naechsteWelle - s.stand <= vorlauf ? s.naechsteWelle : 0
}

/** Anteil der gesunden Plätze im ganzen Ausschnitt, in Prozent. */
export function gesundheit(s: Gewebestand): number {
  return Math.round((100 * (PLAETZE.length - s.herde.length)) / PLAETZE.length)
}
