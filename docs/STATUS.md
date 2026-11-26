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
- GitHub-Push auf den Entwicklungsbranch dauerhaft freigegeben; kein Force-Push und kein `main`.
- Expo SDK 58.1.0 aktualisiert, npm Audit **0 vulnerabilities**.
- Android-Emulator und UI-E2E noch zu prüfen; iOS unter Windows nur eingeschränkt bzw. ohne Apple-Gerät möglich.

## Verifikation 26.11.2026

- **PASS:** Normaler Android-Debug-Build mit Expo SDK 58.1.0 erfolgreich; APK auf `HaushaltsappCryptoApi35` installiert.
- **PASS:** Metro-Start, `adb reverse` und realer UI-Smoke-Test erfolgreich. Die App startet mit synthetisch/leeren lokalen Daten.
- **PASS:** Cloud-Sicherungsbereich Ã¼ber die echte Android-OberflÃ¤che erreichbar; Status `Deaktiviert`, Aktionen deaktiviert, Hinweis bestÃ¤tigt: keine DatenÃ¼bertragung im Default-Build.
- **PASS:** Backend 71/71 und Gesamtsuite 917/917 nach Wiederholung.
- **PASS:** VollstÃ¤ndiger `npm audit` und `npm audit --omit=dev`: 0 vulnerabilities.
- **PASS:** Android SDK/Emulator verfÃ¼gbar; iOS bleibt unter Windows ohne Xcode/Apple-GerÃ¤t **NOT_RUN**.
- **NOT_RUN:** Aktivierter Cloud-UI-E2E mit authentifiziertem Benutzer und echter Snapshot-/Recovery-Adapterverkabelung; die produktive Aktivierung bleibt absichtlich aus.
- **PASS:** Expo-Webexport nach SDK-Update erfolgreich; Browser-Bundle und SQLite-WASM wurden erzeugt.
