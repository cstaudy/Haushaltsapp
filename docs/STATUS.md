# Projektstatus – Haushaltsapp

Stand: Version 0.4 – Teilimport in GitHub (Entwicklerprototyp)

## In GitHub vorhanden
- React-Native-/Expo-Projektkonfiguration
- Mobile API-Schnittstelle für Registrierung, Login, Haushalte und Einladungen
- Node.js-/SQLite-Entwicklungsbackend (`backend/server.js`)
- Integrationstest für Einladungen, Mitgliedschaften und private Haushaltsbuchungen (`backend/test.js`)
- GitHub Actions für automatische Backend-Tests

## Aus dem lokalen v0.4-Paket noch zu importieren
- `mobile/App.js` – mobile Hauptoberfläche
- `mobile/src/database.js` – lokale SQLite-Buchungen
- `mobile/src/SharedHouseholds.js` – gemeinsame Haushalte im UI

## Nicht produktionsreif
- Keine Cloud-Synchronisierung lokaler Finanzbuchungen
- Kein öffentlich abgesichertes Backend, kein HTTPS-Hosting
- Keine Bankanbindung, OCR, E-Mail-Versand oder App-Store-Veröffentlichung
- Authentifizierung und Datenhaltung nur für Testdaten

## Nächste Schritte
1. Fehlende v0.4-App-Dateien übertragen und Expo-Abhängigkeiten prüfen.
2. Automatische Tests auf GitHub kontrollieren.
3. Buchungen mit Backend synchronisieren, Sichtbarkeitsregeln serverseitig testen.
4. iPhone-Testweg ohne Windows-PC vorbereiten.

**Keine echten Finanzdaten oder produktiven Passwörter in der Entwicklerdemo verwenden.**
