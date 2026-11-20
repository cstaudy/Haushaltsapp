# Phase 1 – 51 lokale Tests mit Binär-Staging-Store (20.11.2026)

## Neuer Testumfang

Die aktuellen GitHub-Dateien `public-demo/backup-v4-binary-staging-store.js` und `tests/backup-v4-binary-staging-store.test.cjs` wurden abgerufen und als lokale Kopien mit Node.js 22.16.0 ausgeführt. Die sieben bestehenden Tests prüfen:

- Commit, Read und Remove mit abgeschlossener Transaktion;
- Ablehnung doppelter Staging-IDs;
- QuotaExceededError ohne persistierten Datensatz;
- Abbruch einer Transaktion;
- blockierten Datenbank-Open und Schließen eines verspätet geöffneten Handles;
- fehlende IndexedDB;
- synchrone Exception beim Öffnen.

```sh
cd /mnt/data/phase1-check
node --test tests/*.test.cjs
```

**51 Tests bestanden, 0 fehlgeschlagen, 0 übersprungen.** Protokoll: `/mnt/data/phase1-check/test-results-51.tap`.

SHA-256 der beiden lokal geprüften Staging-Store-Dateien:
- Modul: `638c18ee69b27e1ad5f4888c9a030d5f3e0112a08378acaa6797c2ae6dab5302`
- Tests: `c3df9d8bfd665b2ef40e344d7ca527ea6b156ae8bd9651d6ec1ba4dad0980d17`

## Aussagegrenzen

Die lokale Ausführung umfasst fünf Modul-/Testgruppen: Recovery-Komposition, Journal-V2-Schema, Journal-V2-Transaktionen, Startup-Gate und Binär-Staging-Store. Das ist **kein verifizierter vollständiger Git-Checkout**. Die IndexedDB-Transaktionen wurden mit Testdoubles simuliert, nicht in einem echten Browser ausgeführt. Die vollständigen Manifest-/Binär-Staging-/Rollback-/Adaptertests und Browser-/iPhone-Tests fehlen weiterhin. Ein CI-Status wurde nicht bestätigt.

Keine Änderungen an `main` oder Render. Phase 1 offen, Phase 2 nicht begonnen.
