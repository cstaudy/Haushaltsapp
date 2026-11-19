# Phase 1 – IndexedDB-Recovery-Journal-Adapter (19.11.2026)

## Implementiert

- `public-demo/backup-v4-journal.js`: isolierter IndexedDB-Adapter mit `create({indexedDB,dbName})` und `read/save/clear`. Eigene DB `haushaltsapp-demo-restore-journal-v1`, Store `journal`, Schlüssel `pending`.
- `tests/backup-v4-journal.test.cjs`: sechs Node-Testfälle mit asynchroner **IndexedDB-Attrappe**, darunter Wiederlesen durch eine zweite Adapterinstanz, Löschen, Schreibfehler und ungültiges Journal.
- Commits `8e46a6e4` und `1c3ad7f5`.

## Garantien und Grenzen

Der Adapter bestätigt `save()` und `clear()` erst nach `transaction.oncomplete`; ein bloßes `request.onsuccess` genügt nicht. Das ist die richtige IndexedDB-Transaktionsgrenze, **keine** Garantie für physisches fsync oder Verhalten nach Stromverlust.

**Noch nicht ausgeführt:** Die sechs neuen Tests sind auf GitHub gespeichert, aber für diesen Schritt wurde kein Testlauf durchgeführt. Die Attrappe ersetzt zudem keinen realen IndexedDB-Browsertest.

**Nicht integriert:** Der Adapter wird nicht in `index.html` geladen; weder echte Restore-Schreibadapter noch ein Wiederanlauf beim App-Start sind vorhanden. Es wurden keine Browserdaten verändert und nichts deployed.

**Sicherheits- und Robustheitslücken:**
- Journal enthält unverschlüsselte Snapshots; keine Freigabe für echte Finanzdaten.
- Die Größenprüfung ist eine Näherung via `JSON.stringify`, keine vollständige Blob-/Quota-Kontrolle.
- Keine tabübergreifende Sperre. Zwei Tabs könnten sich gegenseitig überschreiben.
- Kein Integritäts-/Manipulationsschutz des Journals.
- Die Snapshot-Formate der realen IndexedDB-Stores und von localStorage sind noch nicht eingebunden.
- Kein Safari-/iPhone-/Reload-/Prozessabbruch-Test.

## Nächster Schritt

1. Node-Testdatei aus dem committed GitHub-Stand tatsächlich ausführen; eventuelle Fehler korrigieren.
2. Einen Browser-Test mit echter IndexedDB (Testprofil, nur erfundene Daten) erstellen: Journal speichern, Seite neu laden, Journal wieder lesen, Recovery simulieren.
3. `QuotaExceededError`, `blocked`, Transaktionsabbruch und parallele Tabs prüfen.
4. Erst danach echte Speicheradapter und UI-Anbindung planen.
