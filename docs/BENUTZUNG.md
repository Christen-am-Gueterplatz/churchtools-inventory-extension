# Benutzeranleitung

[Zurück zur README](../README.md) · [Installation und Rechte](INSTALLATION.md)

In der [interaktiven Inventar-Demo](https://christen-am-gueterplatz.github.io/churchtools-inventory-extension/) kannst du Suche, Filter, Standortansicht, Export und Etikettendruck mit fiktiven Assets ausprobieren. Auch die Formulare für Assets, Standorte und Labels sind verfügbar. Beim Speichern erscheint ein Hinweis und deine Eingaben werden verworfen, sobald du das Formular verlässt. Die Demo benötigt keine Anmeldung.

Alle Screenshots zeigen eine Demo-Extension mit fiktiven Assets und KI-generierten Produktbildern.

- [Übersicht und Suche](#übersicht-und-suche)
- [Assets anlegen und bearbeiten](#assets-anlegen-und-bearbeiten)
- [Standorte und Stückzahlen verwalten](#standorte-und-stückzahlen-verwalten)
- [Labels verwalten](#labels-verwalten)
- [QR-Etiketten drucken und scannen](#qr-etiketten-drucken-und-scannen)
- [Daten exportieren](#daten-exportieren)
- [KI-Skills für Verwaltung und Medien](#ki-skills-für-verwaltung-und-medien)

## Übersicht und Suche

Öffne **Inventar** im ChurchTools-Menü. Der Standortbaum links schränkt die Liste auf den gewählten Standort und seine Unterstandorte ein. Mit dem Pfeil neben einem Standort öffnest du dessen eigene Seite.

- Suche nach Name, Asset-ID oder Standort. Status und Labels lassen sich mit der Suche kombinieren.
- Wähle die Karten- oder Tabellenansicht. Im Sortierfeld legst du das Kriterium fest, über den Pfeil daneben die Richtung.
- **Filter zurücksetzen** hebt die aktiven Filter der Übersicht auf. Auf Standort- und Labelseiten bleibt der jeweilige Seitenumfang erhalten.
- Bei längeren Listen findest du die Seitennavigation oberhalb und unterhalb der Ergebnisse.

![Übersicht mit ChurchTools-Kopfzeile, Standortbaum und Kartenansicht](images/uebersicht.png)

## Assets anlegen und bearbeiten

1. Klicke auf **Neues Asset**. Wenn du von einer Standort- oder Labelseite startest, wird der jeweilige Standort oder das Label vorausgewählt.
2. Gib einen Namen, eine eindeutige **Asset-ID** und die **Gesamtanzahl** ein. Ein Asset kann mehrere gleichartige Stücke mit derselben ID enthalten. Die Extension schlägt beim Anlegen eine ID vor.
3. Ergänze bei Bedarf Hersteller, Modellnummer, Kaufpreis, Bestandsdatum, Beschreibung, Labels, Links und ein Foto.
4. Verteile die Stücke auf Standorte und klicke auf **Speichern**.

Klicke in der Übersicht auf ein Asset, um seine Detailseite zu öffnen. Dort siehst du Foto, Beschreibung, Dokumentationslinks und Standortverteilung. Über **Bearbeiten** kannst du die Angaben ändern. **Asset löschen** fragt vor dem endgültigen Löschen noch einmal nach.

![Asset-Detailseite mit Foto, Informationen und Standortverteilung](images/asset-detail.png)

![Asset-Formular mit Stammdaten und Labels](images/asset-bearbeiten.png)

## Standorte und Stückzahlen verwalten

Klicke im Standortbaum auf **Verwalten** und dann auf **Standort anlegen**. Ein Standort kann ein Raum, ein Regal oder eine Kiste sein. Mit **Übergeordneter Standort** ordnest du ihn in den Baum ein. Die Asset-ID ermöglicht einen Direktlink und ein eigenes QR-Etikett.

![Standortverwaltung mit hierarchischen Pfaden und Aktionen](images/standorte.png)

Unter **Standortverteilung** im Asset-Formular legst du fest, wie viele Stück an welchem Ort liegen. Jede Zuordnung kann einen eigenen Status und eigene Notizen haben. Die Summe der Zuordnungen darf die Gesamtanzahl nicht überschreiten. Noch nicht zugeordnete Stücke bleiben Teil des Gesamtbestands.

Zum Umbuchen klicke bei einer Zuordnung auf **Verschieben**, wähle die Stückzahl und den Zielstandort und bestätige mit **Jetzt verschieben**. Auf dem Desktop kannst du die Zuordnung auch auf ein eingeblendetes Ziel ziehen. Mit **Speichern** übernimmst du die Änderung ins Inventar.

![Standortverteilung mit Auswahl von Stückzahl und Zielstandort](images/standortverteilung.png)

## Labels verwalten

Labels können beispielsweise Gerätegruppen, Einsatzzwecke oder Zuständigkeiten beschreiben. Über **Labels → Verwalten** legst du ein Label mit Name und Farbe an. Icon und Beschreibung sind optional.

Weise Labels im Asset-Formular zu. Klicke in der Übersicht auf ein Label, um danach zu filtern. Die Labelseite erreichst du über ein Label am Asset oder über die Labelverwaltung. Dort kannst du die zugehörigen Assets weiter nach Standort, einem zusätzlichen Label und weiteren Kriterien filtern.

![Labelverwaltung mit Beispielen und Aktionen zum Bearbeiten und Anlegen](images/labels.png)

## QR-Etiketten drucken und scannen

1. Öffne **Etiketten drucken** für den gesamten Bestand oder **Etikettenbogen** auf einer Asset-, Standort- oder Labelseite für deren Umfang.
2. Filtere die Liste und setze auf den Karten **Drucken** und **Anzahl**. Die Sammelaktionen gelten für alle Treffer des Filters, auch auf anderen Ergebnisseiten. Änderungen am Filter behalten die bisherigen Druckmengen bei. Falls dadurch ausgewählte Einträge ausgeblendet sind, kannst du sie mit **Ausgeblendete abwählen** aus der Druckauswahl entfernen.
3. Wähle das passende Bogenformat. Unter **Druckeinstellungen** kannst du die erste freie Position und den Druckversatz festlegen.
4. Prüfe die Vorschau und lade das PDF herunter. Drucke es einseitig auf A4 in **tatsächlicher Größe (100 %)**. Ein Probedruck mit Schnittlinien auf Normalpapier hilft beim Abgleich.

Unterstützte DIN-A4-Etikettenbögen (Standard: **Avery Zweckform 3657**):

| Vorlage (Softwarecode) | Etikettengröße | Aufteilung | Etiketten pro Bogen |
| --- | --- | --- | --- |
| Avery Zweckform 3666 | 38 × 21,2 mm | 5 × 13 | 65 |
| Avery Zweckform 3657 | 48,5 × 25,4 mm | 4 × 10 | 40 |
| Avery Zweckform 3658 | 64,6 × 33,8 mm | 3 × 8 | 24 |
| Avery Zweckform 3474 | 70 × 37 mm | 3 × 8 | 24 |
| Avery Zweckform 3475 | 70 × 36 mm | 3 × 8 | 24 |
| Avery Zweckform 3659 | 97 × 42,3 mm | 2 × 6 | 12 |

**Hinweis zu Artikelnummern und anderen Herstellern:** Die genannten Bezeichnungen sind die **Vorlagencodes** von Avery Zweckform (Softwarecodes). Oft gibt es unter anderen Artikelnummern – etwa für andere Packungsgrößen (`-10`, `-200`), Materialien, Klebeeigenschaften oder bei anderen Herstellern – Bögen mit identischem Schnitt. Entscheidend ist nicht die Artikelnummer auf der Verpackung, sondern dass **Etikettengröße, Raster (Spalten × Zeilen), Seitenränder und Abstände** exakt zur gewählten Vorlage passen (z. B. haben `3474` und `3475` beide 24 Etiketten in 3 × 8, unterscheiden sich aber in Höhe und oberem Rand). Prüfe fremde oder abweichende Artikelnummern deshalb vorab mit **Schnittlinien für den Probedruck** auf Normalpapier gegen den Etikettenbogen. Je nach gewählter Bogengröße passt die Extension QR-Code-Größe und Textlayout automatisch an, sodass sowohl kleine Etiketten (z. B. für Kabel oder Kleinteile) als auch größere Etiketten (z. B. für Kisten oder Racks) gut lesbar bleiben.

![Etikettendruck mit Bogenvorschau, Druckmengen und Auswahlfiltern](images/etikettendruck.png)

### QR-Etiketten mit dem Handy scannen

Tippe im mobilen Inventarkopf auf **Scannen** und erlaube bei Bedarf den Kamerazugriff. Halte das Etikett so vor die Kamera, dass der gesamte QR-Code zu sehen ist. Über **Frontkamera** oder **Rückkamera** wechselst du die Kamera. Sobald der Scanner ein Inventaretikett erkennt, öffnet er das zugehörige Asset oder den Standort.

<img src="images/mobil-scannen.png" alt="Mobiler Inventarkopf mit der Schaltfläche Scannen" width="360">
<img src="images/mobil-scanner-kameravorschau.png" alt="Geöffneter QR-Scanner mit simulierter Frontkamera und QR-Etikett auf einem Transportkoffer" width="360">

*Die Kameravorschau ist eine Illustration mit einem fiktiven Etikett.*

Du kannst den QR-Link auch mit der Kamera-App deines Handys öffnen. Für den Zugriff gelten die Berechtigungen deiner ChurchTools-Instanz. Wenn sich die Asset-ID oder der URL-Pfad ändert, ersetze das betroffene Etikett.

## Daten exportieren

Öffne **Exportieren** und wähle **CSV-Tabelle** oder **JSON-Datei**. In der Übersicht exportierst du den gesamten Bestand, auf einer Standort- oder Labelseite die Assets im Umfang dieser Seite. Such- und Anzeigefilter ändern diesen Umfang nicht.

CSV eignet sich für Tabellenprogramme. JSON enthält strukturierte Inventardaten und Dateimetadaten. Separat gespeicherte Fotoblöcke und Vorschaubilder sind vom JSON-Export ausgenommen.

![Exportmenü mit CSV-Tabelle und JSON-Datei](images/export.png)

## KI-Skills für Verwaltung und Medien

Im Verzeichnis [.agents/skills](../.agents/skills/) liegen drei Skills im offenen Agent-Skills-Standard, die sich mit einem KI-Agenten deiner Wahl (z. B. **Gemini / Antigravity**, **OpenAI Codex** oder **Claude Code**) nutzen lassen:

- **Inventar-API (`inventory-api`):** Beschreibt Authentifizierung, Modulkürzel, Datenkategorien (`locations`, `labels`, `products`, `files`, `photo-chunks`, `photo-previews`), Paginierung und das Chunking (max. 8.800 Zeichen pro Block).
- **Geräte-Dokumentation & Nextcloud (`device-docs-nextcloud`):** Beschreibt die Suche passender Hersteller-Handbücher (PDF), den Upload per WebDAV, das Erstellen eines schreibgeschützten Freigabelinks und das Verknüpfen am Asset. *Hinweis:* Der Nextcloud-Teil ist nur relevant, wenn eure Gemeinde Nextcloud einsetzt – ansonsten muss der Upload-Schritt auf den eigenen Cloudanbieter angepasst werden.
- **Bildhintergrund entfernen (`image-background-removal`):** Beschreibt das Freistellen von Produktfotos als transparentes WebP (max. 640 px Kantenlänge plus 128-px-Vorschaubild) und den sicheren Austausch der Foto-Blöcke über die Inventar-API.

### Zugangsdaten für die Skills

Lege Zugangsdaten **niemals** im Repository oder in den Skill-Dateien selbst ab, sondern ausschließlich lokal in einer von Git ignorierten Datei `.env` bzw. `.env.local` im Projektstamm (`.gitignore` schließt `.env` und `.env.*` bereits aus) oder als Umgebungsvariablen:

```sh
CT_BASE_URL=https://deine-gemeinde.church.tools
CT_LOGIN_TOKEN=dein-churchtools-login-token
# Optional bei abweichendem Modulkürzel:
CT_MODULE_SHORTY=inventar

# Nur für Nextcloud (device-docs-nextcloud):
NEXTCLOUD_URL=https://cloud.deine-gemeinde.de
NEXTCLOUD_USER=inventar-bot
NEXTCLOUD_APP_PASSWORD=dein-nextcloud-app-passwort
NEXTCLOUD_TARGET_DIR=Technik/Handbuecher
```

Verwende für Nextcloud möglichst ein eigenes **App-Passwort** statt des Hauptpassworts.
