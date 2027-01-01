import {
  FUEHRUNG, ansichtBei, freigaben, gezeigtAb, gleicheHandlung, type Ansicht, type Bedienung, type Handlung, type Lehrschritt, type Marke, type Seite,
} from '../inhalt/fuehrung.ts'
import { innenansicht } from '../kern/gewebe/innen.ts'
import { gewebelage, zelleAuf } from '../kern/gewebe/lage.ts'
import { GEWEBE_FASSUNG } from '../kern/gewebe/start.ts'
import { raten } from '../kern/raten.ts'
import { FASSUNG } from '../kern/start.ts'
import { ausfuehren, fuegen, neueWelt, wartetAufVorrat, weiterrechnen, weltzeit, type Befehl, type Welt } from '../kern/welt.ts'

/** Verbindet die Spieluhr mit dem Regelkern und wacht über die Einführung. Die Oberfläche liest hier und ruft nur handeln(). */

const SPEICHER = 'zelle.welt'
const ABLAGE_FASSUNG = 1
/** Eine echte Sekunde sind bei einfachem Tempo zwei Spielminuten, eine Spielstunde also eine halbe Minute. */
const SPIELSEKUNDEN_JE_SEKUNDE = 120
const ABSTAND_MS = 100
const HOECHSTENS_MS = 1000
/** So schnell läuft die Zeit, wenn in der Einführung noch Vorräte fehlen. */
const TEMPO_BEI_MANGEL = 8

export const TEMPI = [0, 1, 3, 10] as const
export type Tempo = (typeof TEMPI)[number]

interface Ablage {
  fassung: string
  welt: Welt
  schritt: number
  eingefuehrt: boolean
}
const FASSUNGEN = [ABLAGE_FASSUNG, FASSUNG, GEWEBE_FASSUNG].join('.')

function laden(): Ablage | null {
  try {
    const ablage = JSON.parse(localStorage.getItem(SPEICHER) ?? 'null') as Ablage | null
    return ablage?.fassung === FASSUNGEN ? ablage : null
  } catch {
    return null
  }
}

const neueSaat = (): number => crypto.getRandomValues(new Uint32Array(1))[0]!
const BEDIENUNGEN: readonly string[] = ['seite', 'platz', 'hinein', 'hinaus'] satisfies Bedienung['art'][]
const istBedienung = (h: Handlung): h is Bedienung => BEDIENUNGEN.includes(h.art)

class Spiel {
  welt = $state.raw<Welt>(neueWelt(neueSaat()))
  /** Nummer des Lehrschritts. Gleich der Anzahl aller Schritte, sobald frei gespielt wird. */
  schritt = $state(0)
  /** Wer die Einführung einmal beendet hat, darf sie beim nächsten Mal überspringen. */
  eingefuehrt = $state(false)
  tempo = $state<Tempo>(1)
  /** Lag beim Öffnen schon ein Spielstand vor? */
  hatStand = $state(false)
  /** Erst nach der Startseite wird gespielt. */
  begonnen = $state(false)
  /** Liegt das Spiel im Hintergrund, steht die Zeit. */
  #verborgen = $state(false)
  /** Wer sich etwas aus der Nähe ansieht, verliert dabei keine Zeit. */
  angehalten = $state(false)
  #eigeneAnsicht = $state.raw<Ansicht>({ seite: 'zelle', platz: null, innen: false })

  lehre = $derived<Lehrschritt | null>(FUEHRUNG[this.schritt] ?? null)
  ansicht = $derived<Ansicht>(this.lehre ? ansichtBei(this.schritt) : this.#eigeneAnsicht)
  frei = $derived(freigaben(this.schritt))
  zeit = $derived(weltzeit(this.welt))
  gewebe = $derived(this.welt.gewebe)
  lage = $derived(this.welt.gewebe ? gewebelage(this.welt.gewebe) : null)
  /** Die Zelle, deren Inneres gerade zu sehen ist. */
  zelle = $derived.by(() => {
    if (!this.welt.gewebe) return this.welt.zelle
    const z = this.ansicht.innen && this.ansicht.platz !== null ? zelleAuf(this.welt.gewebe, this.ansicht.platz) : undefined
    return z ? innenansicht(this.welt.gewebe, z) : null
  })
  werte = $derived(raten(this.welt.zelle))

  /** In der Einführung: fehlen für die verlangte Handlung noch Vorräte? */
  mangel = $derived.by(() => {
    const h = this.lehre?.handlung
    return h !== undefined && !istBedienung(h) && wartetAufVorrat(this.welt, h)
  })
  /** In der Einführung: darf es mit "Weiter" weitergehen? */
  bereit = $derived(this.lehre !== null && !this.lehre.handlung && (this.lehre.warten?.bis(this.welt) ?? true))
  /** Mit welchem Tempo die Spielzeit gerade wirklich läuft. */
  laeuft = $derived.by(() => {
    if (!this.begonnen || this.#verborgen || this.angehalten) return 0
    if (!this.lehre) return this.gewebe?.ausgang === 'verloren' ? 0 : this.tempo
    if (this.mangel) return TEMPO_BEI_MANGEL
    return this.lehre.warten && !this.bereit ? this.lehre.warten.tempo : 0
  })

  #uhr = 0
  #zuletzt = 0

  /** Der Spielstand ist schon vor dem ersten Bild da, sonst blitzt beim Laden der Anfang der Einführung auf. */
  constructor() {
    const ablage = laden()
    if (!ablage) return
    this.welt = ablage.welt
    this.schritt = ablage.schritt
    this.eingefuehrt = ablage.eingefuehrt
    this.hatStand = true
    this.tempo = 0
  }

  /** Verlässt die Startseite. Frei gespielt wird ab da mit normalem Tempo. */
  beginnen(): void {
    this.begonnen = true
    if (!this.lehre && !this.gewebe?.ausgang) this.tempo = 1
    this.#sichern()
  }

  starten(): () => void {
    this.#uhr = weltzeit(this.welt)
    this.#zuletzt = performance.now()
    const wecker = setInterval(() => this.#weiter(), ABSTAND_MS)
    const sichern = (): void => this.#sichern()
    const gewechselt = (): void => this.#sichtbarkeit(document.hidden)
    window.addEventListener('pagehide', sichern)
    document.addEventListener('visibilitychange', gewechselt)
    return () => {
      clearInterval(wecker)
      window.removeEventListener('pagehide', sichern)
      document.removeEventListener('visibilitychange', gewechselt)
    }
  }

  /** Beim Wechsel von Tab oder App wird gespeichert und angehalten. Die Einführung läuft danach von selbst weiter, freies Spiel erst auf Tastendruck. */
  #sichtbarkeit(verborgen: boolean): void {
    this.#verborgen = verborgen
    if (!verborgen) return
    if (!this.lehre) this.tempo = 0
    this.#sichern()
  }

  #weiter(): void {
    const jetzt = performance.now()
    const vergangen = Math.min(HOECHSTENS_MS, jetzt - this.#zuletzt)
    this.#zuletzt = jetzt
    if (this.laeuft === 0) return
    this.#uhr += (vergangen / 1000) * SPIELSEKUNDEN_JE_SEKUNDE * this.laeuft
    const vorher = this.welt.gewebe
    this.welt = weiterrechnen(this.welt, Math.floor(this.#uhr))
    this.#beiGefahrBremsen(vorher?.naechsteMeldung ?? 0, vorher?.herde.length ?? 0)
  }

  /** Taucht nach ruhiger Zeit ein Herd auf, fällt der Schnelllauf auf normales Tempo zurück. */
  #beiGefahrBremsen(seit: number, herdeVorher: number): void {
    const g = this.welt.gewebe
    if (!g || this.lehre || g.naechsteMeldung === seit) return
    const neue = g.meldungen.filter((m) => m.nummer >= seit)
    const gefahr = (herdeVorher === 0 && g.herde.length > 0) || neue.some((m) => m.art === 'grosseWelle' || m.art === 'befallen')
    if (gefahr && this.tempo > 1) this.tempo = 1
    if (neue.some((m) => m.art === 'ueberstanden' || m.art === 'verloren')) { this.tempo = 0; this.#sichern() }
  }

  #sichern(): void {
    if (!this.begonnen) return
    const ablage: Ablage = { fassung: FASSUNGEN, welt: this.welt, schritt: this.schritt, eingefuehrt: this.eingefuehrt }
    localStorage.setItem(SPEICHER, JSON.stringify(ablage))
  }

  /** In der Einführung geht nur genau das, was der Schritt verlangt. Liefert, ob etwas geschehen ist. */
  handeln(h: Handlung): boolean {
    const verlangt = this.lehre?.handlung
    if (this.lehre && !(verlangt && gleicheHandlung(h, verlangt))) return false
    if (istBedienung(h)) { if (!this.lehre) this.#ansehen(h) }
    else if (!this.#befehlen(h)) return false
    if (this.lehre) this.#naechsterSchritt()
    this.#sichern()
    return true
  }

  #befehlen(b: Befehl): boolean {
    const neu = ausfuehren(this.welt, b)
    if (neu === this.welt) return false
    this.welt = neu
    return true
  }
  #ansehen(b: Bedienung): void {
    const a = this.#eigeneAnsicht
    if (b.art === 'seite') this.#eigeneAnsicht = { ...a, seite: b.seite }
    else if (b.art === 'platz') this.#eigeneAnsicht = { seite: 'zelle', platz: b.platz, innen: false }
    else this.#eigeneAnsicht = { ...a, innen: b.art === 'hinein' }
  }
  nichtsWaehlen(): void { if (!this.lehre) this.#eigeneAnsicht = { seite: 'zelle', platz: null, innen: false } }

  /** Wird die Stelle der Oberfläche schon gezeigt? */
  gezeigt(marke: Marke): boolean { return !this.lehre || gezeigtAb(marke) <= this.schritt }

  weiter(): void {
    if (!this.bereit) return
    this.#naechsterSchritt()
    this.#sichern()
  }
  #naechsterSchritt(): void {
    this.schritt++
    const fuegung = this.lehre?.fuegung
    if (fuegung) this.welt = fuegen(this.welt, fuegung)
    this.#uhr = weltzeit(this.welt)
    if (!this.lehre) this.#freiSpielen()
  }
  #freiSpielen(): void {
    this.eingefuehrt = true
    this.tempo = 1
    this.#eigeneAnsicht = { seite: 'zelle', platz: null, innen: false }
  }

  ueberspringen(): void {
    if (this.eingefuehrt) this.neuesGewebe()
  }
  /** Eine neue Runde im Gewebe, ohne Einführung. */
  neuesGewebe(): void {
    this.welt = fuegen(fuegen(neueWelt(neueSaat()), { art: 'gewebeBeginnt' }), { art: 'wellenBeginnen' })
    this.#uhr = weltzeit(this.welt)
    this.schritt = FUEHRUNG.length
    this.#freiSpielen()
    this.#sichern()
  }
  einfuehrungVonVorn(): void {
    this.begonnen = true
    this.welt = neueWelt(neueSaat())
    this.#uhr = 0
    this.schritt = 0
    this.#sichern()
  }
}

export const spiel = new Spiel()
export type { Seite }
