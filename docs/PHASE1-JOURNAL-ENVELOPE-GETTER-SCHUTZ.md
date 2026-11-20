# Phase 1 – Journal-V2-Envelope ohne Getter-Ausführung prüfen (20.11.2026)

## Befund und Änderung

In `public-demo/backup-v4-journal-v2.js` wurden die äußeren Felder `version`, `status`, `id` und `snapshots` sowie die Snapshot-Felder `household`, `photos`, `documents` zuvor direkt gelesen, nachdem nur die aufzählbaren Schlüssel geprüft worden waren. Eigenschafts-Getter konnten damit während der Validierung ausgeführt werden.

Die neue Funktion `plainFields` kontrolliert den Prototyp, alle eigenen Schlüssel mit `Reflect.ownKeys` sowie deren Deskriptoren. Es werden ausschließlich die vorgesehenen aufzählbaren Datenfelder akzeptiert. Zusätzliche Symbol- und nicht aufzählbare Felder sowie Accessors werden zurückgewiesen. Der Symbol-Schlüssel-Fall wurde im Folgecommit ohne Sortierung von Symbolen korrigiert.

Commits:
- `10bd5032`: Envelope-Deskriptorprüfung
- `1a451488`: Symbol-Schlüssel ohne `sort()` behandeln
- `a79dd6e9`: vier zusätzliche Regressionstests

## Teststatus

**Die vier neuen Tests wurden in dieser Arbeitsrunde noch nicht ausgeführt.** Der zuletzt nachgewiesene lokale Teststand beträgt 36/36 bestanden (Recovery-Komposition, Journal-V2-Schema, Startup-Gate; lokal rekonstruierte Dateien, kein vollständiger Git-Checkout). Nach Hinzufügen der vier Tests sind 40 Tests in diesen drei lokalen Teilbereichen vorgesehen; **40/40 ist ausdrücklich nicht nachgewiesen**.

Die vollständige GitHub-CI-Suite, echte IndexedDB-Transaktionen und Browser-/iPhone-Tests fehlen weiterhin. Die App-Start-Sperre ist noch nicht an sämtliche produktiven Schreibpfade gebunden.

`main` und Render unverändert. Phase 1 offen, Phase 2 nicht begonnen.
