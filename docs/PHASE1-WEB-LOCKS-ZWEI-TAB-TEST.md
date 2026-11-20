# Phase 1 – Zwei-Tab-Web-Locks-Abnahme (20.11.2026)

## Ziel

Die bisherige `busy`-Sperre in `backup-v4-recovery.js` schützt nur eine JavaScript-Instanz. Für die tabübergreifende Prüfung wurde eine isolierte manuelle Browserseite erstellt: `public-demo/tests/backup-v4-web-locks-two-tabs-manual.html`.

Die Seite lädt `backup-v4-lock.js`, verwendet den separaten Sperrnamen `haushaltsapp-phase1-web-locks-two-tabs-v1` und öffnet **keine** App-Datenbank.

## Manuelle Durchführung

1. Seite über `localhost` in zwei Tabs **derselben Origin** öffnen, vorzugsweise mit eigenem Browser-Testprofil.
2. In Tab A **„Sperre halten“** drücken. Erwartet: PASS; Tab A hält die exklusive Sperre.
3. In Tab B **„Konflikt prüfen“** drücken. Erwartet: PASS; der Web-Locks-Adapter verweigert die zweite Operation mit der Meldung „durch anderen Tab gesperrt“.
4. In Tab A **„Freigeben“** drücken. Erwartet: PASS.
5. In Tab B **„Freie Sperre prüfen“** drücken. Erwartet: PASS; die Operation kann jetzt ausgeführt werden.

Die Seite prüft nur die Sperrmechanik. Sie ersetzt **keine** Integration von Web Locks in die produktive Restore-/Recovery-Koordination und **keinen** vollständigen Multi-Tab-Crash-Test.

## Automatische Vorprüfung

`tests/backup-v4-web-locks-two-tabs-browser-page.test.cjs` enthält drei statische Tests: getrennte Sperrkennung und Modulladen, vier Bedienelemente samt Konflikt-/Freigabeprüfungen, gültige Inline-JavaScript-Syntax. **3/3** im separaten JavaScript-/V8-Prüf-Harness gegen die gespeicherte GitHub-Version bestanden. Kein echter Node-22- oder Browser-Test.

## Freigabestatus

Echte Zwei-Tab-Browserausführung, Web-Locks-Verfügbarkeit auf Zielbrowsern, echte IndexedDB-/Crash-Tests und CI-Abnahme weiterhin offen. Phase 1 nicht freigegeben, kein Merge/Deploy.
