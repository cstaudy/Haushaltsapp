# Private und gemeinsame Konten – aktueller Sicherheitsvertrag
Stand: 21.11.2026 · Entwicklungsprototyp, keine Produktionsfreigabe

## Vorhanden
- `mobile/src/database.js`: lokale SQLite-Haushalte, Konten und Buchungen.
- `mobile/src/SharedHouseholds.js`: Pilotansicht für persönliche und gemeinsame Daten, mit gesonderten Zuständen, Sitzungsprüfung und Synchronisierung.
- `mobile/src/householdApi.js` und `backend/server.js`: Entwicklungs-API mit Benutzeridentitäten, Mitgliedschaften, Einladungen und Buchungen.
- `phase3CentralAccounts.mjs`: reine Vertragsprüfung zentraler Konten und schreibfreie Änderungsvorschau; `phase3HouseholdMapping.mjs`: explizite Zuordnung lokaler Integer-Haushalts-IDs zu Backend-Text-IDs.
- **Neu:** `accountVisibilityGate.mjs`: rein lesender, konservativer Anzeige-Filter. Private Konten nur mit exakt passendem `owner_user_id`; gemeinsame Konten nur mit bestätigter, eindeutiger Mitgliedschaft. Keine gemischten Privat-/Haushaltseigentümer, keine lokalen numerischen IDs im zentralen Kontomodell. Bei unbekannter Identität oder fehlender Berechtigung keine Anzeige.
- **Neu:** `accountVisibilityGate.test.mjs`; `cd mobile && npm run test:account-visibility` enthält zusätzlich die vorhandenen Konto-/Mapping-Vertragstests.

## Sicherheitsgrenzen
**Ein Datensatz ist privat ODER gemeinsam, nie beides.** Private Konten und Belege niemals stillschweigend in Haushalte migrieren. Rechteentzug muss auf dem Server bei **jedem** Abruf und Schreibversuch geprüft werden; ein lokaler Filter ist **keine Zugriffskontrolle** und ersetzt weder Backend-Autorisierung noch gesicherte Synchronisierung. Offline keine privaten Beträge fremder Personen oder widerrufener Haushalte aus alten Caches anzeigen. Alle Migrationen nur nach expliziter Nutzerfreigabe, Backup und Rückweg.

## Tatsächlich geprüft
**12/12 isolierte V8-Funktionsprüfungen** des neuen GitHub-Moduls bestanden: eigene/fremde Privatkonten, gültige/entzogene/unbestätigte/doppelte Mitgliedschaft, ungültige Identität, Scope-Wechsel, hybride Eigentumsangaben, numerische Haushalts-ID, gefilterte Ansicht. **NOT_RUN:** `node --test`-Gesamtsuite im Originalcheckout, Backend-/SQLite-Integration, zwei reale Geräte und Berechtigungswiderruf unter Offline-Bedingungen.

## Nächste Schritte
1. Anzeige-Filter an den echten Konto-UI-Datenfluss anschließen; nur nach verifizierter Serversitzung und autorisiertem Snapshot. Keine ungeprüfte lokale Haushaltszuordnung.
2. Serverseitige API-Endpunkte für Konten, Buchungen und Belege mit echten Mitgliedschafts-/Eigentümerprüfungen testen; Sessionwiderruf und Rollenwechsel.
3. Testmatrix mit zwei fiktiven Personen: privates Konto A/B, gemeinsamer Haushalt, Einladung, Austritt, Widerruf, Offline-/Online-Konflikt, Neustart, Belegrechte.
4. Datenmigration erst nach Nutzerentscheidung und überprüfbarem Backup/Restore.

[Technische Zielarchitektur](../ARCHITEKTUR-KONTEN-UND-SYNC.md) · [Gesamtplan](../GESAMTENTWICKLUNGSPLAN-UND-CHAT-UEBERGABE.md)

## Rechteentzug und Offline-Cache – UI-Integration (21.11.2026)

- `mobile/src/authorizedSnapshotGate.mjs` validiert den vollständigen serverautorisierten Snapshot: eindeutige Haushaltskennungen, exakt eine Gruppe pro berechtigtem Haushalt, keine fremden oder fehlenden Gruppen. Bei Fehlern wird **keine** Berechtigung abgeleitet.
- `mobile/src/SharedHouseholds.js` nutzt diesen Vertrag bei Sitzungswiederherstellung und `reload()`. Wird die ausgewählte Mitgliedschaft beim neuen Snapshot entzogen, werden Haushaltsauswahl, gemeinsame Buchungen, Mitglieder, Konfliktvorschau und Bearbeitungsentwurf verworfen. Persönliche Buchungen bleiben getrennt.
- `mobile/src/authorizedSnapshotGate.test.mjs`, `cd mobile && npm run test:authorized-snapshot`.
- **8/8 isolierte V8-Laufzeitprüfungen bestanden**. Vollständiger Node-/Backend-/SQLite-/Gerätetest **NOT_RUN**.
- **Wichtig:** Der Server muss Rechte weiterhin bei jedem Abruf und Schreibvorgang prüfen. Ein Rechteentzug wird clientseitig erst beim nächsten gültigen Server-Snapshot erkannt. Offline keine unbekannten/alten Mitgliedschaften als gültig behandeln. Ausstehende Offline-Buchungen **nicht** automatisch löschen oder an unberechtigte Haushalte übertragen.

## Backend-Integration: Entzug vor Offline-Wiederholung (21.11.2026)

- `backend/revoked-offline-replay.test.js` prüft mit **zwei fiktiven Konten**, echter lokaler HTTP-API und temporärer SQLite-Datenbank: Einladung und Beitritt, private Buchung, vorgemerkte gemeinsame HTTP-Nutzlast, Mitgliedschaftsentzug, wiederholte gemeinsame POST-Versuche mit **403**, unveränderte gemeinsame Serverbuchungen und einen bereinigten Snapshot für das entfernte Mitglied.
- `cd backend && npm run test:revocation` führt den Test gezielt aus; er ist auch im bestehenden `npm test` enthalten. Es werden **keine** mobilen Offline-Warteschlangen oder realen Nutzerdaten verwendet.
- **Status: NOT_RUN.** Ein Checkout des Branches in der Ausführungsumgebung war wegen nicht erreichbarem GitHub-Host nicht möglich. Der Test ist implementiert, aber ein erfolgreiches Testergebnis darf nicht behauptet werden.
- **Grenze:** Die Offline-Warteschlange wird hier als fiktive HTTP-Wiederholung modelliert, nicht als echte SecureStore-/SQLite-Outbox des Smartphones. Insbesondere müssen die unveränderte Aufbewahrung des fehlgeschlagenen Auftrags und die Wiederaufnahme nach Rechteänderungen separat mit dem mobilen Synchronisierungscode getestet werden. Ein 403 darf niemals zur automatischen Löschung der Warteschlange führen.

## Mobile Offline-Warteschlange: Replay-Berechtigung (21.11.2026)

- `mobile/src/phase2ReplayAccessGate.mjs` prüft einen **frischen Server-Snapshot** vor jeder erneuten Übertragung offener Buchungen. Alle im Stapel enthaltenen gemeinsamen Haushalte müssen im Snapshot eindeutig berechtigt sein; bei unvollständiger Antwort, Netzwerkfehler oder fehlender Mitgliedschaft wird der **gesamte Stapel vor der Übertragung** gestoppt. Keine alten Cache-Mitgliedschaften als Freigabe verwenden.
- `mobile/src/pendingSync.js`: Der Gate-Aufruf ist in `syncPending()` eingebunden. Bei Sperre bleibt die Queue erhalten; bestätigte frühere Aufträge werden weiterhin nur über die vorhandene sichere Receipt-Wiederherstellung abgeglichen. **Kein automatisches Löschen oder Umschreiben** von Finanzdaten.
- `mobile/src/SharedHouseholds.js`: Nach 403 wird die automatische Vordergrund-Wiederholung für den angemeldeten Nutzer ausgesetzt; eine explizite manuelle Wiederholung prüft den Server erneut. Kontoabmeldung setzt diese Sperre zurück.
- `mobile/src/phase2ReplayAccessGate.test.mjs`; `cd mobile && npm run test:replay-access`.
- **7/7 isolierte V8-Funktionsprüfungen bestanden**; vollständige Node-/Expo-/SQLite-/SecureStore-/Gerätetests **NOT_RUN**.
- **Grenze:** Die Autorisierung ist ein Vorabcheck, kein atomarer Server-Lock. Der Server muss jede Buchung unabhängig und zum Schreibzeitpunkt prüfen. Wenn Berechtigungen während des Uploads widerrufen werden, kann die bereits erfolgreich gesendete Teilmenge bestehen bleiben; der Rest bleibt in der Queue. Den echten 403-/Offline-/Neustart-Fall mit zwei Geräten prüfen.

## Mobile Outbox: SQLite-/SecureStore-Testadapter (21.11.2026)

- `mobile/scripts/offlineQueueRevocationIntegration.test.mjs` lädt den **unveränderten produktiven `pendingSync.js`-Funktionskörper** in einem isolierten Node-VM-Kontext. Expo SQLite und SecureStore werden durch flüchtige In-Memory-Adapter ersetzt; es gibt keine echte Geräte- oder Serververbindung.
- Vier Szenarien: Rechteentzug vor Upload und wiederholter Start (lokale SQL-Zeile und geschützter Payload bleiben erhalten), HTTP 403 während Upload (keine Löschung), Offline-Fehler beim Autorisierungs-Snapshot (keine Übertragung), Verbindungswiederherstellung mit genau einmal erfolgreichem Upload und danach leerer Warteschlange.
- `cd mobile && npm run test:offline-queue-revocation` startet den neuen Test zusammen mit dem reinen Replay-Gate-Test.
- **Status: NOT_RUN** in dieser Umgebung; der Test ist in GitHub hinterlegt, aber nicht als bestanden nachgewiesen. Keine echten Expo-/SecureStore-/SQLite-/Gerätetests durchgeführt. Insbesondere bleiben Absturz zwischen Serverannahme und Antwort sowie tatsächliche Berechtigungsänderung während laufender Uploads für einen späteren Gerätetest offen.

## Absturz nach Server-Commit vor HTTP-Bestätigung (21.11.2026)

- `mobile/scripts/offlineQueueRevocationIntegration.test.mjs` enthält jetzt zusätzlich einen simulierten Server-Commit mit **verlorener HTTP-Antwort**. Der erste Versuch lässt die Buchung lokal stehen; beim nächsten `syncPending()` wird die bestätigte `request_id` per Receipt abgeglichen und der Auftrag entfernt, ohne erneut einen POST zu senden. Weitere Fälle: Receipt-Dienst nicht erreichbar und fremde Bestätigungskennung (kein lokales Löschen).
- `backend/lost-response-idempotency.test.js` prüft den echten lokalen HTTP-/SQLite-Server mit fiktiver privater Buchung: gleiche `request_id` darf nur eine Buchung erzeugen, geänderte Nutzlast unter derselben ID darf die vorhandene Buchung nicht verändern, und `/sync/receipts` bestätigt den Commit.
- Testbefehle: `cd mobile && npm run test:lost-response`; `cd backend && npm run test:lost-response`. Backend-Test auch im bestehenden `npm test` enthalten.
- **Status: NOT_RUN** – keine vollständigen Node-/Backend-/SQLite-/SecureStore-/Expo-/Gerätetests ausgeführt. Mobile SQLite und SecureStore sind In-Memory-Testadapter; der Backend-Test nutzt bei Ausführung eine temporäre lokale Datenbank. Echte Prozessabstürze und ein Gerätetausch sind damit nicht nachgewiesen.

## Gezielte Ausführung der Crash-Recovery-Logik (21.11.2026)

- Der neue mobile Lost-Response-Test hatte einen Fehler im Testadapter: `addHouseholdEntry(householdId,payload)` wurde fälschlich mit nur einem Parameter ausgewertet. Der Test ist auf `(_householdId,payload)` korrigiert.
- Danach wurden **3/3 gezielte V8-Laufzeitprüfungen** direkt gegen den aktuellen `pendingSync.js`-Funktionskörper ausgeführt: lokale Aufbewahrung nach verlorener Antwort, serverbestätigte Wiederherstellung ohne zweiten POST, Sperre und Aufbewahrung bei entzogenem Zugriff.
- **Nicht ausgeführt:** die vollständigen `node --test`-Dateien, das Backend mit echter SQLite-Datenbank sowie Expo/SecureStore auf Geräten. Ein Repository-Checkout über GitHub war im Container wegen fehlender DNS-Auflösung nicht möglich. Daher weiterhin keine allgemeine Freigabe oder Behauptung, alle Integrationstests seien bestanden.

## Crash-Grenzen beim SecureStore-/SQLite-Staging (21.11.2026)

- `mobile/scripts/offlineQueueRevocationIntegration.test.mjs` ergänzt zwei Tests: (1) SQLite-Zeile ist bereits vorhanden, Staging-Marker aber noch nicht gelöscht; Wiederherstellung darf keine zweite Zeile erzeugen und muss den geschützten Payload behalten. (2) Staging-Marker und vorhandene SQLite-Zeile widersprechen sich; Wiederherstellung stoppt ohne Löschen oder Übertragung.
- **4/4 gezielte V8-Laufzeitprüfungen bestanden** mit dem echten `pendingSync.js`-Funktionskörper und flüchtigen Adaptern: Staging vor SQLite-Insert mit Server-Receipt, fehlender geschützter Payload, vorhandene SQLite-Zeile, widersprüchliche Metadaten.
- **Grenze:** Simulierte persistierte Zustände sind **kein echter Prozessneustart**. Vollständige `node --test`-Suite, SQLite-Dateisystem-Persistenz, OS-SecureStore und Expo-Gerätetests bleiben **NOT_RUN**.

## Unabhängiger Modul-Neustart mit persistenten Testadaptern (21.11.2026)

- `mobile/scripts/offlineQueueRevocationIntegration.test.mjs` kann nun eine **frische VM-Modulinstanz** des produktiven `pendingSync.js` erzeugen. Nur die flüchtigen SQLite-/SecureStore-Testdaten werden zwischen den Instanzen geteilt; Modulzustand und Synchronisierungssperren werden neu aufgebaut.
- Zwei neue Fälle: (1) vorhandener SecureStore-Payload plus Staging-Marker, aber noch keine SQLite-Zeile: Nach Modul-Neustart muss die serverbestätigte Buchung ohne POST abgeglichen werden. (2) bereits in SQLite gespeicherter Auftrag mit serverseitig bekanntem Receipt: Nach Modul-Neustart darf kein weiterer POST erfolgen.
- **Status: NOT_RUN** für diese zwei neuen Node-Testfälle. Der Test ist keine echte OS-Prozessbeendigung und prüft weder physische SQLite-Persistenz noch SecureStore auf Android/iOS. Ausführung: `cd mobile && npm run test:offline-queue-revocation`.

## Staging-Marker nur nach geschützter Payload-Prüfung löschen (21.11.2026)

- **Behobener Fehler** in `mobile/src/pendingSync.js` `recoverStagedUnlocked()`: Bei bereits vorhandener SQLite-Zeile wurde bislang nur die Staging-Metadatenübereinstimmung geprüft und der Marker danach gelöscht. Jetzt muss zusätzlich `readPayload()` den geschützten SecureStore-Inhalt und die übereinstimmende `request_id` bestätigen. Bei fehlendem oder abweichendem Payload bleibt der Marker bestehen; keine Übertragung und kein automatisches Löschen.
- Zwei Regressionstests in `mobile/scripts/offlineQueueRevocationIntegration.test.mjs` simulieren einen **neuen Modulzustand** mit persistierten Testadaptern: fehlender SecureStore-Payload bei vorhandener SQLite-Zeile sowie abweichende `request_id`.
- **3/3 gezielte V8-Laufzeitprüfungen bestanden** (fehlend, abweichend, gültig). **NOT_RUN**: vollständige Node-Testdateien, echte SQLite-/SecureStore-Persistenz und Geräte-Neustart.

## Echte Berechtigungsprüfung im Offline-Integrationstest (21.11.2026)

- `mobile/scripts/offlineQueueRevocationIntegration.test.mjs` lädt jetzt `phase2ReplayAccessGate.mjs` und verwendet die **produktive** `authorizePendingReplay()` statt einer vereinfachten Testkopie. Damit prüfen Queue-Tests die reale Validierung der serverautorisierten Haushalts-Snapshots.
- Zwei neue Regressionstests: fehlende `shared_entries`-Gruppe bei bestehender Haushaltsmitgliedschaft und doppelte `households`-ID. In beiden Fällen darf kein POST erfolgen und die Offline-Warteschlange bleibt unverändert.
- **4/4 gezielte V8-Laufzeitprüfungen bestanden** gegen den echten `pendingSync.js`-Funktionskörper und die echte Gate-Funktion (gültig, unvollständig, doppelt, entzogen). **NOT_RUN:** vollständige Node-Testdateien, echte SQLite-/SecureStore-Persistenz, Backend-Integration und Gerätetests.

## Kontentrennung bei Receipt-Recovery nach Modul-Neustart (21.11.2026)

- Zwei neue Regressionstests in `mobile/scripts/offlineQueueRevocationIntegration.test.mjs` mit zwei synthetischen Konten und persistierten Mock-Stores: Nach Neustart darf `syncPending(ownerA)` nur `ownerA`-IDs beim Receipt-Endpunkt abfragen und weder SQLite-Zeile noch SecureStore-Payload von `ownerB` löschen.
- Zweiter Test: Ein Receipt für `ownerB`, das bei einer Abfrage für `ownerA` zurückkommt, wird als unbekannte Bestätigung abgewiesen; beide Warteschlangen bleiben bestehen und es erfolgt kein POST.
- **2/2 gezielte V8-Laufzeitprüfungen bestanden** gegen die produktive `pendingSync.js`- und `phase2ReplayAccessGate.mjs`-Logik. **NOT_RUN:** vollständige Node-Testdateien und echte Geräte-/SQLite-/SecureStore-Integration.

## Receipt-Abgleich über mehrere 100er-Gruppen (21.11.2026)

- **Behobener Fehler** in `mobile/src/pendingSync.js` `reconcileReceiptsUnlocked()`: Früher wurden bestätigte Requests aus der ersten 100er-Gruppe bereits gelöscht, bevor eine spätere Gruppe validiert war. Jetzt werden alle Gruppen zuerst abgefragt und validiert; erst danach werden bestätigte Queue-Einträge entfernt.
- Drei neue Regressionstests in `mobile/scripts/offlineQueueRevocationIntegration.test.mjs` mit je 101 synthetischen Buchungen: unbekannte Bestätigung in Gruppe 2, Netzwerkfehler in Gruppe 2, vollständig gültige Bestätigungen über beide Gruppen.
- **3/3 gezielte V8-Laufzeitprüfungen bestanden** mit produktiver Queue- und Access-Gate-Logik: bei ungültiger/fehlender zweiter Antwort bleiben 101/101 Einträge erhalten; bei zwei gültigen Antworten werden 101/101 ohne POST abgeglichen.
- **Grenze:** Die Änderung garantiert die Validierung aller Gruppen vor der Löschphase, aber keine atomare SQLite-/SecureStore-Löschung bei einem Absturz mitten in dieser Löschphase. Vollständige Node-Tests und Gerätetests bleiben **NOT_RUN**.

## Unterbrochene Receipt-Löschphase und Neustart (21.11.2026)

- Neuer Test in `mobile/scripts/offlineQueueRevocationIntegration.test.mjs`: Der SQLite-Adapter wirft gezielt beim zweiten `DELETE FROM pending` einen Fehler, nachdem der erste bestätigte Auftrag gelöscht wurde. Eine **frische VM-Modulinstanz** verwendet anschließend dieselben persistierten Mock-Stores und gleicht die verbleibenden Server-Receipts ohne erneuten POST ab.
- **1/1 gezielte V8-Laufzeitprüfung bestanden** mit produktiver Queue- und Access-Gate-Logik: nach Fehler 2/3 Aufträge vorhanden, nach Neustart 0/3, keine doppelte Übertragung.
- **Grenzen:** Die Löschphase ist weiterhin keine atomare Transaktion über SQLite und OS-SecureStore; ein SecureStore-Löschfehler nach erfolgreichem SQLite-DELETE kann einen verwaisten geschützten Payload hinterlassen. Der Test simuliert keinen echten OS-Prozessabbruch. Vollständige Node-Suite und Gerätetests bleiben **NOT_RUN**.

## SecureStore-Löschfehler nach SQLite-Bestätigung sichtbar machen (21.11.2026)

- `mobile/src/pendingSync.js` `removePending()` verschluckt Fehler von `SecureStore.deleteItemAsync()` nach erfolgreichem SQLite-DELETE nicht mehr. Beim Receipt-Abgleich wird der Fehler strukturiert als `kind:'receipts'` sichtbar; die bestehende SQLite-Löschung wird dabei nicht zurückgerollt.
- Neuer Regressionstest in `mobile/scripts/offlineQueueRevocationIntegration.test.mjs`: injizierter SecureStore-Löschfehler für Konto A, danach frische Modulinstanz; verwaister Payload bleibt nachweisbar, Konto B und dessen geschützter Payload bleiben unverändert, kein erneuter POST.
- **1/1 gezielte V8-Laufzeitprüfung bestanden** mit produktiver Queue-/Access-Gate-Logik. **Kein automatisches Orphan-Sweeping:** Ohne persistierten, kontogebundenen Eigentumsnachweis wäre das Löschen möglicherweise unsicher. Vollständige Node-Suite und Geräteprüfungen weiterhin **NOT_RUN**.

## Kontogebundene Wiederherstellung von SecureStore-Löschvorgängen (21.11.2026)

- **Produktionsänderung** in `mobile/src/pendingSync.js`: neue SQLite-Tabelle `pending_secure_cleanup(request_id PRIMARY KEY, owner)`. Vor dem Entfernen eines bestätigten Queue-Eintrags wird ein dauerhafter, kontogebundener Cleanup-Auftrag gespeichert. Nach SQLite-DELETE und Konfliktbereinigung wird er abgearbeitet; bei SecureStore-Fehler bleibt er für den nächsten Sync erhalten.
- `recoverSecureCleanupUnlocked(owner)` läuft zu Beginn des Receipt-Abgleichs, verarbeitet ausschließlich Aufträge dieses Kontos und prüft vor dem SecureStore-DELETE, ob noch irgendeine SQLite-Zeile mit derselben Request-ID existiert. Aktive Queue-Zeilen werden nicht gelöscht. Erst nach erfolgreichem SecureStore-DELETE wird der Cleanup-Auftrag entfernt.
- Zwei neue Regressionstests: Wiederaufnahme nach injiziertem SecureStore-Fehler und frischer Modulinstanz mit zwei Konten; außerdem Schutz einer noch aktiven SQLite-Zeile bei bereits vorhandenem Cleanup-Auftrag.
- **26/26 Tests der Integrationstestdatei in einer isolierten V8-Ausführung bestanden** (tatsächlicher Testquelltext und Produktionsfunktionen, mit vereinfachtem `node:test`-/`node:vm`-Harness). **NOT_RUN:** vollständiger Node-22-Testlauf, echte SQLite-/SecureStore-Persistenz und Gerätetests. SQLite und SecureStore bilden weiterhin keine gemeinsame atomare Transaktion.

## Fremder Cleanup-Auftrag darf Queue-Zeile nicht löschen (21.11.2026)

- `mobile/src/pendingSync.js` `removePending()`: Nach `INSERT OR IGNORE` in `pending_secure_cleanup` wird der tatsächlich persistierte `owner` nochmals abgefragt. Ist der Auftrag nicht vorhanden oder gehört er einem anderen Konto, erfolgt **kein SQLite-DELETE** der Buchung. Damit wird ein möglicher Konflikt der global eindeutigen `request_id` nicht stillschweigend akzeptiert.
- Neuer Regressionstest in `mobile/scripts/offlineQueueRevocationIntegration.test.mjs`: künstlich kollidierender Cleanup-Auftrag eines anderen Kontos führt zu `kind:'receipts'`, die Queue-Zeile und der SecureStore-Payload bleiben erhalten, kein POST.
- **27/27 Tests der Integrationstestdatei im isolierten V8-Harness bestanden** mit tatsächlichem Testquelltext und produktiven Queue-/Access-Gate-Funktionen. **NOT_RUN:** regulärer Node-22-Testlauf, reale SQLite-/SecureStore- und Gerätetests.

## Zusätzliche Absturzgrenzen und kontoübergreifende Cleanup-Isolation (21.11.2026)

- Zwei weitere Regressionstests in `mobile/scripts/offlineQueueRevocationIntegration.test.mjs`: (1) injizierter SQLite-DELETE-Fehler nach persistiertem Cleanup-Auftrag, frische Modulinstanz schützt vorhandene Queue-Zeile und Payload, spätere gültige Receipt-Bestätigung schließt den Vorgang ab; (2) fremdes Konto kann bei fehlgeschlagener Receipt-Abfrage den verwaisten Cleanup-Auftrag des ursprünglichen Kontos nicht abarbeiten.
- **29/29 Tests der Integrationstestdatei im isolierten V8-Harness bestanden** mit produktiver Queue-/Gate-Logik. **NOT_RUN:** reguläre Node-22-Suite, reale SQLite-/SecureStore-Integration und OS-Prozessabbruch auf Testgerät. Kein GitHub-Action-Lauf ausgelöst.

## Request-ID-Sperre während geschützter Bereinigung (21.11.2026)

- `mobile/src/pendingSync.js` verhindert in `enqueuePending()` und `replacePending()` die Wiederverwendung einer `request_id`, solange `pending_secure_cleanup` einen offenen Auftrag für diese Kennung enthält. Die Sperre ist kontenübergreifend, weil sowohl SQLite-Primärschlüssel als auch SecureStore-Schlüssel global an der Request-ID hängen.
- Zwei neue Regressionstests: neues Enqueue mit bereits reservierter Kennung darf den verwaisten geschützten Payload nicht überschreiben; ein anderes Konto darf die Kennung ebenfalls nicht erneut verwenden.
- **31/31 Tests der Integrationstestdatei im isolierten V8-Harness bestanden**. **NOT_RUN:** regulärer Node-22-Testlauf und echte Expo-SQLite-/SecureStore-Gerätetests.

## Manuelles Rebase: dauerhafter Cleanup-Auftrag für alte Kennung (21.11.2026)

- `mobile/src/pendingSync.js` `replacePending()` legt jetzt **innerhalb der SQLite-Transaktion** einen kontogebundenen `pending_secure_cleanup`-Auftrag für die alte `request_id` an, prüft dessen Eigentümer und entfernt erst danach die alte Queue-Zeile. Nach der Transaktion erfolgt die geschützte Bereinigung über `recoverSecureCleanupUnlocked(owner)` statt über ein stillschweigend ignoriertes SecureStore-DELETE.
- Zusätzlich wird die neue Request-ID auch innerhalb der Rebase-Transaktion auf einen noch offenen Cleanup-Auftrag geprüft.
- Zwei neue Tests: SecureStore-Löschfehler nach Rebase erhält den alten Cleanup-Auftrag und kann nach Modul-Neustart nachgeholt werden; fremder Cleanup-Auftrag für die alte ID verhindert den SQLite-Tausch.
- **33/33 Tests der Integrationstestdatei im isolierten V8-Harness bestanden.** **NOT_RUN:** regulärer Node-22-Testlauf und reale Expo-SQLite-/SecureStore-Gerätetests. Die vereinfachte Mock-Transaktion prüft nicht das tatsächliche Rollback-Verhalten von Expo SQLite.

## Rebase-Transaktions-Rollback mit Fehlereinspielung (21.11.2026)

- Die SQLite-Mockfunktion `withTransactionAsync` in `mobile/scripts/offlineQueueRevocationIntegration.test.mjs` sichert jetzt die simulierten Tabellen `pending`, `pending_conflicts` und `pending_secure_cleanup` und stellt sie bei Fehlern innerhalb der Transaktion wieder her.
- Zwei neue Regressionstests injizieren (1) einen INSERT-Fehler für die neue Rebase-Request-ID und (2) einen DELETE-Fehler für die alte Queue-Zeile. Beide verlangen, dass die alte Queue-Zeile und der geschützte Payload bestehen bleiben und kein alter Cleanup-Auftrag als Transaktionsrest zurückbleibt.
- **35/35 Tests der Integrationstestdatei im isolierten V8-Harness bestanden.** **NOT_RUN:** regulärer Node-22-Testlauf, echte Expo-SQLite-Transaktions-Rollbacks und Gerätetests. Ein bei einem fehlgeschlagenen Rebase bereits geschriebener neuer SecureStore-Payload wird durch SQLite-Rollback nicht automatisch rückgängig gemacht; dessen Bereinigung bleibt als separater Randfall zu behandeln.

## Neuer Rebase-Payload: absturzsichere Bereinigungsreservierung (21.11.2026)

- `mobile/src/pendingSync.js` `replacePending()` persistiert **vor** dem Schreiben des neuen SecureStore-Payloads einen kontogebundenen `pending_secure_cleanup`-Auftrag für die neue `request_id` und prüft dessen Eigentümer. Innerhalb der SQLite-Rebase-Transaktion wird diese eigene Reservierung erneut geprüft und mit der neu angelegten Queue-Zeile atomar entfernt.
- Scheitert der Rebase-INSERT oder ein späterer SQLite-Transaktionsschritt, bleibt die Reservierung erhalten. `recoverSecureCleanupUnlocked(owner)` kann nach Neustart den verwaisten neuen SecureStore-Payload entfernen, ohne die ursprüngliche aktive Buchung zu löschen.
- Zwei zusätzliche Regressionstests: fehlgeschlagener Rebase mit orphaned neuem SecureStore-Payload und Wiederherstellung nach Modul-Neustart; erfolgreicher Rebase ohne zurückbleibende Reservierung.
- **37/37 Tests der Integrationstestdatei im isolierten V8-Harness bestanden.** **NOT_RUN:** regulärer Node-22-Testlauf und echte Expo-SQLite-/SecureStore-/Gerätetests. SQLite und SecureStore bilden keine gemeinsame atomare Transaktion.

## Staging-Wiederherstellung darf Cleanup-reservierte Kennung nicht reaktivieren (21.11.2026)

- `mobile/src/pendingSync.js` `recoverStagedUnlocked(owner)` prüft bei fehlender SQLite-Queue-Zeile vor der Staging-Wiederherstellung, ob `pending_secure_cleanup` die Request-ID reserviert. Bei Kollision wird die Wiederherstellung verweigert, ohne Queue-Zeile oder geschützten Payload zu überschreiben oder den Staging-Marker zu löschen.
- Zwei neue Tests decken eine Cleanup-Reservierung des gleichen und eines fremden Kontos ab.
- **39/39 Tests der Integrationstestdatei im isolierten V8-Harness bestanden.** **NOT_RUN:** reguläre Node-22-Tests, echte Expo-SQLite-/SecureStore-/Gerätetests. Bei widersprüchlichen persistierten Markern ist eine explizite Prüfung nötig; die Logik löscht diese Marker nicht automatisch.

## Rebase: SecureStore-Schreib- und Löschfehler nach Neustart (21.11.2026)

- Die SQLite-/SecureStore-Testfixture in `mobile/scripts/offlineQueueRevocationIntegration.test.mjs` kann nun auch einen SecureStore-Schreibfehler für einen ausgewählten Schlüssel injizieren.
- Zwei zusätzliche Regressionstests: (1) Fehler beim Schreiben des neuen Rebase-Payloads nach persistierter Cleanup-Reservierung: alte Buchung bleibt erhalten, die Reservierung wird nach Modul-Neustart abgearbeitet; (2) Fehler beim Löschen des alten Payloads nach bereits abgeschlossenem SQLite-Tausch: die neue Buchung bleibt erhalten, der alte Payload wird nach Modul-Neustart anhand des kontogebundenen Cleanup-Auftrags gelöscht.
- **41/41 Tests der Integrationstestdatei im isolierten V8-Harness bestanden.** **NOT_RUN:** regulärer Node-22-Testlauf, echte Expo-SQLite-/SecureStore-Gerätetests. Ein post-commit SecureStore-Fehler lässt `replacePending()` aktuell mit Fehler enden, obwohl der SQLite-Tausch bereits erfolgreich war; der Aufrufer muss bei einem solchen Fehler den Queue-Zustand neu laden statt einen fehlgeschlagenen Tausch anzunehmen.

## UI nach mehrdeutigem Rebase-Ergebnis (21.11.2026)

- `mobile/src/SharedHouseholds.js` `applyReviewedConflict()`: Wenn `replacePending()` einen Fehler meldet, wird die lokale Queue mit `listPending(userId)` erneut gelesen. Ist die neue Request-ID vorhanden und die alte nicht mehr aktiv, wird der bereits erfolgte Rebase als persistiert erkannt. Danach werden Konfliktansicht und Queue neu geladen und eine spezifische Warnung über die noch offene SecureStore-Bereinigung angezeigt, statt eine zweite Neuvormerkung nahezulegen. Ist der Zustand nicht bestätigt, wird der ursprüngliche Fehler weitergegeben.
- Zwei neue statische UI-Wiring-Regressionstests in `mobile/scripts/rebasePostCommitUiWiring.test.mjs`; beide im isolierten V8-Harness bestanden. Die 41 bestehenden Queue-Integrationstests wurden bei dieser Änderung nicht erneut ausgeführt.
- **NOT_RUN:** reguläre Node-22-Tests, echte React-Native-/Expo-UI-Gerätetests. Die UI-Prüfungen sind Quelltext-Wiring-Checks, keine gerenderte Interaktion.

## Rebase-Ergebnis über SQLite-Metadaten prüfen (21.11.2026)

- Neue `inspectRebaseCommit(owner,oldId,newId)` in `mobile/src/pendingSync.js` liest ausschließlich kontogebundene SQLite-Metadaten für beide Request-IDs. `committed` ist nur wahr, wenn die neue Queue-Zeile vorhanden und die alte entfernt ist; fremde Zeilen zählen nicht.
- `mobile/src/SharedHouseholds.js` verwendet diese Prüfung nach mehrdeutigem `replacePending()`-Fehler statt `listPending()` mit vollständiger Entschlüsselung aller Offline-Payloads. Wenn die Metadatenprüfung selbst scheitert oder den Tausch nicht bestätigt, wird der ursprüngliche Rebase-Fehler weitergegeben.
- Zwei neue Queue-Integrationstests für eine nach dem Tausch nicht mehr lesbare andere Buchung und eine fremde Queue-Zeile; die zwei UI-Wiring-Tests wurden angepasst.
- **45/45 Prüfungen (43 Queue-Integrationstests + 2 statische UI-Wiring-Checks) im isolierten V8-Harness bestanden.** **NOT_RUN:** regulärer Node-22-Testlauf und reale Expo-/Gerätetests. Nach der Metadatenbestätigung ruft die UI weiterhin `refreshPending()` auf; bei anderweitig beschädigter Queue kann dieser vollständige Refresh weiterhin fehlschlagen und erfordert separate Fehlerbehandlung.

## Rebase-UI: sicherer Fallback bei unlesbarer Warteschlange (21.11.2026)

- `mobile/src/SharedHouseholds.js` behandelt einen fehlgeschlagenen `refreshPending()` **nach** erfolgreichem bzw. metadatenbasiert bestätigtem Rebase gesondert: Alte `pendingItems` werden geleert, die kontogebundene Anzahl über `countPending(userId)` erneut abgefragt und bei ebenfalls fehlgeschlagener Metadatenabfrage als `unbekannt` angezeigt. Eine spezifische Meldung bestätigt die lokale Vormerkung und fordert zur Prüfung der Offline-Daten auf, ohne eine zweite Neuvormerkung nahezulegen.
- Ein zusätzlicher statischer UI-Wiring-Test prüft diesen Fallback.
- **46/46 Prüfungen im isolierten V8-Harness bestanden** (43 Queue-Integrationstests, 3 statische UI-Wiring-Checks). **NOT_RUN:** reguläre Node-22-Tests und echte Expo-/React-Native-Gerätetests. Die UI-Checks simulieren keine gerenderte Interaktion.

## Rebase-UI: keine veralteten Konfliktaktionen nach fehlgeschlagenem Refresh (21.11.2026)

- Nach einem bereits persistierten Rebase löscht `mobile/src/SharedHouseholds.js` bei fehlgeschlagenem `refreshPending()` zusätzlich zu den alten Buchungsdetails auch `syncConflicts`. Dadurch werden keine veralteten Konfliktaktionen auf Basis eines unvollständig lesbaren Queue-Zustands angeboten. Die Metadatenzählung und die spezifische Warnung bleiben erhalten.
- `mobile/package.json` bietet nun `npm run test:rebase-ui` und `npm run test:offline-rebase` für den fokussierten Node-22-Testlauf; letzterer umfasst Queue-Integration, UI-Wiring und Replay-Access-Gate.
- Ein neuer UI-Wiring-Regressionstest; **47/47 Prüfungen im isolierten V8-Harness bestanden** (43 Queue-Integrationstests, 4 statische UI-Wiring-Checks). **NOT_RUN:** regulärer Node-22-Lauf der neuen Skripte und echte Expo-/Gerätetests.

## Parallele kontenübergreifende Schreibvorgänge mit gleicher Request-ID (21.11.2026)

- `mobile/src/pendingSync.js` führt eine laufzeitweite `activeRequestWrites`-Reservierung für SecureStore-Request-IDs ein. `enqueuePending()` und `replacePending()` reservieren ihre neue Kennung synchron, bevor sie auf SQLite oder SecureStore warten, und geben sie im `finally` wieder frei. Ein zweiter gleichzeitiger Schreibvorgang eines anderen Kontos mit derselben Kennung wird abgewiesen, statt den globalen SecureStore-Schlüssel zu überschreiben.
- Zwei neue Tests halten einen SecureStore-Schreibvorgang künstlich offen und prüfen die Ablehnung einer gleichzeitigen Fremdkonto-Vormerkung sowie einer Fremdkonto-Vormerkung während eines manuellen Rebase.
- **49/49 Prüfungen im isolierten V8-Harness bestanden** (45 Queue-Integrationstests, 4 statische UI-Wiring-Checks). **NOT_RUN:** reguläre Node-22-Tests, echte Expo-/Gerätetests.
- Grenze: Die Sperre gilt nur innerhalb einer JS-Laufzeit. Ein Prozessneustart oder getrennte Prozesse teilen diese In-Memory-Sperre nicht; persistente SQLite-/Staging-/Cleanup-Marker und reale SQLite-Eindeutigkeit müssen separat auf einem Gerät überprüft werden.

## Staging-/Cleanup-Kollision nach App-Neustart auflösen (21.11.2026)

- `mobile/src/pendingSync.js`: `recoverStagedUnlocked(owner)` erkennt eine veraltete Staging-Markierung für eine Request-ID, für die **dasselbe Konto** bereits einen dauerhaften `pending_secure_cleanup`-Auftrag besitzt und keine aktive Queue-Zeile existiert. Die eigene Staging-Markierung wird entfernt, ohne die Buchung neu einzufügen; der normale Cleanup-Lauf kann anschließend den verwaisten SecureStore-Payload löschen. Bei fremdem Cleanup-Eigentümer bleibt der Ablauf gesperrt und unverändert.
- Der bestehende Test für die eigene Cleanup-Reservierung wurde auf den wiederherstellbaren Zustand angepasst; zwei zusätzliche Tests prüfen die gemeinsame Staging-/Cleanup-Wiederherstellung nach frischer Modulinstanz sowie den Schutz fremder Cleanup-Reservierungen.
- **51/51 Prüfungen im isolierten V8-Harness bestanden** (47 Queue-Integrationstests, 4 statische UI-Wiring-Checks). **NOT_RUN:** regulärer Node-22-Lauf und echte Expo-SQLite-/SecureStore-Gerätetests. Der Cleanup-Mechanismus wird weiterhin nur in einer simulierten Store-Umgebung auf Prozessabbrüche geprüft.

## Weitere Crash-Grenzen bei geschützter Bereinigung (21.11.2026)

- Der Queue-Testadapter kann nun auch das SQLite-Löschen eines dauerhaften Cleanup-Auftrags gezielt fehlschlagen lassen.
- Zwei neue Regressionstests: (1) SecureStore-Payload wurde bereits gelöscht, aber SQLite-Cleanup-Auftrag bleibt nach simuliertem Fehler stehen; eine neue Modulinstanz bereinigt den Auftrag ohne erneuten Server-POST. (2) Löschen der eigenen Staging-Markierung schlägt fehl, bevor der verwaiste Payload bereinigt wird; nach Neustart werden Staging und Cleanup abgeschlossen, ohne eine Buchung erneut anzulegen.
- **53/53 Prüfungen im isolierten V8-Harness bestanden** (49 Queue-Integrationstests, 4 statische UI-Wiring-Checks). Produktive Wiederherstellungslogik blieb unverändert. **NOT_RUN:** regulärer Node-22-Testlauf, echte Expo-SQLite-/SecureStore-Gerätetests.

## Temporäre Request-ID-Sperren nach Fehlern freigeben (21.11.2026)

- Zwei neue Queue-Regressionstests: Ein fehlgeschlagener `enqueuePending()`-SecureStore-Schreibvorgang gibt die laufzeitweite Request-ID-Sperre frei, sodass ein anderes Konto die Kennung danach ohne vorhandene dauerhafte Reservierung verwenden kann. Ein fehlgeschlagener `replacePending()`-SecureStore-Schreibvorgang gibt die temporäre Sperre ebenfalls frei; der bereits persistierte Cleanup-Auftrag verhindert aber weiterhin die Fremdkonto-Übernahme der Kennung.
- **55/55 Prüfungen im isolierten V8-Harness bestanden** (51 Queue-Integrationstests, 4 statische UI-Wiring-Checks). Keine Produktionsänderung nötig. **NOT_RUN:** regulärer Node-22-Testlauf und echte Expo-SQLite-/SecureStore-Gerätetests.

## Rebase-Rollback bei Fehler der Cleanup-Marker-Löschung (21.11.2026)

- Ein neuer Queue-Integrationstest injiziert einen SQLite-Fehler beim `DELETE FROM pending_secure_cleanup` innerhalb des manuellen Rebase-Transaktionsblocks. Der simulierte Rollback erhält die alte Queue-Zeile und deren geschützten Inhalt, legt keine neue Queue-Zeile an und bewahrt die zuvor persistierte Cleanup-Reservierung für den neuen verwaisten SecureStore-Inhalt.
- Eine neue Modulinstanz kann den neuen verwaisten Inhalt bereinigen, ohne die alte aktive Buchung oder den Server anzutasten.
- **56/56 Prüfungen im isolierten V8-Harness bestanden** (52 Queue-Integrationstests, 4 statische UI-Wiring-Checks). **NOT_RUN:** regulärer Node-22-Lauf und echte Expo-SQLite-/SecureStore-Gerätetests; insbesondere die simulierte SQLite-Rollback-Semantik muss noch auf einem Testgerät verifiziert werden.

## Teilweise lokale Bereinigung mehrerer bestätigter Buchungen (21.11.2026)

- Neuer Queue-Regressionstest: Zwei Serverbestätigungen werden vor dem lokalen Löschen validiert. Ein injizierter SQLite-Fehler beim Löschen der ersten Cleanup-Markierung lässt den ersten Auftrag ohne Queue-Zeile, aber mit dauerhaftem Cleanup-Auftrag zurück; der zweite Auftrag bleibt in der Queue. Nach simulierter neuer Modulinstanz werden die verwaiste erste Markierung und die bestätigte zweite Buchung ohne erneuten POST entfernt.
- **57/57 Prüfungen im isolierten V8-Harness bestanden** (53 Queue-Integrationstests, 4 statische UI-Wiring-Checks). **NOT_RUN:** regulärer Node-22-Lauf und Expo-SQLite-/SecureStore-Gerätetests. Keine produktive Codeänderung erforderlich.

## Sync-Fehlerdarstellung bei teilweise bereinigten Serverbestätigungen (21.11.2026)

- Neuer Integrationstest über den echten `syncPending()`-Einstiegspunkt: Zwei bereits bestätigte Offline-Requests, injizierter SQLite-Fehler beim Löschen der ersten Cleanup-Markierung. Erwartet wird ein strukturierter Fehler `kind: 'receipts'`, `sent: 0`, ein verbleibender aktiver Auftrag und **kein** neuer Server-Schreibzugriff. Nach simulierter neuer Modulinstanz bereinigt `syncPending()` den verwaisten ersten Auftrag und die zweite bestätigte Buchung vollständig ohne Replay.
- **58/58 Prüfungen im isolierten V8-Harness bestanden** (54 Queue-Integrationstests, 4 statische UI-Wiring-Checks). **NOT_RUN:** regulärer Node-22-Testlauf und echte Expo-SQLite-/SecureStore-Gerätetests. Keine produktive Codeänderung erforderlich.

## Kontenübergreifende Isolation bei teilweiser Receipt-Bereinigung (21.11.2026)

- Neuer Queue-Integrationstest: Zwei bereits bestätigte Requests von Konto A, SQLite-Fehler beim Löschen der ersten Cleanup-Markierung und ein unabhängiger Request von Konto B. Nach simulierter neuer Modulinstanz darf die Receipt-Wiederherstellung von Konto B weder den Cleanup-Auftrag noch die aktive Restbuchung von Konto A entfernen. Erst die Wiederherstellung mit Konto A bereinigt beide bestätigten Requests; die Buchung von Konto B bleibt geschützt. Kein neuer Server-Schreibzugriff.
- **59/59 Prüfungen im isolierten V8-Harness bestanden** (55 Queue-Integrationstests, 4 statische UI-Wiring-Checks). **NOT_RUN:** regulärer Node-22-Lauf und echte Expo-SQLite-/SecureStore-Gerätetests. Keine produktive Codeänderung erforderlich.

## Verwaiste Konfliktmarkierungen nach Queue-Löschung bereinigen (21.11.2026)

- **Produktionsfix:** `recoverSecureCleanupUnlocked(owner)` entfernt bei fehlender aktiver Queue-Zeile neben dem geschützten SecureStore-Inhalt nun auch den kontogebundenen Eintrag aus `pending_conflicts`, **bevor** die dauerhafte Cleanup-Markierung gelöscht wird. Ein Absturz nach dem Entfernen der Queue-Zeile, aber vor dem Löschen des Konflikts, hinterlässt damit nach erfolgreicher Wiederherstellung keine irreführende Konfliktaktion in der UI.
- Neuer Integrationstest injiziert einen Fehler beim Konflikt-DELETE nach dem Queue-DELETE, startet eine neue Modulinstanz und prüft, dass Konflikt, geschützter Inhalt und Cleanup-Markierung verschwinden, ohne einen Server-POST auszulösen.
- **60/60 Prüfungen im isolierten V8-Harness bestanden** (56 Queue-Integrationstests, 4 statische UI-Wiring-Checks). **NOT_RUN:** regulärer Node-22-Testlauf und echte Expo-SQLite-/SecureStore-Gerätetests.

## Zusätzliche Crash-Grenzen bei Konflikt- und SecureStore-Bereinigung (21.11.2026)

- Zwei neue Queue-Regressionstests: (1) Fehler beim Löschen der dauerhaften Cleanup-Markierung **nach** erfolgreicher Konflikt- und SecureStore-Bereinigung; nach simulierter neuer Modulinstanz ist die erneute Bereinigung idempotent. (2) SecureStore-Löschfehler beim regulären `removePending()`: Konfliktmarkierung ist bereits entfernt, geschützter Inhalt und dauerhafter Cleanup-Auftrag bleiben bis zur Wiederherstellung bestehen. Beide Fälle werden ohne neuen Server-POST abgeschlossen.
- **62/62 Prüfungen im isolierten V8-Harness bestanden** (58 Queue-Integrationstests, 4 statische UI-Wiring-Checks). **NOT_RUN:** regulärer Node-22-Testlauf und echte Expo-SQLite-/SecureStore-Gerätetests. Keine weitere produktive Codeänderung erforderlich.

## Fremdkonto-Konflikte bei Crash-Recovery schützen (21.11.2026)

- Neuer Queue-Integrationstest: Konto A hat nach einem injizierten Fehler beim Konflikt-DELETE eine verwaiste Cleanup-Markierung. Nach simulierter neuer Modulinstanz darf die Wiederherstellung von A nur dessen verwaiste Konfliktmarkierung, Secret und Cleanup-Auftrag entfernen. Eine aktive Buchung und Konfliktmarkierung von Konto B bleiben unverändert und sichtbar. Kein erneuter Server-POST.
- **63/63 Prüfungen im isolierten V8-Harness bestanden** (59 Queue-Integrationstests, 4 statische UI-Wiring-Checks). **NOT_RUN:** regulärer Node-22-Testlauf und echte Expo-SQLite-/SecureStore-Gerätetests. Keine produktive Codeänderung erforderlich.
