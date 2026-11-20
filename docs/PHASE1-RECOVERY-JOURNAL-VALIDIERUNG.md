# Phase 1 – Recovery-Journal-Struktur vor Rücksetzung prüfen (20.11.2026)

## Befund

`backup-v4-recovery.js` akzeptierte bei `recover()` bereits ein Journal mit Version 1, Status `pending` und drei vorhandenen Snapshot-Schlüsseln. Dabei wurde nicht geprüft, ob die Foto-/Dokument-Snapshots Arrays und der Haushalts-Snapshot vollständig sind. Ein beschädigter Datensatz konnte dadurch den Rücksetzungsprozess beginnen, bevor der Fehler auffiel.

## Umsetzung

Die Validierung `validRecord()` prüft jetzt vor jedem Rollback-Schreibzugriff die vollständigen Pflichtfelder: normales Journal-/Snapshots-Objekt, Version und Status, vorhandene und definierte drei Snapshot-Werte, Arrays für Fotos/Dokumente und ein Haushaltsobjekt mit `data` sowie `archive` als Array. Ein nicht passendes Journal wird mit `Unbekanntes Recovery-Journal` abgelehnt und bleibt zur Diagnose erhalten.

Zwei neue Regressionstests prüfen unvollständige Haushalts-Snapshots und einen ungültigen Foto-Snapshot. Beide verlangen, dass **kein** `replace()` erfolgt und das Journal erhalten bleibt.

## Prüfstatus

Alle 12 Tests aus `tests/backup-v4-recovery.test.cjs` wurden mit einem separat bereitgestellten JavaScript-/V8-Prüf-Harness gegen die gespeicherte GitHub-Version ausgeführt und bestanden (12/12). Dieses Harness emuliert `node:test`, Assertions und `structuredClone` für die rein JSON-artigen Testdaten. **Es ist kein offizieller Node-22-Testlauf und keine echte Browser-/IndexedDB-Ausführung.** Der vollständige isolierte Workflow und der allgemeine Qualitätsworkflow sind weiter nicht als erfolgreich bestätigt.

## Nächste Gates

Vollständigen `node --test tests/backup-v4-*.test.cjs`-Lauf auf Node 22, echte IndexedDB- und Recovery-Browserabläufe, negative Journalfälle, Quota-/Abort-/Multi-Tab- und iPhone-Safari-Abnahme dokumentieren. Phase 1 bleibt offen; kein Merge/Deploy auf `main`.
