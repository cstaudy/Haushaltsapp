# Private und gemeinsame Konten – aktueller Sicherheitsvertrag
Stand: 21.11.2026 · Entwicklungsprototyp, keine Produktionsfreigabe

## Vorhanden
- `mobile/src/database.js`: lokale SQLite-Haushalte, Konten und Buchungen.
- `mobile/src/SharedHouseholds.js`: Pilotansicht für persönliche und gemeinsame Daten, mit gesonderten Zuständen, Sitzungsprüfung und Synchronisierung.
- `mobile/src/householdApi.js` und `backend/server.js`: Entwicklungs-API mit Benutzeridentitäten, Mitgliedschaften, Einladungen und Buchungen.
- `phase3CentralAccounts.mjs`: reine Vertragsprüfung zentraler Konten und schreibfreie Änderungsvorschau; `phase3HouseholdMapping.mjs`: explizite Zuordnung lokaler Integer-Haushalts-IDs zu Backend-Text-IDs.
- **Neu:** `accountVisibilityGate.mjs`: rein lesender, konservativer Anzeige-Filter. Private Konten nur mit exakt passendem `owner_user_id`; gemeinsame Konten nur mit bestätigter, eindeutiger Mitgliedschaft. Keine gemischten Privat-/Haushaltseigentümer, keine lokalen numerischen IDs im zentralen Kontomodell. Bei unbekannter Identität oder fehlender Berechtigung keine Anzeige.
- **Neu:** `accountVisibilityGate.test.mjs`; `cd mobile && npm run test:account-visibility` enthält zusätzlich die vorhandenen Konto-/Mapping-Vertragstests.

## Sicherheitsgrenzen
**Ein Datensatz ist privat ODER gemeinsam, nie beides.** Private Konten und Belege niemals stillschweigend in Haushalte migrieren. Rechteentzug muss auf dem Server bei **jedem** Abruf und Schreibversuch geprüft werden; ein lokaler Filter ist **keine Zugriffskontrolle** und ersetzt weder Backend-Autorisierung noch gesicherte Synchronisierung. Offline keine privaten Beträge fremder Personen oder widerrufener Haushalte aus alten Caches anzeigen. Alle Migrationen nur nach expliziter Nutzerfreigabe, Backup und Rückweg.

## Tatsächlich geprüft
**12/12 isolierte V8-Funktionsprüfungen** des neuen GitHub-Moduls bestanden: eigene/fremde Privatkonten, gültige/entzogene/unbestätigte/doppelte Mitgliedschaft, ungültige Identität, Scope-Wechsel, hybride Eigentumsangaben, numerische Haushalts-ID, gefilterte Ansicht. **NOT_RUN:** `node --test`-Gesamtsuite im Originalcheckout, Backend-/SQLite-Integration, zwei reale Geräte und Berechtigungswiderruf unter Offline-Bedingungen.

## Nächste Schritte
1. Anzeige-Filter an den echten Konto-UI-Datenfluss anschließen; nur nach verifizierter Serversitzung und autorisiertem Snapshot. Keine ungeprüfte lokale Haushaltszuordnung.
2. Serverseitige API-Endpunkte für Konten, Buchungen und Belege mit echten Mitgliedschafts-/Eigentümerprüfungen testen; Sessionwiderruf und Rollenwechsel.
3. Testmatrix mit zwei fiktiven Personen: privates Konto A/B, gemeinsamer Haushalt, Einladung, Austritt, Widerruf, Offline-/Online-Konflikt, Neustart, Belegrechte.
4. Datenmigration erst nach Nutzerentscheidung und überprüfbarem Backup/Restore.

[Technische Zielarchitektur](../ARCHITEKTUR-KONTEN-UND-SYNC.md) · [Gesamtplan](../GESAMTENTWICKLUNGSPLAN-UND-CHAT-UEBERGABE.md)
