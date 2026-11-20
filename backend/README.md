# Haushaltsapp Entwicklungsbackend

Node.js 22+ (eingebaute `node:sqlite`-Datenbank, keine zusätzlichen npm-Abhängigkeiten).

## Phase-2-Tests ohne GitHub Actions

Mit vollständigem Checkout und Node.js 22+ vom Repository-Stammverzeichnis aus:

```bash
node backend/phase2-check.cjs
```

Der Starter führt alle zehn Backend-HTTP-/SQLite-Tests und dreizehn mobile Phase-2-/Phase-3-Node-Vertragstestdateien aus, ohne GitHub Actions, zusätzliche npm-Pakete oder Produktivzugriff. Jeder Backend-Test verwendet eine eigene temporäre SQLite-Datei. Ein Exitcode ungleich 0 bedeutet, dass die Prüfung **nicht bestanden** ist. Die Geräteabnahme und Sicherheitsfreigabe bleiben separat nötig.

Siehe `docs/PHASE2-ABSCHLUSS-PHASE3-START.md` für Freigabegates und den priorisierten Phase-3-Startplan.

## Lokal starten

```bash
cd backend
npm test
npm start
```

Standard: `http://127.0.0.1:8787`; Test-Endpunkt `GET /health`.

Für einen lokalen iPhone-Test im selben WLAN:
```bash
DEV_HOST=0.0.0.0 npm start
```

Auf Windows PowerShell stattdessen:
```powershell
$env:DEV_HOST="0.0.0.0"
npm start
```

Dann die LAN-IP des Rechners in `mobile/.env` als `EXPO_PUBLIC_API_URL=http://DEINE-LAN-IP:8787` eintragen.

## API (Entwicklungsstand)

- `POST /auth/register` / `POST /auth/login` / `POST /auth/logout`
- `GET /me`
- `GET /households`, `POST /households`
- `POST /households/:id/invitations` (method: `code` oder `email`)
- `POST /invitations/preview`, `POST /invitations/accept`
- `POST /households/:id/invitations/:id/revoke`
- `GET /households/:id/members`, `POST /households/:id/leave`
- `GET/POST /personal-entries`, `DELETE /personal-entries/:id` (nur Eigentümer)
- `GET/POST /households/:id/entries`, `DELETE /households/:id/entries/:entryId` (Autor oder Haushaltsadministrator)

Mit Ausnahme von Registrierung und Login benötigen Endpunkte `Authorization: Bearer <token>`.

**Datenschutzmodell:** Bei `private_shared_funds` erhalten andere Mitglieder nur `id`, `amount_cents` und `booked_on`. Persönliche Buchungen sind nur für ihren Eigentümer abrufbar. Einladungscodes sind einmalig und laufen ab.

## Sicherheitsgrenzen

Nur für Entwicklung mit Testdaten! Das Backend gibt Einladungscodes direkt an den Ersteller zurück, versendet keine E-Mails, hat keinen HTTPS-Terminator, keine Kontoverifikation, kein Backup-/Export-/Löschkonzept und keine vollständige Produktionshärtung. Niemals unverändert öffentlich bereitstellen.

## Aktuelle Zugriffstests

Die Integrationstests prüfen insbesondere: fremde persönliche Buchungen sind nicht lesbar oder löschbar; Nichtmitglieder dürfen keine Haushaltsbuchungen lesen oder löschen; Mitglieder sehen bei privaten Buchungen aus gemeinsamen Mitteln nur Betrag und Datum; normale Mitglieder dürfen fremde Haushaltsbuchungen nicht löschen. Die Tests werden über `npm test` ausgeführt.

## Wiederholsichere Buchungen

`POST /personal-entries` und `POST /households/:id/entries` akzeptieren optional `request_id` (16–100 Zeichen, Buchstaben, Ziffern, `_`, `-`). Der Client erzeugt pro Buchung eine zufällige UUID und verwendet bei Netzwerk-Wiederholungen dieselbe Kennung. Eine identische Wiederholung liefert HTTP 200 mit `{id,duplicate:true}`; die erste Speicherung HTTP 201 mit `{id}`. Wird derselbe Schlüssel für abweichende Daten oder einen anderen Bereich verwendet, antwortet der Server mit HTTP 409. Die Schlüssel sind pro Benutzer getrennt und werden in SQLite dauerhaft gespeichert. Die Schlüssel sind keine Berechtigungsnachweise; alle normalen Zugriffsprüfungen gelten weiterhin.

### Änderungen bestehender Buchungen (Entwicklung)

`PATCH /personal-entries/:id` erlaubt dem Eigentümer die Änderung einzelner Felder `amount_cents`, `booked_on`, `merchant` und `category`. `PATCH /households/:hid/entries/:id` erlaubt dem Autor oder einer berechtigten Haushaltsverwaltung die Änderung von `amount_cents`, `booked_on`, `visibility`, `merchant`, `category` und `notes`. Bei einer fremden Buchung mit `private_shared_funds` dürfen Administratoren ausschließlich Betrag und Datum ändern, nicht die vertraulichen Details oder die Sichtbarkeit. Betrag und Datum werden serverseitig geprüft. Diese Änderungen benötigen aktuell eine Verbindung; eine Offline-Änderungswarteschlange fehlt. Für PATCH stehen `expected_version` und optional `request_id` zur Versions-/Wiederholungsprüfung bereit. Für wiederholsicheres Löschen gibt es `POST /personal-entries/:id/delete` und `POST /households/:hid/entries/:id/delete` mit `expected_version` und `request_id`. Die bisherigen einfachen DELETE-Endpunkte bestehen daneben weiterhin.

## Browser-PWA-Anbindung (vorbereitet, noch nicht freigegeben)

Für einen **einzelnen explizit erlaubten Browser-Ursprung** kann optional `PILOT_WEB_ORIGIN=https://DEINE-TEST-DOMAIN` gesetzt werden. Nur exakt dieser HTTPS-Ursprung erhält CORS-Antwortheader. Für lokale Tests sind `http://localhost:PORT` oder `http://127.0.0.1:PORT` zulässig. Ohne diese Variable werden Browser-Anfragen mit `Origin` abgewiesen. Vorab-Anfragen (`OPTIONS`) erlauben nur `GET`, `POST`, `PATCH`, `DELETE` und die Header `Authorization`, `Content-Type`.

**Wichtig:** CORS ist **kein Authentifizierungs- oder Datenschutzmechanismus**. Skripte außerhalb eines Browsers können weiterhin direkte HTTP-Anfragen senden; die API muss jeden Zugriff authentifizieren und autorisieren. Ein erlaubter Ursprung allein rechtfertigt **keine** öffentliche Serverfreigabe. Für ein Netzwerk-Binding gelten weiterhin `PILOT_ALLOWED_EMAILS`, getrennte `PILOT_SETUP_CODES` und `PILOT_BEHIND_HTTPS_PROXY=1`; HTTPS-Proxy, Secrets, Backups und Sicherheitsabnahme sind zusätzlich erforderlich. **Keine echten Finanzdaten.**

Der Test `backend/browser-origin.test.js` prüft zulässige und abgewiesene Browser-Ursprünge sowie Preflight-Anfragen; `npm test` führt ihn zusammen mit den bisherigen Tests aus. Ein erfolgreicher CI-Lauf muss gesondert bestätigt werden.

## Testabdeckung und tatsächlicher Nachweis

`npm test` enthält den geschlossenen Zwei-Konten-Pilottest mit fremden privaten Zugriffsversuchen, gemeinsamen Berechtigungen, Versionskonflikten, idempotenten Wiederholungen und Maskierung nach Änderungen. `node scripts/check-pwa.cjs` ist **vom Repository-Stammverzeichnis** auszuführen. GitHub Actions prüft beides unter Node 22; Änderungen an `scripts/check-pwa.cjs` lösen den Workflow ebenfalls aus. Die Existenz des Workflows ist kein Nachweis für einen grünen Lauf: CI-Status und echte Zwei-iPhone-Tests sind gesondert zu verifizieren. Nur erfundene Testdaten.
