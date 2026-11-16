# API-Vertrag v1 – zwei Personen, ein Haushalt

Stand: 17.11.2026. **Entwicklungsvertrag, keine Produktionsfreigabe.** Quelle ist die vorhandene Node-Backend-API unter `backend/server.js`. Die Browser-Demo verwendet diese API noch **nicht**.

## Grundsätze

- Alle Geldbeträge sind **ganzzahlige Euro-Cent**, niemals Fließkommazahlen.
- Datum im Format `YYYY-MM-DD`; keine implizite Zeitzonenverschiebung.
- Persönliche Daten gehören ausschließlich der angemeldeten Person.
- Gemeinsam erfasste Einträge sind nur für Haushaltsmitglieder sichtbar.
- `private_shared_funds` ist ein Sonderfall: anderen Mitgliedern werden Betrag und Datum gezeigt. Für die gewünschte strenge Privatheit muss vor produktiver Nutzung geklärt werden, ob dieser Modus überhaupt angeboten wird.
- Kein Onlinebanking, keine Kontozugriffe, keine Zahlungs- oder Überweisungs-API.
- Authentifizierte Aufrufe mit `Authorization: Bearer <token>`. Tokens niemals in URLs oder im PWA-LocalStorage speichern. Vor öffentlichem Betrieb sichere Session-Strategie inklusive HTTPS und XSS/CSRF-Abwehr festlegen.

## Registrierung und Anmeldung (geschlossener Pilot)

`POST /auth/register`: `{ "email": "person-a@example.test", "password": "<mindestens 12 Zeichen>", "setup_code": "<persönlicher Pilotcode>" }`. Nur zwei zuvor serverseitig erlaubte E-Mails, mit je einem getrennten geheimen Einrichtungscode. **Beispieladressen und Platzhalter sind keine existierenden Konten.**

`POST /auth/login`: `{ "email": "...", "password": "..." }` → `{ "token": "...", "user": { "id": "...", "email": "..." } }`.

`GET /me` → `{ "id": "...", "email": "..." }`.

`POST /auth/logout` invalidiert die Sitzung.

## Haushalt und Einladungen

`POST /households`: `{ "name": "Unser Haushalt" }` → `{ "id": "...", "name": "..." }`.

`GET /households` → Liste von `{ "id", "name", "role" }`.

`POST /households/:id/invitations`: geschlossener Pilot mit `{ "method": "email", "email": "person-b@example.test" }`; Berechtigung nur für berechtigte Mitglieder.

`GET /invitations/inbox` → für die eingeloggte zweite Person vorgesehene Einladungen.

`POST /invitations/accept-by-id`: `{ "id": "<Einladungs-ID>" }`. Kein Einladungstoken in öffentlichen URLs.

## Buchungen

`GET /personal-entries` und `POST /personal-entries`: nur Eigentümer.

`GET /households/:id/entries` und `POST /households/:id/entries`: Mitgliedschaft serverseitig prüfen.

Bei `POST` können Clients `request_id` als stabilen, pro Schreibversuch erzeugten Schlüssel übergeben, damit Wiederholungen keine Duplikate erzeugen. Schreibfehler 401/403/409 müssen im Client unterscheidbar behandelt werden. Eine spätere Offline-Warteschlange benötigt eigene Konfliktstrategie und darf private Daten nicht versehentlich gemeinsam hochladen.

## UI-Verhalten vor Synchronisierung

Die bestehende PWA unter `docs/browser-test/` zeigt den Hinweis **„Gemeinsam (nur Vorschau)“**. Das bedeutet ausdrücklich **keine** Synchronisierung oder echte Freigabe. Nicht durch ein tatsächliches „Mit Partner teilen“ ersetzen, bevor Authentifizierung und serverseitige Rechte nachweislich funktionieren.

## Freigabekriterien

1. Zwei Testidentitäten können sich anmelden; unbekannte E-Mails und falsche Einrichtungscodes werden abgewiesen.
2. Person B kann private Einträge von A weder abrufen, ändern noch löschen.
3. Nur gemeinsame Einträge werden im gemeinsamen Haushalt angezeigt.
4. Einladung wird nur vom vorgesehenen Empfänger angenommen.
5. Sitzung lässt sich widerrufen; abgelaufene Tokens sind unwirksam.
6. HTTPS, Rate-Limits, sichere Geheimnisse, Backup/Restore, Datenlöschung und Tests auf zwei iPhones sind nachgewiesen.
7. Keine echten Finanzdaten bis zur vollständigen Freigabe.
