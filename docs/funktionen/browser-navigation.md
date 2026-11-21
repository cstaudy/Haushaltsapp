# Browserstruktur und Navigation

**Vorhanden:** `public-demo/` ist die statische Browser-Demo. `docs/browser-test/` und `docs/demo/` sind zusätzliche Browser-Testoberflächen mit eigenen Assets; `mobile/App.js` ist die eigentliche Expo-App-Navigation. Sie sind nicht dieselbe Datenbank oder dieselbe Oberfläche.

**Prüfen:** Routen, Menü-/Tab-Namen, Rücknavigation, private/gemeinsame Ansichten, Offline-Verhalten, Barrierefreiheit und Gerätebreiten. Bevor Browseroberflächen entfernt oder zusammengeführt werden, prüfen, ob GitHub Pages/Render auf ihre Verzeichnisse zeigen. Keine Demo als vollständige App-Abnahme darstellen.

## Haushaltswechsel und Navigation (21.11.2026)

- `mobile/App.js`: `changeHousehold(next)` blockiert den Wechsel bei aktiven Finanz-/Belegschreibvorgängen und entwertet laufende Speicher- und Berichtsaudits.
- Neu: Zusätzliche Konto-, Budget-, Kredit-, Sparziel-, Händler-, Beleg- und Sprachvorschau-Formulare werden beim Wechsel zurückgesetzt. Navigation kehrt auf **Start** zurück, bevor der neue Haushalt gesetzt wird.
- `mobile/scripts/householdNavigationReset.test.mjs` enthält statische Regressionstests für diese Schutzgrenzen; `cd mobile && npm run test:household-navigation` umfasst auch den Beleg-Übergabetest.
- **Prüfstand:** 15/15 geprüfte Reset-Marker im aktuellen GitHub-Quellcode vorhanden; kein vollständiger `node --test`-Lauf, kein Expo-/Gerätetest. Das beweist noch keine vollständige Datenisolierung bei allen asynchronen Zuständen.
- **Offen:** simulierte schnelle Wechsel A→B→A, asynchrone Such-/Berichtsergebnisse, wieder geöffnete Seiten, Offline-Cache, native Navigation und zwei Benutzerkonten auf Geräten testen. Lokale Haushaltsauswahl ist **keine** serverseitige Berechtigungsprüfung.
