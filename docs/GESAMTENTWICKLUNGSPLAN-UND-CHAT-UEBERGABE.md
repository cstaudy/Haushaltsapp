# Haushalts-App – Gesamtentwicklungsplan und Chat-Übergabe
Stand: 21.11.2026 · Geltungsbereich: gesamtes Projekt, nicht nur PR #38

> **Zweck:** Verbindlicher, kurzer Einstiegspunkt für jeden neuen Chat. Immer zuerst dieses Dokument und den aktuellen GitHub-Stand lesen. Dieses Dokument ist ein Plan, kein Nachweis bestandener Tests.

> **Dokumentationsbereinigung (21.11.2026):** Aktuelle Übersicht in [docs/README.md](README.md). Frühere Übergabe-/Statusdokumente wurden auf dem separaten Branch `chore/docs-consolidation-2026-11-21` aus dem Arbeitsbaum entfernt, bleiben aber in der Git-Historie. Historische Verweise auf diese Dateinamen in alten Meilensteinen sind **keine** gültigen Links oder aktuellen Arbeitsanweisungen. Alle übrigen technischen Berichte werden erst nach gesonderter Referenz- und Inhaltsprüfung konsolidiert. Keine GitHub Actions, kein Merge oder Deploy.

## 0. Verbindliche Regeln
- **Keine GitHub Actions** verwenden, starten oder als Freigabekriterium behandeln. GitHub dient der Versionsverwaltung.
- **Render nur nach ausdrücklicher, konkreter Zustimmung** für Zielservice, Branch, mögliche Kosten und Testdaten. Keine automatische Bereitstellung aus dieser Planung.
- **Keine echten Finanzdaten** für Tests, keine produktive Migration, kein Merge, kein Löschen von Belegen, keine neuen kostenpflichtigen Dienste ohne Zustimmung.
- Bestehende Daten niemals stillschweigend migrieren, überschreiben oder vermischen. Vor jeder riskanten Änderung: Backup, Restore-Plan und Rückweg.
- **Implementiert ≠ getestet ≠ auf main ≠ freigegeben.** Jeden Status separat dokumentieren.

## 1. Projekt und Ausgangslage
- Repository: https://github.com/cstaudy/Haushaltsapp
- Produktziel: private und gemeinsame Haushaltsplanung auf iPhone/Android; keine Banking-App, keine Überweisungen, keine automatische Bankanbindung.
- `main`: bisheriger freigegebener Entwicklungsstand; README bezeichnet das Produkt als **Entwicklungsprototyp, nicht für echte Finanzdaten freigegeben**.
- Expo-App `mobile/`: lokale SQLite-Datenbank, Einnahmen/Ausgaben, Kategorien, Budgets, Fixkosten/Abos, Sparziele, Buchungsjournal, Umbuchungs-/Storno-Logik, Foto/PDF-Belege und Demo-Haushalt im Quellcode vorhanden.
- Browser-Demo `public-demo/`: auf Render veröffentlicht; Browser-Lokalspeicher/IndexedDB, **kein Login und kein zentraler Sync**.
- Backend `backend/`: Entwicklungsserver mit Benutzern, Haushalten, Berechtigungen, Snapshot, Versionsschutz und Request-Deduplizierung; kein abgenommener Produktions-Sync-Server.
- Drei getrennte Datenwelten: Browser, mobile SQLite/Dateien, Backend SQLite. Keine automatische Datenzusammenführung.
- Entwicklungsarbeiten liegen teils außerhalb `main` (u. a. PR #38: https://github.com/cstaudy/Haushaltsapp/pull/38, Draft). Vor Änderungen aktuelle Branches/Commits prüfen.
- Render: `haushaltsplaner-vorschau` auf `main`, Auto-Deploy **an**; `haushaltsplaner-phase1-test` auf separatem Testbranch, Auto-Deploy **aus**. Hauptvorschau nicht für Experimente verwenden. Vorhandene Postgres-Datenbank `cfs-zockt-db` gehört zu anderem Projekt und ist tabu.

## 2. Funktions- und Nachweisregister
| Bereich | Implementierungsstand | Nachweis-/Produktstatus | Nächster Schritt |
|---|---|---|---|
| Einnahmen, Ausgaben, Journal | In mobiler App vorhanden | Vollständige Geräte-/SQLite-Abnahme offen | CRUD, Neustart, Rundung, Storno testen |
| Kategorien, Monatsbudgets | Vorhanden | End-to-End-Abnahme offen | Monatswechsel, Grenzen, Summen prüfen |
| Fixkosten, Abos | Vorhanden | Ablaufprüfung offen | Wiederholung, Fälligkeit, Ausnahmen |
| Konten, Umbuchungen | Vorhanden | Integrationsprüfung offen | Salden, Gegenbuchung, Storno |
| Sparziele | Vorhanden | Persistenzprüfung offen | Speichern/Neustart/Restore |
| Foto-/PDF-Belege | Lokal vorhanden | Datei-/Geräteprüfung offen | Größen, Hash, fehlende Dateien, Restore |
| Demo-Haushalt | Vorhanden | Isolation unter Wechseln offen | A→B→A und laufende Audits |
| Browser-Demo | Render-Veröffentlichung vorhanden | Kein Produkt-Sync, iPhone-Bedienung nicht vollständig abgenommen | Nur Demo, getrennt halten |
| Backup-Export | iPhone→iCloud Drive laut Projektübergabe bestätigt | **Kein vollständiger Zweitgeräte-Restore bestätigt** | End-to-End-Restore mit Prüfsummen |
| Recovery/Backup-Tests | 222/222 Phase-1-Tests und 15/15 Backend-Tests auf isoliertem Render-Testbranch dokumentiert | Kein Beweis echter Safari-/Zweitgeräte-Wiederherstellung oder aktueller main-Abnahme | Reale Browser-/Gerätefälle |
| Backend/Benutzer/Rechte | Entwicklungsbausteine vorhanden | Produktionshärtung/Integration offen | Negative ACL- und Sitzungstests |
| Offline-Outbox/Konflikte | Entwicklungsbausteine vorhanden | Zwei-Geräte-End-to-End offen | Offline→Online, Konflikt, Rechteentzug |
| Zentraler Sync | Teilweise vorbereitet | Nicht produktiv freigegeben | Erst Buchungen, dann weitere Entitäten |
| Native iPhone-/Android-App | Expo-Quellcode vorhanden | Kein bestätigter TestFlight-/Android-Pilotbuild | Installierbare Testbuilds |
| Gesamt-Release | Freigabegates definiert | Nicht freigegeben | Nachweise pro Gate sammeln |

## 3. Aktuelle Blockaden mit Umgehung
| ID | Blockade | Risiko | Sichere Lösung | Erledigt, wenn |
|---|---|---|---|---|
| B01 | GitHub Actions unbrauchbar/unerwünscht | Fehlende CI-Protokolle | Node 22+ lokal; Render nur mit Freigabe | Vollständige Testlogs ohne Actions |
| B02 | Container-Checkout via GitHub-DNS fehlgeschlagen | Keine Original-Gesamtsuite | Vollständigen Checkout auf Rechner mit GitHub-Zugriff; Connector für Codeprüfung | `node backend/phase2-check.cjs` Exit 0 auf exakter SHA |
| B03 | Verstreute Branches und Testnachweise | Unklar, was in main ist | Branch-/PR-/Commit-Matrix erstellen | Jedes Feature mit main/branch/teststatus erfasst |
| B04 | Drei unabhängige Datenwelten | Datenverlust beim Mischen | Mobile App als Hauptprodukt; explizites ID-Mapping, Dry-Run, keine automatische Migration | Sync-Contract und Migrationstest bestanden |
| B05 | Restore auf zweitem Gerät nicht bestätigt | Backup eventuell unbrauchbar | Synthetische Testdaten sichern, anderes Gerät/Profil, vollständiger Vergleich | Wiederherstellung inkl. Bilder/Dokumente + Neustart protokolliert |
| B06 | Keine native Geräteabnahme | Dateisystem-/OS-Fehler unentdeckt | Expo-Entwicklungsbuild, iPhone und Android testen | Kernabläufe auf beiden Geräten bestanden |
| B07 | Backend nicht produktionsgehärtet | Berechtigungs-/Betriebsrisiko | ACL, TLS, Session, Versionierung, Backup, Monitoring, Löschkonzept prüfen | Sicherheits- und Betriebsabnahme |
| B08 | Ungeklärte Legacy-DELETE-Kompatibilität | Alte Clients umgehen Versionsschutz | Aufrufer inventarisieren, Opt-in-Guard testen, Migrationsplan | Alte/neue Clients sicher getestet |
| B09 | Retention/Dateibereinigung | Irreversibler Dateiverlust | Nur read-only Audit, automatische Löschung gesperrt | Restore + Inventar + manuelle Freigabe |
| B10 | Haupt-Render-Dienst deployt `main` automatisch | Unerwünschter Rollout bei main-Commit | Dokumentation/Code auf separatem Branch; main nur nach bewusster Freigabe | Deploymentpfad kontrolliert |
| B11 | Sehr lange historische Dokumentation | Fehlende Übersicht | Dieses Kurzregister + pro Abschnitt Nachweise | Nächster Chat kann ohne Rückfragen beginnen |

## 4. Abarbeitungsplan (Reihenfolge, Abnahmekriterien)
### P0 – Bestandsaufnahme und Testbarkeit (zuerst)
- [ ] **P0.1** Aktuelle `main`-SHA, offene PRs/Branches und Render-Services lesen; jede relevante Funktion main/branch zuordnen.
- [ ] **P0.2** Reproduzierbaren vollständigen Checkout sicherstellen; Node-Version und Abhängigkeiten erfassen. Bei fehlendem Checkout als Blockade dokumentieren, nicht simulierte Tests als Originalsuite ausgeben.
- [ ] **P0.3** Originaltests: `cd backend && npm test` für `main`; auf passendem Entwicklungsbranch `node backend/phase2-check.cjs`; Log, Exitcode, SHA sichern.
- [ ] **P0.4** Fehler nach Schwere sortieren (Datenverlust/Sicherheit > Kernfunktion > Komfort). Pro Änderung Regressionstest und Übergabe.
- **Abnahme:** aktuelle Branch-Matrix und reproduzierbare Originaltestprotokolle; keine ungeklärten kritischen Datenverlustrisiken.

### P1 – Lokale Kern-App stabilisieren
- [ ] **P1.1** Einnahmen/Ausgaben, Kategorien, Budgets, Fixkosten, Konten, Umbuchungen, Sparziele mit synthetischen Daten prüfen.
- [ ] **P1.2** SQLite-Integrität, Neustart, Fehlerfälle, doppelte Buchungen und Cent-Rundung prüfen.
- [ ] **P1.3** Demo-Haushalt und Haushaltswechsel mit laufenden Hintergrundprüfungen testen.
- [ ] **P1.4** Foto/PDF-Anhänge, Dateifehler, Rechte und fehlende Dateien prüfen.
- **Abnahme:** Kernabläufe auf installiertem Entwicklungsbuild mit protokolliertem Ergebnis.

### P2 – Backup und Wiederherstellung abschließen (vor Migration/Löschung)
- [ ] **P2.1** Backup-Matrix erstellen: Browser-Demo (lokal/IndexedDB), mobile SQLite, Belegdateien, Offline-Outbox, Backend-Entwicklungsdaten; pro Speicher: was wird tatsächlich exportiert?
- [ ] **P2.2** Testbackup mit fiktiven Haushalten/Buchungen/Fotos/PDFs erstellen; Speicherort und Prüfsumme erfassen.
- [ ] **P2.3** Restore auf getrenntem Gerät/Testprofil durchführen; Vorher/Nachher-Zahlen, Datei-Hashes und Neustart prüfen.
- [ ] **P2.4** Unterbrechung, beschädigte Datei, zu wenig Speicher und Wiederholung testen; Originalzustand muss geschützt bleiben.
- [ ] **P2.5** Wiederherstellungsanleitung und manuelle Rückfalloption dokumentieren.
- **Abnahme:** wiederholbarer, nachgewiesener vollständiger Restore; **kein** automatisches Löschen aktivieren.

### P3 – Native Geräte und Benutzer
- [ ] **P3.1** iOS-/Android-Testbuild und Testgeräte festlegen; Kosten/Accounts vorab klären.
- [ ] **P3.2** Offline-Start, Berechtigungen, App-Neustart, Dateizugriff, Speicherplatz testen.
- [ ] **P3.3** Zwei getrennte Konten, private vs. gemeinsame Daten und Rechteentzug prüfen.
- **Abnahme:** dokumentierte Geräte- und Berechtigungstests mit synthetischen Daten.

### P4 – Gemeinsamer Haushalt und Sync
- [ ] **P4.1** Zunächst nur gemeinsame/persönliche Buchungen über gesicherte API, explizites Haushaltsmapping.
- [ ] **P4.2** Zwei-Geräte-Szenario: anlegen → offline ändern → online → Konflikt → manuell entscheiden → Quittung nach Antwortverlust → Rechteentzug → Neustart.
- [ ] **P4.3** Legacy-DELETE und Versionskontrolle absichern.
- [ ] **P4.4** Erst danach Konten, Budgets und Belege einzeln planen; keine stille Datenmigration.
- **Abnahme:** nachvollziehbarer Zwei-Geräte-Test ohne Datenverlust oder Berechtigungsleck.

### P5 – Sicherheit, Betrieb, Veröffentlichung
- [ ] **P5.1** HTTPS, Sessions, ACL, Logs ohne Finanzdaten, Backups, Lösch- und Wiederherstellungskonzept.
- [ ] **P5.2** Render-Ziel, Branch, Auto-Deploy, Kosten und Datenisolation vor jeder Änderung prüfen.
- [ ] **P5.3** Testprotokolle und Freigabegates gegen aktuelle Commit-SHA prüfen.
- [ ] **P5.4** Erst nach ausdrücklicher Zustimmung Merge/Deployment/Release.
- **Abnahme:** technische Gates mit extern prüfbaren Nachweisen und ausdrücklicher Freigabe.

## 5. Standardprozess für jeden Arbeitsabschnitt
1. Aktuelles `main`, relevante Entwicklungsbranch-SHA und dieses Dokument lesen.
2. **Genau ein kleines Arbeitspaket** auswählen; Ziel, Risiko, Dateien und Abnahme nennen.
3. Erst lesend untersuchen; vor Änderungen Daten-/Deploy-Auswirkungen prüfen.
4. Code und passende Regressionstests auf **separatem Entwicklungsbranch** committen; niemals automatisch nach `main`.
5. Tatsächliche Tests ausführen; dokumentieren: Datum, Branch, volle SHA, Befehl, Node-Version, Exitcode, Anzahl Tests, Logort. Nicht ausgeführte Tests explizit kennzeichnen.
6. Dieses Dokument unter **Abschnitt 6** fortschreiben; Status des Arbeitspakets aktualisieren. Bestehende Detailprotokolle verlinken statt kopieren.
7. Kurze Übergabe: Erledigt, offen, Blocker, nächster exakter Schritt. Kein Merge/Deploy ohne Freigabe.

## 6. Laufendes Arbeitsjournal
| Datum | Paket | Status | Nachweis/Änderung | Nächster Schritt |
|---|---|---|---|---|
| 21.11.2026 | V91 Offline Node/SQLite/Backend | **teilweise tatsächlich getestet** | SQLite-Engine 3/3 PASS lokal nach Korrektur; Backend/Originalcheckout NOT_RUN (GitHub DNS) | Original-Node-Suiten und Expo-SQLite-Integration nachholen |
| 21.11.2026 | V90 Geschäfts- und Demo-Sperre | **implementiert; isoliert geprüft** | 16/16 Quellcode- plus 4/4 asynchrone Mock-Funktionstests im V8-Harness; Node/Expo NOT_RUN | Originalcheckout/Node, dann A01–A08 und B01–B06 |
| 21.11.2026 | V89 Kategorien-Schreibsperre | **implementiert/ungetestet** | Zwei Kategorie-Funktionen und ein Regressionstest, 2/2 Quellcodeprüfungen; Node/Expo NOT_RUN | Node-22-Originalsuite und weitere asynchrone UI-Pfade prüfen |
| 21.11.2026 | P0.1 GitHub-Abgleich | **Teilweise erledigt; Rest offen** | GitHub-Compare: 546 Commits voraus, 19 hinter main; main SHA `9879af2`, PR #38 Draft. Keine Tests oder Deployments | 19 main-Commits und weitere PRs inventarisieren; P0.2 Testweg herstellen |

**Statuswörter:** `offen`, `in Arbeit`, `blockiert`, `implementiert/ungetestet`, `getestet`, `abgenommen`. Keine unbewiesenen grünen Status.

### P0.1 – tatsächlicher GitHub-Abgleich (21.11.2026)
- **Ergebnis:** `main` und der Entwicklungsbranch sind `diverged`: GitHub-Compare meldet `ahead_by: 546`, `behind_by: 19`; aktuelle `main`-SHA `9879af238f99f9fac96539868bd289cad2564dc6`, Merge-Base `fada3da70591b34dc1f3d5cf236e721a606d3ff1`. Der Entwicklungsbranch darf **nicht ungeprüft** mit `main` zusammengeführt werden.
- **Tatsächlich nachgewiesene Feature-Zuordnung:** `main` enthält Expo/SQLite-Kernfunktionen und Browser-Demo (siehe `README.md`); der Entwicklungsbranch ergänzt Phase-2-/3-Module, `backend/phase2-check.cjs`, Retention-/Audit-Tests und das vorliegende Plan-Dokument. Die vollständige Branch-/Feature-Matrix und die Inventur aller offenen PRs sind noch **offen**.
- **Zusätzliche Blockade B12:** Die große Divergenz (546/19 Commits) erschwert risikolose Integration. **Lösung:** vor einem Merge erst die 19 `main`-Commits einzeln nach Relevanz prüfen, danach Änderungen in kleine thematische Integrationspakete aufteilen; jeweils Originaltests und Datenmigrationsrisiken prüfen. Keine pauschale Zusammenführung.
- **Nachweis:** GitHub-Connector `compare_commits(main, plan/phase2-zentrale-speicherung-2026-11-20)` und `get_pr_info(#38)`; PR #38 ist offen, Draft, nicht gemergt. **Keine Tests ausgeführt und keine Render-Änderung vorgenommen.**
- **Nächster Schritt:** P0.1 fortsetzen: offene PRs und die 19 `main`-Commits inventarisieren, daraus eine priorisierte Integrationsmatrix erstellen. Parallel P0.2: vollständigen Checkout/Testweg ermöglichen.

## 6a. Verbindliche GitHub-Hygiene und E2E-Abnahme (21.11.2026)
**Ziel:** Weniger Dubletten, Kommentare, veraltete Dateien und unklare Branches; keine unkontrollierte Löschung und keine Beschädigung von Backup-/Testpfaden.

### Nachgewiesene Ist-Lage
- GitHub-Branchsuche lieferte **40 Branches**, vollständig paginiert (erste Seite 40, zweite Seite leer). Darunter `backup/pr36-before-rebase-2026-11-20`, `import/v04-source`, `integration/phase1-data-safety`, viele `release/*`- und `fix/*`-Branches sowie `main` und `plan/phase2-zentrale-speicherung-2026-11-20`.
- PR-Suche mit Status `open` meldete **nur PR #38 (Draft)**. Geschlossene/zusammengeführte PRs wurden nicht vollständig inventarisiert.
- `main` enthält die Merge-Commits von PR #36, #39, #40 und #41 (Phase-1-Sicherheit, Regressionen, Offline-Shell, Belegaktionen). **Diese Korrekturen schützen und nicht beim Aufräumen überschreiben.**
- Historische `docs/UEBERGABE.md` (ca. 184.406 Zeichen) und `docs/ENTWICKLUNGSPLAN.md` (ca. 128.077 Zeichen) sind sehr lang; dies ist ein **konkreter Kandidat für Strukturierung**, aber **kein Beweis wortgleicher Dubletten**.
- Aktuell keine nachgewiesenen identischen Dateien, ungenutzten Module, doppelten Code-Kommentare oder großen Binärdateien. **Noch nichts löschen.**

### H1 – Bereinigungsinventar (vor E2E)
- [ ] **H1.1** Vollständige Dateiliste je `main` und relevanter Entwicklungsbranches erfassen; Dateigrößen, Blob-SHAs, Binärdateien, identische Inhalte und veraltete Versionen markieren. Git-Historie getrennt von aktuellem Dateibaum betrachten.
- [ ] **H1.2** Quellcode-Kommentare und Dokumente auf wortgleiche Abschnitte, tote Links und veraltete GitHub-Actions-Anweisungen prüfen. Kommentare, die Sicherheitsinvarianten erklären, behalten.
- [ ] **H1.3** Import-/Export-/Backup-Formate und alte Migrationsdateien gegen reale Aufrufer, Tests und Restore-Kompatibilität prüfen. Nichts entfernen, solange ältere Sicherungen davon abhängen könnten.
- [ ] **H1.4** Branches kategorisieren: aktiv, gemergt, Sicherung, historische Referenz, unklar. Vor Branch-Löschung vollständige Commit-Erreichbarkeit und einzigartige Änderungen prüfen. `backup/*` nicht als gewöhnlichen Altbranch behandeln.
- [ ] **H1.5** Löschvorschlag je Datei/Branch mit Pfad, Grund, SHA, Abhängigkeiten, Einsparung (falls messbar), Rollback und Testnachweis dokumentieren. Nur **eindeutig nachgewiesene, risikofreie** Dubletten auf isoliertem Branch entfernen; riskante Löschungen erst nach gesonderter Freigabe.
- [ ] **H1.6** Historische Großprotokolle nach bestätigter Referenzprüfung in kurze aktuelle Übersicht + unverändertes Archiv überführen. Kein blindes Kürzen von Sicherheits-/Recovery-Nachweisen.
- **Abnahme:** geprüfte Kandidatenliste, kein fehlender Restore-/Testpfad, reproduzierbare Tests vor/nach Änderung. Ein normaler Git-Delete verkleinert nicht automatisch die gesamte Git-Historie; History-Rewrite ist **nicht** Bestandteil der Aufräumarbeiten.

### E1 – End-to-End-Abnahme (parallel nach Testbarkeit)
- [ ] **E1.1** Testszenarien mit ausschließlich synthetischen Daten festlegen: Erststart, Haushalt, Einnahme/Ausgabe, Budget, Fixkosten, Konto/Umbuchung, Sparziel, Foto/PDF, App-Neustart.
- [ ] **E1.2** Backup erzeugen, Datei/Hash prüfen, in **separatem** Testprofil/Gerät wiederherstellen, Daten und Anhänge vergleichen, Neustart.
- [ ] **E1.3** Fehlerpfade: beschädigtes Backup, Abbruch, Speicherplatzmangel, wiederholter Import; keine Originaldaten überschreiben.
- [ ] **E1.4** Browser: Safari/IndexedDB, zwei Tabs/Web Locks, Offline/Online, Crash-Recovery; getrennt von nativer SQLite-App prüfen.
- [ ] **E1.5** Später mit zwei Konten/Geräten: privater und gemeinsamer Haushalt, Rechteentzug, Offline-Outbox, Konflikte, Duplikatvermeidung, Wiederholung nach Netzwerkfehler.
- [ ] **E1.6** Je Szenario protokollieren: Branch+SHA, Gerät/OS/Browser, Datensatz, Schritte, Soll/Ist, Belege, Fehler, Retest. **Keine E2E-Abnahme ohne echten Geräte-/Browserlauf behaupten.**
- **Reihenfolge:** H1.1/H1.2 und P0.2 → Originaltests → sichere Hygieneänderungen → E1.1–E1.4 → Sync E1.5 → Freigabe. Keine GitHub Actions; Render nur nach Zustimmung.

### Arbeitsjournal – Hygiene
| Datum | Arbeit | Status | Ergebnis |
|---|---|---|---|
| 21.11.2026 | GitHub-Hygiene-Ersterhebung | **Teilweise erledigt** | 40 Branches, ein offener Draft-PR, lange historische Dokumente und main-Sicherheitsmerges identifiziert. Keine Dubletten oder Löschkandidaten abschließend bewiesen; **keine Dateien/Branches gelöscht**. |

### H1.1 – ausführbares, schreibgeschütztes Inventarwerkzeug (21.11.2026)
- **Umgesetzt:** `scripts/audit-repository-hygiene.cjs` (Commit `4277f3e`): rekursives SHA-256-Inventar des Arbeitsbaums, exakte Duplikatgruppen, theoretische Arbeitsbaum-Einsparung, 25 größte Textdokumente, Lesefehler; ignoriert `.git`, `node_modules` und generierte Build-Ordner; folgt keinen Symlinks; **keine Änderungen oder Löschungen**.
- **README aktualisiert** (Commit `f83f3fe`): aktuelle Gesamtübergabe als Einstieg, historische Protokolle als Referenz, keine GitHub-Actions-Empfehlung, Befehl für Audit.
- **Aufruf im vollständigen Checkout:** `node scripts/audit-repository-hygiene.cjs > hygiene-report.json`. JSON-Bericht nicht ungeprüft committen. Ergebnisse müssen auf exakter Branch-SHA protokolliert werden.
- **Verifikation:** Quelltext via GitHub-Connector geladen und JavaScript-Parserprüfung bestanden. **Kein Node-Lauf über das vollständige Repository** und daher noch **keine nachgewiesenen Dubletten oder tatsächlichen Speichergewinne**.
- **Nächster Schritt:** Vollständigen Checkout ermöglichen, Audit ausführen, SHA-identische Kandidaten mit Aufrufern und Backup-/Restore-Kompatibilität abgleichen; anschließend Originaltests und E2E-Testmatrix.
- **Keine Dateien oder Branches gelöscht, keine Render-Änderung, kein Merge.**

### H1.2 – erste echte Textduplikate nachgewiesen (21.11.2026)
- `docs/UEBERGABE.md` und `docs/ENTWICKLUNGSPLAN.md` auf dem Entwicklungsbranch vollständig über GitHub geladen und zeilenweise exakt verglichen (`trim`, Mindestlänge 80 Zeichen).
- **86 identische längere Zeilen**, darunter **79 über 300 Zeichen**, insgesamt **39.998 Zeichen** doppelt über beide Dokumente verteilt. Keine innerhalb eines der beiden Dokumente wiederholten langen Zeilen in dieser Prüfung.
- Messung, SHA-Werte, Risiken und sichere Deduplizierungsreihenfolge in `docs/GITHUB-HYGIENE-DUPLIKATBEFUND-2026-11-21.md` (Commit `4e70d74`) dokumentiert.
- **Noch nicht gelöscht:** Ohne Kontext- und Linkprüfung könnten chronologische Sicherheits- und Restore-Nachweise verloren gehen. Ab jetzt Fortschritt nur in der zentralen Gesamtübergabe aktualisieren.
- **Testblockade bestätigt:** `git ls-remote https://github.com/cstaudy/Haushaltsapp.git HEAD` scheitert im Container an DNS (`Could not resolve host: github.com`), Node v22.16.0 vorhanden. Originaltests und kompletter Dateiaudit weiterhin offen.
- **Nächster Schritt:** Checkout-Zugang bzw. andere reproduzierbare Übertragung der Repo-Dateien, vollständige Hash-Dublettenprüfung, dann kleine sichere Bereinigung und Original-/E2E-Testdurchlauf. Kein Merge, Render, Löschen oder GitHub Actions.

### H1.3 – Duplikatprüfer mit lokalen Sicherheitstests (21.11.2026)
- **Neu:** `scripts/audit-repository-hygiene.test.cjs`, Commit `86363ee`: zwei synthetische Node-Tests für exakte SHA-256-Dubletten ohne Dateiveränderung und für Symlink-Isolation.
- **Lokal tatsächlich ausgeführt:** Node.js `v22.16.0`, `node --check /mnt/data/haushaltsapp-audit/scripts/audit-repository-hygiene.cjs` erfolgreich und `node --test /mnt/data/haushaltsapp-audit/scripts/audit-repository-hygiene.test.cjs` → **2 bestanden, 0 fehlgeschlagen**, Dauer 174,7 ms.
- **Wichtige Nachweisgrenze:** Beide Dateien wurden für den lokalen Lauf aus dem GitHub-Quelltext **manuell rekonstruiert**, nicht aus einem vollständigen Checkout geladen. Die Ergebnisse sind **keine Ausführung der Originaldateien direkt aus GitHub** und **keine Gesamt- oder Geräteabnahme**.
- **Checkout-Blockade:** `git ls-remote` am 21.11.2026 erneut geprüft, weiterhin `Could not resolve host: github.com`. Der gesamte Dateibaum konnte noch nicht gehasht werden.
- **Nächster Schritt:** Prüfer + Originaltests im vollständigen Checkout ausführen, die Dublettenliste auf tatsächliche Verwendung prüfen und eine kleine sichere Bereinigung vorbereiten. Backup-/Migrationsdateien bis zum Restore-Nachweis nicht entfernen. Kein Render, kein Merge, keine Löschung.

### E1.1 – konkrete End-to-End-Testfälle vorbereitet (21.11.2026)
- **Neu:** `docs/E2E-ABNAHME-TESTPROTOKOLL.md`, Commit `d1e6f6f`, mit **24** getrennten Testfällen: A01–A08 mobile SQLite-App, B01–B06 Backup/Restore, C01–C04 Browser-Demo, D01–D06 Backend/Zwei-Nutzer-Sync. Jeder Fall hat Schritte, Sollzustand und initial `NOT_RUN`.
- **Bestehende Tests lesend auf `main` geprüft:** `backend/test.js` (HTTP/Einladung/ACL), `backend/snapshot.test.js` (private/gemeinsame Snapshot-Sichtbarkeit), `backend/sync-receipts.test.js` (Quittungen/Antwortverlust) und `mobile/package.json` (Expo-Startskripte, kein natives E2E-Testskript).
- **Kein Testlauf behauptet:** Original-Backendtests und alle 24 E2E-Fälle weiterhin offen; vollständiger Checkout derzeit blockiert.
- **Priorität:** zuerst Originaltests reproduzierbar ausführen, dann A01/A02 und B01/B02 auf isolierten Testgeräten; Fehler mit exakter SHA dokumentieren. Backup-Restore ist Pflicht-Gate vor Löschung/Migration.
- **Keine Dateien gelöscht, keine GitHub Actions, kein Merge, kein Render-Deployment.**

### H1.4 – weitere Audit-Regression vorbereitet (21.11.2026)
- `scripts/audit-repository-hygiene.test.cjs` um **dritten synthetischen Test** erweitert (Commit `366ace6`): drei exakte Duplikatgruppen mit 80, 50 und 0 theoretisch einsparbaren Bytes; erwartet richtige Reihenfolge, Summe 130 Bytes und 7 Dateien.
- Die vorhandene Sortierformel im Prüfer wurde erneut geprüft und war bereits korrekt. Commit `b3dd22d` entstand durch eine **inhaltlich identische Aktualisierung** des Prüfers (Blob-SHA blieb `10d7c87ddea54d334de783547f1f6a496f4842e4`); **keine funktionale Korrektur behaupten**.
- **Nachweisgrenze:** Der dritte Test ist auf GitHub angelegt, aber **noch nicht mit Node ausgeführt**. Die früheren 2/2 lokalen Tests bleiben der letzte tatsächliche Testlauf. Kein kompletter Checkout und keine E2E-Ausführung.
- **Nächster Schritt:** drei Audit-Tests und die Originaltests in vollständigem Checkout ausführen; keine Löschentscheidung vor Datei-Inventar, Referenzprüfung und Restore-Abnahme.

### H1.5 – drei Audit-Sicherheitstests tatsächlich lokal ausgeführt (21.11.2026)
- Node.js `v22.16.0`: `node --test /mnt/data/haushaltsapp-audit/scripts/audit-repository-hygiene.test.cjs` → **3/3 PASS, 0 FAIL**, Laufzeit **190,65 ms** (TAP). Dritter Test: korrekte Sortierung der theoretischen Einsparung 80/50/0 Byte, Summe 130 Byte.
- **Nachweisgrenze:** Die lokalen Skripte wurden aus GitHub-Inhalten rekonstruiert; keine vollständige Git-Checkout-Testsuite. `git ls-remote` erneut geprüft: `Could not resolve host: github.com`.
- **Keine** End-to-End-Geräteabnahme, keine originalen Backendtests, keine Datei-/Branchlöschung, kein Render/Actions/Merge.
- **Weiter:** Originalcode vollständig verfügbar machen, `npm test`/Phase-2-Läufer, Datei-SHA-Inventar und danach die priorisierten E2E-Fälle.

### H1.6 – automatisierte Markdown-Überschneidungsprüfung vorbereitet (21.11.2026)
- `scripts/audit-repository-hygiene.cjs` erweitert: Neben SHA-256-Dateiduplikaten werden jetzt identische Markdown-Zeilen mit mindestens 80 Zeichen **über verschiedene Dokumente** ermittelt; Wiederholungen innerhalb derselben Datei werden pro Zeile dedupliziert. JSON-Felder `documentationOverlap.minimumLineCharacters`, `repeatedDistinctLines`, `repeatedCharacters`, `topExamples` mit Dateipfaden und Zeichenlängen.
- Commits: `2e982bc` (Funktion), `7d543b5` (korrekte reguläre Ausdrücke; ein vorheriger Korrekturcommit `7cca449` hatte noch keine inhaltliche Änderung), `af53a7d` (vierter Test für CRLF, Leerraum, Mehrfachzeilen innerhalb eines Dokuments und Nicht-Markdown-Ausschluss).
- **Status:** Neue Erweiterung und vierter Test **noch nicht unter Node ausgeführt**. Letzter tatsächlich ausgeführter Teststand bleibt **3/3 PASS** mit der früheren Version. Vollständiger Checkout weiterhin nicht verfügbar; keine neue vollständige Duplikatzahl behaupten.
- **Nächster Schritt:** `node --test scripts/audit-repository-hygiene.test.cjs` im vollständigen Checkout, `node scripts/audit-repository-hygiene.cjs > hygiene-report.json`, dann konkrete Abschnittsprüfung und kleine sichere Bereinigung. Keine GitHub Actions, Render, Löschungen oder Merges.

### V1 – Spracheingabe: erstes sicheres Parser-Modul (21.11.2026)
- Nutzerwunsch: Ausgaben/Einnahmen per Sprache erfassen und später Monatsausgaben abfragen; empfohlen wurde stufenweise Umsetzung (zuerst Buchungsentwürfe, danach einfache lesende Auswertungsfragen).
- **Implementiert auf Entwicklungsbranch:** `mobile/src/voiceIntent.mjs` (Commits `1b77b8d`, `eda8ab8`): reiner, lokaler Text-zu-Intent-Parser für deutschsprachige Transkripte. Erkennt Einnahme/Ausgabe, Ziffernbeträge in Euro/Cent, gestern/vorgestern, einfache Kategorien sowie Monatsabfragen. Rückgabe nur `booking_draft`/`query`/`unknown`; Entwürfe und Abfragen erfordern Bestätigung; **keine Speicherung, kein Mikrofon, keine API, keine App-Integration**.
- **Sieben synthetische Testfälle** in `mobile/src/voiceIntent.test.mjs`, Commit `bcea4ff`; **noch nicht ausgeführt**. Nicht unterstützte Formulierungen müssen `unknown` ergeben, statt eine Buchung zu erraten.
- **Vor Produktintegration:** Node-Tests tatsächlich laufen lassen; Parser-Randfälle (Dialekte, ausgeschriebene Beträge, 1.234,56 €, Kategorie-Kontext, mehrdeutige Jahre) ergänzen; Speech-to-Text-Technologie und Mikrofonberechtigungen für iOS/Android prüfen; Datenschutz/Offline-/Kostenentscheidung treffen; Bestätigungsmaske, Datenbankabfrage und echte Geräte-E2E ergänzen.
- **Keine Freigabe oder E2E-Abnahme** der Sprachfunktion behaupten. Keine Actions, Render-Deployments, Merges oder Dateilöschungen.

### S1 – langfristige Produktvision und Monetarisierung als prüfbare Strategie (21.11.2026)
- Nutzerziel: eine außergewöhnlich nutzerfreundliche, umfassende und vertrauenswürdige Haushalts-App entwickeln und langfristig eventuell Einnahmen erzielen; keine Programmierkenntnisse voraussetzen.
- Neues Strategiedokument `docs/PRODUKTVISION-UND-MARKTEINTRITT.md`, Commit `daac3f3`: Nutzenversprechen, Phasen 0–6 mit Qualitäts-/Sicherheits-Gates, Datenschutz und Wiederherstellung, Sprachfunktion, Beta-Validierung, Preis-/Kostenhypothese und Vermarktungsvoraussetzungen.
- **Wichtig:** 3,99 EUR/Monat ist nur eine zu prüfende Beispielhypothese; keine Preisentscheidung oder Gewinnprognose. Kernschutz, Export und Restore nicht als Premium-Sperre konzipieren.
- **Status:** Strategie dokumentiert, keine neuen Produkttests und keine Produktionsfreigabe. Vor Monetarisierung: funktionale Geräte-E2E, Backup/Restore, Security-/Privacy-/Rechtsprüfung, Support und Betriebskosten.
- **Priorität bleibt:** zuerst Originaltests und Datenintegrität/Restore, dann Sprach-UX, Beta und Marktvalidierung. Keine Actions, Render-Aktion, Merge oder Löschung.

### UX1 – alltagstaugliche Spracheingabe und lokale Prüfung (21.11.2026)
- Nutzerpriorität: **einfach, übersichtlich, sicher und angenehm**; Nutzen und Freude für das Paar und spätere Nutzer wichtiger als aggressive Monetarisierung. Entwicklung nach echten Alltagsszenarien statt Funktionsmenge.
- Fehler in kurzem Alltagsbeispiel gefunden: `35 Euro Tanken` wurde vorher als `unknown` zurückgegeben. Parser in `mobile/src/voiceIntent.mjs` erweitert: eindeutige Einkauf-/Tank-/Geschäftsbegriffe können eine Ausgabe auch ohne Verb nahelegen; bei Einnahme- und Ausgabesignal gleichzeitig bleibt `unknown`. Commit `7ccc90a`.
- Regressionstest ergänzt in `mobile/src/voiceIntent.test.mjs`, Commit `ea84991`.
- **Lokal tatsächlich ausgeführt:** Node v22.16.0, `node --test /mnt/data/voice-validation/voiceIntent.test.mjs`, **8/8 bestanden**, 81,49 ms. **Einschränkung:** lokal anhand des im Chat angelegten Codes rekonstruierte Kopie, kein vollständiger GitHub-Checkout; keine iOS-/Android-, Mikrofon-, Datenbank- oder E2E-Abnahme. Originaldateien im GitHub-Repository wurden nicht direkt als Checkout getestet.
- Nächste Schritte: Original-Checkout testen; Betrags- und Datumsfälle sowie kurze Alltagssprache mit Nutzertests erweitern; Sprachbestätigung und Mikrofon erst nach Sicherheits-/UX-Prüfung integrieren. Keine automatischen Buchungen ohne ausdrückliche Bestätigung.

### V2 – Geldbeträge bei Spracheingabe defensiv behandeln (21.11.2026)
- Gefährlicher Randfall identifiziert: Ein gruppierter Euro-Betrag wie `1.234,56 Euro` könnte mit dem bisherigen regulären Ausdruck fälschlich als `234,56 Euro` erkannt werden.
- `mobile/src/voiceIntent.mjs` weist nun gruppierte Betragsformate vor der allgemeinen Erkennung mit `unknown/unsupported_amount_format` zurück, statt eine potenziell falsche Buchung vorzuschlagen. Commit `06530ad`.
- `mobile/src/voiceIntent.test.mjs`: Regressionstest für `1.234,56 Euro ausgegeben` und `2 345 Euro Gehalt erhalten` ergänzt. Commit `1fcf61c`. **Neue Tests nicht ausgeführt**; bislang 8 lokal rekonstruierte Tests aus vorherigem Stand, keine Original-Checkout- oder App-E2E-Prüfung.
- Folgearbeit: locale-sichere Geldbetragsnormalisierung mit vielen positiven und negativen Fällen, keine stillen Teiltreffer; danach Integration und Geräteabnahme. Keine Freigabe für reale Finanzdaten.

### V3 – Regressionstests des Sprachparsers lokal ausgeführt (21.11.2026)
- Lokal nachgebildete Kopie von `mobile/src/voiceIntent.mjs` und `mobile/src/voiceIntent.test.mjs` um die zuletzt auf GitHub ergänzte gruppierte-Beträge-Prüfung und den neunten Test ergänzt.
- **Tatsächlich ausgeführt:** Node.js `v22.16.0`, `node --test voiceIntent.test.mjs` im lokalen Verzeichnis `/mnt/data/voice-validation`: **9 Tests, 9 bestanden, 0 fehlgeschlagen, 62,06 ms**. Beinhaltet `1.234,56 Euro` und `2 345 Euro` als sicher zurückgewiesene Formate.
- **Einschränkung:** Rekonstruktion anhand des aus GitHub gelesenen Codes, **kein originaler GitHub-Checkout**, kein Gerätetest, kein Mikrofon, keine Buchungspersistenz, keine vollständige App-E2E-Abnahme. Dies ersetzt nicht die Tests im Originalprojekt.
- Nächster Schritt: Originaldateien in vollständigem Checkout testen; mehr Betrags-/Dialekt-/Monatsgrenzen testen; sichere Bestätigungsoberfläche vor jeder Speicherung entwickeln.

### V4 – sichere Bestätigung von Sprach-Buchungsentwürfen (21.11.2026)
- `mobile/src/voiceBookingConfirmation.mjs` hinzugefügt, Commit `16b0922`: reine Validierung eines `booking_draft`, Typ, ganzzahliger Cent-Betrag, tatsächliches Kalenderdatum, Kategorie und obligatorischer Bestätigungsmarker. `prepareConfirmedVoiceBooking(...,{confirmed:true})` gibt nur einen geprüften Datenvorschlag zurück. **Keine Datenbankaktion, keine Netzwerkaktion, keine Mikrofon- oder UI-Integration**.
- `mobile/src/voiceBookingConfirmation.test.mjs` hinzugefügt, Commit `e458831`: fünf Tests für Bestätigungspflicht, Zurückweisung von Query-/Unknown-Intents, falsche Beträge, unmögliche Daten, fehlenden Bestätigungsmarker.
- **Teststatus:** Diese fünf neuen Tests sind noch **nicht ausgeführt**; vorheriger lokaler Parserstand 9/9 bestanden (rekonstruiert, nicht Originalcheckout). Vor App-Integration vollständige Originaltests und echte E2E-Prüfung erforderlich.
- UX-Nächster Schritt: editierbare Bestätigungsmaske, keine stillen Buchungen; nach Nutzerfreigabe bestehende Buchungslogik anbinden, mit Duplikat-/Fehlerfalltests. Sicherheits- und Backup-Abnahme bleibt vorrangig.

### V5 – Bestätigungsprüfung lokal ausgeführt (21.11.2026)
- **Tatsächlich ausgeführt:** Node.js `v22.16.0`, `node --test /mnt/data/voice-confirmation-check/voiceBookingConfirmation.test.mjs`; **5/5 Tests bestanden, 0 fehlgeschlagen, 84,72 ms**.
- Geprüft: ausdrückliche Bestätigung, Ablehnung von `query`/`unknown`, negative/gebrochene/zu hohe Cent-Beträge, unmögliche Datumsangaben, ungültige Kategorie und fehlender Bestätigungsmarker.
- **Reichweite:** lokale Kopie der neuen `voiceBookingConfirmation.mjs` und ihrer fünf Tests, zusammen mit lokal vorhandenem `voiceIntent.mjs`; **kein Original-Checkout, kein iOS-/Android-Gerätetest, keine Datenbankpersistenz, keine vollständige E2E-Abnahme**.
- Weiterhin offen: tatsächliche UI-Bestätigungsmaske und Anbindung an die bestehende sichere Buchungslogik. Vor einer Integration Originaldateien und relevante Tests auf dem vollständigen Projekt ausführen.

### V6 – editierbare Vorschau für Spracheingabe (21.11.2026)
- Neue isolierte React-Native-Komponente `mobile/src/VoiceDraftPanel.jsx` (Commit `daf2c8f`): Nutzer kann transkribierten Text eingeben, mit `parseVoiceIntent` auswerten, Betrag/Datum/Kategorie korrigieren und `prepareConfirmedVoiceBooking` zur Prüfung aufrufen.
- Die Komponente hat **keine Mikrofonanbindung und keine Datenbankpersistenz**. Nur wenn ein Host explizit `onConfirmed` übergibt, wird ein validierter Buchungsdatensatz an diesen Callback weitergegeben; standardmäßig erscheint nur „Speichern ist noch nicht angeschlossen“.
- **Noch nicht getestet:** React-Native-Rendering, Gerätebedienung, Screenreader, App-Navigation und End-to-End. Nicht in `mobile/App.js` eingebunden. Der zuvor lokal rekonstruierte reine Bestätigungsvalidator hatte 5/5 Tests bestanden; dies beweist keine Funktion dieser neuen UI.
- Nächste Schritte: Originalcheckout und Expo-Umgebung prüfen; UI-Test/echte Geräteinteraktion; sichere Anbindung an vorhandenen Buchungsdialog nur mit expliziter Nutzerfreigabe; keine stillen Buchungen.

### V7 – Sprachvorschau für einfache Monatsfragen ergänzt (21.11.2026)
- `mobile/src/VoiceDraftPanel.jsx` (Commit `87d9e45`) zeigt nun auch ein erkanntes `query`-Intent als **rein lesende Monatsabfrage-Vorschau** (Einnahmen/Ausgaben, Monat/Jahr). Die Oberfläche lädt **keine** echten Finanzdaten und verändert nichts.
- Bei `booking_draft` wird der Typ Einnahme/Ausgabe sichtbar angezeigt. Die Schaltfläche heißt nun „Geprüften Vorschlag übergeben“, damit keine erfolgte Speicherung suggeriert wird.
- **Ungetestet:** Rendering/Navigation auf iOS/Android und Integration in `mobile/App.js`; kein Mikrofon, keine persistente Buchung, keine Datenbankabfrage. Die Codeänderung wurde via GitHub-Connector gespeichert, aber kein neuer Laufzeit- oder Gerätetest ausgeführt.
- Nächste Priorität: Originalcheckout, React-Native-/Gerätetests, einfache Nutzerführung, sichere Anbindung an vorhandene Buchungsfunktionen nach Prüfung.

### V8 – Mehrfachbeträge in Sprachsätzen defensiv abweisen (21.11.2026)
- Sicherheitslücke bei Sprachentwürfen: Ein Satz mit zwei Geldbeträgen (z. B. `12 Euro und 34 Euro ausgegeben`) hätte bislang nur den ersten Betrag übernommen.
- `mobile/src/voiceIntent.mjs` prüft jetzt alle erkennbaren Geldbeträge; bei mehr als einem Treffer Rückgabe `unknown/ambiguous_amount`, **keine Buchungsvorlage**. Commit `5e23616`.
- `mobile/src/voiceIntent.test.mjs`: Regressionstest für zwei Euro-Angaben in ausgeschriebener Form und mit €-Zeichen. Commit `8c6fa24`.
- **Tests dieser Änderung nicht ausgeführt.** Zuletzt 9/9 Parser- und 5/5 Bestätigungs-Tests nur mit lokal rekonstruierten Kopien; kein Originalcheckout und keine mobile E2E-Abnahme.
- Weitere Randfälle: Geldbeträge in Nebensätzen, Gruppierung, ausgeschriebene Zahlen und Mehrfachbuchungen; bewusst nachfragen statt still raten. Keine produktive Freigabe.

### V9 – Mehrfachbetrags-Regression nach gezieltem Lauf korrigiert (21.11.2026)
- Bei manueller Ausführung der ursprünglichen `money`-Regex mit Node.js wurde ein Fehler sichtbar: `12 Euro und 34 Euro ausgegeben` ergab **nur einen** Regex-Treffer (`12 Euro und 34`), weil `34` als Cent-Anteil konsumiert wurde. Die vorherige reine `matches.length>1`-Prüfung genügte **nicht**.
- `mobile/src/voiceIntent.mjs` zählt deshalb jetzt zusätzlich Währungsmarker `Euro` und `€` vor der eigentlichen Betragsauswertung und lehnt mehrere Marker mit `unknown/ambiguous_amount` ab. Commit `c39d413`.
- **Tatsächlich lokal ausgeführt:** vier isolierte Node.js-Prüffälle mit dem aus dem Repo bekannten Betragsregex und der neuen Markerlogik: `12 Euro und 34 Euro` und `10 € und 20 €` abgewiesen, `23 Euro 50` und `1200,75 Euro` als Einzelbeträge erkannt; **4/4 bestanden**.
- **Wichtig:** Das war ein isolierter Reproduktionstest, **kein vollständiger Lauf** von `mobile/src/voiceIntent.test.mjs` aus dem Originalcheckout und kein Geräte-/E2E-Test. Die weiter bestehende Betragsregex ist nicht für alle natürlichen Formulierungen robust. Vor Anbindung an Speicherung strengere Geldtokenisierung und vollständige Regressionstests erforderlich.

### V10 – überpräzise Geldbeträge defensiv abweisen (21.11.2026)
- `mobile/src/voiceIntent.mjs` (Commit `243b565`): zusätzliche Prüfung für drei oder mehr Nachkommastellen unmittelbar vor Euro/€; solche Angaben werden als `unknown/unsupported_amount_format` abgewiesen, bevor eine Teilübereinstimmung des alten Regex einen falschen Betrag ergeben kann.
- `mobile/src/voiceIntent.test.mjs` (Commit `2adfbbf`): neuer Regressionstest für `12,345 Euro ausgegeben` und `12.345 Euro erhalten`.
- **Tatsächlich ausgeführt:** fünf isolierte Node.js-Regelprüfungen der Überpräzisions- und Gruppierungs-Regex (3 abzuweisende und 2 normale Beträge), **5/5 bestanden**. **Nicht ausgeführt:** vollständige aktualisierte `voiceIntent.test.mjs` auf Originaldateien, Expo-Gerätetests und E2E.
- Die Erkennung ist weiterhin konservativer Prototyp, nicht für automatische Buchungen oder reale Finanzdaten freigegeben. Vollständige Originalcheckout-Tests und robustere Tokenisierung bleiben erforderlich.

### V11 – vollständige Sprachparser-Tests lokal ausgeführt (21.11.2026)
- `mobile/src/voiceIntent.mjs` und `mobile/src/voiceIntent.test.mjs` anhand der aktuellen GitHub-Dateiinhalte in `/mnt/data/voice-fullcheck/` lokal nachgebildet.
- **Tatsächlich ausgeführt:** Node.js `v22.16.0`, `node --test /mnt/data/voice-fullcheck/voiceIntent.test.mjs`: **11 Tests bestanden, 0 fehlgeschlagen, 85,35 ms**. Enthalten: Ausgaben, Einnahmen, Monatsfragen, Datumsangaben, mehrdeutige Typen, ausgeschriebene Zahlwörter, kurze Alltagssätze, Gruppierung, mehrere Währungsangaben, drei Nachkommastellen.
- **Reichweite:** gesamter aktuell im GitHub-Branch vorhandener `voiceIntent.test.mjs`-Testsatz auf manuell nachgebildeten aktuellen Dateien. **Kein Original-GitHub-Checkout**, keine Expo-/React-Native-Ausführung, keine Geräte-E2E-Prüfung, keine Speicherintegration.
- Nächster Schritt: `voiceBookingConfirmation.test.mjs` mit diesem aktuellen Parserstand ebenfalls ausführen; danach Expo-App-Integration und Geräteprüfung. Keine produktive Freigabe.

### V12 – Bestätigungslogik gegen aktuellen Sprachparser getestet (21.11.2026)
- `mobile/src/voiceIntent.mjs`, `mobile/src/voiceBookingConfirmation.mjs` und `mobile/src/voiceBookingConfirmation.test.mjs` anhand der aktuellen GitHub-Inhalte lokal in `/mnt/data/haushaltsapp-voice-check/` rekonstruiert.
- **Tatsächlich ausgeführt:** Node.js `v22.16.0`, `node --test /mnt/data/haushaltsapp-voice-check/voiceBookingConfirmation.test.mjs`: **5 bestanden, 0 fehlgeschlagen, 91,42 ms**. Enthält Bestätigungspflicht, Query-/Unknown-Ablehnung, ungültige Centbeträge, unmögliche Daten und Bestätigungsmarker.
- **Grenzen:** kein vollständiger Originalcheckout, kein React-Native-UI-Test, kein Gerätetest, keine Datenbank-/Speicheranbindung. Weiterhin nur Entwicklungsprototyp.
- Nächster Schritt: Expo-App-Integration ohne Buchungspersistenz, danach Geräte- und E2E-Tests vor jeder echten Speicheranbindung.

### V13 – sichere Sprachvorschau in mobile App-Navigation integriert (21.11.2026)
- `mobile/App.js` (Commit `82212b9`): `VoiceDraftPanel` importiert, Unterseite `voice-preview` registriert, Menüeintrag **Mehr → Spracheingabe ausprobieren** ergänzt und die isolierte Vorschau auf der Unterseite gerendert.
- **Bewusst ohne `onConfirmed`-Callback:** Der Vorschlag kann geprüft werden, es gibt aber **keine Buchungspersistenz, keine Datenbankabfrage und kein Mikrofon**. Die vorhandene Buchungslogik bleibt unberührt.
- **Teststatus:** Änderung im GitHub-Entwicklungsbranch gespeichert; **kein vollständiger React-Native-/Expo-Build, keine Navigation auf realem Gerät, kein E2E-Test** ausgeführt. Vor Nutzungsfreigabe auf Gerät prüfen (Öffnen/Zurück, Eingabe, Korrektur, ungültige Beträge, Screenreader).
- Nächster Schritt: Expo-Start-/Bundlingtest in vollständigem Checkout; manuelle Geräteabnahme, danach gesonderte Entscheidung zur sicheren Anbindung an bestehende Buchungsmaske. Keine Freigabe für reale Finanzdaten.

### V14 – wiederholbarer Sicherheitstest für mobile Sprachvorschau (21.11.2026)
- `mobile/src/voicePreviewWiring.test.mjs` (Commit `969ffc2`): drei statische Node.js-Tests für Menüeintrag/Unterseite, fehlenden Buchungs-Callback und fehlende direkte Speicheraufrufe im Sprachpanel sowie klare Kennzeichnung als ungespeicherte Vorschau.
- `mobile/package.json` (Commit `e58d840`): neuer Befehl `npm run test:voice` startet `voiceIntent.test.mjs`, `voiceBookingConfirmation.test.mjs` und `voicePreviewWiring.test.mjs` gemeinsam.
- **Teststatus:** neue Wiring-Tests und kombinierter Befehl **noch nicht ausgeführt**; bisher Parser 11/11 und Bestätigung 5/5 jeweils lokal mit rekonstruierten GitHub-Inhalten. Statische Tests sind kein Ersatz für React-Native-Rendering, Bundling oder Gerätetest.
- Weiterhin kein Mikrofon und keine Buchungspersistenz aus Sprachvorschau; `main` unverändert. Nächster Schritt: vollständigen Originalcheckout beziehen, `npm run test:voice` und Expo-Bundle ausführen, anschließend manuelle Navigation und Eingabe auf echtem Gerät prüfen.

### V15 – Dezimalstelle bei Eurobeträgen korrigiert (21.11.2026)
- Fehler: `12,3 Euro` wurde als 12,03 € statt 12,30 € interpretiert. `mobile/src/voiceIntent.mjs` (Commit `8856907`) ergänzt beim Dezimalanteil eine fehlende zweite Nachkommastelle (`padEnd(2,'0')`), während `Euro 50` weiter als 50 Cent behandelt wird.
- `mobile/src/voiceIntent.test.mjs` (Commit `1bb3748`) enthält einen neuen Test für `12,3 Euro` und `12.3 Euro`.
- **Tatsächlich ausgeführt:** vier isolierte Node.js-Regelprüfungen mit dem Geldregex und der neuen Cent-Berechnung: `12,3`→1230, `12.3`→1230, `12,34`→1234, `23 Euro 50`→2350; **4/4 bestanden**.
- **Nicht ausgeführt:** der neue vollständige Parser-Testsatz (`voiceIntent.test.mjs`), `npm run test:voice` im Originalcheckout und Expo-/Gerätetests. Die UI bleibt nicht persistent, kein Mikrofon, `main` unverändert.

### V16 – negative Geldbeträge in Spracheingabe zurückweisen (21.11.2026)
- `mobile/src/voiceIntent.mjs` (Commit `852e9a9`): Schutz gegen versehentliche Umdeutung negativer Geldbeträge zu positiven Buchungen. Minus `-` und mathematisches Minus `−` vor Euro/€ führen zu `unknown/negative_amount`.
- `mobile/src/voiceIntent.test.mjs` (Commit `5421c51`): neuer Regressionstest mit `-12 Euro ausgegeben`, `−12,50 Euro ausgegeben` und `- 8 € erhalten`.
- **Teststatus:** Die neue Änderung und der neue Test sind im Entwicklungsbranch gespeichert, **noch nicht ausgeführt**. Bisherige 11/11 Parser- und 5/5 Bestätigungstests beziehen sich auf einen älteren rekonstruierten Stand; `npm run test:voice` im Originalcheckout weiterhin offen.
- Keine Änderung an `main`, keine automatische Buchung und keine Mikrofonfunktion. Vor einer Freigabe müssen Originalcheckout, vollständiger Testsatz und Expo-/Gerätetests erfolgreich sein.

### V17 – aktueller Sprachparser mit allen 13 Tests ausgeführt (21.11.2026)
- Aktuelle GitHub-Dateiinhalte von `mobile/src/voiceIntent.mjs` und `mobile/src/voiceIntent.test.mjs` lokal unter `/mnt/data/voicecheck/` rekonstruiert. Mit `node --test /mnt/data/voicecheck/voiceIntent.test.mjs` auf Node.js `v22.16.0` **13/13 Tests bestanden, 0 fehlgeschlagen, 89,68 ms**.
- Erstmals mit beiden neuesten Regressionen ausgeführt: eine Nachkommastelle (`12,3` → 1230 Cent) und Minus-Beträge (`-12 Euro`, `−12,50 Euro`, `- 8 €`) sicher abgelehnt.
- **Grenzen:** lokal rekonstruierte aktuelle Quelldateien, **kein vollständiger Original-GitHub-Checkout** (Netzwerk/DNS-Zugriff auf github.com in Testumgebung nicht verfügbar). `npm run test:voice` mit Wiring-Tests sowie Expo-Bundling und reale Geräte-E2E-Tests weiterhin **nicht ausgeführt**. Keine produktive Freigabe.

### V18 – eindeutige Beschriftung der Sprachvorschau (21.11.2026)
- `mobile/src/VoiceDraftPanel.jsx` (Commit `9392157`): Ohne `onConfirmed`-Callback heißt die Aktion nun **„Vorschlag prüfen (ohne Speichern)“** statt irreführend „Geprüften Vorschlag übergeben“. Nur bei explizit bereitgestelltem Callback erscheint die Übergeben-Beschriftung.
- `mobile/src/voicePreviewWiring.test.mjs` (Commit `dd7233e`): zusätzlicher statischer Regressionstest für die nicht speichernde Button-Beschriftung.
- **Teststatus:** Änderung und Test gespeichert, neuer Test **noch nicht ausgeführt**. Die zuvor ausgeführten 13/13 Parser-Tests gelten weiterhin nur für den Parser. Der gemeinsame `npm run test:voice`-Lauf, Expo-Build und Gerätetest stehen aus.
- Keine Speicheranbindung, kein Mikrofon, keine Änderungen an `main`.

### V19 – Einnahmen-Monatsabfragen richtig erkennen (21.11.2026)
- `mobile/src/voiceIntent.mjs` (Commit `2536f7e`): `eingenommen` wird bei Monatsfragen jetzt als Einnahmenmetrik erkannt; bei gleichzeitiger Nennung von Einnahmen und Ausgaben wird `unknown/ambiguous_query_metric` zurückgegeben, statt eine Metrik zu erraten.
- `mobile/src/voiceIntent.test.mjs` (Commit `595eed6`): zwei neue Regressionstests für „Zeig mir wie viel ich im November eingenommen habe“ und „Zeig mir Einnahmen und Ausgaben vom November“.
- **Tatsächlich ausgeführt:** drei isolierte Node.js-Prüfungen der neuen Abfrageregel, **3/3 bestanden**. **Nicht ausgeführt:** aktueller vollständiger Parser-Testsatz, kombinierter `npm run test:voice`-Lauf, Expo-Bundle und Gerätetest.
- Die Monatsabfrage bleibt eine **reine Textvorschau ohne Datenbankzugriff**. Keine Buchungen, kein Mikrofon, `main` unverändert.

### V20 – vollständiger aktueller Parser-Testsatz 15/15 bestanden (21.11.2026)
- Die **aktuellen GitHub-Inhalte** von `mobile/src/voiceIntent.mjs` und `mobile/src/voiceIntent.test.mjs` lokal unter `/mnt/data/haushalts-voice-current/` rekonstruiert und mit Node.js `v22.16.0` tatsächlich ausgeführt: `node --test /mnt/data/haushalts-voice-current/voiceIntent.test.mjs` → **15 Tests bestanden, 0 fehlgeschlagen, 96,31 ms**.
- Neu mitgeprüft: Einnahmenabfrage „Zeig mir wie viel ich im November eingenommen habe“ wird als `income` klassifiziert; gleichzeitige Einnahmen-/Ausgabenfrage wird als `ambiguous_query_metric` abgewiesen.
- **Grenzen:** nur Parser-Dateien lokal rekonstruiert, **kein vollständiger Originalcheckout** (DNS zu github.com im lokalen Testcontainer nicht verfügbar), kein gemeinsamer `npm run test:voice`-Lauf mit Confirmation/Wiring-Tests, kein Expo-Bundle und keine Geräte-E2E-Prüfung. `main` unverändert; Sprachvorschau speichert nichts.
- Nächste Priorität: Confirmation- und Wiring-Tests im selben rekonstruierten Stand ausführen, danach Originalcheckout/Expo-Build auf geeigneter Laufzeit prüfen.

### V21 – aktueller Parser und Bestätigungslogik gemeinsam getestet (21.11.2026)
- `/mnt/data/haushalts-voice-current/`: aktuelle zuvor aus GitHub rekonstruierte Parser- und Parser-Testdateien mit `voiceBookingConfirmation.mjs` und `voiceBookingConfirmation.test.mjs` aus dem zuvor aus GitHub rekonstruierten Bestätigungstestsatz zusammengeführt.
- **Tatsächlich ausgeführt:** Node.js `v22.16.0`, `node --test /mnt/data/haushalts-voice-current/voiceIntent.test.mjs /mnt/data/haushalts-voice-current/voiceBookingConfirmation.test.mjs`: **20 Tests bestanden, 0 fehlgeschlagen, 98,31 ms** (15 Parser, 5 Bestätigung).
- Versuch eines vollständigen Original-GitHub-Checkouts per `git clone` schlug fehl: `Could not resolve host: github.com`. **Kein Originalcheckout, kein `npm run test:voice` mit Wiring-Tests, kein Expo-Bundle, kein Gerätetest.**
- Nächster Schritt: vier statische `voicePreviewWiring.test.mjs`-Tests gegen `mobile/App.js` und `VoiceDraftPanel.jsx` im selben Stand ausführen; danach vollständigen Expo-Build in einer Umgebung mit Repositoryzugriff prüfen. Keine Produktivfreigabe, keine automatische Buchung.

### V22 – vier statische Navigationstests ausgeführt (21.11.2026)
- Aktuelle GitHub-Inhalte von `mobile/src/voicePreviewWiring.test.mjs` und `mobile/src/VoiceDraftPanel.jsx` sowie **relevante, unveränderte Ausschnitte** aus `mobile/App.js` lokal unter `/mnt/data/voice-wiring-check/` rekonstruiert.
- **Tatsächlich ausgeführt:** `node --test /mnt/data/voice-wiring-check/src/voicePreviewWiring.test.mjs` mit Node.js `v22.16.0`: **4/4 Tests bestanden, 0 fehlgeschlagen, 72,19 ms**. Geprüft: Navigation, kein `onConfirmed`-Callback, keine direkten Speicheraufrufe im Panel, No-Save-Texte.
- **Wichtige Grenze:** `App.js` in der lokalen Testkopie ist **nur ein Auszug** aus der ca. 96-KB-Datei, **kein vollständiger Originalcheckout**. Die statischen Regex-Tests belegen weder echtes React-Native-Rendering noch Bundling, Gerätesicherheit oder tatsächliches Laufzeitverhalten. Ein vollständiger `npm run test:voice`-Lauf im Originalprojekt und Expo-/Geräteprüfung bleiben ausstehend.
- Keine Änderung an `main`, keine Datenbankanbindung und kein Mikrofon. Nächste Priorität: Expo-Bundle im vollständigen Checkout und manuelle Geräte-E2E-Abnahme.

### V23 – ausführbare Geräteabnahme für Sprachvorschau vorbereitet (21.11.2026)
- Neue Datei `docs/SPRACHEINGABE-EXPO-GERAETEABNAHME.md` (Commit `e638641`): genaue Schritte für lokalen vollständigen Checkout, `npm ci`, `npm run test:voice`, `npx expo start --clear`, 14 mobile Prüffälle V01–V14 mit Sollzustand und `NOT_RUN`, Protokollfelder, Freigaberegel.
- `docs/E2E-ABNAHME-TESTPROTOKOLL.md` (Commit `a4cd016`) verlinkt die 14 Zusatzfälle zur mobilen Abnahme.
- **Keine Geräte-/Expo-Prüfung ausgeführt.** Die bisherigen Node.js-Parser-/Bestätigungs- und statischen Wiring-Tests belegen kein echtes Rendering oder fehlerfreie Installation. Die neue Checkliste ist eine Testvorbereitung, keine bestandene Abnahme.
- Weiterhin ausschließlich Entwicklungsbranch; keine echten Finanzdaten, kein Mikrofon, keine automatische Sprachbuchung, keine kostenpflichtigen Builds/Deployments. Nächster Schritt: vollständigen Checkout auf geeigneter Laufzeit testen und V01–V14 mit einem Testgerät tatsächlich durchführen.

### V24 – verständliche Rückmeldungen für unklare Spracheingaben (21.11.2026)
- Neue reine Textfunktion `mobile/src/voicePreviewMessages.mjs` (Commit `34bc0bf`) übersetzt Parser- und Validierungsgründe in konkrete, deutsche Hinweise (z. B. mehrere Beträge, negativer Betrag, fehlender Monat, unmögliches Datum). Unbekannte Gründe erhalten eine neutrale Fallback-Meldung.
- `mobile/src/VoiceDraftPanel.jsx` (Commit `89efc0a`) nutzt diese Hinweise sowohl bei unbekannten Spracheingaben als auch bei fehlgeschlagener Buchungsentwurfsprüfung. Weiterhin **keine Persistenz, kein Mikrofon, keine echten Monatsdaten**.
- `mobile/src/voicePreviewMessages.test.mjs` (Commit `a77264b`): drei Testfälle für Geldbeträge, Monats-/Datumsangaben und unbekannte Gründe; `mobile/package.json` (Commit `96a62d5`) nimmt sie in `npm run test:voice` auf.
- **Teststatus:** neue drei Tests und aktualisierter gemeinsamer Befehl **noch nicht ausgeführt**. Expo-/Geräteabnahme V01–V14 weiter `NOT_RUN`. Die zuvor bestandenen 15 Parser-, 5 Bestätigungs- und 4 statischen Navigationstests gelten für den jeweils damaligen Stand; keine pauschale Freigabe.
- Nächster Schritt: `npm run test:voice` im vollständigen Checkout und Expo-Gerätetest gemäß `docs/SPRACHEINGABE-EXPO-GERAETEABNAHME.md`. `main` unverändert.

### V25 – neue Fehlermeldungstests tatsächlich ausgeführt (21.11.2026)
- GitHub-Dateien `mobile/src/voicePreviewMessages.mjs` und `mobile/src/voicePreviewMessages.test.mjs` unverändert in `/mnt/data/voice-message-tests/` rekonstruiert. **Tatsächlich ausgeführt** mit Node.js `v22.16.0`: `node --test /mnt/data/voice-message-tests/voicePreviewMessages.test.mjs` → **3/3 bestanden, 0 fehlgeschlagen, 79,44 ms**.
- Dieselben Dateien zu `/mnt/data/haushalts-voice-current/` (lokal zuvor rekonstruierte aktuelle Parser- und Bestätigungsdateien) hinzugefügt. **Tatsächlich ausgeführt**: `node --test /mnt/data/haushalts-voice-current/*.test.mjs` → **23/23 bestanden, 0 fehlgeschlagen, 113,27 ms** (15 Parser, 5 Bestätigung, 3 Meldungen).
- **Grenze:** weiterhin nur lokale Rekonstruktion, **nicht** vollständiger GitHub-Checkout. Vier statische Wiring-Tests wurden früher separat mit einem Teil-Auszug von `App.js` bestanden, sind **nicht** Teil dieses 23er-Laufs. `npm run test:voice` im Originalprojekt, Expo-Bundle und Geräteabnahme V01–V14 bleiben offen. Keine Produktivfreigabe, `main` unverändert.

### V26 – gesprochene Centbeträge sicher prüfen (21.11.2026)
- Parseränderung `04c3046`: `12 Euro 150 Cent` und Varianten werden als `unsupported_amount_format` abgewiesen, statt Centziffern abzuschneiden.
- Neuer Regressionstest `6487b03`: drei ungültige Varianten sowie `12 Euro 50 Cent` als gültiger Gegenfall (Test Nr. 16).
- Die neue Regex wurde mit Node.js gegen vier Beispiele geprüft. **Noch nicht ausgeführt:** vollständiger aktueller Parser-Testsatz, gemeinsamer `npm run test:voice`-Lauf, Expo-Bundle und Geräteabnahme. Der frühere 23/23-Lauf bezieht sich auf einen älteren Stand.
- `main` unverändert; weiterhin keine automatische Sprachbuchung.

### V27 – aktualisierte Sprachsuite 28/28 lokal ausgeführt (21.11.2026)
- Die aktuelle Parserregel für dreistellige gesprochene Centangaben und der neue 16. Regressionstest wurden in die aus GitHub rekonstruierte lokale Node.js-Testsuite übernommen.
- **Tatsächlich ausgeführt:** `node --test /mnt/data/haushalts-voice-current/*.test.mjs` → **24/24 PASS** (16 Parser, 5 Bestätigung, 3 Fehlermeldungen; Node.js v22.16.0).
- Zusätzlich vier statische Wiring-Tests mit der aktuellen `VoiceDraftPanel.jsx`-Fassung (inklusive neuer Fehlermeldungsintegration) und den relevanten, aus GitHub entnommenen `App.js`-Ausschnitten in eine gemeinsame lokale Struktur aufgenommen. **Tatsächlich ausgeführt:** `node --test src/voiceIntent.test.mjs src/voiceBookingConfirmation.test.mjs src/voicePreviewWiring.test.mjs src/voicePreviewMessages.test.mjs` in `/mnt/data/haushalts-voice-current` → **28/28 PASS**, 0 FAIL, 120,48 ms.
- **Einschränkung:** Dies ist ein gemeinsamer Node.js-Lauf in einer **lokalen Rekonstruktion**, nicht `npm run test:voice` im Original-Checkout. `App.js` war dabei nur eine 738-Byte-Fixture mit den relevanten Navigationstexten statt der vollständigen App. Deshalb kein Nachweis für komplettes App-Wiring, Expo-Bundling, Laufzeitverhalten oder Gerätesicherheit.
- `main` unverändert; keine Mikrofonaufnahme oder automatische Buchung. Nächster Schritt: Originalcheckout auf einem Rechner mit GitHub-Netzzugang, `npm ci`, `npm run test:voice`, Expo-Start und Geräteabnahme V01–V14.

### V28 – statische Sprachvorschau-Prüfung gegen vollständige GitHub-App.js (21.11.2026)
- `mobile/App.js` (**96.321 Zeichen**), `mobile/src/VoiceDraftPanel.jsx` (**4.570 Zeichen**) und `voicePreviewWiring.test.mjs` direkt vom Entwicklungsbranch über GitHub abgerufen.
- **Tatsächlich ausgeführt:** acht statische JavaScript-RegEx-Prüfungen direkt auf den **vollständigen GitHub-Dateiinhalten** (ohne gekürzte App-Fixture). **8/8 wahr:** Menüeintrag, Subpage, Render-Position, kein direkter Speicheraufruf im Panel, No-Callback-Schutz, No-Save-Hinweis in App, No-Save-Hinweis im Panel, korrekte Buttonbeschriftung.
- **Grenzen:** Diese acht Checks sind eine direkte statische Quellcodeprüfung in der Connector-Laufzeit, **kein** `node --test`-Lauf im vollständigen Originalcheckout, **kein** Expo-Bundle, keine Runtime-/Geräte-E2E-Prüfung. Die zuvor 28/28 bestandenen Node.js-Tests liefen in einer lokalen Rekonstruktion mit App-Ausschnitt.
- Keine Datenbank-/Mikrofonänderung, keine Produktivfreigabe; `main` unverändert. Nächster Schritt bleibt vollständiger Expo-Start auf einem Gerät gemäß `docs/SPRACHEINGABE-EXPO-GERAETEABNAHME.md`.

### V29 – Sprachvorschau-Eingabegrenze und veraltete Meldungen (21.11.2026)
- `mobile/src/VoiceDraftPanel.jsx` (Commit `b8d50a1`): Transkript-Textfeld mit `maxLength={500}` entsprechend der Parser-Grenze. Bei Änderung von Betrag, Datum oder Kategorie wird eine bisherige Erfolgs-/Fehlermeldung gelöscht; neue Prüfung bleibt erforderlich. Keine Persistenz.
- `mobile/src/voicePreviewWiring.test.mjs` (Commit `ced7ccc`): zwei zusätzliche statische Regressionstests; nun **6 Wiring-Tests** im Testskript, insgesamt **30 vorgesehene Voice-Tests** (16 Parser, 5 Bestätigung, 6 Wiring, 3 Meldungen).
- **Tatsächlich geprüft:** aktuelle vollständige `VoiceDraftPanel.jsx` von GitHub gegen vier konkrete Quellcodebedingungen (Eingabegrenze und drei Feld-Handler): **4/4 wahr**. **Nicht ausgeführt:** die zwei neuen Node.js-Tests im Originalcheckout, der vollständige 30er-Testlauf, Expo-Bundle und Geräteabnahme.
- `main` unverändert. Für die Geräteabnahme insbesondere prüfen, dass nach einer korrigierten Eingabe keine alte Prüferfolgsmeldung stehen bleibt.

### V30 – vollständige GitHub-Quelltexte statisch geprüft und Geräteabnahme erweitert (21.11.2026)
- Aktuelle vollständige `mobile/App.js`, `mobile/src/VoiceDraftPanel.jsx` und `mobile/src/voicePreviewWiring.test.mjs` direkt vom Entwicklungsbranch geladen. **12/12 statische JavaScript-Quellcodebedingungen erfüllt:** Menü/Subpage/Render, kein direkter DB-/Netzwerkaufruf im Panel, fehlender Callback, No-Save-Texte, Buttontext, Transkriptlänge und drei Korrektur-Handler.
- Die sechs `voicePreviewWiring.test.mjs`-Tests wurden **nicht** als Node.js-Testlauf im Originalcheckout ausgeführt; die 12 Checks waren separate direkte Quellcode-Prüfungen.
- `docs/SPRACHEINGABE-EXPO-GERAETEABNAHME.md` (Commit `1c6de22`) enthält jetzt **17** statt 14 `NOT_RUN`-Geräteprüffälle: V15 Textlänge, V16 Fehlermeldung nach Betragskorrektur, V17 Erfolgsmeldung nach Datums-/Kategoriekorrektur. `docs/E2E-ABNAHME-TESTPROTOKOLL.md` entsprechend angepasst (Commit `0a0c512`).
- Weiterhin kein vollständiger Expo-Build und keine Geräteprüfung. `main` unverändert; keine echten Finanzdaten, keine automatische Sprachbuchung.

### V31 – Produktziel installierbare App und spätere ehrliche Store-Rezensionen (21.11.2026)
- Nutzerentscheidung: **installierbare Smartphone-App** ist Hauptprodukt (Android und iOS); Browser-Demo bleibt ergänzend. Langfristig bei stabiler Qualität freiwilliges Feedback und ehrliche Rezensionen im App Store und Play Store ermöglichen.
- `docs/PRODUKTVISION-UND-MARKTEINTRITT.md` erweitert (Commit `0cdb826`): klare Release-Gates für echte Geräte, Centgenauigkeit, Zwei-Geräte-Synchronisierung, Backup/Restore, Datenschutz, Support, Betrieb und explizite Freigabe. Zuerst interner Android-Testbuild, dann iOS-Testbuild.
- Store-Bewertungen **noch nicht implementiert**: erst nach stabilem öffentlichen Release, optional mit offiziellen Store-Mechanismen, keine Belohnungen, kein Review-Gating, keine aufdringlichen Aufforderungen. Feedback datensparsam und ohne automatischen Upload von Finanzdaten.
- Keine Build-/Store-/Deployment-Aktion durchgeführt; `main` unverändert. Nächste Priorität bleibt verifizierbarer Originalcheckout samt Tests, dann installierbare Geräte-Beta und sichere Zwei-Geräte-Datenführung.

### V32 – installierbare App: Build-Gates und Konfigurationsbefund (21.11.2026)
- Neues Dokument `docs/INSTALLIERBARE-APP-BUILD-ABNAHME.md` (Commit `199201d`): reproduzierbarer Originalcheckout, lokale Tests, Expo-Geräteprüfung, **separat freizugebender** installierbarer Android-APK-Build, echte iPhone-Abnahme, Zwei-Geräte-Sync/Restore und Store-Gates.
- Tatsächlich direkt in GitHub geprüft: `mobile/app.json`, `mobile/eas.json`, `mobile/package.json`. Android-`preview` ist auf internes APK-Artefakt konfiguriert; `iphone-test` hat aktuell `distribution: store`, `ios-simulator` ist kein echtes iPhone-Profil, und in `app.json` ist keine iOS-Bundle-ID angegeben. Das sind **Konfigurationsbefunde, keine durchgeführten Builds**.
- Keine APK/IPA gebaut, keine Cloud-Kosten, keine Veröffentlichung, kein Geräte-/Originalcheckout-Test. `main` unverändert. Nächster Schritt: Originalcheckout und reale Testläufe nach Freigabe, danach Android-APK installieren und prüfen.

### V33 – reproduzierbarer Mobile-Build durch fehlende Lockdatei blockiert (21.11.2026)
- GitHub-Dateibestand auf dem Entwicklungsbranch direkt geprüft: `mobile/package-lock.json`, `mobile/npm-shrinkwrap.json`, `mobile/yarn.lock` und Root-`package-lock.json` fehlen (jeweils NOT_FOUND). Daher ist der in den Abnahmeplänen geforderte `npm ci`-Schritt derzeit **BLOCKED**. **Kein `npm ci` ausgeführt.**
- `docs/INSTALLIERBARE-APP-BUILD-ABNAHME.md` mit Blocker, sicherem Vorgehen zur Lockdatei-Erstellung und BLOCKED-Status ergänzt (Commit `7a36573`).
- **Nächster Schritt:** auf einem Rechner mit npm-Registry-Zugang im Entwicklungsbranch `cd mobile && npm install --package-lock-only --ignore-scripts`, Abhängigkeitsauflösung prüfen, Lockdatei committen, dann `npm ci` und Tests wirklich ausführen. Keine ungeprüften Paketupdates, Cloud-Builds oder Store-Aktionen.
- `main` unverändert; keine APK/IPA erstellt.

### V34 – npm-Zugang tatsächlich geprüft; Voice-Tests vor Installation möglich (21.11.2026)
- Lokale Laufzeit **tatsächlich** geprüft: Node v22.16.0, npm 10.9.2. `npm ping --fetch-retries=0 --fetch-timeout=5000` scheitert mit `EAI_AGAIN registry.npmjs.org`; npm-Cache enthält keine Expo-/React-Native-Pakete. Keine seriöse Lockdatei-Generierung möglich, `npm ci` und App-Build bleiben BLOCKED.
- `docs/INSTALLIERBARE-APP-BUILD-ABNAHME.md` dokumentiert Befund und konkrete Befehle (Commit `b5b547c`).
- `docs/SPRACHEINGABE-EXPO-GERAETEABNAHME.md` verbessert (Commit `871856f`): `npm run test:voice` verwendet nur Node-Bordmittel und kann auf einem vollständigen Checkout **vor** `npm ci` ausgeführt werden. Das ist keine Freigabe für Expo/Build. **Originalcheckout-Lauf weiterhin NOT_RUN**.
- Keine Lockdatei erfunden, keine Cloud-Kosten, keine APK/IPA, keine Änderung an `main`.

### V35 – automatischer Offline-Build-Vorcheck (21.11.2026)
- `mobile/scripts/buildPreflight.mjs` neu (Commit `b694b0a`): prüft ohne Expo/npm-Installation sechs Konfigurationspunkte (Lockdatei, Expo/Slug, Android-Paket, internes Android-APK-Profil, iOS-Bundle-ID, internes iPhone-Profil). Gibt PASS/BLOCKED und Exit-Code 1 bei Blockern zurück. **Kein** Build, keine Netzwerkanfrage.
- `mobile/scripts/buildPreflight.test.mjs` neu (Commit `06d5347`): drei synthetische Node-Tests für Blocker, vollständige Fixture und defektes JSON. `mobile/package.json` hat `npm run check:build` und `npm run test:build` (Commit `d573bf8`). **Tests und Script im Originalcheckout noch nicht ausgeführt.**
- `docs/INSTALLIERBARE-APP-BUILD-ABNAHME.md` aktualisiert (Commit `18e1ca4`). Bekannte Blocker: fehlende npm-Lockdatei, fehlende iOS-Bundle-ID und iPhone-Profil mit `distribution: store`. Keine Konfigurationswerte ohne geprüfte Entscheidung geändert.
- `main` unverändert, keine APK/IPA oder Cloud-Kosten. Nächster Schritt: `cd mobile && npm run test:build && npm run check:build` im Originalcheckout; danach Lockdatei/Build-Blocker beheben.

### V36 – Offline-Build-Vorcheck gegen falsche Lockdatei-Freigabe gehärtet (21.11.2026)
- `mobile/scripts/buildPreflight.mjs` (Commit `6406f60`) prüft npm-Lockdateien jetzt inhaltlich: gültiges JSON, Lockfile-Version mindestens 2, Root-Paketname/-version und direkte Abhängigkeiten passend zur `package.json`. Eine leere `{}`-Datei gilt nicht mehr als PASS.
- `mobile/scripts/buildPreflight.test.mjs` (Commit `184cffd`): realistischere synthetische Lockfile-Fixture, vierter Test gegen leere/veraltete Lockdatei. **4 Tests vorgesehen, nicht im Originalcheckout ausgeführt.**
- `docs/INSTALLIERBARE-APP-BUILD-ABNAHME.md` aktualisiert (Commit `0eb9be8`). Grenzen: statische Lock-Prüfung ersetzt `npm ci`, vollständige Integritäts-/Abhängigkeitsprüfung oder echte APK/IPA-Builds nicht.
- Lockdatei im Repo fehlt weiterhin, npm-Registry in lokaler Umgebung nicht erreichbar, daher Build BLOCKED; `main` unverändert.

### V37 – Build-Vorcheck erstmals mit Node ausgeführt und Syntaxfehler behoben (21.11.2026)
- Die aktuellen GitHub-Dateien `mobile/scripts/buildPreflight.mjs` und `mobile/scripts/buildPreflight.test.mjs` lokal rekonstruiert und mit Node v22.16.0 **tatsächlich** getestet. Erster Lauf schlug wegen überzähliger Klammer im vierten Test fehl. Fehler auf GitHub behoben (Commit `e11d409`), danach **4/4 PASS, 0 FAIL**.
- Build-Vorcheck zusätzlich gegen lokal rekonstruierte GitHub-Konfiguration (`package.json`, `app.json`, `eas.json`) ausgeführt: **3 PASS**, **3 BLOCKED** (Lockdatei, iOS-Bundle-ID, internes iPhone-Profil), Exit-Code **1**. Das ist korrektes Blockieren, keine Freigabe.
- `docs/INSTALLIERBARE-APP-BUILD-ABNAHME.md` aktualisiert (Commit `2c5fab3`). Grenzen: **kein vollständiger Originalcheckout**, kein Original-`npm run test:build`, kein `npm ci`, kein APK/IPA-Build, keine Gerätetests. `main` unverändert.

### V38 – Android- und iPhone-Build-Gates getrennt (21.11.2026)
- `mobile/scripts/buildPreflight.mjs` akzeptiert `android`, `ios` oder `all` (Standard) und prüft die gemeinsamen Voraussetzungen sowie nur die jeweilige Plattform. **iOS-Blocker sollen den Android-first-Plan nicht unnötig blockieren** (Commit `0801446`).
- `mobile/package.json`: `npm run check:build:android` und `npm run check:build:ios` neu (Commit `6e7ef2e`). Bisheriger `check:build` bleibt Gesamtprüfung.
- Drei zusätzliche synthetische Tests (Commit `d2e4275`), damit jetzt **7 Tests definiert** sind. Die **drei neuen Tests/CLI noch nicht ausgeführt**; die vorherigen vier waren nach Korrektur in lokaler Rekonstruktion 4/4 PASS. Anleitung aktualisiert (Commit `f1b096e`).
- Android bleibt wegen fehlender geprüfter npm-Lockdatei BLOCKED; keine APK/IPA, kein Cloud-Build, `main` unverändert.

### V39 – Plattform-Vorcheck ausgeführt: 7/7 PASS, Android korrekt BLOCKED (21.11.2026)
- Aus aktuellen GitHub-Quelltexten lokal rekonstruierte Build-Vorcheck-Dateien mit Node v22.16.0 **tatsächlich ausgeführt**: `node --test mobile/scripts/buildPreflight.test.mjs` → **7/7 PASS**.
- CLI **tatsächlich ausgeführt**: `android` → 3 PASS / 1 BLOCKED (Lockdatei); `ios` → 1 PASS / 3 BLOCKED (Lockdatei, Bundle-ID, internes Profil); `all` → 3 PASS / 3 BLOCKED. Alle drei mit Exit-Code 1, wie beabsichtigt.
- Testprotokoll in `docs/INSTALLIERBARE-APP-BUILD-ABNAHME.md` aktualisiert (Commit `22328f7`). Einschränkung: lokale Rekonstruktion, **kein vollständiger Originalcheckout**, kein npm ci, kein APK/IPA-Build, kein Geräte- oder Synchronisationstest. `main` unverändert.

### V40 – Lockdatei-Abgleich gegen Fehlalarme und veraltete Dev-Abhängigkeiten verbessert (21.11.2026)
- `mobile/scripts/buildPreflight.mjs` vergleicht Root-Abhängigkeiten jetzt unabhängig von der JSON-Schlüsselreihenfolge; berücksichtigt zusätzlich `devDependencies` und `optionalDependencies` (Commit `34b0b89`).
- Zwei neue Tests für umsortierte Abhängigkeiten und veraltete Dev-Abhängigkeiten (Commit `0f9766e`); jetzt **9 Tests definiert**, davon **7 zuvor tatsächlich in lokaler Rekonstruktion bestanden**, die **2 neuen noch NOT_RUN**.
- `docs/INSTALLIERBARE-APP-BUILD-ABNAHME.md` ergänzt (Commit `886d22d`). Statische Root-Prüfung ersetzt keine vollständige Lockdatei-Integritätsprüfung oder `npm ci`. Fehlende echte Lockdatei bleibt Android-Blocker; keine APK/IPA, keine Cloud-Kosten, `main` unverändert.

### V41 – npm-Shrinkwrap-Priorität im Build-Vorcheck korrigiert (21.11.2026)
- `mobile/scripts/buildPreflight.mjs` berücksichtigt nun, dass npm bei beiden vorhandenen Dateien `npm-shrinkwrap.json` gegenüber `package-lock.json` bevorzugt. Defekte/veraltete Shrinkwrap-Dateien blockieren deshalb auch bei gültiger Package-Lockdatei; keine falsche PASS-Freigabe (Commit `1ebe158`).
- Zwei neue synthetische Regressionstests (Commit `0d17677`); damit **11 Tests definiert**, davon die **4 zuletzt hinzugefügten noch nicht ausgeführt**. Letzter tatsächlich ausgeführter Stand: 7/7 PASS in lokaler Rekonstruktion. Anleitung aktualisiert (Commit `2478c01`).
- Keine Lockdatei im Entwicklungsbranch, kein `npm ci`, keine APK/IPA, kein Cloud-Build, `main` unverändert.

### V42 – Build-Vorcheck blockiert ungültige JSON-Objektstrukturen (21.11.2026)
- `mobile/scripts/buildPreflight.mjs` prüft nach JSON-Parsing, dass `package.json`, `app.json.expo` und `eas.json` tatsächlich Objekte und keine `null`-/Array-Werte sind. Bei Fehlern `BLOCKED: config` statt unkontrolliertem Absturz (Commit `bb809b6`).
- Regressionstest für drei strukturell falsche JSON-Inhalte ergänzt (Commit `d12f5fe`): **12 Tests definiert**, **5 neue seit dem letzten bestätigten 7/7-Lauf noch NOT_RUN**. Abnahme-Dokument aktualisiert (Commit `3612c62`).
- Android-Build weiterhin durch fehlende Lockdatei blockiert; kein npm ci, keine APK/IPA, keine Cloud-Kosten, `main` unverändert.

### V43 – Build-Vorcheck vollständig erneut ausgeführt: 12/12 PASS (21.11.2026)
- Mit Node v22.16.0 in einer aus aktuellen GitHub-Quelldateien lokal rekonstruierten Teststruktur **tatsächlich** `node --test mobile/scripts/buildPreflight.test.mjs` ausgeführt: **12 PASS, 0 FAIL**. Die zuvor noch nicht ausgeführten fünf Regressionstests sind nun geprüft.
- Die drei CLI-Modi **tatsächlich** erneut ausgeführt: Android 3 PASS / 1 BLOCKED (fehlende Lockdatei), iOS 1 PASS / 3 BLOCKED (Lockdatei, Bundle-ID, internes Profil), Gesamt 3 PASS / 3 BLOCKED; jeweils Exit-Code 1. Abnahmeprotokoll aktualisiert (Commit `9a87234`).
- Einschränkung: **kein vollständiger Originalcheckout**; keine npm-Installation, keine APK/IPA, keine Cloud-Kosten, kein Gerätetest. Fehlende echte Lockdatei bleibt Android-Blocker. `main` unverändert.

### V44 – Root-only-Lockdateien werden blockiert; 13/13 Tests bestanden (21.11.2026)
- `mobile/scripts/buildPreflight.mjs`: Lockdatei muss für alle direkt deklarierten Produktions-, Entwicklungs- und optionalen Pakete einen versionierten `packages["node_modules/<name>"]`-Eintrag enthalten; Root-only-Schein-Lockdateien sind BLOCKED (Commit `575668b`).
- Test-Fixtures erweitert und Regressionstest ergänzt (Commit `615b3e2`). **Tatsächlich mit Node v22.16.0 in lokal rekonstruierter GitHub-Teststruktur ausgeführt: 13/13 PASS, 0 FAIL.** Abnahmeprotokoll aktualisiert (Commit `45ee1d0`).
- Einschränkung: Prüfung ist weiterhin statisch und nicht vollständig transitiv; `npm ci`/echter Build bleiben erforderlich. Im Entwicklungsbranch fehlt weiterhin die echte Lockdatei. Keine APK/IPA, keine Cloud-Kosten, `main` unverändert.

### V45 – Spracheingabe: widersprüchliche Cent-Beträge sicher ablehnen (21.11.2026)
- `mobile/src/voiceIntent.mjs` lehnt zusätzliche gesprochene Cent-Angaben nach bereits dezimal beziffertem Eurobetrag ab, z. B. `12,34 Euro und 56 Cent` → `ambiguous_amount` (Commit `41e3d91`).
- Regressionstest für zwei widersprüchliche Varianten und weiterhin gültiges `12 Euro und 34 Cent` ergänzt (Commit `3c6a73d`). **Tatsächlich ausgeführt** mit Node v22.16.0 in lokal rekonstruierter GitHub-Teststruktur: **17/17 Parser-Tests PASS, 0 FAIL**. Dokumentiert in Geräteabnahme (Commit `7a7ff2d`).
- Kein Originalcheckout, keine Expo-Geräte-/Mikrofonabnahme, keine automatische Buchung oder Datenänderung. V01–V17 weiter NOT_RUN; Android-Lockdatei weiterhin ausstehend. `main` unverändert.

### V46 – Spracheingabe: widersprüchliche Abfragejahre abweisen (21.11.2026)
- `mobile/src/voiceIntent.mjs` verwirft Auswertungsanfragen mit verschiedenen expliziten Jahreszahlen, statt das erste Jahr stillschweigend zu verwenden (`ambiguous_year`; Commit `c6c4160`).
- Regressionstest für zwei verschiedene Jahre sowie gültige eindeutige Jahresangabe ergänzt (Commit `b2c314d`). **18 Parser-Tests definiert, neuer Test NOT_RUN**; letzter bestätigter Stand **17/17 PASS** in lokal rekonstruierter GitHub-Teststruktur. Geräteprotokoll aktualisiert (Commit `206d975`).
- Kein vollständiger Checkout, kein Mikrofon-/Gerätetest, keine Speicherung. Android-Lockdatei weiter ausstehend; `main` unverändert.

### V47 – Vollständige lokale Node-Testserie der Sprachvorschau: 30/30 PASS (21.11.2026)
- **Tatsächlich ausgeführt** mit Node v22.16.0 in lokal aus GitHub-Quelldateien rekonstruierten Dateien: alle vier Sprachvorschau-Testdateien gemeinsam (`voiceIntent`, `voiceBookingConfirmation`, `voicePreviewWiring`, `voicePreviewMessages`) → **30/30 PASS, 0 FAIL, Exit-Code 0**. Der neue Test für mehrdeutige Jahre aus V46 ist damit ausgeführt.
- **Tatsächlich ausgeführt:** Build-Vorcheck-Tests erneut **13/13 PASS**, Exit-Code 0. Parser- und Parser-Test-Syntaxcheck OK. Geräteabnahme dokumentiert (Commit `62c1a4f`).
- Einschränkung: kein vollständiger Originalcheckout, kein Expo-Start oder echtes Mikrofon-/Smartphone-Gerät; V01–V17 bleiben NOT_RUN. Keine App-Veröffentlichung, keine Cloud-Kosten, `main` unverändert. Echte Android-Lockdatei weiterhin ausstehend.

### V48 – Wiederholte gesprochene Cent-Beträge sicher abweisen (21.11.2026)
- `mobile/src/voiceIntent.mjs`: Bei zwei oder mehr ausdrücklich genannten Cent-Beträgen wird kein Buchungsentwurf erzeugt, sondern `ambiguous_amount` zurückgegeben (Commit `d89abf6`).
- Regressionstest für doppelte Cent-Angaben und gültige einzelne Cent-Angabe ergänzt (Commit `4dc0c71`). **31 Sprachvorschau-Tests definiert, neuer Test NOT_RUN**; letzter bestätigter Stand **30/30 PASS** in lokaler Rekonstruktion. Geräteprotokoll aktualisiert (Commit `0c59a3b`).
- Kein vollständiger Originalcheckout, kein Mikrofon-/Gerätetest, keine automatische Buchung. Android-Lockdatei weiterhin ausstehend; `main` unverändert.

### V49 – Monatsangaben in Sprachauswertungen eindeutig halten (21.11.2026)
- `mobile/src/voiceIntent.mjs`: Abfrage mit Monatsnamen plus `diesen Monat` wird bei widersprüchlichen Monaten als `ambiguous_month` abgewiesen; übereinstimmende Angaben bleiben gültig (Commit `ec9826b`).
- Regressionstest ergänzt (Commit `87f4146`). **32 Sprachvorschau-Tests definiert, zwei neuere Tests NOT_RUN**; letzter bestätigter Stand **30/30 PASS** in lokal rekonstruierter Teststruktur. Geräteprotokoll aktualisiert (Commit `37824de`).
- Kein vollständiger Originalcheckout, keine Geräte-/Mikrofonabnahme, keine automatische Buchung. Android-Lockdatei weiter ausstehend, `main` unverändert.

### V50 – Vollständige Sprachvorschau-Tests erneut ausgeführt: 32/32 PASS (21.11.2026)
- **Tatsächlich ausgeführt**: vier Node-Testdateien (`voiceIntent`, `voiceBookingConfirmation`, `voicePreviewWiring`, `voicePreviewMessages`) gemeinsam mit Node v22.16.0 in lokal rekonstruierter GitHub-Teststruktur → **32/32 PASS, 0 FAIL, Exit-Code 0**. Beide neuen Regressionstests aus V48/V49 enthalten.
- Geräteabnahmeprotokoll aktualisiert (Commit `9cc679a`). Einschränkung: kein vollständiger Originalcheckout, kein Expo-/Mikrofon-/Smartphone-Test; V01–V17 weiter NOT_RUN. Keine automatische Buchung oder Datenänderung. Android-Lockdatei weiterhin ausstehend; `main` unverändert.

### V51 – iPhone-Testverteilung korrigiert; Build-Vorcheck weiter BLOCKED (21.11.2026)
- `mobile/eas.json`: `iphone-test.distribution` von `store` auf `internal` geändert, damit ein künftiger iPhone-Gerätetest nicht versehentlich als Store-Verteilung konfiguriert ist (Commit `1bd39c7`). Kein Build ausgelöst.
- **Tatsächlich ausgeführt**: lokale Build-Preflight-Unit-Tests **13/13 PASS** (Node v22.16.0). Konfigurationsprüfung mit rekonstruierten `package.json`, `app.json` und geändertem `eas.json` → **BLOCKED**, Exit-Code 1; Status: `ios-internal` PASS, `lockfile` BLOCKED, `ios-bundle-id` BLOCKED. Die lokal ausgeführte Preflight-Skriptkopie hat älteren Detailtext; kein vollständiger Originalcheckout.
- Build-Abnahme dokumentiert (Commit `40077f1`). Weder `npm ci` noch Expo-/Cloud-Build oder Gerätetest ausgeführt; keine Apple-Bundle-ID geraten, keine Veröffentlichung, `main` unverändert.

### V52 – npm-Lockdatei-Kopf gegen Paketmetadaten prüfen (21.11.2026)
- Build-Preflight verwirft jetzt npm-Lockdateien, deren Top-Level-`name` oder `version` von `mobile/package.json` abweicht, selbst wenn `packages['']` korrekt ist (Commit `6978d24`). Regressionstest ergänzt (Commit `a903a75`).
- **Tatsächlich ausgeführt**: `node --test scripts/buildPreflight.test.mjs` mit Node v22.16.0 in lokal rekonstruierter GitHub-Teststruktur → **14/14 PASS, 0 FAIL, Exit-Code 0**. Build-Abnahme ergänzt (Commit `5d5baac`).
- Einschränkung: kein vollständiger Originalcheckout, keine echte Lockdatei, kein `npm ci`, kein Expo-/Cloud-Build oder Gerätetest. Android-Build weiterhin BLOCKED; iOS-Bundle-ID weiter offen; `main` unverändert.

### V53 – Mehrdeutige Buchungstage abweisen; Sprachvorschau 33/33 PASS (21.11.2026)
- `voiceIntent.mjs`: `gestern` und `vorgestern` zusammen führen zu `ambiguous_date`, statt stillschweigend einen Buchungstag auszuwählen (Commit `84cb94d`). Regressionstest (Commit `34086ce`); verständliche Hinweise für mehrdeutiges Jahr/Datum in `voicePreviewMessages.mjs` (Commit `fe329fa`).
- **Tatsächlich ausgeführt**: alle vier Sprachvorschau-Node-Testdateien mit Node v22.16.0 in lokal rekonstruierter GitHub-Teststruktur → **33/33 PASS, 0 FAIL, Exit-Code 0**. Geräteprotokoll ergänzt (Commit `7321d70`).
- Einschränkungen: kein vollständiger Originalcheckout, keine Expo-/Mikrofon-/Geräteabnahme, keine automatische Buchung. Android-Lockdatei weiterhin ausstehend, iOS-Bundle-ID offen; keine Veröffentlichung, `main` unverändert.

### V54 – Start der einheitlichen vollständigen App-Abnahme (21.11.2026)
- Nutzerziel konkretisiert: **eine vollständige Test-App auf dem Handy, optional Computer; keine getrennten Demos oder Datenbestände als vermeintliche Gesamt-App**.
- GitHub-Codeinventur: `mobile/App.js` als kanonische Expo-Oberfläche mit fünf Haupttabs und vielen Unterseiten; `expo-sqlite` sowie native Expo-Datei-/Picker-APIs. `docs/browser-test/index.html` nutzt eigenes `localStorage` und ist kein Vollersatz. Direkte Expo-Web-Abhängigkeiten fehlen im `mobile/package.json`; Web-Parität nicht nachgewiesen.
- Neuer, überprüfbarer Plan mit Funktionsmatrix, Blockern und Reihenfolge: `docs/EINHEITLICHE-APP-ABNAHME-STARTPLAN.md` (Commit `e1d8740`). Empfehlung: **zuerst native App als einheitlichen Android-Testkandidaten stabilisieren**, Browser nur als gleichwertige Zielplattform nach nachgewiesener Web-Portierung der *gleichen* App.
- **Keine neuen automatisierten Tests oder Gerätebuilds in diesem Schritt**; Code- und Dokumentationsinventur, keine Freigabe. Weiterhin npm-Lockdatei/Originalcheckout/Android-Gerätetest offen; iOS-Bundle-ID/Signierung offen; kein Deploy, kein Merge, keine Kosten.

### V55 – Erster automatischer Strukturcheck der *einen* mobilen App (21.11.2026)
- `mobile/scripts/appSurfaceAudit.mjs` erstellt (Commit `cabb378`), `npm run check:app-surface` in `mobile/package.json` ergänzt (Commit `3210060`). Prüft 5 Haupttabs, 14 Unterseiten, Renderzweige und direkte lokale/Paketimporte ohne Installation zusätzlicher Pakete.
- GitHub-Quellcodeinventur: 5 Haupttabs und 14 Unterseiten in `mobile/App.js` gefunden; `database.js`, `SharedHouseholds.js`, `receiptFiles.js` exemplarisch vorhanden. **Vollständiger Check auf Originalcheckout noch NOT_RUN**, keine Behauptung einer laufenden App. Startplan ergänzt (Commit `325458e`).
- Nächster Schritt: Originalcheckout, `npm run check:app-surface` tatsächlich ausführen, dann Expo-App starten und reale Geräteabnahme vorbereiten. npm-Lockdatei fehlt weiter; kein Build/Deploy, `main` unverändert.

### V56 – Strukturcheck gegen Fehlkonfigurationen abgesichert (21.11.2026)
- Sechs neue, synthetische Node-Regressionstests für den kanonischen App-Strukturcheck in `mobile/scripts/appSurfaceAudit.test.mjs` (Commit `4b1778e`): vollständige Navigation/Imports, fehlender Import, nicht deklarierte Paketabhängigkeit, fehlender Tab, fehlender Renderzweig, fehlende Paketdatei.
- `npm run test:app-surface` ergänzt (Commit `157187e`), Abnahmeplan aktualisiert (Commit `1286b42`). **Tests NOT_RUN**; kein vollständiger Originalcheckout und kein App-Start. Nächster Schritt: sechs Tests und `npm run check:app-surface` tatsächlich auf Originalcheckout ausführen, Befunde beheben, dann Expo-Gerätetest. Kein Build/Deploy, keine Kosten, `main` unverändert.

### V57 – Strukturtest erstmals tatsächlich ausgeführt, Fehler behoben (21.11.2026)
- GitHub-Code der sechs App-Strukturtests in lokaler synthetischer Teststruktur mit Node v22.16.0 ausgeführt. Erster Lauf **1/6 PASS, 5/6 FAIL** wegen `resolve(root,s)` statt `resolve(root,spec)` im Importprüfer. Fehler auf Entwicklungsbranch behoben (Commit `267fc1b`). Zweiter Lauf **6/6 PASS, 0 FAIL, Exit-Code 0**.
- Testprotokoll im einheitlichen Abnahmeplan ergänzt (Commit `bd136e0`). **Kein vollständiger Originalcheckout, kein Expo-App-Start, keine Geräte- oder Browser-E2E-Abnahme**; `npm run check:app-surface` auf dem Originalprojekt weiterhin NOT_RUN. npm-Lockdatei und installierbarer Android-Build weiter offen. Kein Deploy/Cloud-Build, `main` unverändert.

### V58 – Kanonische App-Navigation und direkte Imports auf GitHub überprüft (21.11.2026)
- Tatsächliche GitHub-Quellcodeinventur auf Entwicklungsbranch: `mobile/App.js`, `mobile/package.json` und **13/13** direkt importierte lokale Dateien lesend geprüft; **5/5** Haupttabs, **14/14** Unterseiten mit `page === ...`-Renderzweig, **0** undeclared direkte externe Importpakete. Befund **SOURCE_CHECK_PASS**, kein E2E-/Geräte-PASS.
- `docs/EINHEITLICHE-APP-ABNAHME-STARTPLAN.md` aktualisiert (Commit `188e076`). Kein vollständiger Originalcheckout, `npm ci`, Expo-Start oder Geräte-/Browserabnahme. Nächster Schritt: echte Lockdatei/Installationsfähigkeit und App-Start, danach funktionsweise Abnahme. Kein Cloud-Build, Deploy, Merge oder Kosten.

### V59 – Unterseiten im gemeinsamen „Mehr“-Menü prüfen (21.11.2026)
- `mobile/scripts/appSurfaceAudit.mjs` um statische Menü-Erreichbarkeitsprüfung für alle 14 Unterseiten erweitert (Commit `5f99285`). Regressionstest für fehlenden Menüeintrag ergänzt und synthetische Fixture angepasst (Commits `6c95740`, `873f661`).
- `docs/EINHEITLICHE-APP-ABNAHME-STARTPLAN.md` ergänzt (Commit `8e56f54`). **Neue sieben Tests NOT_RUN**; früherer 6/6-Lauf gilt nur für alte Version. Weiterhin kein vollständiger Checkout, kein Expo-Geräte- oder Browser-E2E-Test. Nächster Schritt: Testlauf auf vollständigem Originalcheckout, danach App-Start und tatsächliche Funktionsabnahme. Kein Merge/Deploy/Build.

### V60 – Erster direkter App-Fehler behoben: Monatsfilter (21.11.2026)
- `mobile/App.js` nutzte feste Startwerte November 2026 für benutzerdefinierte/angewendete Zeitraumfilter. Neuer lokaler Monatshelfer `mobile/src/currentMonthRange.mjs` und Initialisierung auf aktuellen Gerätemonat (Commits `1ba9008`, `f78591f`).
- Fünf neue Regressionstests und Skript `npm run test:month-range` (Commits `1119874`, `83fa07f`); **5/5 PASS** mit Node v22.16.0 in lokal rekonstruierter Teststruktur, Exit 0. Dokumentation ergänzt (Commit `dafaf58`).
- Wichtig: **Kein vollständiger Expo-Start, kein APK-/iOS-Build und keine Geräte-/Browser-E2E-Abnahme**. npm-Lockdatei/Installation weiterhin offen. Keine Änderungen an `main`, kein Deploy/Cloud-Build/Kosten.

### V61 – Lokale Datumsgrenzen der SQLite-App korrigiert (21.11.2026)
- Echten Datenbank-Logikfehler korrigiert: `today()` und `iso()` in `mobile/src/database.js` benutzten UTC-Datumsanteile; jetzt lokale Kalendertage über `mobile/src/localDateKey.mjs` (Commits `b58f2c3`, `3bf93c9`).
- Fünf neue Tests zu Datumsformat, ungültigen Daten und Wien-/New-York-Zeitzonengrenzen (Commit `850373b`), Befehl `npm run test:local-dates` ergänzt (Commit `ae66913`). **10/10 Datumstests PASS, Exit 0** mit Node v22.16.0 auf rekonstruierten Modul-/Testdateien. Abnahmeplan ergänzt (Commit `f0f524c`).
- Originalcheckout via git scheitert derzeit an DNS `github.com`; kein npm-Install, Expo-Gerätestart, SQLite-E2E oder APK-Build. Weiter nur Entwicklungsbranch, keine Kosten oder Veröffentlichung.

### V62 – Diagnose für echten Expo-Start ergänzt (21.11.2026)
- `mobile/scripts/localSetupCheck.mjs` prüft vier lokale Startvoraussetzungen (Expo-Einstieg, gültige Lockdatei mit richtigem Projektnamen, installierte Expo-Abhängigkeit, App-Einstieg) und gibt klare BLOCKED-Meldungen (Commit `26ea0ef`). Fünf synthetische Tests hinzugefügt (Commit `d7cb457`), npm-Befehle `check:local-setup` und `test:local-setup` (Commit `c78fe45`). **Tests NOT_RUN**, keine Installation und kein Expo-Start.
- Abnahmeplan enthält jetzt konkrete lokale Startschritte und die Grenze zwischen Setup-PASS und tatsächlichem Geräte-PASS (Commit `292a24d`). Lockdatei im Projekt weiter offen, kein `npm ci`, keine Geräte-/Browserabnahme. Keine Veröffentlichung, kein Cloud-Build, `main` unverändert.

### V63 – App-Startfehler mit Retry statt endloser Ladeanzeige (21.11.2026)
- `mobile/App.js`: Initialisierung in `initializeApp()` ausgelagert, Fehler sichtbar im Startbildschirm und Button „Erneut versuchen“ mit Busy-Sperre; bisheriger Alert ließ die App bei `ready=false` dauerhaft im Lademodus (Commit `3e494af`).
- Vier statische Regressionstests für Retry-Verdrahtung (Commit `9e63acf`), npm-Skript `test:startup-recovery` (Commit `ff2b14a`), Abnahmeplan ergänzt (Commit `94f15d4`). **Tests NOT_RUN**, kein Expo-Geräte-/Browser-E2E-Test. Nächster Schritt: Originalcheckout, Installation, Start und provozierter Fehler/Retry auf Gerät. Nur Entwicklungsbranch, kein Build/Deploy/Merge.

### V64 – Sprachvorschläge erstmals ins echte lokale Buchungsformular integriert (21.11.2026)
- `VoiceDraftPanel` in `mobile/App.js` mit `onConfirmed` verbunden: geprüfter Vorschlag setzt Buchungstyp, Eurobetrag, Datum und ggf. passende Hauptkategorie und öffnet `entry`; Konto auf „Ohne Konto“, keine automatische Buchung (Commits `5bdd474`, `3c6d116`, `85bc8a9`). Datum jetzt im Formular editierbar und für lokale Buchungspfade übernommen, ungültige Daten/fehlende Kategorie blockiert.
- Fünf statische Regressionstests `mobile/scripts/voiceEntryHandoff.test.mjs`, `npm run test:voice-entry` (Commits `bf12e67`, `10c38da`), Abnahmeplan ergänzt (Commit `746cec8`). **Tests NOT_RUN**, keine vollständige App-Ausführung oder SQLite-E2E-Abnahme. Nächster Schritt: Tests im Originalcheckout, dann Expo-Gerätetest mit ausdrücklichem Speichern.
- Ausschließlich Entwicklungsbranch, keine Änderung an main, keine Veröffentlichung oder kostenpflichtigen Builds.

### V65 – Sprachkategorien sicher und sichtbar ins Buchungsformular (21.11.2026)
- Neuer `mobile/src/voiceEntryCategory.mjs`-Abgleich mit eindeutigem Match und Warnung bei unbekannten/doppelten Kategorien (Commit `6961fa0`). `mobile/App.js` zeigt Warnung, räumt sie bei Kategorieauswahl/Verlassen auf (Commits `21087f7`, `bca3e3f`).
- Fünf Regressionstests `mobile/src/voiceEntryCategory.test.mjs` (Commit `dd701ce`), npm-Skript `test:voice-category` (Commit `63b8030`). **5/5 PASS** mit Node in lokal rekonstruiertem Testverzeichnis. Abnahmeplan aktualisiert (Commit `afbeda6`).
- Kein Expo-Gerätestart/SQLite-E2E-Test. Nur Entwicklungsbranch, keine Veröffentlichung, kein Merge oder Cloud-Build.

### V66 – Sieben Navigationstests tatsächlich ausgeführt (21.11.2026)
- Vorhandene `appSurfaceAudit.mjs`-Prüfung inklusive `more-menu-reachability` und Testfall im lokalen synthetischen Node-Testverzeichnis `/mnt/data/app-surface-run/mobile` nachgestellt und ausgeführt: **7/7 PASS, 0 FAIL, Exit 0**. Belegt statische Audit-Tests, nicht Expo-Laufzeit oder vollständigen Repository-Checkout.
- Abnahmeplan mit Ergebnis und Grenze der Aussage aktualisiert (Commit `8bed3db`). Keine App-Codeänderung in diesem Schritt, nur Testergebnis dokumentiert. Nächster Schritt: vollständige npm-Installation und echter Geräte-E2E-Test, sobald möglich. Keine Veröffentlichung, kein Merge/Build.

### V67 – Sprach-Monatsabfrage an echte Analyse angebunden (21.11.2026)
- `mobile/src/voiceQueryRange.mjs` prüft erkannte Monatsabfragen und erzeugt volle Monatsgrenzen (Commit `67e175f`). `VoiceDraftPanel.jsx` hat explizite `onQuery`-Aktion (Commit `b22d84d`); `mobile/App.js` setzt Custom-Zeitraum und öffnet bestehende `analysis`-Seite (Commit `276be3b`). Die Analyse zeigt weiterhin beide Kennzahlen (Einnahmen/Ausgaben); kein Metrikfilter, keine DB-Schreibaktion.
- 7 reine Helper-Tests (Commit `2dc6081`) und 3 statische Wiring-Tests (Commit `3c5b8ff`), `npm run test:voice-query` (Commit `9d9a6f3`). **Tests NOT_RUN**. Aktuelle GitHub-Quellinspektion: 5 Haupttabs/14 Unterseiten mit Renderzweigen und Mehr-Menü-Links; 15 direkte lokale Imports vorhanden, externe Imports deklariert. Abnahmeplan aktualisiert (Commit `b30486e`).
- Kein Expo-Gerätetest, kein npm-Install, keine Veröffentlichung, kein Merge, kein kostenpflichtiger Build. Weiter nur Entwicklungsbranch.

### V68 – Sprachabfrage transparent gekennzeichnet; 7 Monatsbereichstests ausgeführt (21.11.2026)
- `mobile/App.js`: nach Sprach-Monatsabfrage Kennzeichnung Einnahmen/Ausgaben und expliziter Hinweis, dass die bestehende Analyse noch beide Kennzahlen anzeigt, kein Metrikfilter (Commit `c6f31da`). Statische Verdrahtungstests aktualisiert und vierter Test ergänzt (Commit `274c5d5`).
- **7/7 PASS, 0 FAIL** der `voiceQueryRange.test.mjs`-Tests in lokal rekonstruiertem Node-Verzeichnis; vier Wiring-Tests **NOT_RUN**, Expo-/Geräte-E2E weiterhin offen. Abnahmeplan aktualisiert (Commit `0dec9eb`).
- Nur Entwicklungsbranch, keine Änderung an main, keine Veröffentlichung, kein Cloud-Build.

### V69 – Buchungsdatum im Formular mit Datenbankregeln abgeglichen (21.11.2026)
- `mobile/src/bookingDate.mjs`: Datumsvalidierung ohne UTC-Tagverschiebung, Bereich 1900–2100 und reale Monatslängen (Commit `b25be8a`). `mobile/App.js` nutzt den Helper für manuelle und über Sprachvorschlag übernommene Buchungsdaten (Commit `96e2a7c`).
- Acht Tests `mobile/src/bookingDate.test.mjs` (Commit `ca28c29`), npm-Befehl `test:booking-date` (Commit `1efcb13`). **8/8 PASS** mit Node v22.16.0 in lokaler rekonstruierter Testkopie, nicht Expo/SQLite. Abnahmeplan aktualisiert (Commit `aac5b6a`).
- `mobile/src/database.js`-Import von `localDateKey` auf dem Entwicklungsbranch erneut verifiziert: vorhanden. Kein Geräte-/Browser-E2E-Test; kein Merge/Cloud-Build/Deploy.

### V70 – Sprachübergabe-Regressionstests repariert und veraltete Analysekennzeichnung behoben (21.11.2026)
- `mobile/scripts/voiceEntryHandoff.test.mjs` auf aktuellen `onQuery`/ `onConfirmed`-Aufbau, `matchVoiceEntryCategory` und `validBookingDate` angepasst (Commit `8d46dee`). Die zuvor veralteten Testanker hätten falsche Negativbefunde geliefert.
- `mobile/App.js`: nach manuellem Anwenden eines anderen Custom-Zeitraums `setVoiceQueryMetric(null)` (Commit `6211efb`), statischer Test ergänzt (Commit `866c890`). Acht direkt gegen aktuelle GitHub-Appquellen ausgewertete Struktur-Assertions **8/8 PASS**. Nicht als Node-Testlauf oder Expo-Abnahme ausgeben. Abnahmeplan aktualisiert (Commit `d78d7f4`).
- Vollständige `npm run test:voice-entry` und `npm run test:voice-query` sowie Geräte-/SQLite-E2E weiterhin NOT_RUN. Nur Entwicklungsbranch, kein Merge, kein Cloud-Build oder Deploy.

### V71 – Sprach-Monatsabfrage zeigt passenden Betrag mit Ladeabsicherung (21.11.2026)
- `mobile/App.js`: ausgewählte Sprachmetrik (Einnahmen/Ausgaben) jetzt als Summe in der Analyse sichtbar, aber erst wenn Start- und exklusives Enddatum des geladenen Berichts mit dem gewählten Monat übereinstimmen (Commit `bba4b7c`). Keine DB-Schreiboperation, kein exklusiver Metrikfilter für die übrige Analyse.
- `mobile/src/nextCalendarDay.mjs` (Commit `4e128f8`) und sechs Tests (Commit `fc5dbc3`); statische Verdrahtungstests erweitert (Commit `862e04c`); `test:voice-query` aktualisiert (Commit `093231b`). **Neue Tests NOT_RUN**, Expo-/Geräte-E2E offen. Abnahmeplan aktualisiert (Commit `e01f9c5`).
- Ausschließlich Entwicklungsbranch, kein Merge, kein Cloud-Build, keine Veröffentlichung.

### V72 – Sprachabfrage-Hinweis korrigiert und 13 reine Monatsbereichstests ausgeführt (21.11.2026)
- `mobile/src/VoiceDraftPanel.jsx`: bei angeschlossenem `onQuery`-Handler keine falsche Meldung mehr, die Auswertung sei nicht verbunden (Commit `04836bd`); statischer Test ergänzt (Commit `4126fb7`).
- **13/13 PASS**: `voiceQueryRange.test.mjs` (7) und `nextCalendarDay.test.mjs` (6) in lokal rekonstruiertem Node-v22.16.0-Testverzeichnis. Die restlichen statischen Wiring-Tests sind **NOT_RUN**. Keine Expo-/SQLite-/Geräteabnahme. Abnahmeplan aktualisiert (Commit `1bf7f2b`).
- Nur Entwicklungsbranch; kein Merge, kein Cloud-Build, keine Veröffentlichung.

### V73 – Datumsvalidierung für Sprache und manuelle Buchung vereinheitlicht (21.11.2026)
- `mobile/src/voiceBookingConfirmation.mjs` nutzt `validBookingDate` aus `bookingDate.mjs`, damit Sprachbestätigung und Buchungsformular dieselben Grenzen (1900–2100, reale Monatslängen) prüfen (Commit `4efb3e3`). `mobile/src/voiceBookingConfirmation.test.mjs` um Grenzfallprüfungen ergänzt (Commit `b831125`). **Tests NOT_RUN**, Expo-/SQLite-/Geräte-E2E offen.
- Abnahmeplan aktualisiert (Commit `85ba5b6`). Nur Entwicklungsbranch, kein Merge, kein Cloud-Build, keine Veröffentlichung.

### V74 – Monatsbetrag gegen veraltete Berichte anderer Haushalte abgesichert (21.11.2026)
- `mobile/App.js`: `reportGenerationRef` verwirft verspätete ältere Berichtsanfragen; Berichte erhalten `householdId`, beim Haushaltswechsel werden Bericht und Generation zurückgesetzt. Die Sprachsumme erscheint nur bei passendem Haushalt und passendem Zeitraum (Commit `e7326d3`).
- `mobile/scripts/voiceQueryWiring.test.mjs` mit statischer Regression für Haushaltszuordnung und Generation (Commit `8871ed9`); **Tests NOT_RUN**, Expo-/SQLite-Geräteabnahme offen. Abnahmeplan aktualisiert (Commit `10e4552`). Andere Daten aus `refresh()` sind nicht gegen dieselbe Race Condition abgesichert.
- Nur Entwicklungsbranch; kein Merge, kein Cloud-Build, keine Veröffentlichung.

### V75 – Alle zentralen Haushalts-Refresh-Daten gegen veraltete Antworten geschützt (21.11.2026)
- `mobile/App.js` schützt mit `updateIfCurrent` und bestehender `reportGenerationRef` jetzt alle **18 Setter** in `refresh()` vor verspäteten Ergebnissen früherer Haushalts-/Zeitraumabfragen; veraltete Fehlermeldungen werden nicht mehr angezeigt (Commit `b3054b2`).
- Drei statische Tests in `mobile/scripts/refreshRaceWiring.test.mjs` (Commit `d324523`), npm-Befehl `test:refresh-race` (Commit `39f40bb`). Direkt anhand GitHub-Quellcode geprüft: **18/18** Setter geschützt, 0 ungeschützte. **Node-Tests NOT_RUN**, Expo-/SQLite-/Geräte-E2E offen. Unabhängige Datenladewege außerhalb `refresh()` nicht automatisch abgedeckt. Abnahmeplan Commit `03e90a3`.
- Nur Entwicklungsbranch, kein Merge, kein Cloud-Build, keine Veröffentlichung.

### V76 – Veraltete Fehlermeldungen bei Geschäftssuche unterdrückt (21.11.2026)
- `mobile/App.js`: `live`-Guard der asynchronen Geschäftssuche schützt jetzt auch `catch`, damit alte Suchfehler nicht bei neuer Suche angezeigt werden (Commit `fe00c11`).
- Zwei statische Tests `mobile/scripts/merchantLookupWiring.test.mjs` (Commit `c413c85`), Befehl `npm run test:merchant-lookup` (Commit `f51a819`). **Node-Tests NOT_RUN**, Expo-/Geräte-E2E offen. Abnahmeplan aktualisiert (Commit `93ff0b9`).
- Nur Entwicklungsbranch; kein Merge, kein Cloud-Build, keine Veröffentlichung.

### V77 – Finanzdaten des alten Haushalts beim Wechsel sofort zurücksetzen (21.11.2026)
- `mobile/App.js`: `changeHousehold` setzt vor `setHousehold(next)` 18 zentrale Finanzdatenzustände und zusätzlich Sprach-Metrik, gemeinsamen Buchungsvorschlag und Dokumentvorschau zurück. Verhindert, dass Finanzdaten des vorigen Haushalts während des Ladens sichtbar bleiben (Commit `fa3df4f`).
- Statische Regressionstests in `refreshRaceWiring.test.mjs` und `voiceQueryWiring.test.mjs` aktualisiert (Commits `45f10fb`, `ed4b3ac`). **Tests NOT_RUN**; Expo-/Geräte-E2E offen. Weitere formularspezifische Zustände separat prüfen. Abnahmeplan Commit `55f66f5`.
- Nur Entwicklungsbranch, kein Merge, kein Cloud-Build, keine Veröffentlichung.

### V78 – Haushaltswechsel setzt auch konto- und haushaltsgebundene Entwürfe zurück (21.11.2026)
- `mobile/App.js`: vor `setHousehold(next)` zusätzlich 22 Reset-Anweisungen für Buchungsformular, Kontozuordnung, Umbuchung, Sparziel- und Dokumentauswahl, Bearbeitungszustände, Operationsschlüssel und Navigation zur neutralen Übersicht (Commit `063c46c`). Bereits laufende DB-Schreibvorgänge werden dadurch nicht abgebrochen.
- `refreshRaceWiring.test.mjs` um Regression für diese 22 Anweisungen erweitert (Commit `02833c4`). In `voiceQueryWiring.test.mjs` veraltete direkte `setReport`-Annahme an `updateIfCurrent(setReport,...)` angepasst (Commit `0b09b34`). **Node-Tests NOT_RUN**, Expo-/SQLite-/Geräte-E2E offen. Abnahmeplan Commit `15e75b9`.
- Nur Entwicklungsbranch; kein Merge, kein Cloud-Build, keine Veröffentlichung.

### V79 – Haushaltswechsel während Buchung/Umbuchung blockiert (21.11.2026)
- `mobile/App.js`: `changeHousehold` prüft vor allen Resets, ob `entrySavingRef` oder `transferSavingRef` aktiv sind, und blockiert dann den Wechsel mit Hinweis. Auswahl des bereits aktiven Haushalts ist No-op (Commit `e3e19e6`).
- Statischer Regressionstest in `refreshRaceWiring.test.mjs` (Commit `cf36034`), Abnahmeplan Commit `30f1ca0`. **Node-Tests NOT_RUN**, Expo-/SQLite-/Geräte-E2E offen. Weitere asynchrone Schreibvorgänge sind von diesem Guard noch nicht erfasst.
- Nur Entwicklungsbranch; kein Merge, kein Cloud-Build, keine Veröffentlichung.

### V80 – Haushaltswechsel auch während Konto-/Fixkosten-/Budget-/Sparzielschreibvorgängen blockiert (21.11.2026)
- `mobile/App.js`: neuer `otherFinancialWritesRef` zählt laufende Operationen in `saveAccount`, `saveCost`, `saveBudget`, `saveSavingsGoal`, `saveSavingsDeposit`; `finally` gibt den Guard frei. `changeHousehold` blockiert auch bei diesen laufenden Vorgängen (Commit `c217baa`).
- Statische Tests `refreshRaceWiring.test.mjs` erweitert und korrigiert (Commits `689a6cf`, `ee37067`). **Node-Tests NOT_RUN**, Expo-/SQLite-/Geräte-E2E offen. Weitere asynchrone Schreibpfade, etwa Darlehen, Dokumente und Stornierungen, separat absichern. Abnahmeplan Commit `fe80ce3`.
- Nur Entwicklungsbranch; kein Merge, kein Cloud-Build, keine Veröffentlichung.

### V81 – Haushaltswechsel-Sperre für Darlehen, gemeinsame Planung und Dokumentimport (21.11.2026)
- `mobile/App.js`: drei weitere Finanzschreibvorgänge `saveLoan`, `saveJointAmounts`, `saveJointCategory` verwenden den Zähler `otherFinancialWritesRef`; `changeHousehold` blockiert jetzt zusätzlich bei laufendem `documentImportBusyRef` (Commit `33a59be`).
- `refreshRaceWiring.test.mjs` um statische Prüfung erweitert (Commit `ce72cb1`), Abnahmeplan Commit `7280e98`. **Node-Tests NOT_RUN**, Expo-/SQLite-/Geräte-E2E offen. Weitere asynchrone Schreibpfade, insbesondere Stornierung/Löschen/Wiederherstellung, separat prüfen.
- Nur Entwicklungsbranch; kein Merge, kein Cloud-Build, keine Veröffentlichung.

### V82 – Haushaltswechsel-Sperre für Finanzstornierungen und Rücknahmen (21.11.2026)
- `mobile/App.js`: bestätigte Buchungsstornierung, Umbuchungsrücknahme und Sparziel-Einzahlungsrücknahme verwenden `otherFinancialWritesRef` mit `finally`-Freigabe nach `refresh` (Commit `5fc73f8`).
- `refreshRaceWiring.test.mjs` um statische Prüfungen dieser drei Callback-Pfade erweitert (Commit `6e4e6fa`); Abnahmeplan Commit `00c5c7e`. **Node-Tests NOT_RUN**, Expo-/SQLite-/Geräte-E2E offen. Nächste Priorität: vor Haushaltswechsel geöffnete Bestätigungsdialoge und Dokument-Lösch-/Wiederherstellungsoperationen prüfen.
- Nur Entwicklungsbranch; kein Merge, kein Cloud-Build, keine Veröffentlichung.

### V83 – Stornierungsdialoge nach Haushaltswechsel ungültig (21.11.2026)
- `mobile/App.js`: die drei Bestätigungsdialoge für Buchungsstornierung, Umbuchungsrücknahme und Sparziel-Einzahlungsrücknahme speichern beim Öffnen Haushalts-ID und `reportGenerationRef.current`; beim Bestätigen wird eine zwischenzeitlich geänderte Generation erkannt und der Vorgang ohne DB-Schreibzugriff abgebrochen (Commit `bfef527`).
- `refreshRaceWiring.test.mjs` um statische Prüfung erweitert (Commit `9de164b`); Abnahmeplan Commit `8b8d9a6`. **Node-Tests NOT_RUN**, Expo-/SQLite-/Geräte-E2E offen. Nächste Priorität: andere Bestätigungsdialoge, Dokument-Lösch-/Wiederherstellungsvorgänge und tatsächlich laufende Gerätetests.
- Nur Entwicklungsbranch; kein Merge, kein Cloud-Build, keine Veröffentlichung.

### V84 – Dokumententfernung und -wiederherstellung haushaltsgebunden (21.11.2026)
- `mobile/App.js`: Entfernen/Wiederherstellen lokaler Dokumente prüfen vor Schreibstart die beim Dialogöffnen erfasste Haushaltsgeneration, verwenden die erfasste Haushalts-ID und halten `otherFinancialWritesRef` bis zum Abschluss (Commit `a2fd9d1`).
- `refreshRaceWiring.test.mjs` um zwei statische Regressionstests erweitert (Commit `edeebad`), Abnahmeplan Commit `e762636`. **Node-Tests NOT_RUN**, Expo-/SQLite-/Geräte-E2E offen. Nächste Priorität: während Haushaltswechsel laufende Datei-/Kamera-Picker und weitere asynchrone Dialoge prüfen.
- Nur Entwicklungsbranch; kein Merge, kein Cloud-Build, keine Veröffentlichung.

### V85 – Verspätete Kamera-/Dateipicker-Ergebnisse nach Haushaltswechsel ignorieren (21.11.2026)
- `mobile/App.js`: `chooseDocument` und `chooseEntryReceipt` speichern die Haushaltsgeneration vor dem Picker und verwerfen verspätete Ergebnisse oder Fehlermeldungen, falls die Generation nicht mehr gilt (Commit `226267b`).
- `refreshRaceWiring.test.mjs` um statische Prüfung beider Picker erweitert (Commit `68ce635`), Abnahmeplan Commit `a01838c`. **Node-Tests NOT_RUN**, Expo-/SQLite-/Geräte-E2E offen. Nächste Priorität: lokale Node-Tests tatsächlich ausführen und weitere asynchrone Haushaltswechselpfade prüfen.
- Nur Entwicklungsbranch; kein Merge, kein Cloud-Build, keine Veröffentlichung.

### V86 – Demo-Erfolgsmeldung bei blockiertem Haushaltswechsel verhindern (21.11.2026)
- `mobile/App.js`: `changeHousehold` liefert explizit Erfolg/Blockade; `startDemo` meldet Erfolg nur bei angenommenem Wechsel (Commit `3c8b72e`).
- `refreshRaceWiring.test.mjs` um statische Demo-Regression erweitert (Commit `a7e171a`); Abnahmeplan Commit `ab8e785`. Direkte GitHub-Quellcodeprüfung von 13 früheren Guard-Pfaden erfolgreich. **Node-Tests NOT_RUN**, Expo-/SQLite-/Geräte-E2E offen. Nächste Priorität: echte Testausführung, insbesondere Testskript gegen aktuellen `App.js` prüfen.
- Nur Entwicklungsbranch; kein Merge, kein Cloud-Build, keine Veröffentlichung.

### V87 – Refresh-Race-Regressionen im isolierten V8-Harness ausgeführt (21.11.2026)
- `mobile/scripts/refreshRaceWiring.test.mjs`: eine veraltete Callback-Assertion an die zwischenzeitlich hinzugefügte Dialog-Generationsprüfung angepasst (Commit `edf5636`).
- Gegen die aktuelle GitHub-`mobile/App.js` wurden alle **14 Test-Callbacks** der Testdatei in einem isolierten JavaScript-V8-Harness ausgeführt: **14 bestanden, 0 fehlgeschlagen**. Dies ist **kein regulärer Node-Testlauf**, keine Expo-/SQLite-/Geräteabnahme. Abnahmeplan Commit `eb954e3`.
- Nur Entwicklungsbranch; kein Merge, kein Cloud-Build, keine Veröffentlichung.

### V88 – Gemeinsame Budgetlöschung und Haushaltsoptionen sperren Wechsel (21.11.2026)
- `mobile/App.js`: `removeJointCategory`, `toggleModule`, `changeDetail` mit `otherFinancialWritesRef` abgesichert (Commit `a23107e`).
- `refreshRaceWiring.test.mjs` um einen Test ergänzt (Commit `15e352f`). **15/15 Test-Callbacks bestanden** gegen aktuelle GitHub-`App.js` im isolierten V8-Harness; **kein Node-Testlauf**. Abnahmeplan Commit `48fdba1`. Expo-/SQLite-/Geräte-E2E offen. Weitere ungeschützte asynchrone Pfade prüfen; regulären Node-Testlauf nachholen.
- Nur Entwicklungsbranch; kein Merge, kein Cloud-Build, keine Veröffentlichung.

### V89 – Kategorien-Schreibvorgänge gegen Haushaltswechsel abgesichert (21.11.2026)
- Ausgangspunkt: Entwicklungsbranch `plan/phase2-zentrale-speicherung-2026-11-20` bei `e69ecaf` (V88); neuer isolierter Branch `fix/household-category-write-lock-2026-11-21`. `main` zum Abgleich `9879af2`; Branches sind divergiert, kein Merge.
- `mobile/App.js`: `saveCategory` und `saveCategoryRename` erhöhen `otherFinancialWritesRef.current` vor dem ersten asynchronen SQLite-Aufruf und geben die Sperre in `finally` erst nach dem Laden der Kategorieliste frei (Code-Commit `5ee9fb9`). Die Kategorien-Tabelle ist lokal/global ohne `household_id`; die Sperre schützt trotzdem Auswahl und Formularzustände vor einem Wechsel während der Schreib-/Ladeoperation.
- `mobile/scripts/refreshRaceWiring.test.mjs`: zusätzlicher Regressionstest für beide Funktionen und die Reihenfolge der Sperre (Test-Commit `3558b77`). Damit enthält die Datei jetzt **16 Test-Callbacks**; die zusätzlichen Tests sind **NOT_RUN** als reguläre Node-Tests.
- **Direkte GitHub-Quellcodeprüfung: 2/2 PASS**, beide betroffenen Funktionen haben Sperre vor `await` sowie `finally` hinter `await listCategories()`. Dies ist ein `SOURCE_CHECK_PASS`, **kein** Node-Test, SQLite-Test, Expo-Build oder Geräte-E2E-Nachweis.
- **Ergänzte Prüfung:** Die gesamten 16 Test-Callbacks von `mobile/scripts/refreshRaceWiring.test.mjs` wurden gegen die gespeicherte GitHub-`mobile/App.js` in einem isolierten V8-Assertion-Harness ausgeführt: **16/16 PASS, 0 FAIL**. Kein regulärer Node-`--test`-Lauf, kein SQLite, Expo oder Gerät.
- **Blocker:** `git ls-remote https://github.com/cstaudy/Haushaltsapp.git HEAD` in der verfügbaren Node-22.16.0-Umgebung scheiterte mit `Could not resolve host: github.com` (DNS); kein vollständiger Originalcheckout und keine ausgeführte volle Suite. Auf einem Rechner mit Zugriff nachholen: `cd mobile && npm run test:refresh-race`, zusätzlich `npm run test:all` und echte SQLite-/Geräte-Wechseltests mit synthetischen Daten.
- Keine GitHub Actions, kein Render-Deploy, keine produktive Änderung, kein Merge oder Löschen. Nächstes Paket: übrige asynchrone Haushalts-/UI-Pfade inventarisieren und regulären Testweg herstellen.

### V90 – Geschäftsanlage und Demo-Initialisierung gegen Haushaltswechsel abgesichert (21.11.2026)
- **Ausgang:** Fortsetzung nach V89 auf `fix/household-category-write-lock-2026-11-21`; `main` unverändert. Kein Merge, Render-Deploy oder kostenpflichtiger Build.
- **Code (Commit `bb26873`):** `mobile/App.js` hält `otherFinancialWritesRef` für `addMerchant()` über SQLite-Einfügen und Nachladen. `startDemo()` blockiert bei anderen aktiven Schreibvorgängen, hält die Sperre während `ensureDemoHousehold()` (transaktionales Demo-Seeding) und Laden der Haushalte, gibt sie bei Erfolg/Fehler in `finally` frei und wechselt erst danach synchron in den Demo-Haushalt. Fehler führen nicht zum unbeabsichtigten Wechsel.
- **Verhaltenstests (Commit `0532f66`):** `mobile/scripts/householdSwitchRuntime.test.mjs` extrahiert die zwei tatsächlichen App-Funktionen und verwendet asynchrone Mock-Datenbank, verzögerte Promises und Fehlerfälle. Vier Fälle: Händler-Erfolg/Fehler, Demo-Seeding während Sperre und Fehler-/Parallelaufruf. Alle **4/4 PASS** in isolierter V8-JavaScript-Ausführung gegen GitHub-Quelltext; echte Node-Tests **NOT_RUN**.
- **Regressionssuite (Commit `2fd2426`):** `npm run test:refresh-race` umfasst jetzt die vorherige `refreshRaceWiring.test.mjs` und die neue Verhaltenstestdatei. Die bestehenden 16 Quellcode-Assertions ergaben erneut **16/16 PASS** im isolierten V8-Harness; zusammen **20/20 PASS im isolierten V8-Harness**, nicht als regulärer `node --test`-, SQLite-, Expo- oder Gerätelauf zu verstehen.
- **Blocker:** In der aktuellen Node-22.16.0-Containerumgebung scheitert `git ls-remote` an `Could not resolve host: github.com`; vollständiger privater GitHub-Checkout nicht verfügbar. Mobile Lockdatei, iOS-Bundle-ID und internes iOS-Testprofil fehlen laut Build-Inventar, sodass Native-Build/Signierung derzeit zusätzlich blockiert sind.
- **Nächste prioritär erforderliche Prüfungen:** (1) Originalcheckout + `cd mobile && npm run test:refresh-race`, `npm run test:all`, `cd backend && npm test`; (2) mobile A01–A08 und Backup/Restore B01–B06; (3) Browser C01–C04; (4) Backend/Privatsphäre D01–D06, insbesondere Zugriffsrechte und Offline-Konflikte. Alle mit synthetischen Daten und exakter SHA. Kein GitHub Actions.
- **Planungsgröße, nicht Testnachweis oder Zusage:** Bei verfügbarem Checkout, installierbaren iPhone-/Android-Testbuilds, zwei Testgeräten und lauffähigem Testbackend grob **5–10 Personentage** für die priorisierten automatisierten und A–D-E2E-Prüfungen ohne umfangreiche Fehlerkorrekturen; Native-Build-/Signing-Blocker oder neue Defekte können die Dauer deutlich verlängern. Release-/Datenschutzfreigabe erfordert mehr als diese Prüfungen.

### V91 – Offline-Node-/SQLite-/Backend-Testgrundlage erweitert (21.11.2026)
- **Neu:** `backend/sqlite-environment.test.js` mit drei Tests für temporäre synthetische SQLite-Datenbank: Cent-Beträge nach Close/Reopen, Rollback ohne Teilbuchung, Fremdschlüsselprüfung (Commits `2b86fc1`, Fix `67d6e76`). `backend/package.json` bietet `npm run test:sqlite`, `npm test` enthält den Smoke; `backend/phase2-check.cjs` enthält ihn ebenfalls (`7d8f4cb`, `a5c05fe`).
- `mobile/package.json`: `npm run test:offline-core` bündelt die vorhandenen Node-only Race-/Mock-/Wiring- und Build-/Setup-Prüfungen (Commit `9ae5182`).
- **Tatsächlich ausgeführt:** `node --test` mit lokalem synthetischem SQLite-Smoke unter Node v22.16.0. Erster Lauf 2 PASS/1 FAIL wegen Null-Prototyp der `node:sqlite`-Zeilen; Assertions korrigiert, erneuter Lauf **3 PASS/0 FAIL**. Dies ist ein isolierter Engine-Smoke, **kein Backend-HTTP-/App-SQLite-/Expo-Test**.
- **NOT_RUN:** Backend `npm test`, Mobile `test:offline-core`/`test:all` im vollständigen Originalcheckout. Checkout aus dieser Umgebung scheitert weiter an DNS `Could not resolve host: github.com`; kein Zugriff auf vollständigen privaten Arbeitsbaum. Nicht als grüne Gesamt-Suite ausgeben.
- Ausführliche Anleitung und Gates: `docs/TESTUMGEBUNG-OFFLINE-NODE-SQLITE-BACKEND.md`. Kein GitHub Actions, kein Merge nach `main`, kein Render-Deploy, keine echten Daten.

## 7. Neuer Chat: sofortiger Arbeitsauftrag (kopierbar)
> Arbeite am Gesamtprojekt `cstaudy/Haushaltsapp` weiter. Lies zuerst `docs/GESAMTENTWICKLUNGSPLAN-UND-CHAT-UEBERGABE.md` im Branch `plan/phase2-zentrale-speicherung-2026-11-20` und prüfe danach den aktuellen `main`-Stand, offene Entwicklungsbranches und das Arbeitsjournal. Setze das **erste noch offene Paket** aus P0–P5 um, dokumentiere reale Tests mit exakter SHA und schreibe das Journal nach jedem Abschnitt fort. **Keine GitHub Actions; Render nur nach meiner ausdrücklichen Freigabe; kein Merge, Deploy, produktive Migration, automatische Löschung oder Kosten ohne Zustimmung.** Unterscheide strikt implementiert, getestet und abgenommen. Starte mit P0.1/P0.2, wenn kein neuerer dokumentierter Stand vorliegt.

## 8. Referenzen
- `README.md`, `docs/ENTWICKLUNGSPLAN.md`, `docs/UEBERGABE.md` (historische Detailchronik; GitHub-Actions-Verweise sind **nicht** aktuell verbindlich).
- `docs/PHASE2-IST-INVENTUR-DATEN-SYNC.md`
- `docs/PHASE1-RENDER-BACKUP-TESTS.md`
- `docs/PHASE4-TECHNISCHES-FREIGABEGATE.md`
- `docs/PR38-ABSCHNITTE-UEBERGABE-2026-11-21.md` (nur Teilprojekt)
