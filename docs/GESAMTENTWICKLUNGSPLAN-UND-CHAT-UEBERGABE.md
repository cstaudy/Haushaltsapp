# Haushaltsapp – aktueller Projektstand und Arbeitsplan
Stand: 21.11.2026 · **Entwicklungsprototyp; keine Freigabe für echte Finanzdaten**

## Arbeitsregeln
- GitHub für Versionsverwaltung. **GitHub Actions nicht manuell auslösen**, bis Kontingent, Nutzen und Workflow-Konfiguration geklärt sind; vorhandene automatische Trigger gesondert prüfen.
- **Kein Merge nach main, Render-Deployment, kostenpflichtiger Build, produktiver Datenzugriff oder Migration ohne ausdrückliche Freigabe.**
- Nur synthetische Testdaten; kein automatisches Löschen von Belegen oder Daten. Vor riskanten Änderungen Backup und Rückweg.
- Status strikt trennen: implementiert / isoliert getestet / Original-Node-Test / Gerätetest / freigegeben.
- Eine aktuelle Dokumentation je Thema; alte Berichte nur über Git-Historie, keine neuen Chat-Übergabe-Duplikate.

## Produkt und Datenwelten
- Ziel: private und gemeinsame Haushaltsplanung für iPhone und Android; **keine Banking-App**, keine Zahlungsaufträge, keine automatische Bankanbindung.
- `mobile/`: Expo/React Native, lokale SQLite-Daten, Einnahmen/Ausgaben, Kategorien, Budgets, Fixkosten, Sparziele, Journal, Umbuchungen/Storno, Foto-/PDF-Belege, Demo-Haushalt. Quellcode vorhanden, native Geräteabnahme offen.
- `public-demo/`: veröffentlichte statische Browser-Demo, nur lokale Browserdaten; **kein Login und kein zentraler Sync**. Nicht mit der mobilen App gleichsetzen.
- `backend/`: Entwicklungs-API mit Haushalten, Benutzern, Rechten, Snapshot-/Versionsschutz und Deduplizierung; **kein abgenommener Produktions-Sync**.
- Drei getrennte Speicherwelten: Browser-IndexedDB/LocalStorage, mobile SQLite/Dateien, Backend SQLite. **Keine automatische Zusammenführung.**

## Aktueller Entwicklungsstand
| Bereich | Implementiert | Geprüft | Noch offen |
|---|---|---|---|
| Mobile Finanzfunktionen | Quellcode vorhanden | lokale/isolierte Tests | Original-Node, SQLite auf Geräten, Neustart |
| Haushaltswechsel und asynchrone Schreibsperren | V88–V90 auf Entwicklungsbranch | 20/20 isolierte V8-Checks | vollständiger Node-/Gerätelauf |
| SQLite-Engine-Smoke | 3 synthetische Node-Tests | 3/3 lokal unter Node 22.16.0 | echte App-Schema-Integration |
| Backend API und Rechte | Entwicklungsbausteine | historische Teilnachweise | komplette aktuelle Backend-HTTP-Suite |
| Backup/Restore und Belege | Code und viele Tests | historische isolierte Tests | **Zweitgeräte-Restore mit Belegen nicht bestätigt** |
| Browser-Demo | Quellcode vorhanden | historische Tests | Safari/mehrere Tabs/Recovery-E2E |
| Synchronisation | Teilweise vorbereitet | keine Produktionsfreigabe | zwei Geräte, Offline-Konflikte, Rechteentzug |
| Native Test-App | Expo-Quellcode | keine bestätigte Pilotinstallation | Lockdatei, iOS-Bundle-ID/Signierung, Testbuild |

## Verbindliche Test- und Freigabereihenfolge
1. Vollständigen Originalcheckout auf exakter Commit-SHA bereitstellen; `node --version` dokumentieren. Frühere Container-Umgebung konnte `github.com` nicht per DNS erreichen.
2. `cd backend && npm run test:sqlite && npm test`; `cd ../mobile && npm run test:offline-core && npm run test:all`. **Noch nicht als Gesamtsuite erfolgreich ausgeführt.**
3. Bestehende Mobile-Integrationstests `mobile/tests/sqliteIntegration.test.cjs` und `databaseGuards.test.cjs` prüfen, keine doppelten Ersatztests ohne Lücke.
4. A01–A08 (mobile Buchungen/Haushalte), B01–B06 (Backup/Restore), C01–C04 (Browser), D01–D06 (Backend/Rechte) mit fiktiven Daten durchführen. Status und Evidenz in [E2E-Testprotokoll](E2E-ABNAHME-TESTPROTOKOLL.md).
5. Installierbare Android-/iPhone-Testversion, Belegdateien, Abbruch/Neustart, Offline→Online, Restore auf zweitem Gerät. Sprachvorschau V01–V17 zusätzlich testen.
6. Erst danach Release-/Datenschutzentscheidung. Keine automatische Freigabe aus grünen isolierten Tests.

## Kritische Risiken
- **R1:** Zweitgeräte-Restore einschließlich Belegen nicht bestätigt → Datenverlust möglich.
- **R2:** Mobile, Browser und Backend sind unabhängig → kein impliziter gemeinsamer Datenstand.
- **R3:** Mehrbenutzerrechte und Konfliktauflösung nicht Ende-zu-Ende geprüft → Privatsphärenrisiko.
- **R4:** Native Build-/Signierungsvoraussetzungen fehlen → App noch nicht zuverlässig auf Testgeräten installierbar.
- **R5:** Original-Gesamtsuiten wegen Checkout-/Umgebungsproblemen noch nicht ausgeführt.
- **R6:** GitHub Actions: sieben vorhandene Workflows, viele historische Läufe; Verbrauch/Abrechnung nicht über Repo-API einsehbar. Keine manuellen Auslösungen, bis Kontingent geprüft.

## Dokumente und Arbeitsorganisation
- **Dokumentationsindex:** [docs/README.md](README.md)
- **Testumgebung:** [Offline Node/SQLite/Backend](TESTUMGEBUNG-OFFLINE-NODE-SQLITE-BACKEND.md)
- **Abnahme:** [E2E-Testprotokoll](E2E-ABNAHME-TESTPROTOKOLL.md)
- **Builds:** [Native Build-Abnahme](INSTALLIERBARE-APP-BUILD-ABNAHME.md)
- **Architektur:** [Finanzmodell](finanzmodell-und-produktarchitektur.md), [API-Vertrag](API-VERTRAG-V1.md), [Konten/Sync](ARCHITEKTUR-KONTEN-UND-SYNC.md)
- **Aktueller Bereinigungsbranch:** `chore/docs-consolidation-2026-11-21`, aus `fix/household-category-write-lock-2026-11-21`. `main` unverändert.
- Historische Entwicklungsberichte und frühere Testzahlen sind in **Git-Commits** nachvollziehbar; sie sind keine aktuellen Testnachweise. Für jeden neuen Schritt nur hier eine kurze Statuszeile und im jeweiligen Testprotokoll das konkrete Ergebnis erfassen.

## 30-Tage-Bereinigung – verbindliche Entscheidung (21.11.2026)
- **Nur bereits entfernte und nachweislich nicht mehr referenzierte Belegdateien**, frühestens nach 30 × 24 Stunden; **keine** aktive Buchung, Konto-, Haushalts-, Backup- oder Belegdatei löschen.
- Neu: `mobile/src/phase3CleanupExecutionGate.mjs` plus `.test.mjs`, `npm run test:retention-gate`. Rein lesender, fail-closed Schutz gegen Haushaltswechsel, aktive Schreiber, Backup/Restore, unvollständiges Inventar und fehlende Quarantäne/Journal.
- **13/13 isolierte V8-Prüfungen tatsächlich bestanden**; originale Node-Suite und echte Dateisystem-/SQLite-Geräteabnahme **NOT_RUN**. Automatische Löschung **nicht** aktiviert.
- Maßgeblicher Funktionsvertrag: [30-Tage-Aufbewahrung](funktionen/aufbewahrung-30-tage.md).

## Sprache – nächster Funktionsbaustein (21.11.2026)
- `mobile/src/voiceSpeechOutput.mjs`: rein lokale, bestätigungspflichtige Vorbereitung von Monatsausgabe- und Buchungshinweis-Texten, ohne Audio, Mikrofon, Netzwerk oder Datenbankzugriff.
- `mobile/src/voiceSpeechOutput.test.mjs` und `npm run test:voice-output`; 9/9 isolierte V8-Funktionsprüfungen bestanden. Vollständige Node- und iOS-/Android-Audiotests **NOT_RUN**.
- Echte Speech-to-Text-/Text-to-Speech-Geräteadapter, Berechtigungen und Start/Stop noch offen. [Aktueller Sprachvertrag](funktionen/sprache.md).

## OCR und Belegfotos – Funktionsbaustein (21.11.2026)
- `mobile/src/receiptOcrDraft.mjs`: rein lokale Extraktion von Händler, Datum und eindeutig markiertem Gesamtbetrag aus **bereits erkanntem OCR-Text**, mit expliziter Bestätigung und Haushaltsbindung; **keine Buchung**.
- `mobile/src/receiptOcrDraft.test.mjs`, `npm run test:ocr` mit bestehendem Belegdateitest. **10/10 isolierte V8-Prüfungen bestanden**; vollständige Node-/Kamera-/OCR-/SQLite-/Gerätetests **NOT_RUN**.
- Echte native Fotoerfassung, OCR-Engine, Dublettenprüfung, editierbare Vorschau, Rechteprüfung und Backup/Restore fehlen als geprüfte Integration. [Funktionsvertrag](funktionen/belege-ocr.md).

## Private und gemeinsame Konten – Sicherheitsbaustein (21.11.2026)
- `mobile/src/accountVisibilityGate.mjs`: rein lesender, fail-closed Sichtbarkeitsfilter für Eigentümer-Privatkonten und eindeutig bestätigte Haushaltsmitgliedschaft. **Kein** Ersatz für serverseitige Rechteprüfung.
- `mobile/src/accountVisibilityGate.test.mjs` und `npm run test:account-visibility` mit vorhandenen Vertragsprüfungen. **12/12 isolierte V8-Prüfungen bestanden**; originale Node-/Backend-/SQLite-/Zweitgerätetests **NOT_RUN**.
- UI-Integration, aktueller Rechtewiderruf, Offline-Cache-Schutz und echte Ende-zu-Ende-Synchronisierung noch offen. [Funktionsvertrag](funktionen/konten.md).

## Erste tatsächliche App-Integration – Belegtext (21.11.2026)
- `mobile/App.js` bindet `ReceiptOcrDraftPanel.jsx` unter **Dokumente & Kassenbons** ein: manuelle Texterkennungsvorschau, korrigierbare Felder und bestätigter Übergang in das vorhandene Ausgabenformular. Keine automatische Speicherung, keine Kamera-OCR.
- `receiptOcrDraft.mjs`: Fehler in der Händler-/Datumszeilen-Erkennung korrigiert. `scripts/receiptOcrWiring.test.mjs` neu in `npm run test:ocr`.
- **10/10 isolierte V8-/Quellcode-Integrationsprüfungen bestanden**; vollständiger Node-Testlauf, Expo-Start und echte iOS-/Android-Abnahme **NOT_RUN**.
- Nächste Integrationsarbeit: Navigation/Haushaltswechsel auf Geräten testen, sichere Kamera-OCR-Engine wählen und serverseitige Konto-/Belegberechtigungen durchgehend anbinden.

## Navigation und Haushaltswechsel – zusätzliche Isolation (21.11.2026)
- `mobile/App.js`: bestehende Schreibsperre und asynchrone Generationsprüfung beibehalten; weitere Finanzformular-Entwürfe, Händler-Suchergebnisse, Sprachwarnung und Beleg-/Kontoauswahl beim Haushaltswechsel zurücksetzen.
- `scripts/householdNavigationReset.test.mjs`, `npm run test:household-navigation`: Quellcode-Regressionstests ergänzt. **15/15 relevante Reset-Marker im GitHub-Quellcode verifiziert**; vollständige Node-/Expo-/Geräteprüfung **NOT_RUN**.
- Verbleibend: A→B→A-Wechsel unter laufenden Abfragen, Offline-Cache und serverseitige Benutzer-/Haushaltsrechte mit zwei Geräten testen. [Navigationsvertrag](funktionen/browser-navigation.md).

## Asynchrone A→B→A-Haushaltswechsel (21.11.2026)
- `mobile/App.js`: Händler-Suchergebnisse generationengebunden und sofortige Invalidierung bei Haushaltswechsel; Belegdatei-Öffnung prüft vor Vorschau/Teilen erneut die aktuelle Generation.
- `scripts/householdAsyncIsolation.test.mjs` zu `npm run test:household-navigation` hinzugefügt. **8/8 gezielte Quellcodeprüfungen bestanden**; echte Node-/Expo-/SQLite-/Gerätetests **NOT_RUN**.
- Nächster Schritt: simulierte verzögerte Datenbank-/Dateisystemantworten und vollständige Sitzungs-/Cache-Isolation prüfen. [Navigation](funktionen/browser-navigation.md).

## Verzögerte Abfragen und A→B→A-Laufzeittest (21.11.2026)
- `mobile/src/householdAsyncReadGate.mjs`: wiederverwendbare Prüfung von Generation und Haushalt vor dem Setzen geladener Daten; `mobile/App.js` nutzt diese für alle `refresh()`-Ergebnisse.
- `mobile/src/householdAsyncReadGate.test.mjs`: künstlich verzögerte Promise-Antworten für A→B→A und B→A, ungültige Tokens; Teil von `npm run test:household-navigation`.
- **6/6 isolierte V8-Laufzeitprüfungen bestanden**, inklusive tatsächlich verzögert aufgelöster Promise. **NOT_RUN:** vollständige Node-/SQLite-/Expo-/Gerätetests.
- Nächste Schritte: reale verzögerte SQLite-Abfragen und Berechtigungswiderruf/Offline-Cache auf Geräten. [Navigationsstatus](funktionen/browser-navigation.md).

## Rechteentzug und Offline-Cache – gemeinsame Haushalte (21.11.2026)
- `mobile/src/authorizedSnapshotGate.mjs`: autorisierten Snapshot fail-closed prüfen; `SharedHouseholds.js` nutzt ihn bei Wiederherstellung und Aktualisierung. Entzogene ausgewählte Haushalte werden samt gemeinsamer Anzeige-/Bearbeitungsdaten aus der Ansicht entfernt.
- `mobile/src/authorizedSnapshotGate.test.mjs`, `npm run test:authorized-snapshot`. **8/8 isolierte V8-Prüfungen bestanden**; vollständige Node-/Backend-/SQLite-/Gerätetests **NOT_RUN**.
- Weiter offen: echte Serverwiderrufsprüfung für jeden API-Aufruf, verzögerte Synchronisierung und Offline-Cache-/Sitzungswechsel mit zwei Geräten. [Kontenvertrag](funktionen/konten.md).

## Zwei-Benutzer-Rechteentzug mit fiktiver Offline-Buchung (21.11.2026)
- `backend/revoked-offline-replay.test.js`: lokaler HTTP-/SQLite-Integrationstest mit zwei fiktiven Konten, Einladung, privater Buchung, Entzug, wiederholtem 403 auf gemeinsame Offline-Nutzlast, Snapshot und unveränderten Serverbuchungen. `npm run test:revocation`, außerdem in `backend/npm test`.
- **NOT_RUN:** Checkout des Branches im lokalen Node-Testcontainer scheiterte an DNS/Netzwerkzugriff auf GitHub. Kein behaupteter Testpass, keine Aktionen auf einem echten Backend.
- Nächster Schritt: Test in verfügbarer Node-22-Umgebung ausführen; anschließend echte mobile Outbox-/SecureStore-Erhaltung bei 403 und zwei Geräte prüfen. [Kontenstatus](funktionen/konten.md).

## Mobile Offline-Replay-Sperre nach Rechteentzug (21.11.2026)
- `mobile/src/phase2ReplayAccessGate.mjs`: schreibfreier, fail-closed Vorabcheck mit frischem autorisierten Snapshot. `pendingSync.js` stoppt den gesamten offenen Stapel vor Übertragung bei fehlender Mitgliedschaft/ungültigem Snapshot/Netzwerkfehler; Queue bleibt erhalten.
- `SharedHouseholds.js` pausiert automatische Vordergrund-Retries nach 403 bis zu einer expliziten manuellen Wiederholung oder neuer Anmeldung. `npm run test:replay-access` ergänzt.
- **7/7 isolierte V8-Prüfungen bestanden**; echte Node-/SQLite-/SecureStore-/Expo-/Gerätetests **NOT_RUN**.
- Nächster Schritt: echte Outbox-/SecureStore-Integration und Berechtigungswiderruf mitten im Upload testen; Server muss weiterhin jeden Schreibaufruf autorisieren. [Kontenvertrag](funktionen/konten.md).

## Mobile Offline-Outbox-Integration mit simuliertem SQLite/SecureStore (21.11.2026)
- `mobile/scripts/offlineQueueRevocationIntegration.test.mjs` lädt die echte `pendingSync.js`-Implementierung mit flüchtigen Testadaptern und simuliert Rechteentzug, 403 während Upload, Verbindungsabbruch und erfolgreichen Wiederholungsversuch ohne Doppelübertragung. `npm run test:offline-queue-revocation`.
- **NOT_RUN:** Kein vollständiger Node-/Expo-/SQLite-/SecureStore-/Gerätetest durchgeführt; alle Testkonten und Finanzdaten sind synthetisch.
- Nächster Schritt: Test in Node-22-Umgebung ausführen, anschließend Absturz nach Server-Commit vor Antwort und Wiederanlauf auf realen Geräten prüfen. [Kontenstatus](funktionen/konten.md).

## Absturz nach Commit / verlorene Serverantwort (21.11.2026)
- Mobile `scripts/offlineQueueRevocationIntegration.test.mjs`: Commit trotz verlorener Antwort, sichere Receipt-Wiederherstellung ohne erneuten POST, Receipt-Ausfall und ungültige Receipt-ID. `npm run test:lost-response`.
- Backend `lost-response-idempotency.test.js`: echte lokale HTTP-/SQLite-Integration mit identischer `request_id`, unveränderter Buchung bei verändertem Payload und Receipt-Abfrage. `npm run test:lost-response`, in Backend-`npm test`.
- **NOT_RUN:** Kein vollständiger Node-/SQLite-/Expo-/Gerätetest ausgeführt; nur synthetische Daten.
- Nächster Schritt: beide Tests lokal mit Node 22 ausführen und danach Prozessabsturz/Neustart auf Gerät prüfen. [Kontenstatus](funktionen/konten.md).

## Crash-Recovery: gezielte Ausführung und Testadapter-Korrektur (21.11.2026)
- Fehler in `mobile/scripts/offlineQueueRevocationIntegration.test.mjs` korrigiert: `addHouseholdEntry` erhält Haushalt-ID als erstes und Payload als zweites Argument.
- Danach **3/3 isolierte V8-Laufzeitprüfungen bestanden**, mit dem echten `pendingSync.js`-Funktionskörper und flüchtigen Speicher-/API-Adaptern: verlorene Antwort, Receipt-Wiederherstellung ohne Doppel-POST, Rechteentzug vor Replay.
- **Weiter NOT_RUN:** komplette Node-Testdateien, echte Backend-SQLite-Integration, Expo-/SecureStore-Gerätetest. Kein erreichbarer GitHub-Checkout im Container. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: Node-22-Testdateien im Repository-Checkout ausführen und den tatsächlichen Prozessabsturz zwischen SecureStore-Staging, SQLite-Insert und Server-Receipt auf einem Testgerät simulieren.

## Absturzgrenzen beim Offline-Staging (21.11.2026)
- Zwei neue Regressionstests in `mobile/scripts/offlineQueueRevocationIntegration.test.mjs`: Crash nach SQLite-Insert vor Staging-Marker-Löschung; widersprüchlicher Staging-Marker zu vorhandener Queue-Zeile.
- **4/4 isolierte V8-Laufzeitprüfungen bestanden** gegen den echten `pendingSync.js`-Funktionskörper: Staging plus Receipt, fehlender Payload, bereits vorhandene SQLite-Zeile und Metadatenkonflikt.
- **Weiter NOT_RUN:** vollständige Node-Testdateien, persistente SQLite-/OS-SecureStore-Gerätetests und echter Prozessneustart.
- Nächster Schritt: Tests mit lokalem Repository-Checkout unter Node 22 ausführen; danach Geräte-Prozessabsturz an den beiden Speichergrenzen und Neustart mit realem SecureStore testen. [Kontenstatus](funktionen/konten.md).

## Offline-Warteschlange: neue Modulinstanz nach simuliertem Neustart (21.11.2026)
- `mobile/scripts/offlineQueueRevocationIntegration.test.mjs` unterstützt jetzt `fixture().restart()`: neue Node-VM-Instanz von `pendingSync.js`, aber dieselben flüchtigen SQLite-/SecureStore-Daten.
- Zwei neue Tests: Staging-Payload vor SQLite-Insert mit bestätigtem Server-Receipt und bereits vorhandene Queue-Zeile mit verlorenem HTTP-Response; beide dürfen keinen neuen POST erzeugen.
- **NOT_RUN** für die neuen vollständigen Node-Testfälle; kein realer Geräteprozess-Neustart, keine echte SQLite-/SecureStore-Persistenzprüfung. GitHub-Checkout im Container weiterhin nicht erreichbar.
- Nächster Schritt: vollständige Node-22-Testdatei ausführen und danach echte Geräte-Persistenz und Prozessabbruch prüfen. [Kontenstatus](funktionen/konten.md).

## Staging-Marker bei fehlendem SecureStore-Payload geschützt (21.11.2026)
- Produktionskorrektur in `mobile/src/pendingSync.js`: `recoverStagedUnlocked()` validiert bei bereits vorhandener SQLite-Zeile jetzt ebenfalls den geschützten Payload samt `request_id`, bevor der Staging-Marker entfernt wird.
- Zwei neue Tests mit frischer Modulinstanz in `mobile/scripts/offlineQueueRevocationIntegration.test.mjs`: fehlender und widersprüchlicher SecureStore-Inhalt. **3/3 gezielte V8-Prüfungen bestanden** (inklusive gültiger Wiederherstellung).
- **NOT_RUN:** vollständiger Node-Testlauf und echte Expo-/SQLite-/SecureStore-Geräteprüfungen. GitHub-Checkout aus Container weiterhin wegen DNS nicht verfügbar.
- Nächster Schritt: vollständige Node-22-Suite ausführen und anschließend tatsächlichen Prozessabbruch und Wiederherstellung auf Testgerät prüfen. [Kontenstatus](funktionen/konten.md).

## Echte Replay-Berechtigungsprüfung im Queue-Integrationstest (21.11.2026)
- `mobile/scripts/offlineQueueRevocationIntegration.test.mjs` verwendet jetzt die produktive `authorizePendingReplay()` aus `phase2ReplayAccessGate.mjs` statt eines vereinfachten Stubs.
- Zwei neue Tests für unvollständige `shared_entries` und doppelte Haushaltsmitgliedschaften. **4/4 isolierte V8-Laufzeitprüfungen bestanden** (gültig, unvollständig, doppelt, Zugriff entzogen), jeweils gegen produktive Queue- und Gate-Funktionen.
- **NOT_RUN:** komplette Node-Testdateien, echte SQLite-/SecureStore-/Backend-Integration und Geräteprüfungen. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: Node-22-Suite auf lokalem Checkout ausführen und bei echten OS-Neustarts Persistenz und fail-closed Verhalten nachweisen.

## Kontentrennung bei Offline-Receipt-Abgleich (21.11.2026)
- Zwei neue Tests in `mobile/scripts/offlineQueueRevocationIntegration.test.mjs` mit zwei synthetischen Konten: nach frischer Modulinstanz nur Receipt-IDs des aktiven Kontos abfragen; fremde Receipt-ID als fehlerhafte Antwort behandeln, ohne irgendeine Queue zu verändern.
- **2/2 gezielte V8-Laufzeitprüfungen bestanden** mit echten Queue- und Replay-Gate-Funktionen und flüchtigen Speicheradaptern.
- **NOT_RUN:** vollständige Node-Tests, Backend-/SQLite-/SecureStore-Integration und Geräte-Neustart. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: Node-22-Suite auf lokalem Checkout ausführen und danach tatsächliche Konto-Wechsel-/App-Neustart-Szenarien auf Testgerät prüfen.

## Mehrere Receipt-Batches ohne partielle Bestätigung (21.11.2026)
- Produktionsfix in `mobile/src/pendingSync.js`: `reconcileReceiptsUnlocked()` validiert jetzt **alle** 100er-Receipt-Gruppen, bevor irgendeine Queue-Zeile gelöscht wird.
- Drei neue Tests mit 101 synthetischen Buchungen: ungültige zweite Antwort, Ausfall der zweiten Abfrage, zwei gültige Antworten. **3/3 isolierte V8-Laufzeitprüfungen bestanden** (101 erhalten / 101 erhalten / 101 abgeglichen, jeweils ohne POST).
- **NOT_RUN:** komplette Node-Tests und echte SQLite-/SecureStore-Gerätetests. Löschphase ist nicht als atomare Mehrspeicher-Transaktion garantiert. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: vollständige Node-22-Tests ausführen und Löschphasen-Crash/Neustart auf Testgerät überprüfen.

## Unterbrochene SQLite-Löschung beim Receipt-Abgleich (21.11.2026)
- Neuer Integrationstest mit injiziertem SQLite-DELETE-Fehler beim zweiten von drei bestätigten Requests und anschließender frischer VM-Modulinstanz mit denselben Mock-Stores.
- **1/1 gezielte V8-Laufzeitprüfung bestanden:** zwei Requests bleiben nach Fehler erhalten; beim Neustart werden sie anhand der Server-Receipts ohne POST abgeglichen.
- **Bekannte Grenze:** Nach erfolgreichem SQLite-DELETE, aber gescheitertem SecureStore-DELETE, ist ein verwaister geschützter Payload möglich; keine atomare Transaktion über beide Speicher. Echte Geräte-Prozessabstürze und vollständige Node-Suite weiterhin **NOT_RUN**. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: gezielte Behandlung/verifizierbare Bereinigung verwaister SecureStore-Payloads prüfen, ohne Queue-Inhalte oder fremde Konten zu gefährden; vollständige Node-22-Suite auf lokalem Checkout ausführen.

## Sichtbarer SecureStore-Cleanup-Fehler nach Receipt (21.11.2026)
- `mobile/src/pendingSync.js`: `removePending()` verschluckt SecureStore-Löschfehler nicht mehr; Receipt-Abgleich meldet strukturierten Fehler. SQLite-Zeile kann bereits gelöscht sein; verwaister geschützter Payload bleibt erhalten.
- Neuer Integrationstest mit zwei synthetischen Konten, injiziertem SecureStore-Löschfehler und frischer Modulinstanz. **1/1 gezielte V8-Laufzeitprüfung bestanden**: Fehler sichtbar, fremdes Konto unberührt, kein POST.
- **Bewusst kein automatisches Orphan-Sweeping** ohne belastbaren kontogebundenen Eigentumsnachweis. Vollständige Node-Suite und echte Geräte-Persistenzprüfungen **NOT_RUN**. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: kontogebundene, absturzfeste Cleanup-Metadaten konzipieren und mit Tests absichern; Node-22-Suite lokal ausführen.

## Dauerhafte, kontogebundene SecureStore-Cleanup-Aufträge (21.11.2026)
- `mobile/src/pendingSync.js`: neue Tabelle `pending_secure_cleanup(request_id,owner)`; Cleanup-Auftrag vor SQLite-DELETE, owner-scoped Wiederaufnahme zu Beginn des Receipt-Abgleichs, SecureStore-DELETE nur wenn keine SQLite-Zeile mit derselben Request-ID mehr existiert.
- Zwei neue Integrationstests: Wiederaufnahme nach SecureStore-Fehler und Modul-Neustart; Schutz noch aktiver Queue-Einträge.
- **26/26 Tests der Integrationstestdatei in isoliertem V8-Harness bestanden** mit tatsächlichem Testquelltext und produktiven Queue-/Access-Gate-Funktionen. **NOT_RUN:** regulärer `node --test`-Lauf, reale SQLite-/SecureStore-/Expo-Integration und Geräteprüfungen. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: vollständige Node-22-Suite auf lokalem Checkout, dann Geräte-Neustart und Wiederaufnahme nach SecureStore-Löschfehler testen.

## Fremder Cleanup-Auftrag blockiert SQLite-Löschung (21.11.2026)
- `mobile/src/pendingSync.js` prüft nach `INSERT OR IGNORE` in `pending_secure_cleanup` den gespeicherten Kontoinhaber; bei Kollision mit einem fremden `owner` wird die Queue-Zeile nicht gelöscht.
- Neuer Regressionstest für fremden Cleanup-Auftrag. **27/27 Tests der Integrationstestdatei im isolierten V8-Harness bestanden** mit echtem Testquelltext und produktiven Queue-/Gate-Funktionen.
- **NOT_RUN:** vollständiger Node-22-Testlauf, echte SQLite-/SecureStore-Persistenz und Gerätetests. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: reguläre Node-Tests lokal ausführen; danach SQLite-Transaktionsgrenzen und Eigentumsprüfungen unter realen App-Neustarts prüfen.

## Cleanup-Absturzgrenzen und Konto-Isolation erweitert (21.11.2026)
- Zwei neue Tests in `mobile/scripts/offlineQueueRevocationIntegration.test.mjs`: Crash nach dauerhaftem Cleanup-Auftrag vor SQLite-DELETE und Wiederaufnahme nach Neustart; anderes Konto darf fremden verwaisten Cleanup-Auftrag nicht abarbeiten.
- **29/29 Tests der Integrationstestdatei im isolierten V8-Harness bestanden** (tatsächlicher Testquelltext, produktive Queue-/Gate-Funktionen, simulierte Speicher).
- **NOT_RUN:** reguläre Node-22-Tests, reale Expo-SQLite-/SecureStore-Persistenz, OS-Prozessabbruch auf Testgerät. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: `cd mobile && npm run test:offline-queue-revocation` in einem lokalen Checkout mit Node 22 ausführen; danach auf Testgerät tatsächliche App-Neustarts und Löschfehler prüfen. Keine Actions oder Deployments ohne Freigabe.

## Request-ID-Wiederverwendung während SecureStore-Cleanup gesperrt (21.11.2026)
- Produktionsänderung in `mobile/src/pendingSync.js`: `enqueuePending()` und `replacePending()` lehnen eine Kennung ab, solange `pending_secure_cleanup` einen offenen Auftrag dazu enthält; verhindert Überschreiben verwaister geschützter Payloads, auch kontenübergreifend.
- Zwei neue Tests in `mobile/scripts/offlineQueueRevocationIntegration.test.mjs`. **31/31 Integrationstests im isolierten V8-Harness bestanden**.
- **NOT_RUN:** regulärer Node-22-Testlauf, echte SQLite-/SecureStore-Geräteintegration. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: vollständige Node-22-Tests lokal ausführen und SecureStore-/SQLite-Crash-Recovery auf Testgerät prüfen; keine GitHub Actions ohne Freigabe.

## Manuelles Rebase mit dauerhaftem Cleanup-Auftrag (21.11.2026)
- `mobile/src/pendingSync.js` schreibt in `replacePending()` den kontogebundenen Cleanup-Auftrag für die alte Kennung innerhalb der SQLite-Transaktion, prüft dessen Eigentümer und verarbeitet die SecureStore-Löschung über den wiederaufnehmbaren Cleanup-Pfad. Neue Kennung wird auch innerhalb der Transaktion gegen offene Cleanup-Aufträge geprüft.
- Zwei neue Tests: SecureStore-Fehler nach Rebase mit Wiederaufnahme nach Modul-Neustart; fremder Cleanup-Auftrag blockiert Rebase.
- **33/33 Tests der Integrationstestdatei im isolierten V8-Harness bestanden.** **NOT_RUN:** regulärer Node-22-Lauf, echte SQLite-Transaktions-Rollbacks und Geräte-/SecureStore-Tests. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: echte Node-22-Tests auf Checkout ausführen, anschließend SQLite-Rollback- und SecureStore-Neustartszenarien auf Testgerät prüfen.

## Rebase-Transaktions-Rollback simuliert (21.11.2026)
- `mobile/scripts/offlineQueueRevocationIntegration.test.mjs`: `withTransactionAsync`-Mock führt bei Fehlern Rollback der simulierten SQLite-Tabellen `pending`, `pending_conflicts`, `pending_secure_cleanup` durch.
- Zwei neue Tests injizieren SQLite-INSERT- und DELETE-Fehler während manueller Rebase-Transaktion. Alte Queue-Zeile und SecureStore-Payload bleiben erhalten; kein verwaister alter Cleanup-Auftrag.
- **35/35 Tests der Integrationstestdatei im isolierten V8-Harness bestanden.** **NOT_RUN:** regulärer Node-22-Testlauf, echte Expo-SQLite-Transaktions- und Gerätetests.
- Offener Randfall: Bei fehlgeschlagenem Rebase kann der neue SecureStore-Payload bereits geschrieben sein, obwohl die SQLite-Transaktion zurückrollt. Sichere Bereinigung/Recovery dafür gesondert planen. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: neuen SecureStore-Payload bei abgebrochenem Rebase absturzsicher behandeln; danach reguläre Node-22- und Gerätetests.

## Absturzsichere Bereinigung des neuen Rebase-Payloads (21.11.2026)
- `mobile/src/pendingSync.js`: `replacePending()` reserviert `pending_secure_cleanup` für die neue Request-ID **vor** dem SecureStore-Schreiben. Bei erfolgreichem SQLite-Tausch wird diese Reservierung innerhalb derselben Transaktion entfernt; bei Rollback bleibt sie zur owner-scoped Wiederherstellung erhalten.
- Zwei neue Tests für abgebrochenen Rebase mit verwaistem neuem SecureStore-Payload und für erfolgreichen Rebase ohne Reservierungsrest.
- **37/37 Tests der Integrationstestdatei im isolierten V8-Harness bestanden.** **NOT_RUN:** regulärer Node-22-Testlauf, reale SQLite-/SecureStore-Transaktionen und App-Neustarts auf Testgerät. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: vollständigen Node-22-Testlauf auf lokalem Checkout durchführen; anschließend echte Geräte-/Prozessabbruchtests an den SQLite-/SecureStore-Grenzen. Keine Actions oder Deployments ohne Freigabe.

## Staging-/Cleanup-Kollisionen blockiert (21.11.2026)
- `mobile/src/pendingSync.js` `recoverStagedUnlocked()` verhindert die Wiederherstellung einer SQLite-Queue-Zeile, wenn ihre Request-ID bereits durch `pending_secure_cleanup` reserviert ist. Auch fremde Konten können dadurch keine Cleanup-reservierte ID reaktivieren.
- Zwei neue Regressionstests; **39/39 Tests der Integrationstestdatei im isolierten V8-Harness bestanden**.
- **NOT_RUN:** regulärer Node-22-Lauf, echte SQLite-/SecureStore-Integration und Gerätetests. Persistierte widersprüchliche Marker bleiben absichtlich erhalten und erfordern Prüfung. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: Node-22-Testlauf auf Checkout und reale App-Neustarts/Transaktionsfehler auf Testgerät verifizieren; keine Actions/Deployments ohne Freigabe.

## Rebase-SecureStore-Fehler nach Modul-Neustart getestet (21.11.2026)
- `mobile/scripts/offlineQueueRevocationIntegration.test.mjs` deckt nun auch den SecureStore-Schreibfehler vor SQLite-Tausch und den SecureStore-Löschfehler nach erfolgreichem SQLite-Tausch ab; beide werden mit frischer Modulinstanz und persistenten Mock-Stores geprüft.
- **41/41 Tests der Integrationstestdatei im isolierten V8-Harness bestanden.** **NOT_RUN:** regulärer Node-22-Testlauf, reale Expo-SQLite-/SecureStore-Integration und Gerätetests. [Kontenstatus](funktionen/konten.md).
- Wichtiger Folgepunkt: Ein post-commit SecureStore-Löschfehler wird als `replacePending()`-Fehler sichtbar, obwohl der SQLite-Tausch bereits abgeschlossen ist. Aufrufer-/UI-Verhalten auf mehrdeutige Rebase-Ergebnisse prüfen und Queue-Zustand erneut laden.
- Nächster Schritt: regulären Node-22-Testlauf im Checkout durchführen und anschließend das UI-Verhalten bei mehrdeutigen post-commit Fehlern absichern.

## UI behandelt mehrdeutige Rebase-Ergebnisse (21.11.2026)
- `mobile/src/SharedHouseholds.js` liest nach `replacePending()`-Fehler die lokale Queue erneut. Wenn die neue Request-ID persistiert ist und die alte fehlt, wird die Konfliktansicht aktualisiert und die Nutzerin/der Nutzer über die noch offene SecureStore-Bereinigung informiert, ohne fälschlich einen gescheiterten Rebase anzunehmen.
- Neue `mobile/scripts/rebasePostCommitUiWiring.test.mjs` mit zwei statischen UI-Wiring-Checks; **2/2 im isolierten V8-Harness bestanden**. Bestehende 41 Queue-Integrationstests nicht erneut ausgeführt.
- **NOT_RUN:** reguläre Node-22-Tests, echte Expo-/React-Native-Geräte- und UI-Tests. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: `node --test scripts/rebasePostCommitUiWiring.test.mjs scripts/offlineQueueRevocationIntegration.test.mjs` in einem lokalen Checkout mit Node 22 ausführen; anschließend echte post-commit SecureStore-Fehler auf Testgerät prüfen.

## Metadatenbasierte Rebase-Bestätigung (21.11.2026)
- `mobile/src/pendingSync.js` stellt `inspectRebaseCommit(owner,oldId,newId)` bereit: kontogebundene SQLite-Abfrage ohne SecureStore-Entschlüsselung anderer Queue-Payloads.
- `mobile/src/SharedHouseholds.js` nutzt die Prüfung nach einem mehrdeutigen Rebase-Fehler; bei unklaren Metadaten bleibt der ursprüngliche Fehler maßgeblich.
- Zwei neue Queue-Tests und aktualisierte UI-Wiring-Checks: **45/45 Prüfungen im isolierten V8-Harness bestanden** (43 Queue-Integrationstests, 2 statische UI-Checks).
- **NOT_RUN:** reguläre Node-22-Suite, echte Expo-SQLite-/SecureStore- und Gerätetests. Folgepunkt: `refreshPending()` entschlüsselt weiterhin alle Queue-Payloads und kann bei anderweitig beschädigter Queue nach erfolgreicher Metadatenbestätigung fehlschlagen. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: UI-Refresh nach bestätigtem Rebase robust gegenüber unabhängigen Payload-Fehlern gestalten; Node-22-Tests und Gerätetests nachholen.

## UI-Fallback nach bestätigtem Rebase bei beschädigter Queue (21.11.2026)
- `mobile/src/SharedHouseholds.js`: Wenn `refreshPending()` nach einem bereits abgeschlossenen Rebase wegen einer anderen unlesbaren Offline-Buchung scheitert, werden alte Queue-Details entfernt. Der offene Zähler wird unabhängig über `countPending(userId)` neu geladen; bei Fehler steht `unbekannt` statt 0. Die Meldung bestätigt die lokale Vormerkung und weist auf die notwendige Prüfung hin.
- Ein neuer statischer UI-Wiring-Test; **46/46 Prüfungen im isolierten V8-Harness bestanden** (43 Queue-Integrationstests, 3 statische UI-Checks).
- **NOT_RUN:** reguläre Node-22-Tests, echte React-Native-/Expo-Geräte- und UI-Tests. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: echte Node-22-Suite auf Checkout und Geräte-/App-Neustarttests durchführen; UI-Fallback mit absichtlich unlesbarem Testpayload manuell verifizieren.

## Keine veralteten Konfliktaktionen bei beschädigter Queue (21.11.2026)
- `mobile/src/SharedHouseholds.js` entfernt nach einem bestätigten Rebase bei fehlgeschlagenem vollständigen Queue-Refresh sowohl veraltete Buchungsdetails als auch zwischengespeicherte Konfliktaktionen (`setSyncConflicts([])`). Der owner-scoped Queue-Zähler bleibt separat lesbar bzw. wird als unbekannt angezeigt.
- `mobile/package.json`: neue Befehle `npm run test:rebase-ui` und `npm run test:offline-rebase` (Queue + UI + Replay-Access-Gate).
- Neuer statischer UI-Regressionstest; **47/47 Prüfungen im isolierten V8-Harness bestanden** (43 Queue-Integrationstests, 4 UI-Wiring-Checks).
- **NOT_RUN:** regulärer Node-22-Testlauf und echte Expo-/React-Native-Gerätetests. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: `cd mobile && npm run test:offline-rebase` in einem lokalen Checkout unter Node 22 ausführen; danach App-Neustart und beschädigte Test-Payloads auf Testgerät prüfen.

## Kontenübergreifende Request-ID-Schreibsperre (21.11.2026)
- `mobile/src/pendingSync.js`: neue globale In-Memory-Reservierung `activeRequestWrites` schützt identische SecureStore-Request-IDs bei gleichzeitigem `enqueuePending()` und `replacePending()` verschiedener Konten innerhalb derselben App-Laufzeit.
- Zwei Regressionstests mit künstlich angehaltenem SecureStore-Schreibvorgang (paralleles Enqueue und Rebase gegen Fremdkonto).
- **49/49 Prüfungen im isolierten V8-Harness bestanden** (45 Queue-Integrationstests, 4 statische UI-Checks).
- **NOT_RUN:** regulärer Node-22-Testlauf, echte Expo-SQLite-/SecureStore- und Gerätetests. Die In-Memory-Sperre gilt nicht über Prozessgrenzen oder Neustarts hinweg. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: dauerhafte kontenübergreifende Reservierung und Staging-Kollisionen unter realen SQLite-/SecureStore-Fehlergrenzen prüfen; `cd mobile && npm run test:offline-rebase` unter Node 22 auf einem Checkout ausführen.

## Staging-/Cleanup-Kollision nach Neustart wiederherstellbar (21.11.2026)
- `mobile/src/pendingSync.js`: Eine alte Staging-Markierung blockiert die eigene dauerhafte SecureStore-Bereinigung nicht mehr, wenn keine aktive Queue-Zeile existiert und der Cleanup-Auftrag demselben Konto gehört. Die Staging-Markierung wird entfernt, die geschützte Bereinigung folgt im regulären Wiederherstellungslauf. Fremde Cleanup-Reservierungen bleiben strikt gesperrt.
- Bestehenden Test angepasst und zwei neue Neustart-Regressionstests ergänzt: **51/51 Prüfungen im isolierten V8-Harness bestanden** (47 Queue-Integrationstests, 4 UI-Wiring-Checks).
- **NOT_RUN:** regulärer Node-22-Testlauf und echte Expo-SQLite-/SecureStore-Gerätetests. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: `cd mobile && npm run test:offline-rebase` im Node-22-Checkout ausführen und Crash-Grenzen bei Staging-/Cleanup-Marker-Löschung mit echter Expo-SQLite-/SecureStore-Instanz auf Testgerät prüfen.

## Crash-Grenzen der Cleanup-Wiederherstellung (21.11.2026)
- `mobile/scripts/offlineQueueRevocationIntegration.test.mjs`: zwei zusätzliche Fehler-Injektionstests für (a) bereits gelöschten SecureStore-Payload mit noch vorhandener SQLite-Cleanup-Markierung und (b) fehlgeschlagenes Löschen der eigenen Staging-Markierung vor der Bereinigung. Beide Szenarien werden nach simuliertem Neustart ohne erneuten POST abgeschlossen.
- **53/53 Prüfungen im isolierten V8-Harness bestanden** (49 Queue-Integrationstests, 4 statische UI-Checks); keine weitere Produktionsänderung nötig.
- **NOT_RUN:** regulärer Node-22-Testlauf und echte Expo-SQLite-/SecureStore-/Gerätetests. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: `cd mobile && npm run test:offline-rebase` auf einem Node-22-Checkout ausführen und die Löschfehler an den gleichen Crash-Grenzen auf einem Testgerät überprüfen.

## Temporäre Request-ID-Sperren bei Fehlern (21.11.2026)
- Zwei neue Tests in `mobile/scripts/offlineQueueRevocationIntegration.test.mjs`: Nach fehlgeschlagenem SecureStore-Schreiben beim Enqueue wird die globale Laufzeitsperre freigegeben; nach fehlgeschlagenem Rebase ebenfalls, aber der dauerhafte SQLite-Cleanup-Auftrag schützt die Kennung weiterhin vor einem anderen Konto.
- **55/55 Prüfungen im isolierten V8-Harness bestanden** (51 Queue-Integrationstests, 4 statische UI-Checks); keine produktive Codeänderung nötig.
- **NOT_RUN:** regulärer Node-22-Testlauf und echte Expo-/Gerätetests. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: `cd mobile && npm run test:offline-rebase` in einem Node-22-Checkout ausführen und Wiederherstellung, SQLite-Transaktionen sowie SecureStore-Löschfehler auf einem Testgerät verifizieren.

## Rebase-Transaktionsrollback bei Cleanup-Marker-Fehler (21.11.2026)
- Ein neuer Regressionstest injiziert einen SQLite-Fehler beim Entfernen der neuen Cleanup-Reservierung innerhalb der Rebase-Transaktion. Erwartet: Rollback erhält den alten aktiven Auftrag, neue Queue-Zeile fehlt, neuer verwaister SecureStore-Inhalt bleibt durch dauerhaften Cleanup-Auftrag geschützt und wird nach simuliertem Neustart bereinigt, ohne Server-POST.
- **56/56 Prüfungen im isolierten V8-Harness bestanden** (52 Queue-Integrationstests, 4 statische UI-Wiring-Checks); keine produktive Codeänderung erforderlich.
- **NOT_RUN:** regulärer Node-22-Testlauf und echte Expo-SQLite-/SecureStore-Gerätetests. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: `cd mobile && npm run test:offline-rebase` auf einem lokalen Node-22-Checkout und anschließende SQLite-Rollback-/SecureStore-Crash-Tests auf Testgerät.

## Mehrere bestätigte Requests: Teilbereinigung nach Neustart (21.11.2026)
- Neuer Test in `mobile/scripts/offlineQueueRevocationIntegration.test.mjs`: zwei bestätigte Requests, SQLite-Fehler beim Entfernen der ersten Cleanup-Markierung, danach neue Modulinstanz. Der erste verwaiste Cleanup-Auftrag und der zweite noch aktive, serverbestätigte Request werden ohne erneuten POST entfernt.
- **57/57 Prüfungen im isolierten V8-Harness bestanden** (53 Queue-Integrationstests, 4 UI-Wiring-Checks); keine produktive Änderung nötig.
- **NOT_RUN:** regulärer Node-22-Testlauf und Expo-/Gerätetests. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: `cd mobile && npm run test:offline-rebase` unter Node 22 im Checkout ausführen und Mehrfachbestätigungen mit SQLite-Fehler-Injektion auf einem Expo-Testgerät verifizieren.

## Sichtbarer Sync-Fehler bei teilweiser Receipt-Bereinigung (21.11.2026)
- Neuer `syncPending()`-Regressionstest: Zwei serverbestätigte Buchungen, SQLite-Cleanup-Fehler bei der ersten, strukturierter `receipts`-Fehler ohne Replay, nach Neustart vollständige Bereinigung ohne Server-POST.
- **58/58 Prüfungen im isolierten V8-Harness bestanden** (54 Queue-Integrationstests, 4 statische UI-Wiring-Checks). Keine produktive Änderung erforderlich.
- **NOT_RUN:** regulärer Node-22-Testlauf und echte Expo-SQLite-/SecureStore-Gerätetests. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: `cd mobile && npm run test:offline-rebase` auf lokalem Node-22-Checkout ausführen; anschließend Fehler-Injektion und UI-Warnung mit realem Expo SQLite/SecureStore auf Testgerät überprüfen.

## Kontentrennung bei unterbrochener Receipt-Bereinigung (21.11.2026)
- Neuer Test in `mobile/scripts/offlineQueueRevocationIntegration.test.mjs`: zwei bestätigte Requests von Konto A, injizierter Cleanup-Marker-Fehler, unabhängige Queue von Konto B. Nach simulierter neuer Modulinstanz bleibt Konto A bei der Receipt-Wiederherstellung von B unverändert; erst A bereinigt eigene bestätigte Requests. Kein neuer Server-POST.
- **59/59 Prüfungen im isolierten V8-Harness bestanden** (55 Queue-Integrationstests, 4 UI-Wiring-Checks); keine produktive Änderung nötig.
- **NOT_RUN:** regulärer Node-22-Testlauf und echte Expo-SQLite-/SecureStore-Gerätetests. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: `cd mobile && npm run test:offline-rebase` unter Node 22 im lokalen Checkout ausführen und kontenübergreifende Crash-/Cleanup-Grenzen auf Testgerät verifizieren.

## Produktionsfix: verwaiste Konflikte nach Cleanup-Crash (21.11.2026)
- `mobile/src/pendingSync.js`: `recoverSecureCleanupUnlocked()` löscht für nicht mehr aktive Queue-Zeilen auch `pending_conflicts`, bevor der dauerhafte Cleanup-Auftrag entfernt wird. So erscheinen nach einem Absturz zwischen Queue-DELETE und Konflikt-DELETE keine Phantomkonflikte mehr.
- Neuer Test in `mobile/scripts/offlineQueueRevocationIntegration.test.mjs` mit injiziertem Konflikt-DELETE-Fehler und Wiederherstellung nach Neustart.
- **60/60 Prüfungen im isolierten V8-Harness bestanden** (56 Queue-Integrationstests, 4 UI-Wiring-Checks).
- **NOT_RUN:** regulärer Node-22-Testlauf und echte Expo-SQLite-/SecureStore-Gerätetests. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: `cd mobile && npm run test:offline-rebase` unter Node 22 im Checkout ausführen und SQLite-Crash-Grenzen einschließlich verwaister Konflikte auf Testgerät verifizieren.

## Zusätzliche Konflikt-Cleanup-Crash-Grenzen (21.11.2026)
- Zwei neue Queue-Regressionstests: Cleanup-Marker-DELETE-Fehler nach bereits gelöschtem Konflikt/Secret sowie SecureStore-DELETE-Fehler nach regulärem Konflikt-DELETE. Beide Fälle werden nach simulierter neuer Modulinstanz ohne erneuten POST vollständig bereinigt.
- **62/62 Prüfungen im isolierten V8-Harness bestanden** (58 Queue-Integrationstests, 4 statische UI-Wiring-Checks); keine weitere Produktionsänderung.
- **NOT_RUN:** regulärer Node-22-Testlauf und echte Expo-SQLite-/SecureStore-Gerätetests. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: `cd mobile && npm run test:offline-rebase` in einem lokalen Node-22-Checkout ausführen; anschließend die Konflikt-/Cleanup-Crash-Grenzen mit Expo SQLite und SecureStore auf einem Testgerät prüfen.

## Kontenübergreifende Konflikt-Isolation bei Cleanup-Recovery (21.11.2026)
- Neuer Test in `mobile/scripts/offlineQueueRevocationIntegration.test.mjs`: injizierter Konflikt-DELETE-Fehler für Konto A, anschließend Neustart und Recovery. A wird bereinigt, die aktive Buchung und Konfliktmarkierung von Konto B bleiben erhalten; kein Server-POST.
- **63/63 Prüfungen im isolierten V8-Harness bestanden** (59 Queue-Integrationstests, 4 UI-Wiring-Checks). Keine produktive Codeänderung nötig.
- **NOT_RUN:** regulärer Node-22-Testlauf und echte Expo-SQLite-/SecureStore-Gerätetests. [Kontenstatus](funktionen/konten.md).
- Nächster Schritt: `cd mobile && npm run test:offline-rebase` unter Node 22 in einem Checkout ausführen; kontenübergreifende SQLite-/SecureStore-Crash-Recovery auf Testgerät prüfen.

## Nächster Schritt
Dokumentation und Querverweise abschließend konsolidieren; dann die vollständige Node-/SQLite-/Backend-Suite auf einem verfügbaren Checkout ausführen. GitHub Actions erst nach tatsächlicher Kontingentprüfung und gezielter Workflow-Vereinfachung verwenden.

## iPhone-Pilot mit zweiter Testperson – Vorbereitung (21.11.2026)
- Konkreter, gestufter und freigabepflichtiger Ablauf: [Sicherer iPhone-Pilot](TESTPLAN-IPHONE-PILOT.md). Zuerst lokale Node-/Build-Checks und ein iPhone mit synthetischem Testkonto, dann nach erfolgreicher Abnahme eine zweite Person mit eigenem Testkonto.
- **Blocker:** iOS-`bundleIdentifier` fehlt; `mobile/package-lock.json` im Branch nicht gefunden. `iphone-test`-EAS-Profil ist vorhanden, aber Signierung, Verteilung und Gerätetests sind nicht nachgewiesen. Expo Go nur als zu prüfender Entwicklungsweg, nicht als zugesicherte Kompatibilität.
- **Keine** Builds, Deployments, GitHub Actions, TestFlight-Einladungen oder echten Finanzdaten ausgelöst/verwendet. Alle lokalen Node-/iPhone-/Backend-Tests weiterhin **NOT_RUN**.
