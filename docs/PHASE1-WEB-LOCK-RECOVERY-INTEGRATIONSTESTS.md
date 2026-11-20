# Phase 1 – Web-Locks-/Recovery-Integrationstests erweitert (20.11.2026)

## Befund und Änderung

Die bereits vorhandene Datei `tests/backup-v4-lock-recovery-integration.test.cjs` prüfte bislang den Web-Locks-Adapter hauptsächlich als äußere Hülle (`lock.run(()=>restore(...))`). Das bewies nicht, dass der neue optionale `lock`-Parameter in `BackupV4Recovery.restore()` und `recover()` korrekt eingebunden ist.

Die vier vorhandenen Integrationstests wurden daher auf direkte Aufrufe mit `lock:x.a` bzw. `lock:x.b` umgestellt. Zwei zusätzliche Tests prüfen:

1. Ein zweiter, gesperrter Tab darf weder die Backup-Inspektion ausführen noch das Journal lesen.
2. Eine unterbrochene Wiederherstellung bleibt bei gesperrtem zweiten Tab unverändert; nach Freigabe der Sperre kann der zweite Tab die alten Snapshots wiederherstellen und das Journal löschen.

## Prüfergebnis

**6/6 Integrationstests bestanden**, ausgeführt gegen die gespeicherten GitHub-Module `backup-v4-recovery.js` und `backup-v4-lock.js` in einem separaten JavaScript-/V8-Prüf-Harness. Die Testdatei verwendet einen simulierten gemeinsamen Web-Locks-Dienst und simulierte Datenspeicher. **Dies ist kein offizieller Node-22-Lauf und kein echter Browser-/IndexedDB-/Multi-Tab-Nachweis.**

## Offene Punkte

Reale Zwei-Tab-Browserausführung, echte IndexedDB-/Crash-Abnahme, Node-22-Gesamtsuite und die ungeklärten GitHub-Actions-Fehler bleiben offen. Die produktive App übergibt noch keinen verbindlichen Lock. Phase 1 bleibt offen; kein Merge und kein Deploy.
