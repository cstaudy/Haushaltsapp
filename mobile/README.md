# Haushaltsplaner – Expo / React Native

Lokaler, experimenteller Entwicklungsstand für Android und iOS. **Nicht produktionsreif.**

## Start

1. Node.js 22+ installieren.
2. Im Ordner `mobile` `npm install` ausführen.
3. `.env.example` nach `.env` kopieren und die LAN-IP des Entwicklungsrechners einsetzen.
4. `npx expo start --go` starten.

Die App verwendet `expo-sqlite` für lokale Speicherung.

## Umgesetzt im bisherigen lokalen v0.4-Prototyp

- Einnahmen und Ausgaben, Geschäfte, Hauptkategorien und Zeitraumauswertungen.
- Lokale Budgets je Hauptkategorie.
- Entwickler-API für Anmeldung, Haushalt und Einladungen.

## Grenzen

- Noch kein produktiver Cloud-Sync von Buchungen.
- Keine Bankanbindung, kein Belegscan/OCR, kein echter E-Mail-Versand.
- Lokale Haushalte sind keine sichere Mehrbenutzer-Datentrennung.
- **Noch nicht alle lokalen v0.4-Quelldateien in dieses Repository importiert.**
