<div align="center">
  <img src=".github/assets/logo.png" alt="" width="96" height="96">
  <h1>ChurchTools Inventar</h1>
  <p>Assets und Standorte direkt in ChurchTools verwalten.</p>
</div>

![Inventarübersicht in ChurchTools mit Menüleiste, Standortbaum, Filtern und Asset-Karten](.github/assets/inventory-overview.png)

## Funktionen

- Assets mit Fotos, Beschreibungen, Links und Labels erfassen. Stückzahlen und Status lassen sich je Standort verwalten.
- Standorte hierarchisch organisieren und das Inventar als Karten oder Tabelle durchsuchen, filtern und sortieren.
- Den gesamten Bestand oder die Assets einer Standort- oder Labelseite als CSV oder JSON exportieren. Der JSON-Export enthält Dateimetadaten. Separat gespeicherte Bilddaten sind darin ausgeschlossen.
- QR-Etiketten für Assets und Standorte drucken. Die QR-Codes führen auf die jeweilige ChurchTools-Instanz und verwenden die Asset-ID im Direktlink.

## Installation in ChurchTools

1. **Freischaltung anfragen.** Eigene Erweiterungen werden von ChurchTools pro Instanz freigeschaltet. Eine weisungsbefugte Person sendet die Anfrage von der in ChurchTools hinterlegten E-Mail-Adresse an [extensions@churchtools.de](mailto:extensions@churchtools.de). Gib die URL eurer Instanz an und bestätige in der Mail, dass ChurchTools eigene Erweiterungen für sie freischalten darf.
2. **Installationspaket herunterladen.** Verwende das ZIP `churchtools-inventory-extension-v<version>.zip` aus den [GitHub Releases](https://github.com/Christen-am-Gueterplatz/churchtools-inventory-extension/releases). Der Download erfordert derzeit Zugriff auf das private Repository. Für Pilotinstallationen kann das ZIP direkt weitergegeben werden.
3. **Erweiterung anlegen.** Eine Person mit der Berechtigung **Erweiterungen verwalten** legt in ChurchTools das Modul mit dem Namen **Inventar** und dem Kürzel **`inventar`** an. Aktiviere **Im Menü anzeigen** und lade das ZIP unverändert hoch. Das Release-Paket ist auf den Pfad `/ccm/inventar/` ausgelegt.
4. **Datenkategorien einrichten und Rechte vergeben.** Öffne Inventar erstmals mit einem Konto, das Datenkategorien anlegen darf. Gib den gewünschten Rollen anschließend Zugriff auf das Modul und die Datenkategorien. Vergib Schreib- und Löschrechte entsprechend der Rolle. Für Fotos werden Leserechte auf die Dateimetadaten und Foto-Daten benötigt. Vergib für **Foto-Vorschaubilder** dieselben Datenrechte wie für **Foto-Daten**.

Für ein **Update** lädst du das neue ZIP in dasselbe Modul hoch. Inventardaten und Berechtigungen bleiben an der bestehenden Modul-ID.

## QR-Etiketten

Unter **Etiketten drucken** kannst du ein Bogenformat wählen und die Stückzahlen, Startposition und Druckversatz einstellen. Beim Einstieg über eine Standortseite ist deren Teilbaum vorausgewählt. Eine Vorschau zeigt die Verteilung auf die Bögen.

Drucke das PDF einseitig auf A4 in **tatsächlicher Größe (100 %)**. Ein Probedruck mit Schnittlinien auf Normalpapier hilft beim Abgleich mit dem Etikettenbogen. Wenn sich die Asset-ID oder der URL-Pfad ändert, müssen betroffene QR-Etiketten neu gedruckt werden.

## Entwicklung

Für die lokale Entwicklung werden Node.js 24 und die in [package.json](package.json) angegebene pnpm-Version verwendet. Für das Paketieren wird zusätzlich Python 3 benötigt.

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

Der Entwicklungsserver läuft unter [localhost:5173/ccm/inventar/](http://localhost:5173/ccm/inventar/). Die Extension verwendet die API und die Berechtigungen der ChurchTools-Instanz, in die sie eingebettet ist.

- `pnpm run lint` prüft die Code-Regeln.
- `pnpm run check` prüft Svelte und TypeScript.
- `pnpm test` führt die Unit-Tests aus.
- `pnpm run package` erzeugt das Installations-ZIP unter `releases/`.

Der [GitHub-Actions-Workflow](.github/workflows/churchtools.yml) prüft und paketiert Änderungen und veröffentlicht auf `main` das ZIP als Release. Für den automatischen Upload werden die HTTPS-Adresse der Zielinstanz als Repository-Variable `CT_BASE_URL` und ein Login-Token mit den nötigen Erweiterungsrechten als Secret `CT_LOGIN_TOKEN` hinterlegt. Bei einer Bestandsinstallation mit abweichendem Kürzel kann die Variable `CT_MODULE_SHORTY` für das Deployment gesetzt werden. Das allgemeine Release-ZIP verwendet weiterhin `inventar`.

## Lizenz

Der Quellcode steht unter der [MIT-Lizenz](LICENSE). Das Installationspaket enthält auch die Lizenzhinweise der mitgelieferten Abhängigkeiten.
