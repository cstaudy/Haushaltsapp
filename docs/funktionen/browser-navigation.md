# Browserstruktur und Navigation

**Vorhanden:** `public-demo/` ist die statische Browser-Demo. `docs/browser-test/` und `docs/demo/` sind zusätzliche Browser-Testoberflächen mit eigenen Assets; `mobile/App.js` ist die eigentliche Expo-App-Navigation. Sie sind nicht dieselbe Datenbank oder dieselbe Oberfläche.

**Prüfen:** Routen, Menü-/Tab-Namen, Rücknavigation, private/gemeinsame Ansichten, Offline-Verhalten, Barrierefreiheit und Gerätebreiten. Bevor Browseroberflächen entfernt oder zusammengeführt werden, prüfen, ob GitHub Pages/Render auf ihre Verzeichnisse zeigen. Keine Demo als vollständige App-Abnahme darstellen.

## Haushaltswechsel und Navigation (21.11.2026)

- `mobile/App.js`: `changeHousehold(next)` blockiert den Wechsel bei aktiven Finanz-/Belegschreibvorgängen und entwertet laufende Speicher- und Berichtsaudits.
- Neu: Zusätzliche Konto-, Budget-, Kredit-, Sparziel-, Händler-, Beleg- und Sprachvorschau-Formulare werden beim Wechsel zurückgesetzt. Navigation kehrt auf **Start** zurück, bevor der neue Haushalt gesetzt wird.
- `mobile/scripts/householdNavigationReset.test.mjs` enthält statische Regressionstests für diese Schutzgrenzen; `cd mobile && npm run test:household-navigation` umfasst auch den Beleg-Übergabetest.
- **Prüfstand:** 15/15 geprüfte Reset-Marker im aktuellen GitHub-Quellcode vorhanden; kein vollständiger `node --test`-Lauf, kein Expo-/Gerätetest. Das beweist noch keine vollständige Datenisolierung bei allen asynchronen Zuständen.
- **Offen:** simulierte schnelle Wechsel A→B→A, asynchrone Such-/Berichtsergebnisse, wieder geöffnete Seiten, Offline-Cache, native Navigation und zwei Benutzerkonten auf Geräten testen. Lokale Haushaltsauswahl ist **keine** serverseitige Berechtigungsprüfung.

## Asynchrone Haushaltswechsel A → B → A (21.11.2026)

- `mobile/App.js`: Händlersuche hängt jetzt ausdrücklich von `household` ab und verwendet zusätzlich eine Generation-ID. Bei jedem Haushaltswechsel wird die Generation sofort erhöht; verspätete Ergebnisse und Fehler der alten Suche werden ignoriert.
- Dokumentöffnung prüft nach asynchroner Datei-/Hashprüfung erneut die Berichts-/Haushaltsgeneration, **bevor** Vorschau oder systemseitiges Teilen aufgerufen wird. Veraltete Fehlermeldungen werden verworfen.
- `mobile/scripts/householdAsyncIsolation.test.mjs` ergänzt die vorhandenen Navigations-Regressionstests; `cd mobile && npm run test:household-navigation`.
- **Prüfstatus:** 8/8 isolierte Quellcodeprüfungen der neuen Schutzstellen bestanden. Die vollständigen Node-, SQLite-, Expo- und A→B→A-Gerätetests wurden **nicht** ausgeführt. Es handelt sich noch nicht um einen Nachweis vollständiger Race-Freiheit oder serverseitiger Zugriffskontrolle.
- **Offen:** künstlich verzögerte SQLite-/Dateisystemantworten, PDF-Teilen während Kontextwechsel, mehrfacher schneller Seitenwechsel, Server-Sessionwiderruf und Cache-Isolation auf zwei Geräten.

## Verzögerte Antworten – ausführbarer A→B→A-Test (21.11.2026)

- `mobile/src/householdAsyncReadGate.mjs` stellt einen gemeinsamen schreibfreien Read-Commit-Guard bereit: Generation **und** Haushalts-ID müssen beim Übernehmen einer Antwort übereinstimmen. `mobile/App.js` verwendet ihn für alle `refresh()`-Setter (Bericht, Konten, Buchungen, Dokumente usw.).
- `mobile/src/householdAsyncReadGate.test.mjs` enthält echte verzögerte Promises für A→B→A und B→A, dazu ungültige Tokens und fehlende Callback-/Haushaltsdaten. In `npm run test:household-navigation` eingebunden.
- **Tatsächlich ausgeführt:** 6/6 isolierte V8-Laufzeitprüfungen am aktuellen GitHub-Modul, darunter eine absichtlich verspätete A-Antwort, bestanden. **Nicht ausgeführt:** komplette `node --test`-Suite, echte SQLite-Abfragen, Expo, iOS/Android oder Backend-Sessiontests. Die Promise-Tests simulieren die Datenbanklatenz; sie ersetzen keinen Gerätetest.
- **Weiter offen:** zeitverzögerte reale SQLite-Abfragen, Wechsel bei Dokumentfreigabe und Fehlerpfaden, verifizierter Offline-Cache und widerrufene gemeinsame Mitgliedschaften.
