# LohnCheck und Haushaltsapp – Arbeitsnachweis 31.12.2026

## Umgesetzt

- Startseite und Finanzen zeigen oben einen gemeinsamen Produktwechsel. LohnCheck zeigt denselben Wechsel dauerhaft im Kopfbereich; der Wechsel zurück sperrt den privaten Tresor.
- Ein bestätigter LohnCheck-Vergleich kann den gemeldeten Netto-Istbetrag als **privaten Einnahmenentwurf** in die Haushaltsapp übergeben. Datum und Betrag bleiben editierbar. Der Eintrag wird erst durch „Buchung speichern“ gebucht.
- Vor dem Öffnen des Entwurfs prüft die Haushaltsapp im privaten Journal desselben Benutzers auf eine Einnahme mit identischem Betrag im selben Monat. Bei Treffer erscheint eine Bestätigung; kann das Journal nicht gelesen werden, muss das Öffnen des Entwurfs ausdrücklich bestätigt werden.
- Die iPhone-PWA kann im LohnCheck TXT, JPG/PNG sowie PDFs bis 8 MB und zehn Seiten lokal verarbeiten. PDF-Textschichten werden lokal gelesen; gescannte Seiten werden mit lokalem deutschem Tesseract-WASM erkannt. Erkannter Text wird bearbeitbar zur Prüfung angezeigt. Dateien gehen nicht an OCR-Dienste.

## Nachweise

- `node scripts/run-full-regression.cjs`: **1165/1165 PASS**.
- `npm.cmd --prefix mobile run pwa:build`: PASS; aktueller Export mit lokalem SQLite-WASM und lokalen OCR-Assets.
- `node scripts/verify-browser-ocr-runtime.cjs chromium`: PASS für synthetische Kassenbon-Bild-OCR, Lohnzettel-Bild-OCR und gescannte Lohnzettel-PDF-OCR, OCR-Text zur Bearbeitung, LohnCheck-Nettoübergabe als privaten Entwurf, keine automatische Buchung und keine externen Requests.
- `node scripts/verify-browser-ocr-runtime.cjs webkit`: **BLOCKED** vor der App-Ansicht. Die SQLite-WebKit-Initialisierung scheitert mit einer blockierten Blob-Worker-Ressource. Das ist kein Safari-PASS und kein Nachweis auf einem iPhone.
- Signierte Android-Test-APK: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v60.apk`; Paket `app.haushalt.planer.test2`, VersionCode `60`, VersionName `0.1.0-newtest.60`, RSA-3072/v2. Zertifikat SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`. APK-Datei SHA-256 `4027A281C72E56591F116862DDED04577AAF6A24A62DA127A4146C9EAE69D24F`.
- Für den APK-Update-/Datenerhaltstest war kein ADB-Gerät verbunden. Installation auf einem Gerät und Erhalt vorhandener Testbuchungen bleiben **NOT_RUN**.
- Der nächste signierte APK-Build v61 blieb offen. Der erste Lauf meldete massenhaft fehlende Gradle-Transformationscache-Ausgaben. Ein isolierter Gradle-Home-Lauf umging das, scheiterte danach aber beim Löschen zweier Kotlin-Buildordner in `node_modules`. Es wurden keine Dateien manuell gelöscht. Die signierte v60 bleibt das aktuelle verifizierte Artefakt.

## Offene Grenzen

- Keine echte iPhone-/Safari-Geräteabnahme. WebKit erreicht derzeit die App wegen des SQLite-Worker-Starts nicht.
- Keine native Android-OCR-Abnahme an einem Gerät; der vorhandene Android-LohnCheck-Dateipfad unterstützt im Testbuild TXT und Text-PDF, aber keine Bild-OCR. Browser-Bild-/PDF-OCR wurde in Chromium praktisch geprüft.
- Kein Bankzugriff und kein automatischer Bankimport. Die getestete Übergabe stammt aus dem bestätigten, manuell geprüften Lohnzettel-Nettovergleich.
- Keine Änderungen wurden gepusht oder auf Render veröffentlicht. Der Checkout steht auf `main` und enthält bereits viele andere, nicht zu diesem Arbeitspaket gehörende lokale Änderungen. Diese wurden nicht als Paket mitveröffentlicht.

## Nachtrag – Kontoauszug-CSV und erneuter Browsernachweis

- LohnCheck bietet im Tab „Prüfung“ jetzt einen eingeklappten Bereich für Kontoauszug-CSVs. CSV kann lokal als Datei gewählt oder eingefügt werden. Geparst werden Datums-, Betrags- und optionale Buchungstext-Spalten; österreichische Semikolon-/Dezimalkomma-Exporte, CSV-Anführungszeichen, ISO-/AT-Daten und negative Ausgänge werden unterstützt. Eingabe ist auf 1 MB und 2000 Buchungen begrenzt.
- Die Oberfläche zeigt höchstens drei jüngste positive Eingänge. Ein ausgewählter Eingang wird als **privater, editierbarer Entwurf** mit Originalbuchungsdatum und Herkunftsnotiz in die Haushaltsapp übernommen. Der CSV-Import verbucht nichts selbst. Das Journal prüft vor Öffnung des Entwurfs auf eine mögliche gleiche private Einnahme im selben Monat; Buchung erfolgt erst über die reguläre Bestätigung.
- Ein gespeicherter LohnCheck-Netto-Istbetrag wird nur dann als Betragstreffer angezeigt, wenn Monat und Centbetrag übereinstimmen. Fehlt der gespeicherte Vergleich, wird das ausdrücklich angezeigt; ein Zahlungseingang wird nicht automatisch als Gehalt klassifiziert.
- Gezielte Parser-/Übergabetests: **7/7 PASS**. Vollständige Regression: **1165/1165 PASS**. Expo-PWA neu exportiert. Chromium-Gesamtablauf: **PASS**, einschließlich synthetischer Bank-CSV-Dateiauswahl, lokaler Einlesung, Datumserhalt, editierbarer privater Einnahme und fehlender automatischer Buchung; externe Requests: **0**, Browserfehler: **0**.
- Für den CSV-E2E wurde ein erster zu enger Testselektor korrigiert; der zweite Lauf bestand. Die Appfunktion selbst war im ersten Lauf nicht fehlgeschlagen.
- Der aktuelle Git-Checkout bleibt auf `main`, steht 57 Commits hinter `origin/main` und enthält zahlreiche bereits vorhandene projektweite Änderungen. Deshalb erfolgten für dieses Arbeitspaket weder Commit, Push, PR/Merge noch Render-Deployment.
- Die letzte bestätigte APK bleibt v60. v61 wurde wegen Gradle-/Kotlin-Buildverzeichnis-Sperren in `node_modules` nicht erstellt; es wurde nichts manuell gelöscht. Keine native Installation und kein Datenerhalt-Update wurden geprüft. WebKit/Safari bleibt wegen des schon dokumentierten SQLite-Worker-Starts **BLOCKED/NOT_RUN**.

## Nachtrag – kompakte LohnCheck-Navigation

- Acht gleichrangige Reiter wurden zu fünf Hauptbereichen zusammengefasst: **Übersicht**, **Arbeitszeit**, **Plan**, **Lohn** und **Mehr**. Lohn enthält die Unterbereiche Prüfung, Gehalt und Kollektivvertrag; Mehr enthält Archiv und Sicherheit. Die bestehende Zielnavigation aus Monatswegweiser und Aktionen führt weiterhin auf dieselben Unterseiten.
- LohnCheck-Überschriften tragen jetzt eine semantische Accessibility-Rolle. Das verbessert Bildschirmleserbedienung und erlaubt eindeutige UI-Prüfungen.
- Lokaler Expo-PWA-Export: **PASS**. Vollständige Regression: **1165/1165 PASS**. Chromium-Gesamtablauf: **PASS**, einschließlich Lohn → Kollektivvertrag → Prüfung bei 360×780 px ohne überlappende Hauptreiter, lokaler CSV-Dateiauswahl, Lohnzettel-Bild-/PDF-OCR und privater Entwurfsübergabe. Externe Requests: **0**, Browserfehler: **0**.
- Der synthetische Bankeingang wurde anschließend über die reguläre Schaltfläche ausdrücklich gespeichert und erschien danach als gebuchte Einnahme mit Betrag und Herkunft im Haushalts-Startbereich. Ohne diese Bestätigung blieb der Buchungstext zuvor im Journal abwesend. Die Datenbank-Regressionsprüfungen decken Owner-/Scope-Trennung ab; dieser neue Browserabschnitt prüft die Anzeige nach Bestätigung, aber keine vollständige native Smartphone-Abnahme.
