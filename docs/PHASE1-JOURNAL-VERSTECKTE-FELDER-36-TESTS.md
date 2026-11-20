# Phase 1 – Journal-V2-Schutz gegen versteckte Felder (20.11.2026)

## Umsetzung

`public-demo/backup-v4-journal-v2.js` (Commit `dd9ffb6e`) weist in verschachtelten Haushalts-Snapshots zusätzlich folgende Strukturen zurück:

- nicht aufzählbare eigene Felder;
- eigene Symbol-Schlüssel;
- Array-Index-Getter (ohne diese auszuführen);
- nicht aufzählbare zusätzliche Array-Felder.

Die Prüfung verwendet `Reflect.ownKeys` und Eigenschaftsdeskriptoren, damit `JSON.stringify` nicht stillschweigend versteckte Snapshot-Inhalte auslässt. Für Arrays ist die nicht aufzählbare Standard-Eigenschaft `length` berücksichtigt.

`tests/backup-v4-journal-v2.test.cjs` (Commit `319bdb62`) ergänzt vier Regressionstests.

## Tatsächlich ausgeführte lokale Tests

Node.js 22.16.0 in `/mnt/data/phase1-check`:

```sh
node --test tests/*.test.cjs
```

**36 Tests bestanden, 0 fehlgeschlagen, 0 übersprungen.** TAP-Protokoll: `/mnt/data/phase1-check/test-results-36.tap`.

Testumfang: Recovery-V2-Komposition, Journal-V2-Schemavalidierung und Startup-Gate; lokal rekonstruierte Dateien, **kein** verifizierter vollständiger Git-Checkout. Keine echte IndexedDB-Transaktions-, CI-, Browser- oder iPhone-Abnahme.

## Offene Aufgaben

Die vollständige Repository-Testsuite einschließlich Journal-Transaktionen, Binär-Staging, Adaptern und Rollback muss direkt aus dem Checkout laufen. Das Startup-Gate ist noch nicht mit allen Schreibpfaden der App verbunden. Keine Änderungen an `main` oder Render; Phase 1 offen, Phase 2 nicht begonnen.
