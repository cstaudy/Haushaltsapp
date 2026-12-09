# Praktische Abnahme – 30.11.2026

## Echte Expo-/React-Native-App

## Nachtrag: echte anpassbare Startseite

- **Implementiert:** Die echte Startseite rendert Kontostände, fällige Zahlungen, Budgets, Sparziele/Rücklagen, letzte Buchungen und Finanzverlauf aus lokalen SQLite-Daten. Haustierplanung ist als echtes Planungsmodul zuschaltbar; Vorschauwerte wurden nicht eingebettet.
- **Implementiert:** Modulreihenfolge, Aus-/Einblenden, Standardansicht und Reset werden je Haushalt in `household_modules` gespeichert. Die Migration ergänzt `position`, ohne Finanzdaten zu verändern. Browser-Drag-and-drop und barrierearme Auf-/Ab-Schaltflächen benutzen dieselbe persistente Reihenfolge.
- **PASS:** Reale Browser-App auf `http://127.0.0.1:8082`: Modul ausblenden, Reihenfolge über Auf-/Ab-Steuerung ändern, Seite neu laden und Reihenfolge wiederfinden, danach Standardansicht wiederherstellen; keine Browserfehler. Screenshot: `product-app-home-modules-configured.png`.
- **PASS:** `emulator-5554` zeigt in der echten Android-App die Startseite, fünf beschriftete Hauptbereiche, `Startseite anpassen` und die realen Modulkennzahlen in der Accessibility-Hierarchie. `emulator-5556` bleibt wegen des sichtbaren Android-Dialogs `System UI isn't responding` blockiert; es wurden weder App- noch Emulator-Daten gelöscht.
- **OFFEN:** Der vollständige Zwei-AVD-UI-Nachweis für Konflikt, Offline-Replay, Löschsynchronisierung, Rechteentzug und Haushaltstrennung ist weiterhin nicht abgeschlossen. Der isolierte Backend-Lauf bleibt davon getrennt.
- **PASS:** Der abschließende Lauf `node scripts/run-full-regression.cjs` meldet **994/994 PASS**; `npm audit` meldet 0 Schwachstellen und der Secret-Scan findet keine Hochrisiko-Schlüsselmuster.

## Nachtrag: Finanzkontext und synthetischer Mehrmonats-Haushalt

- **PASS:** Die echte Android-App zeigt mit `Synthetik · Mehrmonats-Haushalt` sechs Monate synthetischer Einnahmen und Ausgaben. Sichtbar geprüft: Kontostand **9.845,00 €**, verfügbares Kontogeld **8.175,00 €**, offene fällige Zahlungen **1.670,00 €** und geplante Rücklagen **1.781,00 €**.
- **PASS:** Der Screenshot `product-app-android-multimonth-finance.png` wurde aus der laufenden App erzeugt; keine Vorschauwerte oder echten Finanzdaten.
- **PASS:** Der System-UI-Dialog auf `emulator-5556` wurde nicht durch App-Schließung oder Datenlöschung behandelt. „Wait“, lokaler Metro-Reverse und ein normaler App-Neustart stellten den App-Fokus wieder her.
- **OFFEN:** Gemeinsame Daten werden weiterhin über `SharedHouseholds` und die autorisierten Backend-Projektionen geführt; die neue lokale Finanzübersicht ist bewusst privat. Eine vollständige gemeinsame Übersicht in allen lokalen Unteransichten ist noch Folgearbeit.

Die Nachweise in docs/ui-screenshots/ stammen aus der laufenden echten App, nicht aus docs/design-preview/:

- product-app-overview-light.png: Browser, Desktop, synthetischer Haushalt
- product-app-mobile-overview-light.png: Browser, Smartphone-Breite, synthetischer Haushalt
- product-app-settings-dark-coral.png: Browser, Desktop, Dunkelmodus und Koralle
- product-app-android-overview.png: Android-AVD, synthetischer Startzustand

Der Browserlauf hat die App über http://127.0.0.1:8082 geöffnet, auf Meine Finanzen gewartet, die fünf Hauptbereiche gefunden und Darstellung/Akzentfarbe bedient. Keine JavaScript- oder Konsolenfehler wurden festgestellt. Desktop verwendet die linke Navigation, Smartphone die beschriftete untere Navigation.

Der Android-Debug-Build wurde mit npx expo run:android --device emulator-5554 erstellt, installiert und auf app.haushalt.planer/.MainActivity geöffnet. sys.boot_completed=1; die Accessibility-Hierarchie enthält die Finanzbereichsschalter und alle fünf Hauptnavigationen.

## Web-SQLite und Speicher

- Expo exportiert SQLite-WASM und den Worker erfolgreich.
- mobile/metro.config.js setzt COOP/COEP für Metro-Bundle-Anfragen.
- Die echte App initialisiert im Browser erfolgreich und persistiert die Darstellungseinstellungen über localStorage; SecureStore wird im Browser nicht angefordert.
- Der Expo-HTML-Einstieg der verwendeten SDK-58-Entwicklungsserverversion liefert die Header bei der Root-HTML-Antwort nicht weiter, obwohl Bundle-Antworten sie enthalten. Das ist für einen geeigneten statischen/Proxy-Host vor produktionsnaher Web-Abnahme weiter zu verifizieren.

## Android-Tooling

- SDK, Build Tools, Emulator und WHPX sind vorhanden.
- Der ADB-Daemon startet außerhalb der eingeschränkten Prozessumgebung auf Port 5037.
- emulator-5554 ist als device verbunden.
- Es wurden keine AVD-Dateien, App-Datenbanken oder Emulator-Daten gelöscht.

## Nachtrag nach Unterpanel-Übertragung

- Cloud, Profil, Planung, Sprachaufnahme sowie gemeinsame Konten und Buchungen verwenden nun den zentralen Theme-Kontext statt fester Farbwerte.
- Der gemeinsame Finanzbereich hat einen eigenen Kontexttitel und weist ausdrücklich darauf hin, dass gemeinsame Kontostände nicht automatisch persönlich verfügbares Geld sind.
- Die Dunkelmodus-Sichtprüfung fand einen Kontrastfehler bei ausgewählten hellen Flächen; Auswahltext und Bereichsschalter wurden korrigiert. Die neuen Nachweise sind product-app-settings-dark-coral.png, product-app-settings-dark-violet.png und product-app-shared-context-desktop.png.

## Tests

## Aktueller Nachtrag - Finanzkontext und nativer Zwei-AVD-Gate - 30.11.2026

- **Regression:** `node scripts/run-full-regression.cjs` **1004/1004 PASS**; gezielte Finanz-/Planungstests **14/14 PASS**.
- **Finanzbereich:** `ownerUserKey` wird vom App-Kontext an Berichte und Periodenvergleiche weitergegeben. Private Datensaetze anderer Benutzer werden in den fachlichen SQL-Abfragen ausgeschlossen; gemeinsame Datensaetze bleiben separat. Das Vergleichsende entspricht nun exakt dem ausgewaehlten letzten Tag.
- **Native Symbole:** `react-native-svg` wird explizit in Gradle und `MainApplication` registriert. Der Build kompiliert das Modul; die fruehere `RNSVGPath`-Laufzeitstoerung trat nach der Verknuepfung nicht mehr auf.
- **Zwei-AVD-Gate:** `node scripts/run-two-avd-native-ui.cjs` wurde tatsaechlich mit `emulator-5554` und `emulator-5556` ausgefuehrt. Es wurden keine Daten geloescht oder zurueckgesetzt. Beide AVDs melden `device`, die Activity ist fokussiert und der Prozess laeuft; gleichzeitig meldet die Systemdiagnose auf beiden Geraeten eine System-/Launcher-ANR und keine zugaengliche App-Oberflaeche.
- **Aktueller Status:** Die acht nativen Szenarien bleiben deshalb **BLOCKED**. Es gibt keinen falschen UI-PASS. Sobald die Systemoberflaeche wieder responsiv ist, kann der neue Gate-Lauf als Vorbedingung fuer die kurzen Szenarien wiederverwendet werden.
- **Sicherheit:** npm Audit **0 vulnerabilities**, Secret-Scan **PASS**, `git diff --check` **PASS**, iOS unter Windows **NOT_RUN**.

- node scripts/run-full-regression.cjs: **991/991 PASS**
- npx expo export --platform web: **PASS**
- lokaler Android-Debug-Build und Installation: **PASS**
- iOS unter Windows: **NOT_RUN**, keine Apple-Toolchain
- vollständiger Zwei-AVD-UI-Lauf: weiterhin **NOT_RUN/BLOCKED**, da nur ein AVD verbunden war

## Aktueller Verifikationsnachtrag – echte Produktaufnahme und Finanzkorrektur

- **PASS:** `node scripts/run-full-regression.cjs` meldet **1002/1002 PASS**; die gezielten Finanz-/Recovery-Tests bestehen mit **17/17**.
- **PASS:** `npx.cmd expo export --platform web` bündelt SQLite-WASM und Worker erfolgreich. Der isolierte Edge-/Playwright-Lauf meldet **2/2 PASS**; der Mobile-Audit meldet **0 vulnerabilities**.
- **PASS:** Die Rücklagenberechnung zieht `matchedReserveCents` nicht mehr von zukünftigen Rücklagen ab. Fehlende Fälligkeitsanker bleiben ausdrücklich unberücksichtigt; ungültige Anker werden abgewiesen. `first_due_on` wird in SQLite und Backup migriert.
- **PASS:** Der zentrale Android-Debug-Build wurde erfolgreich erstellt und ohne Datenreset auf `emulator-5554` und `emulator-5556` installiert. Beide AVDs zeigen die echte App mit synthetischen Mehrmonatsdaten; die neue Galerie enthält Start, Finanzen, Erfassen, Planung und Mehr für beide Geräte.
- **PASS:** Die frühere React-Native-`SafeAreaView`-Warnung ist im App-Code beseitigt. In den Logcat-Filtern wurden keine App-`SafeAreaView`-/ReactNativeJS-Fehler gefunden; verbleibende Gradle-/Expo-Deprecation-Hinweise stammen aus der SDK-/Plugin-Kette und wurden nicht verschleiert.
- **OFFEN:** Der vollständige native UI-Nachweis für konkurrierende Änderungen, Konfliktlösung, Offline-Replay, Löschsynchronisierung, Rechteentzug und Haushaltstrennung ist weiterhin nicht abgeschlossen. Backend-11/11 ersetzt diesen Gerätebeweis nicht.
- **NOT_RUN:** iOS/Apple-Toolchain, reale Geräte und echte Audioaufnahme. Cloud-Default, Deployment und produktive Aktivierung bleiben deaktiviert.

Historische Ergebnisse in docs/ABNAHMEMATRIX-7-PHASEN.md und früheren Abnahmeberichten bleiben unverändert; dieser Nachweis beschreibt ausschließlich den Stand dieses Arbeitspakets.
-
## Nachtrag: Zwei verbundene AVDs

- `emulator-5554` und `emulator-5556` sind als `device` verbunden. Der geprüfte lokale Debug-APK wurde auf dem zweiten AVD ohne Zurücksetzen vorhandener Daten installiert.
- `node scripts/run-two-user-isolated-test.cjs`: **11/11 PASS** mit In-Memory-Datenbank und ausschließlich synthetischen Testidentitäten.
- Die vollständige native UI-Abnahme der fünf offenen Sequenzen bleibt **NOT_RUN**; Geräteverbindung und API-Nachweis ersetzen keinen sichtbaren UI-Gerätenachweis.
## Aktueller Verifikationsnachtrag - 30.11.2026

- **Gesamtregression:** `node scripts/run-full-regression.cjs` **1000/1000 PASS** (609/609 Root CJS, 12/12 Root ESM, 20/20 Mobile CJS, 282/282 Mobile ESM, 77/77 Backend).
- **Web/Sicherheit:** Expo-Webexport PASS; npm Audit **0 vulnerabilities**; Manifest-JSON, `git diff --check` und Secret-Scan PASS.
- **Finanzlogik:** Monats-Istwerte sind monatsbezogen; Plan-/Ist-Abgleich erkennt bezahlte Fixkosten nur bei eindeutiger Zuordnung und zieht sie nicht nochmals ab. Die neue persönliche Modulpräferenztabelle wird durch die SQLite-Integration gegen zwei Benutzerprofile geprüft.
- **Echte Android-App:** Der synthetische Mehrmonats-Haushalt mit zwei Personen, Konten, Gehältern, Ausgaben, Fixkosten, Abos, Kredit, Haustier, Budgets, Sparziel und Dokumentfixture ist auf `emulator-5554` sichtbar. Screenshot: `docs/ui-screenshots/product-app-android-multimonth-finance.png`.
- **Zweiter AVD:** `emulator-5556` wurde ohne Datenlöschung aus dem System-UI-Fehler durch Warten, Loopback-Reverse und Neustart wieder in `app.haushalt.planer/.MainActivity` gebracht. Beide Geräte melden `device`.
- **Offen:** Kein vollständiger UI-Nachweis der fünf Zwei-AVD-Szenarien; der isolierte 11/11-Backendlauf wird nicht als UI-Nachweis gewertet. iOS/Apple-Toolchain bleibt NOT_RUN.

## Aktueller Nachtrag – 30.11.2026 – echte App und Finanzkontext

### Fachliche Umsetzung

- Die Finanzzusammenfassung arbeitet mit dem gewählten Finanzbereich und schließt unmarkierte oder unbekannte Datensätze außerhalb des ausdrücklich lokalen synthetischen Seeders aus.
- Kontostand, verfügbares Kontogeld, offene fällige Zahlungen, reserviertes Geld, monatlicher Ist-Überschuss und prognostizierter Monatsüberschuss werden getrennt geführt.
- Wiederkehrende Pläne werden über `first_due_on`/`firstDueOn` auf den tatsächlichen Fälligkeitsmonat geprüft. Bereits zugeordnete und bezahlte Fixkosten werden nicht nochmals als offene Zahlung berücksichtigt.
- Die SQLite-Integration und Backup-Wiederherstellung decken die benutzerbezogene Startseitenkonfiguration mit `household_id`, `user_key` und `module_key` ab.

### Plattform- und Produktnachweis

- Expo-Webexport mit WASM/Worker: **PASS**. Der Android-Codegen-Fehler von `react-native-svg` wurde behoben; der Debug-Build wurde auf beiden vorhandenen AVDs installiert.
- Die echte App wurde mit dem synthetischen Mehrmonats-Haushalt auf `emulator-5554` geöffnet. Die sichtbaren Werte waren Kontostand € 9.845,00, verfügbares Kontogeld € 8.175,00, offene fällige Zahlungen € 1.670,00 und nach Zahlungen/Rücklagen € 7.919,83.
- Neue echte App-Aufnahmen: `docs/ui-screenshots/actual-app-android-5554-seeded-finance.png`, `actual-app-android-5554-more.png` und `actual-app-android-5556-current.png`. Die Galerie ist `docs/ui-screenshots/actual-app-gallery-2026-11-30.html`; alle Fixtures sind synthetisch.
- Auf beiden AVDs wurden die synthetischen Testpersonen und der gemeinsame Bereich sichtbar aufgerufen; Aktualisieren und der bestätigte leere Synchronisationslauf wurden ausgeführt.

### Zwei-Nutzer-Abnahme

- Isolierter Backend-Vertrag mit Loopback und In-Memory-Datenbank: **11/11 PASS**.
- Sichtbar ausgeführt: Testperson 1/2, gemeinsamer Bereich, Aktualisierung und Synchronisationsdialog.
- **NOT_RUN:** vollständige native UI-Sequenzen für konkurrierende Änderung/Konfliktauflösung, Offline-Replay, Löschsynchronisierung, Rechteentzug und Haushaltstrennung. Der Backendlauf wird ausdrücklich nicht als UI-Nachweis gezählt.

### Sicherheits- und Regressionsstatus

- Gesamtregression: **1000/1000 PASS**.

## Aktueller Verifikationsnachtrag – Produktoberfläche und Planung

- **PASS:** `node scripts/run-full-regression.cjs` meldet **1003/1003 PASS**; die gezielten Kontrasttests bestehen für vier Akzentfarben in Hell- und Dunkelmodus.
- **PASS:** Webexport, Browser-Praxisprüfung (**2/2 PASS**), isolierter Zwei-Nutzer-Fachlauf (**11/11 PASS**), Secret-Scan und `git diff --check`.
- **PASS:** Android-Debug-Build erfolgreich; der aktuelle APK wurde auf `emulator-5554` und `emulator-5556` aktualisiert, ohne App- oder Emulator-Daten zu löschen.
- **PASS:** Echte Android-Aufnahmen zeigen die korrigierte Finanzhierarchie mit kontrastreichen Kontokarten, prominentem verfügbarem Betrag, getrennten Kennzahlen, bereinigter Haushaltsanzeige und kompakter Buchungserfassung. Die aktuelle Galerie enthält zusätzlich Startseite, Erfassung und Planung mit synthetischen Mehrmonatsdaten.
- **PASS:** Planung zeigt gespeicherte Kostenpläne, Haustierpläne und Szenarien zuerst als Zusammenfassung. Umfangreiche Formulare werden je Bereich über eine Schaltfläche geöffnet. Mojibake in den Planungsbeschriftungen wird zentral in `ThemeText` repariert.
- **WARNUNG:** Expo/Gradle meldet weiterhin SDK-/Plugin-Deprecations (`android.newDsl`, `android.builtInKotlin`, Legacy-Variant-APIs). Diese stammen aus der Toolchain und wurden nicht unterdrückt; eine Breaking-freie Aktualisierung ist ein separates Upgrade-Arbeitspaket.
- **OFFEN:** Der vollständige sichtbare native Zwei-AVD-Nachweis für Konfliktlösung, Offline-Replay, Löschsynchronisierung, Rechteentzug und Haushaltstrennung ist weiterhin nicht abgeschlossen. Der 11/11-Fachlauf ersetzt diesen UI-Nachweis nicht.
- npm Audit: **0 vulnerabilities**; Manifestprüfung, `git diff --check` und Secret-Scan: **PASS**.
- iOS unter Windows: **NOT_RUN**. Cloud-Default, produktive Aktivierung, Deployment, automatische Löschung und `main` bleiben ausgeschlossen.

## Aktueller Nachtrag - nativer Runner v2 und Emulator-Diagnose - 30.11.2026

- **AKTUELLER BROWSER-NACHWEIS:** `scripts/browser-two-user-ui-test.cjs` startet je Szenario ein frisches Loopback-Testbackend mit In-Memory-Datenbank und zwei isolierte Playwright-Kontexte. Der echte Transportlauf erreicht **8/8 PASS**: Identitaeten, konkurrierende Aenderung/Konflikt, Offline-Replay ohne Doppelbuchung, bestaetigte synthetische Loeschsynchronisierung, Kontenfreigabe, Rechteentzug, Haushaltstrennung und Schutz privater Daten.
- **AKTUELLER GATE-STAND:** `node scripts/run-full-regression.cjs` erreicht **1007/1007 PASS**; der Expo-Webexport, `expo-doctor` mit **20/20**, PowerShell-Syntaxpruefung, `git diff --check`, Secret-Scan und npm Audit mit **0 vulnerabilities** sind PASS.
- **SICHERHEIT:** Der Browsernachweis verwendet echte authentifizierte Requests gegen `/test/login`, `/me`, `/sync/snapshot` und geschuetzte Haushalts-/Personen-Endpunkte. Der Testheader ist nur im synthetischen Loopback-Zwei-Nutzer-Modus fuer CORS zugelassen; die produktive Cloud-Konfiguration bleibt unveraendert.
- **REGRESSIONSSCHUTZ:** `scripts/browser-two-user-ui-test.test.cjs` verhindert eine Rueckkehr zu Preview-/localStorage-Fixtures und verlangt HTTP-409-/HTTP-403-Nachweise fuer Konflikt und Rechteentzug.
- **LOKALER START:** `scripts/start-local-app.ps1` und `docs/LOKALE-APP-START.md` bieten einen reproduzierbaren Start fuer die echte Expo-App sowie den isolierten Zwei-Nutzer-Testmodus. Cloud-Backup bleibt deaktiviert; es werden keine Daten geloescht.
- **ABHAENGIGKEITEN:** `fast-xml-parser` ist im Mobile-Lockfile auf `5.12.1` festgelegt. Der lokale Dependency-Tree zeigt diese Version; der autorisierte npm Audit meldet **0 vulnerabilities**. Es wurde kein automatisches Audit-Fix und kein CLI-Major-Upgrade ausgefuehrt.
- **OFFEN:** Der Browsernachweis ersetzt nicht den nativen Android-Nachweis. Aktuell steht nur ein stabiler AVD fuer belastbare UI-Ausfuehrung zur Verfuegung; die sichtbaren Zwei-AVD-Szenarien bleiben getrennt als BLOCKED/NOT_RUN dokumentiert. Eine Android-zu-Browser-Kombination wurde nicht als bestanden behauptet.

- **REGRESSION:** Nach dem Runner-Gate-Test umfasst `node scripts/run-full-regression.cjs` **1005/1005 PASS** (Root CJS 610, Root ESM 12, Mobile CJS 20, Mobile ESM 286, Backend 77).
- **PASS:** `scripts/run-two-avd-native-ui.cjs` ist jetzt ein tatsächlicher UI-Runner. Er liest die Accessibility-Hierarchie, filtert unsichtbare/off-screen Knoten, scrollt lange React-Native-Ansichten, führt sichtbare Taps und Eingaben aus und bestätigt native Dialoge ausdrücklich. Ein bestehendes synthetisches Konto wird nur über die UI abgemeldet; App-, Emulator- und Datenbankdaten werden nicht gelöscht.
- **PASS:** Auf `emulator-5560` wurde der echte Dev-Client-Fluss ausgeführt: Finanzbereich öffnen, bestehende synthetische Sitzung über „Nur dieses Gerät abmelden“ beenden, Testperson 1 anmelden, Haushaltsbereich prüfen und Daten aktualisieren. Ergebnis `owner-session: PASS`, alle fünf geplanten UI-Schritte beobachtet.
- **PASS:** `scripts/browser-two-user-ui-test.cjs` verwendet zwei isolierte Playwright-Kontexte mit unterschiedlichen synthetischen Benutzern. Die private Datentrennung besteht; Synchronisierungs-, Konflikt-, Lösch-, Rechteentzugs- und Trennungsflüsse bleiben im Browser **NOT_RUN**, weil die statische Browser-Fixture keinen echten Transport simuliert.
- **BLOCKED:** Ein zweites API-35-AVD konnte parallel nicht stabil gestartet werden. Der Emulator meldete wiederholt einen geschützten globalen Feature-Flags-Lock (Fehler 5); der bestehende Lite-AVD blieb unverändert. Es wurden keine AVD-, App- oder Datenbankdaten gelöscht.
- **DIAGNOSE:** Der laufende Lite-AVD beansprucht rund 1 GB Working Set und zeigt im App-Gfx-Dump 94,27 % janky frames. API 35 erzwingt mindestens 2,5 GB AVD-RAM, sodass zwei parallele AVDs auf dem 16-GB-Host unter aktueller Last nicht belastbar sind. `dumpsys activity lastanr` meldete keinen protokollierten App-ANR; die beobachteten Hänger sind damit weiterhin ein Emulator-/Systemlastproblem, kein nachgewiesener App-Absturz.
- **OFFEN:** Ein vollständiger Zwei-AVD-UI-Nachweis der acht Szenarien ist mangels zweitem responsivem AVD nicht abgeschlossen. Der neue Runner bewertet fehlende Geräte als `BLOCKED`/`NOT_RUN` und nicht als PASS. Backend- und Browsernachweise bleiben getrennt.
- **SICHERHEIT:** Der autorisierte Mobile-NPM-Audit beendet sich bei `--audit-level=high` erfolgreich; die Registry meldet sieben transitive Low-Severity-Hinweise aus der Expo/React-Native-CLI-Abhängigkeit `fast-xml-parser`. Es wurde kein automatisches `npm audit fix` ausgeführt, weil es eine Toolchain-Aktualisierung mit möglichem Breaking-Change wäre. Die manuelle Quelltextprüfung ergab keine echten Secrets.
