# Eine vollständige Haushaltsapp testen – technischer Startplan
Stand: 21.11.2026 · Entwicklungsbranch `plan/phase2-zentrale-speicherung-2026-11-20` · **Inventur, keine Abnahmefreigabe**

## Ziel / verbindliche Definition
Eine zusammenhängende Test-App auf dem Handy (Computer optional), mit derselben Navigation, denselben Haushalten und demselben lokalen Datenbestand für alle verfügbaren Funktionen. Keine eigenständigen Demo-Nachbauten als Ersatz. Nur synthetische Daten. Fehlende Funktionen sichtbar als BLOCKED/NOT_IMPLEMENTED dokumentieren, nicht vortäuschen.

## Quellcode-Befund (GitHub, lesend)
- **Kanonische Oberfläche:** `mobile/App.js` (Expo/React Native). Haupttabs: Start, Konten, Analyse, Fixkosten, Mehr. Unterseiten: Buchung, Journal, Budgets, Einstellungen, gemeinsamer Haushalt, Kredite, Einrichtung, Dokumente, Speicher, Kategorien, Module, Gemeinschaftsplanung, Sparziele, Sprach-Textvorschau.
- **Kanonischer lokaler Datenzugriff:** `mobile/src/database` über `expo-sqlite`; Start initialisiert und migriert lokale SQLite-Datenbank. Für Belege verwendet die App native Expo-Datei-, Picker-, Crypto- und Sharing-APIs. `SharedHouseholds` verwendet zusätzlich einen Entwicklungsserver und ist nicht als produktive Zwei-Geräte-Synchronisierung freigegeben.
- **Separate Browseroberfläche:** `docs/browser-test/index.html` verwendet `localStorage`, eigene Datenmodelle und fünf Tabs (Übersicht, Konten, Buchungen, Abos & Fixkosten, Kategorien). Sie ist **nicht** dieselbe App und nicht dieselbe Datenbank. Laut README existiert zusätzlich `public-demo/` als öffentliche statische Vorschau. Keines dieser Angebote gilt als Vollabnahme.
- **Browser als Ausführungsziel:** In `mobile/package.json` sind `react-native-web`, `react-dom` und `@expo/metro-runtime` nicht als direkte Abhängigkeiten aufgeführt; ein funktionierender Expo-Web-Start ist nicht nachgewiesen. `expo-sqlite`, `expo-file-system`, Dokument-/Bildauswahl, SecureStore und weitere native Funktionen benötigen jeweils einen geprüften Webpfad oder eine ausdrücklich begrenzte Alternative. Ein bloßes `expo start --web` beweist keine Parität.
- **Installierbare App:** Android-Preview-Profil für interne APK vorhanden; reale npm-Lockdatei fehlt. iPhone-Testprofil intern, aber Bundle-ID/Signierung offen. Kein bestätigter Gerätebuild.
- **Vorhandene automatische Teiltests:** zuletzt 33/33 Sprachvorschau und 14/14 Build-Preflight in lokal rekonstruierter Teststruktur; **keine** vollständige App-Abnahme.

## Funktionsmatrix für eine *einzige* App
Status **CODE_FOUND** bedeutet nur Quellcode-Nachweis, nicht funktionsfähige Geräteabnahme.

| Bereich | Quelle/Navigation | Status | Erste Abnahme |
|---|---|---|---|
| Start / Haushaltswechsel | App.js / Start | CODE_FOUND | Wechsel zwischen Privat/Demo, Daten strikt getrennt |
| Konten und Salden | App.js / Konten | CODE_FOUND | Anfangssaldo, Buchung, Storno, Korrektur |
| Einnahmen / Ausgaben | App.js / Mehr → Buchung | CODE_FOUND | Centgenau, Speichern genau einmal |
| Analyse / Zeitraum | App.js / Analyse | CODE_FOUND | Summen und Monatswechsel |
| Budgets / Kategorien | App.js / Mehr | CODE_FOUND | Budgetgrenzen, Kategorien ändern |
| Fixkosten / Abos | App.js / Fixkosten, Module | CODE_FOUND | Planung nicht doppelt buchen |
| Sparziele / Kredite | App.js / Mehr | CODE_FOUND | Einzahlungen, Restschulden |
| Journal / Umbuchungen | App.js / Mehr, Konten | CODE_FOUND | Umbuchung saldenneutral, Storno |
| Dokumente / Belege | App.js / Mehr | CODE_FOUND | JPG/PDF, Neustart, Integrität |
| Module / Einstellungen | App.js / Mehr | CODE_FOUND | Ausblenden ohne Datenverlust |
| Gemeinsamer Online-Haushalt | SharedHouseholds / Mehr | CODE_FOUND; SERVER_REQUIRED | getrennte Zugriffe, Offline-Konflikte; nicht ohne isolierten Server |
| Sprach-Textvorschau | VoiceDraftPanel / Mehr | CODE_FOUND; PREVIEW_ONLY | Vorschlag/Bestätigung ohne Buchung; kein Mikrofon |
| Backup und Restore | E2E-Protokoll B01–B06 | NOT_VERIFIED | vollständiger Export, Import, beschädigtes Backup |
| Eine einzige Browser-App | Mobile-Web-Build | BLOCKED / NOT_VERIFIED | dieselbe App, keine getrennten Speicherinseln |
| Installierbare Android-Test-App | EAS preview | BLOCKED | echte Lockdatei, npm ci, APK, Gerätetest |

## Technische Entscheidung
**Primärweg:** vollständige native Expo-App als eine Test-App auf Android; iPhone danach. Der Browser ist nur dann gleichwertiger Abnahmekanal, wenn die *kanonische* mobile App nach Web-Portierung samt Speicher-/Datei-/Sicherheitsprüfungen läuft. Die bestehende Browser-Demo wird nicht durch Nachprogrammieren zum vermeintlichen Volltest erhoben.

## Konkrete Arbeitspakete in Reihenfolge
1. **Originalcheckout und reproduzierbare Installation:** echte Lockdatei aus npm-Registry generieren, `npm ci`, Originaltests und Expo-Konfigurationscheck. Kein Lockfile erfinden. Falls Registry nicht erreichbar: BLOCKED dokumentieren.
2. **App-Start und Navigationsinventur:** jeden Haupttab und jede Unterseite auf *derselben* Expo-App öffnen, JS-/Import-/Startfehler beheben; fehlende oder funktionslose Bereiche in obiger Matrix als FAIL markieren.
3. **Lokale Kernabnahme:** synthetische Haushalte, Konten, Einnahmen/Ausgaben, Budgets, Fixkosten, Journal, Umbuchung/Storno, Sparziele, Kredite, Dokumente. Nach jeder Aktion App neu starten und Daten prüfen.
4. **Speicher-/Restore-Gate:** B01–B06; ohne verifizierten Restore keine vollständige Freigabe.
5. **Mehrbenutzer separat innerhalb derselben App:** isolierter Backend-Testserver, Testnutzer A/B, Datenschutz-/Konfliktfälle D01–D06. Keine Behauptung produktiver Synchronisierung.
6. **Browser-Parität nur bei Bedarf:** Expo-Web-Abhängigkeiten installieren, Web-Kompatibilität der nativen Module nachweisen, persistente SQLite-/Datei-/SecureStore-Strategie implementieren und identische Funktionsmatrix erneut abnehmen. Kein zweiter unabhängiger Funktionsnachbau.
7. **Geräteabnahme:** Android-APK intern bauen und A01–A08 ausführen; iPhone mit festgelegter Bundle-ID/Signierung nachziehen. Keine Cloud-Builds ohne Freigabe.

## Startfreigabe und Nachweise
- Für **Code-Inventur und lokale Tests** ist kein kostenpflichtiger Dienst erforderlich.
- **Noch nicht durchgeführt:** Originalcheckout mit `npm ci`, App-Start auf Handy/Computer, Browser-Parität, vollständige E2E-Tests, echter APK-/IPA-Build.
- Alle Fälle mit Branch+SHA, Gerät/OS, Soll/Ist, PASS/FAIL/BLOCKED und Beleg in `docs/E2E-ABNAHME-TESTPROTOKOLL.md` erfassen.
- Keine echten Finanzdaten, kein Merge nach `main`, kein Deployment, keine Cloud-Build-Kosten oder Veröffentlichung ohne ausdrückliche Zustimmung.

## Erster technischer Prüfautomat (21.11.2026)
- Neuer statischer Quellcodecheck `mobile/scripts/appSurfaceAudit.mjs` (Commit `cabb378`), ausführbar mit `cd mobile && npm run check:app-surface` (Skript in `mobile/package.json`, Commit `3210060`). Ohne npm-Pakete ausführbar, sobald der vollständige Checkout vorhanden ist.
- Prüft fünf Haupttabs, 14 deklarierte Unterseiten, deren `page === ...`-Renderzweige, lokale `App.js`-Importdateien und direkte Paketimporte. **Kein** Nachweis der Bedienbarkeit, Funktionslogik, Speicherpersistenz oder Web-Kompatibilität.
- **Noch nicht ausgeführt auf vollständigem Originalcheckout.** Die Inventur der `App.js`-Navigation ergab 5 Haupttabs und 14 Unterseiten; drei exemplarisch geprüfte lokale Imports (`database.js`, `SharedHouseholds.js`, `receiptFiles.js`) existieren. Das vollständige Audit-Ergebnis bleibt NOT_RUN bis zum Originalcheckout.

## Regressionstests für den Strukturcheck (21.11.2026)
- `mobile/scripts/appSurfaceAudit.test.mjs` enthält sechs synthetische, dependency-freie Node-Tests: vollständige Navigations-/Import-Fixierung, fehlender lokaler Import, nicht deklarierte Paketabhängigkeit, fehlender Haupttab, fehlender Renderzweig, fehlende Paketmetadaten (Commit `4b1778e`).
- Aufruf: `cd mobile && npm run test:app-surface` (Commit `157187e`). Danach im **vollständigen Originalcheckout** `npm run check:app-surface`.
- **Status: NOT_RUN**. Wegen fehlendem vollständigem Originalcheckout/Netzzugang wurden diese sechs Tests in dieser Arbeitseinheit nicht ausgeführt. Das Prüfwerkzeug ersetzt keinen Expo-Start und keine manuelle Abnahme.

## Erste tatsächliche Regressionstest-Ausführung (21.11.2026)
- Die GitHub-Versionen von `appSurfaceAudit.mjs` und `appSurfaceAudit.test.mjs` wurden lokal in einer **rekonstruierten, synthetischen Node-Teststruktur** ausgeführt (Node v22.16.0). Der erste Lauf ergab **1/6 PASS, 5/6 FAIL**: `resolve(root,s)` referenzierte eine nicht definierte Variable im lokalen Import-Loop.
- Fehler in `mobile/scripts/appSurfaceAudit.mjs` behoben: `resolve(root,spec)` (Commit `267fc1b`). **Zweiter Lauf: 6/6 PASS, 0 FAIL, Exit-Code 0**.
- Wichtig: Das war die Prüfung der sechs Testfixtures, **nicht** `npm run check:app-surface` auf dem vollständigen Originalcheckout, kein Expo-Start und kein E2E-Test. Letztere bleiben NOT_RUN.

## GitHub-Originalquellen: Navigations- und Direktimportinventur (21.11.2026)
- **Tatsächlich lesend gegen den Entwicklungsbranch geprüft:** `mobile/App.js`, `mobile/package.json` und die 13 unmittelbar aus `App.js` referenzierten lokalen Quelldateien. Ergebnis: **5/5 Haupttabs vorhanden, 14/14 Unterseiten deklariert und mit `page === ...`-Anzeigezweig versehen, 13/13 direkte lokale Importdateien vorhanden, 0 fehlende direkt deklarierte externe Pakete**.
- Die Quellcodeprüfung wurde über GitHub-Dateiabrufe und eine strukturelle Auswertung durchgeführt, **nicht** durch Ausführen von `npm run check:app-surface` in einem vollständigen lokalen Checkout. Daher nur **SOURCE_CHECK_PASS**, kein Geräte-/Browser- oder Funktions-PASS. Transitive Imports, JSX-Kompilierung, Laufzeit, SQLite und Datenpersistenz sind damit ausdrücklich **nicht** geprüft.
- Nächste harte Hürde: vollständiger Originalcheckout mit realer Lockdatei und `npm ci`, anschließend Expo-Start auf einem Gerät; erst dann können A01–A08 und die übrige Funktionsmatrix als E2E-Abnahme bewertet werden.

## Erreichbarkeit der Unterseiten (21.11.2026)
- Der Strukturcheck prüft jetzt zusätzlich, dass **alle 14 Unterseiten über das gemeinsame Menü „Mehr“ verlinkt sind** und keine doppelten Menü-IDs vorliegen (Commit `5f99285`). Damit wird eine Lücke zwischen vorhandenem Code und tatsächlicher Menü-Navigation statisch überprüfbar.
- Regressionstest für eine absichtlich nicht erreichbare Unterseite ergänzt (Commits `6c95740`, `873f661`). Insgesamt nun **sieben** synthetische Testfälle.
- **Neue Tests NOT_RUN**; bisheriger 6/6-Erfolg bezieht sich nur auf die vorherige Version des Prüfskripts. Ein statisch verlinktes Menü ist kein Nachweis, dass Navigation und Funktion auf dem Handy laufen.

## Erste direkte Funktionskorrektur: Zeitraumfilter (21.11.2026)
- **Realer App-Fehler behoben:** `mobile/App.js` initialisierte benutzerdefinierte und angewendete Zeiträume bisher starr mit `2026-11-01` bis `2026-11-30`. Jetzt liefert `mobile/src/currentMonthRange.mjs` den **aktuellen lokalen Kalendermonat** des Geräts (Commits `1ba9008`, `f78591f`). Das vermeidet veraltete Startfilter nach dem Monatswechsel.
- Fünf Tests in `mobile/src/currentMonthRange.test.mjs` für November, Schaltjahr-Februar, normales Februar, Dezember und ungültiges Datum (Commit `1119874`). `npm run test:month-range` ergänzt (Commit `83fa07f`).
- **Tatsächlicher Testlauf:** Node v22.16.0, lokal aus den neuen Quelldateien rekonstruiert: **5/5 PASS, 0 FAIL, Exit 0**. Kein vollständiger Expo-App-Start, keine SQLite- oder Geräte-E2E-Abnahme. Zeitraumfilter auf dem Handy weiterhin NOT_RUN.

## Datumsfehler in der echten lokalen Datenbanklogik behoben (21.11.2026)
- `mobile/src/database.js` verwendete bei `today()` und `iso()` `toISOString().slice(0,10)`, also den **UTC-Kalendertag**. Das kann bei Zeitzonenversatz rund um Mitternacht einen falschen Buchungstag oder verschobene Auswertungsgrenzen ergeben. Jetzt wird der **lokale Kalendertag des Geräts** mit `localDateKey()` formatiert (Commits `b58f2c3`, `3bf93c9`). Die explizite UTC-Berechnung für exklusive benutzerdefinierte Endtage blieb unverändert.
- Fünf neue Zeitzonen-/Validierungstests in `mobile/src/localDateKey.test.mjs` (Commit `850373b`). Kombinierter Befehl `cd mobile && npm run test:local-dates` (Commit `ae66913`).
- **Tatsächlich ausgeführt:** Node v22.16.0 mit den beiden originalgetreu rekonstruierten Datums-Modulen und ihren Tests, **10/10 PASS, 0 FAIL, Exit 0**. Keine Expo-Laufzeit, keine SQLite-Integration, keine Geräte-E2E-Abnahme. Git-Checkout per Netzwerk scheiterte an DNS-Auflösung von github.com; die Quelldateien wurden über den verbundenen GitHub-Zugriff bearbeitet.

## Lokale Startdiagnose für den echten Handytest (21.11.2026)
- Neues dependency-freies Prüfskript `mobile/scripts/localSetupCheck.mjs` (Commit `26ea0ef`) mit den Befunden `expo-entry`, `lockfile`, `expo-installed`, `app-entry`. Es erkennt fehlende `package-lock.json`, unpassende Lockfile-Projektnamen, fehlende installierte Expo-Pakete und fehlenden App-Einstieg. Ein grüner Check bescheinigt **nur Startvoraussetzungen**, keinen erfolgreichen Expo-Start.
- Fünf synthetische Regressionstests in `mobile/scripts/localSetupCheck.test.mjs` (Commit `d7cb457`); Befehle `cd mobile && npm run test:local-setup` und `npm run check:local-setup` (Commit `c78fe45`). **Tests NOT_RUN**.
- Praktischer Ablauf auf einem Computer mit Internet und Node.js: Repo/Entwicklungsbranch vollständig klonen; `cd mobile`; `npm run check:local-setup`. Bei fehlender Lockdatei **nicht** `npm ci` als erfolgreich behaupten: erst nach bewusstem Anlegen und Einchecken der Lockdatei `npm ci`, dann `npm run check:local-setup`, `npm run check:app-surface` und `npx expo start`. Mit Expo Go am Handy den angezeigten QR-Code öffnen (sofern die installierten Expo-Module mit Expo Go kompatibel sind). Ein echter Geräte- und Funktionstest bleibt notwendig.

## Wiederherstellbarer App-Start statt endloser Ladeanzeige (21.11.2026)
- **Realer Fehler im mobilen App-Code behoben:** Ein Fehler während `initDatabase`, Migration oder der initialen Datenabfrage führte bisher zu einem Alert, aber `ready=false` blieb unverändert und der Startbildschirm zeigte dauerhaft nur „Lade Haushaltsplaner …“.
- `mobile/App.js` besitzt jetzt eine wiederverwendbare `initializeApp()`-Funktion mit sichtbarer Fehlermeldung und Schaltfläche **„Erneut versuchen“**. Während eines Versuchs wird der Knopf gesperrt (Commit `3e494af`).
- Vier statische Regressionstests für Start-/Retry-Verdrahtung in `mobile/scripts/startupRecovery.test.mjs` (Commit `9e63acf`), ausführbar über `npm run test:startup-recovery` (Commit `ff2b14a`). **Tests NOT_RUN**; noch kein Expo-Start oder Gerätetest. Für die echte Abnahme absichtlich einen Initialisierungsfehler provozieren und danach erfolgreichen Retry überprüfen.

## Sprachvorschlag in das echte Buchungsformular übergeben (21.11.2026)
- `mobile/App.js`: `VoiceDraftPanel` hat jetzt `onConfirmed`. Validierte Text-Sprachvorschläge werden als **Entwurf** ins bereits bestehende Formular `entry` übernommen: Einnahme/Ausgabe, Betrag, Buchungsdatum; Kategorie nur bei passender vorhandener Hauptkategorie. Bei unbekannter Kategorie ist eine neue manuelle Auswahl erforderlich. Konto wird auf **„Ohne Konto“** gesetzt, Beleg und Händlerauswahl zurückgesetzt. **Keine automatische Datenbankbuchung und keine automatische Online-Freigabe** (Commits `5bdd474`, `3c6d116`, `85bc8a9`).
- Das Buchungsformular erlaubt nun ein ausdrücklich prüfbares Datum `JJJJ-MM-TT` und speichert dieses Datum für Einnahmen und Ausgaben statt stets `date()`. Ungültige Datumswerte und fehlende Ausgabenkategorien werden vor dem Speichern abgelehnt.
- Fünf statische Regressionstests in `mobile/scripts/voiceEntryHandoff.test.mjs`, Befehl `npm run test:voice-entry` (Commits `bf12e67`, `10c38da`). **Tests NOT_RUN**, insbesondere kein Expo- oder SQLite-E2E-Test. Auf Gerät: Text „Gestern 23 Euro 50 beim Spar ausgegeben“ prüfen, Datum/Kategorie ggf. korrigieren, Vorschlag übernehmen, Konto/Datum kontrollieren, **erst danach** manuell speichern und Journal prüfen.

## Sprachkategorien verständlich übernehmen (21.11.2026)
- Neuer reiner Abgleich `mobile/src/voiceEntryCategory.mjs`: Groß-/Kleinschreibung und Rand-Leerzeichen werden ignoriert, aber nur **eine eindeutige, gültige Hauptkategorie** wird automatisch vorausgewählt. Bei fehlender oder doppelter Kategorie bleibt die Auswahl leer und eine sichtbare Meldung fordert die manuelle Auswahl (Commit `6961fa0`).
- `mobile/App.js` zeigt die Warnung im echten Buchungsformular und entfernt sie nach manueller Kategorieauswahl bzw. beim Verlassen des Workflows (Commits `21087f7`, `bca3e3f`). Es bleibt bei ausdrücklichem Speichern.
- Fünf Tests in `mobile/src/voiceEntryCategory.test.mjs` (Commit `dd701ce`), npm-Befehl `test:voice-category` (Commit `63b8030`). **Tatsächlich ausgeführt: 5/5 PASS, 0 FAIL** mit Node in lokal rekonstruierten Modul-/Testdateien. Vollständiger Expo-App- und Geräte-E2E-Test weiterhin NOT_RUN.

## Navigations-Regressionstest nachgeholt (21.11.2026)
- Die sieben Tests aus `mobile/scripts/appSurfaceAudit.test.mjs` wurden mit Node im lokalen synthetischen Testverzeichnis `/mnt/data/app-surface-run/mobile` ausgeführt. Dafür wurde die bereits auf dem Entwicklungsbranch vorhandene Menü-Reichweitenprüfung samt Testfall in die lokale Testkopie übernommen.
- **Ergebnis: 7/7 PASS, 0 FAIL, Exit 0**. Einschließlich absichtlich unerreichbar gemachter Unterseite. Dies belegt die statische Testlogik, **nicht** einen vollständigen Checkout, einen Expo-Start oder die tatsächliche Erreichbarkeit jeder Seite auf dem Gerät.

## Monatsabfragen aus Sprache mit lokaler Analyse verbunden (21.11.2026)
- Die vorhandene Text-Sprachvorschau kann erkannte Monatsabfragen jetzt über eine **explizite Schaltfläche** an die echte Analyse übergeben. `VoiceDraftPanel` ruft `onQuery(draft)` nur bei Knopfdruck auf (Commit `b22d84d`). `mobile/App.js` validiert mit `voiceQueryRange()`, setzt `customStart/customEnd` sowie `appliedStart/appliedEnd`, wählt `period='custom'` und öffnet `analysis` (Commit `276be3b`).
- `mobile/src/voiceQueryRange.mjs` berechnet vollständige Kalendermonate, einschließlich Schaltjahr, und lehnt ungültige Monate, Jahre, Metriken und Nicht-Abfragen ab (Commit `67e175f`). Die Analyse zeigt **weiterhin Einnahmen und Ausgaben gemeinsam**; die erkannte Metrik dient derzeit nur der Abfragevalidierung, nicht einem separaten Filter. Kein Speichern und keine Netzwerkabfrage.
- Sieben reine Datums-/Validierungstests in `mobile/src/voiceQueryRange.test.mjs` (Commit `2dc6081`) und drei statische Verdrahtungstests in `mobile/scripts/voiceQueryWiring.test.mjs` (Commit `3c5b8ff`); gemeinsam ausführbar mit `npm run test:voice-query` (Commit `9d9a6f3`). **10 Tests NOT_RUN**; Geräte-E2E-Abnahme weiterhin offen.
- Zusätzlich aktuelle Originalquellen über GitHub gelesen: fünf Haupttabs und 14 Unterseiten besitzen Renderzweige, alle 14 Unterseiten stehen im Mehr-Menü, 15 direkte lokale App-Imports sind im Entwicklungsbranch vorhanden, keine undeclared externen Imports in `mobile/App.js`. **Quellinspektion**, kein Expo-Laufzeittest.

## Sprachabfrage: Metrik klar kennzeichnen und Datumstests ausgeführt (21.11.2026)
- Die Analyse kennzeichnet jetzt die aus der Text-Sprachabfrage übernommene Metrik („Einnahmen“ oder „Ausgaben“) ausdrücklich und sagt, dass **noch kein Filter auf die übrigen Kennzahlen** angewendet wird. Hinweis kann ausgeblendet werden und verschwindet bei manueller Periodenwahl (App-Commit `c6f31da`). Die Verdrahtungstests wurden entsprechend aktualisiert und um einen Hinweis-Test ergänzt (Commit `274c5d5`).
- **Tatsächlich lokal ausgeführt:** sieben reine Monatsbereich-Tests in einer aus den GitHub-Quellen rekonstruierten Node-Testkopie: **7/7 PASS, 0 FAIL**, Exit 0. Dies ist kein vollständiger Repo-Checkout und kein Expo-/SQLite-/Geräte-E2E-Test.
- Die vier statischen App-Verdrahtungstests sind **NOT_RUN**. Der aktuelle Befehl `npm run test:voice-query` umfasst somit **11 Tests** (7 Helper + 4 Wiring); vollständige Ausführung bleibt offen.

## Buchungsdatum vor dem Speichern streng validieren (21.11.2026)
- `mobile/src/bookingDate.mjs` führt die Kalenderprüfung für Buchungsdaten ein: Format `JJJJ-MM-TT`, gültige Monatslänge einschließlich Schaltjahr und Jahresbereich **1900 bis 2100** passend zu `database.validReportDate` (Commit `b25be8a`). Keine UTC-Umrechnung des Buchungstages.
- `mobile/App.js` verwendet den Helper für das manuelle Buchungsformular und die aus der Spracheingabe übernommenen Buchungen, bevor eine Datenbankoperation startet (Commit `96e2a7c`).
- Acht Tests `mobile/src/bookingDate.test.mjs` (Commit `ca28c29`), `npm run test:booking-date` (Commit `1efcb13`). **Tatsächlich ausgeführt mit Node v22.16.0 im lokalen rekonstruierten Testverzeichnis: 8/8 PASS, 0 FAIL, Exit 0.** Kein vollständiger Repository-Checkout, keine Expo-/SQLite-/Geräteabnahme.

## Veraltete Sprachübergabe-Tests repariert; Analysehinweis aufgeräumt (21.11.2026)
- `mobile/scripts/voiceEntryHandoff.test.mjs` prüft jetzt die **aktuelle** Komponente `<VoiceDraftPanel onQuery=... onConfirmed=...>`, die `matchVoiceEntryCategory`-Übernahme und `validBookingDate` statt der überholten alten Muster (Commit `8d46dee`). Zuvor wären mindestens zwei Prüfungen durch veraltete Suchmuster fehlgeschlagen; das war ein Testfehler, kein Nachweis eines App-Laufzeitfehlers.
- Bei manueller Anwendung eines benutzerdefinierten Analysezeitraums wird die vorherige Kennzeichnung der Sprachmetrik entfernt (Commit `6211efb`), zusätzlicher statischer Test (Commit `866c890`).
- **Tatsächlich ausgeführt:** acht direkte Struktur-Assertions gegen die aktuell per GitHub-Connector gelesenen `mobile/App.js`- und `mobile/src/VoiceDraftPanel.jsx`-Quellen: **8/8 PASS**. Diese Prüfungen sind **nicht** identisch mit einem vollständigen `node --test`-Lauf der Repository-Testdateien; `npm run test:voice-entry` und `npm run test:voice-query` bleiben als vollständige Suiten **NOT_RUN**. Kein Expo-Geräte-/SQLite-E2E-Test.

## Sprachabfrage zeigt echten Monatsbetrag ohne veraltete Werte (21.11.2026)
- `mobile/App.js` hebt in der Analyse jetzt die zur erkannten Sprachabfrage passende Summe hervor (Einnahmen oder Ausgaben). Die übrigen Kennzahlen bleiben sichtbar. Der Betrag wird **nur** angezeigt, wenn `report.start===appliedStart` und das exklusive `report.end` zum inklusiven `appliedEnd` passt; andernfalls steht „Auswertung wird geladen …“ (Commit `bba4b7c`). Dies verhindert, dass bei einem Zeitraumwechsel eine alte Summe als neue Antwort dargestellt wird.
- Reiner Helper `mobile/src/nextCalendarDay.mjs` für das exklusive Enddatum (Commit `4e128f8`); sechs Tests für normale Tage, Monats-/Jahresgrenzen, Schaltjahr und ungültige Daten (Commit `fc5dbc3`). `voiceQueryWiring.test.mjs` um einen Schutztest erweitert und auf neuen Hinweistext angepasst (Commit `862e04c`); `npm run test:voice-query` umfasst jetzt die Helper- und Wiring-Tests (Commit `093231b`). **Neue Tests NOT_RUN**; keine Expo-/SQLite-/Geräte-E2E-Abnahme.

## Spracheingabe-Hinweis aktualisiert; reine Monatsbereichstests ausgeführt (21.11.2026)
- `mobile/src/VoiceDraftPanel.jsx` meldet bei erkannter Monatsabfrage mit angeschlossenem `onQuery`-Handler jetzt korrekt, dass die Auswertung über den expliziten Knopf geöffnet werden kann; der veraltete Satz „Die Auswertung ist noch nicht verbunden“ wurde für den verbundenen Fall entfernt (Commit `04836bd`). Ein zusätzlicher statischer Regressionstest schützt die Meldung (Commit `4126fb7`).
- **Tatsächlich ausgeführt:** `nextCalendarDay.test.mjs` und `voiceQueryRange.test.mjs` in einem lokalen, aus den GitHub-Quelltexten rekonstruierten Node-v22.16.0-Testverzeichnis: **13/13 PASS, 0 FAIL**. Nicht der vollständige Repository-Checkout; die statischen Wiring-Tests und Expo-/SQLite-/Geräte-E2E-Abnahme bleiben **NOT_RUN**.

## Sprachbestätigung und Buchungsformular nutzen dieselben Datumsregeln (21.11.2026)
- `mobile/src/voiceBookingConfirmation.mjs` importiert nun `validBookingDate` aus `bookingDate.mjs`, statt eine eigene abweichende Datumsprüfung zu implementieren (Commit `4efb3e3`). Damit werden in der Vorschau nur echte Kalendertage zwischen 1900 und 2100 zur Weitergabe bestätigt, passend zu Formular und Datenbank.
- `mobile/src/voiceBookingConfirmation.test.mjs` enthält zusätzliche Grenzfälle für 0000, 1899, 2101, 1900, 2100 und Schaltjahre (Commit `b831125`). **Neue Tests NOT_RUN**. Keine Aussage über Expo-Geräte- oder SQLite-E2E-Verhalten.

## Sprach-Monatsbetrag gegen veraltete Haushaltsberichte abgesichert (21.11.2026)
- `mobile/App.js` versieht geladene Periodenberichte mit `householdId` und einer fortlaufenden Anfragegeneration. Nur die jeweils jüngste Berichtsanfrage darf `report` aktualisieren. Beim Haushaltswechsel wird die Generation erhöht und der bisherige Bericht verworfen; die hervorgehobene Sprachsumme erscheint nur bei passender Haushalts-ID **und** passendem Start-/Enddatum (Commit `e7326d3`).
- `mobile/scripts/voiceQueryWiring.test.mjs` prüft die neue Zuordnung und das Verwerfen veralteter Antworten auf Quellcode-Ebene (Commit `8871ed9`). **Tests NOT_RUN**; insbesondere keine echte Race-Condition-/SQLite-/Expo-Geräteabnahme. Die übrigen Datenbereiche des umfangreichen `refresh()` sind von dieser Änderung nicht umfasst.

## Haushaltswechsel: alle zentralen Datenaktualisierungen gegen veraltete Antworten geschützt (21.11.2026)
- `mobile/App.js`: `refresh()` nutzt die bestehende Anfragegeneration jetzt für **alle 18 Setter** (Bericht, Vergleich, Detailstufe, Konten, Fixkosten, Darlehen, Sparziele, Sparhistorie, Dokumente, Belege, Buchungsjournal, Kontoverknüpfungen, Überträge, Saldoanpassungen, gemeinsame Planung und Beiträge, Module). Veraltete Ergebnisse und Fehlermeldungen werden nicht mehr übernommen (Commit `b3054b2`).
- `mobile/scripts/refreshRaceWiring.test.mjs` enthält drei statische Regressionstests; neuer Befehl `npm run test:refresh-race` (Commits `d324523`, `39f40bb`). Direkte GitHub-Quelltextprüfung: **18/18 Setter geschützt**, keine ungeschützten Setter im zentralen `refresh()`, Fehlermeldung und Haushaltswechsel-Invaliderung geprüft. **Node-Tests NOT_RUN**; tatsächliche parallele SQLite-/Expo-Geräteabläufe nicht geprüft. Unabhängige Ladevorgänge außerhalb `refresh()` können eigene Race-Condition-Prüfungen benötigen.

## Geschäftssuche: veraltete Fehlermeldungen unterdrückt (21.11.2026)
- `mobile/App.js`: die bestehende `live`-Kennzeichnung der asynchronen Geschäftssuche schützt jetzt auch den `catch`-Zweig. Beim Wechsel von Suchtext/Land oder beim Verlassen der Suche werden verspätete Fehler nicht mehr als irreführende aktuelle Fehlermeldung angezeigt (Commit `fe00c11`).
- `mobile/scripts/merchantLookupWiring.test.mjs`: zwei statische Tests für alte Ergebnisse, alte Fehler und Effekt-Abhängigkeiten (Commit `c413c85`); `npm run test:merchant-lookup` (Commit `f51a819`). **Node-Tests NOT_RUN**, kein Expo-/Geräte-E2E.

## Haushaltswechsel: bisherige Finanzdaten sofort aus Anzeige entfernen (21.11.2026)
- `mobile/App.js` leert bei `changeHousehold(next)` **vor** der Auswahl des neuen Haushalts die 18 zentralen Finanzdatenzustände einschließlich Bericht, Konten, Belegen, Sparzielen, gemeinsamen Beiträgen und Modulen. Zusätzlich werden `voiceQueryMetric`, `sharedDraft` und `documentPreview` geleert. Dies ergänzt die bereits vorhandene Absicherung gegen verspätete Antworten (Commit `fa3df4f`).
- `mobile/scripts/refreshRaceWiring.test.mjs` prüft die 21 Zustands-Resets vor `setHousehold(next)` und berücksichtigt die neuen Zwischenschritte; `mobile/scripts/voiceQueryWiring.test.mjs` entsprechend angepasst (Commits `45f10fb`, `ed4b3ac`). **Node-Tests NOT_RUN**, tatsächliche Expo-/Geräteabnahme offen. Weitere formularspezifische Eingaben außerhalb dieser 21 Zustände werden nicht pauschal zurückgesetzt.

## Haushaltswechsel: konto- und haushaltsgebundene Entwürfe zurücksetzen (21.11.2026)
- `mobile/App.js` verwirft beim Wechsel zusätzlich zu den zentralen Finanzdaten nun auch offene Buchungs-, Umbuchungs-, Sparziel- und Dokumentauswahlen: Konto-ID, Beleg, Geschäft, Buchungsbetrag/-beschreibung/-datum, Umbuchungskonten und -betrag, Sparziel-ID/-quelle/-betrag, Dokumentauswahl sowie Konto-/Fixkosten-/Darlehensbearbeitung. Idempotenz-Operationsschlüssel werden zurückgesetzt, und die App navigiert zur neutralen Übersicht (Commit `063c46c`).
- `mobile/scripts/refreshRaceWiring.test.mjs` prüft die 22 zusätzlichen Reset-Anweisungen vor `setHousehold(next)` (Commit `02833c4`). Veraltete Testannahme in `voiceQueryWiring.test.mjs` zum Bericht-Setter korrigiert (Commit `0b09b34`). **Node-Tests NOT_RUN**; keine Expo-/SQLite-/Geräte-E2E-Abnahme. Bereits laufende Schreiboperationen sind durch diese UI-Resets nicht automatisch abgebrochen und benötigen gesonderte Prüfung.

## Haushaltswechsel während laufender Buchung oder Umbuchung blockieren (21.11.2026)
- `mobile/App.js`: `changeHousehold(next)` kehrt bei bereits ausgewähltem Haushalt sofort zurück. Während `entrySavingRef.current` oder `transferSavingRef.current` gesetzt ist, wird der Wechsel **vor** den UI-Resets blockiert und eine verständliche Meldung angezeigt. Dadurch bleiben Haushaltskontext, Operationsschlüssel und Entwürfe bis zum Abschluss dieser zwei Schreibvorgänge erhalten (Commit `e3e19e6`).
- `mobile/scripts/refreshRaceWiring.test.mjs`: statischer Regressionstest prüft die Reihenfolge des Schreib-Guards vor Resets und `setHousehold` (Commit `cf36034`). **Node-Tests NOT_RUN**, Expo-/SQLite-/Geräte-E2E offen. Andere asynchrone Schreibvorgänge (z. B. Konto-, Sparziel-, Dokument- oder Budgetoperationen) sind durch diesen spezifischen Guard nicht abgedeckt und müssen gesondert abgesichert werden.

## Haushaltswechsel-Sperre auf fünf weitere Finanzschreibvorgänge erweitert (21.11.2026)
- `mobile/App.js`: `otherFinancialWritesRef` zählt laufende Speicheroperationen für `saveAccount`, `saveCost`, `saveBudget`, `saveSavingsGoal` und `saveSavingsDeposit`. Jeder dieser Vorgänge erhöht den Zähler vor `try` und vermindert ihn in `finally`; `changeHousehold` blockiert den Wechsel bei positivem Zähler zusätzlich zu Buchungen und Umbuchungen (Commit `c217baa`).
- `mobile/scripts/refreshRaceWiring.test.mjs` prüft die zusätzlichen fünf Guards und den erweiterten Wechsel-Guard (Commits `689a6cf`, `ee37067`). **Node-Tests NOT_RUN**; keine echte SQLite-/Expo-Geräteabnahme. Andere Schreiboperationen wie Darlehen, Dokumentimporte oder Stornierungen sind noch nicht durch den neuen Zähler geschützt.

## Haushaltswechsel auch während Darlehen, gemeinsamer Planung und Dokumentimport blockieren (21.11.2026)
- `mobile/App.js`: `saveLoan`, `saveJointAmounts` und `saveJointCategory` verwenden jetzt ebenfalls `otherFinancialWritesRef` mit Freigabe in `finally`. Der Haushaltswechsel-Guard prüft zusätzlich den bereits vorhandenen `documentImportBusyRef`, der Kopieren/Verifizieren/Zuordnen von Dokumenten umfasst (Commit `33a59be`).
- `mobile/scripts/refreshRaceWiring.test.mjs` prüft die drei neuen Schreib-Guards und den Dokumentimport-Guard auf Quellcode-Ebene (Commit `ce72cb1`). **Node-Tests NOT_RUN**, Expo-/SQLite-/Geräte-E2E offen. Andere asynchrone Schreibpfade (z. B. Stornierungen, Lösch-/Wiederherstellungsvorgänge) noch separat prüfen.

## Haushaltswechsel-Sperre für bestätigte Stornierungen und Rücknahmen (21.11.2026)
- `mobile/App.js`: Die bestätigten Aktionen `confirmVoidBooking`, `confirmReverseTransfer` und `confirmSavingsReversal` erhöhen `otherFinancialWritesRef` vor dem asynchronen Datenbankaufruf und vermindern den Zähler im `finally` nach `refresh`. Damit ist der Haushaltswechsel auch während Buchungsstornierung, Umbuchungsrücknahme und Sparziel-Einzahlungsrücknahme gesperrt (Commit `5fc73f8`).
- `mobile/scripts/refreshRaceWiring.test.mjs`: statischer Regressionstest für die drei bestätigten Rücknahmen (Commit `6e4e6fa`). **Node-Tests NOT_RUN**, Expo-/SQLite-/Geräte-E2E offen. Bestätigungsdialoge, die vor einem Haushaltswechsel geöffnet wurden, sowie andere Lösch- und Wiederherstellungswege sind separat zu prüfen.

## Vor Haushaltswechsel geöffnete Stornierungsdialoge entwerten (21.11.2026)
- `mobile/App.js`: `confirmVoidBooking`, `confirmReverseTransfer` und `confirmSavingsReversal` erfassen beim Öffnen die Haushalts-ID und `reportGenerationRef.current`. Der bestätigende Callback prüft vor dem Schreib-Guard, ob die Generation noch gilt. Bei einem zwischenzeitlichen Haushaltswechsel wird der Vorgang mit Hinweis abgebrochen; die DB-Funktion verwendet die erfasste Haushalts-ID (Commit `bfef527`).
- `mobile/scripts/refreshRaceWiring.test.mjs`: statische Regression für die drei Dialog-Callbacks, Generationsprüfung vor Schreibstart und gebundene Haushalts-ID (Commit `9de164b`). **Node-Tests NOT_RUN**; Expo-/SQLite-/Geräte-E2E offen. Andere Bestätigungsdialoge und Dokument-Lösch-/Wiederherstellungsvorgänge separat prüfen.

## Dokument entfernen/wiederherstellen gegen Haushaltswechsel absichern (21.11.2026)
- `mobile/App.js`: `confirmDocumentRemoval` übergibt erfasste Haushalts-ID und Generation an `removeLocalDocument`; bei veralteter Auswahl wird vor DB-Zugriff abgebrochen. Der Dokument-Wiederherstellungsdialog erfasst ebenfalls die Generation und prüft sie vor dem Start. Beide asynchronen Schreibpfade halten `otherFinancialWritesRef` bis `finally` und verwenden die ursprüngliche Haushalts-ID (Commit `a2fd9d1`).
- `mobile/scripts/refreshRaceWiring.test.mjs`: zwei statische Regressionstests für veraltete Dokument-Dialoge und laufende Schreibsperren (Commit `edeebad`). **Node-Tests NOT_RUN**; Expo-/SQLite-/Geräte-E2E offen. Dokumentauswahl über Kamera/Dateipicker, die während eines Haushaltswechsels offen ist, muss gesondert geprüft werden.

## Kamera-, Foto- und Dateipicker nach Haushaltswechsel entwerten (21.11.2026)
- `mobile/App.js`: `chooseDocument` und `chooseEntryReceipt` erfassen vor dem asynchronen Picker-Aufruf `reportGenerationRef.current`. Bei später eintreffendem Picker-Ergebnis nach Haushaltswechsel wird `setPickedDocument` bzw. `setEntryReceipt` nicht mehr ausgeführt. Auch verspätete Picker-Fehlermeldungen werden nicht mehr angezeigt (Commit `226267b`).
- `mobile/scripts/refreshRaceWiring.test.mjs`: statischer Regressionstest für beide Picker-Pfade (Commit `68ce635`). **Node-Tests NOT_RUN**; Expo-/SQLite-/Geräte-E2E offen. Native Picker-Lebenszyklen müssen auf einem echten Gerät geprüft werden.

## Demo-Modus meldet keinen erfolgreichen Haushaltswechsel bei laufendem Schreibvorgang (21.11.2026)
- `mobile/App.js`: `changeHousehold` liefert `true` für unveränderten oder erlaubten Haushalt und `false` bei aktiver Schreibsperre. `startDemo` zeigt „Demo bereit“ nur nach angenommenem Haushaltswechsel (Commit `3c8b72e`).
- `mobile/scripts/refreshRaceWiring.test.mjs`: statischer Regressionstest für Demo-Erfolgsmeldung und Rückgabewerte (Commit `a7e171a`). 13 gezielte Quellcodeprüfungen für vorherige Guards waren erfolgreich; **Node-Tests NOT_RUN**, Expo-/SQLite-/Geräte-E2E offen.

## Quellcode-Regressionstests gegen aktuellen GitHub-Stand ausgeführt (21.11.2026)
- `mobile/scripts/refreshRaceWiring.test.mjs`: veraltete Assertion für bestätigte Rücknahmen an die bereits vorhandene Haushaltsgenerationsprüfung angepasst (Commit `edf5636`).
- Alle **14 Test-Callbacks** der Datei gegen die aktuelle `mobile/App.js` in einem isolierten JavaScript-V8-Harness ausgeführt: **14 bestanden, 0 fehlgeschlagen**. Die Assertions `ok`, `match`, `doesNotMatch` wurden in diesem Harness ausgeführt; **kein regulärer `node --test`-Lauf** und keine Expo-/SQLite-/Geräteabnahme. Als nächstes die tatsächliche Node-Testausführung in einer lokalen Checkout-Umgebung nachholen.

## Haushaltswechsel bei gemeinsamen Budget- und Einstellungsschreibvorgängen sperren (21.11.2026)
- `mobile/App.js`: `removeJointCategory`, `toggleModule` und `changeDetail` verwenden nun `otherFinancialWritesRef` mit `finally`-Freigabe, sodass laufende gemeinsame Budgetlöschung und haushaltsbezogene Einstellungen den Haushaltswechsel blockieren (Commit `a23107e`).
- `mobile/scripts/refreshRaceWiring.test.mjs`: neue statische Regression für diese drei Schreibpfade (Commit `15e352f`). Alle **15 Test-Callbacks** der aktuellen Datei gegen aktuelle GitHub-`App.js` im isolierten JavaScript-V8-Harness ausgeführt: **15 bestanden, 0 fehlgeschlagen**. **Kein regulärer `node --test`-Lauf**, keine Expo-/SQLite-/Geräte-E2E.

## Kategorienschreibvorgänge halten Haushaltssperre (21.11.2026)
- `mobile/App.js`: `saveCategory` und `saveCategoryRename` halten die bestehende `otherFinancialWritesRef`-Sperre vom ersten asynchronen DB-Zugriff bis nach `listCategories()` (Commit `5ee9fb9`, separater Branch `fix/household-category-write-lock-2026-11-21`). Bei laufendem Schreiben wird der Haushaltswechsel wie für andere Finanzänderungen blockiert.
- `mobile/scripts/refreshRaceWiring.test.mjs`: ein weiterer Test für beide Kategorie-Funktionen, Sperrreihenfolge und `finally` (Commit `3558b77`). Datei nun 16 Test-Callbacks, **nicht als Node-Test ausgeführt**.
- Zwei gezielte Checks direkt auf der im GitHub-Branch gespeicherten App-Datei: **2/2 SOURCE_CHECK_PASS**. **NODE NOT_RUN**, **SQLITE NOT_RUN**, **EXPO NOT_RUN**, **GERÄTE-E2E NOT_RUN**.
- Zusätzlich sämtliche **16/16 Quellcode-Test-Callbacks PASS** in isoliertem V8-Harness mit unverändertem GitHub-Testinhalt und App-Quelltext; **kein Node-`--test`-Nachweis**.
- Testweg blockiert: in der verfügbaren Node-22.16.0-Umgebung schlägt `git ls-remote` wegen GitHub-DNS fehl. Nächster regulärer Test im vollständigen Checkout: `cd mobile && npm run test:refresh-race` sowie `npm run test:all`. Kein Merge, Deploy oder Live-Dateneingriff.

## Geschäftsanlage und Demo-Initialisierung gegen Haushaltswechsel gesichert (21.11.2026)
- `mobile/App.js` (Commit `bb26873`): `addMerchant` sperrt den Haushaltswechsel während SQLite-Schreiben und Nachlesen; `startDemo` verhindert konkurrierendes Demo-Seeding und hält einen Schreib-Guard während der asynchronen Initialisierung. Der Wechsel in den Demo-Haushalt erfolgt erst nach Freigabe des eigenen Guards.
- `mobile/scripts/householdSwitchRuntime.test.mjs` (Commit `0532f66`) prüft vier Verhaltensfälle mit verzögerten Promises und künstlichen Fehlern. **4/4 PASS im isolierten V8-Harness**. `npm run test:refresh-race` bindet diese Tests jetzt zusätzlich ein (Commit `2fd2426`). Bestehende Source-Assertions erneut **16/16 PASS**. Insgesamt **20/20 isolierte JavaScript-Prüfungen**, keine reguläre Node-/SQLite-/Expo-/Geräteabnahme.
- Originalcheckout/Node-Tests und A01–A08, B01–B06 bleiben **NOT_RUN**. Kein Merge nach `main`, kein Render-Deploy; ausschließlich fiktive Testdaten.
