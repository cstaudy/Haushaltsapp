# Phase 1 – Recovery-Parallelität und Journal-Schemavalidierung (20.11.2026)

## Änderungen

- `public-demo/backup-v4-recovery-composition.js` (`6aa4c94c`, `9bed8d73`) serialisiert `recover()` und `restore()` auf Kompositionsebene. Eine laufende Operation blockiert weitere Aufrufe. Restore bleibt vor erfolgreicher Startprüfung synchron gesperrt; bei fehlgeschlagenem Restore wird die Operationssperre wieder freigegeben.
- `tests/backup-v4-recovery-composition.test.cjs` (`702fe16a`) erweitert um drei Parallelitäts- und Retry-Tests.
- `public-demo/backup-v4-journal-v2.js` (`1ff3527b`) weist nun Array-Lücken, zusätzliche aufzählbare Array-Eigenschaften und Accessor-Eigenschaften zurück. Der JSON-Snapshot-Validator akzeptiert weiterhin nur unterstützte serialisierbare Daten.
- `tests/backup-v4-journal-v2.test.cjs` (`770320d4`) erweitert um vier Tests für undefined, Sparse Arrays, zusätzliche Array-Felder und Getter.

## Einschränkungen

**Sieben neue Tests sind angelegt, aber nicht ausgeführt.** Die Serialisierung betrifft nur die Instanz der V2-Komposition; Web Locks schützen gesondert vor anderen Tabs. Die bestehende Benutzeroberfläche ist noch nicht mit der Komposition verbunden. Die Browser-Startup-Sperre vor allen vorhandenen Datenmutationen fehlt. Der Journalvalidator ist keine allgemeine kanonische JSON-Signatur oder Verschlüsselung.

Die nächsten notwendigen Schritte sind eine tatsächlich ausgeführte Node-Testsuite, echte IndexedDB-/Browserintegration, Fehler- und Multi-Tab-Tests sowie eine iPhone-Abnahme.

**Kein Eingriff in `main` oder Render. Phase 1 noch nicht abgenommen; Phase 2 nicht begonnen.**
