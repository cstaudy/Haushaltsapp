# Phase 1 – CI-Diagnose für isolierte Node-22-Tests (20.11.2026)

## Änderung

Der Workflow `.github/workflows/phase1-isolated-tests.yml` wurde ausschließlich auf dem Entwicklungsbranch erweitert. Er bleibt auf Pull Requests und Pushes zur Phase-1-Dokumentationsbasis sowie `workflow_dispatch` beschränkt.

Nach Checkout und `actions/setup-node@v4` (Node 22) schreibt der Job nun `phase1-test-results/environment.txt` mit Commit-SHA, Node-/npm-Version und den gefundenen `backup-v4-*.test.cjs`-Dateien. Der eigentliche Befehl `node --test --test-reporter=spec tests/backup-v4-*.test.cjs` schreibt seine Ausgabe zusätzlich nach `phase1-test-results/node-test.log`. `set -o pipefail` erhält dabei den ursprünglichen Fehlerstatus des Testbefehls trotz `tee`.

`actions/upload-artifact@v4` lädt mit `if: always()` die vorhandenen Diagnose-Dateien als `phase1-isolated-test-diagnostics` hoch (Aufbewahrung: 14 Tage). Falls der Runner bereits vor Checkout/Setup oder beim Starten der Schritte scheitert, können auch diese Artefakte fehlen; die Änderung garantiert keine Logs bei Infrastrukturfehlern.

## Hintergrund

Die GitHub-Actions-Läufe für den früheren Stand `e4164ed86c318d8079bb22b21ec3c6b5e9b082c2` meldeten Fehler (isolierte Tests: `44712898741`; Projektqualität: `44712898645`). Der Connector lieferte keine Schrittdetails und keine Job-Logs. Die Ursache ist **nicht** belegt.

## Grenzen

Der Workflow wurde geändert, aber noch nicht durch einen erfolgreichen offiziellen GitHub-Actions-/Node-22-Lauf verifiziert. Es wurden weder `main` noch Render/Produktion geändert. Browser-/IndexedDB-/Zwei-Tab-Abnahme und Phase-1-Freigabe bleiben offen.
