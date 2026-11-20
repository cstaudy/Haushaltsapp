# Phase 1 – Recovery-Journal gegen Überschreiben abgesichert (20.11.2026)

## Befund

Der bestehende Journal-V1-Adapter `public-demo/backup-v4-journal.js` verwendete beim Speichern eines offenen Recovery-Journals `IDBObjectStore.put(record, 'pending')`. Ein zweiter Schreibaufruf konnte damit einen noch benötigten Snapshot ersetzen. Das gefährdet die Wiederherstellung des ursprünglichen Zustands bei konkurrierenden oder fehlerhaft aufgerufenen Restore-Abläufen.

## Umsetzung

- `save()` verwendet nun `add(record, 'pending')` statt `put`. Existiert der Schlüssel bereits, muss IndexedDB mit `ConstraintError` ablehnen, ohne den alten Snapshot zu überschreiben.
- Das vorhandene asynchrone Testdouble in `tests/backup-v4-journal.test.cjs` bildet `add` samt Duplicate-Key-Fehler nach.
- Zwei Regressionstests prüfen, dass ein zweiter Save den Original-Snapshot nicht überschreibt und dass erst nach explizitem `clear()` ein neues Journal gespeichert werden kann.

## Test- und Sicherheitsgrenzen

Die Änderungen wurden im bestehenden isolierten Entwicklungszweig in GitHub gespeichert. **Ein tatsächlicher Node- oder Browser-Testlauf der neuen Journaltests wurde noch nicht bestätigt.** Die vorhandenen GitHub-Actions-Workflows meldeten zuvor `failure`, aber die Joblogs waren nicht abrufbar. Der Browser muss insbesondere den echten `ConstraintError` und die Transaktionsabbruchsemantik bestätigen.

Der Schutz gilt ausschließlich für den Journal-Save-Pfad und löst **keine** Mehrtab-Synchronisation, V2-Journalmigration, atomare Cross-Store-Transaktion oder Crash-/iPhone-Abnahme. `main` und Live-App bleiben unverändert, Phase 1 offen.
