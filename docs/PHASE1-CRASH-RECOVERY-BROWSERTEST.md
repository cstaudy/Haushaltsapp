# Phase 1 – Unterbrochene Wiederherstellung und Start-Sperre (20.11.2026)

## Neu vorbereitet

Die isolierte Browser-Testseite `public-demo/tests/backup-v4-crash-recovery-manual.html` nutzt die **bestehenden** Module `backup-v4-journal.js`, `backup-v4-recovery.js` und `backup-v4-startup-gate.js`. Sie öffnet ausschließlich zwei neue Testdatenbanken (`haushaltsapp-phase1-crash-state-v1` und `haushaltsapp-phase1-crash-journal-v1`) mit fiktiven Werten.

Prüfszenario: drei ursprüngliche Datenbereiche speichern, Snapshot-Journal anlegen, **nur** den Foto-Testwert verändern, Seite neu laden, die anfängliche Start-Sperre prüfen, Recovery starten, Originalzustände aller drei Bereiche und die Löschung des Journals prüfen. Ein separater Cleanup-Schritt setzt nur Testdaten zurück.

Die statische Node-Testdatei `tests/backup-v4-crash-recovery-browser-page.test.cjs` prüft isolierte Datenbanknamen, Modulverweise, JavaScript-Syntax, Testschaltflächen und Recovery-/Gate-Aufrufe. Die Skriptsyntax und wesentliche Prüfbedingungen wurden zusätzlich separat kontrolliert.

## Manuelle Durchführung

Im vollständigen Entwicklungscheckout: `python3 -m http.server 8765`; anschließend `http://localhost:8765/public-demo/tests/backup-v4-crash-recovery-manual.html` im isolierten Browser-Testprofil öffnen.

Schritte: (1) Unterbrechung simulieren, (2) Seite neu laden, (3) Start-Sperre und Recovery prüfen, (4) Testdaten löschen. Browser-Version, Screenshots und tatsächliche Resultate protokollieren.

## Aussagegrenzen

**Dies ist eine simulierte Unterbrechung zwischen zwei vollständig abgeschlossenen IndexedDB-Transaktionen, kein erzwungener Prozessabsturz und keine reale Browser-Testausführung.** Es wird ein fiktiver Testzustand statt der echten App-Adapter verwendet. Keine Aussage zu Stromausfall, Durability/fsync, Multi-Tab, Quota, iPhone-Safari, Binär-Staging-Recovery oder produktiver App-Integration. Ein vollständiger Node-/CI-Lauf ist nicht bestätigt; die zuvor abgefragten Workflows meldeten `failure` ohne abrufbare Logs.

`main`/Render unverändert. Phase 1 offen, Phase 2 gesperrt.

## Erweiterung: fehlgeschlagener Rollback und sicherer Retry (20.11.2026)

Die isolierte Browserseite enthält jetzt zusätzlich die Schaltfläche **„Fehlgeschlagene Rücksetzung prüfen“**. Sie injiziert einen einmaligen Schreibfehler in den synthetischen Foto-Adapter. Die erste Rücksetzung muss fehlschlagen; das Recovery-Journal muss erhalten bleiben und die Start-Sperre muss Schreibzugriffe weiterhin verweigern. Ein zweiter `gate.start()`-Aufruf muss nach Wegfall des simulierten Fehlers die Originaldaten aller drei Testbereiche wiederherstellen und das Journal löschen.

**Wichtig für die Bedienung:** Nach „Unterbrechung simulieren“ und Reload entweder den Erfolgsweg (Schritt 3) **oder** den Fehler-/Retry-Weg (Schritt 4) ausführen. Für den anderen Weg zuerst erneut die Unterbrechung vorbereiten.

Die Browser-Testdatei `tests/backup-v4-crash-recovery-browser-page.test.cjs` enthält jetzt vier statische Prüfungen. Diese vier Tests wurden gegen die gespeicherte GitHub-HTML-Version mit einem JavaScript-/V8-Harness ausgeführt (4/4 bestanden); die Inline-JavaScript-Syntax wurde ebenfalls geprüft. **Kein echter Browser-, IndexedDB-, Node-22- oder CI-Testnachweis.**
