# Mitentwickeln

[Zurück zur README](README.md)

Melde Fehler und Vorschläge unter [GitHub Issues](https://github.com/Christen-am-Gueterplatz/churchtools-inventory-extension/issues).

- Beschreibe bei einem Fehler die Schritte zum Nachstellen, das erwartete und beobachtete Verhalten sowie die verwendete Release-Version und den Browser.
- Beschreibe bei einem Vorschlag den Anwendungsfall und wie sich der gewünschte Ablauf heute erledigen lässt.
- Verwende in Screenshots und Testdaten fiktive Assets. Lasse Tokens, Kontodaten und interne Inventar-Exporte aus öffentlichen Beiträgen heraus.

## Lokal entwickeln

Verwende Node.js 24 und die pnpm-Version aus [package.json](package.json). Python 3 wird für das Installationspaket benötigt.

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

Die Entwicklungsadresse ist `http://localhost:5173/ccm/inventar/`. Für echte Daten benötigt die App eine erreichbare ChurchTools-API und eine berechtigte Sitzung. Teste Änderungen mit einer Testinstanz oder fiktiven Daten.

Erstelle einen Branch, halte den PR auf eine Änderung begrenzt und beschreibe das Ergebnis und deine Prüfungen. Vor jedem Beitrag lohnt sich ein Blick in [AGENTS.md](AGENTS.md) — dort sind alle verbindlichen Projektkonventionen für Entwickelnde und KI-Agenten festgehalten:

- **Sprache & Commits:** Code, Bezeichner, Kommentare und Commit-Nachrichten auf **Englisch** (Conventional Commits wie `feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `ci:`, `chore:`), alle Texte in der Benutzeroberfläche auf **Deutsch**.
- **Versionierung & Changelog:** Vor release-relevanten Änderungen auf `main` wird die Version in [package.json](package.json) per SemVer angehoben und ein kurzer deutscher Eintrag unter derselben Version in [CHANGELOG.md](CHANGELOG.md) ergänzt.
- **Architektur & Plattformregeln:** Überblick über Store, Komponenten, ChurchTools-KV-Store und CSP-konformes Packaging in [AGENTS.md](AGENTS.md).

Führe vor einem Pull Request lokal dieselben Prüfungen wie die CI-Pipeline aus:

```sh
pnpm run lint
pnpm run check
pnpm test
pnpm run package
```

## Paket und Deployment

`pnpm run package` erzeugt das Installations-ZIP unter `releases/`. Die Pipeline prüft, baut und veröffentlicht auf `main` das ZIP als Release. Vor einem Push mit produktiver Änderung auf `main` wird die Version nach den [Projektkonventionen](AGENTS.md) angehoben.

Die [Installationsanleitung](docs/INSTALLATION.md#automatisches-deployment-aus-dem-eigenen-fork) erklärt die Pipeline-Konfiguration im eigenen Fork. Dort steht auch, wie du das Paket [ohne GitHub Actions baust](docs/INSTALLATION.md#paket-ohne-github-actions-bauen).

## Öffentliche Demo

Die öffentliche Inventar-Demo wird bei Pushes auf `main` über den [Pages-Workflow](.github/workflows/pages.yml) aktualisiert. `pnpm run build:demo` erzeugt lokal dieselbe statische App in `dist-demo/`. Die [fiktiven Beispieldaten](src/lib/demo/data.ts) und Fotos liegen im Repository. Für den Build und die Benutzung der Demo sind keine ChurchTools-Zugangsdaten erforderlich.

Die Demo nutzt die Schrift Lato unter der [SIL Open Font License](src/lib/demo/fonts/OFL-Lato.txt).

Für das erstmalige Veröffentlichen muss in den Repository-Einstellungen unter **Pages → Build and deployment → Source** die Quelle **GitHub Actions** gewählt sein.

## Screenshots für die Dokumentation

Die Aufnahmen in [docs/images](docs/images/) stammen aus einer ausgeblendeten Demo-Extension mit fiktiven Assets. Für neue Aufnahmen verwende eine Demo mit Beispieldaten. Die Fotos für diese Demo wurden mit dem integrierten ImageGen erstellt.

<details>
<summary>Prompts für die Demo-Fotos</summary>

- Studio catalog photo of a fictional teal wireless handheld microphone, unbranded, soft gray background, centered, no writing, horizontal composition
- Studio catalog photo of a fictional compact orange stage LED spotlight, unbranded, soft gray background, centered, no writing, horizontal composition
- Studio catalog photo of a fictional small deep blue portable audio mixer with a few knobs and sliders, unbranded, soft gray background, centered, no writing, horizontal composition

</details>
