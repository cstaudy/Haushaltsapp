# Phase 1 – Startup-Gate gegen veraltete Recovery-Ergebnisse abgesichert (20.11.2026)

## Gefundener Fehler

Der isolierte Startup-Gate-Baustein konnte nach `block()` durch einen bereits laufenden erfolgreichen `recover()`-Aufruf wieder auf `ready` gesetzt werden. Außerdem konnte ein alter fehlgeschlagener Aufruf eine neuere erfolgreiche Startprüfung überschreiben.

## Korrektur

`public-demo/backup-v4-startup-gate.js` (Commit `170c8683`) verwendet eine monoton steigende Generation pro Startprüfung. `block()` invalidiert die bisherige Generation. Veraltete Erfolgsergebnisse werden als abgebrochen zurückgewiesen; veraltete Fehler verändern den aktuellen Status nicht. Ein vor dem Start der eigentlichen Recovery invalidierter Aufruf führt diese nicht mehr aus.

`tests/backup-v4-startup-gate.test.cjs` (Commit `7a40e227`) ergänzt drei Regressionstests für diese Rennen.

## Tatsächlich ausgeführter lokaler Testlauf

Node.js 22.16.0 in `/mnt/data/phase1-check`:

```sh
node --test tests/*.test.cjs
```

**29 Tests bestanden, 0 fehlgeschlagen, 0 übersprungen.** Protokoll: `/mnt/data/phase1-check/test-results-29.tap`.

SHA-256 der lokal ausgeführten aktualisierten Startup-Gate-Kopien:
- Modul: `7079683ffff6bb55ac189b6100bc8692fa4264ca8923392ddb30dfe9134880db`
- Tests: `e04f63d696923e82746c01018a1a2e644a70e21394122d7f8c2c06feb11c5348`

## Grenzen

Die Ausführung nutzt die lokal rekonstruierten drei Modul-/Testpaare, **nicht** einen verifizierten vollständigen Git-Checkout. Keine GitHub-Actions-Abnahme, keine echten IndexedDB-Transaktionen, keine vollständige Browser-/iPhone-Abnahme. Die Startup-Sperre ist weiterhin **nicht** mit sämtlichen vorhandenen Schreibpfaden von `index.html` verbunden.

`main` und Render unverändert; Phase 1 nicht abgenommen, Phase 2 nicht gestartet.
