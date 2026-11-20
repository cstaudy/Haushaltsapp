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
