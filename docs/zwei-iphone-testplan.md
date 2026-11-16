# Zwei-iPhone-Testplan (iPhone A + iPhone B)

**Status:** Testanleitung, kein bestätigter Gerätetest. Nur erfundene Testdaten verwenden. Der gemeinsame Online-Testbereich ist getrennt von lokalen Konten, Krediten, Fixkosten und Kategorien.

## Vorbereitung

- Entwicklungsrechner mit Node.js 22+, zwei iPhones mit Expo Go, alle drei Geräte im selben WLAN.
- Im Repository: `cd backend && npm test && DEV_HOST=0.0.0.0 npm start` (macOS/Linux; PowerShell: `$env:DEV_HOST="0.0.0.0"; npm start`).
- Auf dem Rechner die LAN-IP ermitteln; `mobile/.env` mit `EXPO_PUBLIC_API_URL=http://LAN-IP:8787` anlegen (siehe `mobile/.env.example`). **Nicht** localhost oder 127.0.0.1 verwenden.
- `cd mobile && npm install && npx expo start --go` ausführen. Mit Expo Go auf beiden iPhones denselben QR-Code öffnen. Bei Firewall-Problemen Port 8787 und Expo-Verbindung prüfen.
- Kein öffentliches Port-Forwarding: Das Entwicklungsbackend spricht HTTP ohne TLS und ist nicht für reale Finanzdaten geeignet.

## Gemeinsame Prüfung

| Nr. | iPhone A | iPhone B | Erwartung |
| --- | --- | --- | --- |
| 1 | Testkonto A registrieren | Testkonto B registrieren | Getrennte Anmeldungen |
| 2 | Unter **Mehr → Gemeinsamer Haushalt (Test)** Haushalt erstellen und Einladungscode erzeugen | Einladungscode annehmen | Beide sehen denselben Online-Haushalt nach Aktualisierung |
| 3 | Gemeinsame Testausgabe 12,34 € speichern | Haushalt aktualisieren | Ausgabe erscheint genau einmal |
| 4 | WLAN kurz ausschalten, zweite Testausgabe erfassen | Online bleiben | A zeigt offene Warteschlange, B noch keine zweite Ausgabe |
| 5 | WLAN einschalten, **Jetzt synchronisieren** | Aktualisieren | Zweite Ausgabe genau einmal sichtbar |
| 6 | Persönliche Testbuchung anlegen | Persönliche Buchungen öffnen | B sieht die private Buchung von A nicht |
| 7 | Gemeinsame Buchung bearbeiten | Aktualisieren | Korrigierter Wert erscheint entsprechend Berechtigungen |
| 8 | Testweise gleichzeitig dieselbe Buchung bearbeiten | Aktualisieren | **Noch keine Konfliktversionierung**: Verhalten dokumentieren, keine Sicherheit über Gewinner annehmen |
| 9 | App schließen und neu öffnen | App schließen und neu öffnen | Anmeldung/Warteschlange prüfen; Fehler protokollieren |

## Was noch nicht geräteübergreifend funktioniert

- Die **Start-/Konten-/Fixkosten-/Kredit-/Kategorie-Ansichten** speichern überwiegend lokal auf dem jeweiligen Gerät. Änderungen dort erscheinen nicht automatisch auf dem anderen iPhone.
- Die Auswahl **Meine Finanzbereiche** ist derzeit pro lokalem Haushalt/Gerät gespeichert, nicht als gemeinsame Cloud-Einstellung.
- Automatische Live-Aktualisierung ist nicht garantiert; nach Änderungen die Online-Liste aktualisieren.
- Kein sicherer Produktionsbetrieb, keine vollständige Ende-zu-Ende-Verschlüsselung, keine belastbare Konfliktlösung, keine echte App-Store-/TestFlight-Verteilung.

## Fehlerprotokoll (für jedes Gerät)

Notieren: Gerät/ iOS-Version, Testnummer, erwartetes Ergebnis, tatsächliches Ergebnis, Screenshot ohne persönliche Daten, WLAN/Netzstatus, Zeitpunkt und ob App-Neustart half. **Keine Passwörter, Tokens, echten Kontonummern oder echten Finanzdokumente ins Issue hochladen.**

## Nächste Entwicklungsschritte

1. Lokale und gemeinsame Finanzdaten in ein klares Daten-/Berechtigungsmodell überführen.
2. Konto-, Kredit-, Fixkosten- und Kategorieänderungen mit Konfliktbehandlung synchronisieren.
3. Zugriffsrechte und Sichtbarkeit für persönliche und gemeinsame Bereiche durchgängig testen.
4. HTTPS, verschlüsselte Ablage, Backups, Migrationen, TestFlight und echte Zwei-Geräte-Regressionstests vor produktivem Einsatz.
