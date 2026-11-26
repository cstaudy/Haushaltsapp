# Projektstatus – Haushaltsapp

Stand: v0.4-Entwicklungsbasis in GitHub (16.11.2026)

## In GitHub vorhanden
- `mobile/App.js` – mobile Hauptoberfläche mit Buchung, Budget, Analyse, Einstellungen
- `mobile/src/database.js` – lokale SQLite-Datenhaltung für Buchungen, Kategorien, Geschäfte und Budgets
- `mobile/src/SharedHouseholds.js` – Testoberfläche für Anmeldung und Einladungen
- `mobile/src/householdApi.js` – HTTP-Client für Haushaltsbackend
- `backend/server.js` – Node.js-/SQLite-Entwicklungsbackend
- `backend/test.js` – Tests für Einladungen und Zugriffstrennung
- `.github/workflows/backend-tests.yml` – automatischer Backend-Testlauf

## Zu prüfen
- Die übertragenen mobilen Dateien wurden noch nicht mit Expo auf einem Gerät gebündelt oder ausgeführt.
- GitHub-Actions-Ergebnis des Backend-Tests prüfen.
- API-Client und Backend-Antwortformate Ende-zu-Ende testen.

## Noch nicht umgesetzt
- Synchronisierung der lokalen Buchungen zwischen Geräten
- Öffentlich erreichbares, sicher gehärtetes Backend mit HTTPS
- Bankverbindung, Beleg-OCR, echter E-Mail-Versand
- Installierbare iOS-Testversion oder gehostete Browser-Testversion
- Produktionsreife Sicherheit, Datenschutz und Lösch-/Exportprozesse

## Nächste Schritte
1. GitHub Actions und mobile Expo-Buildprüfung erfolgreich durchlaufen lassen.
2. Datenmodell und API-Integration für gemeinsame Buchungen vervollständigen.
3. Sicheren iPhone-Testweg ohne Windows-PC vorbereiten.

**Nur Testdaten verwenden.**
## 26.11.2026 - Cloud-Backup-Folgephase

- **PASS:** Neon-Testbranch-E2E mit aktueller SQL-Version, Version 1/2-Manifestkompatibilität, TLS, Storage-Integrität, Restore und Benutzertrennung.
- **PASS:** Browser-/Mobile-Transport vorbereitet; Cloud-Flags bleiben standardmäßig deaktiviert.
- **PASS:** 917/917 Regressionstests, Expo Doctor 18/18, lokaler Webexport.
- **NOT_RUN:** reale Android-/iOS-Geräteausführung unter den verfügbaren Windows-Werkzeugen.
