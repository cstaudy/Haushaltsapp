# Zwei Testkonten und iPhone-Freigabe – sichere Vorbereitung

Stand: 2026-11-16. **Noch keine öffentliche Freigabe, kein live gekoppelter Dienst und keine TestFlight-Einladung.** Nur erfundene Beträge.

## Verbindlicher Umfang

Haushaltsplanung ohne Überweisungen, Zahlungsaufträge oder Bankanbindung. Zwei getrennte persönliche Testzugänge und **genau ein** gemeinsamer Haushalt. Private Einnahmen/Ausgaben sind nur für ihren Eigentümer sichtbar. Gemeinsam sind nur bewusst als gemeinsam erfasste Einnahmen/Ausgaben. Abos, Fixkosten, Budgets und manuelle Kontostände dienen der Planung. Die Browser-Vorschau ist derzeit nicht mit dem Backend verbunden.

## Zwei Testidentitäten (nur Platzhalter, keine bereits angelegten Konten)

- **Testperson A:** `person-a@example.test` – erstellt den gemeinsamen Testhaushalt.
- **Testperson B:** `person-b@example.test` – nimmt die Einladung an.
- Jede Person bekommt ein **eigenes Passwort und einen eigenen einmaligen Einrichtungscode**. Niemals gleiche Passwörter verwenden. Keine Codes in GitHub, Chat oder Screenshots veröffentlichen.
- Der Backend-Pilot akzeptiert genau zwei konfigurierte E-Mail-Adressen. Die Konfiguration `PILOT_ALLOWED_EMAILS` und `PILOT_SETUP_CODES` muss vor dem Start gesetzt werden. Jeder Einrichtungscode muss mindestens 24 Zeichen lang und unterschiedlich sein. Die `.test`-Adressen sind **keine echten Postfächer**; sie dienen nur lokalen automatisierten Tests. Für einen späteren echten Pilot die zwei tatsächlichen Adressen nur auf dem geschützten Server konfigurieren, nicht ins Repository schreiben.
- Test-API: `POST /auth/register`, `POST /auth/login`, `POST /households`, `POST /households/:id/invitations` mit `{"method":"email","email":"..."}`, `GET /invitations/inbox`, `POST /invitations/accept-by-id`. Diese Endpunkte sind bereits im Entwicklungsbackend vorhanden, aber **noch kein nutzerfreundlicher Live-Testzugang**.

## Prüffälle für zwei Personen

1. A und B können sich getrennt anmelden; C wird abgewiesen.
2. A erstellt genau einen Haushalt, B kann keinen zweiten erstellen.
3. A lädt ausschließlich B ein; B sieht die Einladung nur im eigenen Postfach und nimmt sie einmalig an.
4. A erfasst eine private Einnahme und Ausgabe; B darf beide weder lesen noch bearbeiten.
5. B erfasst private Daten; A darf sie weder lesen noch bearbeiten.
6. A erfasst eine gemeinsame Ausgabe und B eine gemeinsame Einnahme; beide sehen dieselben Beträge nach Aktualisierung.
7. Kategorien, Beträge, Vorzeichen und Monatsübersichten werden auf beiden Geräten gleich berechnet; ein Übertrag zwischen Bereichen erzeugt keine fiktive neue Einnahme.
8. Änderungen werden mit Autor und Version nachvollziehbar, Duplikate bei Wiederholung vermieden.
9. Nach Abmeldung ist kein Zugriff auf fremde Daten möglich; ungültige Einladungen funktionieren nicht.
10. Ohne Internet darf die App keine erfolgreiche Synchronisierung vortäuschen.

## iPhone-Testwege

**Sofort, ohne Apple-Developer-Abo:** Unter Windows mit Node.js und Expo Go gemäß [Windows-Anleitung](WINDOWS-IPHONE-START.md) den lokalen SDK-54-Entwicklungsstand öffnen. Das ist ein **lokaler iPhone-Oberflächentest**, keine eigenständige App und keine automatische Kopplung.

**iOS-Simulator:** Neues Profil `mobile/eas.json → build.ios-simulator` für einen **nicht für echte iPhones signierten** Simulator-Build. Von Windows aus nach Einrichtung eines Expo-Kontos im Ordner `mobile`:

```powershell
npx eas-cli@latest login
npx eas-cli@latest build --platform ios --profile ios-simulator
```

Ein Simulator-Build lässt sich **nicht auf einem physischen iPhone installieren**. Zugriff auf einen gehosteten iOS-Simulator hängt von der Verfügbarkeit des Expo-Angebots ab.

**Spätere echte TestFlight-Freigabe für beide iPhones:** Erfordert eine **bezahlte Apple Developer Program Mitgliedschaft**, signierten iOS-Produktionsbuild, App Store Connect und TestFlight-Einladungen. Ein Mac ist bei EAS Cloud Build nicht erforderlich. **Noch nicht eingerichtet oder ausgelöst.** Erst nach Datenschutz-/Sicherheitstests und ausdrücklicher Freigabe.

## Keine öffentliche Backend-Bereitstellung

Das Node-22-Backend ist ein Entwicklungsserver, keine produktionssichere Finanzdatenplattform. Es benötigt HTTPS-Termination, sicheren Secret-Speicher, Backup-/Restore-Konzept, Datenschutzprüfung und bestätigte Ende-zu-Ende-Tests, bevor es öffentlich erreichbar sein darf. Die vorhandenen Pilot-Schutzmechanismen ersetzen diese Freigabe nicht. Weder das private GitHub-Repository noch private Testdaten öffentlich machen.

## Quellen zur iOS-Distribution

- https://docs.expo.dev/troubleshooting/expo-go-version-mismatch/
- https://docs.expo.dev/submit/testflight/
- https://docs.expo.dev/develop/development-builds/introduction/
