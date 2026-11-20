# Phase 1 – Backup-Tests über Render (20.11.2026)

## Bestätigter Dienst und sichere Testgrenzen

Render-Workspace: `My Workspace` (`tea-da5cvhgu01pc73eqrbe0`). Die Haushaltsapp-Vorschau ist der Static-Site-Dienst `haushaltsplaner-vorschau` (`srv-dbtpi98n74is73efudl0`), der **`main`** mit Auto-Deploy veröffentlicht. Die Render-Build-Command lautet `npm install --ignore-scripts --no-audit --no-fund --no-package-lock && node scripts/check-render-build.cjs`.

Auf dem isolierten Entwicklungsbranch wurde `scripts/check-render-build.cjs` um die Testgruppe **Phase 1 isolated backup and recovery tests** erweitert. Die passenden Dateien aus `tests/backup-v4-*.test.cjs` werden mit `fs.readdirSync` sortiert und einzeln an `node --test` übergeben. Ohne Treffer schlägt der Build bewusst fehl. Das vermeidet eine Shell-Glob-Abhängigkeit von `spawnSync`.

## Bereits beobachtete Funktion

Der Nutzer bestätigt, dass sich Backups aus der App auf dem iPhone exportieren und in iCloud Drive speichern lassen. Dies ist ein praktischer Nachweis des **Export-/Speicherwegs**, aber noch kein bestätigter vollständiger Import-/Restore-Test.

## Vor einer Freigabe noch erforderlich

- Die vollständige isolierte Phase-1-Suite in einer **nichtproduktiven Render-Testumgebung** auf dem Entwicklungsbranch ausführen und Ergebnis protokollieren.
- Den Restore aus einer Testdatei über die echte App prüfen, einschließlich Fotos, Dokumenten und Haushaltsdaten.
- Unterbrechung/Recovery, Journal-Retry und Zwei-Tab-Web-Locks in einem echten Browser mit IndexedDB prüfen.
- Niemals echte private Haushaltsdaten als Testfixtures hochladen. Nur synthetische Daten verwenden.

**Nicht durchgeführt:** Kein Render-Deploy, kein produktiver Import, kein Merge. Die bestehende Render-Site ist an `main` gebunden; ein Merge auf `main` nur zum Starten der Tests wäre keine sichere Teststrategie. Die Änderungen liegen ausschließlich im Entwicklungsbranch.

Die GitHub-Actions-Fehler sind gemäß Nutzerentscheidung **nicht** das maßgebliche Freigabekriterium; die tatsächlichen Render-/Browser-Abnahmetests bleiben maßgeblich.

## Ergänzung: Render-Vorabprüfung für Browsertestdateien (20.11.2026)

Die neue Datei `scripts/check-phase1-browser-fixtures.cjs` prüft rein lesend alle vier isolierten manuellen Testseiten (Journal, Binary Staging, Crash Recovery, Zwei-Tab-Web-Locks). Sie kontrolliert externe Skriptpfade gegen den `public-demo`-Ordner, die Existenz referenzierter JavaScript-Dateien und die JavaScript-Syntax externer sowie eingebetteter Skripte über `node:vm`. Der Render-Build ruft die Prüfung **vor** der isolierten Phase-1-Testsuite auf.

Die vier Seiten wurden mit den aktuellen GitHub-Dateiinhalten in einem separaten JavaScript-Harness geprüft: **4/4 Seiten bestanden**; externe Skripte je Seite 1/3/4/1, jeweils ein Inline-Skript. Dies war eine statische Prüfung mit simulierten Dateizugriffen, **kein echter Render-Build, kein Node-22-Lauf und kein Browser-Test**.

Render-Status: Dienst `haushaltsplaner-vorschau` bleibt auf `main`, Auto-Deploy aktiv. Letzter abgefragter Deploy `dep-dbvd148qsg7c73efdc8g` ist `live` auf Commit `790796a77fe82fd6a6bfd53ce78a1241463229a0` (19.11.2026). Kein neuer Deploy ausgelöst. Eine separate Render-Testinstanz ist weiterhin nötig, bevor der Entwicklungsbranch ohne Auswirkung auf die Live-Vorschau getestet werden kann.

## Separate Render-Testinstanz erstellt (20.11.2026)

Auf ausdrückliche Nutzerfreigabe wurde im bestätigten Workspace `My Workspace` die **separate statische Test-Site** `haushaltsplaner-phase1-test` angelegt:

- Service-ID: `srv-dc01tnks728c73c987i0`
- URL: https://haushaltsplaner-phase1-test.onrender.com
- Dashboard: https://dashboard.render.com/static/srv-dc01tnks728c73c987i0
- Repo: `cstaudy/Haushaltsapp`, Branch: `test/phase1-binary-staging-browser-check-2026-11-20`
- Build: `npm install --ignore-scripts --no-audit --no-fund --no-package-lock && node scripts/check-render-build.cjs`
- Publish: `public-demo`; Auto-Deploy **deaktiviert**.
- Initial-Deploy: `dep-dc01tnss728c73c987ug`, bei erster Prüfung `build_in_progress`, Commit `e49b6f30f4209a64fcb15740364205967bff697f`.

Der bestehende `main`-Dienst `haushaltsplaner-vorschau` wurde nicht verändert. Ein laufender Build ist **noch kein bestandener Test**. Render meldet für die neue Site `buildPlan: starter`; etwaige Kosten sind im Render-Dashboard zu prüfen. Tests ausschließlich mit synthetischen Daten.

## Tatsächliche Render-Testläufe (20.11.2026)

**Erster Deploy** `dep-dc01tnss728c73c987ug` auf Commit `e49b6f30f4209a64fcb15740364205967bff697f`: `build_failed`. Die Render-Buildlogs zeigten **219/222** bestandene isolierte Phase-1-Tests; drei Fehler in `tests/backup-v4-journal-errors.test.cjs` mit `TypeError: s.add is not a function`. Ursache war die veraltete IndexedDB-Testsimulation (`put` statt der produktiven Journal-Methode `add`), kein bestätigter Fehler im Journal-Adapter.

**Korrektur** auf Commit `6b339e382280dbea148d6749190b58eeee7868c5`: Die simulierte Object-Store-Schnittstelle in der Testdatei verwendet jetzt `add()`. Keine produktive Restore-Implementierung geändert.

**Zweiter Deploy** `dep-dc020gf40ujc73f6fnqg`: Render-Status **`live`**. Buildlogs bestätigen **222/222 isolierte Phase-1-Tests bestanden**, **15/15 Backend-Integrationstests bestanden** und die Abschlussmeldung `All Render build checks passed.`. Die Site ist erreichbar unter https://haushaltsplaner-phase1-test.onrender.com. Render nutzte **Node.js 26.13.1** (Anforderung `>=22`), nicht exakt Node 22.

**Abnahmegrenze:** Dieser erfolgreiche Render-Build umfasst Node-Tests und statische Browserfixture-Prüfungen. Er beweist noch **keine** tatsächliche iPhone-/Safari-Wiederherstellung und **keinen** echten Browser-/IndexedDB-/Zwei-Tab-Lauf. Diese manuellen Abnahmen sind vor dem vollständigen Phase-1-Merge weiterhin offen. Die bestehende `main`-Vorschau wurde nicht geändert. Auto-Deploy der Testinstanz bleibt aus.
