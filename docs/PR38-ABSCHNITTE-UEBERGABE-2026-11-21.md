# PR #38 – Abschnittsweise Entwicklung und Übergabe

Stand: 21.11.2026. Arbeitsbranch: `plan/phase2-zentrale-speicherung-2026-11-20`. PR: https://github.com/cstaudy/Haushaltsapp/pull/38

## Verbindliche Arbeitsregeln

- **Keine GitHub Actions** ausführen, starten, erneut starten oder als Voraussetzung planen. Historische Workflow-Verweise in älteren Dokumenten sind keine Handlungsanweisung.
- GitHub für Quellcode und PR. Tests lokal/offline oder in einer ausdrücklich freigegebenen Umgebung. Render ausschließlich nach gesonderter Freigabe; keine automatischen oder produktiven Deployments.
- Keine produktiven Finanzdaten, keine echte Migration, keine automatische Dateilöschung, kein Merge ohne explizite Freigabe.
- Jeder Abschnitt erhält Code-/Dokumentations-Commit, Testumfang und Ergebnis; **nicht ausgeführt** niemals als **bestanden** ausgeben.

## Abschnitt A – Aufbewahrungsprüfung und Referenzinventar

**Status: Code umgesetzt; gezielte isolierte Prüfungen bestanden; vollständige Projekttests offen.**

- `mobile/src/phase3LocalFileRetention.mjs`: leere und reine Whitespace-Dokumentpfade gelten als unvollständige Referenzinventur; fail-closed statt potenziell falscher Dateifreigabe. Commit `e50def9`.
- `mobile/src/phase3LocalFileRetention.test.mjs`: vier Regressionen für `''`, Leerzeichen, Tab und Zeilenumbruch. Commit `e0e8b5a`.
- Ein **separat erstelltes lokales Testskript** mit einer übertragenen Kopie des Prüfmoduls lief unter Node.js mit **6/6 bestanden, Exitcode 0** (vier Whitespace-Fälle, gültiger Kandidat, haushaltsübergreifende Kollision). Das war **nicht** der originale Repository-Testlauf; keine Build- oder Gerätefreigabe daraus ableiten.
- **Offen:** Originaltests auf vollständigem Checkout unter Node 22+ ausführen und Logs/HEAD-SHA sichern.

## Abschnitt B – Haushaltswechsel und asynchrone Speicherberichte

**Status: Code umgesetzt; Regressionstests ergänzt, noch nicht ausgeführt.**

- `mobile/App.js`: Demo-Haushaltswechsel verwendet `changeHousehold(demoId)` statt direktem `setHousehold(demoId)`, damit laufende Speicherprüfungen entwertet werden. Commit `05cd118`.
- `mobile/src/phase3StorageAuditGeneration.test.mjs`: Regression für Demo-Wechsel (`1acb13a`) und Schutz vor künftigem Umgehen der zentralen Wechselroutine (`7276ad6`).
- **Offen:** Originaltests ausführen; tatsächlichen A→B→A-Wechsel während laufender Dateiinventur auf Smartphone prüfen; Fehler- und Ladezustände verifizieren.

## Abschnitt C – Integration und lokale Testausführung

**Status: offen; nicht als erfolgreich getestet dokumentieren.**

1. Vollständigen PR-38-Checkout und genaue 40-stellige HEAD-SHA ermitteln.
2. Ohne GitHub Actions lokal: `node --test mobile/src/phase3LocalFileRetention.test.mjs mobile/src/phase3RetentionInventoryQuery.test.mjs mobile/src/phase3StorageAuditGeneration.test.mjs`.
3. Danach `node backend/phase2-check.cjs` ausführen, Testprotokoll und Exitcode dokumentieren.
4. Prüfen, ob `mobile/App.js` tatsächlich die globale Dokumentreferenz- und Retention-Inventur liest, und ob alle Fehlerzustände ausschließlich lesend bleiben.
5. Expo-Build und iOS-/Android-Geräteprüfung gesondert; bis dahin **nicht freigegeben**.

## Abschnitt D – Render und Freigabe

**Status: nicht begonnen; keine Bereitstellung genehmigt.**

- Render nur für vom Nutzer konkret freigegebene Test- oder Bereitstellungsschritte.
- Vor jedem Render-Schritt Zielservice, Branch, Auto-Deploy-Verhalten, Umgebungsvariablen, Kosten und Datenisolation prüfen.
- Kein Merge nach `main`, keine Migration und kein produktiver Sync aus dieser Übergabe ableiten.
- Die elf Gates in `docs/PHASE4-TECHNISCHES-FREIGABEGATE.md` bleiben offen, solange kein belegbarer vollständiger Nachweis vorliegt.

## Übergabeprotokoll / nächste Fortsetzung

**Zuletzt dokumentierter Schritt:** Abschnittsstruktur in `docs/UEBERGABE.md` verlinkt; keine Render- oder Actions-Ausführung. Die bisherigen Code-Commits stehen auf dem PR-38-Branch.

**Nächste Arbeit:** Abschnitt C beginnen: Originaltests auf vollständigem Checkout ohne Actions ausführen, Fehler gezielt beheben und dieses Dokument um exakte Testergebnisse, Commit-SHA und neue Abschnitte ergänzen. Danach Abschnitt B auf einem echten Gerät prüfen.

**Regel für künftige Übergaben:** Immer zuerst diesen Stand und den aktuellen PR-HEAD lesen; danach jeden neuen Arbeitsabschnitt mit Status, Änderungen, Testbelegen, Einschränkungen und nächstem Schritt fortschreiben.

## Prüfprotokoll 21.11.2026 – Abschnitt C, Teilprüfung Speicherbericht-Generation

- Umgebung: Node.js **v22.16.0**; `node --check` für das isolierte Modul und Testskript jeweils Exitcode **0**.
- Separat lokal übertragene Kopie von `mobile/src/phase3StorageAuditGeneration.mjs`, nicht vollständiger Checkout; unabhängiges `audit.test.mjs` mit fünf Prüfungen.
- Ausführung: `node --test /mnt/data/pr38-audit-check/audit.test.mjs` → **5/5 bestanden, 0 fehlgeschlagen, Exitcode 0**.
- Geprüft: gleiche Haushalts-/Generationskennung, abweichende Generation, anderer Haushalt, A→B→A und ungültige Kennungen.
- **Einschränkung:** Weder Original-Testdatei aus dem Repository noch App.js-Integration, Expo, Geräte oder Backend vollständig ausgeführt. Kein Release-Nachweis.
- Vollständiger Checkout war in der isolierten Laufzeit nicht abrufbar: `git ls-remote https://github.com/cstaudy/Haushaltsapp.git HEAD` → Exitcode **128**, DNS-Fehler `Could not resolve host: github.com`. GitHub-Connector-Zugriff für einzelne Dateien funktioniert.
- **Nächster Schritt:** Vollständigen Checkout in einer geeigneten lokalen Umgebung mit Node 22+ prüfen, Original-Suite ausführen und echte App-Integration testen; keine GitHub Actions.

## Prüfprotokoll 21.11.2026 – Abschnitt C, gemeinsamer Wiederholungslauf

- Zwei zuvor isoliert übertragene Prüfmodule und ihre **separat erstellten** Testskripte gemeinsam unter Node.js **v22.16.0** geprüft.
- `node --check` für beide Module: Exitcode **0**.
- `node --test /mnt/data/pr38-audit-check/audit.test.mjs /mnt/data/haushaltsapp_targeted_tests/targeted.test.mjs`: **11 Tests bestanden, 0 fehlgeschlagen, Exitcode 0**; TAP-Gesamtdauer etwa **171 ms**.
- Teilmengen: 6 Aufbewahrungs-/Referenztests, 5 Generations-/Haushaltswechseltests.
- Die Prüfungen verwenden **keinen vollständigen GitHub-Checkout und nicht die originalen Repo-Testdateien**; sie sind kein Nachweis für `backend/phase2-check.cjs`, Expo oder Render.
- Codeinspektion in `mobile/App.js`: `inspectLocalStorage()` liest Dateiverzeichnis, Dokumentpfade und Aufbewahrungsinventar; eine Generationsprüfung vor `setStorageAuditReport` ist vorhanden. Reale Laufzeit-/Gerätewirkung nicht verifiziert.
- **Nächster Schritt:** Originaltests in vollständiger PR-38-Arbeitskopie ausführen und danach Android/iOS-Prüfung mit fiktiven Daten; Testbelege pro Gate erfassen. Kein GitHub Actions und kein Render-Deploy ohne Freigabe.

## Abschnitt D – Betriebsweg und Freigabegate konkretisiert (21.11.2026)

**Status: Dokumentation aktualisiert; technische Freigabe weiterhin ausstehend.**

- In `docs/PHASE4-TECHNISCHES-FREIGABEGATE.md` ist Abschnitt 4.5 jetzt verbindlich auf **Tests ohne GitHub Actions** umgestellt (Commit `6ae6b4a`). Der bisherige Hinweis auf Actions-Billing und Reruns ist ersetzt.
- Für Tests sind vollständiger lokaler Checkout, Node 22+, exakte HEAD-SHA, Exitcodes und Logs erforderlich; einzelne übertragene Module bleiben ausdrücklich Teilnachweise.
- Render ist **kein automatischer nächster Schritt**: erst nach gesonderter Freigabe von Service, Branch, Test-/Produktionsziel, Auto-Deploy, Datenisolation und Kosten.
- Die elf Phase-4-Gates bleiben offen. Weder Deployment noch Merge oder Migration wurden durchgeführt.
- **Nächster Schritt:** Abschnitt C mit Original-Repository-Tests und dokumentierten Logs fortsetzen; erst danach Geräte- und Render-Freigabe prüfen.

## Abschnitt A – zusätzliche Fail-Closed-Absicherung (21.11.2026)

**Status: Code und Repository-Regressionstest ergänzt; isolierter lokaler Teiltest bestanden, vollständige Originalsuite offen.**

- `mobile/src/phase3LocalFileRetention.mjs`: ungültige `household_id`-Werte im Dokumentreferenzinventar (fehlend, Null, 0, negativ, Zeichenfolge, nicht sichere Ganzzahl) sowie ungültige Zeilentypen werden als `incomplete_references` gesperrt. Commit `1ed24d8`.
- `mobile/src/phase3LocalFileRetention.test.mjs`: Regressionen für ungültige Haushalts-IDs und Zeilentypen ergänzt. Commit `c1a4e3e`.
- Isolierte lokale Überprüfung mit übertragenem Modul und eigenständigem Testskript: `node --check` erfolgreich; `node --test /mnt/data/haushaltsapp_targeted_tests/targeted.test.mjs` → **13/13 bestanden, Exitcode 0**, Node.js v22.16.0. Dies ist **kein** vollständiger Lauf der Original-Repo-Testdatei; die dort zusätzlich erfassten ungültigen Zeilentypen wurden in diesem isolierten Lauf nicht separat geprüft.
- **Nächster Schritt:** Abschnitt C: Originaltestdateien auf vollständigem Checkout ausführen; mit fiktiven SQLite-Daten prüfen, ob unvollständige `local_documents`-Datensätze korrekt blockiert werden. Kein GitHub Actions, kein Render-Deployment.

## Abschnitt A – Pfadvalidierung globaler Dokumentreferenzen (21.11.2026)

**Status: Code und Regressionstest committed; gezielte isolierte Prüfung bestanden, vollständige Originalsuite offen.**

- `mobile/src/phase3LocalFileRetention.mjs`: Die globale Dokumentreferenzinventur wird jetzt bei Pfaden gesperrt, die nicht dem sicheren Dateinamensmuster entsprechen (`incomplete_references`), statt lediglich leere Pfade zurückzuweisen. Commit `abd6708`.
- `mobile/src/phase3LocalFileRetention.test.mjs`: Regression für Traversal, Großbuchstaben, unerlaubte Erweiterung, eingebettete Traversal-Sequenz und Nullbyte. Commit `6b7cde7`.
- Lokale isolierte Prüfung des aktualisierten Moduls mit eigenständigem Testskript: `node --check` erfolgreich; `node --test /mnt/data/haushaltsapp_targeted_tests/targeted.test.mjs` → **18/18 bestanden, Exitcode 0**, Node.js v22.16.0. **Nicht** die vollständige Original-Repo-Suite.
- **Nächster Schritt:** vollständige Originaltests aus einem verifizierten PR-38-Checkout ausführen, inklusive SQLite-Integration und Geräteprüfung. Keine GitHub Actions, kein Render-Deployment.

## Abschnitt B – Busy-State beim Haushaltswechsel (21.11.2026)

**Status: Implementiert, Quelltext-Regression ergänzt, Originaltests/Gerätetest noch nicht ausgeführt.**

- `mobile/App.js`: `changeHousehold(next)` entwertet die laufende Audit-Generation und setzt `storageAuditBusyRef` sowie `storageAuditBusy` zurück, sodass Haushalt B unmittelbar eine neue Prüfung starten kann. Commit `5d0a161`.
- Das `finally` von `inspectLocalStorage()` setzt Busy-Zustände nur zurück, wenn seine Generation noch aktuell ist. So kann der verspätete Abschluss von Audit A nicht den Busy-Zustand eines laufenden Audits B löschen.
- `mobile/src/phase3StorageAuditGeneration.test.mjs`: Quelltext-Regression für beide Schutzmechanismen ergänzt. Commit `0d2e331`.
- **Tests:** Diese neue Regression und die vollständige App-Suite wurden in diesem Abschnitt **nicht ausgeführt**. Kein Nachweis einer realen UI-/Geräteausführung.
- **Nächster Schritt:** Auf vollständigem Checkout `node --test mobile/src/phase3StorageAuditGeneration.test.mjs` ausführen und auf einem Testgerät A→B→A während einer laufenden Speicherprüfung erproben; Fehlermeldung, Busy-Anzeige und neueren Bericht prüfen.

## Abschnitt A – fremde Retention-Inventare fail-closed prüfen (21.11.2026)

**Status: Implementierung und Regression committed; Testausführung noch offen.**

- `mobile/src/phase3LocalFileRetention.mjs`: `invalidRetentionInventory` erkennt jetzt zusätzlich unsichere Dateinamen und Pfade, deren Präfix nicht zur `household_id` der Retention-Zeile passt. Solche Einträge sperren lokale Kandidaten als `incomplete_retention`; echte Pfadduplikate bleiben mit `duplicate_retention` blockiert. Commit `dcf5bb0`.
- `mobile/src/phase3LocalFileRetention.test.mjs`: sechs ungültige Fremdpfade einschließlich Traversal, leerer Pfade, unerlaubter Erweiterung und Haushaltspräfix-Kollision getestet werden sollen. Commit `d4d05d8`.
- **Noch nicht ausgeführt:** neuer Regressionstest, vollständige Original-Node-Suite, SQLite-/Expo-Integration und Geräteprüfung. Keine Aussage über bestandene Tests in diesem Abschnitt.
- **Nächster Schritt:** auf vollständigem Checkout Originaltests unter Node 22+ ausführen und protokollieren. Keine GitHub Actions, kein Render-Deployment, kein Merge.

## Abschnitt A – Referenzpräfix und gezielter Testlauf (21.11.2026)

**Status: Sicherheitskorrektur committed; isolierte gezielte Tests bestanden; Original-Repository-Suite offen.**

- `mobile/src/phase3LocalFileRetention.mjs`: Ein formal gültiger Dokumentpfad, dessen numerisches Präfix nicht zur `household_id` des Dokuments passt, sperrt jetzt die gesamte Kandidatenprüfung mit `incomplete_references`. Commit `51e8a99`.
- `mobile/src/phase3LocalFileRetention.test.mjs`: Regression für eine solche Haushalts-/Pfadabweichung ergänzt. Commit `0b1f8c2`.
- **Isolierter Testlauf** unter Node.js v22.16.0: zunächst **24/24 bestanden** einschließlich der sechs ungültigen Fremd-Retention-Pfade aus dem vorigen Abschnitt. Nach der Referenzpräfix-Korrektur **25/25 bestanden**, Exitcode **0**, `node --check` ebenfalls erfolgreich. Testdatei ist ein eigenständiges lokales Skript mit übertragenem Modul, **nicht** die vollständige Original-Test-Suite des Repositorys.
- **Offen:** Originaltests auf vollständigem Checkout, SQLite-Integration, Expo/Gerätetest, Phase-4-Gates. Kein GitHub Actions, kein Render-Deployment, kein Merge.

## Abschnitt A/C – Grenzwert- und Positivregressionen (21.11.2026)

**Status: Original-Regressionstests erweitert, Ausführung noch offen.**

- `mobile/src/phase3LocalFileRetention.test.mjs`: Zwei zusätzliche Tests im PR-Branch (Commit `efc7dc7`): (1) exakt 30 Tage nach UTC-Zeitstempel wird eine Datei erst am Grenzzeitpunkt und nicht eine Millisekunde früher als Kandidat markiert; (2) vollständig gültige Fremdhaushaltsinventare blockieren keine unabhängigen lokalen Kandidaten.
- **Grund:** Die bisherigen Sicherheitsregeln müssen nicht nur bei fehlerhaften Inventaren fail-closed sein, sondern auch zulässige Fälle korrekt behandeln. Beide Tests prüfen ausschließlich die lesende Vorschau.
- **Ausführung:** Die beiden neuen Originaltests wurden hier **noch nicht ausgeführt**; frühere isolierte 25/25-Ergebnisse gelten nicht als Nachweis für diese neuen Tests oder für den aktuellen HEAD.
- **Nächster Schritt:** Auf vollständigem Checkout unter Node 22+ `node --test mobile/src/phase3LocalFileRetention.test.mjs` ausführen, danach `node backend/phase2-check.cjs`; exakte HEAD-SHA, Exitcode und Logs ergänzen. Keine GitHub Actions, kein Render-Deployment.

## Abschnitt A/C – Zeitstempelvalidierung im vollständigen Retention-Inventar (21.11.2026)

**Status: Code und Original-Regressionstest committed; Testausführung ausstehend.**

- `mobile/src/phase3LocalFileRetention.mjs`: `parseRemovalTimestamp()` bündelt die strikte UTC-Zeitstempelprüfung. Fremdhaushalts-Retention-Zeilen mit ungültigem oder fehlendem `removed_at` blockieren lokale Kandidaten mit `incomplete_retention` (Commit `c7c29d5`).
- Für eigene Retention-Zeilen bleibt die vorhandene Diagnose `invalid_date` erhalten; nur fremde ungültige Zeitstempel werden als unvollständige Gesamtinventur gewertet (Commit `848820f`).
- `mobile/src/phase3LocalFileRetention.test.mjs`: Original-Regression für `null`, ungültigen Text, unmögliches Datum und falsches ISO-Format in fremden Zeilen sowie die lokale Fehlerdiagnose ergänzt (Commit `82fb67e`).
- **Verifikation:** `git ls-remote https://github.com/cstaudy/Haushaltsapp.git HEAD` im lokalen Container schlug erneut mit `Could not resolve host: github.com` fehl. Daher kein vollständiger Checkout und **kein** Originaltestlauf. Keine neuen Test-Erfolgszahlen behaupten.
- **Nächster Schritt:** Originaltests und Backend-Checks in einem vollständigen Checkout unter Node 22+ ausführen; danach SQLite- und Geräteintegration. Keine GitHub Actions, kein Render-Deployment, kein Merge.

## Abschnitt C – lokaler gezielter Retention-Testlauf (21.11.2026, 10:40 MEZ)

**Status: Sechs lokale Tests bestanden; Original-Repository-Suite weiter offen.**

- Lokale Umgebung: Node.js `v22.16.0`. Die aktuelle Retention-Implementierung wurde aus dem PR-Quelltext in `/mnt/data/haushaltsapp-check/phase3LocalFileRetention.mjs` manuell übertragen; sechs eigenständige Node-Tests liegen in `/mnt/data/haushaltsapp-check/retention.test.mjs`. Dies ist **kein verifizierter vollständiger GitHub-Checkout und keine Original-Testdatei**.
- Befehle: `node --check /mnt/data/haushaltsapp-check/phase3LocalFileRetention.mjs` und `node --test /mnt/data/haushaltsapp-check/retention.test.mjs`.
- Ergebnis: **6/6 bestanden, 0 fehlgeschlagen, Exitcode 0**. Fälle: gültiger Kandidat; exakte 30-Tage-Grenze; vier ungültige Fremdzeitstempel; lokale `invalid_date`-Diagnose; gültige Fremdretention; fehlerhafte Dokument-Haushaltszuordnung.
- `git ls-remote https://github.com/cstaudy/Haushaltsapp.git HEAD` schlug im Container erneut mit `Could not resolve host: github.com` fehl. Originaltests, Backend-Check, SQLite-Integration und Geräteprüfung bleiben offen. Kein GitHub Actions, kein Render-Deployment, kein Merge.
