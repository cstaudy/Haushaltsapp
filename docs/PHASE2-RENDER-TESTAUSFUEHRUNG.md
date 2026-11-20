# Phase 2 – isolierte Testausführung auf Render

Stand: 20.11.2026. **Testausführung noch offen; keine Deployment-Freigabe für die produktive App.**

## Warum der vorhandene Render-Testdienst nicht genügt

Der bestehende statische Testdienst `haushaltsplaner-phase1-test` (Service `srv-dc01tnks728c73c987i0`) ist an `test/phase1-binary-staging-browser-check-2026-11-20` gebunden; Auto-Deploy ist deaktiviert. Der neue Test `backend/phase2-snapshot-contract.test.js` liegt dagegen auf `plan/phase2-zentrale-speicherung-2026-11-20`. Ein unveränderter manueller Deploy des Testdiensts würde nur den alten Branch prüfen.

Der Hauptdienst `haushaltsplaner-vorschau` (Service `srv-dbtpi98n74is73efudl0`) folgt `main`. **Nicht für Phase-2-Experimente umkonfigurieren.**

## Testbefehl

Im Repository auf dem Phase-2-Branch mit Node >= 22:

```sh
cd backend
npm test
```

Das Skript enthält die bestehenden Backend-Tests und den neuen `phase2-snapshot-contract.test.js`. Der neue Test startet einen HTTP-Server auf `127.0.0.1` mit zufälligem Port und setzt `DB_PATH` auf eine temporäre SQLite-Datei. Keine produktive Datenbank, kein Postgres, keine Secrets erforderlich.

## Sichere Render-Optionen – Entscheidung erforderlich

1. **Bevorzugt:** bestehenden isolierten Testdienst nach expliziter Freigabe vorübergehend auf den Phase-2-Branch umstellen, den Build-Befehl um `cd backend && npm test` erweitern, Build prüfen und danach Branch/Build-Konfiguration wiederherstellen. Diese Service-Einstellungen können mit den derzeit verfügbaren Render-Connector-Aktionen nicht umgestellt werden; im Dashboard ist eine manuelle Änderung nötig.
2. Alternativ ein separater temporärer Render-Testdienst mit deaktiviertem Auto-Deploy und `cd backend && npm test` als Build-Check, **nur nach Freigabe etwaiger Kosten**.
3. Als Vorprüfung lokal `cd backend && npm test` ausführen. Ein lokaler PASS ersetzt die gewünschte Render-Verifikation nicht.

## Abnahmekriterien

- Node >= 22.
- `npm test` vollständig erfolgreich, insbesondere `read-only sync contract isolates two households, redacts private details, and preserves versions`.
- Keine Verbindung zu einer produktiven DB, keine echten Benutzerkonten oder Daten.
- Testergebnis, Commit-SHA, Render-Deploy-ID und Zeitstempel in `docs/UEBERGABE.md` dokumentiert.
- Phase-2-PR #38 bleibt Entwurf, bis Architektur und Integration gesondert abgenommen sind.

## Aktueller Status

Test implementiert und im Backend-Testskript eingetragen; **kein Testlauf bestätigt**. Der bisherige Phase-1-Render-PASS ist kein Nachweis für den neuen Phase-2-Test.

## GitHub Actions – tatsächlich gestartete Tests (20.11.2026)

Das Repository enthält bereits `.github/workflows/backend-tests.yml`: bei Pull Requests mit `backend/**`-Änderungen wird Node 22 eingerichtet und `cd backend && npm test` ausgeführt. Damit ist eine zusätzliche Render-Umstellung **für die erste Testausführung nicht erforderlich**.

Für Commit `3b878e5e0b404795d9eaf7da9bcbd23100e0c3f7` wurden die GitHub-Actions-Runs gestartet und abgeschlossen:

- [Backend-Tests, Run 44733384891](https://github.com/cstaudy/Haushaltsapp/actions/runs/44733384891): `failure`.
- [Project quality checks, Run 44733384841](https://github.com/cstaudy/Haushaltsapp/actions/runs/44733384841): `failure` (Jobs `backend` und `pwa`).

Der GitHub-Connector konnte die Job-Logs nicht liefern (`BlobNotFound`/404), und die Schrittzusammenfassungen waren leer. **Ursache ungeklärt, Tests nicht bestanden/freigegeben.** Nächster Schritt: Run-Seiten im GitHub-Webinterface öffnen, Fehlerursache feststellen und korrigieren. Keine Render-Konfigurationsänderung erforderlich, bevor CI-Diagnose abgeschlossen ist.
