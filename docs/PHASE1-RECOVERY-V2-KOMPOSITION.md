# Phase 1 – Kontrollierte Recovery-V2-Komposition (20.11.2026)

## Implementierung

`public-demo/backup-v4-recovery-composition.js` (Commits `bc8c94b0`, `76d34d98`) stellt einen expliziten, isolierten Einstiegspunkt für die V2-Recovery bereit. Er injiziert die realen Foto-, Dokument- und Haushaltsadapter, Dokumentenbrücke, SHA-256-Manifest, IndexedDB-Staging-Store, V2-Journal, Web Locks und den Recovery-Koordinator.

Der Aufruf von `create()` bindet keine Eventhandler in `index.html` und führt noch keine Speicheroperation aus. Das erste `restore()` ist bis zum erfolgreichen `recover()` gesperrt. Ein Fehler in `recover()` belässt die Sperre.

`tests/backup-v4-recovery-composition.test.cjs` (Commit `6bc03320`) enthält vier Tests: unvollständige Abhängigkeiten, vollständige Verkabelung, Sperre vor Start-Recovery, Sperre nach fehlgeschlagener Start-Recovery.

## Grenzen und nächste Schritte

**Die Tests wurden noch nicht ausgeführt.** Für den aktuellen Commit ergab die GitHub-Abfrage nach zugehörigen Workflow-Läufen eine leere Liste; diese Abfrage erfasst möglicherweise nicht alle Push-Workflows und ist daher kein belastbarer Nachweis, dass CI nie gelaufen ist.

Die Komposition ist ausdrücklich noch nicht in `index.html` aktiviert. Für eine echte Browserintegration muss die Start-Recovery außerdem vor **allen** Datenmutationen der bisherigen App abgeschlossen sein, nicht nur vor dem neuen V2-`restore()`. Dafür ist ein explizites Startup-Gate in der Benutzeroberfläche notwendig.

Weitere Abnahmeblocker: vollständige Testsuite mit echten IndexedDB-Transaktionen, Fehler- und Quota-Szenarien, Multi-Tab-Web-Locks, iPhone-/Browser-Abnahme und Verschlüsselungsentscheidung.

**Keine Änderung an `main` oder Render; Phase 1 nicht abgenommen, Phase 2 nicht gestartet.**
