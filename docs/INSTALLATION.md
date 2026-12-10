# Installation und Updates

[Zurück zur README](../README.md)

Die [interaktive Inventar-Demo](https://christen-am-gueterplatz.github.io/churchtools-inventory-extension/) lässt sich direkt im Browser ausprobieren.

## Installation per ZIP

> [!NOTE]
> Eigene Erweiterungen (*Custom Modules*) befinden sich in ChurchTools aktuell noch in der Entwicklung und sind über eine Feature-Flag (`feature_custommodule`) geschaltet. Für die spätere allgemeine Veröffentlichung sind seitens ChurchTools Umstellungen angekündigt (mit einer Übergangsfrist für bestehende Erweiterungen), die auch diese Extension betreffen und entsprechende Anpassungen erforderlich machen können.

1. **Eigene Erweiterungen freischalten lassen.** Eine weisungsbefugte Person schickt die Anfrage von der in ChurchTools hinterlegten E-Mail-Adresse an [extensions@churchtools.de](mailto:extensions@churchtools.de). Gib die URL eurer Instanz an und bestätige, dass ChurchTools eigene Erweiterungen dafür freischalten darf.
2. **ZIP besorgen.** Das Installationspaket heißt `churchtools-inventory-extension-v<version>.zip` und liegt in den [GitHub Releases](https://github.com/Christen-am-Gueterplatz/churchtools-inventory-extension/releases).
3. **Modul einrichten.** Ein Konto mit **Erweiterungen verwalten** legt das Modul **Inventar** mit dem Kürzel **`inventar`** an, aktiviert **Im Menü anzeigen** und lädt das ZIP unverändert hoch. Das Release-Paket verwendet den Pfad `/ccm/inventar/`.
4. **Datenkategorien initialisieren.** Öffne Inventar mit einem Konto, das Datenkategorien anlegen darf. Die Extension richtet die Kategorien in der eigenen ChurchTools-Instanz ein.
5. **Rollen berechtigen.** Zum Lesen braucht eine Rolle Zugriff auf das Modul und die benötigten Datenkategorien. Vergib Erstellen, Bearbeiten und Löschen entsprechend der Rolle. Für Fotos braucht die Rolle Zugriff auf **Dateimetadaten** und **Foto-Daten**. Vergib für **Foto-Vorschaubilder** dieselben Datenrechte wie für **Foto-Daten**.

## Updates

Lade das neue ZIP in das **bestehende Modul** hoch. Inventardaten und Rechte bleiben an dessen Modul-ID. Bei einem abweichenden Modulkürzel brauchst du ein dafür gebautes Paket.

## Automatisches Deployment aus dem eigenen Fork

Wenn ihr Inventar automatisch in eure ChurchTools-Instanz hochladen wollt, erstellt mit **Fork** eine Kopie dieses Repositories in eurem GitHub-Konto oder eurer Organisation. Aktiviert im Fork unter **Actions** die Workflows, falls GitHub danach fragt. Für die Installation per ZIP genügt der Download des Release-Pakets.

1. Lasst eigene Erweiterungen in eurer ChurchTools-Instanz wie oben beschrieben freischalten. Verwendet für den Upload ein ChurchTools-Konto mit **Erweiterungen verwalten** und dessen Login-Token.
2. Legt im Fork unter **Settings → Secrets and variables → Actions** die folgenden Werte an.

   | Name | GitHub-Einstellung | Wert |
   | --- | --- | --- |
   | `CT_BASE_URL` | Repository variable | HTTPS-Adresse eurer ChurchTools-Instanz, z. B. `https://gemeinde.example`, ohne Pfad |
   | `CT_LOGIN_TOKEN` | Repository secret | Login-Token des ChurchTools-Kontos |
   | `CT_MODULE_SHORTY` | Repository variable, optional | Kürzel des Zielmoduls, falls es von `inventar` abweicht |

3. Öffnet im Fork **Actions → ChurchTools Extension → Run workflow**, wählt `main` und startet den Lauf. Auch ein Push auf `main` startet den Workflow automatisch.
4. Prüft im Lauf den Schritt **Publish to ChurchTools**. Das Skript aktualisiert das Modul mit dem passenden Kürzel oder legt es beim ersten Upload an. Öffnet die Erweiterung anschließend in ChurchTools und richtet die Datenkategorien und Rollen wie oben beschrieben ein.

Die [Pipeline](../.github/workflows/churchtools.yml) prüft und baut die Extension. Auf `main` legt sie im Fork ein GitHub-Release für die Version aus `package.json` an oder aktualisiert es. Das Release enthält das Standard-ZIP für `inventar` und die Hinweise aus dem [Changelog](../CHANGELOG.md). Bei einem abweichenden Modulkürzel baut die Pipeline für den ChurchTools-Upload ein passendes ZIP.

## Paket ohne GitHub Actions bauen

Wenn die Actions-Minuten aufgebraucht sind, kann ein vorhandenes Release-ZIP weiterhin manuell in ChurchTools hochgeladen werden. Für einen neueren Quellstand baut ihr das Paket mit Node.js 24, pnpm und Python 3 aus einem lokalen Checkout.

```sh
pnpm install --frozen-lockfile
pnpm run package
```

Für ein anderes Modulkürzel führt ihr den Paketbau mit `CT_MODULE_SHORTY=mein-kuerzel pnpm run package` aus. Das ZIP liegt anschließend unter `releases/`. Ladet es in ChurchTools in das Modul mit demselben Kürzel hoch.

## Speicherlimits und Datenhaltung

- **ChurchTools-Kontingent:** In ChurchTools-Lizenzen sind standardmäßig **5 GB** Gesamtspeicher enthalten (bei Bedarf über den ChurchTools-Support erweiterbar). Das systemweite Upload-Limit einzelner Dateien liegt je nach Instanz bei rund **130 MB**.
- **Key-Value-Speicher für Custom Modules:** Die Extension speichert Standorte, Labels, Assets, Dateimetadaten und Vorschaubilder in den `customdatavalues`-Kategorien des Moduls. Dieser Speicher ist für kompakte JSON-Einträge gedacht, nicht für große Binärdateien.
- **Automatische Bildkomprimierung & Chunking:** Fotos werden beim Hochladen im Browser verkleinert (Hauptbild maximal 640 px Kantenlänge, Vorschaubild maximal 128 px) und für die Kategorie **Foto-Daten** (`photo-chunks`) in Blöcke von höchstens **8.800 Zeichen** aufgeteilt, damit einzelne KV-Einträge zuverlässig innerhalb der API-Grenzen bleiben.
- **Empfohlene Größenordnung:** Standorte, Labels und Asset-Metadaten belegen pro Eintrag meist nur wenige Hundert Bytes bis etwa 1–2 KB. Damit eignet sich die Extension gut für kleine bis mittlere Bestände von rund **100 bis 2.000 Assets** und **mehreren Dutzend bis wenigen Hundert Standorten**. Bei Assets mit Fotos (ca. 20–80 KB bzw. 3–10 Chunks pro Bild) ist in der Praxis vor allem die Anzahl der geladenen Einträge beim Start (API-Paginierung mit 200 Einträgen pro Seite) der begrenzende Faktor, sodass Bestände mit etwa **100 bis 500 bebilderten Assets** flüssig laufen.
- **Handbücher und größere Dokumente:** Hinterlegt PDFs, Anleitungen oder Videos am besten als HTTP(S)-Link am Asset (z. B. auf ein ChurchTools-Wiki, Nextcloud oder Herstellerseiten), statt große Dateien über den KV-Speicher abzubilden.

## Erster Rundgang

Nach der Installation zeigt die Übersicht den Standortbaum, die Filter und die Inventarliste. In einer neuen Instanz beginnt die Liste leer. Der Screenshot zeigt eine Demo mit Beispieldaten.

![Inventarübersicht nach der Einrichtung, mit Beispieldaten](images/uebersicht.png)

[Weiter zur Benutzeranleitung](BENUTZUNG.md)
