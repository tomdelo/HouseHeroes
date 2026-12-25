# HouseHeroes 🏠⚔️

Verwandle den Haushalt in ein Abenteuer. **HouseHeroes** ist ein kleines, in
sich geschlossenes Browser-Spiel: Erledige Haushaltsaufgaben, sammle
**Erfahrung** und **Münzen**, steige im **Level** auf und werde zum Helden
deines Zuhauses.

> Im Ordner [`hieper/`](hieper/README.md) liegt eine zweite, eigenständige App:
> ein Rauchstopp-Spiel, das Hieper mit kurzen Sportrunden bekämpft.

## Schnellstart

Es wird kein Server und keine Installation benötigt – einfach die Datei
`index.html` im Browser öffnen (Doppelklick genügt).

```
househeroes/
├── index.html      # das komplette Spiel (HTML, CSS, JS in einer Datei)
├── README.md
└── .gitignore
```

## Funktionen

- **Aufgabenbrett** mit Vorlagen für typische Haushaltsaufgaben
- **Eigene Aufgaben** hinzufügen – mit selbst gewählter XP- und Münz-Belohnung
- **Level-System**: genug Erfahrung sammeln und aufsteigen
- **Münzen** als Belohnung fürs Erledigen
- **Fortschrittsbalken** bis zum nächsten Level
- **Automatisches Speichern** im Browser (localStorage) – dein Fortschritt
  bleibt erhalten
- **Zurücksetzen**, um von vorn zu beginnen

## Anpassen

Alles steckt in `index.html`. Die Standard-Aufgaben und die Level-Kurve lassen
sich oben im `<script>`-Block leicht ändern.

## Status

Erste Version / Grundgerüst. Ideen für später: mehrere Helden-Profile,
tägliche Quests, Wochen-Bosse, Belohnungen zum Eintauschen.
