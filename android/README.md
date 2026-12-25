# Hieper für Android und Wear OS

- `app/` Handy-App. Zeigt die Oberfläche aus `../hieper` und ergänzt Bluetooth,
  Zuckerwerte und den Abgleich mit der Uhr. Ab Android 13.
- `wear/` Uhren-App. Hieper-Knopf, Übung mit Zähler und Puls, Zuckerwert. Ab Wear OS 3.
- `core/` Regeln für beide: Zuckerprüfung, Übungen, Ablauf. Die Zuckerregel gibt
  es doppelt, auch in `../hieper/js/core.js`. Änderungen immer an beiden Stellen.

## Bauen

Android Studio mit diesem Ordner öffnen, oder:

```
./gradlew :app:assembleDebug :wear:assembleDebug
./gradlew :core:test :app:testDebugUnitTest :wear:testDebugUnitTest
```

Die Uhren-Tests legen Bilder aller Bildschirme in `wear/build/screens` ab.
Handy- und Uhren-App müssen mit **demselben Schlüssel** signiert sein, sonst
gleichen sie sich nicht ab. Ein Update braucht den Schlüssel der alten Version.

## Zuckerwert einrichten

1. In der Libre-App LibreLinkUp freigeben und die Einladung annehmen.
2. GlucoDataHandler auf Handy und Uhr installieren, LibreLinkUp als Quelle eintragen.
3. In GlucoDataHandler die Weitergabe per Glucodata-Broadcast einschalten und
   Hieper als Empfänger wählen.
4. In Hieper unter "Mehr" den Diabetes-Modus einschalten.

**Mit Insulinpumpe:** Startet die Pumpen-App den Sensor (zum Beispiel CamAPS FX),
kommt über LibreLinkUp möglicherweise nichts an. GlucoDataHandler hat dafür als
Quelle "Benachrichtigungen" (Beta). Den Sensor nie für Hieper umstellen.

Hieper liest nur mit. Werte über 10 Minuten gelten als unbekannt, dann fragt die
App nach. Alarme und Behandlung laufen immer über die Libre-App.

## Stand

Gebaut und mit automatischen Tests geprüft. **Noch nicht auf echtem Handy, echter
Uhr, Waage oder Sensor getestet.** Vor allem Bluetooth, Bewegungszähler, Puls und
der Abgleich zwischen Handy und Uhr brauchen einen Praxistest.
