# Konsolidierungsbericht Haushaltsapp

**Stand:** 22.11.2026  
**Integrationsbranch:** `integration/complete-haushaltsapp-consolidation`  
**Basis:** `main` @ `9879af238f99f9fac96539868bd289cad2564dc6`

## Ergebnis

Der Integrationsbranch basiert direkt auf dem aktuellen `main`. Übernommen wurde ausschließlich der verbindliche 7-Phasen-Masterplan als Arbeits- und Übergabedokument. Es wurden keine produktiven Daten, Render-/Neon-Ressourcen, Backups oder Branches verändert.

## Bestandsaufnahme

Untersuchte relevante PRs: #6, #32, #33, #34, #35, #36, #38, #39, #40, #41 und #42. PR #36 sowie die nachfolgenden Korrekturen #39–#41 sind im Stand von `main` enthalten. PR #42 liefert den verbindlichen Masterplan; dessen Dokument wurde gezielt übernommen.

Branchvergleich gegen `main`:
- `plan/codex-sieben-phasen-2026-11-22`: stark divergiert (1.200 Commits ahead, 19 behind); enthält neben Planung umfangreiche unbestätigte Phase-2/3-Vorarbeiten und weitreichende Dokumentlöschungen.
- `plan/phase2-zentrale-speicherung-2026-11-20`: stark divergiert (877 Commits ahead, 19 behind); enthält vorbereitete, nicht vollständig ausgeführte Verträge/Tests.
- `integration/phase1-data-safety`: identisch in der Dateibasis zu `main` (0 commits ahead).
- Weitere Feature-/Fix-/Release-Branches wurden als historische Entwicklungsstände erkannt und nicht pauschal übernommen.

## Bewusst nicht übernommen

Die stark divergierten Plan-Branches wurden nicht vollständig gemergt. Gründe: möglicher Verlust neuerer `main`-Korrekturen, unbestätigte Integrations-/Geräte-/Backend-Tests, große Dokumentlöschungen und unklare Überschneidungen. Einzelne technische Vorarbeiten bleiben für spätere, gezielte Phase-Aufträge zu prüfen.

## Dokumentationsbereinigung

Keine bestehende Dokumentationsdatei wurde gelöscht. Damit bleiben historische Testnachweise, Produktvision, Architekturunterlagen und Übergaben nachvollziehbar. Die bewusst hinzugefügte Masterplan-Datei ersetzt keine Nachweise; sie definiert nur die verbindliche Reihenfolge und Sicherheitsgrenzen.

## Teststatus

- Repository- und Branch-Inventar: **PASS** (GitHub-API-Leselauf).
- PR-/Branchvergleich: **PASS** (GitHub-API-Leselauf).
- Lokale Testausführung: **BLOCKED** – die Arbeitskopie enthält kein verfügbares `git`/ `gh` im PATH und ist kein vollständiger Git-Checkout; daher wurde kein lokaler Test als bestanden behauptet.
- Android-/iOS-Gerätetest: **NOT_RUN**.
- Render-/Neon-/GitHub-Actions-Läufe: **NOT_RUN**.

## Offene Risiken

- Native Geräteabnahme, vollständige Offline-/SQLite-/Backend-Integration und Zwei-Geräte-Restore sind offen.
- OCR und Sprache sind laut Masterplan nicht als produktionsreif nachgewiesen.
- Automatische 30-Tage-Bereinigung bleibt deaktiviert.
- Der Integrationsbranch benötigt vor Merge eine lokale Vollprüfung in einem vollständigen Checkout.

## Nächster Codex-Auftrag

Phase 1, Teil 1: vollständigen Checkout lokal herstellen bzw. verwenden, Test-/Buildstatus lesend erfassen und Backup-Inventar sowie P0-Blocker mit konkreten Nachweisen dokumentieren. Keine Daten ändern, keine Actions/Deployments auslösen und nicht nach `main` mergen.
