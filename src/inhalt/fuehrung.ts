import type { Bauplan, Schalter, Station } from '../kern/typen.ts'
import { STARTPLATZ, TOCHTERPLATZ, PLAETZE } from '../kern/gewebe/karte.ts'
import { zelleAuf } from '../kern/gewebe/lage.ts'
import type { Befehl, Fuegung, Welt } from '../kern/welt.ts'
import type { Begriff } from './lexikon.ts'

/**
 * Die Einführung. Jeder Schritt erklärt genau eine Sache und lässt genau eine Handlung zu. Alles andere ist so lange
 * abgedunkelt und gesperrt. Was noch nicht erklärt wurde, ist gar nicht erst zu sehen.
 */

export type Anzeige = 'glucose' | 'aminosaeuren' | 'fettsaeuren' | 'atp' | 'zustand' | 'nachbarn'
export type Seite = 'bauen' | 'steuern' | 'zelle' | 'ziele' | 'lexikon'

/** Bedienungen, die nur die Ansicht ändern. */
export type Bedienung = { art: 'seite'; seite: Seite } | { art: 'platz'; platz: number } | { art: 'hinein' } | { art: 'hinaus' }
export type Handlung = Befehl | Bedienung

/** Stellen der Oberfläche, die hell bleiben. In der Oberfläche steht derselbe Name an data-fuehrung. */
export type Marke =
  | 'buehne' | 'kette' | 'vorraete' | 'tempo' | 'aufgabe' | 'auswahl' | 'innenleben' | 'hinein' | 'hinaus' | 'schicken' | 'virenlage' | 'welle'
  | `station:${Station}` | `anzeige:${Anzeige}` | `plan:${Bauplan}` | `schalter:${Schalter}` | `seite:${Seite}` | `platz:${number}` | `auftrag:${string}`

interface Freischaltung {
  plaene: readonly Bauplan[]
  anzeigen: readonly Anzeige[]
  stationen: readonly Station[]
  schalter: readonly Schalter[]
  /** Namensschilder in der Zelle. */
  begriffe: readonly Begriff[]
}

export interface Lehrschritt {
  titel: string
  text: string
  /** Die eine Sache, die der Spieler jetzt tun soll. */
  tun?: string
  zeigen: readonly Marke[]
  /** Die Kamera rückt an diesen Zellbestandteil heran. */
  blick?: Begriff
  seite?: Seite
  /** Dieser Platz ist im Gewebe ausgewählt. */
  platz?: number | null
  /** Ob das Innere der ausgewählten Zelle offen ist. */
  innen?: boolean
  handlung?: Handlung
  warten?: { bis: (w: Welt) => boolean; tempo: number }
  /** Geschieht, sobald der Schritt beginnt. */
  fuegung?: Fuegung
  frei?: Partial<Freischaltung>
}

/** Hier siedelt in der Einführung die dritte Zelle, und hier taucht der erste Herd auf. */
export const LEHRPLATZ = PLAETZE[STARTPLATZ]!.nachbarn.find((n) => n !== TOCHTERPLATZ && PLAETZE[TOCHTERPLATZ]!.nachbarn.includes(n) && !PLAETZE[n]!.rand)!
export const LEHRHERD = PLAETZE[STARTPLATZ]!.nachbarn.find((n) => n !== LEHRPLATZ && n !== TOCHTERPLATZ && !PLAETZE[TOCHTERPLATZ]!.nachbarn.includes(n) && !PLAETZE[n]!.blutgefaess)!

const bauen = (plan: Bauplan): Handlung => ({ art: 'bauen', plan })
const beruf = (w: Welt, platz: number): string | undefined => (w.gewebe ? zelleAuf(w.gewebe, platz)?.beruf : undefined)

export const FUEHRUNG: readonly Lehrschritt[] = [
  {
    titel: 'Hallo! Das bist du', zeigen: ['buehne'],
    text: 'Du bist eine einzelne Zelle in der Schleimhaut einer Nase. Du siehst dich von oben, und die Decke ist abgenommen, damit du hineinschauen kannst. Die grauen Flächen ringsum sind deine Nachbarzellen.',
  },
  {
    titel: 'Dein Ziel', zeigen: ['buehne'],
    text: 'Zuerst sollst du so groß und gesund werden, dass aus dir zwei Zellen werden. Danach wächst du mit deinen Tochterzellen zu einem Gewebe und schließlich zu einem Organ heran. Dabei kommen immer wieder Krankheitserreger, und nach zehn Tagen eine große Welle. Die musst du überstehen.',
  },
  {
    titel: 'So läuft die Einführung', zeigen: ['buehne'],
    text: 'Ich zeige dir alles der Reihe nach. Hell ist immer das, worum es gerade geht. Wenn du etwas tun sollst, steht es unten im Kasten. Die Zeit läuft nur, wenn wir auf etwas warten, du kannst also in Ruhe lesen.',
  },
  {
    titel: 'Die Zellmembran', zeigen: ['buehne'], blick: 'zellmembran', frei: { begriffe: ['zellmembran'] },
    text: 'Der türkise Rand ist deine Zellmembran, die Hülle der Zelle. Sie besteht aus einer doppelten Schicht Fettmoleküle und hält alles zusammen. Hinein kommt nur, was durch eine passende Öffnung darf.',
  },
  {
    titel: 'Der Zellkern', zeigen: ['buehne'], blick: 'zellkern', frei: { begriffe: ['zellkern'] },
    text: 'In der Mitte liegt der Zellkern. Die bunten Fäden darin sind deine DNA, sie enthält alle Baupläne der Zelle. Die DNA bleibt immer im Kern. Braucht die Zelle einen Bauplan, wird eine Abschrift gemacht. Sie heißt mRNA.',
  },
  {
    titel: 'Die Ribosomen', zeigen: ['buehne'], blick: 'ribosom', frei: { begriffe: ['ribosom'] },
    text: 'Die blauen Knubbel sind Ribosomen. Sie lesen die Abschrift aus dem Zellkern und bauen danach Proteine. Proteine sind die Werkzeuge und Bauteile der Zelle, fast alles hier besteht aus ihnen.',
  },
  {
    titel: 'Aminosäuren', zeigen: ['anzeige:aminosaeuren'], frei: { anzeigen: ['aminosaeuren'] },
    text: 'Proteine werden aus Aminosäuren zusammengesetzt. Hier siehst du deinen Vorrat. Die kleine Zahl daneben sagt, wie viel in jeder Spielstunde dazukommt.',
  },
  {
    titel: 'Dein erster Auftrag', zeigen: ['plan:ribosom'], seite: 'bauen', handlung: bauen('ribosom'), frei: { plaene: ['ribosom'], stationen: ['zellkern', 'ribosomen'] },
    text: 'Mit mehr Ribosomen baust du schneller. Rechts neben dem Namen steht, wie viele du schon hast und was der Bau kostet.',
    tun: 'Tippe auf "Ribosomen".',
  },
  {
    titel: 'Sieh deinem Auftrag zu', zeigen: ['buehne', 'kette'], warten: { bis: (w) => w.zelle.bauteile.ribosom >= 4, tempo: 2.5 },
    text: 'Erst schreibt der Zellkern den Bauplan ab. Die Abschrift wandert zu den Ribosomen, und die bauen danach. Unten siehst du, an welcher Station dein Auftrag gerade ist.',
  },
  {
    titel: 'Das ER', zeigen: ['buehne'], blick: 'er', frei: { begriffe: ['er'] },
    text: 'Die pinken Falten um den Kern heißen Endoplasmatisches Retikulum, kurz ER. Viele Proteine werden hier in ihre richtige Form gefaltet. Nur richtig gefaltet können sie ihre Aufgabe erfüllen.',
  },
  {
    titel: 'Der Golgi-Apparat', zeigen: ['buehne'], blick: 'golgi', frei: { begriffe: ['golgi'] },
    text: 'Der orange Stapel ist der Golgi-Apparat, die Poststelle der Zelle. Er sortiert fertige Proteine und verpackt sie in kleine Bläschen, die Vesikel. Die bringen sie ans Ziel.',
  },
  {
    titel: 'Ein Tor in der Membran', zeigen: ['plan:aminotransporter'], seite: 'bauen', handlung: bauen('aminotransporter'),
    frei: { plaene: ['aminotransporter'], stationen: ['er', 'golgi'], begriffe: ['aminotransporter'], anzeigen: ['fettsaeuren'] },
    text: 'Aminosäuren kommen nur durch ein eigenes Tor in die Zelle. Mit einem zweiten Tor bekommst du doppelt so viele. Die Fettsäuren, die es auch kostet, erkläre ich dir gleich.',
    tun: 'Tippe auf "Aminosäure-Tor".',
  },
  {
    titel: 'Vier Stationen', zeigen: ['buehne', 'kette'], warten: { bis: (w) => w.zelle.bauteile.aminotransporter >= 2, tempo: 3.5 },
    text: 'Dieser Auftrag braucht alle vier Stationen: Der Zellkern schreibt ab, die Ribosomen bauen, das ER faltet und der Golgi-Apparat verpackt. Danach setzt sich das fertige Tor in die Membran.',
  },
  {
    titel: 'Glucose und ATP', zeigen: ['anzeige:glucose', 'anzeige:atp'], frei: { anzeigen: ['glucose', 'atp'], begriffe: ['glucosetransporter'] },
    text: 'Arbeit braucht Energie. Deine Zelle nutzt dafür ATP. Gewonnen wird es vor allem aus Glucose, also Traubenzucker. Steht ATP auf 100 %, läuft alles mit vollem Tempo. Sinkt es, wird alles langsamer.',
  },
  {
    titel: 'Die Mitochondrien', zeigen: ['buehne'], blick: 'mitochondrium', frei: { begriffe: ['mitochondrium'] },
    text: 'Hier entsteht das meiste ATP. In den Falten der Mitochondrien wird Glucose mit Hilfe von Sauerstoff verarbeitet. Das heißt Zellatmung, und darum musst du Luft holen und essen.',
  },
  {
    titel: 'Mehr Energie', zeigen: ['plan:mitochondrium'], seite: 'bauen', handlung: bauen('mitochondrium'), frei: { plaene: ['mitochondrium'] },
    text: 'Eine wachsende Zelle braucht mehr Energie. Sorge also vor, bevor es knapp wird.',
    tun: 'Tippe auf "Mitochondrium".',
  },
  {
    titel: 'Es wird gebaut', zeigen: ['buehne', 'kette'], warten: { bis: (w) => w.zelle.bauteile.mitochondrium >= 2, tempo: 2.5 },
    text: 'In echt entstehen Mitochondrien, indem sich vorhandene teilen. Die Proteine dafür liefert zum größten Teil die Zelle. Diesen Teil siehst du hier.',
  },
  {
    titel: 'Fettsäuren', zeigen: ['anzeige:fettsaeuren'], frei: { begriffe: ['fettrezeptor'] },
    text: 'Aus Fettsäuren baut die Zelle neue Membran. Fett kommt in kleinen Paketen aus dem Blut. Rosa Greifarme in der Membran, die LDL-Rezeptoren, halten die Pakete fest und ziehen sie herein.',
  },
  {
    titel: 'Werde größer', zeigen: ['plan:membran'], seite: 'bauen', handlung: bauen('membran'), frei: { plaene: ['membran'] },
    text: 'In deiner Zelle ist nur begrenzt Platz. Mit mehr Membran passt mehr hinein. Zum Teilen brauchst du Größe 4, jetzt hast du Größe 1.',
    tun: 'Tippe auf "Membran erweitern".',
  },
  {
    titel: 'Die Zelle wächst', zeigen: ['buehne', 'kette'], warten: { bis: (w) => w.zelle.groesse >= 2, tempo: 5 },
    text: 'Neue Membran entsteht am ER und kommt über den Golgi-Apparat nach außen. Achte auf den Rand: Gleich wächst deine Zelle.',
  },
  {
    titel: 'Bist du gesund?', zeigen: ['anzeige:zustand', 'anzeige:nachbarn'], frei: { anzeigen: ['zustand', 'nachbarn'] },
    text: 'Das Herz zeigt, wie gut es dir geht. Bei 0 % stirbt die Zelle. Daneben steht, wie viele deiner acht Nachbarzellen gesund sind.',
  },
  {
    titel: 'Viren im Anflug!', zeigen: ['buehne'], fuegung: { art: 'virenNahen' }, frei: { begriffe: ['virus'] },
    text: 'Die grünen Kugeln draußen sind Schnupfenviren. Ein Virus kann sich nicht allein vermehren. Es schleust seinen Bauplan in eine Zelle, und deren Ribosomen bauen dann neue Viren. Hinein kommt es durch dieselbe Tür wie das Fett.',
  },
  {
    titel: 'Die Lysosomen', zeigen: ['buehne'], blick: 'lysosom', frei: { begriffe: ['lysosom'] },
    text: 'Gut, dass es Lysosomen gibt, die grünen Bläschen. Sie sind voller Verdauungsenzyme und zerlegen, was nicht hierhergehört: Abfall, alte Zellteile und auch Viren.',
  },
  {
    titel: 'Verstärke die Abwehr', zeigen: ['plan:lysosom'], seite: 'bauen', handlung: bauen('lysosom'), frei: { plaene: ['lysosom'] },
    text: 'Ein zweites Lysosom zerlegt doppelt so viele Viren.',
    tun: 'Tippe auf "Lysosom".',
  },
  {
    titel: 'Gleich bist du bereit', zeigen: ['buehne', 'kette'], warten: { bis: (w) => w.zelle.bauteile.lysosom >= 2, tempo: 4 },
    text: 'Auch die Enzyme im Lysosom sind Proteine. Darum läuft der Auftrag wieder durch alle vier Stationen.',
  },
  {
    titel: 'Zellen können Alarm geben', zeigen: ['seite:steuern'], handlung: { art: 'seite', seite: 'steuern' }, frei: { schalter: ['alarmplan'] },
    text: 'Neben dem Bauen kannst du festlegen, wie sich deine Zelle verhält.',
    tun: 'Tippe auf "Steuern".',
  },
  {
    titel: 'Der Alarmplan', zeigen: ['schalter:alarmplan'], seite: 'steuern', handlung: { art: 'schalter', schalter: 'alarmplan' },
    text: 'Bemerkt eine Zelle ein Virus, stellt sie Interferon her. Dieser Botenstoff bremst das Virus und warnt die Nachbarn. Mit dem Alarmplan geht das von selbst.',
    tun: 'Schalte den Alarmplan ein.',
  },
  {
    titel: 'Das Virus ist drin', zeigen: ['buehne', 'virenlage'], seite: 'steuern', fuegung: { art: 'virenDringenEin' },
    text: 'Zwei Viren haben ihren Bauplan eingeschleust. Die Ribosomen merken nicht, dass er fremd ist. Grün gefärbte Ribosomen arbeiten gerade für das Virus. Unter "Steuern" siehst du, wie viele Kopien schon in der Zelle sind.',
  },
  {
    titel: 'Deine Zelle wehrt sich', zeigen: ['buehne', 'kette', 'virenlage'], seite: 'steuern', warten: { bis: (w) => w.zelle.virusRna === 0, tempo: 5 },
    text: 'Lysosomen zerlegen die Kopien, und der Alarmplan hat Interferon in Auftrag gegeben. Es hat Vorfahrt vor allen anderen Aufträgen. Werden die Nachbarn blau, sind sie gewarnt.',
  },
  {
    titel: 'Überstanden!', zeigen: ['anzeige:zustand', 'anzeige:nachbarn'],
    text: 'Deine Zelle ist virenfrei, und die Nachbarn sind gesund geblieben. Merke dir: Abwehr muss fertig sein, bevor die Erreger da sind. Jetzt hast du Zeit zu wachsen.',
  },
  {
    titel: 'Energie fürs Wachsen', zeigen: ['plan:glucosetransporter'], seite: 'bauen', handlung: bauen('glucosetransporter'), frei: { plaene: ['glucosetransporter'] },
    text: 'Innen wächst der Energiebedarf schneller als die Oberfläche, durch die Nachschub kommt. Das ist auch in echt so, und darum bleiben Zellen klein. Hol dir zuerst mehr Glucose.',
    tun: 'Tippe auf "Glucose-Tor".',
  },
  {
    titel: 'Mehrere Aufträge zugleich', zeigen: ['plan:membran'], seite: 'bauen', handlung: bauen('membran'),
    text: 'Du musst nicht warten, bis ein Auftrag fertig ist. Membran braucht weder Zellkern noch Ribosomen, sie kommt dem Tor also kaum in die Quere.',
    tun: 'Tippe auf "Membran erweitern".',
  },
  {
    titel: 'Zwei auf einmal', zeigen: ['buehne', 'kette'], warten: { bis: (w) => w.zelle.groesse >= 3 && w.zelle.bauteile.glucosetransporter >= 2, tempo: 6 },
    text: 'Beide Aufträge laufen gleichzeitig an verschiedenen Stationen. Nur wenn zwei an derselben Station ankommen, muss einer warten.',
  },
  {
    titel: 'Ein drittes Mitochondrium', zeigen: ['plan:mitochondrium'], seite: 'bauen', handlung: bauen('mitochondrium'),
    text: 'Mit Größe 3 braucht deine Zelle deutlich mehr ATP. Gleich verdoppelst du auch noch deine DNA, und das kostet besonders viel Energie.',
    tun: 'Tippe auf "Mitochondrium".',
  },
  {
    titel: 'Der letzte Wachstumsschritt', zeigen: ['plan:membran'], seite: 'bauen', handlung: bauen('membran'),
    text: 'Je größer die Zelle, desto mehr Fett braucht sie für das nächste Stück Membran. Fehlt noch etwas, läuft die Zeit von selbst weiter, bis es reicht.',
    tun: 'Tippe auf "Membran erweitern".',
  },
  {
    titel: 'Fast groß genug', zeigen: ['buehne', 'kette'], warten: { bis: (w) => w.zelle.groesse >= 4 && w.zelle.bauteile.mitochondrium >= 3, tempo: 6 },
    text: 'Gleich hast du Größe 4. Dann fehlt nur noch eins: Jede Tochterzelle braucht einen vollständigen Satz Baupläne.',
  },
  {
    titel: 'Verdopple deine DNA', zeigen: ['plan:replikation'], seite: 'bauen', handlung: bauen('replikation'), frei: { plaene: ['replikation'] },
    text: 'Vor jeder Teilung kopiert die Zelle ihre ganze DNA. In echt sind das rund 2 Meter Faden in einem winzigen Zellkern.',
    tun: 'Tippe auf "DNA verdoppeln".',
  },
  {
    titel: 'Kopieren', zeigen: ['buehne', 'kette'], blick: 'zellkern', warten: { bis: (w) => w.zelle.dnaVerdoppelt, tempo: 15 },
    text: 'Das dauert am längsten von allem. Eine menschliche Zelle braucht dafür in echt etwa acht Stunden.',
  },
  {
    titel: 'Der große Moment', zeigen: ['plan:teilung'], seite: 'bauen', handlung: bauen('teilung'), frei: { plaene: ['teilung'] },
    text: 'Du bist groß genug, gesund und hast die DNA doppelt. Jetzt kannst du dich teilen.',
    tun: 'Tippe auf "Zelle teilen".',
  },
  {
    titel: 'Aus eins mach zwei', zeigen: ['buehne'], warten: { bis: (w) => w.zelle.ausgang === 'geteilt', tempo: 5 },
    text: 'Erst wird die DNA auf zwei Kerne verteilt, das heißt Mitose. Dann schnürt sich die Zelle in der Mitte durch.',
  },
  {
    titel: 'Geschafft, jetzt seid ihr zwei!', zeigen: ['buehne'],
    text: 'Beide Tochterzellen haben dieselben Baupläne. Bis hierher hast du eine Zelle von innen kennengelernt. Jetzt gehen wir einen Schritt zurück und sehen uns an, wo ihr lebt.',
  },
  {
    titel: 'Euer Gewebe', zeigen: ['buehne'], fuegung: { art: 'gewebeBeginnt' }, platz: null, seite: 'zelle',
    text: 'Das ist die Welt außerhalb deiner Zelle. Die beiden bunten Zellen gehören dir. Die grauen Flächen gehören zum übrigen Körper. Dort kannst du neue Zellen ansiedeln.',
  },
  {
    titel: 'Das Blutgefäß', zeigen: ['buehne'],
    text: 'Das rote Band ist ein Blutgefäß. Es bringt Nährstoffe. Direkt daneben bekommt eine Zelle am meisten, weiter weg immer weniger. Darum durchziehen sehr viele feine Blutgefäße deinen Körper.',
  },
  {
    titel: 'Ihr teilt euch alles', zeigen: ['vorraete'],
    text: 'Die Vorräte gehören jetzt allen deinen Zellen zusammen. Daneben siehst du, wie viele Zellen du hast, wie viele Infektionsherde es gibt und wie gesund das Gewebe ist.',
  },
  {
    titel: 'Sieh dir eine Zelle an', zeigen: [`platz:${STARTPLATZ}`], platz: null, handlung: { art: 'platz', platz: STARTPLATZ },
    text: 'Jede Zelle kannst du einzeln auswählen.',
    tun: 'Tippe auf die helle Zelle.',
  },
  {
    titel: 'Eine Stammzelle', zeigen: ['auswahl'], platz: STARTPLATZ, seite: 'zelle',
    text: 'Deine beiden Zellen sind Stammzellen. Nur Stammzellen können sich hier teilen, und nur aus ihnen können Zellen mit einem Beruf werden. Der Fachausdruck dafür ist Differenzierung. Zurück geht es nicht, also behalte immer mindestens eine Stammzelle.',
  },
  {
    titel: 'Der erste Beruf', zeigen: ['auftrag:fresszelle'], platz: STARTPLATZ, seite: 'zelle', handlung: { art: 'auftrag', platz: STARTPLATZ, plan: 'fresszelle' },
    text: 'Zuerst brauchst du jemanden für die Abwehr. Fresszellen wandern durchs Gewebe und verdauen Erreger.',
    tun: 'Tippe auf "Fresszelle".',
  },
  {
    titel: 'Die Zelle verändert sich', zeigen: ['buehne', 'auswahl'], platz: STARTPLATZ, warten: { bis: (w) => beruf(w, STARTPLATZ) === 'fresszelle', tempo: 9 },
    text: 'Alle Zellen haben dieselbe DNA. Welcher Beruf daraus wird, hängt davon ab, welche Baupläne eine Zelle benutzt und welche nicht.',
  },
  {
    titel: 'Jetzt die andere', zeigen: [`platz:${TOCHTERPLATZ}`], platz: STARTPLATZ, handlung: { art: 'platz', platz: TOCHTERPLATZ },
    text: 'Eine Zelle hat jetzt einen Beruf. Die andere bleibt Stammzelle und sorgt für Nachwuchs.',
    tun: 'Tippe auf deine Stammzelle.',
  },
  {
    titel: 'Ein Platz für die Tochterzelle', zeigen: [`platz:${LEHRPLATZ}`], platz: TOCHTERPLATZ, handlung: { art: 'platz', platz: LEHRPLATZ },
    text: 'Neue Zellen siedeln sich neben deinen anderen Zellen an. Dazu wählst du zuerst einen freien grauen Platz aus.',
    tun: 'Tippe auf den hellen Platz.',
  },
  {
    titel: 'Hier ansiedeln', zeigen: ['auftrag:teilung'], platz: LEHRPLATZ, seite: 'zelle', handlung: { art: 'auftrag', platz: TOCHTERPLATZ, plan: 'teilung', ziel: LEHRPLATZ },
    text: 'Hier steht, wie gut der Platz versorgt ist und was die Teilung kostet. Jede weitere Zelle wird etwas teurer. Wachstum und DNA-Verdopplung erledigt deine Stammzelle ab jetzt von allein.',
    tun: 'Tippe auf "Hier ansiedeln".',
  },
  {
    titel: 'Nachwuchs', zeigen: ['buehne'], platz: LEHRPLATZ, warten: { bis: (w) => beruf(w, LEHRPLATZ) !== undefined, tempo: 18 },
    text: 'Die Stammzelle teilt sich. Je mehr Ribosomen sie hat, desto schneller geht es.',
  },
  {
    titel: 'Ihr seid drei!', zeigen: [`platz:${STARTPLATZ}`], platz: LEHRPLATZ, handlung: { art: 'platz', platz: STARTPLATZ },
    text: 'Was du über das Innere einer Zelle gelernt hast, gilt weiter. Sieh es dir bei der Fresszelle an.',
    tun: 'Tippe auf die Fresszelle.',
  },
  {
    titel: 'Hineinsehen', zeigen: ['hinein'], platz: STARTPLATZ, seite: 'zelle', handlung: { art: 'hinein' },
    text: 'Jede deiner Zellen hat ein Innenleben.',
    tun: 'Tippe auf "Hineinsehen".',
  },
  {
    titel: 'Jeder Beruf hat sein Werkzeug', zeigen: ['buehne', 'innenleben'], platz: STARTPLATZ, innen: true, seite: 'zelle',
    text: 'Eine Fresszelle hat viele Lysosomen, denn damit verdaut sie Erreger. Bei Muskelzellen zählen die Mitochondrien, bei Drüsenzellen das ER. Baust du mehr vom wichtigsten Bestandteil, arbeitet die Zelle besser.',
  },
  {
    titel: 'Wieder hinaus', zeigen: ['hinaus'], platz: STARTPLATZ, innen: true, seite: 'zelle', handlung: { art: 'hinaus' },
    text: 'Zurück zum ganzen Gewebe. Da draußen tut sich gerade etwas.',
    tun: 'Tippe auf "Zum Gewebe".',
  },
  {
    titel: 'Ein Infektionsherd', zeigen: ['buehne'], platz: STARTPLATZ, fuegung: { art: 'herd', platz: LEHRHERD, last: 10 },
    text: 'Die grüne Stelle ist ein Infektionsherd. Dort vermehren sich Viren im fremden Gewebe. Ab einer gewissen Menge stecken sie die Nachbarplätze an, und dann bist du dran. Warte also nie zu lange.',
  },
  {
    titel: 'Wähle den Herd aus', zeigen: [`platz:${LEHRHERD}`], platz: STARTPLATZ, handlung: { art: 'platz', platz: LEHRHERD },
    text: 'Gegen einen Herd hilft deine Fresszelle.',
    tun: 'Tippe auf den grünen Herd.',
  },
  {
    titel: 'Schick die Fresszelle los', zeigen: ['schicken'], platz: LEHRHERD, seite: 'zelle', handlung: { art: 'schicken', platz: STARTPLATZ, ziel: LEHRHERD },
    text: 'Hier siehst du, wie viele Erreger es sind und wie schnell sie mehr werden. Darunter stehen deine Fresszellen mit dem Weg, den sie brauchen.',
    tun: 'Tippe auf deine Fresszelle.',
  },
  {
    titel: 'Die Jagd beginnt', zeigen: ['buehne', 'auswahl'], platz: LEHRHERD, warten: { bis: (w) => w.gewebe !== null && w.gewebe.herde.length === 0, tempo: 14 },
    text: 'Die Fresszelle kriecht hin, umschließt die Erreger und verdaut sie. Das heißt Phagozytose. Dabei nimmt sie selbst Schaden. Geht es ihr schlecht, kommt sie von allein zurück und erholt sich.',
  },
  {
    titel: 'Der Körper merkt sich das', zeigen: ['buehne'], platz: null,
    text: 'Herd besiegt! Dein Immunsystem hat jetzt Gedächtniszellen gegen dieses Virus. Mit jedem Sieg breitet sich dieselbe Erregerart schlechter aus. So ähnlich funktioniert auch eine Impfung.',
  },
  {
    titel: 'Viren und Bakterien', zeigen: ['buehne'], platz: null,
    text: 'Es gibt zwei Arten von Erregern. Viren sind grün und stecken schnell an. Bakterien sind violett. Sie breiten sich langsamer aus, werden aber mehr und schaden mit Giftstoffen auch den Zellen nebenan.',
  },
  {
    titel: 'Dein nächstes Ziel', zeigen: ['aufgabe'], platz: null, seite: 'zelle',
    text: 'Hier steht immer, was als Nächstes dran ist. Für jedes erreichte Ziel bekommst du Nährstoffe. Ein wichtiges Ziel ist dein erstes Gewebe: Ab drei gleichen Zellen nebeneinander arbeiten sie alle deutlich besser.',
  },
  {
    titel: 'Die große Welle', zeigen: ['welle'], platz: null, fuegung: { art: 'wellenBeginnen' },
    text: 'Etwa jeden Tag kommen neue Erreger. In zehn Tagen kommen sie an vielen Stellen zugleich. Dann hast du drei Tage Zeit, alle Herde zu besiegen. Bis dahin brauchst du genug Fresszellen und ein starkes Gewebe.',
  },
  {
    titel: 'Jetzt steuerst du', zeigen: ['tempo'], platz: null,
    text: 'Hier oben hältst du die Zeit an oder lässt sie schneller laufen. Eine Spielstunde dauert eine halbe Minute. Alles, was du wieder vergessen hast, steht im Lexikon. Viel Erfolg!',
  },
]

export interface Freigaben {
  plaene: ReadonlySet<Bauplan>
  anzeigen: ReadonlySet<Anzeige>
  stationen: ReadonlySet<Station>
  schalter: ReadonlySet<Schalter>
  begriffe: ReadonlySet<Begriff>
}

/** Alles, was bis einschließlich dieses Schritts erklärt wurde. */
export function freigaben(schritt: number): Freigaben {
  const bisher = FUEHRUNG.slice(0, schritt + 1)
  const alle = <K extends keyof Freischaltung>(art: K): ReadonlySet<Freischaltung[K][number]> => new Set(bisher.flatMap((s) => [...(s.frei?.[art] ?? [])]))
  return { plaene: alle('plaene'), anzeigen: alle('anzeigen'), stationen: alle('stationen'), schalter: alle('schalter'), begriffe: alle('begriffe') }
}

/** Was die Oberfläche bei einem Schritt zeigt. Ergibt sich allein aus dem Schritt, darum passt es auch nach dem Neuladen. */
export interface Ansicht { seite: Seite; platz: number | null; innen: boolean }

export function ansichtBei(schritt: number): Ansicht {
  return FUEHRUNG.slice(0, schritt + 1).reduce<Ansicht>(
    (a, s) => ({ seite: s.seite ?? a.seite, platz: s.platz === undefined ? a.platz : s.platz, innen: s.innen ?? false }),
    { seite: 'bauen', platz: null, innen: false },
  )
}

/** Ab wann eine Stelle der Oberfläche zu sehen ist: sobald sie zum ersten Mal erklärt wird. */
export const gezeigtAb = (marke: Marke): number => FUEHRUNG.findIndex((s) => s.zeigen.includes(marke))

export const gleicheHandlung = (a: Handlung, b: Handlung): boolean => {
  const felder = (h: Handlung): string => JSON.stringify(Object.entries(h).sort(([x], [y]) => x.localeCompare(y)))
  return felder(a) === felder(b)
}
