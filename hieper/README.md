# Hieper

Eine Web-App gegen Zigaretten. Kommt der Hieper, tippst du auf einen Knopf,
machst eine kurze Sportrunde und schlägst ihn damit klein. Dafür gibt es Punkte,
die du gegen echte, selbst festgelegte Belohnungen eintauschst.

## Starten

```
npm start     # http://localhost:8080
npm test      # Spiellogik und Geräteprotokolle, keine Pakete nötig
```

Es gibt keinen Build. Für das Handy muss der Ordner `hieper/` per **HTTPS**
erreichbar sein, sonst sperrt der Browser Bluetooth, Bewegungssensor und
Offline-Betrieb. Danach im Browser "Zum Startbildschirm" wählen.

## Spielregeln

- Besiegter Hieper: 10 Punkte plus 5 je Sportrunde (höchstens 3 Runden)
- Rauchfreier Kalendertag: 25 Punkte
- Wiegen: 15 Punkte, einmal pro Woche, unabhängig vom Ergebnis
- Truhe: 10 bis 40 Punkte am Tag, wenn alle drei Tagesaufgaben erledigt sind
- Eine Zigarette setzt die rauchfreie Zeit zurück, kostet aber nie Punkte
- Vor dem Rauchstopp läuft ein Countdown, besiegte Hieper zählen schon

Abnehmen wird absichtlich nicht belohnt. Die Waage dient dem Spiel: Aus dem
Gewicht und den Kniebeugen berechnet die App die bewegten Kilos.

## Zusammen spielen

Bis zu vier Leute kämpfen jede Woche gegen denselben Boss. Jede geschaffte Runde,
gegen einen Hieper oder im Training, macht 10 Schaden, höchstens sechs Treffer am
Tag zählen. Am Montag kommt der nächste. Wird er nicht besiegt, passiert nichts.
Wer selbst nicht raucht, startet mit der Einladung als Mitspieler.

Übertragen werden nur Name, Kennung und Uhrzeit der Treffer und die gemeinsame
Belohnung. Die Regeln stehen in `../netlify/lib/team.mjs`, die Schnittstelle in
`../netlify/functions/team.mjs`, gespeichert wird in Netlify Blobs in Frankfurt.
Ohne Team spricht die App nicht mit dem Server.

Die Web-App liegt auf Netlify (Aufbau in `../netlify.toml`) und spricht mit der eigenen
Adresse. Die Android-App bekommt die Adresse beim Bauen aus `android/local.properties`:
`hieper.site=https://...`. Diese Datei gehört nicht ins Repository.

Coach, tägliche Sprüche und Wochenrückblick kommen von OpenAI, immer über `/api/ki` auf der eigenen
Seite (`../netlify/lib/ki.mjs`). Bei Netlify stehen dafür `HIEPER_OPENAI_KEY` (Schlüssel) und
`HIEPER_KI_CODE` (Zugangscode, mindestens acht Buchstaben oder Ziffern), freiwillig `HIEPER_OPENAI_MODEL`.
Beides nie ins Repository schreiben. Mit gehen nur eigene Nachrichten und Spieldaten, Zucker und
Notlagen beantwortet die App selbst. Das Tagebuch
(`js/diary.js`) bleibt auf dem Gerät. Erst mit eigener Erlaubnis fasst Hieper es an gewählten Tagen ab 18 Uhr
zusammen, gesperrte Einträge gehen nie mit. Mehr als 150 Anfragen am Tag lässt der Server nicht zu.

## Spiele

`spiele.html` enthält zwei Spiele zur Ablenkung: Hieper flieg (Regeln in `js/flight.js`) und Wolkenpuzzle
(`js/puzzle.js`), gezeichnet in `js/play.js`. `js/games.js` verbindet sie mit der App: Vier Runden am Tag
bringen Punkte, und ein laufender Hieper wartet, bis das Spiel vorbei ist. Zigaretten und Aschenbecher kommen
bewusst nicht vor, weil ihr Anblick Verlangen auslösen kann.

## Diabetes-Modus

Im Profil einschaltbar. Vor jeder Sportrunde fragt die App nach dem Zuckerwert.
Ist er zu niedrig, fallend, zu hoch oder unbekannt, gibt es keinen Sport, nur
Atmen oder Wassertrinken bei gleichen Punkten. Die Grenzen (vorbelegt 100 und
250 mg/dl) legt die Nutzerin mit ihrem Diabetesteam fest. Werte werden nicht
gespeichert. Die App gibt keine Dosierungs- oder Behandlungsempfehlung.

## Geräte

| Gerät | Technik | Android Chrome | iPhone Safari |
|---|---|---|---|
| Renpho und baugleiche Waagen | Web Bluetooth | ja | nein, Wert von Hand |
| Pulsgurt (Standard Heart Rate) | Web Bluetooth | ja | nein |
| Handy als Zähler | Bewegungssensor | ja | ja, nach Erlaubnis |

Unterstützte Waagen: QN-Familie (Name `QN-Scale` oder `Renpho-Scale`, Dienst
FFE0 oder FFF0) und 55AA-Familie (Dienst 1A10). Renpho dokumentiert das nicht
offiziell, der Paketaufbau ist durch das Projekt
[openScale](https://github.com/oliexdev/openScale) bekannt.
**Stand jetzt nur mit simulierten Paketen getestet, nicht mit echten Geräten.**
Auch die Schwelle des Bewegungszählers (`RepCounter`) braucht einen Praxistest.

## Android-App und Uhr

Unter [`../android`](../android/README.md) liegt die Android-App mit Uhren-App.
Sie zeigt genau diese Oberfläche und ergänzt Bluetooth, Zuckerwert und Uhr über
`js/native.js`.

## Maskottchen und Farbwelten

Der Hieper besteht aus Rauch, den `js/smoke.js` Bild für Bild auf der Grafikkarte berechnet (WebGL).
Das Gesicht ist Teil des Rauchs. `js/monster.js` beschreibt es als Zahlen in den Stimmungen `angry`, `dizzy`, `sleep`,
`happy`, `laugh`, `love`, `ouch`, `wow` und `yawn`. Nach Änderungen `node tools/export-art.mjs` ausführen (braucht Playwright),
das erneuert die Standbilder in `img/`, App-Symbole und die Bilder der Uhr. Die Standbilder zeigen ihn bei
reduzierter Bewegung und auf Geräten ohne WebGL.

`js/mascot.js` bewegt ihn: Jedes Teil hängt an einer gedämpften Feder, dazu kommen Blick,
Blinzeln und Einfälle ohne Zutun. `zone()` ordnet Berührungen einer Stelle zu, `REACTIONS`
legt Stimmung und Sätze fest. Bei reduzierter Bewegung wechselt nur das Gesicht. Während
der Zuckerprüfung bleibt er absichtlich ruhig.

`js/press.js` gibt allen Knöpfen den Gummi-Effekt, ohne dass sie etwas dafür brauchen.

Die Farbwelten stehen in `app.css` als `[data-look=...]`, jeweils hell und dunkel. Neue
Welten auch in `LOOKS` (`js/core.js`) und in `Looks` der Uhr (`Screens.kt`) eintragen.
Die Tests prüfen Lesbarkeit und ob Uhr und Handy übereinstimmen.

## Eine Seite je Bereich

Jeder Bereich passt ohne Scrollen auf den Bildschirm (geprüft ab 360 x 640). Details
stehen in `PANELS` und öffnen sich als Blatt von unten. Listen mit `data-fit` teilt
`fit()` in Seiten auf, wenn sie zu lang sind. Nur bei sehr großer Schrift oder
offener Tastatur kann gescrollt werden.

## Dranbleib-Serie und Tagesaufgaben

`js/streak.js`. Ein Tag zählt, sobald etwas eingetragen wird, auch eine Zigarette:
Belohnt wird das Dabeisein. Ein Schutzschild fängt einen vergessenen Tag ab. Jede
Serie startet mit einem, alle 5 Tage kommt einer dazu, höchstens 2 auf Vorrat.
Tagesaufgaben müssen immer ohne Sport, Essen und Hieper machbar sein.

## Übungen vorführen

`js/moves.js` enthält die Haltungen aller Übungen, `js/figure.js` die Bewegung dazwischen und
die Umgebung, `js/person.js` macht daraus einen räumlichen
Körper mit Licht und Schatten (WebGL). Nach Änderungen
daran einmal `node tools/export-wear.mjs` ausführen, damit die Uhr dieselben
Bewegungen zeigt. Ein Test erinnert daran.

## Aufbau

- `js/core.js` Punkte, Level, Ersparnis, Abzeichen (ohne DOM)
- `js/challenges.js` Übungen, `js/moves.js` ihre Vorführung. Eine neue Übung braucht beides
- `js/devices.js` Waage, Puls, Bewegungssensor
- `js/monster.js`, `js/smoke.js`, `js/mascot.js` die Figur
- `js/app.js` Oberfläche
- `sw.js` Offline-Betrieb, neue Dateien dort in `FILES` eintragen

Alle Daten liegen nur im Browser des Geräts (localStorage). Es gibt kein Konto
und keinen Server. Sichern und Umziehen geht unter "Mehr".

## Quellen

- Sport senkt akutes Rauchverlangen: [Haasova u. a. 2013](https://pubmed.ncbi.nlm.nih.gov/22861822/)
- Körperliche Erholung: [WHO](https://www.who.int/news-room/q-a-detail/health-benefits-of-smoking-cessation)
- Beratungstelefon: [BIÖG](https://www.bioeg.de/fileadmin/user_upload/PDF/medienservice/Themendossier_Rauchstopp_2025_BIOEG.pdf)

Schrift: Rubik, SIL Open Font License (`fonts/OFL.txt`).
Die App ersetzt keine medizinische Beratung.
