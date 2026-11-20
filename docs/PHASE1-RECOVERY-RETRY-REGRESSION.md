# Phase 1 – Recovery-Retry nach fehlgeschlagener Rücksetzung (20.11.2026)

## Ergänzte Regressionstests

In `tests/backup-v4-recovery.test.cjs` sind zwei neue Tests enthalten:

1. Bei einem Fehler während des Restore-Schreibens und einem **einmaligen** weiteren Fehler beim Rollback bleibt das `pending`-Journal erhalten. Ein neuer Restore wird abgewiesen; ein späterer `recover()`-Aufruf stellt den Originalzustand wieder her und löscht das Journal.
2. Scheitert eine direkte `recover()`-Rücksetzung einmalig, bleibt das Journal bestehen; ein zweiter Aufruf stellt die drei Snapshot-Bereiche wieder her.

## Verifizierter Teilstatus

Alle **14/14** Tests der Recovery-Testdatei wurden gegen die gespeicherte GitHub-Version in einem separaten JavaScript-/V8-Prüf-Harness ausgeführt. Ein zunächst zu dauerhaft konfigurierter Fehlersimulator wurde so korrigiert, dass nur ein einmaliger Fehler simuliert wird; anschließend bestanden alle 14 Tests.

Das ist **kein** offizieller Node-22-Testlauf und **kein** Browser-/IndexedDB-Nachweis.

## GitHub Actions

Für den zuvor aktuellen PR-Head `586144d7ef08c32c756948aeb3e3920fac49ebb5` meldeten die Runs `44702223537` („Phase 1 isolated backup tests“) und `44702223399` („Project quality checks“) beide `completed/failure`. Die Jobabfrage lieferte für die betroffenen Jobs `steps: null`; eine konkrete Test- oder Infrastrukturursache ist damit nicht belegbar. Die aktuellen Commits müssen separat durch CI geprüft werden.

## Noch offen

Vollständiger Node-22-Lauf, echte Browser-/IndexedDB-Abnahme, Fehlerlogs/CI-Ursache, Quota-/Crash-/Multi-Tab-/iPhone-Safari-Tests. Kein Merge oder Deploy, Phase 1 offen.
