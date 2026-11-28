# Mitentwickeln

[Zurück zur README](README.md)

Melde Fehler und Vorschläge unter [GitHub Issues](https://github.com/Christen-am-Gueterplatz/churchtools-inventory-extension/issues). Da das Repository derzeit privat ist, benötigst du Zugriff, um dort ein Issue oder einen Pull Request zu öffnen.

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

Erstelle einen Branch, halte den PR auf eine Änderung begrenzt und beschreibe das Ergebnis und deine Prüfungen. Code und Commits sind Englisch, Texte in der Oberfläche Deutsch. Verwende Conventional Commits wie `fix:` oder `docs:`. Weitere Projektkonventionen stehen in [AGENTS.md](AGENTS.md).

```sh
pnpm run lint
pnpm run check
pnpm test
pnpm run package
```

## Paket und Deployment

`pnpm run package` erzeugt das Installations-ZIP unter `releases/`. Die Pipeline prüft, baut und veröffentlicht auf `main` das ZIP als Release. Vor einem Push mit produktiver Änderung auf `main` wird die Version nach den [Projektkonventionen](AGENTS.md) angehoben.

Für den automatischen Upload setzt du `CT_BASE_URL` auf die HTTPS-Adresse der Zielinstanz und hinterlegst `CT_LOGIN_TOKEN` als Actions-Secret für ein Konto mit passenden Erweiterungsrechten. Für Bestandsinstallationen mit abweichendem Kürzel setze `CT_MODULE_SHORTY` für den Build und Upload. Das allgemeine Release-ZIP verwendet `inventar`. Der Ablauf steht im [Workflow](.github/workflows/churchtools.yml).

## Screenshots für die Dokumentation

Die Aufnahmen in [docs/images](docs/images/) stammen aus einer ausgeblendeten Demo-Extension mit fiktiven Assets. Für neue Aufnahmen verwende eine Demo mit Beispieldaten. Die Fotos für diese Demo wurden mit dem integrierten ImageGen erstellt.

<details>
<summary>Prompts für die Demo-Fotos</summary>

- Studio catalog photo of a fictional teal wireless handheld microphone, unbranded, soft gray background, centered, no writing, horizontal composition
- Studio catalog photo of a fictional compact orange stage LED spotlight, unbranded, soft gray background, centered, no writing, horizontal composition
- Studio catalog photo of a fictional small deep blue portable audio mixer with a few knobs and sliders, unbranded, soft gray background, centered, no writing, horizontal composition

</details>
