# Zelle

Aufbauspiel in einer Körperzelle und ihrem Gewebe. Nichts installieren, einfach öffnen:

**https://hallowelt42.github.io/zelle/**

Das Spiel ist ein Experiment, Zahlen und Abläufe können sich noch ändern.

![Das Innere einer Muskelzelle](bilder/zelle.jpg)

Es beginnt mit einer einzelnen Zelle der Nasenschleimhaut, die wächst, Schnupfenviren abwehrt und sich teilt. Danach
entsteht aus den Tochterzellen ein Gewebe mit verschiedenen Zellberufen und schließlich ein Organ. Nach zehn Spieltagen
kommt die große Welle der Krankheitserreger.

![Ein Gewebe, in dem die große Welle ankommt](bilder/gewebe.jpg)

- **Geführte Einführung**, die Schritt für Schritt alles erklärt
- **Fachbegriffe wie im Biologieunterricht**, Vereinfachungen stehen im Lexikon unter "Im Spiel" und "In echt"
- **Pause jederzeit**, und beim Wechsel von Tab oder App hält das Spiel von selbst an
- **Spielstand im eigenen Browser**, ohne Anmeldung und ohne Server
- **Auch am Telefon** und als App installierbar

## Selbst bauen

- `npm install`, dann `npm run dev` (Port 5191)
- `npm test` prüft die Regeln, `npm run check` die Typen
- `npm run simulation` lässt verschiedene Spielweisen in Zelle und Gewebe antreten und zeigt, wie sie ausgehen

## Aufbau

| Ordner | Aufgabe |
| --- | --- |
| `src/kern` | Regeln der Zelle, reine Funktionen ohne Oberfläche. Alle Zahlen stehen in `werte.ts` |
| `src/kern/gewebe` | Regeln des Gewebes: Karte, Berufe, Erreger, Ziele. Zahlen in `gewebe/werte.ts` |
| `src/kern/welt.ts` | Verbindet Zelle und Gewebe, einziger Eingang für Befehle |
| `src/inhalt` | Einführung, Lexikon, Einzelteile, Meldungen, Farben |
| `src/buehne` | Räumliche Darstellung von Zelle, Gewebe und Einzelansicht, kennt keine Regeln |
| `src/ansicht` | Spieluhr, Spielstand, Fortschritt der Einführung |
| `src/teile` | Bausteine der Oberfläche |
| `tools` | Simulierte Spielweisen für die Balance |

## Einführung

Jede erste Runde beginnt mit der geführten Einführung (`src/inhalt/fuehrung.ts`). Ein Lehrschritt nennt, was hell zu
sehen ist (`zeigen`), was dazu gesagt wird und welche Handlung verlangt ist. Alles andere ist abgedunkelt und gesperrt,
und `spiel.handeln()` lässt nur die verlangte Handlung zu. Stellen der Oberfläche melden sich über `data-fuehrung` an.
Überspringen kann die Einführung nur, wer sie schon einmal beendet hat. Neu starten lässt sie sich auf der Startseite und im Lexikon.

## Gewebe

Stammzellen teilen sich auf freie Nachbarplätze oder ergreifen einen von fünf Berufen. Drei gleiche Zellen nebeneinander
bilden ein Gewebe und arbeiten besser, drei verbundene Gewebe ein Organ. Nährstoffe kommen aus dem Blutgefäß und werden
mit dem Abstand knapper. Erreger kommen in Wellen vom Rand oder über das Blut. Elf Ziele führen bis zur großen Welle am
elften Tag, deren Herde innerhalb von drei Tagen besiegt sein müssen. Danach darf weitergespielt werden.

## Zoom und Einzelansicht

Mausrad oder zwei Finger zoomen, Ziehen verschiebt. Ein Tipp auf einen Zellbestandteil öffnet ihn groß und drehbar,
das Spiel hält so lange an. Welche Teile beschriftet sind, steht in `src/inhalt/einzelteile.ts`.

## Zeit ohne Takt

Zwischen zwei Haltepunkten ändern sich alle Größen gleichmäßig. `fortschreiben.ts` sucht den nächsten Haltepunkt
(Vorrat leer oder voll, Auftrag fertig, Ereignis fällig) und rechnet in einem Schritt bis dorthin. Alle Werte sind
ganze Zahlen, der Zufall ist gesät. Deshalb ist das Ergebnis gleich, egal wie oft nachgesehen wird; ein Test prüft
das. So lässt sich der Regelkern später auf einem Server weiterverwenden.

## Lizenz

**Nicht-kommerzielle Nutzung** - Siehe [LICENSE](LICENSE)

Erlaubt: Private Nutzung, Installation, persönliche Anpassungen, Teilen mit Quellenangabe

Verboten: Kommerzielle Nutzung, Verkauf, Einbindung in kommerzielle Produkte

---

## Unterstützen

Zelle ist ein privates Hobby-Projekt. Kein Tracking, keine Werbung.

Wenn dir das Spiel gefällt, kannst du ihm auf GitHub einen Stern geben - oder direkt hier:

[![Ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/HalloWelt42)
