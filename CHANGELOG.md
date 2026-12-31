# Changelog

## 1.2.3

- Das interne Feld `purchaseDate` wurde passend zur Beschriftung „Im Bestand seit“ in `inStockSince` umbenannt. Bestehende Datensätze mit `purchaseDate` werden beim Laden weiterhin unterstützt und beim Speichern automatisch übernommen.

## 1.2.2

- In der Demo lassen sich die Formulare für Assets, Standorte und Labels ausprobieren. Beim Speichern erscheint ein Hinweis, und die Beispieldaten bleiben unverändert.

## 1.2.1

- Die öffentliche Demo verwendet Lato und eine eigene Navigationsleiste. Alle zwölf fiktiven Assets haben jetzt freigestellte Produktbilder.
- Das GitHub-Projekt und die Anleitungen verlinken die interaktive Demo.

## 1.2.0

- Die interaktive Inventar-Demo auf GitHub Pages zeigt zwölf fiktive Assets, sechs Standorte und sechs KI-generierte Produktbilder. Suche, Filter, Export und Etikettendruck sind ohne Anmeldung verfügbar.
- Die Demo zeigt einen Hinweis zum schreibgeschützten Modus und wird bei Änderungen auf `main` automatisch aktualisiert.

## 1.1.2

- Die Etikettenauswahl zeigt Maß, Stückzahl und Raster direkt an und verzichtet auf unvollständige Artikelnummern-Listen; das Benutzerhandbuch erklärt Vorlagencodes und Bogengeometrie ausführlicher.

## 1.1.1

- Die Vorlage Avery Zweckform 3657 führt zusätzlich die kompatiblen Artikelnummern `4780` und `6126`.

## 1.1.0

- Etikettenformate führen jetzt Hersteller, Vorlagencode und kompatible Artikelnummern mit und zeigen Maß, Stückzahl und kompatible Nummern direkt in der Auswahl.
- Die Dokumentation ergänzt Hinweise zu kompatiblen Etikettenbögen, Speicherlimits und empfohlenen Bestandsgrößen.

## 1.0.3

- Beim Seitenwechsel und beim Sprung nach oben scrollt die Ansicht sofort zur Zielposition.
- Die Benutzeranleitung zeigt die Inventarverwaltung anhand fiktiver Assets und enthält Screenshots für die wichtigsten Abläufe.
- Die Anleitung zum QR-Scannen zeigt den geöffneten Scanner mit einer simulierten Kameravorschau.
- Die Installation und das Mitentwickeln sind in eigenen Anleitungen beschrieben.
- GitHub-Releases übernehmen ihre Versionshinweise automatisch aus diesem Changelog.
- Die Installationsanleitung erklärt das automatische Deployment aus einem eigenen Fork und den lokalen Paketbau ohne GitHub Actions.
