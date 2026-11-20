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

## Ergänzung: Getrennte JavaScript-Kontexte (20.11.2026)

Ein zusätzlicher Regressionstest lädt `backup-v4-recovery.js` über `node:vm` zweimal in getrennte Kontexte. Der erste Koordinator hält während einer pausierten Restore-Inspektion einen gemeinsamen simulierten Web Lock; der zweite Koordinator versucht mit eigenem Lock-Adapter `recover()` und muss **vor dem Journalzugriff** wegen des belegten Locks scheitern. Nach Freigabe schließt die erste Wiederherstellung erfolgreich ab. Damit ist die Sperrprüfung nicht bloß ein Effekt der modul-lokalen `busy`-Variable.

**7/7 Integrationstests** im separaten JavaScript-/V8-Harness bestanden. Der Harness ersetzt für diesen Lauf `node:vm` durch eine JavaScript-Ausführung mit eigenem Modulobjekt; der tatsächliche `node:vm`-Pfad wurde damit **noch nicht unter Node 22 ausgeführt**. Der Testcode nutzt in GitHub Actions das echte `node:vm`. Keine echte Browser-/IndexedDB-/Zwei-Tab-Abnahme.

GitHub Actions für Stand `5b7f29c2a984caf5a6d795ab36114b63af2f61b6`: isolierter Workflow `44715525299` und Projektqualität `44715525362` beide fehlgeschlagen. Der isolierte Lauf meldet keine Diagnose-Artefakte (`artifacts: []`); Jobdaten weiterhin ohne Steps/Logs. **Kein belegter Fehlergrund.**

## Nachtrag: tatsächlicher lokaler Node-22-Lauf (20.11.2026)

Die drei auf dem Branch vorhandenen Dateien `public-demo/backup-v4-lock.js`, `public-demo/backup-v4-recovery.js` und `tests/backup-v4-lock-recovery-integration.test.cjs` wurden aus den aktuellen GitHub-Dateiinhalten in einer separaten lokalen Arbeitsumgebung rekonstruiert und mit **Node v22.16.0** ausgeführt:

`node --test tests/backup-v4-lock-recovery-integration.test.cjs`

**Ergebnis: 7 Tests, 7 bestanden, 0 fehlgeschlagen, Dauer ca. 147 ms.** Dabei wurde das tatsächliche Node-Testframework und `node:vm` verwendet; der zuvor nur im JS-Harness geprüfte getrennte-Kontexte-Test ist somit nun auch unter Node 22 bestanden. Dies ist ein lokaler Lauf aus rekonstruierten Dateien, **kein GitHub-Actions-Lauf und keine komplette Testsuite**. Web Locks sind in diesen Tests simuliert, keine echten Browser-Tabs oder IndexedDB.

Offen: offizieller CI-Lauf, komplette Node-22-Suite, Chromium-Zwei-Tab-Test und IndexedDB-Crash-Recovery. Keine Phase-1-Freigabe.
