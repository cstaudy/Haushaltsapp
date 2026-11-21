# Reproduzierbare Offline-Tests: Node, SQLite, Backend
Stand: 21.11.2026 · Branch: `fix/household-category-write-lock-2026-11-21` · nur synthetische Daten

## Voraussetzungen und Sicherheitsgrenzen
- Node.js >=22 (lokal beobachtet: v22.16.0), npm (lokal: 10.9.2). `node:sqlite` ist in Node 22 experimentell. Kein GitHub Actions, keine Netzwerk-/Render-/Produktionsfreigabe.
- Vollständigen Branch auschecken, Commit-SHA mit `git rev-parse HEAD` notieren. Die Tests benötigen für die reinen Node-/Backend-Bereiche keine Expo-Paketinstallation.
- **Nicht** gegen eine vorhandene produktive `DB_PATH` testen. `backend/phase2-check.cjs` entfernt geerbte `DB_PATH`- und Pilot-Variablen für die Backend-Tests. Für einzelne Testaufrufe Shell-Umgebung prüfen.
- Alle DB-Fixtures müssen eigene temporäre Verzeichnisse verwenden und im `finally` aufräumen. Keine echten Finanzdaten.

## Reihenfolge auf einem Rechner mit GitHub-Checkout
```sh
node --version
npm --version
git rev-parse HEAD
cd backend
npm run test:sqlite
npm test
cd ../mobile
npm run test:offline-core
npm run test:all
```
- `backend npm run test:sqlite`: drei SQLite-Engine-Smokes (Persistenz nach Reopen, Rollback, Foreign Keys).
- `backend npm test`: zehn vorhandene Backend-HTTP-/SQLite-Testdateien plus neuer SQLite-Smoke.
- `mobile npm run test:offline-core`: Race-/Mock-/Wiring-Tests und Build-/Setup-Vorchecks mit Node-Bordmitteln, keine Expo-App.
- `mobile npm run test:all`: ruft `backend/phase2-check.cjs` auf; prüft vorhandene Dateien, bereinigt geerbte Pilot-/DB-Umgebungsvariablen und startet Backend- sowie Mobile-Vertragstests.
- Nach jedem Kommando Exit-Code, Node-Version, SHA und TAP-Ausgabe dokumentieren. Ein grüner Node-Lauf ist **keine** Expo-/SQLite-Geräteabnahme und ersetzt keine Backup-/Restore-E2E.

## Tatsächlich ausgeführte Tests und Blocker
- **Node v22.16.0, isolierte lokale Testkopie:** `node --test sqlite-environment.test.js` zunächst **2 PASS / 1 FAIL**. Ursache: `node:sqlite` liefert Zeilenobjekte mit Null-Prototyp; der Test verglich fälschlich den Prototyp. Der Test wurde auf feldweise Assertions korrigiert (GitHub-Commit `67d6e76`).
- **Nach Korrektur tatsächlich erneut ausgeführt:** **3/3 PASS, 0 FAIL** (Node v22.16.0, lokale Kopie des identischen Testverhaltens). Prüft ausschließlich SQLite-Engine-Verhalten mit synthetischen Tabellen, **nicht** das App-Datenbankschema oder die Backend-HTTP-Routen.
- **Checkout-Blocker:** `git ls-remote https://github.com/cstaudy/Haushaltsapp.git HEAD` → `Could not resolve host: github.com`. Daher **keine** reguläre `npm test`-Ausführung im vollständigen Originalcheckout; Backend-HTTP-Suite, Mobile-Originalsuite und echte Expo-SQLite-Integration bleiben **NOT_RUN**.
- Die früheren **20/20 isolierten V8-Prüfungen** betreffen UI-Race-Quellcode und Mock-Funktionen, nicht die originale Node-Suite.
- Native Builds bleiben durch fehlende mobile Lockdatei sowie iOS-Bundle-ID/geeignetes internes Testprofil blockiert; Paketinstallation nicht als bestanden markieren.

## Abnahme-Gates
1. **P0 Node:** `backend npm test`, `mobile npm run test:offline-core` und `mobile npm run test:all` im vollständigen Checkout mit Exit 0 und protokollierter SHA.
2. **P0 SQLite:** Engine-Smokes bestanden; danach App-Schema/SQLite-Integration mit synthetischen Haushalten, Schreibsperren, Rollback, Reopen, Restore.
3. **P0 Sicherheit:** Backend-Isolation, Rechteentzug, Idempotenz und konkurrierende Änderungen mit echten HTTP-Tests.
4. **P0 Gerät:** Testbuild auf iOS/Android, A01–A08 und B01–B06 aus `docs/E2E-ABNAHME-TESTPROTOKOLL.md`. Erst dann Geräte-/Datenfreigabe erwägen.

## Reproduzierbares Fehlerprotokoll
Pro Lauf: Datum, Commit-SHA, `node --version`, Befehl, Exit-Code, PASS/FAIL/SKIP, relevante Fehlermeldung, Testumgebung (Originalcheckout vs. lokale Rekonstruktion), Folgecommit und Retest. Keine Geheimnisse oder echten Datensätze in Logs.
