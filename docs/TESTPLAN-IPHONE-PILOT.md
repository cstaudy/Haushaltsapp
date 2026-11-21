# Sicherer iPhone-Pilot – Haushaltsapp

Stand: 21.11.2026 · **Vorbereitung, keine Build- oder Testfreigabe**

## Ziel und Grenzen
Zuerst die mobile Expo-App auf **einem iPhone** mit einem synthetischen Konto prüfen, danach **eine vertraute zweite Person** mit eigenem synthetischen Konto in einem getrennten Testhaushalt einbeziehen. Die Browser-Demo ist kein Ersatz für die mobile App oder den zentralen Sync. Kein produktiver Datenbestand, keine echten Bankdaten, keine echten Belege oder Kontakte. Keine GitHub Actions, kein Deployment, kein EAS-Build und kein Apple-Developer-Kauf ohne gesonderte Freigabe.

## Ist-Stand und Blocker
- `mobile/app.json`: Expo SDK 54; iOS-`bundleIdentifier` fehlt. **iOS-Build-Preflight BLOCKED**.
- `mobile/eas.json`: internes Profil `iphone-test` vorhanden; das ist **keine** Build-Freigabe. Apple-Signierung und Geräteverteilung sind nicht nachgewiesen.
- `mobile/package-lock.json` im Entwicklungszweig nicht gefunden. Die vorhandenen `check:build:ios`- und `check:local-setup`-Prüfungen erwarten eine Lockdatei; reproduzierbare Installation ist noch nicht bestätigt.
- `mobile/App.js` ist vorhanden; `npm start` ist konfiguriert. Expo-Go-Kompatibilität aller verwendeten Module und die tatsächliche Gerätefunktion sind **ungeprüft**.
- Isolierte V8-Prüfungen der Offline-Warteschlange: **63/63**. Reguläre Node-22-Suite, Backend-Integration und echte SQLite-/SecureStore-Gerätetests: **NOT_RUN**.

## Stufe 0 – lokal und kostenlos (vor Gerätezugang)
1. Auf einem **eigenen lokalen Checkout** des Entwicklungszweigs Node 22 und npm prüfen. Keine Workflows in GitHub auslösen.
2. Fehlende Lockdatei **nicht stillschweigend ersetzen**: zunächst Abhängigkeiten/Lockstrategie prüfen; falls freigegeben, lokal `npm install --package-lock-only` zur Erzeugung, Änderungen reviewen und erst dann `npm ci`. Ohne freigegebene Lockdatei keinen reproduzierbaren Installationsstatus behaupten.
3. Danach im Ordner `mobile` lokal: `npm run test:offline-rebase`, `npm run test:build`, `npm run check:build:ios`, `npm run check:local-setup`. Fehlgeschlagene Checks dokumentieren, nicht überspringen. Optional weitere Tests: `npm run test:household-navigation`, `npm run test:account-visibility`, `npm run test:replay-access`.
4. Vor irgendeinem zentralen Sync: Entwicklungs-Backend, Authentifizierung, isolierte Testdatenbank, Testkonten, Netzwerkadresse und Berechtigungen prüfen. Keine produktive API oder bestehende Nutzerkonten verwenden.

## Stufe 1 – ein iPhone
1. iPhone-Modell, iOS-Version und verfügbarer Entwicklungsrechner (macOS/Windows/Linux) erfassen. **Kein** EAS-Build starten.
2. Falls die lokalen Vorprüfungen passen, Expo Go als **unverbindlichen ersten Entwicklungsversuch** prüfen: `npm start`, QR-Code mit iPhone öffnen; Entwicklungsrechner und Gerät müssen erreichbar sein. Expo Go ist kein Nachweis, dass alle nativen Funktionen oder die spätere installierbare App funktionieren.
3. Testkonto A und einen Demohaushalt mit erfundenen Beträgen verwenden. Anlegen, Ändern, Löschen/Stornieren, Neustart, Offline-Buchung und spätere Synchronisierung prüfen.
4. Für jeden Test notieren: Test-ID, Gerät/iOS, App-Commit, Testdaten, Soll/Ist, Fehlermeldung, Screenshot **ohne persönliche Daten**. Keine echten Finanzdaten erfassen.
5. Besonders prüfen: SecureStore-Persistenz nach Neustart, SQLite-Warteschlange, verlorene Serverantwort, keine Doppelbuchung, Konfliktanzeige und gesperrte Schreibzugriffe bei entzogenem Haushaltszugang.
6. Bei Datenverlust, Kontoübergriff, doppelter Buchung oder unerwartetem Backend-Zugriff: **STOP**, keine weiteren Tester einladen.

## Stufe 2 – zweite Person (erst nach Stufe 1)
1. Mit Einverständnis eine vertraute Person auf einem **zweiten Gerät** einladen. Keine Weitergabe des eigenen Kontos, Passworts oder API-Tokens.
2. Testkonto B und getrennte Anmeldung. Nur synthetischer Testhaushalt; Einladung/Berechtigung nur im isolierten Test-Backend.
3. Prüfen: A lädt B ein; B akzeptiert; beide sehen gemeinsame Testbuchung; private Buchung von A bleibt für B unsichtbar; B darf nur erlaubte Aktionen durchführen; Rollenwechsel/Entzug stoppt weitere Schreibzugriffe; Offline-Vormerkungen bleiben bei Entzug geschützt und werden nicht blind gesendet.
4. Konto- und Haushaltswechsel, gleichzeitige Änderungen, Offline-/Online-Wechsel und erneutes Öffnen auf beiden Geräten prüfen.
5. Tester-Feedback zu Verständlichkeit, Fehlern und Navigation sammeln; nur anonymisierte Screenshots und synthetische Daten weitergeben.
6. Vor größerem Pilot: Fehlerliste priorisieren, Sicherheits- und Berechtigungsbefunde beheben, Testabnahme dokumentieren.

## Stop-/Freigabekriterien
**Start Stufe 1:** Lokale Checks nachvollziehbar, kein Produktions-Backend, Testkonto/-datenbank isoliert, Startweg technisch verifiziert.
**Start Stufe 2:** Stufe 1 ohne kritische Datenintegritäts-, Datenschutz- oder Berechtigungsfehler, zweites Testkonto isoliert, explizite Zustimmung der zweiten Person.
**Keine automatische Freigabe** für TestFlight, EAS, Apple-Developer-Programm, externe Verteilung, Deployment oder `main`-Merge.

## Offene Entscheidungen
- Welches iPhone-Modell und welche iOS-Version?
- Steht ein Mac oder ein Windows-/Linux-Rechner für den lokalen Expo-Start zur Verfügung?
- Ist ein vollständig getrenntes Test-Backend vorhanden? Wenn nicht: zuerst aufsetzen/prüfen, **ohne** es zu deployen.
- Soll später eine installierbare iPhone-Testversion gebaut werden? Dazu sind iOS-App-Kennung, Signierung, Verteilweg und ausdrückliche Freigabe nötig.
