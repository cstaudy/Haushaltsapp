# OCR-Abnahme – 07.01.2027

## Änderung

Bei einem im normalen Ablauf nicht sicher erkannten Endbetrag prüft die Web-App drei Zuschnitte des lokalen Originalbilds: einen breiten Normalzuschnitt, einen engeren Normalzuschnitt und einen breiten Kontrastzuschnitt. Die App übernimmt den Wert nur, wenn mindestens zwei Zuschnitte denselben positiven Centbetrag mit mindestens 90 % Konfidenz liefern und kein anderer hochkonfidenter OCR-Pass widerspricht. Es erfolgt keine automatische Buchung; der Entwurf bleibt editierbar und bestätigungspflichtig.

## Nachweise

- 100 unterschiedliche synthetisch gezeichnete österreichische Belegbilder, über die tatsächliche Expo-PWA in Chromium hochgeladen und lokal mit Tesseract.js/WebAssembly verarbeitet.
- Händler: **100/100 (100 %)**.
- Datum: **100/100 (100 %)**.
- Gesamtbetrag: **98/100 (98 %)**.
- Falsche Betragsvorschläge: **0**. Nicht erkannte Beträge: **2**. OCR-Abbrüche: **0**. Bearbeitbare Entwürfe: **100**. Automatische Buchungen: **0**.
- Der vollständige Lauf bestand mit `PASS`; die Gesamtregression bestand mit **1303/1303**.
- Expo-PWA-Export `03617c1a2e7e108f`.
- Vollständige maschinenlesbare Messung: `docs/ui-screenshots/receipt-ocr-image-benchmark-v72-candidate-2027-01-07.json`.
- APK v72 wurde aus denselben geprüften App-Quellen erstellt und signiert; Paket `app.haushalt.planer.test2`, VersionCode 72, RSA-3072/V2. SHA-256 `5229C9A8063846B3F99A0686D1FD843FD492929A9F0A79F1BBC4017918935D14`. Das APK liegt außerhalb des Repositories im Smartphone-Testordner.

## Grenzen

Die Bilder sind synthetisch und belegen keine allgemeine Erkennungsqualität auf echten Kassenbons. Echte Kameraaufnahme, physische Android-Installation/Update mit Datenerhalt und iPhone-Safari bleiben `NOT_RUN`; beim Lauf war kein Android-Gerät oder Emulator verbunden.

## Worktree

- Pfad: `C:\HAOCR72`
- Branch: `integration/complete-haushaltsapp-consolidation`
- Zweck: geprüfte OCR-Änderung isoliert sichern, ohne die weiteren Änderungen der lokalen `main`-Arbeitskopie zu vermischen.
