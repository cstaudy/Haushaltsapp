# Phase 1 – Journal-Clear-Fehler und konkurrierende Recovery (20.11.2026)

## Ergänzte Tests

In `tests/backup-v4-recovery.test.cjs` wurden zwei zusätzliche Regressionstests ergänzt:

- **Journal-Clear-Fehler nach erfolgreichem Schreiben:** Der Restore darf den Fehler nicht als Erfolg melden. Die alten Snapshots werden zurückgesetzt, das offene Journal bleibt erhalten, und ein erneuter Restore wird blockiert.
- **Gleichzeitige Vorgänge innerhalb einer JavaScript-Instanz:** Während `restore()` in der asynchronen Backup-Prüfung wartet, wird `recover()` mit `Recovery-Vorgang läuft bereits` abgewiesen. Nach Freigabe kann der Restore regulär abschließen.

Alle **16/16** Tests der Recovery-Testdatei wurden gegen die GitHub-Version in einem separaten JavaScript-/V8-Harness ausgeführt und bestanden. Das Harness simuliert `node:test`, Assertions und `structuredClone` mit JSON-Testwerten.

## Grenzen

Kein offizieller Node-22-Testlauf, kein echter Browser-/IndexedDB-Test, keine GitHub-Actions-Freigabe. Der Modul-Lock `busy` wirkt **nur innerhalb einer JavaScript-Instanz** und ersetzt keine tabübergreifende Web-Locks-/Transaktionskoordination. Auch ein erfolgreicher IndexedDB-`oncomplete`-Callback beweist keine Stromausfall-Durability. Die Multi-Tab- und Crash-Abnahme bleiben ausdrücklich offen.

`main` und Render unverändert; Phase 1 offen, Phase 2 gesperrt.
