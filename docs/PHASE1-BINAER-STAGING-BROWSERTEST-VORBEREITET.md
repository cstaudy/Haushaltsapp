# Phase 1 – Echter IndexedDB-Browsertest vorbereitet (20.11.2026)

## Änderung

Auf dem separaten Entwicklungszweig `test/phase1-binary-staging-browser-check-2026-11-20` wurde `public-demo/tests/backup-v4-binary-staging-manual.html` angelegt. Die Seite lädt die bereits vorhandenen Manifest-, IndexedDB-Store- und Staging-Module aus GitHub.

Sie nutzt **nur** die eigene Datenbank `haushaltsapp-phase1-binary-staging-browser-test-v1` mit einer synthetischen Staging-ID. Sie kann zwei fiktive Blobs mit Dokumentmetadaten schreiben, die Seite neu laden, Dateien samt SHA-256 erneut lesen, einen Fotodatensatz gezielt verändern und danach kontrollieren, dass `load()` und `clear()` die Änderung zurückweisen. `discard()` wird **ausschließlich in diesem isolierten Test** für das Zurücksetzen verwendet.

`tests/backup-v4-binary-staging-browser-page.test.cjs` ergänzt statische Prüfungen für getrennte Datenbank, Skript-Syntax, Modul-Verweise und vorhandene Testschritte. Die Datei wird vom bestehenden isolierten `tests/backup-v4-*.test.cjs`-Workflow erfasst.

## Durchführung auf einem Testrechner

Im Repository-Wurzelverzeichnis einen lokalen HTTP-Server starten, z. B. `python3 -m http.server 8765`; danach `http://localhost:8765/public-demo/tests/backup-v4-binary-staging-manual.html` in einem separaten Browser-Testprofil öffnen.

Reihenfolge: **Speichern → Seite neu laden → Nach Neustart prüfen → Datei manipulieren und Schutz prüfen → Nur Testdaten löschen**. Ergebnis und Browser/Version samt Fehlern dokumentieren. Für Transaktions-/Quota-/Mehrtab-/Crash- und iPhone-Prüfungen sind weitere Tests nötig.

## Aussagegrenzen und Freigabe

**Die HTML-Seite ist ein vorbereiteter manueller Browsertest, noch kein Nachweis einer echten Browser-Ausführung.** Statische Node-Prüfungen ersetzen keine reale IndexedDB-Abnahme, und der lokale 51/51-Lauf aus dem vorigen Bericht ist kein vollständiger CI-Nachweis. Es wurden keine realen Haushaltsdaten angefasst; `main` und Render bleiben unverändert. Phase 1 bleibt offen und Phase 2 gesperrt.
