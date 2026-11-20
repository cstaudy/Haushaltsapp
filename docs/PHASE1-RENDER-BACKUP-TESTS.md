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
