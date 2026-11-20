# Phase 1 – Recovery-Journal-Browsertest vorbereitet (20.11.2026)

## Hintergrund

Der Journal-Adapter nutzt seit dem vorigen Sicherheitsfix `IDBObjectStore.add()` statt `put()`, damit ein bestehendes `pending`-Journal nicht überschrieben werden kann. Die bestehenden Node-Tests verwenden eine IndexedDB-Simulation. Deshalb wurde zusätzlich ein Test mit echter Browser-IndexedDB vorbereitet.

## Neue Dateien

- `public-demo/tests/backup-v4-journal-manual.html` lädt das echte Journal-Modul, verwendet aber ausschließlich `haushaltsapp-phase1-journal-browser-test-v1` und synthetische Snapshot-Daten.
- `tests/backup-v4-journal-browser-page.test.cjs` prüft getrennten Datenbanknamen, Modulverweis, JavaScript-Syntax, sechs Testschaltflächen und die Überprüfung des Originals nach einem fehlgeschlagenen doppelten Save.

## Manuelle Abnahme

Im vollständigen Entwicklungscheckout lokal `python3 -m http.server 8765` ausführen und `http://localhost:8765/public-demo/tests/backup-v4-journal-manual.html` öffnen.

Reihenfolge: (1) Journal speichern, (2) Seite neu laden, (3) Journal prüfen, (4) Überschreiben abweisen, (5) Journal löschen, (6) Wiederverwendung prüfen. Den Browser und seine Version, die tatsächlichen Resultate sowie mögliche Fehler dokumentieren. Für den `ConstraintError` muss der alte Snapshot nach dem abgebrochenen Schreibversuch unverändert vorhanden sein.

## Nachweise und Grenzen

Die beiden neuen Dateien wurden auf GitHub gespeichert; ihre JavaScript-Syntax und die statischen Testbedingungen wurden separat vorgeprüft. **Es wurde kein echter Browser-Test und kein vollständiger Node-/CI-Lauf bestätigt.** Die vorherigen GitHub-Actions-Runs meldeten `failure` ohne abrufbare Logs. Die Testseite führt keinen echten App-Restore durch und prüft keine Crash-, Quota-, Multi-Tab-, iPhone- oder Journal-V2-Migration.

`main` und Render bleiben unverändert; Phase 1 offen.
