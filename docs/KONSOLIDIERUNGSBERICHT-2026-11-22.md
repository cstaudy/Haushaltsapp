# Konsolidierungsbericht Haushaltsapp

**Stand:** 22.11.2026  
**Integrationsbranch:** `integration/complete-haushaltsapp-consolidation`  
**Basis:** `main` @ `9879af238f99f9fac96539868bd289cad2564dc6`

## Ergebnis

PR #43 enthält nun neben Masterplan und Ausgangsbericht isolierte technische Vertragsbausteine und deren synthetische Testdateien. Keine Änderungen an `main`, produktiven Daten, Render/Neon, Backups, Deployments oder GitHub Actions.

## Branch- und PR-Befund

Untersuchte PRs: #6, #32–#35, #36, #38–#42. PR #36 und Korrekturen #39–#41 sind in `main` enthalten; sie wurden nicht erneut übernommen.

Vergleich gegen `main`:
- `plan/phase2-zentrale-speicherung-2026-11-20`: 877 Commits ahead/19 behind, 129 geänderte Dateien.
- `chore/docs-consolidation-2026-11-21`: 1.198 commits ahead/19 behind, 228 geänderte Dateien, darunter 69 Löschungen.
- `plan/codex-sieben-phasen-2026-11-22`: 1.200 commits ahead/19 behind, 229 geänderte Dateien.
- `integration/phase1-data-safety`: 0 commits ahead, daher keine zusätzliche technische Entwicklung.

## Technische Klassifikation und Übernahme

**Bereits enthalten**
- PR-36-Sicherheits-/Atomic-Save-Stand und die Folgekorrekturen aus #39–#41.
- Bestehende Browser-, Backend- und Mobile-Struktur auf `main`.

**Sicher übernehmbar – übernommen**
- `mobile/src/readOnlySyncPreview.mjs`
- Phase-2-Konflikt-/Rebase-/Replay-Verträge: `phase2ConflictPlanner`, `phase2ManualRebaseGuard`, `phase2RebasePayloadGuard`, `phase2ReplayConflictOrder`, `phase2ReplayDependencies`
- Phase-3-Verträge: `phase3HouseholdMapping`, `phase3CentralAccounts`, `phase3MonthlyBudgets`, `phase3ReceiptMetadata`, `phase3BackupImportPreview`, `phase3MigrationDryRun`, `phase3MigrationDestination`
- Retention-/Cleanup-Gates: `phase3LocalFileRetention`, `phase3CleanupAuthorization`, `phase3CleanupExecutionGate`, `phase3CleanupJournalPolicy`, `phase3CleanupRecovery`
- Reine OCR-/Sprachverträge: `receiptOcrDraft`, `voiceIntent`, `voiceBookingConfirmation`, `voiceQueryRange`
- Zu jedem übernommenen Modul wurde die gleichnamige `.test.mjs`-Datei übernommen.

Diese Module sind Verträge/Vorschauen und aktivieren weder automatische Synchronisierung, native OCR/Mikrofon, Dateilöschung noch Migration.

**Anzupassen – nicht übernommen**
- `mobile/App.js`, `mobile/src/SharedHouseholds.js`, `mobile/src/database.js`, `mobile/src/pendingSync.js`: große, divergierende Änderungen mit Integrationsrisiko gegenüber #36/#39–#41.
- `backend/server.js`, `backend/package.json` und Backend-Contract-Tests: benötigen vollständigen lokalen SQLite-/HTTP-Lauf.
- `mobile/package.json`, `eas.json`, Workflow-Dateien: Dependency-/Buildänderungen ohne lokalen reproduzierbaren Build.

**Derzeit blockiert**
- Vollständiger Backend-/SQLite-/Expo-/Geräteabgleich.
- Zwei-Geräte-Restore/Sync, native OCR, echte Mikrofon-/TTS-Adapter und E2E-Cleanup.

**Veraltet bzw. nicht sicher als Löschung belegt**
- Die 69 Dokumentlöschungen des Docs-Consolidation-Branches. Sie wurden nicht übernommen, weil die Dateien historische und sicherheitsrelevante Nachweise enthalten können.

## Dokumentationsbereinigung

Keine bestehende Dokumentationsdatei wurde gelöscht. Eine Löschung ist erst nach Einzelprüfung von Inhalt, Referenzen und Ersatzstelle zulässig. Der Masterplan und alle historischen Nachweise bleiben erhalten.

## Tests

- GitHub-Branch-/PR-Inventar: **PASS** – API-Leselauf tatsächlich ausgeführt.
- Refvergleiche: **PASS** – API-Vergleiche tatsächlich ausgeführt.
- Lokaler Syntax-/Unit-Test der neu übernommenen Dateien: **BLOCKED** – kein vollständiger Checkout des Integrationsbranches verfügbar; `git` fehlt lokal. Die vorhandene lokale Snapshot-Kopie wurde nicht als Branchstand ausgegeben.
- Backend-/SQLite-/Expo-Tests: **NOT_RUN**.
- Android-/iOS-Gerätetests: **NOT_RUN**.
- Render-/Neon-/GitHub-Actions: **NOT_RUN**.

Keine ungetestete Funktion wird als fertig oder produktionsreif gemeldet.

## Offene Risiken

Native Geräteabnahme, vollständige Offline-/SQLite-/Backend-Integration, Zwei-Geräte-Restore, echte OCR-/Sprachadapter und Cleanup-E2E bleiben offen. Automatische 30-Tage-Bereinigung bleibt deaktiviert.

## Nächster Codex-Auftrag

Einen vollständigen Checkout dieses Integrationsbranches in einer Git-fähigen Umgebung herstellen, `npm test`/projektspezifische Teststarter und gezielte `node --test mobile/src/*.test.mjs`-Läufe tatsächlich ausführen, Ergebnisse mit Exit-Codes dokumentieren und erst danach die großen `App.js`-/Backend-Integrationen einzeln prüfen.

## Nachträglicher lokaler Testlauf der vorhandenen Arbeitskopie

Ausgeführt am 22.11.2026 mit Node.js über `npm.cmd` bzw. `node`:

- `backend\> npm.cmd test`: **PASS**, 15/15 Tests, Exit-Code 0.
- `node --test tests/*.test.cjs scripts/*.test.cjs`: **PASS**, 485/485 Tests, Exit-Code 0.
- `npm test` direkt: **FAIL/ENVIRONMENT** – PowerShell ExecutionPolicy blockiert `npm.ps1`; derselbe Test wurde anschließend mit `npm.cmd` erfolgreich ausgeführt.

Einschränkung: Die Arbeitskopie ist kein vollständiger Git-Checkout des Integrationsbranches. Deshalb sind diese Tests ein belastbarer Snapshot-/Regressionstest, aber kein Beweis, dass alle 47 PR-Commits gemeinsam gebaut und getestet wurden. Mobile-Expo-Tests, neue `mobile/src/*.test.mjs`-Verträge, SQLite-Integration und Geräteabnahmen bleiben **BLOCKED/NOT_RUN**.

## Gesamtauftrag – Phasenstatus

- Teil A Konsolidierung: **in Arbeit**, isolierte Verträge übernommen; große App-/Backend-Integration offen.
- Phase 1: **teilweise** – Browser-/Backend-Sicherheits- und Recovery-Suites bestanden, vollständiger Branchcheckout/Backup-Gerätetest offen.
- Phase 2: **teilweise** – Vertragsmodule vorhanden; native UI-/Finanz-/Designintegration offen.
- Phase 3: **teilweise** – read-only Verträge vorhanden; echte verschlüsselte Sync-/Neon-/Geräteintegration offen.
- Phase 4: **Vorbereitung** – OCR-Vertrag vorhanden; native Kamera/PDF/OCR offen.
- Phase 5: **Vorbereitung** – Sprachverträge vorhanden; Mikrofon/TTS-Adapter offen.
- Phase 6: **Schutzmodule** – Automatik weiterhin deaktiviert; echte Dateisystem-E2E offen.
- Phase 7: **nicht begonnen** – Gesamt-E2E, Beta und Release offen.


## Umgebungs- und Testprüfung (Folgelauf)

- Checkoutprüfung: **BLOCKED** – `.git` fehlt im geöffneten Ordner; es handelt sich um eine entpackte Snapshot-Kopie.
- `git`: **NOT_FOUND**; Git-Installation über Chocolatey scheiterte wegen fehlender administrativer Rechte.
- `node --version`: **v24.19.0** – verfügbar.
- `npm.cmd --version`: **11.17.0** – verfügbar; `npm.ps1` wird durch PowerShell-ExecutionPolicy blockiert.
- `expo`: **NOT_FOUND**; mobile Dependencies/Expo-Laufzeit sind nicht als installiert verifiziert.
- `node --test mobile/src/*.test.mjs`: Exit 0, aber **NOT_RUN** – lokale Kopie enthält 0 passende Testdateien.
- `backend\\> npm.cmd test`: **PASS**, 15/15, Exit 0.
- `node --test tests/*.test.cjs scripts/*.test.cjs`: **PASS**, 485/485, Exit 0.
- Expo-Konfiguration: `mobile/app.json` lesbar; Name `Haushaltsplaner`, Slug `haushaltsplaner`. Kein Expo-Build ausgeführt.

Die 22 PR-Testdateien liegen nur auf dem GitHub-Integrationsbranch und konnten ohne vollständigen lokalen Checkout nicht mit Node ausgeführt werden. Keine PASS-Aussage für diese 22 Tests.

## Checkout-Prüfung – Folgelauf

Geprüfter lokaler Ordner: `C:\\Users\\cstau\\OneDrive\\Desktop\\Haushaltsapp-main\\Haushaltsapp-main`

- `.git`: **nicht vorhanden**; Ordner ist kein vollständiger Git-Checkout.
- Geprüfte Git-Pfade: Program Files, Program Files (x86), lokales AppData, Scoop und Chocolatey: **kein git.exe gefunden**.
- VS Code/GitHub Desktop-Pfade und GitForWindows-Registry: **nicht gefunden**.
- Uncommitted-Dateien: konnten nicht per `git status` inventarisiert werden, weil Git fehlt. Der Ordner wird deshalb nicht überschrieben.
- GitHub-Branch-SHA: `integration/complete-haushaltsapp-consolidation` @ `45de3f04d19015e5215d4dd7915fa5eed4c444f5` (API-verifiziert).

Ein vollständiger lokaler Checkout und die geforderten 22 Modul-Testläufe bleiben **BLOCKED**. Es wurde kein unsicherer Download und keine systemweite Installation durchgeführt. Die bisherigen PASS-Ergebnisse (Backend 15/15, Snapshot-Browser-/Security-/Recovery-Suite 485/485) stammen aus der entpackten Arbeitskopie und sind nicht als Test des Branch-SHA auszugeben.

## Aktueller Freigabestatus

Die Konsolidierung ist **nicht abgeschlossen**. Vor weiteren App-/Backend-Integrationen erforderlich: sicherer Git-Zugriff oder bereitgestellte Git-fähige Entwicklungsumgebung, vollständiger Checkout des oben genannten SHA, Ausführung der 22 `mobile/src/*.test.mjs`-Tests, Backend-/Browsertests auf genau diesem Checkout und Expo-/SQLite-Preflight.

## Reparaturlauf der bereinigten ZIP-Arbeitsfassung

Arbeitsgrundlage: `Haushaltsapp-konsolidiert-bereinigt/Haushaltsapp-konsolidiert` (kein Git-Checkout, keine Git-Historie).

**Reproduzierte Fehler:**
1. `phase3CleanupAuthorization.mjs` fehlte.
2. `phase3RetentionSnapshot.mjs` fehlte als Importabhängigkeit.
3. `bookingDate.mjs` fehlte.
4. Cleanup-Test erwartete bei unvollständigem Referenzinventar unsicher `referenced` statt fail-closed `incomplete_references`.
5. Retention-Test enthielt dieselbe veraltete Erwartung.

**Korrekturen:** Fehlende reine Validierungsmodule ergänzt; bei leerem Dateiinventar liefert die Autorisierung jetzt `missing`, bei mehrfacher Datei `ambiguous_file_inventory`; unvollständige Dokumentreferenzen bleiben sicher `incomplete_references`. Keine automatische Löschung und keine Sicherheitsabschwächung.

**Tatsächliche Tests nach Reparatur:**
- `node --test mobile/src/*.test.mjs`: **PASS**, 221/221, Exit 0. Die vorherige Angabe 204 entstand, weil fehlende Imports drei Testdateien vorzeitig abbrachen.
- `backend\\> npm.cmd test`: **PASS**, 15/15, Exit 0.
- `node --test tests/*.test.cjs scripts/*.test.cjs`: **PASS**, 485/485, Exit 0.

Die fünf gemeldeten Mobile-Fehler sind damit in der ZIP-Arbeitsfassung behoben und die geprüften Änderungen wurden auf PR-Branch übertragen. Expo-/SQLite-Preflight und echte Geräteabnahmen bleiben offen.

## Mobile-App-/SQLite-Preflight

Arbeitsfassung: `Haushaltsapp-konsolidiert-bereinigt/Haushaltsapp-konsolidiert`.

- Expo SDK-Konfiguration: **PASS** – `app.json` lesbar, Expo SDK-/React-Native-Versionen im `package.json` geprüft.
- Expo-Abhängigkeiten: **BLOCKED** – `npm.cmd install --no-audit --no-fund --verbose` scheitert beim npm-Cache/Registry-Zugriff mit EPERM/EACCES; keine `node_modules`, keine Lockdatei erzeugt.
- Mobile-Vertragstests: **PASS**, `node --test mobile/src/*.test.mjs`, 221/221, Exit 0.
- SQLite-/Mobile-Tests vor Reparatur: 17/20 PASS, 3 FAIL.
- Reparaturen: Guards auf Funktionsgrenzen begrenzt; synthetische SQLite-Fixture erzeugt `account_transfers` vor Triggeranlage.
- SQLite-/Mobile-Tests nach Reparatur: **PASS**, `node --test mobile/tests/*.test.cjs`, 20/20, Exit 0.
- Backend: **PASS**, `backend\\> npm.cmd test`, 15/15, Exit 0.
- Browser-/Security-/Recovery: **PASS**, `node --test tests/*.test.cjs scripts/*.test.cjs`, 485/485, Exit 0.
- Expo Metro/Bundler, Android/iOS, native SQLite: **NOT_RUN** wegen fehlender installierter Expo-Abhängigkeiten und Geräte.

Geänderte Reparaturdateien auf dem Integrationsbranch: `phase3RetentionSnapshot.mjs`, `phase3CleanupAuthorization.mjs`, `bookingDate.mjs`, zwei Cleanup-Tests sowie `mobile/tests/databaseGuards.test.cjs` und `sqliteIntegration.test.cjs`. Keine produktiven Daten, Migrationen oder automatische Löschung aktiviert.

## npm-/Expo-Blocker-Folgelauf

- Ursprünglicher npm-Cache: `C:\\Users\\cstau\\AppData\\Local\\npm-cache`; `npm cache verify` scheitert mit EPERM beim Erzeugen von `_cacache`.
- Benutzerprofil-`.npmrc` ist ebenfalls nicht beschreibbar; `npm config set cache ... --location=user` scheitert mit EPERM.
- OneDrive-Projektordner ist nicht beschreibbar; Schreibprobe scheitert mit UnauthorizedAccess.
- Registry-DNS für `registry.npmjs.org` funktioniert; HTTPS-HEAD und npm-Registryzugriff scheitern mit Verbindungsfehler/EACCES. Kein Proxy ist konfiguriert. TLS-Prüfung wurde nicht deaktiviert.
- Temporäre Kopie außerhalb OneDrive unter `%TEMP%\\haushaltsapp-mobile-preflight` wurde erstellt; temporärer npm-Cache ist beschreibbar und `npm cache verify` PASS.
- `npm.cmd install --no-audit --no-fund` in der Temp-Kopie: **BLOCKED**, keine `node_modules`, keine Lockdatei.
- `npx.cmd --no-install expo install --check` und `npx.cmd --no-install expo config`: **NOT_RUN/BLOCKED**, Expo ist nicht lokal installiert.

Die Ursache ist damit eine Kombination aus lokaler Pfad-/ACL-Sperre und blockiertem Registry-HTTPS-Zugriff, nicht ein nachgewiesener Dependency-Konflikt.

## Registry-Analyse und erste App-Integration

**Netzwerkbefund:** HTTPS ist allgemein blockiert, nicht nur npm. PowerShell-HEAD auf Microsoft, npm Registry und GitHub: Verbindungsfehler. Node HTTPS auf denselben Zielen: `EACCES connect ...:443`. DNS für registry.npmjs.org funktioniert. WinHTTP: DirectAccess, kein Proxy. Firewallprofile waren in der eingeschränkten Umgebung nicht auslesbar. TLS-/Sicherheitsprüfungen wurden nicht deaktiviert.

**Integrationsmatrix:**

| Funktion | Vorhandenes Modul | Tatsächlich angeschlossen | Fehlende Umsetzung | Testnachweis |
|---|---|---|---|---|
| Buchungen | `database.js`, `saveIncome/saveExpense/saveAccountLinkedBooking` | Ja, `App.js` ruft sie auf | Server-/Expo-E2E offen | SQLite + Guards PASS |
| Haushalte | `SharedHouseholds.js`, `pendingSync.js`, Backend-Snapshot/ACL | Teilweise angeschlossen | vollständiger nativer Sync-E2E offen | Vertrags-/Backendtests PASS |
| Konten/Budgets | `database.js`, App-Formulare | Ja, lokale Funktionen | native Geräteabnahme offen | SQLite PASS |
| Backup/Restore | Browser-Recoverymodule, lokale Dokument-/DB-Funktionen | Browser vollständig, Mobile nur teilweise | nativer Gerätewechsel offen | Browser 485 PASS |
| Offline-Sync | `pendingSync.js`, Backend-Receipts | Entwicklungsoberfläche angeschlossen | echte Zwei-Geräte-Abnahme offen | Vertrags-/Backendtests PASS |
| Belege | `receiptFiles.js`, App-Dateikopie, `database.js` | lokale Speicherung/Zuordnung angeschlossen | native Kamera/OCR/Sync offen | Receipt-/Recoverytests PASS |

**Erste Integration:** `saveIncome` und `saveExpense` validieren jetzt die Haushalts-ID als positive sichere Ganzzahl, bevor SQLite beschrieben wird. Die bestehende exklusive Transaktionslogik bleibt erhalten. Zwei synthetische SQLite-Regressionsfälle wurden ergänzt.

**Tests nach Integration:**
- `node --test mobile/src/*.test.mjs mobile/tests/*.test.cjs`: **PASS**, 241/241, Exit 0.
- Zusammen mit Backend 15/15 und Browser/Security/Recovery 485/485 ergibt dies weiterhin **741 Tests PASS**.
- Syntax-/Importprüfung der geänderten Datenbankdatei: **PASS**.

Expo-/Metro-/native SQLite-Tests bleiben wegen allgemeiner TCP/443-Sperre und fehlender Expo-Abhängigkeiten NOT_RUN.

## Sichere Budget-Integration

Geprüfte Lücke: `upsertBudget` schrieb bisher ohne Vorabprüfung von Haushalts-ID, Kategorie-ID, Zeitraum oder Centbetrag. Die Datenbanktabelle hatte für diese Beziehungen keine ausreichende fachliche Validierung.

Umsetzung in `mobile/src/database.js`:
- positive sichere Haushalts-ID, positive sichere Kategorie-ID und erlaubte Zeiträume (`week`, `two_weeks`, `four_weeks`, `month`, `custom`) geprüft;
- nichtnegative sichere Centbeträge geprüft;
- Haushalt und Kategorie vor dem Schreibzugriff per SELECT verifiziert;
- bestehendes UPSERT und Fremdschlüssel-/Transaktionsverhalten nicht umstrukturiert.

Regressionen in `mobile/tests/sqliteIntegration.test.cjs`: gültiger Nullbetrag, ungültige/fehlende Haushalte, ungültige Kategorien, Zeitraum- und Betragsgrenzen sowie unveränderte Zeilenanzahl.

Testlauf nach Integration: `node --test mobile/src/*.test.mjs mobile/tests/*.test.cjs` **PASS 241/241**, Exit 0. Zusammen mit Backend 15/15 und Browser 485/485 bleiben **741/741 PASS**.

## Kontenverwaltung und Haushaltstrennung (2026-11-22)

Geprüft wurden `addFinancialAccount`, `updateFinancialAccount` und `listFinancialAccounts`. Die Lese- und Änderungsabfragen filtern nach `household_id`; `updateFinancialAccount` verwendet weiterhin eine exklusive Transaktion und schreibt Kontostandskorrekturen in das Journal. Eine bestätigte Lücke bestand in `addFinancialAccount`: Haushalts-ID und Haushaltsexistenz wurden vor dem INSERT nicht geprüft, und das Datum wurde nicht mit `validReportDate` validiert.

Korrektur: `addFinancialAccount` akzeptiert nur positive sichere Haushalts-IDs, prüft den Haushalt vor dem INSERT und verwendet `validReportDate`. Positive, negative und null Centbeträge bleiben zulässig, sofern sie sichere Ganzzahlen sind. Abgewiesene ungültige, fremde oder nicht vorhandene Haushalte sowie ungültige Kalenderdaten erzeugen keine neue Datenbankzeile.

Neue synthetische Regressionen prüfen erfolgreiche Kontoanlage, negative Salden, ungültige/fehlende Haushalte, ungültige Kalenderdaten, Betragsgrenzen und unveränderte Zeilenanzahl. Keine produktive Migration oder echte Daten wurde verwendet.

Teststatus nach Änderung:

- PASS — `node --test mobile/src/*.test.mjs mobile/tests/*.test.cjs` — 241/241, Exit 0.
- PASS — `npm.cmd test` im Backend — 15/15, Exit 0.
- PASS — `node --test tests/*.test.cjs scripts/*.test.cjs` — 485/485, Exit 0.
- Gesamt: 741/741 PASS; neue Prüfungen sind in der bestehenden SQLite-Integrationstestdatei enthalten.
- NOT_RUN — Expo/Metro sowie Android-/iOS-Gerätetests; TCP/443 bleibt blockiert.

Nächster kleiner Schritt: `updateFinancialAccount` mit expliziten ID- und Haushaltstypprüfungen ergänzen, falls der Fachvertrag diese API-Grenze verlangt; die bestehende Transaktion und das Korrekturjournal bleiben dabei unverändert.


## Kontenverwaltung abgeschlossen und Backup/Restore-Bestandsaufnahme (2026-11-22)

`listFinancialAccounts` validiert nun die Haushalts-ID als positive sichere Ganzzahl. `updateFinancialAccount` validiert zusätzlich Haushalts- und Konto-ID vor der exklusiven Transaktion. Die haushaltsgebundene SELECT-/UPDATE-Logik, die Kontostandskorrektur und das Journal `account_balance_adjustments` bleiben erhalten.

Synthetische Regressionen prüfen getrennte Kontolisten für zwei Haushalte, ungültige IDs, Fremdhaushaltsänderungen, unveränderte Salden und unveränderte Journalzeilen nach abgewiesenen Änderungen. Eine gültige Kontenänderung erzeugt weiterhin genau eine Journalzeile.

Backup/Restore-Bestand: In `mobile/` existiert derzeit kein produktiv an die Expo-App angeschlossener SQLite-Export-/Importpfad. Die SQLite-Datenbank und die Belegmetadaten (`local_documents`) liegen getrennt von den Originaldateien unter dem Expo-Dateiverzeichnis; Dateireferenzen werden über `relative_path` geführt. Vorhandene Backup-/Restore-Module befinden sich überwiegend im isolierten `public-demo/`-Bereich mit adapterbasierten, read-only Previews, Manifest-/Hashprüfung, Journal, Staging und Recovery-Gates. Sie sind nicht automatisch ein vollständiges natives SQLite-plus-Belegbytes-Backup.

Damit sind folgende Grenzen ausdrücklich offen: native Export-/Importverkabelung, vollständige Belegbytes im Paket, produktive Integritätsprüfung vor SQLite-Restore, Überschreibschutz im mobilen Datenbestand und echte native Absturz-/Wiederaufnahmeprüfung. Die isolierten Module weisen beschädigte oder unvollständige Snapshots fail-closed zurück und schützen offene Journale bzw. Staging gegen direkte Überschreibung; ihre App-Integration ist jedoch noch nicht nachgewiesen.

Kleine nächste Verbesserung: einen rein lesenden mobilen Backup-Manifest-Preflight definieren, der SQLite-Schema/Haushaltsinventar und alle zugehörigen `local_documents.relative_path`-Dateien mit Hashen abgleicht, ohne Restore oder Dateiänderung auszuführen. Erst danach sollte ein schreibender, journalisierter Restore integriert werden.

Teststatus:

- PASS — `node --test mobile/src/*.test.mjs mobile/tests/*.test.cjs` — 241/241, Exit 0.
- PASS — `npm.cmd test` im Backend — 15/15, Exit 0.
- PASS — `node --test tests/*.test.cjs scripts/*.test.cjs` — 485/485, Exit 0.
- Gesamt: 741/741 PASS.
- NOT_RUN — Expo/Metro sowie Android-/iOS-Gerätetests; TCP/443 bleibt blockiert.


## Read-only Mobile-Backup-Preflight (2026-11-22)

Neu: `mobile/src/backupPreflight.mjs` mit `preflightMobileBackup(...)` und `mobile/src/backupPreflight.test.mjs`. Das Modul ist Expo-unabhängig und führt ausschließlich Prüfungen an übergebenen Manifest-, SQLite- und Dateiinventaren sowie Dateibytes aus. Es enthält keine SQLite-, Expo-, Datei-Schreib- oder Restore-Operation.

Geprüft werden Manifestversion und Struktur, eindeutige Haushalte und Dokumente, Haushaltstrennung, sichere relative Pfade ohne Traversal, Größenlimits, SHA-256-Formate, tatsächliche Hashwerte über einen injizierten Adapter sowie fehlende, doppelte, unerwartete und unvollständige Inventare. Fehler brechen fail-closed ab. Das Ergebnis ist ausdrücklich `read_only:true` und `can_restore:false`.

Die fünf neuen synthetischen Tests prüfen gültiges vollständiges Inventar, fehlende/unerwartete/duplizierte Dateien, manipulierte Bytes und Hashes, Traversal, unbekannte Manifestversion, unvollständiges SQLite-Inventar, fremde Haushalte und unveränderte Eingaben.

Grenzen: Der Preflight exportiert keine SQLite-Daten, liest kein Expo-Dateiverzeichnis selbst, kopiert keine Belegbytes und ist nicht an `App.js` angeschlossen. Für eine native Anbindung fehlen später read-only SQLite-/Datei-Adapter, ein kanonisches Backup-Paketformat und ein anschließender journalisierter Restore. Die bestehende Recovery bleibt unverändert.

Teststatus:

- PASS — `node --test mobile/src/*.test.mjs mobile/tests/*.test.cjs` — 246/246, Exit 0 (241 bisherige + 5 neue Tests).
- PASS — `npm.cmd test` im Backend — 15/15, Exit 0.
- PASS — `node --test tests/*.test.cjs scripts/*.test.cjs` — 485/485, Exit 0.
- Gesamt: 746/746 PASS.
- NOT_RUN — Expo/Metro sowie Android-/iOS-Gerätetests; TCP/443 bleibt blockiert.

Nächster kleiner Integrationsschritt: einen read-only nativen Adapter für SQLite-/Belegdatei-Inventare unter synthetischen Testdaten anbinden, ohne Restore-Freigabe.


## Mehrfachauftrag: Read-only Backup-Integration und PR-Inventur (2026-11-23)

### Umgesetzt

Neu hinzugefügt wurden `mobile/src/backupReadAdapters.mjs`, `mobile/src/backupReadAdapters.test.mjs`, `mobile/src/backupPreflightAdapters.mjs` und `mobile/src/backupPreflightAdapters.test.mjs`. Der SQLite-Adapter liest ausschließlich Haushalts- und Belegmetadaten per `SELECT`; der Dateiadapter verwendet ausschließlich injizierte `lstat`-/Byte-Leseadapter und verweigert unsichere Pfade, Traversal, Symlinks, fehlende Dateien, Größenabweichungen und Dateien außerhalb des 15-MiB-Limits. Die Adapter verbinden sich mit dem bestehenden Preflight; es gibt keinen Schreibzugriff, keinen Restore und keine App.js-Anbindung. Das Ergebnis bleibt `read_only:true`, `can_restore:false`.

Offline-Sync und Recovery wurden überprüft. Die vorhandenen Module besitzen bereits kontobezogene Sperren, idempotente Vorgangsschlüssel, abhängige Konfliktprüfung, Staging-Marker und fail-closed Recovery-/Journal-Gates. In diesem Durchlauf wurde keine neue, reproduzierte Lücke behoben; ein echter Expo-/Geräte- oder harter Prozessabsturztest bleibt offen.

### Teststatus

- PASS — `node --test mobile/src/*.test.mjs mobile/tests/*.test.cjs` — 249/249, Exit 0.
- PASS — `npm.cmd test` im Backend — 15/15, Exit 0.
- PASS — `node --test tests/*.test.cjs scripts/*.test.cjs` — 485/485, Exit 0.
- Gesamt: 749/749 PASS (Ausgangsstand 746 + 3 neue Adaptertests).
- NOT_RUN — Expo/Metro, native SQLite auf Android/iOS, echte Dateisystem-/Symlinktests und echte Absturz-/Wiederaufnahmeprüfung; TCP/443 bleibt blockiert.

### Offene-Pull-Request-Inventur gegen den Integrationsbranch

| PR | Inhalt/Status gegenüber Integration | Empfehlung |
|---|---|---|
| #6 | Dashboard-UI-Änderungen nicht als separat geprüfte Integration übernommen; native UI-Abnahme fehlt. | Nicht automatisch übernehmen; UI später gezielt vergleichen. |
| #32 | Browser-Speicher-/Rollback-Schutz ist funktional durch die vorhandenen Browsertests und den konsolidierten Stand abgedeckt. | Keine isolierte Übernahme nötig; offen lassen. |
| #33 | Sparziel-/Transfer-Idempotenz und exklusive Transaktionen sind im Integrationsstand vorhanden und durch Mobile-Tests abgedeckt. | Keine Duplikatübernahme. |
| #34 | Sparziel-Schema-Migration ist nicht als produktive Migration ausgeführt; Geräteprüfung fehlt. | Nicht automatisch übernehmen; separat freigeben/testen. |
| #35 | Browser-Backup-Commit-/Rollback-Schutz ist durch die konsolidierte Browser-/Recovery-Suite abgedeckt; kein nativer Restore. | Keine Duplikatübernahme. |
| #38 | Phase-2-Vertragsmodule und Planungsdokumentation teilweise im Integrationsstand; zentrale produktive Synchronisierung/Migration fehlt. | Weiter als Referenz verwenden, nicht mergen. |
| #42 | Masterplan-Dokumentation ist in der Konsolidierung berücksichtigt; kein Code. | Dokumentationsduplikat, nicht separat mergen. |
| #43 | Aktiver Integrationsbranch; Kontenvalidierung, Preflight und Adapter ergänzt, 749 Tests PASS. | Als maßgeblichen Draft weiterführen. |

Die PR-Übersicht basiert auf Branch-/PR-Beschreibungen und dem lokalen konsolidierten Quellstand. Ein vollständiger Bytevergleich jedes PR-Branches gegen den Integrationsbranch war wegen fehlendem lokalem Git-Checkout und blockiertem HTTPS nicht möglich; deshalb wurden keine unsicheren oder nicht eindeutig prüfbaren Änderungen übernommen.


## App-/Expo-Diagnose und PR-Vergleich (2026-11-23)

Die read-only Expo-Brücke `mobile/src/backupExpoReadAdapter.mjs` liest ausschließlich `getInfoAsync` und Base64-Dateibytes über injizierte Expo-Adapter. Sie bietet keine Schreib-, Lösch-, Import- oder Restore-Funktion. Der allgemeine Dateiadapter lehnt nun zusätzlich doppelte relative Pfade bereits vor dem Dateizugriff ab. `App.js` wurde nicht mit einer aktiven Diagnoseaktion verbunden, weil dafür Expo-/native Laufzeit und ein geprüfter Hashadapter fehlen; dadurch bleibt keine ungetestete Funktion produktiv erreichbar.

Navigation und App-Verbindungen wurden statisch geprüft: lokale Buchungen, Haushaltsauswahl, Konten, Belege und `SharedHouseholds` sind verbunden; die lokale SQLite-Welt und Online-/Offline-Sync bleiben ausdrücklich getrennte Datenwelten. Die vorhandenen Offline-Sync-Sperren, Idempotenzschlüssel, Konfliktabhängigkeiten und Recovery-Gates wurden nicht verändert.

Direkter GitHub-Branchvergleich gegen den Integrationsbranch (kein lokaler Git-Checkout verfügbar): #6 diverged +30/-663 Commits und enthält vorwiegend Dashboard/PDF-/Browseränderungen; #32 +9/-452 mit Browser-Speicherschutz; #33 +10/-452 mit Sparziel-Idempotenz; #34 +3/-452 mit Schema-Migration; #35 +6/-452 mit Browser-Backup-Rollback; #38 +877/-110 mit umfangreichen Phase-2-/Phase-3-Verträgen; #42 +1200/-110 mit Masterplandokumentation; #43 ist der Integrationsbranch selbst. Wegen Divergenzen, fehlendem byteweisen lokalen Checkout und Sicherheitsgrenzen wurden keine PRs automatisch gemergt, geschlossen oder unbesehen übernommen.

Teststatus:
- PASS — `node --test mobile/src/*.test.mjs mobile/tests/*.test.cjs` — 250/250, Exit 0.
- PASS — `npm.cmd test` im Backend — 15/15, Exit 0.
- PASS — `node --test tests/*.test.cjs scripts/*.test.cjs` — 485/485, Exit 0.
- Gesamt: 750/750 PASS (749 bisherige + 1 neuer Expo-Adaptertest).
- NOT_RUN — Expo/Metro, native SQLite, Android/iOS, echter Symlink-/Dateisystemtest, harte Absturz-/Wiederaufnahmeprüfung; TCP/443 bleibt blockiert.

Offen bis zur einsatzfähigen mobilen App: Expo-Abhängigkeiten installieren, Metro und native SQLite auf Gerät/Emulator prüfen, Expo-Diagnose nur nach realem Dateisystemadapter aktivieren, echte aber weiterhin synthetische Backup-Preflight-Integration testen und danach einen separat freigegebenen journalisierten Restore entwerfen. Kein produktiver Restore oder automatisches Löschen ist freigegeben.


## Native Testvorbereitung und Expo-Dateisicherheit (2026-11-23)

Die Expo-Brücke wurde sicherheitsseitig korrigiert. Sie setzt `isSymlink:false` nicht mehr implizit voraus, sondern verweigert die Prüfung fail-closed, sofern der injizierte Adapter nicht ausdrücklich `symlinkSafeRead:true` nachweist. Jeder Pfad wird ausschließlich als relativer Pfad unter dem freigegebenen `receipts/`-Root gelesen; Traversal, Backslashes, doppelte Pfade, fehlende Dateien, Größenabweichungen und Symlinks werden abgewiesen. Die Brücke führt weiterhin keine Schreib-, Lösch-, Import- oder Restore-Operation aus.

Die konkrete Anleitung `mobile/NATIVE-TEST-VORBEREITUNG.md` dokumentiert npm-Installation, Expo-Konfigurationsprüfung, Metro-Start sowie Android-/iOS-Testabläufe. Sie weist ausdrücklich darauf hin, dass Metro kein Gerätetest ist und native PASS-Meldungen nur mit echtem Emulator-/Geräteprotokoll zulässig sind. Die Expo-Versionen bleiben laut `mobile/package.json` auf SDK 54 / React Native 0.81.5 / Expo SQLite 16.0.10; kein Upgrade wurde durchgeführt.

App-Navigation und die Verbindungen zu Haushalten, Konten, Budgets, Buchungen, Belegen und SharedHouseholds wurden geprüft. Es wurde keine zusätzliche ungetestete Backup-/Restore-Aktion aktiviert. Offline-Sync und Recovery bleiben unverändert; vorhandene Idempotenz-, Sperr-, Konflikt- und Journalregeln sind durch die bestehende Vertragssuite abgedeckt.

Teststatus:
- PASS — `node --test mobile/src/*.test.mjs mobile/tests/*.test.cjs` — 251/251, Exit 0.
- PASS — `npm.cmd test` im Backend — 15/15, Exit 0.
- PASS — `node --test tests/*.test.cjs scripts/*.test.cjs` — 485/485, Exit 0.
- Gesamt: 751/751 PASS.
- NOT_RUN — Expo-Installation/Metro, native SQLite, Android/iOS, echter Symlink-/Dateisystemtest und Absturz-/Wiederaufnahmeprüfung; TCP/443 bleibt blockiert.

Ein sicherer erster Gerätetest nach Freigabe der Netzwerkumgebung: `npm.cmd install --no-audit --no-fund`, danach `npx.cmd --no-install expo install --check`, `npx.cmd --no-install expo config`, `npm.cmd start -- --clear` und erst anschließend `npm.cmd run android` auf einem synthetischen Testhaushalt. Auf macOS analog `npm run ios` im Simulator.


## Abschlussprüfung vor weiterer Entwicklung (2026-11-23)

Es wurden keine neuen Produktfunktionen begonnen. Die bekannten offenen Bereiche wurden gegen den Integrationsstand geprüft. Git ist lokal weiterhin nicht verfügbar; Branch- und PR-Vergleiche erfolgten über die GitHub-Referenzen. PR #43 ist offen, Draft und mergeable laut GitHub-Metadaten; lokaler nativer Nachweis fehlt weiterhin.

Die Expo-Dateibrücke verweigert jetzt jede Prüfung ohne expliziten Symlink-Sicherheitsnachweis und begrenzt Pfade auf den Beleg-Root. Haushaltstrennung, Konten, Buchungen, Budgets, Sparziele, Offline-Queue und Recovery wurden erneut geprüft; vorhandene Tests decken Idempotenz, Konfliktabhängigkeiten, Haushaltssperren, Journal und Rollback ab. Es wurde kein weiterer nachweisbarer Fehler mit sicherem Änderungsumfang gefunden.

PR-Status: #6 UI/PDF-Divergenz, nicht übernommen; #32 Browser-Speicherschutz bereits abgedeckt; #33 Sparziel-/Transfer-Idempotenz enthalten; #34 Migration nicht freigegeben; #35 Browser-Backup-Rollback abgedeckt; #38 umfangreiche, teilweise redundante Phase-2-/Phase-3-Verträge, nicht unbesehen übernommen; #42 Dokumentationsplan berücksichtigt; #43 maßgeblicher Draft. Keine PRs wurden gemergt oder geschlossen. Konfliktauflösung durch automatische Merges wurde nicht durchgeführt.

Commit-/PR-Nachweis: PR-Head #43 laut GitHub API `8dfea354f0bdf23fb5dadf786390077850213b44`. Ein lokaler Git-Commit-SHA kann wegen fehlender Git-Installation nicht angegeben werden.

Teststatus:
- PASS — `node --test mobile/src/*.test.mjs mobile/tests/*.test.cjs` — 251/251, Exit 0.
- PASS — `npm.cmd test` im Backend — 15/15, Exit 0.
- PASS — `node --test tests/*.test.cjs scripts/*.test.cjs` — 485/485, Exit 0.
- Gesamt: 751/751 PASS.
- NOT_RUN — Expo-/Metro-Start, native SQLite, Android/iOS, echter Symlink-/Dateisystemlauf und Absturz-/Wiederaufnahmeprüfung; TCP/443 blockiert die Installation.

Technische Mergefähigkeit: GitHub meldet PR #43 derzeit als mergeable, aber die technische Abnahme ist nicht vollständig, weil native Tests, Expo-Installation und ein echter Dateisystem-/Recovery-Lauf fehlen. Daher keine Freigabeempfehlung für einen Merge nach `main`.


## Endgültige PR-/Head-Prüfung (2026-11-23)

### Neuer PR-Head

Der aktuelle GitHub-Head von PR #43 ist `2146b4ba019c54a6c5d695d5e8db51cd4020850f`. Gegenüber `8dfea354f0bdf23fb5dadf786390077850213b44` liegen genau zwei zusätzliche Commits und ausschließlich zwei Dokumentänderungen vor: `docs/CODEX-MASTERPLAN-7-PHASEN-UND-CHAT-UEBERGABE.md` (+5) und `docs/KONSOLIDIERUNGSBERICHT-2026-11-22.md` (+20). Es wurde kein Code geändert; die Regression wurde erneut ausgeführt.

### Datei-/Funktionsmatrix der offenen PRs

- **#6** — `.github/workflows/project-quality.yml`, `public-demo/index.html`, `public-demo/pdf-browser-extract.mjs`, PDF-/Statement-Skripte, Service Worker, Render-/PWA-Skripte und mehrere Dokumente. Diese Änderungen sind gegenüber dem Integrationsbranch divergent (+30/-672), betreffen überwiegend Browser/PDF/UI und enthalten Workflow-/Renderänderungen. Keine Übernahme in den mobilen Integrationsbranch; konkrete native Haushaltsfunktionen fehlen nicht nachweisbar.
- **#32** — `public-demo/atomic-preview-save.js`, Browser-UI/Service Worker und `scripts/atomic-preview-save.test.cjs`. Browser-Schutz ist im konsolidierten Browser-/Recovery-Teststand enthalten; keine mobile Übernahme erforderlich.
- **#33** — `mobile/App.js`, `mobile/src/database.js`, `scripts/savings-transfer-idempotency.test.cjs`. Sparziel-/Transfer-Idempotenz und exklusive Transaktionen sind im aktuellen Code/Tests enthalten; eine erneute Übernahme würde Duplikate/Konflikte erzeugen.
- **#34** — `mobile/src/database.js`, `scripts/savings-schema-migration.test.cjs`. Additive Schemaänderung/Migration bleibt bewusst nicht produktiv freigegeben; native SQLite-Abnahme fehlt.
- **#35** — `public-demo/backup-import-commit.js`, Browser-UI/Service Worker und Tests. Browser-Rollback ist abgedeckt; keine Aussage für natives SQLite/Expo.
- **#38** — sehr großer divergentet Branch (+877/-119), darunter `backend/phase2-snapshot-contract.test.js`, `mobile/pendingSync.js`, `mobile/App.js`, zahlreiche Phase-2/3-Vertragsmodule und Test-/Dokumentdateien. Die isolierten Vertragsmodule, Konflikt-/Mapping-/Preflight-Module sind im Integrationsstand teilweise bereits vorhanden; zentrale Synchronisierung, Migration, neue App-Oberfläche und Workflow-Dateien wurden nicht unbesehen übernommen.
- **#42** — ausschließlich Masterplan-/Übergabedokumentation; im Integrationsbericht/Masterplan berücksichtigt, kein zusätzlicher Code.
- **#43** — aktueller Integrationsbranch. Der Head-Vergleich zeigt seit `8dfea...` nur Dokumentänderungen; keine ungetestete Implementierung.

### Native Voraussetzungen

Erforderlich sind netzwerkfähiger HTTPS-Zugriff auf npm/Expo, Node/npm, installierte SDK-54-Abhängigkeiten, Android SDK/ADB plus Emulator oder USB-Gerät bzw. macOS/Xcode für iOS, Expo-Dateisystemadapter mit nachgewiesener Symlink-Sicherheit sowie ein kontrollierter synthetischer Wiederanlauf-Test mit isoliertem Journal. Keine dieser Voraussetzungen wurde durch Sicherheitsumgehungen hergestellt.

### Regression

- PASS — `node --test mobile/src/*.test.mjs mobile/tests/*.test.cjs` — 251/251, Exit 0.
- PASS — `npm.cmd test` — 15/15, Exit 0.
- PASS — `node --test tests/*.test.cjs scripts/*.test.cjs` — 485/485, Exit 0.
- Gesamt: 751/751 PASS.
- NOT_RUN — Expo/Metro/native Android/iOS, echter Symlink-/Dateisystemtest und echter Wiederanlauf.

Der aktuelle Branch enthält keine durch diese Prüfung verursachte Regression. Technische Mergebarkeit wird von GitHub nicht mit vollständiger nativer Abnahme gleichgesetzt; PR #43 bleibt daher ohne Mergefreigabe nach `main`.


## Masterplan-Gesamtprüfung (2026-11-23)

Die verbindlichen Quellen `CODEX-MASTERPLAN-7-PHASEN-UND-CHAT-UEBERGABE.md`, `GESAMTENTWICKLUNGSPLAN-UND-CHAT-UEBERGABE.md`, `finanzzentrale-anforderungen.md` und die Fachverträge wurden gegen den aktuellen konsolidierten Snapshot geprüft. Die Phasen werden nicht als abgeschlossen ausgegeben, wenn nur Vertragsmodule oder isolierte Node-Tests vorliegen.

Phasenstatus:

1. **Phase 1 – teilweise abgeschlossen:** Sicherheitsmodule, lokale Snapshot-Regression und read-only Backup-Preflight vorhanden; vollständiger Git-Checkout, Lock-/Expo-Installation, verifizierter Vollbackup mit Belegbytes und zweites Gerät fehlen.
2. **Phase 2 – teilweise:** lokale Finanzfunktionen, Konten, Buchungen, Budgets, Sparziele, Belege und Navigation vorhanden und synthetisch getestet; vollständige gemeinsame Haushaltsfreigaben, Zahler-/Kostenaufteilung, native UI-Abnahme und Design-E2E fehlen.
3. **Phase 3 – vorbereitet:** Offline-Verträge, Idempotenz, Konflikt-/Recovery-Gates und read-only Preflight vorhanden; Verschlüsselung, echter Export/Import, Zwei-Geräte-Sync, Neon-Architektur und produktiver Restore fehlen.
4. **Phase 4 – vorbereitet:** OCR-/Dateiverträge und lokale Belegprüfung vorhanden; native Kamera-, PDF- und OCR-Lauf mit Gerät fehlt.
5. **Phase 5 – vorbereitet:** textbasierte Sprachverträge vorhanden; native Mikrofon-/TTS-Adapter, Berechtigungen und Gerätestests fehlen.
6. **Phase 6 – Schutzmodule vorhanden:** 30-Tage-Regeln, Quarantäne-/Journal-/Recovery-Gates getestet; automatische Bereinigung bleibt deaktiviert, echtes SQLite-/Dateisystem-E2E fehlt.
7. **Phase 7 – offen:** vollständige Android-/iOS-, Accessibility-, E2E-, Beta- und Release-Abnahme nicht durchgeführt.

Private Datenpfade und Backend-Rechte-/Haushaltstests bestehen synthetisch; ein vollständiger nativer gemeinsamer Zwei-Personen-Haushalt mit Offline, Neustart und Restore wurde nicht ausgeführt und wird daher als NOT_RUN/BLOCKED geführt.

Regression auf dem verfügbaren Snapshot:

- PASS — `node --test mobile/src/*.test.mjs mobile/tests/*.test.cjs` — 251/251, Exit 0.
- PASS — `npm.cmd test` im Backend — 15/15, Exit 0.
- PASS — `node --test tests/*.test.cjs scripts/*.test.cjs` — 485/485, Exit 0.
- Gesamt: 751/751 PASS.
- BLOCKED/NOT_RUN — vollständiger Branch-Checkout auf lokalem Git, Expo/Metro, native Android/iOS, echter Zwei-Geräte-Restore/Sync, native OCR/Sprache und Cleanup-E2E.

Keine neuen Produktfunktionen oder produktiven Datenpfade wurden in diesem Durchlauf aktiviert.


## Phase 2 – gemeinsame Ausgabenregeln (2026-11-23)

Neu hinzugefügt: `mobile/src/sharedFinanceRules.mjs` und `mobile/src/sharedFinanceRules.test.mjs`. Der isolierte, plattformunabhängige Vertrag trennt Erfasser und tatsächlichen Zahler, verlangt Haushaltsmitgliedschaft, lässt nur vollständig freigegebene gemeinsame Einträge in bestätigte Summen einfließen und berechnet eine optionale feste Prozentaufteilung ausschließlich als Ziel-/Differenzwerte. Es entsteht kein automatischer Zahlungsauftrag und keine automatische Schuld.

Die Regel verarbeitet keine privaten Details außerhalb des übergebenen Datensatzes und mutiert weder Eingaben noch Mitglieder. Eine produktive Backend-/App-Anbindung ist bewusst noch nicht erfolgt; dafür fehlen ein versioniertes Schema für Zahler, Freigaben und Aufteilung sowie Backend-Contract-Tests und native Zwei-Personen-Abnahme.

Teststatus nach dem Schritt:
- PASS — `node --test mobile/src/*.test.mjs mobile/tests/*.test.cjs` — 256/256, Exit 0.
- PASS — `npm.cmd test` im Backend — 15/15, Exit 0.
- PASS — `node --test tests/*.test.cjs scripts/*.test.cjs` — 485/485, Exit 0.
- Gesamt: 756/756 PASS.
- NOT_RUN/BLOCKED — produktive gemeinsame Backend-Anbindung, Expo/Metro, native Android/iOS, Zwei-Personen-Sync/Restore.


## Phase 2 – versionierter Vertrag gemeinsame Buchungen (2026-11-23)

`sharedFinanceRules.mjs` wurde korrigiert: Kalenderdaten werden tatsächlich geprüft, Prozentaufteilungen verteilen Rest-Cents deterministisch und die Zielwerte summieren sich exakt zum Gesamtbetrag. `reviseSharedExpense` leert bei jeder Änderung bestehende Freigaben und erhöht die Version.

Neu im Backend: `backend/shared-finance-contract.js` mit Vertragsversion 1 und Tests. Der Vertrag prüft Haushalt, request_id, beteiligte Mitglieder, Erfasser, tatsächlichen Zahler, Datum, Sichtbarkeit, Freigaben und optionale Prozentaufteilung. Der Baustein ist absichtlich side-effect-frei: keine SQLite-Tabelle, keine Migration und keine produktive Endpoint-Aktivierung.

Damit sind die Fachregeln und der Backend-Vertrag synthetisch nachgewiesen; die produktive Server-/SQLite-/App-UI-Anbindung, Freigabe-/Korrektur-Endpoints und gemeinsame Auswertung bleiben der nächste Integrationsschritt, weil dafür ein versioniertes Persistenzschema und vollständige Backend-Rechte-/Konflikttests erforderlich sind.

Tests:
- PASS — `node --test mobile/src/*.test.mjs mobile/tests/*.test.cjs` — 259/259, Exit 0.
- PASS — `npm.cmd test` im Backend — 19/19, Exit 0 (15 bisherige + 4 Vertragsprüfungen).
- PASS — `node --test tests/*.test.cjs scripts/*.test.cjs` — 485/485, Exit 0.
- Gesamt: 763/763 PASS.
- NOT_RUN/BLOCKED — produktive gemeinsame UI-/SQLite-/Endpoint-Anbindung, Expo/Metro, native Android/iOS, Zwei-Personen-Sync/Restore.


## Phase-2-Persistenzschritt 2026-11-23

Implementiert und isoliert getestet:
- Version-1-SQLite-Schema in backend/shared-finance-store.js mit expliziter migrateSharedFinanceV1(db); Tabellen für gemeinsame Buchungen, Freigaben und Request-Deduplizierung.
- Atomare BEGIN IMMEDIATE-Schreibpfade für Erfassung, Freigabe und Korrektur; Haushalt-/Mitgliederprüfung, Idempotenz, Versionskonflikte und Freigabe-Reset bei Korrekturen.
- Gemeinsame Summen werden erst nach vollständiger Freigabe gezählt und nach tatsächlichem Zahler gruppiert.
- Mobile Regeln prüfen echte Kalenderdaten und verteilen Centbeträge ohne Rundungsdifferenz.

Testnachweis aus derselben Arbeitskopie: node --test mobile/src/*.test.mjs mobile/tests/*.test.cjs PASS 259/259 (Exit 0); npm.cmd test PASS 22/22 (Exit 0); node --test tests/*.test.cjs scripts/*.test.cjs PASS 485/485 (Exit 0). Gesamt 766/766 PASS.

Bewusst noch nicht als produktive Integration gemeldet: der Store ist nicht in backend/server.js verdrahtet, es gibt keine produktive SQLite-Migration, und mobile/App.js/UI nutzt die neuen gemeinsamen Buchungspfade noch nicht. Expo, Metro, native SQLite, echte Zwei-Geräte-Synchronisierung und Android/iOS bleiben NOT_RUN/BLOCKED.


## Phase-2-Backendintegration 2026-11-23

Sicher integriert und isoliert getestet:
- shared-finance-store.js bindet Freigaben an die Buchungsversion; Freigaben alter Versionen werden nicht gezählt.
- shared-finance-endpoints.js verwendet ausschließlich einen serverseitigen Membership-Provider. Clientseitige Mitgliederlisten werden ignoriert.
- Erfassung, Freigabe, Korrektur und Auswertung prüfen Haushalt, Berechtigung, Idempotenz und Versionskonflikte; Korrekturen bleiben transaktional.
- Synthetische Zwei-Personen-Tests decken private/zugelassene Haushaltsmitgliedschaft, fremde Haushalte, stale approvals und Rollback-/Konfliktpfade ab.

Tests: Mobile 259/259 PASS (Exit 0), Backend 25/25 PASS (Exit 0), Browser/Security/Recovery 485/485 PASS (Exit 0), Gesamt 769/769 PASS.

Grenze: Der Endpoint-Adapter ist isoliert testbar, aber noch nicht in den laufenden HTTP-Server oder mobile/App.js verdrahtet. Es wurde keine produktive Migration ausgeführt. Expo, native SQLite, Android/iOS und echte Zwei-Geräte-Synchronisierung bleiben NOT_RUN/BLOCKED.


## Phase-2-HTTP-Integration 2026-11-23

backend/server.js bindet die Shared-Finance-Routen jetzt optional hinter SHARED_FINANCE_EXPERIMENTAL=1 ein. Die Identität kommt ausschließlich aus der bestehenden Bearer-Sitzung. Die Membership-Auflösung liest serverseitig members; Clientfelder wie actorId oder Mitgliederlisten werden nicht verwendet. Routen: gemeinsame Erfassung, Freigabe, Korrektur und Auswertung. Die experimentelle Schicht nutzt ausschließlich eine isolierte V1-Testmigration und ist standardmäßig deaktiviert.

HTTP-Test mit zwei synthetischen Personen: Registrierung, Sitzung, Haushaltseinladung, Beitritt, gemeinsame Buchung, beidseitige Freigabe, Auswertung und stale-version rejection PASS.

Teststatus: Mobile 259/259 PASS, Backend 26/26 PASS, Browser/Security/Recovery 485/485 PASS, Gesamt 770/770 PASS; alle Exit 0. mobile/App.js ist noch nicht an diese HTTP-Routen angeschlossen. Expo/native Gerätetests bleiben BLOCKED/NOT_RUN.


## Phase-2-Mobileintegration 2026-11-23

Die bestehende mobile Haushaltsnavigation lädt jetzt SharedFinancePanel innerhalb der bereits vorhandenen Haushaltsansicht. householdApi.js besitzt dafür Methoden für Erfassung, Freigabe, Korrektur und Summary. Die Oberfläche zeigt Erfasser-/Zahlerkontext, verlangt explizite Freigaben, erlaubt eine versionierte Korrektur und zeigt nur freigegebene gemeinsame Summen. Private Einträge werden nicht in diese Summary übernommen.

Lade-/Busy-Zustand, fehlende Verbindung, 401-Sitzungsablauf, 403-Rechteentzug und 409-Versionskonflikt werden angezeigt; der bestehende Reload-/Sessionpfad bleibt maßgeblich. Die UI verwendet keine clientseitige actorId für die Serveridentität.

Tests: Mobile 259/259 PASS (Exit 0), Backend 26/26 PASS (Exit 0), Browser/Security/Recovery 485/485 PASS (Exit 0), Gesamt 770/770 PASS.

Native Expo-/Metro-/SQLite-/Android-/iOS-Tests und ein echter UI-Lauf mit zwei Geräten bleiben BLOCKED/NOT_RUN. Das Backend-Flag SHARED_FINANCE_EXPERIMENTAL bleibt standardmäßig deaktiviert.


## Phase-2-End-to-End-Prüfung und Kostenaufteilung 2026-11-23

Die freiwillige Kostenaufteilung ist jetzt nicht nur Vertragslogik: SharedFinancePanel erfasst bei zwei Mitgliedern Prozentanteile, der Endpoint validiert exakt 100 %, shared-finance-store persistiert die Aufteilung und die gemeinsame Summary zeigt sie erst nach vollständiger beidseitiger Freigabe.

Der isolierte HTTP-Ablauf mit zwei synthetischen Personen umfasst Registrierung/Login, Haushaltserstellung, Einladung/Beitritt, gemeinsame Erfassung mit Zahler, Freigaben, Aufteilung, Summary und stale-version rejection. Private Einträge bleiben außerhalb der gemeinsamen Summary. Sitzungs-/Rechtefehler und Versionskonflikte werden als Fehlerzustände behandelt.

Testnachweis: Mobile/SQLite 259/259 PASS (Exit 0), Backend 27/27 PASS (Exit 0), Browser/Security/Recovery 485/485 PASS (Exit 0), gesamt 771/771 PASS.

BLOCKED/NOT_RUN: echter mobiler Bildschirm-/Expo-Lauf, native SQLite, Android/iOS, Offline-UI mit realem Gerät und Zwei-Geräte-Abnahme. Das experimentelle Backend-Flag wurde ausschließlich im isolierten HTTP-Test aktiviert und bleibt standardmäßig deaktiviert.


## Phase-2-Fortsetzung – centgenaue Aufteilungsziele 2026-11-23

Die gemeinsame Summary liefert neben Prozentanteilen jetzt pro freigegebener Buchung auch centgenaue target_cents je Mitglied. Die letzte Person erhält deterministisch den Restcent; die Summe bleibt exakt gleich dem Buchungsbetrag. Isolierter Backend-Test ergänzt.

PASS: Mobile 259/259, Backend 27/27, Browser/Security/Recovery 485/485, gesamt 771/771, Exit 0. Native, Offline-Gerät und echte Zwei-Geräte-Abnahme bleiben BLOCKED/NOT_RUN.

## Daten- und Neon-Migrationsprüfung 2026-11-23

### Browser-Dateninventar

Die Browser-Demoversion verwendet derzeit mehrere getrennte Speicherbereiche:

- localStorage `haushaltsapp-browser-preview-v1`: `accounts`, `entries`, `fixed`, `categories`, `transfers`, `savingsGoals`, `plannedIncome`, `variableBudgets`, `reconciliation`, `contractPaymentAssignments`, `deferredContractReviews`, `changeHistory`, `mode` und weitere im Snapshot enthaltene Felder.
- localStorage `haushaltsapp-browser-preview-v1-previous`: lokaler Rückgängig-/Vorherstand.
- localStorage `haushaltsapp-browser-preview-v1-receipt-archive`: Belegmetadaten ohne aktive Buchung.
- IndexedDB `haushaltsapp-demo-receipts-v1`, Store `images`: Original-Belegbilder; nicht bloß Metadaten.
- IndexedDB `haushaltsapp-demo-statement-docs-v1`, Store `documents`: lokale CSV-/Text-Kontoauszugsdateien einschließlich Dateiobjekt und Metadaten.
- Recovery-/Staging-/Journal-Datenbanken der isolierten Backupmodule: müssen bei einem laufenden Restore als temporärer Zustand inventarisiert, aber nicht als fachlicher Cloud-Bestand übernommen werden.

Ein vollständiges Backup muss außerdem Exportversion, Hashes, Haushalts-/Privatzuordnung, Buchungs-/Transferbeziehungen, Belegreferenzen, Originalbytes, ausstehende Offline-Aufträge, Konflikte, Freigaben und Wiederherstellungsjournal berücksichtigen.

### Aktuelle Backup-Abdeckung

Der sichtbare Export mit Fotos erzeugt Format `haushaltsapp-demo-backup`, Version 3, mit `data`, `archive` und `photos`. Er validiert Fotoanzahl, Größen, MIME, Zuordnung und Bytes. Die lokale Restore-Logik prüft Version und Struktur, schreibt den vorherigen localStorage-Stand als Rückgängig-Kopie, verwendet den getesteten Commit-Helper und schützt vor konkurrierender Änderung.

Die isolierten v4-Module prüfen zusätzlich SHA-256-Manifeste, Dokumentmetadaten, Staging, Journal, Snapshots, Rollback und Recovery. Sie sind nicht vollständig in den sichtbaren Demo-Export verdrahtet. Insbesondere sind die Kontoauszugs-/Dokument-IndexedDB und laufende Offline-/Sync-Warteschlangen nicht durch den sichtbaren v3-Export nachgewiesen abgedeckt. Ein Export ohne Fotos ist für Datensätze mit `photoStored` ausdrücklich unvollständig.

### Tatsächlicher Testnachweis

- `node --test tests/backup-v4-*.test.cjs scripts/backup-import-commit.test.cjs`: **PASS 229/229**, Exit 0.
- Die vollständige bisherige Regression bleibt dokumentiert mit Mobile 259/259, Backend 27/27 und Browser/Security/Recovery 485/485 PASS; in diesem Prüflauf wurde zusätzlich die fokussierte Backup-/Recovery-Suite ausgeführt.
- Echter Browser mit realem IndexedDB, harter Prozessabsturz, Safari/iOS und vollständiger Geräte-Restore: **NOT_RUN/BLOCKED**.

### Sicherer Neon-Migrationsplan, noch ohne Ausführung

1. Einen unveränderlichen, versionierten Export je Datenwelt erzeugen: Browser localStorage plus beide IndexedDB-Bereiche, mobile SQLite plus Belegbytes und Offline-Outbox, Backend-SQLite plus Sitzungs-/Rechteinventar ohne Passwörter oder Tokens.
2. Export vor Übertragung fail-closed prüfen: Schema-/Exportversion, eindeutige IDs, Haushaltstrennung, SHA-256, Fremdschlüssel, Belegpfade, vollständige Outbox und Konfliktstatus.
3. Eine separate Neon-Entwicklungsbranch für die Haushaltsapp verwenden. Keine CFS-Zockt-Datenbank und keine gemeinsame Produktionsinstanz verwenden.
4. Postgres-Zielschema mit Haushalten, Mitgliedschaften/Rollen, privaten Buchungen, gemeinsamen Buchungen, Freigaben, Buchungsversionen, Konten, Budgets, Sparzielen, Transfers, Belegmetadaten, Outbox-/Idempotenzschlüsseln und Konfliktjournal definieren. Belegbytes gehören in geschützten privaten Objektspeicher; Neon hält Hash, Größe, MIME und Referenz.
5. Erst in einer synthetischen Neon-Branch importieren; jede Zeile und jeder Blob erhält Herkunft, Exportversion und Prüfsumme. Ein Import ist erst erfolgreich, wenn Summen, Beziehungen und Hashinventar erneut stimmen.
6. Browserdaten niemals durch einen leeren oder unvollständigen Cloudbestand ersetzen: Cloud-Sync startet nur mit explizitem Besitz-/Haushaltsabgleich, vollständigem Inventar und nichtleerem geprüften Ziel. Bei leerem Ziel bleibt der lokale Bestand unverändert; bei Konflikten wird angehalten und ein Merge-/Reviewpfad verwendet.
7. Rückfall: lokale Originaldaten, Exportdatei, Belegbytes, Outbox und vorheriger Snapshot bleiben unverändert und separat. Erst nach manueller Abnahme darf ein synchronisierter Zustand als neuer Primärbestand markiert werden.
8. Produktionsmigration, Neon-Provisionierung, Secrets, Object Storage und Deployment bleiben bis zu einer ausdrücklichen Freigabe ausgesetzt.

### Verbleibende Voraussetzungen und Risiken

- Ein vollständiger Exportvertrag über alle Browser-IndexedDB-Daten fehlt.
- Offline-Outbox und Konfliktjournal müssen als eigener Datenbereich exportierbar werden.
- Ein echter Browser-/IndexedDB-Restore und ein Zwei-Geräte-Test fehlen.
- Neon-Schema, Verschlüsselungs-/Schlüsselkonzept und privater Belegspeicher sind noch nicht implementiert.
- Es gibt keinen Nachweis, dass ein leerer Cloudbestand im produktiven Sync bereits durch einen Non-empty-/provenance-Gate blockiert wird; deshalb darf noch kein Cloud-Sync aktiviert werden.
- Automatische Migration, produktive Datenänderung und Deployment wurden nicht ausgeführt.


## Backup-v4-Gesamtvertrag und Restore-Integration 2026-11-23

Neu ergänzt:

- `public-demo/backup-v4-contract.js` definiert den fail-closed Vertrag `haushaltsapp-demo-backup-v4`, Version 4.
- Der Vertrag umfasst Haushalts-Snapshot, Belegarchiv, Foto- und Dokumentreferenzen mit SHA-256, Offline-Outbox und Konfliktjournal.
- Doppelte Referenzen, unbekannte Versionen, fehlende Inventare, ungültige IDs und unvollständige Outbox-/Konfliktzeilen werden vor einem Restore abgewiesen.
- `public-demo/backup-v4-restore.js` verarbeitet optional Outbox und Konfliktjournal zusätzlich zu Fotos, Dokumenten und Haushaltsdaten. Die bisherige Drei-Store-Schnittstelle bleibt kompatibel.
- Alle Stores werden vor dem ersten Schreiben gesichert; Fehler führen zur Rücksetzung der bereits geschriebenen Stores.

Testnachweise:

- Fokussierte v4-Suite: **PASS 53/53**, Exit 0.
- Mobile/SQLite: **PASS 259/259**, Exit 0.
- Backend: **PASS 27/27**, Exit 0.
- Browser/Security/Recovery: **PASS 489/489**, Exit 0.
- Dieser Lauf: **828/828 PASS**.

Im isolierten v4-Vertrag geschützt: Haushalts-Snapshot, Archiv, Fotos, Dokumente, SHA-256-Referenzen, Offline-Outbox und Konfliktjournal. Noch nicht vollständig produktiv angeschlossen sind sichtbarer Browser-Export, nativer Expo-SQLite-Export und Cloud-/Neon-Sync. Ein leerer Cloudbestand darf weiterhin lokale Daten nicht ersetzen.


## Phase 1.1 – Technisches Dateninventar 2026-11-23

### Mobile SQLite

Hauptdatenbank: `haushaltsplaner.db`, aktiviert mit `PRAGMA foreign_keys=ON`. Es gibt keine zentrale `PRAGMA user_version`; das Schema wird über `CREATE TABLE IF NOT EXISTS`, `ALTER TABLE` und lazy `ensure...`-Funktionen fortgeschrieben. Das ist für eine spätere versionierte Backup-/Migrationsstrecke relevant.

| Tabelle | Zweck / Schutz | Persistenzstatus |
|---|---|---|
| `households` | Haushalte, numerische ID und Name | dauerhaft |
| `categories` | globale Kategorien und optionale Eltern | dauerhaft; bewusst nicht künstlich haushaltsgebunden |
| `merchants` | Händlername und Land, eindeutige Kombination | dauerhaft |
| `entries` | Einnahmen/Ausgaben je Haushalt, Betrag, Datum, Händler, Beschreibung | dauerhaft |
| `allocations` | Aufteilung einer Buchung auf Kategorien | dauerhaft |
| `budgets` | Haushaltsbudget je Kategorie und Zeitraum | dauerhaft |
| `financial_accounts` | manuelle Konten, Saldo, Stichtag, Bankname | dauerhaft |
| `recurring_costs` | wiederkehrende Kosten und Fälligkeit | dauerhaft |
| `loans` | Kredite, Restbetrag, Rate, Fälligkeit; spätere Detailspalten | dauerhaft |
| `settings` | haushaltsbezogene Detailstufe | dauerhaft |
| `savings_goals`, `savings_deposits` | Sparziele, Einzahlungen und optionale Quellkonten | dauerhaft |
| `local_documents` | Belegmetadaten, relativer Pfad und optionale Buchungsreferenz | dauerhaft; Originalbytes getrennt |
| `booking_operation_keys` | haushaltsbezogene Idempotenz für Buchungsoperationen | dauerhaft, synchronisationsrelevant |
| `account_booking_links` | Verknüpfung Buchung/Konto und Saldoänderung | dauerhaft |
| `account_transfers` | Umbuchungen zwischen Konten | dauerhaft |
| `account_balance_adjustments` | Journal für manuelle Saldoänderungen | dauerhaft, auditrelevant |
| `household_modules` | aktivierte Haushaltsmodule | dauerhaft |
| `joint_plan`, `joint_plan_budgets` | gemeinsame Planungsanteile und Budgets | dauerhaft |

Ergänzende Schemafunktionen erzeugen bzw. erweitern Tabellen erst bei Nutzung. Diese lazy Tabellen müssen beim Export durch ein tatsächliches Schema-/Inventarprotokoll erfasst werden.

### Mobile Offline- und Konfliktdaten

Separate Datenbank: `haushaltsapp_pending_dev.db`.

| Tabelle / Speicher | Struktur und Zweck | Einordnung |
|---|---|---|
| `pending` | `id`/Request-ID, `owner`, `kind`, `household_id`, leerer SQLite-Payload-Platzhalter, `created_at` | dauerhaft bis bestätigt; Outbox-Metadaten |
| `pending_conflicts` | `request_id`, `owner`, `kind` | dauerhaft bis Konfliktbearbeitung |
| Expo SecureStore | verschlüsselter Payload je Request-ID sowie `pending_staging_<owner>` | dauerhaft/Recovery-relevant; nicht durch SQLite allein gesichert |
| Outbox-Replay | Request-ID, Eigentümer, Haushalt, Payload-Signatur und Abhängigkeiten | Synchronisationsmetadaten |

Die SQLite-Outbox und die SecureStore-Payloads müssen gemeinsam inventarisiert und konsistent gesichert werden. Nur die Tabelle ohne SecureStore-Inhalt ist kein vollständiges Backup.

### Browser-Speicher

| Speicher | Daten | Einordnung |
|---|---|---|
| localStorage `haushaltsapp-browser-preview-v1` | Haushalts-Demo-Snapshot: Konten, Buchungen, Fixkosten, Kategorien, Transfers, Sparziele, geplante Einnahmen/Budgets, Freigabe-/Historienfelder | dauerhaft |
| localStorage `...-previous` | vorheriger Snapshot für Rückgängig-/Rollback | dauerhaft solange vorhanden; Wiederherstellungsschutz |
| localStorage `...-receipt-archive` | Belegmetadaten ohne aktive Buchung | dauerhaft |
| IndexedDB `haushaltsapp-demo-receipts-v1`, Store `images` | Originalfotos als Blob | dauerhaft |
| IndexedDB `haushaltsapp-demo-statement-docs-v1`, Store `documents` | CSV-/Text-/Dokumentdateien und Metadaten | dauerhaft |
| IndexedDB `haushaltsapp-demo-restore-journal-v1/v2`, Store `journal` | offene Restore-/Recovery-Journale | temporär-operativ, bei offenem Vorgang sicherheitsrelevant |
| IndexedDB `haushaltsapp-demo-binary-staging-v2`, Store `staged` | staged Binärdaten vor Commit | temporär-operativ, bis Commit/Recovery abgeschlossen |

Der sichtbare Export v3 deckt den Haushalts-Snapshot, Archiv und optional Fotos ab. Die Dokument-IndexedDB, Offline-Outbox und Konfliktinformationen sind dort nicht nachgewiesen integriert.

### Backend-SQLite

Datei: `backend/dev.sqlite` beziehungsweise `DB_PATH`. Tabellen:

- `users`, `sessions`: Benutzer, Passwort-Hash, Sitzungs-Hash und Ablaufzeit.
- `households`, `members`, `invitations`: Haushalte, Rollen, Einladungen und Token-Hashes.
- `personal_entries`: private Buchungen nach Eigentümer.
- `household_entries`: gemeinsame Buchungen mit Haushalt, Erfasser und Sichtbarkeit.
- `request_dedup`: Benutzer-/Request-ID, Payload-Hash und Ergebnis-ID zur Idempotenz.
- `shared_bookings_v1`: Erfasser, Zahler, Betrag, Datum, Aufteilung und Versionsnummer.
- `shared_booking_approvals_v1`: Freigaben je Buchungsversion.
- `shared_request_dedup_v1`: Idempotenz für Shared-Finance-Anfragen.

Backend-Sitzungen, Passwort-Hashes, Rollen, Freigaben, Versionsstände und Idempotenzschlüssel sind für eine konsistente Sicherung relevant; Sitzungstokens selbst dürfen nicht als exportierbare Nutzdaten behandelt werden.

### Konsistenzgruppen beim Export/Restore

1. Haushalts-Snapshot, Haushaltsarchiv und zugehörige Metadaten.
2. Foto-/Dokumentmetadaten und Originalbytes einschließlich SHA-256 und relativer Pfade.
3. Mobile Outbox-Tabelle, SecureStore-Payloads, Stagingmarker und Konfliktzeilen.
4. Buchungen, Aufteilungen, Kontoverknüpfungen, Umbuchungen und Saldojournal.
5. Sparziele und Einzahlungen einschließlich Quellkonto-Referenzen.
6. Backend-Mitgliedschaften, Rollen, Buchungsversionen, Freigaben und Idempotenzprotokolle.

Recovery-Journal und Staging sind keine fachlichen Clouddaten, müssen während eines laufenden Restore aber vor jedem Schreiben gesichert und nach erfolgreichem Commit kontrolliert bereinigt werden. Bei offenem Journal darf kein neuer Restore beginnen.

### Abdeckung und offene Lücken

- **Dauerhaft zu sichern:** alle oben genannten fachlichen Tabellen, Browserdaten, Belegbytes, Outbox-Payloads, Konflikte, Idempotenz- und Versionsinformationen.
- **Nur temporär-operativ:** Recovery-Journal, Binary-Staging und laufende Locks; diese müssen für Wiederanlauf/rollback erhalten, aber nicht als fachlicher Bestand migriert werden.
- **Noch nicht vollständig integriert:** v4-Gesamtexport in `public-demo/index.html`, Dokument-IndexedDB im sichtbaren Export, native SQLite-/SecureStore-Exportadapter, Backend-Exportadapter und vollständige Provenienzprüfung.
- **Versionsrisiko:** Mobile SQLite besitzt keine zentrale Schema-Version; mehrere Tabellen werden lazy erzeugt oder erweitert. Ein zukünftiger Export muss deshalb Schemafingerprint und vorhandene Tabellen/Spalten mitschreiben.

Status dieses Arbeitspakets: **Inventar dokumentiert, keine neue Implementierung, keine produktiven Daten verändert. Phase 1 bleibt offen.**


## Phase 1.4a – Isolierter Browser-Exportkern 2026-11-23

Umgesetzt wurden ausschließlich ein interner, nicht an die Oberfläche angeschlossener Browser-Exportkern und synthetische Tests:

- public-demo/backup-v4-browser-export.js verwendet die bestehenden Household-, Foto-, Dokument- und Binary-Manifest-Adapter.
- Erfasst werden alle erwarteten Browserbereiche, auch leere Bestände: aktueller Haushalts-Snapshot, vorheriger Snapshot, Belegarchiv, Foto-IndexedDB und Dokument-IndexedDB.
- Der Export bricht bei unlesbaren Adaptern, ungültigem JSON, fehlenden Dokumentdaten, Größen-/Metadatenabweichungen, ungültigen Dateien oder fremden Quellenklassen ab.
- Das Manifest wird über die vorhandene SHA-256-Logik erzeugt und prüft Dateireferenzen, Größen, MIME-Typen und Dokumentmetadaten.
- Das Ergebnis ist ausdrücklich source_complete=true, aber ready_for_user_export=false und requiresEncryption=true; es gibt keinen Download, keine Dateiablage und keine sichtbare UI-Anbindung.
- Der sichtbare v3-Export wurde nicht verändert.

Tests:

- node --test tests/backup-v4-browser-export.test.cjs tests/backup-v4-contract.test.cjs tests/backup-v4-binary-manifest.test.cjs: PASS 28/28, Exit 0.
- Mobile/SQLite: PASS 259/259, Exit 0.
- Backend: PASS 27/27, Exit 0.
- Browser/Security/Recovery: PASS 495/495, Exit 0.
- Regression dieses Arbeitspakets: 781/781 PASS.

Offen bleiben Verschlüsselung, die sichtbare Exportanbindung, Mobile-/SecureStore-/Backend-Adapter, echte Browser-/IndexedDB- und Gerätetests sowie eine echte Restore-Abnahme. Phase 1 bleibt offen.


## Phase 1.4b – Isolierte Backup-v4-Verschlüsselung 2026-11-23

Implementiert wurden ausschließlich ein isolierter AES-256-GCM-Container und synthetische Negativtests:

- `public-demo/backup-v4-crypto.js` verwendet die etablierte Web-Crypto-API, AES-256-GCM, 12-Byte-Zufallsnonces und authentifizierte AAD.
- AAD bindet Format, Container-Version, Quellenklasse, Export-ID und Manifest-Hash.
- Containerformat: `haushaltsapp-backup-v4-encrypted`, Version 1, `key_mode=external-key`; es enthält keine Passwörter oder Klartextschlüssel.
- Containergröße ist auf 64 MiB Klartext begrenzt; Container-, Quellen- und Manifestwerte werden fail-closed validiert.
- Die Passwortableitung ist bewusst BLOCKED: In der geprüften Arbeitskopie ist keine verlässlich verfügbare Argon2id-Bibliothek für Browser und Expo vorhanden. Es wurde kein unsicherer Ersatz implementiert.
- Die Komponente schreibt weder localStorage/IndexedDB/SQLite noch Logs und ist nicht mit Export, Download oder Restore verbunden.

Tests:

- `node --test tests/backup-v4-crypto.test.cjs`: **PASS 7/7**, Exit 0.
- Mobile/SQLite: **PASS 259/259**, Exit 0.
- Backend: **PASS 27/27**, Exit 0.
- Browser/Security/Recovery: **PASS 502/502**, Exit 0.
- Regression dieses Arbeitspakets: **788/788 PASS**.

Offen bleiben eine geprüfte Argon2id-Integration, echte Browser-/Expo-Gerätetests, Schlüsselverlust-/Biometrieabnahme und die spätere Kopplung an den Exportkern. Ohne Argon2id und Schlüsselkonzept wird kein Passwortexport für Endnutzer freigegeben. Phase 1 bleibt offen.


## Phase 1.4d – Isolierte Chunk-Verschlüsselung 2026-11-23

Ergänzt wurden `public-demo/backup-v4-chunks.js` und die Erweiterung von `backup-v4-crypto.js`. Die Chunkschicht verwendet ausschließlich AES-256-GCM der bestehenden Komponente. Ein manifestgebundener Streaming-Plan prüft maximal 8 MiB pro Chunk, 512 Chunks und 4 GiB Gesamtgröße. Chunk-AAD bindet Container-ID, Quellenklasse, Index, Gesamtanzahl, Gesamtgröße und Klartext-Hash. Entschlüsselung schreibt nur in einen isolierten Staging-Sink und committet erst nach vollständiger Reihenfolge-, Hash-, Größen-, Nonce- und Vollständigkeitsprüfung.

Tests: Chunk-/Crypto-Fokus 12/12 PASS, Exit 0; Mobile 259/259 PASS; Backend 27/27 PASS; Browser/Security/Recovery 507/507 PASS. Gesamt 793/793 PASS. Keine UI-, Download-, Produktionsrestore- oder v3-Änderung. Argon2id bleibt BLOCKED.


## Phase 1.4e – Isolierte Browser-v4-/Chunk-Integration 2026-11-23

Der bestehende Browser-v4-Exportkern ist jetzt isoliert mit der vorhandenen AES-256-GCM-Chunkschicht verbunden. Das interne Ergebnis enthält Haushalts-Snapshot, Belegarchiv, Originalfotos und Dokumentdateien in einem manifestgebundenen Browsercontainer. Die Entschlüsselungsprüfung verifiziert alle Chunks, rekonstruiert die synthetischen Browserdaten und prüft das bestehende Binary-Manifest; es gibt keinen Schreibadapter.

Die Adapter liefern derzeit vollständige Snapshots statt eines echten Byte-Streams. Das Modul markiert deshalb `buffering: adapter-snapshot-not-streaming` und `production_ready: false`. 4-GiB-Backups sind konzeptionell chunkfähig, aber mit den aktuellen Browseradaptern noch nicht produktionsreif.

Tests: fokussierte Integrations-/Chunk-/Crypto-Suite 21/21 PASS; Mobile 259/259 PASS; Backend 27/27 PASS; Browser/Security/Recovery 511/511 PASS. Gesamt 797/797 PASS. Argon2id bleibt BLOCKED; sichtbarer v3-Export und Import blieben unverändert.


## Phase 1.4f – Speicherschonende Browser-Binäradapter 2026-11-23

Die Foto- und Dokumentadapter besitzen jetzt einen begrenzten Lesepfad über Blob-Slices. Die Adapter lesen je Schritt maximal die angeforderte Chunkgröße (Default 64 KiB; Obergrenze 8 MiB), unterstützen Abbruchsignale und brechen bei Lesefehlern oder Größenabweichungen fail-closed ab. Der Lesepfad kann direkt an die bestehende Chunk-Manifest-/AES-GCM-Schicht übergeben werden.

Die bestehende Snapshot- und Exportstrecke bleibt unverändert. Das Binary-Manifest und der Browser-Integrationskern puffern für die vollständige Dateihash-/JSON-Prüfung weiterhin Daten; deshalb ist die Gesamtspeichernutzung nicht konstant und der Export nicht produktionsreif. Der neue Adapterpfad selbst benötigt höchstens einen aktuellen Slice plus Reader-/Hashpuffer; ein vollständiger Speicherbedarf des Gesamtsystems ist damit nicht behauptet.

Tests: Binary-Stream-Fokus 4/4 PASS; fokussierte Gesamtprüfung 25/25 PASS; Mobile 259/259 PASS; Backend 27/27 PASS; Browser/Security/Recovery 515/515 PASS. Gesamt 801/801 PASS. Keine UI-, Download-, Restore- oder v3-Änderung.
