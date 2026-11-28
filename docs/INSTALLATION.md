# Installation und Updates

[Zurück zur README](../README.md)

1. **Eigene Erweiterungen freischalten lassen.** Eine weisungsbefugte Person schickt die Anfrage von der in ChurchTools hinterlegten E-Mail-Adresse an [extensions@churchtools.de](mailto:extensions@churchtools.de). Gib die URL eurer Instanz an und bestätige, dass ChurchTools eigene Erweiterungen dafür freischalten darf.
2. **ZIP besorgen.** Das Installationspaket heißt `churchtools-inventory-extension-v<version>.zip` und liegt in den [GitHub Releases](https://github.com/Christen-am-Gueterplatz/churchtools-inventory-extension/releases). Der Download erfordert Zugriff auf das private Repository. Für Pilotinstallationen kann das ZIP direkt weitergegeben werden.
3. **Modul einrichten.** Ein Konto mit **Erweiterungen verwalten** legt das Modul **Inventar** mit dem Kürzel **`inventar`** an, aktiviert **Im Menü anzeigen** und lädt das ZIP unverändert hoch. Das Release-Paket verwendet den Pfad `/ccm/inventar/`.
4. **Datenkategorien initialisieren.** Öffne Inventar mit einem Konto, das Datenkategorien anlegen darf. Die Extension richtet die Kategorien in der eigenen ChurchTools-Instanz ein.
5. **Rollen berechtigen.** Zum Lesen braucht eine Rolle Zugriff auf das Modul und die benötigten Datenkategorien. Vergib Erstellen, Bearbeiten und Löschen entsprechend der Rolle. Für Fotos braucht die Rolle Zugriff auf **Dateimetadaten** und **Foto-Daten**. Vergib für **Foto-Vorschaubilder** dieselben Datenrechte wie für **Foto-Daten**.

## Updates

Lade das neue ZIP in das **bestehende Modul** hoch. Inventardaten und Rechte bleiben an dessen Modul-ID. Bei einem abweichenden Modulkürzel brauchst du ein dafür gebautes Paket. Die entsprechende Build- und Deployment-Variable ist in [Mitentwickeln](../CONTRIBUTING.md#paket-und-deployment) beschrieben.

## Erster Rundgang

Nach der Installation zeigt die Übersicht den Standortbaum, die Filter und die Inventarliste. In einer neuen Instanz beginnt die Liste leer. Der Screenshot zeigt eine Demo mit Beispieldaten.

![Inventarübersicht nach der Einrichtung, mit Beispieldaten](images/uebersicht.png)

[Weiter zur Benutzeranleitung](BENUTZUNG.md)
