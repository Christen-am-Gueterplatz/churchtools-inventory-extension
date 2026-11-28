<div align="center">
  <img src=".github/assets/logo.png" alt="ChurchTools Inventar" width="112" height="112">
  <h1>ChurchTools Inventar</h1>
  <p>ChurchTools-Erweiterung zur Verwaltung von Inventar und Standorten.</p>
  <img alt="Svelte 5" src="https://img.shields.io/badge/Svelte-5-FF3E00?logo=svelte&logoColor=white">
  <img alt="SvelteKit 3" src="https://img.shields.io/badge/SvelteKit-3-FF3E00?logo=svelte&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white">
  <img alt="Node.js 24" src="https://img.shields.io/badge/Node.js-24-5FA04E?logo=nodedotjs&logoColor=white">
  <p><a href="https://github.com/Christen-am-Gueterplatz/churchtools-inventory-extension/releases">ZIP herunterladen</a> · <a href="https://github.com/Christen-am-Gueterplatz">Unsere Projekte</a></p>
</div>

## Überblick

Verwalte Technik, Möbel, Werkzeuge und anderes Material in deiner eigenen ChurchTools-Instanz.

![Inventarübersicht mit Standortbaum, Suche, Label-Filtern und Asset-Karten](.github/assets/inventory-overview.png)

- **Assets & Standorte:** Assets (mit Beschreibung, Fotos, Links, Handbüchern und farbigen Labels) lassen sich auf beliebig viele Standorte im hierarchischen Standort-Baum verteilen (inklusive Stückzahl, eigener Asset-ID `000-xxx`, Ausführungshinweis und Status).
- **Suche, Filter & Export:** Volltextsuche über Namen, Asset-IDs, Standorte und Beschreibungen, Karten- oder Tabellenansicht sowie CSV- und JSON-Backup-Export.
- **QR-Direktlinks:** Assets und Standorte öffnen sich unter `/ccm/inventar/asset/<assetId>/` und `/ccm/inventar/standort/<assetId>/`. Gedruckte Links über die Asset-ID müssen nach einer ID-Änderung ersetzt werden. Alte Standortlinks mit UUID funktionieren weiterhin.
- **Datenhaltung in ChurchTools:** Standorte, Labels, Assets und komprimierte Fotos liegen im Key-Value-Store (`locations`, `labels`, `products`, `files`, `photo-chunks`). Handbücher können als HTTP(S)-Links hinterlegt werden.
- **Asset-IDs:** Assets und Standorte teilen sich das Format `000-048` und denselben Nummernkreis. Die App prüft beim Eingeben lokal und beim Speichern anhand frisch geladener, zugänglicher Datensätze. ChurchTools erzwingt in diesem Speicher keine transaktionssichere Eindeutigkeit.

## Etiketten drucken

Unter **Etiketten drucken** lässt sich ein PDF für Avery Zweckform 3657 herunterladen (DIN A4, 40 Etiketten à 48,5 × 25,4 mm). Druckmengen, Startposition und Druckversatz sind einstellbar. Bei Einstieg über einen Standort sind nur die dortigen Stückzahlen inklusive Unterstandorten vorausgewählt. Die Druckauswahl lässt sich auf der Etikettenseite anpassen.

Das PDF im PDF-Programm öffnen und auf A4 einseitig in **tatsächlicher Größe (100 %)** drucken. Für die Ausrichtung zunächst mit Schnittlinien auf Normalpapier testen, den Ausdruck mit dem Etikettenbogen abgleichen und bei Bedarf den Versatz einstellen.


## Technik

Svelte 5, SvelteKit 3 (`@sveltejs/adapter-static`), TypeScript, Vite 8 und `@lucide/svelte`. Node.js 24 (`node --test`), ESLint und `svelte-check` bilden die Prüfungen; `scripts/package.py` verpackt den statischen Build CSP-konform für ChurchTools unter `/ccm/inventar/`.

## Schnellstart

Voraussetzungen: Node.js 24, pnpm 10.34.9 und Python 3 (für `package`).

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

Die Entwicklung läuft unter [localhost:5173/ccm/inventar/](http://localhost:5173/ccm/inventar/).

## Dokumentation

- [Entwickler- und Agenten-Leitfaden](AGENTS.md)

## Installation in ChurchTools

1. **Experimentelles Feature aktivieren:** Eigene Erweiterungen (*Custom Modules*) sind in ChurchTools aktuell noch ein experimentelles Feature (`feature_custommodule`) und müssen zunächst vom **ChurchTools-Support** für eure Instanz freigeschaltet werden.
2. **Berechtigungen:** Du benötigst Admin-Rechte in ChurchTools, um Erweiterungen (Custom Modules) anzulegen und Pakete hochzuladen.
3. **ZIP herunterladen:** Lade aus den [GitHub Releases](https://github.com/Christen-am-Gueterplatz/churchtools-inventory-extension/releases) das aktuelle Paket `churchtools-inventory-extension-v<version>.zip` herunter.
4. **Erweiterung anlegen & hochladen:** Lege in ChurchTools unter **Erweiterungen** ein neues Modul mit genau diesen Angaben an:
   - **Name:** `Inventar`
   - **Kürzel (`shorty`):** `inventar` *(wichtig: muss exakt `inventar` lauten, da die gebauten Asset-Pfade auf `/ccm/inventar/` zeigen)*
   - **Im Menü anzeigen:** aktivieren
   Lade anschließend die heruntergeladene Datei `churchtools-inventory-extension-v<version>.zip` in diesem Modul hoch.
5. **Modul-Rechte vergeben:** Gib in der ChurchTools-Rechteverwaltung für das Modul **Inventar** die Lese-/Schreibrechte (`view`, `custom category`, `custom data`) für die gewünschten Personen bzw. Rollen frei.

Neue Fotos können kleine Vorschaubilder in der Kategorie **Foto-Vorschaubilder** (`photo-previews`) speichern. Öffne das Inventar einmal mit einem Konto, das Kategorien anlegen darf. Vergib für die Vorschaubilder dieselben Datenrechte wie für **Foto-Daten**. Bis dahin verwendet das Inventar die vorhandenen Fotos. Ältere Fotos bleiben lesbar und werden bei Bedarf gesammelt geladen, weil ChurchTools die Bildblöcke als Gesamtliste ausliefert.

## Updates

Für Module mit dem Kürzel `inventar` kannst du das Release-ZIP direkt in dasselbe Modul hochladen. Die Daten und Rechte gehören zur Modul-ID.

Installationen mit einem anderen Kürzel, etwa `cagt-inventar`, brauchen ein dafür gebautes ZIP. Setze beim Build und beim automatischen Upload `CT_MODULE_SHORTY` auf das vorhandene Kürzel. Die Pipeline veröffentlicht das allgemeine ZIP weiterhin mit `inventar`.

## Lizenz

Der Quellcode steht unter der [MIT-Lizenz](LICENSE). Das Installationspaket enthält außerdem die Lizenzhinweise der mitgelieferten Abhängigkeiten.

## Veröffentlichung per Pipeline

Der Workflow **ChurchTools Extension** prüft und paketiert auf Pull Requests und bei Pushes auf `main`. Bei Pushes auf `main` lädt `scripts/deploy.sh` das Paket `releases/churchtools-inventory-extension-v<version>.zip` automatisch in ChurchTools hoch, sobald in GitHub unter **Settings → Secrets and variables → Actions** hinterlegt sind:

| Typ | Name | Wert |
| --- | --- | --- |
| Variable | `CT_BASE_URL` | HTTPS-Adresse der eigenen ChurchTools-Instanz |
| Variable (optional) | `CT_MODULE_SHORTY` | Vorhandenes Kürzel bei Bestandsinstallationen |
| Secret | `CT_LOGIN_TOKEN` | ChurchTools-Login-Token eines Kontos mit **Erweiterungen verwalten** und **System-Einstellungen verwalten** |

## Prüfung

`pnpm run lint`, `pnpm run check` und `pnpm run package` prüfen Code-Regeln, Typen und Produktionspaket. `pnpm test` führt die Unit-Tests aus (`tests/`).

## Referenzen & Inspiration

### Offizielle ChurchTools-Ressourcen
- [churchtools/extension-boilerplate](https://github.com/churchtools/extension-boilerplate) – Offizielles Boilerplate für ChurchTools-Extensions
- [churchtools/churchtools-extension-points](https://github.com/churchtools/churchtools-extension-points) – TypeScript-Typdefinitionen für Extension Points
- [churchtools/churchtools-js-client](https://github.com/churchtools/churchtools-js-client) – Offizieller JavaScript/TypeScript REST-API-Client

### Bestehende Community-Extensions (zur Orientierung)
- [eqrm/churchtools-inventory-extension-demo](https://github.com/eqrm/churchtools-inventory-extension-demo) – Demo-/Experiment-Extension für Inventarverwaltung (Assets, Gruppen, Kits, Standorte, Barcodes, Inventur, Änderungshistorie)

[![ChurchTools Extension](https://github.com/Christen-am-Gueterplatz/churchtools-inventory-extension/actions/workflows/churchtools.yml/badge.svg)](https://github.com/Christen-am-Gueterplatz/churchtools-inventory-extension/actions/workflows/churchtools.yml)
