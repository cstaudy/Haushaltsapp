# Phase 1 – Crash-Recovery-Browserseite mit Web Locks (20.11.2026)

## Änderung

Die isolierte Seite `public-demo/tests/backup-v4-crash-recovery-manual.html` lädt jetzt zusätzlich `backup-v4-lock.js`. Beide Recovery-Pfade (erfolgreiche Rücksetzung und Fehler-/Retry-Pfad) übergeben `lock: BackupV4Lock.create({locks:navigator.locks,name:LOCK_NAME})` an `BackupV4Recovery.recover()`.

Der Sperrname lautet ausschließlich `haushaltsapp-phase1-crash-recovery-lock-v1`. Die Testseite verwendet weiterhin nur `haushaltsapp-phase1-crash-state-v1` und `haushaltsapp-phase1-crash-journal-v1`; keine App-Datenbank oder produktive Restore-Verkabelung.

Die Web Locks API muss im Testbrowser verfügbar sein. Ohne API wird Recovery fehlersicher verweigert. Der vorbereitende, synthetische Crash-Schreibschritt wird nicht durch diese Recovery-Sperre geschützt; die Sperre wird nur beim anschließenden Recovery-Test verwendet.

## Statische Tests

`tests/backup-v4-crash-recovery-browser-page.test.cjs` wurde um die Prüfung der Modulreferenz, des isolierten Sperrnamens und der Sperrübergabe in beiden Recovery-Pfaden ergänzt. **5/5 statische Tests** im separaten JavaScript-/V8-Prüf-Harness gegen die gespeicherten GitHub-Dateien bestanden, inklusive Syntaxprüfung.

**Kein echter Node-22-Testlauf und keine echte Browser-/IndexedDB-/Zwei-Tab-Abnahme.**

## Nächste Abnahme

Die Seite mit localhost und separatem Browserprofil öffnen; Unterbrechung vorbereiten, neu laden, erfolgreiche Recovery prüfen; erneut vorbereiten und Fehler-/Retry-Pfad prüfen. Parallel den separaten Zwei-Tab-Web-Locks-Test ausführen. Erst danach über Browser-Kompatibilität, CI und Freigabe entscheiden.

Phase 1 offen; `main`/Render unverändert.

## Ergänzung: Sperre auch bei Vorbereitung und Bereinigung (20.11.2026)

Die Testseite führt jetzt auch **Unterbrechung vorbereiten** und **Testdaten löschen** vollständig innerhalb von `recoveryLock().run(async()=>{...})` aus. Somit verwenden alle Testpfade, die den isolierten State oder das Journal verändern, denselben Web-Lock-Namen. Der simulierte Crash wird weiterhin gezielt vorbereitet, aber nicht mehr ungeschützt gegen einen parallel gestarteten zweiten Test-Tab.

Der zusätzliche statische Regressionstest prüft die Sperrübergabe bei beiden Aktionen. **6/6 statische Prüfungen** im separaten JavaScript-/V8-Harness bestanden. Ein echter Browser-/IndexedDB-/Node-22-Lauf bleibt offen.

Für den vorherigen Entwicklungsstand `e4164ed86c318d8079bb22b21ec3c6b5e9b082c2` meldet GitHub Actions fehlgeschlagene Läufe: isolierte Tests `44712898741`, Projekt-Qualitätsprüfungen `44712898645`. Die abrufbaren Jobdaten zeigen `steps:null` und `logs_url:null`, sodass die Ursache weiterhin nicht belegt ist. Keine Aussage über einen konkreten Codefehler oder Runner-Ausfall möglich.
