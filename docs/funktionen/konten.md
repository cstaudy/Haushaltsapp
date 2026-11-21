# Private und gemeinsame Konten

**Vorhanden:** `mobile/src/database.js` für lokale Haushalte/Konten/Buchungen, `mobile/src/SharedHouseholds.js` für gemeinsame Ansichten, `mobile/src/householdApi.js` und `backend/server.js` für Entwicklungs-API mit Benutzern, Mitgliedschaften und Buchungen. `phase3CentralAccounts.mjs` und `phase3HouseholdMapping.mjs` sind zusätzliche Vertragsbausteine.

**Verbindlich:** privat bleibt privat; gemeinsame Einsicht nur nach ausdrücklicher Freigabe und aktuell gültiger Berechtigung. Lokale Integer-Haushalts-IDs nicht mit Backend-Text-IDs verwechseln. Offline-Konflikte, Rechteentzug, Neustart, private Belege, geteilte Buchungen und zwei Geräte noch vollständig testen. Keine produktive automatische Zusammenführung. [Architekturvertrag](../ARCHITEKTUR-KONTEN-UND-SYNC.md).
