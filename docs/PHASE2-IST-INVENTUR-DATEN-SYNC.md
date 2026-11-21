# Phase 2 – Quellcode-Inventur und erste Architekturentscheidung

Stand: 20.11.2026. Quellcode geprüft auf Branch `plan/phase2-zentrale-speicherung-2026-11-20`. **Nur Analyse; keine produktiven Änderungen.**

## 1. Drei derzeit getrennte Datenwelten

| Bereich | Ist-Speicher | Daten und Identitäten | Grenzen |
| --- | --- | --- | --- |
| Browser-PWA `public-demo/index.html` | `localStorage` für App-Zustand und Belegarchiv; `IndexedDB` für Bilddateien | Konten, Buchungen, Fixkosten, Kategorien, Einstellungen und Belege | Keine zentrale Synchronisierung oder gesicherte Identität zum Backend. |
| Expo-App `mobile/src/database.js` | Lokales `expo-sqlite` in `haushaltsplaner.db`; Belegdateien im App-Dateisystem | Haushalte mit **INTEGER**-IDs, Konten, Buchungen, Zuordnungen, Budgets, Ziele, lokale Dokumente | Keine automatische Gleichsetzung mit Backend-Haushalten; bestehende Daten dürfen nicht implizit migriert oder überschrieben werden. |
| Entwicklungsbackend `backend/server.js` | Node `node:sqlite`, Standarddatei `backend/dev.sqlite` oder `DB_PATH` | Benutzer, Sessions, Haushalte und Mitglieder, Einladungen, persönliche und gemeinsame Buchungen, Deduplizierung | **Entwicklungsbackend**, kein freigegebener Produktionsdienst, kein zentrales Beleg-/Konten-/Budgetmodell. |

## 2. Bereits implementierte Sync-Bausteine (nicht neu erfinden)

- `backend/server.js`: `POST /personal-entries` und `POST /households/:id/entries` mit `request_id` und Deduplizierung; `PATCH` mit `expected_version`; wiederholbare Löschendpunkte; `POST /sync/receipts` für bestätigte Mutationen und `GET /sync/snapshot` für persönlichen und berechtigten gemeinsamen Stand.
- `backend/server.js`: `membership()`, `admin()` und `entryDTO()` für Haushaltsrechte und Reduktion privater Details (`private_shared_funds`). Diese Schutzgrenzen dürfen beim Sync nicht umgangen werden.
- `mobile/src/householdApi.js`: API-Client für Authentifizierung, Snapshot, Acknowledgements, Buchungen und Mitgliedschaft.
- `mobile/src/pendingSync.js`: persistente Offline-Outbox `haushaltsapp_pending_dev.db`, Kontozuordnung, `request_id`, Wiederanlauf nach Crash, Konfliktliste und serialisierter Replay; neue Payloads im OS-geschützten SecureStore, nicht in unverschlüsseltem Queue-Text.
- `mobile/README.md` weist ausdrücklich auf fehlende vollständige Zwei-Wege-Synchronisation und fehlende produktive Cloud-Sync-Freigabe hin.

## 3. Konkrete Integrationslücken

1. **ID-Domänen:** Lokale Haushalte sind Integer-IDs, Backend-Haushalte Text-IDs. Es braucht eine explizite, pro Nutzer validierte Zuordnung. Niemals anhand von Namen oder zufälliger Zahlenähnlichkeit zusammenführen.
2. **Modellumfang:** Backend kennt derzeit persönliche/gemeinsame Buchungen; lokale App kennt zusätzlich Konten, Splits/Allokationen, Budgets, Sparziele, Darlehen und Belege. Browser-Demo hat weitere lokale Felder. Der bestehende Snapshot bildet keine vollständige App-Sicherung ab.
3. **Sync-Semantik:** Bestehende Outbox und Versionen sind eine gute Grundlage, aber kein allgemeines Änderungsjournal/Pull-Cursor für alle Entitäten. Konflikte und Lösch-Tombstones müssen für neue Entitätstypen separat spezifiziert werden.
4. **Dateien:** `mobile/src/receiptFiles.js` validiert PDF/JPG/PNG bis 15 MiB; lokale Dokument-Metadaten liegen in `local_documents`. Es gibt noch keinen freigegebenen zentralen verschlüsselten Blob-Speicher mit serverseitiger Berechtigung.
5. **Sicherheit/Betrieb:** `backend/README.md` warnt vor öffentlichem Einsatz ohne HTTPS-Terminator, Produktionshärtung, verifiziertes Backup-/Löschkonzept und sichere Konfiguration. Die vorhandene Render-Site ist statisch, kein produktiv autorisierter Sync-Server.
6. **Backup-Integrationsgrenze:** Die produktive Demo `public-demo/index.html` akzeptiert derzeit `haushaltsapp-demo-backup` mit Version 1–3. Die neuen `backup-v4-*.js` sind isolierte Bausteine und Testseiten, nicht automatisch der produktive Importpfad. Die erfolgreiche Phase-1-Testabnahme ist keine bestätigte V4-Integration oder Wiederherstellung echter Dateien.

## 4. Datenmapping – erster Entwurf

| Entität | Browser | Expo SQLite | Backend | Entscheidung vor Umsetzung |
| --- | --- | --- | --- | --- |
| Haushalt | lokaler Zustand | `households.id INTEGER` | `households.id TEXT` | getrennte lokale/remote IDs mit expliziter Zuordnung |
| Buchung | `entries` | `entries`, `allocations` | `personal_entries`, `household_entries` | privater/gemeinsamer Scope, Zuordnungen, stabile Mutation-IDs |
| Konto | `accounts` | `financial_accounts` | fehlt | serverseitige Autorisierung und Kontensaldo-Ableitung |
| Budget | lokal | `budgets` | fehlt | eindeutiger Scope und Monats-/Versionsschlüssel |
| Beleg | Archiv/IndexedDB | `local_documents` und Dateien | fehlt | Datei-ID, Prüfsumme, Blob-Speicher, Freigabe und Löschregeln |
| Sync-Auftrag | keiner | `pending` / `pending_conflicts` | `request_dedup` | bestehenden Idempotenzvertrag erweitern statt ersetzen |

## 5. Empfohlene erste Implementierungsgrenze

**Zuerst ein isolierter, read-only Sync-Vertrag für vorhandene persönliche und gemeinsame Buchungen.** Kein direkter Import lokaler Browser-/SQLite-Finanzdaten in einen Server. Als erste Arbeit: Contract-Tests für Snapshot-Shape, Haushaltstrennung, Maskierung, Versionen und ID-Zuordnung; danach explizites Mapping und Opt-in-Synchronisierung mit synthetischen Daten.

### Vorher zu entscheiden

- Welcher Client zuerst synchronisiert wird (empfohlen: bestehende Expo-Entwicklungsansicht, da API/Outbox bereits vorhanden).
- Ob Backend-SQLite für den **isolierten Prototyp** beibehalten wird oder ein neues DB-Ziel separat genehmigt wird. **Keine** Änderung an CFS-Zockt-Postgres.
- Aufbewahrungsdauer, Gerätewechsel und Verschlüsselung für zentrale Belege und Backups.
- Explizite Freigabe vor Netzbetrieb mit echten Konten oder persönlichen Daten.

## 6. Verifikation

Die Inventur basiert auf eingesehenen Quelldateien `backend/server.js`, `backend/README.md`, `mobile/src/database.js`, `mobile/src/householdApi.js`, `mobile/src/pendingSync.js`, `mobile/src/receiptFiles.js`, `mobile/README.md`, `public-demo/index.html` und `public-demo/household-sharing.js`. Keine neuen Tests ausgeführt und keine Live-Änderung durchgeführt.

## 7. Erster automatisierter Phase-2-Contract-Test

- Neu: `backend/phase2-snapshot-contract.test.js`, eingebunden in `backend/package.json` (`npm test`).
- Prüft mit vier synthetischen Accounts und zwei getrennten Haushalten: Authentifizierung, Snapshot-Isolation, Reduktion privater Felder, Versions-/ID-Stabilität bei wiederholtem GET, benutzerspezifische Sync-Receipts und sofortigen Rechteentzug.
- Nutzt ausschließlich temporäre SQLite-Testdaten; kein Produktionsserver oder echter Benutzerzugang.
- **Status: implementiert, aber noch nicht ausgeführt/verifiziert.** Der isolierte Phase-1-Render-Dienst testet einen anderen Branch; kein neues Deployment und keine Änderung an Render-Produktionsressourcen erfolgt.

## 8. Read-only-Snapshot-Vorschau (20.11.2026)

- Neu: `mobile/src/readOnlySyncPreview.mjs` (dependency-freie reine Funktionen `validateReadOnlySnapshot` und `buildReadOnlySyncPreview`).
- Erwartet `snapshot_version: 1`, validiert Haushalts-IDs, Rollen, persönliche und gemeinsame Einträge, verbietet doppelte IDs und fremde Haushaltsgruppen und erkennt die reduzierte Sicht auf `private_shared_funds`.
- Ein lokaler SQLite-Haushalt mit Integer-ID wird **nur durch explizite Übergabe** einer autorisierten Backend-Text-ID einer Vorschau zugeordnet. Namen werden nie zum Matchen verwendet.
- Die Rückgabe ist ausschließlich eine Vorschau; keine SQLite-Schreiboperation, kein Upload, keine automatische Migration und keine UI-Aktivierung.
- Neu: `mobile/src/readOnlySyncPreview.test.mjs`, vorbereitete synthetische Tests für Datenisolation, Schema-Fehler und Nichtmutation. Später ausführbar mit `node --test mobile/src/readOnlySyncPreview.test.mjs` (Node >= 22).
- **Teststatus: noch nicht ausgeführt.** Bereits gemeldete GitHub-Actions-Fehler bleiben offen; vollständiger Testdurchlauf folgt nach weiteren Phase-2-Bausteinen.

## 9. Metadaten-Staging ohne Finanzdaten (20.11.2026)

- Neu: `mobile/src/stageReadOnlySnapshot.js` mit `stageReadOnlySnapshot(...)`.
- Verwendet die validierte Read-only-Projektion, prüft explizite lokale Integer-ID und Remote-Text-ID, verlangt bekannte leere Offline-Warteschlange und einen existierenden lokalen Haushalt.
- Neue, isolierte SQLite-Tabelle `phase2_remote_preview_meta` speichert **nur** Benutzer-/Haushaltszuordnung, Snapshot-Version und Buchungsanzahl. Keine persönlichen oder gemeinsamen Buchungsinhalte, keine Belege und keine Änderung der vorhandenen Finanz-Tabellen.
- Bereits zugeordnete lokale Haushalte können nicht stillschweigend auf einen anderen Serverhaushalt umgebogen werden. Es gibt keinen automatischen Import und keine UI-Verkabelung.
- **Noch offen:** persistente sichere Berechtigungsprüfung beim späteren Anzeigen, echte Konfliktauflösung, transaktionale Migration, Tests auf Gerät/CI und explizite Freigabe vor Rollout.

## 10. Konfliktprüfung ohne automatische Änderungen (20.11.2026)

- Neu: `mobile/src/phase2ConflictPlanner.mjs`, reine Funktion `planPendingConflicts(snapshot,pending)`.
- Validiert zuerst den Server-Snapshot und die Offline-Aufträge; prüft bei PATCH/DELETE `expected_version` gegen die autorisierte Serverversion. Kennzeichnet abweichende Versionen und nicht mehr vorhandene Einträge als Konflikt.
- Sperrt Operationen auf nicht freigegebene Haushalte oder serverseitig geschwärzte Einträge. Neue Einträge werden nicht über Betrag/Datum abgeglichen; sie benötigen einen separaten Sync-Receipt-Nachweis.
- Gibt nur einen Prüfplan zurück (`eligible`, `conflict`, `blocked`, `receipt_required`). Keine Datenbankänderung, kein Replay, kein automatisches Rebase.
- Neu: `mobile/src/phase2ConflictPlanner.test.mjs` mit synthetischen Testfällen; vollständiger Testlauf wie vereinbart später.
- **Offen:** Konflikt-UI, sichere Anbindung an die echte Outbox und Snapshot-Aktualisierung, Geräte- und CI-Verifikation, produktive Synchronisierung.

## 11. Read-only-Prüfung der echten Offline-Warteschlange (20.11.2026)

- `mobile/src/pendingSync.js` importiert den reinen Phase-2-Konfliktplaner und exportiert neu `reviewPendingConflicts(owner,snapshot)`.
- Reserviert vor dem ersten `await` die bestehende kontobezogene Bearbeitungssperre; verweigert parallele Replays, Rebase- oder Discard-Vorgänge.
- Rekonstruiert zunächst eventuell unterbrochene sichere Staging-Vormerkungen, liest dann die tatsächlich wartenden Aufträge aus SecureStore/SQLite und prüft sie gegen den übergebenen autorisierten Snapshot.
- Gibt nur `mode`, `decisions` (Auftragskennung, Status, Grund, Versionen) sowie `ready`, `conflicts`, `blocked`, `pending` zurück. Keine entschlüsselten Beträge, Händler, Notizen oder Belege im Ergebnis.
- Löst die Sperre auch bei Fehlern; keine automatische Übertragung, keine Löschung, kein Rebase. Noch nicht in der UI aktiviert.
- **Tests ausstehend** gemäß vereinbarter Reihenfolge: erst Phase-2-Bausteine fertigstellen, danach vollständige Testmatrix und Fehlerbehebung. Die bereits fehlgeschlagenen GitHub-Actions-Runs gelten weiterhin als nicht bestanden.

## 12. Entwicklungs-UI für den Konfliktprüfbericht (20.11.2026)

- `mobile/src/SharedHouseholds.js` bindet `reviewPendingConflicts` ein und zeigt den expliziten Button **„Phase 2: Offline-Konflikte nur prüfen“**.
- Jede Prüfung ruft zuerst `getSyncSnapshot()` auf und nutzt anschließend die bestehende Kontosperre zur sicheren Offline-Warteschlangenprüfung. Der Bericht enthält nur Status, Gründe, Request-IDs und gegebenenfalls Versionsnummern; keine Beträge oder Händler.
- Der Bericht wird beim Reload, Synchronisieren oder Abmelden verworfen und ist ausdrücklich eine Momentaufnahme, keine Freigabe für automatische Übertragung.
- Die Entwicklungsoberfläche ist **nicht** auf die produktive App ausgerollt. Der Phase-2-PR bleibt Draft.
- **Tests weiterhin offen**: vollständiger CI-/Node-/Mobiltest folgt nach Abschluss der Entwicklungsbausteine; bestehende GitHub-Actions-Fehler sind noch nicht geklärt.

## 13. Abhängige Offline-Änderungen und verständliche Konfliktgründe (20.11.2026)

- `mobile/src/phase2ConflictPlanner.mjs`: Nach der ersten vorgemerkten Änderung/Löschung eines Eintrags werden weitere Aufträge für denselben persönlichen bzw. haushaltsbezogenen Eintrag mit `earlier_pending_change` gesperrt. Damit wird eine zweite Operation nicht auf Basis eines Serverstands als unbedenklich eingestuft, der durch die erste Operation veraltet sein kann.
- `mobile/src/phase2ConflictPlanner.test.mjs`: synthetischer Test für Reihenfolge und abhängige Update/Delete-Aufträge ergänzt.
- `mobile/src/SharedHouseholds.js`: Status und Gründe des Phase-2-Prüfberichts sind nun verständlich auf Deutsch beschriftet; weiterhin nur Auftragskennung, Grund und gegebenenfalls Versionsnummer, keine Finanzdetails.
- **Keine automatische Konfliktlösung oder Schreibfreigabe.** Tests werden gemäß Nutzerwunsch gesammelt nach Abschluss der Implementierungsarbeiten durchgeführt; noch keine Bestätigung über erfolgreichen Testlauf.

## 14. Abhängigkeitsschutz beim manuellen Rebase (20.11.2026)

- Neu: `mobile/src/phase2ManualRebaseGuard.mjs`, reine Funktion `assertSafeManualRebase(queue,requestId)`.
- `mobile/src/SharedHouseholds.js` ruft den Guard vor dem bestehenden manuellen `replacePending` auf. Sind vorher oder nachher weitere Update/Delete-Aufträge für dieselbe persönliche Buchung bzw. denselben Eintrag desselben Haushalts vorgemerkt, wird das erneute Vormerken verweigert.
- Damit kann ein manuelles Rebase keine abhängigen Offline-Aufträge unbemerkt überspringen. Unterschiedliche Haushalte und unabhängige Einträge bleiben getrennt.
- Neu: `mobile/src/phase2ManualRebaseGuard.test.mjs` mit synthetischen Fällen für unabhängige und abhängige Aufträge.
- **Noch keine Freigabe:** Tests noch nicht ausgeführt, bestehende GitHub-Actions-Fehler nicht geklärt, kein Merge/Deploy und keine automatische Konfliktlösung.

## 15. Abhängigkeitsprüfung unter derselben Outbox-Sperre (20.11.2026)

- `mobile/src/pendingSync.js`: `replacePending` führt `assertSafeManualRebase(await listPending(owner),oldId)` **innerhalb** der bereits reservierten kontobezogenen Bearbeitungssperre aus.
- Der bisherige UI-Guard bleibt als frühe Rückmeldung erhalten, ist aber nicht mehr die einzige Sicherung. Ein zwischen Snapshot-Abruf und lokalem Rebase geänderter Warteschlangenstand kann dadurch nicht ohne erneute Abhängigkeitsprüfung übernommen werden.
- Keine Server- oder Finanzdatenänderung durch die Prüfung selbst. Tests für die neue Integration und komplette CI-/Geräteprüfung stehen noch aus.

## 16. Wartende Offline-Schreibvorgänge nach Sperren wieder wecken (20.11.2026)

- Codeprüfung von `mobile/src/pendingSync.js` zeigte fehlende `notifyOwnerIdle(owner)`-Aufrufe nach zwei lokalen Bearbeitungssperren und zwei Synchronisierungssperren.
- Die betroffenen `finally`-Blöcke signalisieren jetzt nach dem Freigeben der Sperre den wartenden Aufträgen, dass sie fortfahren können. Dies betrifft insbesondere Discard, Snapshot-Reconciliation, Sync-Replay und Receipt-Reconciliation.
- Keine Änderung der Reihenfolge oder des Idempotenzvertrags, keine neuen Hintergrundaufrufe. Das ist eine Codekorrektur; **ein reproduzierter Gerätetest steht noch aus**.

## 17. Striktes Read-only-Verhalten der Konfliktprüfung (20.11.2026)

- Audit von `reviewPendingConflicts` zeigte: `recoverStagedUnlocked` konnte beim vermeintlich schreibgeschützten Prüfen ausstehende Staging-Marker in SQLite übernehmen. Außerdem konnte `listPending` bei älteren Klartext-Zeilen automatisch eine SecureStore-Migration ausführen.
- `reviewPendingConflicts` prüft nun unter Kontosperre zunächst auf einen Staging-Marker und bricht bei einem solchen Marker ohne Wiederherstellung ab.
- `readPayload` und `listPending` unterstützen die Option `{readOnly:true}`. Im Read-only-Modus wird bei einer noch nicht migrierten Klartext-Zeile mit Fehler abgebrochen, statt sie zu migrieren. Der reguläre Synchronisierungs- und Wiederherstellungsweg bleibt unverändert.
- **Hinweis:** Das Öffnen einer bestehenden SQLite-Datenbank und das Lesen aus SecureStore sind weiterhin nötig; die Phase-2-Prüfung führt selbst keine absichtlichen Datenmigrationen, Bestätigungen oder Buchungsänderungen aus.
- Vollständige Tests und mobile Laufzeitprüfung stehen aus. Kein Merge/Deploy.

## 18. CI-Triage und Gültigkeit des Konfliktberichts (20.11.2026)

- GitHub Actions für Commit `0e834131ca0639f5e45013e447ac4f667a45f772`: Backend-Tests, Project quality checks, Mobile-Expo-Check und neuer Phase-2-mobile-contracts-Workflow meldeten `failure`. **Ursache nicht festgestellt**: der GitHub-Logs-Endpunkt meldete für geprüfte Jobs `404 BlobNotFound`; Schrittdetails waren nicht verfügbar. Kein Testlauf darf als erfolgreich dargestellt werden.
- Neuer Workflow `.github/workflows/phase2-mobile-contracts.yml` führt die drei Node-Vertragstests im Pull Request aus; bestehende Test-Erwartungen wurden auf abhängige Offline-Operationen angepasst.
- `mobile/src/SharedHouseholds.js`: `refreshPending` schließt nun den Phase-2-Prüfbericht, weil jede Aktualisierung der Offline-Warteschlange einen vorherigen Bericht veralten lassen kann.
- Noch zu prüfen: CI-Protokolle über GitHub-Weboberfläche oder erneute Actions-Ausführung, lokale Node-22-Vertragstests, Expo-Bundle, reale Gerätefälle und Fehlerbehebung. Kein Merge oder Deploy.

## 19. Fail-closed-Validierung vor manuellem Rebase (20.11.2026)

- `phase2ManualRebaseGuard.mjs` validiert nun **die gesamte** Warteschlange, bevor ein einzelner Auftrag neu vorgemerkt werden darf: bekannte Typen, eindeutige IDs, passende `payload.request_id`, Haushaltszuordnung und `entry_id` bei Änderungen/Löschungen.
- Unvollständige oder doppelte Aufträge führen zum sicheren Abbruch, statt beim Abhängigkeitsvergleich unbemerkt ignoriert zu werden.
- `phase2ManualRebaseGuard.test.mjs` verwendet vollständige synthetische Aufträge und prüft zusätzliche Fehlerszenarien.
- Noch keine erfolgreiche CI-Bestätigung. Der neue Workflow sowie Backend, Expo und Projekt-Qualitätschecks meldeten zuletzt `failure`, Logs derzeit über GitHub-Connector nicht lesbar (`BlobNotFound`). Kein Merge/Deploy.

## 20. Zielbindung beim manuellen Rebase (20.11.2026)

- `replacePending` prüft unter Kontosperre zusätzlich den ursprünglichen geschützten Payload und lehnt eine Neuvormerkung ab, wenn `entry_id` gewechselt wird, der Vorgang kein unterstütztes Update ist oder `changes.expected_version` ungültig ist.
- Dadurch darf eine bestätigte manuelle Konfliktauflösung nicht unbemerkt auf eine andere Buchung oder einen anderen Mutationstyp umgelenkt werden.
- Die GitHub-Actions-Blockade wurde durch den Screenshot des Nutzers als **Billing-/Spending-Limit-Sperre vor Jobstart** geklärt. Die als `failure` markierten Jobs sind daher keine belegten Code-Testfehler. Es erfolgte keine Zahlung, kein Upgrade und keine Freigabe von Kosten.
- Die vollständigen Tests bleiben ausstehend. Kein Merge, kein Deploy.

## 21. Abhängige Offline-Mutationen im tatsächlichen Replay sperren (20.11.2026)

- `mobile/src/pendingSync.js` merkt sich im kontogesperrten `syncPending`-Durchlauf jedes Ziel einer Update-/Delete-Operation (`personal` bzw. `household_id` plus `entry_id`).
- Eine **spätere** Update-/Delete-Operation derselben Buchung wird als lokaler 409-Konflikt in `pending_conflicts` gespeichert und nicht automatisch übertragen – auch wenn die erste Operation bereits erfolgreich war. Die spätere Operation bleibt zur expliziten manuellen Klärung erhalten; unabhängig betroffene Buchungen werden weiter bearbeitet.
- Die Markierung ist persistent, damit die zweite Änderung beim nächsten App-Start nicht automatisch nachgeholt wird, nur weil die erste inzwischen aus der Warteschlange entfernt wurde.
- Der Schutz betrifft bestehende Buchungen; neue Create-Aufträge bleiben an die serverseitige Receipt-/Idempotenzprüfung gebunden. **Noch nicht durch automatisierte Tests oder Gerätetest bestätigt** (GitHub-Actions-Jobs werden wegen Billing-Sperre nicht gestartet).

## 22. Abhängigkeiten vor Receipt-Recovery sichern (20.11.2026)

- Gefundene Lücke: `reconcileReceiptsUnlocked` entfernte bestätigte frühere Update-/Delete-Aufträge, bevor `syncPending` die ursprüngliche Warteschlangenreihenfolge prüfen konnte. Eine später vorgemerkte Mutation derselben Buchung konnte dadurch ihre Abhängigkeit verlieren.
- Neue reine Funktion `phase2ReplayDependencies.mjs` ermittelt spätere Update-/Delete-Aufträge pro persönlicher Buchung bzw. Haushalt/Buchung.
- `reconcileReceiptsUnlocked` persistiert die Abhängigkeitskonflikte **vor** dem Entfernen serverbestätigter Aufträge in `pending_conflicts`; dadurch bleiben sie über App-Neustarts erhalten.
- Drei synthetische Node-Testfälle in `phase2ReplayDependencies.test.mjs`; der Phase-2-CI-Workflow enthält die neue Testdatei. Wegen der bekannten GitHub-Actions-Billing-Sperre sind die Tests noch nicht ausgeführt.
- Keine automatische Neu-Versionierung, keine Änderung am Backend, kein Merge/Deploy.

## 23. Ungültige Vorgängerversion sperrt Folgeänderungen (20.11.2026)

- Gefundener Fehler in `phase2ConflictPlanner.mjs`: Eine Änderung mit bekannter `entry_id`, aber ungültiger `expected_version`, wurde vor Aufnahme in `earlierByEntry` als `blocked` markiert. Spätere Änderungen derselben Buchung konnten deshalb fälschlich als `eligible` erscheinen.
- Der Planner merkt sich nun gültig erkennbare Zielbuchungen **vor** der Versionsvalidierung; eine spätere Mutation erhält `earlier_pending_change`.
- Neuer synthetischer Regressionstest in `phase2ConflictPlanner.test.mjs` deckt ungültige Vorgängerversion, abhängige Folgeänderung und unabhängige Buchung ab.
- Keine automatische Übertragung durch den Planner. Vollständige Tests weiterhin ausstehend; GitHub Actions ist wegen der bekannten Abrechnungssperre nicht startfähig. Kein Merge/Deploy.

## 24. Zusätzliche Replay-Abhängigkeitstests (20.11.2026)

- `phase2ReplayDependencies.test.mjs` ergänzt um einen Fall mit drei aufeinanderfolgenden Mutationen derselben persönlichen Buchung (beide Nachfolger bleiben abhängig).
- Ein weiterer Fall prüft die Isolation gleicher Buchungs-IDs in unterschiedlichen Haushalten, während die Folgeänderung im selben Haushalt erkannt wird.
- Es handelt sich um vorbereitete Node-Vertragstests, **nicht um ausgeführte oder bestandene Tests**. GitHub Actions kann aufgrund der Billing-/Spending-Limit-Sperre derzeit keine Jobs starten.
- Kein Merge, kein Deploy, keine Kostenfreigabe.

## 25. Buchungsinhalt beim manuellen Rebase unveränderlich (20.11.2026)

- `replacePending` prüft nun zusätzlich mit `assertSameRebasedChange`, dass eine explizite Neuvormerkung lediglich `changes.expected_version` aktualisiert. `entry_id` und alle anderen Felder in `changes` müssen unverändert bleiben; andernfalls wird vor dem Schreiben in SecureStore/SQLite abgebrochen.
- Der reine Guard `phase2RebasePayloadGuard.mjs` und die Testdatei `phase2RebasePayloadGuard.test.mjs` prüfen zulässige Versionsänderung sowie Zielwechsel, Betrag-/Datumsänderung, fehlende Felder und ungültige Versionen.
- Der Phase-2-Workflow wurde um diese Testdatei ergänzt. **Tests noch nicht ausgeführt**, weil GitHub Actions weiterhin vor Jobstart durch Billing-/Spending-Limit blockiert ist.
- Kein Merge, kein Deployment, keine Freigabe von Kosten.

## 26. Strukturvergleich beim manuellen Rebase (20.11.2026)

- `phase2RebasePayloadGuard.mjs` vergleicht die unveränderlichen `changes`-Felder jetzt rekursiv nach Schlüssel und Wert. Unterschiedliche Reihenfolge verschachtelter Objektschlüssel führt nicht mehr zu einem falschen Konflikt; Reihenfolge von Arrays bleibt relevant.
- Unerwartete zusätzliche Top-Level-Auftragsfelder werden vor der lokalen Queue-Änderung abgelehnt. Nur `request_id`, `entry_id` und `changes` sind vorgesehen.
- Zwei neue Regressionstests für verschachtelte Felder und unerwartete Metadaten ergänzt.
- Tests nicht ausgeführt, da GitHub Actions weiterhin wegen Billing-/Spending-Limit blockiert ist. Kein Merge, Deploy oder kostenpflichtiges Upgrade.

## 27. Replay-Reihenfolge: späterer Konflikt blockiert keinen Vorgänger (20.11.2026)

- In `syncPending` wurde die globale Vorab-Sperre aller Buchungsziele mit bekannten Konflikten entfernt. Sie konnte einen früheren gültigen Auftrag derselben Buchung blockieren, wenn erst ein späterer abhängiger Auftrag als Konflikt vorgemerkt war.
- `blockedEntries` wird jetzt ausschließlich beim Erreichen eines Konflikts in Warteschlangenreihenfolge gesetzt. Dadurch bleiben Vorgänger sendbar; der Konflikt selbst und nachfolgende Aufträge derselben Buchung werden nicht automatisch gesendet.
- Backend-Testlauf außerhalb von GitHub Actions noch offen. Die lokale Umgebung kann das private Repository nicht direkt über GitHub klonen; der Connector liefert Quelltext, aber keinen direkt eingebundenen vollständigen Checkout. Diese Korrektur wurde noch nicht als Integrationstest ausgeführt.
- Kein Merge, kein Deployment, keine Änderungen an produktiven Daten.

## 28. Replay-Konfliktreihenfolge lokal getestet (20.11.2026)

- `blockReplayAtConflict` ist als eigenständiger Guard in `mobile/src/phase2ReplayConflictOrder.mjs` ausgelagert und wird von `syncPending` tatsächlich verwendet.
- `mobile/src/phase2ReplayConflictOrder.test.mjs` deckt späteren bekannten Konflikt bei gültigem Vorgänger, früheren Konflikt mit nachfolgenden Aufträgen und unabhängige Haushalte/Buchungen ab.
- **Lokaler Node.js-22-Testlauf: 3 bestanden, 0 fehlgeschlagen.** Dies prüft den Guard, nicht den gesamten SQLite-/SecureStore-/HTTP-Integrationspfad.
- Die Tests sind im Phase-2-Workflow registriert. GitHub Actions bleibt wegen der Billing-Sperre blockiert; kein Merge oder Deployment.

## 29. Lokaler Gesamt-Vertragstest und fehlerhafte Abhängigkeiten (20.11.2026)

- Alle sechs eigenständigen Phase-2-Vertragstestdateien wurden gemeinsam lokal unter Node.js 22 ausgeführt: zunächst 24/24 erfolgreich.
- `dependentMutationIds` verwirft fehlerhafte Änderungsziele oder fehlende Haushaltszuordnung nicht mehr stillschweigend. Solche Aufträge brechen die Wiederherstellung konservativ mit einem Fehler ab, statt Abhängigkeiten zu übersehen.
- Neuer Regressionstest für ungültiges Ziel, fehlende Auftragskennung, fehlende Haushaltskennung und Null-Zeile. **Erneuter lokaler Gesamt-Testlauf: 25/25 bestanden, 0 fehlgeschlagen.**
- Die lokale Testkopie umfasst die sechs reinen Module und Tests; sie ersetzt keine Integrationstests von Expo SecureStore/SQLite, HTTP oder Backend. GitHub Actions bleibt wegen der Billing-Sperre blockiert. Kein Merge, Deploy oder kostenpflichtiges Upgrade.

## 30. Backend-Datenschutzregression nach privaten Änderungen (20.11.2026)

- Der bestehende Backend-Vertragstest `backend/phase2-snapshot-contract.test.js` prüft jetzt zusätzlich, dass nach einem Update durch den Eigentümer nur der neue Betrag und die Version einer privaten Haushaltsbuchung beim Mitglied sichtbar werden. Händler und weitere private Metadaten bleiben verborgen.
- Eine fremde Änderung privater Händlerdaten durch ein Mitglied muss HTTP 403 liefern. Die Update-Quittung bleibt für das Mitglied unsichtbar und ist nur für den ausführenden Eigentümer abrufbar.
- Die zusätzlichen Assertions wurden gegen die vorhandenen Backend-PATCH-Routen geprüft, aber **nicht ausgeführt**: Der komplette private Backend-Checkout steht in der lokalen Testumgebung derzeit nicht zur Verfügung. Die zuvor lokal bestandenen 25 reinen Phase-2-Vertragstests bleiben davon unberührt.
- Kein Merge, kein Deployment, keine produktiven Daten und keine Kosten.

## 31. Entzogene Haushaltsmitgliedschaft: keine Änderung mit gecachter Buchungs-ID (20.11.2026)

- `backend/phase2-snapshot-contract.test.js` prüft nach Entfernung eines Mitglieds nun zusätzlich: ein PATCH auf eine zuvor bekannte private Haushaltsbuchungs-ID wird mit HTTP 403 verweigert, die erneute Snapshot-Abfrage enthält keine Haushaltsbuchungen, und der Eigentümer sieht weiterhin den unveränderten Betrag.
- Die Backend-Tests sind vorbereitet, **aber noch nicht ausgeführt**. Lokaler Node.js-22-Lauf der sechs reinen mobilen Phase-2-Testdateien zuletzt 25/25 bestanden; dies ist keine Backend-Freigabe.
- Kein Merge, Deployment, kostenpflichtiges Upgrade oder Zugriff auf produktive Finanzdaten.

## 32. Fremd-Haushalt und Receipt-Enumeration (20.11.2026)

- Backend-Vertragstest prüft zusätzlich, dass fremde Haushaltskonten eine bekannte private Buchungs-ID weder per PATCH verändern noch per Delete-Auftrag löschen können (jeweils HTTP 403). Eigentümerbetrag und Version bleiben danach unverändert.
- Ein bekannter Update-Request-Key verrät fremden Konten über `/sync/receipts` keinen Erfolg: `acknowledged` bleibt leer.
- Backend-Testfälle sind ergänzt, aber **nicht ausgeführt**. Die zuvor bestandenen 25 reinen Phase-2-Node-Vertragstests sind keine Backend-Freigabe.
- Kein Merge, Deployment oder Zugriff auf produktive Finanzdaten.

## 33. Wiederholter lokaler Vertragstest und verweigerte Änderungsquittung (20.11.2026)

- Die sechs vorhandenen Phase-2-Vertragstestdateien wurden erneut gemeinsam lokal unter Node.js 22.16.0 ausgeführt: **25/25 bestanden, 0 fehlgeschlagen**. Lokales Protokoll: `phase2-contracts-verified-2026-11-20.txt` (Chat-Artefakt).
- Backend-Vertragstest erweitert: Eine vom Server mit 403 abgelehnte Änderung privater Händlerdetails darf anschließend über `/sync/receipts` **keine** Erfolgsbestätigung für die verweigerte Request-ID liefern.
- Backend-Integrationstests weiterhin **nicht ausgeführt**; keine Behauptung eines Backend-Passes. GitHub Actions wegen Account-Billing blockiert.
- Kein Merge, Deployment oder Zugriff auf produktive Finanzdaten.

## 34. Sicherheitsbefund: ältere direkte DELETE-Routen (20.11.2026)

- Codeprüfung in `backend/server.js`: `DELETE /personal-entries/:id` und `DELETE /households/:hid/entries/:id` löschen derzeit ohne `expected_version` und ohne idempotenten `request_id`. Parallel dazu gibt es für Phase 2 versionsgeprüfte `POST .../delete`-Routen.
- `mobile/src/householdApi.js` bietet noch beide Varianten an (`deletePersonalEntry` / `deleteHouseholdEntry` als direktes DELETE sowie `queueDeletePersonalEntry` / `queueDeleteHouseholdEntry` als POST mit Version). `pendingSync.js` verwendet für den Offline-Replay bereits die versionsgeschützte POST-Variante.
- **Offenes Risiko vor Freigabe:** Ein älterer Client könnte die neue Optimistic-Lock-Sicherung durch die direkten DELETE-Routen umgehen. Eine harte Sperre würde bestehende Backend-Legacy-Tests und möglicherweise Alt-Clients brechen. Deshalb keine stillschweigende Änderung des API-Vertrags ohne Migrationsentscheidung. Vor Phase-2-Merge: Aufruferinventur, kompatiblen Migrationspfad und Regressionstest festlegen.
- Erneuter lokaler Lauf der sechs reinen Phase-2-Vertragstestdateien: **25/25 bestanden**. Kein Backend-Integrationstest durchgeführt. Kein Merge oder Deployment.

## 35. Opt-in-Sperre für direkte Legacy-DELETE-Routen (20.11.2026)

- `backend/server.js` prüft vor den beiden alten direkten Buchungs-DELETE-Routen die Umgebungsvariable `PHASE2_REQUIRE_VERSIONED_DELETES`. Nur bei exakt `1` wird ein direkter DELETE mit HTTP 409 und Hinweis auf den versionsgeschützten Löschauftrag abgewiesen.
- Die Einstellung ist **standardmäßig aus**, um bisherige Clients nicht stillschweigend zu brechen. `POST /personal-entries/:id/delete` und `POST /households/:hid/entries/:id/delete` mit `request_id`/`expected_version` bleiben unverändert nutzbar.
- `backend/concurrent-changes.test.js` testet den Opt-in-Modus für persönliche und Haushaltsbuchungen, unveränderten Betrag nach abgewiesenem Legacy-DELETE und anschließend erfolgreichen versionsgeschützten Löschauftrag. Test setzt die Variable nur temporär und stellt den vorherigen Zustand wieder her.
- **Noch kein Backend-Testlauf**; vor Aktivierung sind alle Backend-Tests und Client-Kompatibilität zu prüfen. Keine Aktivierung auf Render/Produktion, kein Merge/Deployment.

## 36. Strict-DELETE-Vertrag präzisiert (20.11.2026)

- Lokaler erneuter Gesamtlauf der sechs reinen Phase-2-Node-Vertragstestdateien: **25/25 bestanden, 0 fehlgeschlagen** (`phase2-local-recheck-current.txt`).
- `backend/concurrent-changes.test.js` lässt `PHASE2_REQUIRE_VERSIONED_DELETES=1` jetzt **auch während** des erfolgreichen `POST .../delete` und seiner idempotenten Wiederholung aktiv. Damit prüft der Regressionstest nicht nur die Ablehnung alter DELETE-Routen, sondern ausdrücklich die gleichzeitige Verfügbarkeit der sicheren Löschroute.
- Die Backend-Tests selbst sind **noch nicht ausgeführt**; vor Aktivierung/Release sind die Tests mit isolierter SQLite-Datenbank und die Alt-Client-Kompatibilität zu prüfen.
- Kein Merge, Deployment, Produktionszugriff oder kostenpflichtiges Upgrade.

## 37. Strict-DELETE: Buchungsversion nach Ablehnung unverändert (20.11.2026)

- `backend/concurrent-changes.test.js` prüft bei aktiviertem `PHASE2_REQUIRE_VERSIONED_DELETES=1` jetzt neben dem unveränderten Betrag ausdrücklich die unveränderte `version: 3` nach einem blockierten Legacy-DELETE. Der sichere POST-/delete-Auftrag mit `expected_version: 3` wird im gleichen Modus anschließend ausgeführt und idempotent wiederholt.
- Die sechs reinen mobilen Phase-2-Testdateien wurden im isolierten lokalen Node-22-Container tatsächlich erneut ausgeführt: **25 Tests, 25 bestanden, 0 fehlgeschlagen**. Verifiziertes Chat-Artefakt: `phase2-tests-2026-11-20-verified.txt`.
- Die Backend-Integrationstests konnten lokal weiterhin **nicht** ausgeführt werden, weil der private GitHub-Quellcode nicht als vollständiger lokaler Checkout vorliegt und der Container keinen GitHub-Netzzugriff hat. Der ergänzte Backend-Test ist deshalb noch nicht bestätigt.
- Kein Merge, Deployment, Änderung der Render-Umgebung oder kostenpflichtiges Upgrade.

## 38. Rückwärtskompatibilität bei deaktivierter Strict-DELETE-Sperre (20.11.2026)

- `backend/concurrent-changes.test.js` erstellt für beide Buchungsarten eine zusätzliche synthetische Buchung und prüft bei `PHASE2_REQUIRE_VERSIONED_DELETES=0`, dass das alte direkte DELETE weiterhin HTTP 200 liefert. Die ursprüngliche Konfliktbuchung muss dabei mit `version: 3` erhalten bleiben.
- Im selben Test werden anschließend bei `PHASE2_REQUIRE_VERSIONED_DELETES=1` die alten DELETE-Routen blockiert und die versionsgeschützten POST-/delete-Routen einschließlich Wiederholung akzeptiert. Die Umgebungsvariable wird jeweils wiederhergestellt.
- **Backend-Test noch nicht ausgeführt**. Freigabe weiterhin gesperrt bis vollständigem Backend-Lauf und Prüfung der Alt-Clients. Keine Aktivierung in Render, kein Merge oder Deployment.

## 39. Strict-DELETE: veralteter versionsgeschützter Löschauftrag (20.11.2026)

- `backend/concurrent-changes.test.js` prüft bei eingeschaltetem `PHASE2_REQUIRE_VERSIONED_DELETES=1` zusätzlich einen `POST .../delete` mit veralteter `expected_version: 2` gegen eine Buchung mit Version 3: HTTP 409, Buchungsversion bleibt 3, `/sync/receipts` bestätigt die fehlgeschlagene Request-ID nicht.
- Danach wird im selben Schutzmodus mit `expected_version: 3` erfolgreich und idempotent gelöscht. Die Prüfung gilt für persönliche und gemeinsame Buchungen.
- **Backend-Testlauf weiterhin offen.** Kein Merge, Deployment, Aktivierung in Render oder kostenpflichtiger Dienst.

## 40. Quittungsabgleich bei aktiviertem Strict-DELETE (20.11.2026)

- `backend/concurrent-changes.test.js` fragt nach einem abgewiesenen veralteten Löschauftrag und einem erfolgreichen versionsgeschützten Löschauftrag beide Request-IDs gemeinsam über `POST /sync/receipts` ab.
- Erwartet wird ausschließlich die Request-ID des erfolgreich gespeicherten Löschauftrags. Der vorherige 409-Auftrag darf keine Quittung erhalten. Der Test wird für persönliche und gemeinsame Buchungen durchlaufen.
- **Backend-Integrationstest noch nicht ausgeführt.** Keine Änderung an Produktionsdaten, Render-Konfiguration oder GitHub-Plan; kein Merge/Deployment.

## 41. Wiederholter lokaler Vertragstest und statische Strict-DELETE-Prüfung (20.11.2026)

- Die sechs lokal vorhandenen mobilen Phase-2-Node-Testdateien wurden erneut unter Node.js 22.16.0 ausgeführt: **25/25 bestanden, 0 fehlgeschlagen**. Protokoll im Chat-Artefakt `phase2-mobile-tests-latest.txt`.
- Direkt auf dem GitHub-Branch geprüft: `backend/server.js` enthält exakt zwei optionale `PHASE2_REQUIRE_VERSIONED_DELETES==='1'`-Sperren für die alten direkten Löschrouten und zwei versionsgeschützte `deleteOnce`-Aufrufe. `backend/concurrent-changes.test.js` enthält die Fälle für persönliche und gemeinsame Buchungen, Schutzmodus `0`/`1`, veraltete Version, Erfolgsquittung und Rücksetzung der Test-Umgebungsvariable.
- Diese Quelltextprüfung ist **kein** Backend-Testlauf. Der vollständige Backend-Integrationstest mit isolierter SQLite-Datenbank ist weiterhin ausstehend. Kein Merge/Deployment und keine produktive Änderung.

## 42. Idempotenzschlüssel darf nicht mit anderer Löschversion wiederverwendet werden (20.11.2026)

- `backend/concurrent-changes.test.js` prüft nach erfolgreichem versionsgeschützten Löschen und identischer Wiederholung zusätzlich dieselbe `request_id` mit abweichender `expected_version: 2`: erwartet HTTP 409. Das deckt die `deleteOnce`-Payload-Hash-Sperre für persönliche und gemeinsame Buchungen ab.
- Der Branch-Quellcode wurde geprüft, aber der neue Backend-Test wurde **noch nicht ausgeführt**. Die Freigabe bleibt vom isolierten vollständigen Backend-Testlauf abhängig. Kein Merge, Deployment, produktiver Eingriff oder kostenpflichtiges Upgrade.

## 43. Direkte Syntaxprüfung sämtlicher Backend-Dateien auf dem PR-Branch (20.11.2026)

- Alle **11 Backend-JavaScript-Dateien** (Server und zehn `node --test`-Dateien gemäß `backend/package.json`) wurden direkt vom Branch `plan/phase2-zentrale-speicherung-2026-11-20` geladen und mit dem JavaScript-Parser (`new Function(source)`) geprüft: **11/11 ohne Syntaxfehler**.
- Dies ist eine echte Quelltext-Syntaxprüfung, **keine Ausführung der Tests** und keine Validierung der HTTP-/SQLite-Funktionalität. Die Backend-Integrationstests sind weiterhin offen; das lokale Testsystem hat keinen vollständigen privaten Checkout.
- PR bleibt Draft; kein Merge, Deployment, Produktivzugriff oder kostenpflichtiges Upgrade.

## 44. Korrektur einer falsch abgesicherten Receipt-Testannahme (20.11.2026)

- Bei der direkten Prüfung von `backend/concurrent-changes.test.js` fiel auf: Der abgelehnte `staleStrictDelete`-Auftrag wurde zuvor unter `deviceB` ausgeführt, seine fehlende Quittung aber unter `deviceA` geprüft. Weil `/sync/receipts` grundsätzlich auf das authentifizierte Konto beschränkt ist, wäre diese Prüfung auch bei einer irrtümlich für `deviceB` gespeicherten Quittung grün geblieben.
- Korrigiert: Der abgelehnte Löschauftrag wird unter `deviceA` ausgeführt, und sowohl die unmittelbare als auch die kombinierte Receipt-Abfrage erfolgen ebenfalls unter `deviceA`. Die Testaussage prüft damit die tatsächliche Abwesenheit einer Quittung beim auftraggebenden Konto.
- **Wichtig:** Die Korrektur ist auf dem Branch gespeichert, aber der Backend-Integrationstest wurde noch nicht ausgeführt. PR bleibt Draft; kein Merge, Deployment oder Kosten.

## 45. Korrektur der Geräte-/Konten-Unterscheidung im Receipt-Test (20.11.2026)

- **Präzisierung zu Abschnitt 44:** `deviceA` und `deviceB` sind zwei getrennte Sessions **desselben** Benutzerkontos. Die ursprüngliche Abfrage unter der anderen Session war deshalb keine Cross-Account-Abfrage und nicht automatisch ein falsch-positiver Test. Die damalige Begründung war unzutreffend.
- `backend/concurrent-changes.test.js` führt den veralteten Löschauftrag wieder unter `deviceB` aus und prüft dessen fehlende Quittung unter `deviceB`. Nach dem erfolgreichen versionsgeschützten Löschen unter `deviceA` werden die beiden Request-IDs explizit sowohl mit `deviceA` als auch mit `deviceB` abgefragt: Nur der erfolgreiche Löschauftrag darf bestätigt werden.
- **Noch nicht ausgeführt:** Der vollständige Backend-Integrationstest. Änderungen bleiben auf Draft-PR #38. Keine produktiven Aktionen, keine Kosten.

## 46. Erstellungsquittung überlebt Legacy-Löschung und Gerätewechsel (20.11.2026)

- `backend/concurrent-changes.test.js` bewahrt für die zusätzlich angelegte Kompatibilitätsbuchung die `legacyCreateKey` auf. Nach dem erfolgreichen alten direkten DELETE im deaktivierten Schutzmodus fragt `deviceB` über `POST /sync/receipts` die ursprüngliche Erstellungsquittung ab und erwartet weiterhin genau diesen Schlüssel.
- Das prüft, dass die unveränderliche Quittung des erfolgreich abgeschlossenen Erstellungsauftrags trotz späterer Löschung bestehen bleibt. Der Fall wird für persönliche und gemeinsame Buchungen ausgeführt.
- **Backend-Test noch nicht ausgeführt.** Kein Merge, Deployment, Produktivzugriff oder Kosten.

## 47. Alte DELETE-Routen: Wiederholung ist nicht idempotent (20.11.2026)

- `backend/concurrent-changes.test.js` erwartet nach erfolgreichem Legacy-DELETE bei unverändert deaktiviertem Schutzmodus für einen identischen zweiten direkten DELETE HTTP 404. Damit ist die fehlende Idempotenz des Altpfads als Kompatibilitätsrisiko explizit dokumentiert.
- Der neue versionsgeschützte `POST .../delete` akzeptiert dagegen die identische Wiederholung anhand seiner `request_id` und quittiert sie dauerhaft. Alte Clients dürfen nicht ohne Weiteres als gleich sicher eingestuft werden.
- **Backend-Integrationstest noch nicht ausgeführt**; keine Änderung der produktiven Löschkonfiguration. PR bleibt Draft, kein Merge/Deployment/Kosten.

## 48. Legacy-DELETE-Wiederholung innerhalb des deaktivierten Schutzmodus (20.11.2026)

- Der in Abschnitt 47 ergänzte Test war zunächst falsch positioniert: Der zweite direkte DELETE-Aufruf wurde erst **nach** der Wiederherstellung der vorherigen `PHASE2_REQUIRE_VERSIONED_DELETES`-Einstellung ausgeführt. Wenn der Testprozess zuvor `1` gesetzt hatte, wäre deshalb HTTP 409 statt des erwarteten HTTP 404 möglich gewesen.
- Korrigiert: Erster DELETE (HTTP 200) und identischer zweiter DELETE (HTTP 404) erfolgen nun innerhalb desselben `try`-Blocks mit explizit `PHASE2_REQUIRE_VERSIONED_DELETES='0'`; erst danach stellt `finally` die Ausgangseinstellung wieder her.
- Backend-Integrationstests weiterhin **nicht ausgeführt**. PR #38 bleibt Draft; kein Merge, Deployment, Produktivzugriff oder Kosten.

## 49. Direkte statische Quellcodeprüfung: 9/9 bestanden (20.11.2026)

- Aktuelle Dateien `backend/server.js`, `backend/concurrent-changes.test.js`, `backend/sync-receipts.test.js` und `backend/phase2-snapshot-contract.test.js` aus dem privaten Phase-2-Branch geladen und alle vier per JavaScript-Parser (`new Function`) erfolgreich auf Syntax geprüft.
- Fünf zusätzliche gezielte Quelltext-Invarianten erfolgreich geprüft: benutzergebundener Receipt-Filter, transaktionaler Löschpfad, Hash-Abgleich bei wiederholter Lösch-ID, beide Legacy-DELETE-Aufrufe im explizit deaktivierten Schutzmodus sowie Zwei-Session-Receipt-Prüfung im Test.
- Ergebnis **9/9 statische Prüfungen bestanden**. Das ist **kein** Ersatz für ausgeführte HTTP-/SQLite-Integrationstests und beweist nicht, dass die Backend-Tests erfolgreich laufen. Diese bleiben vor Freigabe offen. PR bleibt Draft, kein Merge, Deployment oder Kosten.
