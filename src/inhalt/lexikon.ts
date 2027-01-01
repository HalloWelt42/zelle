import type { Bauplan, Station, Vorrat } from '../kern/typen.ts'
import { BERUF_FARBE, FARBE } from './farben.ts'

/** Lernstoff: Fachbegriffe wie im Biologieunterricht, Vereinfachungen des Spiels offen benannt. */

export type Begriff =
  | 'zellkern' | 'ribosom' | 'er' | 'golgi' | 'mitochondrium' | 'lysosom' | 'zellmembran' | 'zellskelett'
  | 'glucosetransporter' | 'aminotransporter' | 'fettrezeptor'
  | 'atp' | 'virus' | 'bakterium' | 'interferon' | 'gedaechtnis' | 'apoptose' | 'teilung' | 'nachbarzelle'
  | 'gewebe' | 'organ' | 'blutgefaess'
  | 'stammzelle' | 'fresszelle' | 'schleimhautzelle' | 'druesenzelle' | 'muskelzelle' | 'nervenzelle'

export interface Eintrag {
  name: string
  spitzname: string
  symbol: string
  farbe: string
  text: string
  imSpiel: string
  inEcht: string
}

export const LEXIKON: Record<Begriff, Eintrag> = {
  zellkern: {
    name: 'Zellkern', spitzname: 'das Archiv', symbol: 'fa-dna', farbe: FARBE.zellkern,
    text: 'Hier liegt die DNA mit allen Bauanleitungen. Das Original verlässt den Kern nie. Braucht die Zelle ein Protein, schreibt sie nur die passende Stelle ab. Diese Abschrift heißt mRNA.',
    imSpiel: 'Fast jeder Auftrag beginnt hier. Während die DNA verdoppelt wird, müssen andere Aufträge warten.',
    inEcht: 'In einer menschlichen Zelle stecken rund 2 Meter DNA, aufgeteilt auf 46 Chromosomen. Verdoppeln und Abschreiben gehen dort auch gleichzeitig.',
  },
  ribosom: {
    name: 'Ribosom', spitzname: 'die Werkbank', symbol: 'fa-gears', farbe: FARBE.ribosom,
    text: 'Ribosomen lesen die mRNA und hängen dabei Aminosäuren aneinander, bis ein Protein fertig ist. Sie fragen nicht nach, von wem die Anleitung stammt. Genau das nutzen Viren aus.',
    imSpiel: 'Mehr Ribosomen bauen schneller, brauchen aber viel ATP. Viren belegen einen Teil von ihnen.',
    inEcht: 'Eine Zelle hat Millionen davon. Jedes gezeigte Ribosom steht also für sehr viele.',
  },
  er: {
    name: 'Endoplasmatisches Retikulum', spitzname: 'die Faltstube', symbol: 'fa-water', farbe: FARBE.er,
    text: 'Das ER ist ein Netz aus flachen Röhren rund um den Zellkern. Am rauen ER werden Proteine gefaltet, am glatten ER entstehen Fette für neue Membranen.',
    imSpiel: 'Alles, was in die Membran oder nach außen soll, kommt hier durch.',
    inEcht: 'Falsch gefaltete Proteine werden aussortiert und wieder zerlegt.',
  },
  golgi: {
    name: 'Golgi-Apparat', spitzname: 'die Poststelle', symbol: 'fa-box', farbe: FARBE.golgi,
    text: 'Der Golgi-Apparat sortiert Proteine, macht sie fertig und verpackt sie in kleine Bläschen. Diese Vesikel bringen sie an ihr Ziel.',
    imSpiel: 'Die letzte Station vor der Membran. Staut es sich hier, hilft ein zweiter.',
    inEcht: 'Benannt ist er nach Camillo Golgi, der ihn 1898 beschrieben hat.',
  },
  mitochondrium: {
    name: 'Mitochondrium', spitzname: 'das Kraftwerk', symbol: 'fa-bolt', farbe: FARBE.mitochondrium,
    text: 'Mitochondrien gewinnen mit Sauerstoff Energie aus Glucose. Das heißt Zellatmung. Die Energie steckt danach im ATP, dem Akku der Zelle.',
    imSpiel: 'Liefert ATP. Ein Glucose-Molekül ergibt hier 30 ATP.',
    inEcht: 'Mitochondrien haben eigene DNA und vermehren sich durch Teilung. Ihre Vorfahren waren wohl Bakterien, die in eine andere Zelle eingezogen sind.',
  },
  lysosom: {
    name: 'Lysosom', spitzname: 'der Magen', symbol: 'fa-recycle', farbe: FARBE.lysosom,
    text: 'Lysosomen sind Bläschen voller Verdauungsenzyme. Sie zerlegen Abfall, alte Zellteile und Eindringlinge in wiederverwendbare Bausteine.',
    imSpiel: 'Jedes Lysosom zerlegt bei jeder Virusgeneration 2 Virus-Kopien. Am besten baust du welche, bevor die Viren kommen.',
    inEcht: 'Innen ist es sauer. Nur dort arbeiten die Enzyme richtig, und das schützt den Rest der Zelle.',
  },
  zellmembran: {
    name: 'Zellmembran', spitzname: 'die Hülle', symbol: 'fa-circle-notch', farbe: FARBE.zellmembran,
    text: 'Die Membran besteht aus einer Doppelschicht von Fettmolekülen. Sie hält die Zelle zusammen und lässt nur hinein, was durch eine passende Öffnung kommt.',
    imSpiel: 'Wächst die Zelle, wächst der Platz innen schneller als die Oberfläche. Darum wird die Versorgung irgendwann eng.',
    inEcht: 'Sie ist etwa zehntausendmal dünner als ein Haar. Das Verhältnis von Oberfläche zu Volumen ist ein Grund, warum Zellen so klein bleiben.',
  },
  zellskelett: {
    name: 'Zellskelett', spitzname: 'Gerüst und Straßennetz', symbol: 'fa-circle-nodes', farbe: FARBE.zellskelett,
    text: 'Feine Röhren und Fasern aus Protein geben der Zelle ihre Form. Auf den Röhren laufen Motorproteine und ziehen Vesikel ans Ziel. Die Röhren gehen vom Zentrosom aus, darin liegen zwei kleine Zylinder: die Zentriolen.',
    imSpiel: 'Es gehört von Anfang an zu dir und muss nicht gebaut werden. Vor der Teilung löst es sich auf.',
    inEcht: 'Es wird ständig ab- und wieder aufgebaut. Bei der Teilung ziehen seine Röhren die Chromosomen auseinander.',
  },
  glucosetransporter: {
    name: 'Glucose-Transporter', spitzname: 'das Zuckertor', symbol: 'fa-cubes-stacked', farbe: FARBE.glucose,
    text: 'Glucose ist Traubenzucker. Durch die Fettschicht der Membran kommt sie nicht allein, sie braucht dieses Transportprotein.',
    imSpiel: 'Bringt 40 Glucose je Stunde.',
    inEcht: 'Der Transporter ändert seine Form und lässt die Glucose auf der anderen Seite wieder los.',
  },
  aminotransporter: {
    name: 'Aminosäure-Transporter', spitzname: 'das Bausteintor', symbol: 'fa-shapes', farbe: FARBE.aminosaeuren,
    text: 'Aminosäuren sind die Bausteine aller Proteine. Der Körper gewinnt sie aus Eiweiß in der Nahrung.',
    imSpiel: 'Bringt 60 Aminosäuren je Stunde.',
    inEcht: 'Es gibt 20 übliche Aminosäuren. Aus ihnen entstehen alle Proteine, so wie Wörter aus Buchstaben.',
  },
  fettrezeptor: {
    name: 'LDL-Rezeptor', spitzname: 'die Fett-Tür', symbol: 'fa-droplet', farbe: FARBE.fettsaeuren,
    text: 'Dieser Rezeptor erkennt Fettpakete aus dem Blut und zieht sie in die Zelle. Einige Schnupfenviren passen genau an dieselbe Stelle, wie ein nachgemachter Schlüssel.',
    imSpiel: 'Bringt 50 Fettsäuren je Stunde. Jede offene Tür erhöht aber die Gefahr, dass ein Virus eindringt.',
    inEcht: 'Zellen ziehen Rezeptoren wirklich nach innen ein. Viele Schnupfenviren benutzen allerdings einen anderen Eingang.',
  },
  atp: {
    name: 'ATP', spitzname: 'der Akku', symbol: 'fa-battery-full', farbe: FARBE.atp,
    text: 'ATP liefert die Energie für fast alles in der Zelle. Es wird ständig verbraucht und sofort neu aufgeladen.',
    imSpiel: 'Du kannst ATP nicht ansammeln. Reicht es nicht, arbeitet alles langsamer.',
    inEcht: 'Dein Körper setzt jeden Tag ungefähr so viel ATP um, wie du wiegst.',
  },
  virus: {
    name: 'Virus', spitzname: 'der Trittbrettfahrer', symbol: 'fa-virus', farbe: FARBE.virus,
    text: 'Ein Virus ist keine Zelle. Es hat keinen Stoffwechsel und kann sich nicht allein vermehren. Dafür schleust es seine Bauanleitung ein und lässt deine Ribosomen arbeiten.',
    imSpiel: 'Viren stecken Nachbarplätze schnell an. Schleimhautzellen halten sie auf, Fresszellen räumen den Herd aus.',
    inEcht: 'Ein Schnupfenvirus misst etwa 30 Nanometer. Gegen Viren wirken keine Antibiotika, die helfen nur gegen Bakterien.',
  },
  interferon: {
    name: 'Interferon', spitzname: 'der Alarm', symbol: 'fa-tower-broadcast', farbe: FARBE.interferon,
    text: 'Interferon ist ein Botenstoff. Befallene Zellen geben ihn ab und warnen damit sich selbst und die Nachbarn. Gewarnte Zellen machen es Viren schwer, sich zu vermehren.',
    imSpiel: 'Ist eine deiner Zellen von Viren befallen, warnt sie ihre Nachbarn. Die stecken sich dann nur noch halb so leicht an.',
    inEcht: 'Dass du dich bei einer Erkältung schlapp fühlst, liegt zum Teil an solchen Botenstoffen.',
  },
  apoptose: {
    name: 'Apoptose', spitzname: 'der letzte Ausweg', symbol: 'fa-hand-holding-heart', farbe: FARBE.virus,
    text: 'Eine Zelle, die nicht mehr zu retten ist, kann sich geordnet selbst abbauen. So nimmt sie dem Virus die Werkstatt weg und schützt den Rest des Körpers.',
    imSpiel: 'Eine befallene Zelle kann sich opfern. Sie ist dann weg, aber ihre Erreger auch. Ihre Nachbarn bleiben verschont.',
    inEcht: 'Das passiert ständig und gehört zum gesunden Körper: bei Erwachsenen jeden Tag viele Milliarden Mal.',
  },
  teilung: {
    name: 'Zellteilung', spitzname: 'aus eins mach zwei', symbol: 'fa-clone', farbe: FARBE.zellkern,
    text: 'Vor der Teilung verdoppelt die Zelle ihre DNA. Danach bekommt jede Tochterzelle einen vollständigen Satz. Die Teilung des Zellkerns heißt Mitose.',
    imSpiel: 'In der Einführung brauchst du Größe 4, verdoppelte DNA und eine Zelle ohne Viren. Im Gewebe erledigen Stammzellen das von allein.',
    inEcht: 'Viele Zellen brauchen dafür ungefähr einen Tag, die Mitose selbst dauert nur etwa eine Stunde.',
  },
  nachbarzelle: {
    name: 'Nachbarzelle', spitzname: 'die Leute nebenan', symbol: 'fa-people-group', farbe: '#8a8f99',
    text: 'Viele gleichartige Zellen bilden zusammen ein Gewebe. Du beginnst in der Schleimhaut der Nase.',
    imSpiel: 'Ist der Zellkern eines Nachbarn blau, ist er gewarnt. Ist er grün, ist er befallen. Befallene Nachbarn schicken dir später mehr Viren.',
    inEcht: 'Befallene Zellen der Nasenschleimhaut sterben meist ab. Darunter liegen Zellen bereit, die sie ersetzen.',
  },
  bakterium: {
    name: 'Bakterium', spitzname: 'der Selbstversorger', symbol: 'fa-bacterium', farbe: FARBE.bakterium,
    text: 'Bakterien sind selbst Zellen, nur viel kleiner und ohne Zellkern. Sie vermehren sich ohne fremde Hilfe. Manche machen krank, weil sie Giftstoffe abgeben.',
    imSpiel: 'Ein Bakterienherd breitet sich langsamer aus als Viren, wird aber größer. Sein Gift schadet auch den Zellen nebenan.',
    inEcht: 'Die meisten Bakterien sind harmlos oder nützlich. In deinem Darm helfen Billionen von ihnen beim Verdauen. Gegen schädliche gibt es Antibiotika.',
  },
  gedaechtnis: {
    name: 'Gedächtniszelle', spitzname: 'das gute Gedächtnis', symbol: 'fa-brain', farbe: FARBE.interferon,
    text: 'Hat der Körper einen Erreger besiegt, bleiben einige Abwehrzellen zurück, die ihn wiedererkennen. Kommt er noch einmal, geht alles viel schneller. Das nennt man Immunität.',
    imSpiel: 'Jeder besiegte Herd macht dich gegen diese Erregerart stärker: Sie wächst langsamer und steckt seltener an.',
    inEcht: 'Eine Impfung zeigt dem Körper einen harmlosen Teil des Erregers. So entsteht das Gedächtnis, ohne dass du krank wirst.',
  },
  gewebe: {
    name: 'Gewebe', spitzname: 'gemeinsam stärker', symbol: 'fa-hexagon-nodes', farbe: FARBE.zellmembran,
    text: 'Viele Zellen mit derselben Aufgabe bilden zusammen ein Gewebe. Es gibt vier Grundarten: Epithelgewebe, Muskelgewebe, Nervengewebe und Bindegewebe.',
    imSpiel: 'Ab drei gleichen Zellen nebeneinander arbeitet jede von ihnen um die Hälfte besser. Fresszellen wandern umher und bilden kein Gewebe.',
    inEcht: 'Deine Haut, deine Muskeln und dein Fettpolster sind Beispiele. Drüsen entstehen aus Epithelgewebe.',
  },
  organ: {
    name: 'Organ', spitzname: 'das große Ganze', symbol: 'fa-lungs', farbe: '#ff7a45',
    text: 'Ein Organ besteht aus verschiedenen Geweben, die zusammen eine größere Aufgabe erfüllen. Mehrere Organe bilden ein Organsystem, und alle zusammen ergeben den Organismus.',
    imSpiel: 'Du brauchst drei verschiedene Gewebe, die miteinander verbunden sind.',
    inEcht: 'Dein Magen hat außen Muskelgewebe, innen Epithelgewebe mit Drüsen und dazwischen Nerven und Bindegewebe.',
  },
  blutgefaess: {
    name: 'Blutgefäß', spitzname: 'die Lieferstraße', symbol: 'fa-heart-pulse', farbe: FARBE.blut,
    text: 'Das Blut bringt Sauerstoff und Nährstoffe zu den Zellen und nimmt Abfall mit. Die feinsten Gefäße heißen Kapillaren. Rote Blutkörperchen passen nur einzeln hindurch.',
    imSpiel: 'Direkt daneben bekommt eine Zelle am meisten Nährstoffe, weiter weg immer weniger. Auch Erreger können über das Blut kommen.',
    inEcht: 'Kaum eine Zelle deines Körpers ist weiter als etwa 0,1 Millimeter von einer Kapillare entfernt.',
  },
  stammzelle: {
    name: 'Stammzelle', spitzname: 'der Alleskönner', symbol: 'fa-seedling', farbe: BERUF_FARBE.stammzelle,
    text: 'Stammzellen haben noch keinen festen Beruf. Sie teilen sich und sorgen für Nachschub. Aus ihnen können Zellen mit besonderen Aufgaben werden, das heißt Differenzierung.',
    imSpiel: 'Nur Stammzellen besiedeln neue Plätze. Je mehr Ribosomen sie haben, desto schneller teilen sie sich. Eine muss immer übrig bleiben.',
    inEcht: 'Die Stammzellen Erwachsener können nicht mehr alles werden. Die im Knochenmark bilden zum Beispiel nur Blut- und Abwehrzellen. Das Spiel fasst sie zu einer Art zusammen.',
  },
  fresszelle: {
    name: 'Fresszelle', spitzname: 'die Streife', symbol: 'fa-shield-virus', farbe: BERUF_FARBE.fresszelle,
    text: 'Fresszellen gehören zum Immunsystem. Sie kriechen durchs Gewebe, umschließen Erreger und verdauen sie. Dieser Vorgang heißt Phagozytose.',
    imSpiel: 'Du schickst sie zu einem Herd. Je mehr Lysosomen sie haben, desto mehr Erreger schaffen sie.',
    inEcht: 'Große Fresszellen heißen Makrophagen. Der Eiter in einem Pickel besteht zum Teil aus Fresszellen, die nach getaner Arbeit gestorben sind.',
  },
  schleimhautzelle: {
    name: 'Schleimhautzelle', spitzname: 'die Mauer', symbol: 'fa-shield-halved', farbe: BERUF_FARBE.schleimhautzelle,
    text: 'Sie bildet die Oberfläche in Nase, Mund und Darm und stellt Schleim her. Darin bleiben Erreger hängen, bevor sie eine Zelle erreichen.',
    imSpiel: 'Schützt ihren Platz und alle Plätze daneben vor Ansteckung. Der Golgi-Apparat verpackt den Schleim, darum kommt es auf ihn an.',
    inEcht: 'Zellen, die viel Schleim abgeben, heißen Becherzellen. Deine Nase stellt jeden Tag ungefähr einen Liter Schleim her, das meiste verschluckst du.',
  },
  druesenzelle: {
    name: 'Drüsenzelle', spitzname: 'der Funker', symbol: 'fa-flask', farbe: BERUF_FARBE.druesenzelle,
    text: 'Drüsenzellen stellen Stoffe her, die andere Zellen brauchen, zum Beispiel Hormone. Hormone sind Botenstoffe: Sie sagen anderen Zellen, was zu tun ist.',
    imSpiel: 'Alle Zellen direkt daneben arbeiten besser. Setze sie also in die Mitte. Die Botenstoffe werden im ER gefaltet.',
    inEcht: 'Bestimmte Zellen der Bauchspeicheldrüse stellen Insulin her. Ohne Insulin nehmen Muskel- und Fettzellen zu wenig Zucker auf.',
  },
  muskelzelle: {
    name: 'Muskelzelle', spitzname: 'der Antrieb', symbol: 'fa-dumbbell', farbe: BERUF_FARBE.muskelzelle,
    text: 'Muskelzellen können sich zusammenziehen. Rund um Blutgefäße sitzen glatte Muskelzellen. Sie machen das Gefäß weiter oder enger und regeln so, wie viel Blut fließt.',
    imSpiel: 'Direkt am Blutgefäß bringt sie dem ganzen Gewebe mehr Nährstoffe. Weiter weg bewirkt sie nichts.',
    inEcht: 'Muskelzellen haben besonders viele Mitochondrien. In Herzmuskelzellen füllen sie etwa ein Drittel des Platzes.',
  },
  nervenzelle: {
    name: 'Nervenzelle', spitzname: 'die Leitung', symbol: 'fa-bolt-lightning', farbe: BERUF_FARBE.nervenzelle,
    text: 'Nervenzellen leiten Signale weiter, sehr schnell und über weite Strecken. Dafür haben sie lange Fortsätze. Der längste heißt Axon.',
    imSpiel: 'Sie meldet die nächste Erregerwelle früher, macht Fresszellen schneller und schickt sie von selbst zu Herden in der Nähe.',
    inEcht: 'Die längsten Axone reichen vom Rücken bis in den großen Zeh, bei Erwachsenen rund einen Meter.',
  },
}

export interface BauplanText {
  name: string
  symbol: string
  wirkung: string
  begriff: Begriff
}

export const BAUPLAN_TEXT: Record<Bauplan, BauplanText> = {
  mitochondrium: { name: 'Mitochondrium', symbol: 'fa-bolt', wirkung: '+900 ATP', begriff: 'mitochondrium' },
  ribosom: { name: 'Ribosomen', symbol: 'fa-gears', wirkung: 'bauen schneller', begriff: 'ribosom' },
  er: { name: 'ER', symbol: 'fa-water', wirkung: 'faltet schneller', begriff: 'er' },
  golgi: { name: 'Golgi-Apparat', symbol: 'fa-box', wirkung: 'verpackt schneller', begriff: 'golgi' },
  lysosom: { name: 'Lysosom', symbol: 'fa-recycle', wirkung: 'zerlegt Viren', begriff: 'lysosom' },
  glucosetransporter: { name: 'Glucose-Tor', symbol: 'fa-cubes-stacked', wirkung: '+40 Glucose/h', begriff: 'glucosetransporter' },
  aminotransporter: { name: 'Aminosäure-Tor', symbol: 'fa-shapes', wirkung: '+60 Aminosäuren/h', begriff: 'aminotransporter' },
  fettrezeptor: { name: 'LDL-Rezeptor', symbol: 'fa-droplet', wirkung: '+50 Fett/h', begriff: 'fettrezeptor' },
  membran: { name: 'Membran erweitern', symbol: 'fa-maximize', wirkung: 'mehr Platz', begriff: 'zellmembran' },
  interferon: { name: 'Interferon', symbol: 'fa-tower-broadcast', wirkung: '8 h Schutz', begriff: 'interferon' },
  replikation: { name: 'DNA verdoppeln', symbol: 'fa-dna', wirkung: 'vor der Teilung', begriff: 'zellkern' },
  teilung: { name: 'Zelle teilen', symbol: 'fa-clone', wirkung: 'Ziel der Runde', begriff: 'teilung' },
}

export const VORRAT_TEXT: Record<Vorrat, { name: string; kurz: string; symbol: string; begriff: Begriff }> = {
  glucose: { name: 'Glucose', kurz: 'Glucose', symbol: 'fa-cubes-stacked', begriff: 'glucosetransporter' },
  aminosaeuren: { name: 'Aminosäuren', kurz: 'Amino', symbol: 'fa-shapes', begriff: 'aminotransporter' },
  fettsaeuren: { name: 'Fettsäuren', kurz: 'Fett', symbol: 'fa-droplet', begriff: 'fettrezeptor' },
}

export const STATION_TEXT: Record<Station, { name: string; tut: string; begriff: Begriff; farbe: string }> = {
  zellkern: { name: 'Zellkern', tut: 'schreibt ab', begriff: 'zellkern', farbe: FARBE.zellkern },
  ribosomen: { name: 'Ribosomen', tut: 'bauen', begriff: 'ribosom', farbe: FARBE.ribosom },
  er: { name: 'ER', tut: 'faltet', begriff: 'er', farbe: FARBE.er },
  golgi: { name: 'Golgi', tut: 'verpackt', begriff: 'golgi', farbe: FARBE.golgi },
}
