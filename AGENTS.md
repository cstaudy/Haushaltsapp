# Haushaltsapp – dauerhafte Entwicklungsregeln

## Aktuelle ausdrückliche Auftraggeberfreigabe (11.12.2026)

- Diese Freigabe hat Vorrang vor abweichenden älteren Verboten oder Freigabevermerken in diesem Dokument und in historischen Statusberichten.
- Dauerhaft freigegeben sind projektbezogene Commits, normale Pushes auf `integration/complete-haushaltsapp-consolidation`, reguläre Merges geprüfter Entwicklungsstände nach `main`, automatische Bereitstellungen auf die bestehende Render-Test-PWA `haushaltsapp-expo-pwa-test` sowie Erstellung und Bereitstellung signierter Android-Test-APKs.
- Vor Push/Merge/Deploy müssen die jeweils relevanten Qualitäts- und Sicherheitsprüfungen erfolgreich sein. Keine verbindlichen Schutzregeln umgehen. Nicht ausgeführte Prüfungen bleiben `NOT_RUN` und blockieren eine Veröffentlichung, wenn sie für deren Sicherheit wesentlich sind.
- Diese Freigabe umfasst kein Produktivdeployment, keine produktiven Datenbankmigrationen, keinen Force-Push, keine Datenlöschung, keine zusätzlichen Kosten, keine echten Finanzdaten für Tests und keine Abschwächung von Sicherheitsmechanismen.
- Historische Einträge behalten ihren damaligen Wahrheitsgehalt, sind aber keine aktuellen Verbote. Der jeweils neueste datierte Arbeitsnachtrag und diese Freigabe bestimmen den aktiven Stand.

## Git und GitHub

- Zielbranch für geprüfte Entwicklungsstände: `integration/complete-haushaltsapp-consolidation`.
- Normale Pushes auf diesen Branch sind dauerhaft freigegeben. Vor jedem Push müssen relevante Tests und ein Secret-Scan erfolgreich sein.
- Kein Force-Push. Push auf `main` bleibt ausgeschlossen; geprüfte Stände dürfen nach erfolgreicher Qualitäts- und Sicherheitsprüfung regulär über einen Pull Request gemergt werden.
- Pull Request #43 darf auf dem bestehenden Entwicklungsbranch aktualisiert werden.

## Neon-Testumgebung

- Ausschließlich Projekt `green-rice-05247782`, Branch `dev-cloud-storage` (`br-quiet-base-bgggo9zw`) und Datenbank `haushaltsapp` verwenden.
- Cloud-Backup bleibt standardmäßig deaktiviert; keine produktive Aktivierung, Migration oder Bereitstellung.
- Nur synthetische Testdaten verwenden. Keine automatische Löschung bestehender Testobjekte.
- Direkten Neon-Host mit vollständiger TLS-Zertifikats- und Hostnamenprüfung verwenden; niemals TLS-Prüfungen umgehen oder den Pooler für diesen Test verwenden.
- Secrets ausschließlich über geschützte lokale Secret-Stores oder prozessgebundene Eingaben beziehen. Keine Secrets in Chat, Argumenten, Dateien, Logs oder Git.

## Qualität und Plattformen

- Nach Änderungen Regressionstests, Syntaxprüfung und Secret-Scan ausführen.
- Cloud-UI bleibt hinter dem Feature-Flag deaktiviert, solange keine ausdrückliche Testaktivierung für den isolierten Branch vorliegt.
- Android- und Browserprüfungen lokal durchführen, wenn Werkzeuge verfügbar sind. Reale iOS-Ausführung unter Windows ehrlich als `NOT_RUN` dokumentieren, sofern kein Apple-Gerät/Xcode verfügbar ist.
- Kostenpflichtige Dienste, echtes Finanzmaterial, Änderungen an `CFS-Zockt`, Produktivdeployment/-migration und automatische Löschung sind ausgeschlossen. Das automatische Deployment ausschließlich auf die freigegebene Render-Test-PWA ist erlaubt.

## Dauerauftrag und Abnahmematrix

- Die Auftraggeberfreigabe gilt dauerhaft für die selbstständige Bearbeitung aller sieben Phasen innerhalb dieser Sicherheitsgrenzen. Nach einem Arbeitspaket dokumentieren, testen und mit unabhängigen Aufgaben fortfahren; nicht auf eine weitere Zwischenfreigabe warten.
- Die zentrale Abnahmematrix steht in `docs/ABNAHMEMATRIX-7-PHASEN.md`. Ein Status darf nur mit nachvollziehbarem Quellcode-, Test- oder Gerätenachweis gesetzt werden.
- Geprüfte Commits dürfen auf `integration/complete-haushaltsapp-consolidation` gepusht und nach bestandenen relevanten Gates regulär nach `main` gemergt werden. Der Integrationsbranch darf die bestehende Render-Test-PWA `haushaltsapp-expo-pwa-test` automatisch aktualisieren. Force-Push, Produktivdeployment/-migration, echte Finanzdaten, kostenpflichtige Dienste und automatische Löschung bleiben ausgeschlossen.
- Historische BLOCKED-/NOT_RUN-Berichte bleiben als Verlauf erhalten; ein aktueller Abschnitt oder die Abnahmematrix hat Vorrang für den gegenwärtigen Status.

## Isolierter mobiler Cloud-UI-Test

- Der lokale Android-UI-Test darf den Loopback-Fixture-Transport nur mit `__DEV__` und `EXPO_PUBLIC_MOBILE_CLOUD_UI_TEST=1` aktivieren. Diese Testschalter dürfen nicht in produktive Builds oder produktive Konfigurationen übernommen werden.
- Die synthetische Recovery-Key-Übergabe erfolgt ausschließlich innerhalb des lokalen Fixture-Prozesses und des geschützten App-SecureStore. Schlüsselwerte dürfen weder als ADB-/CLI-Argument noch in Dateien, Logs oder Chat erscheinen.
- Beleg-/Dokument-Fixtures sind deterministisch, synthetisch und ausschließlich test-only. Der produktive Cloud-Default bleibt deaktiviert; iOS-Ausführung unter Windows ist ohne Apple-Toolchain als `NOT_RUN` zu dokumentieren.

## Verbindliche Design- und UX-Folgephase

- Nach der fachlichen Bearbeitung der sieben Phasen folgt eine eigenständige Design-/UX-Abnahme. Die verbindlichen Regeln stehen in `docs/DESIGN-UX-PHASE.md` und die Bildschirm-/Zustandsliste in `docs/SYNTHETIC-UI-SCREENSHOT-MANIFEST.md`.
- Die Auftraggeberfreigabe vom 11.12.2026 erlaubt die direkte, gezielte Überarbeitung der bestehenden App vor und während dieser Abnahme. Keine isolierten Designprototypen statt Produktänderungen. Neue und überarbeitete Funktionen müssen verständlich beschriftet, konsistent gruppiert, tastatur-/touchbedienbar und mit sicheren Fehler- und Bestätigungszuständen versehen sein.
- Screenshots und UI-Fixtures dürfen ausschließlich synthetische Daten enthalten. Keine echten Finanzdaten, Dokumente, Recovery-Schlüssel oder Secrets in Aufnahmen, Fixtures, Logs oder Git.
- Browser- und Android-Screenshotnachweise werden mit Plattform, Zustand, Fixture-Version und Commit dokumentiert. iOS unter Windows bleibt ohne Apple-Toolchain `NOT_RUN`.

## Aktueller autonomer Arbeitsstand 28.11.2026

- Der reproduzierbare lokale Gate-Befehl ist `node scripts/run-full-regression.cjs`. Der aktuelle Lauf umfasst Root CJS 602/602, Root ESM 12/12, Mobile CJS 20/20, Mobile ESM 264/264 und Backend 77/77: insgesamt 975/975 PASS.
- Fuer die isolierte Zwei-Nutzer-Android-Pruefung sind `MOBILE_TWO_USER_UI_TEST=1` und ein Loopback-Backend erforderlich. Die synthetischen Testkonten, Owner-/Member-Rollen und Haushaltsdaten duerfen nur in dieser Entwicklungsumgebung verwendet werden.
- Native OCR und Spracheingabe sind lokal eingebunden und bestaetigungspflichtig. Fehlt ein lokales Offline-Sprachmodell, muss die UI den Zustand als nicht verfuegbar anzeigen; kein Netzwerk-Fallback und keine automatische Buchung sind zulaessig.
- Dokumentimporte speichern nach erfolgreicher lokaler Kopie den SHA-256-Hash der tatsaechlichen Bytes. Hash- oder Pfadfehler bleiben fail-closed.
- Der Standardbuild bleibt ohne Cloud- und Zwei-Nutzer-Testflags deaktiviert. Browser-Realbetrieb, iOS unter Windows und reale Geraete bleiben `NOT_RUN`, bis geeignete externe Werkzeuge vorhanden und freigegeben sind.

## Aktueller autonomer Abnahmeabgleich 29.11.2026

- Der zentrale Gate-Befehl ist `node scripts/run-full-regression.cjs`; der aktuelle Lauf umfasst Root CJS 603/603, Root ESM 12/12, Mobile CJS 20/20, Mobile ESM 267/267 und Backend 77/77: insgesamt **979/979 PASS**. Die zusätzliche isolierte Browserprüfung ist `node scripts/browser-practical-test.cjs` mit temporärem Playwright-Runner und Edge-Profil: **2/2 PASS**.
- Die tatsächliche Android-Dokumentenauswahl wurde mit synthetischer PDF- und PNG-Datei durchgeführt. Native ML-Kit-OCR läuft lokal und schreibt Vorschläge erst nach ausdrücklicher Bestätigung. Das deutsche On-Device-Sprachmodell wurde installiert und der Recognizer gestartet; ohne Audioquelle bleibt Transkription `NOT_RUN`.
- Der aktuelle Neon-MCP-Read-only-Abgleich betrifft ausschließlich `green-rice-05247782` / `dev-cloud-storage` / `br-quiet-base-bgggo9zw` / `haushaltsapp`. Rollenattribute, SQL-Verifikationsfunktionen, drei aktive Immutability-Trigger und Backup-Zustände wurden geprüft. Der direkte aktuelle Neon-E2E ist nach gezieltem CLI-Refresh der bestehenden Credential und des Rollenpassworts **PASS**; keine automatische Löschung.
- `scripts/start-neon-cloud-test.ps1 -ValidateOnly` bleibt ohne Netzwerk erfolgreich. Der Pipe-Handoff schaltet bei einer autorisierten lokalen TTY-Eingabe die Konsolenechoausgabe temporär ab und stellt den vorherigen Modus im `finally` wieder her. Secrets dürfen trotzdem nie als Toolargumente, Datei, Log oder Kommandoargument erscheinen.
- Browser, Android, Neon-Read-only, npm Audit und Expo Doctor sind in `docs/PRAKTISCHE-ABNAHME-2026-11-29.md` und im aktuellen Nachtrag der `docs/ABNAHMEMATRIX-7-PHASEN.md` dokumentiert. Historische Status bleiben Verlauf; aktuelle Nachträge sind maßgeblich.

## Screenshot- und UX-Nachweis 29.11.2026

## Aktueller autonomer Arbeitsstand 30.11.2026 – reale anpassbare Startseite

- Die echte App enthält `HomeOverview` und `HomeModuleSettings` für Kontostände, fällige Zahlungen, Budgets, Sparziele/Rücklagen, letzte Buchungen, Finanzverlauf und Haustierplanung. Die Werte stammen aus bestehenden SQLite-Abfragen; keine synthetischen Vorschauwerte ersetzen Fachlogik.
- `household_modules.position` speichert die Reihenfolge getrennt vom Finanzbestand. Browser-Drag-and-drop sowie barrierearme Auf-/Ab-Steuerung und Reset verwenden dieselben validierten Layoutfunktionen.
- Browser-Reihenfolge/Reload/Reset und Android-Accessibility auf `emulator-5554` sind belegt. `emulator-5556` zeigt aktuell `System UI isn't responding`; daher bleibt der vollständige Zwei-AVD-UI-Nachweis offen.
- Der abschließende Gate-Lauf nach der Implementierung meldet `node scripts/run-full-regression.cjs` mit **994/994 PASS**; Mobile-Audit und Secret-Scan sind ebenfalls PASS.

## Aktueller autonomer Arbeitsstand 30.11.2026 – Finanzlogik und persönliche Startseite

- `mobile/src/financeContext.mjs` verwendet die bestehende Plan/Ist-Abstimmung für getrennte Kennzahlen: Kontostand, verfügbares Kontogeld, offene fällige Zahlungen, geplante Rücklagen und Monatsüberschuss werden nicht additiv vermischt.
- `household_module_preferences` speichert Startseitenreihenfolge und Sichtbarkeit mit `user_key`; die alte haushaltsweite Tabelle wird für `local-device` migriert und in Snapshot/Restore rückwärtskompatibel behandelt.
- `ensureSyntheticMultiMonthHousehold()` ist ein lokaler, synthetischer Seeder für sechs Monate. Keine echten Daten, keine automatische Löschung und kein produktiver Cloud-Pfad.

- Die bestehende Oberfläche darf für die Designvorbereitung mit synthetischen Daten in isolierten Browser-/Android-Testprozessen aufgenommen werden. Die zentrale Galerie ist `docs/ui-screenshots/index.html`; das Manifest ist `docs/ui-screenshots/manifest.json`.
- Diese Aufnahmen sind Nachweise des vorhandenen Stands, keine Freigabe für eine umfassende optische Neugestaltung und keine Abnahme fehlender Plattformflüsse. Dunkelmodus, iOS und reale Geräte müssen ehrlich als `NOT_AVAILABLE` oder `NOT_RUN` geführt werden.
- Für gemeinsame Haushalte gilt: Der reproduzierbare synthetische Backend-Lauf muss vor einem Status `PASS` 11/11 Schritte erreichen; ein erfolgreicher API-Lauf darf einen fehlenden vollständigen Zwei-AVD-UI-Lauf nicht verdecken.

## Autonomer Arbeitsstand 29.11.2026

## Aktueller autonomer Arbeitsstand 29.11.2026 – stabile UI-Szenarien und Prototypen

- Der zentrale Gate-Befehl `node scripts/run-full-regression.cjs` meldet aktuell Root CJS 609/609, Root ESM 12/12, Mobile CJS 20/20, Mobile ESM 267/267 und Backend 77/77: insgesamt **985/985 PASS**.
- Die mobile UI verwendet stabile `testID`-/Accessibility-Präfixe für App-Navigation, Haushaltsaktionen, Kontenfreigabe, gemeinsame Buchungen, Planung, Cloud und lokale Spracheingabe. Die kurzen Szenarien stehen in `scripts/android-ui-scenarios.json`; ihre statische Prüfung besteht 3/3.
- Die isolierte Designvorschau liegt in `docs/design-preview/index.html`. Sechs tatsächliche Aufnahmen, drei Varianten, Hell-/Dunkelmodus, responsive Smartphone-/Desktop-Ansichten und der interaktive Browsernachweis sind in `docs/DESIGN-PROTOTYPEN-2026-11-29.md` dokumentiert.
- Variante A bleibt die bevorzugte Basis; B ist für Desktop/Statistiken und C für schnelle alltägliche Aktionen vorbereitet. Die bestehende App wurde nicht umfassend optisch umgebaut.
- Der vollständige Zwei-AVD-Lauf für konkurrierende UI-Änderungen, Rechteentzug und Haushaltstrennung bleibt **BLOCKED/NOT_RUN**. Stabile IDs und isolierte Szenarien sind ein technischer Fortschritt, aber kein Ersatz für den fehlenden Gerätebeweis. iOS, reale Geräte und echte deutsche Audio-Transkription bleiben `NOT_RUN`.

- Aktive Freigabe: geprüfte Stände dürfen nach den relevanten Qualitäts- und Sicherheitsgates regulär über Pull Request nach `main` gemergt werden; Pushes auf den Integrationsbranch und das automatische Deployment der bestehenden Render-Test-PWA sind erlaubt. Produktivaktivierung, Produktivmigration, Force-Push, Datenlöschung und zusätzliche Kosten bleiben ausgeschlossen.
- Der zentrale reproduzierbare Zwei-Nutzer-Nachweis ist `node scripts/run-two-user-isolated-test.cjs`. Er verwendet eine In-Memory-Datenbank und keine Cloud-Zugangsdaten. `scripts/two-user-practical-test.cjs` verweigert einen nicht isolierten Aufruf ohne explizite `TWO_USER_TEST_BASE_URL`.
- Plan-/Ist-Abgleich und UX-Vorbereitung gelten nur mit den Nachweisen aus `docs/ABNAHMEMATRIX-7-PHASEN.md` als bewertet. Nicht durchgeführte Plattform- oder Hardwaretests werden nicht als abgeschlossen markiert.
-

## Aktueller autonomer Arbeitsstand 30.11.2026 – echte App und lokale Blockaden

- Nachtrag: Die echten Unterpanels Cloud, Profil, Planung, Sprache, gemeinsame Konten und gemeinsame Buchungen beziehen ihre Farben und Auswahlzustände jetzt aus dem zentralen ThemeProvider. Der gemeinsame Finanzbereich wird separat beschriftet und warnt vor einer Gleichsetzung gemeinsamer Salden mit persönlichem verfügbaren Geld.
- Nach Kontrastkorrektur bestehen Expo-Webexport, Android-Debug-Build und die echte Browserbedienung erneut; die Gesamtregression bleibt 991/991 PASS. Die beiden AVD- und iOS-Grenzen bleiben unverändert dokumentiert.

- Die zentrale React-Theme-Schicht ist in der echten App aktiv: ThemeProvider, vier Akzentfarben, Hell/Dunkel/System, lokale Browser-Darstellungseinstellungen ohne SecureStore sowie native SecureStore-Schlüssel für die nativen Plattformen.
- Die Expo-Webinitialisierung bindet SQLite-WASM/Worker und die COOP-/COEP-Middleware für Metro-Bundle-Anfragen ein. Der echte Browserlauf startet mit synthetischem Haushalt und erzeugt die Nachweise product-app-overview-light.png, product-app-mobile-overview-light.png und product-app-settings-dark-coral.png. Der Expo-HTML-Einstieg liefert die Header in dieser SDK-Version nicht weiter; die Browser-App läuft trotzdem, die Header-Anforderung bleibt für einen geeigneten statischen/Proxy-Host zu verifizieren.
- Die responsive Navigation nutzt am Desktop eine linke Seitenleiste und am Smartphone die beschriftete untere Navigation. Der echte Android-Produktlauf baut erfolgreich, installiert auf HaushaltsappCryptoApi35 und erzeugt product-app-android-overview.png. iOS bleibt unter Windows NOT_RUN.
- ADB war in der eingeschränkten Prozessumgebung durch den fehlerhaften .android-Pfad blockiert. Außerhalb dieser Einschränkung startet der vorhandene ADB-Dienst auf Port 5037; WHPX ist verfügbar und emulator-5554 meldet device. Es wurden keine Emulator- oder Datenbankdaten gelöscht.
- node scripts/run-full-regression.cjs meldet aktuell 991/991 PASS: Root CJS 609/609, Root ESM 12/12, Mobile CJS 20/20, Mobile ESM 273/273, Backend 77/77. Expo-Webexport und lokaler Android-Debug-Build sind PASS; der vollständige Zwei-AVD-UI-Lauf bleibt bis zum tatsächlichen zweiten AVD-Nachweis offen.
## Aktueller autonomer Arbeitsstand 30.11.2026 – Produktübertragung begonnen

- Die freigegebene kombinierte Designrichtung A+B+C wird jetzt in der echten Expo-/React-Native-App umgesetzt. `mobile/src/designSystem.mjs` enthält gemeinsame Farbrollen, vier Akzentfarben, Hell/Dunkel/System und österreichische Euroformatierung; Darstellung und Akzentfarbe werden lokal geschützt gespeichert.
- Die echte App verwendet die fünf Hauptbereiche `Start`, `Finanzen`, `Erfassen`, `Planung` und `Mehr`. Bestehende Panels, Datenbestände, Sicherheitsmechanismen und Bestätigungspflichten bleiben erreichbar; der Bereichsschalter für `Meine Finanzen`/`Gemeinsamer Haushalt` ist direkt sichtbar.
- `node scripts/run-full-regression.cjs` meldet **988/988 PASS**: Root CJS 609/609, Root ESM 12/12, Mobile CJS 20/20, Mobile ESM 270/270, Backend 77/77. Designsystemtests bestehen 3/3; gezielte Design-/Szenariotests 6/6.
- `npm.cmd --prefix mobile audit --omit=dev --audit-level=high` meldet **0 vulnerabilities**; der Expo-Webexport ist PASS.
- Browser-Produktbedienung bleibt **NOT_RUN/BLOCKED**, weil die Expo-Web-App im isolierten Edge-Lauf beim Web-SQLite-Initialzustand blieb. Android bleibt **NOT_RUN**, weil der ADB-Dienst nicht startete; iOS bleibt unter Windows **NOT_RUN**.
- Die vollständige Token-Übertragung in jedes Unterpanel, die fachliche Kennzahlenkarte ohne Doppelzählung und der vollständige Zwei-AVD-UI-Lauf bleiben die nächsten Arbeitspakete. Historische PASS-/BLOCKED-/NOT_RUN-Einträge bleiben Verlauf.
-
## Aktueller autonomer Arbeitsstand 30.11.2026 – Zwei-AVD-Prüfung

- Die vorhandenen AVDs `emulator-5554` und `emulator-5556` wurden ohne Datenlöschung gestartet; beide melden `device` und der geprüfte Debug-APK ist auf beiden Geräten installiert.
- `node scripts/run-two-user-isolated-test.cjs` besteht aktuell mit **11/11 PASS**. Der vollständige native UI-Lauf für Konflikt, Offline-Replay, Löschung, Rechteentzug und Haushaltstrennung bleibt trotz verbundener Geräte offen, bis jede Sequenz sichtbar über beide UI-Geräte bedient und dokumentiert wurde.
## Aktueller autonomer Arbeitsstand 30.11.2026 - Finanzkontext und Abnahme

- `node scripts/run-full-regression.cjs` besteht aktuell mit Root CJS 609/609, Root ESM 12/12, Mobile CJS 20/20, Mobile ESM 282/282 und Backend 77/77: insgesamt **1000/1000 PASS**.
- Der Webexport `npx.cmd expo export --platform web` ist PASS; SQLite-WASM und Worker werden gebündelt. `npm.cmd --prefix mobile audit --omit=dev --audit-level=high` meldet **0 vulnerabilities**; Manifest-, Diff- und Secret-Scan sind PASS.
- Die echte App verwendet die monatsbezogene Plan-/Ist-Zusammenfassung; Kontostand, verfügbares Kontogeld, offene fällige Zahlungen, geplante Rücklagen und Monatsüberschuss bleiben getrennte Kennzahlen.
- `household_module_preferences` trennt Sichtbarkeit und Reihenfolge per `user_key`; SQLite-Integration prüft zwei unabhängige Benutzerprofile sowie Reset und Legacy-Migration.
- `emulator-5554` und `emulator-5556` sind als `device` verbunden und zeigen die echte App. Der zweite AVD wurde durch nichtdestruktives Warten, `adb reverse` und App-Neustart wieder nutzbar gemacht; vorhandene Daten wurden nicht gelöscht. Der vollständige sichtbare Zwei-AVD-Lauf der offenen Sequenzen bleibt **NOT_RUN**.
- Der aktuelle echte Android-Nachweis ist `docs/ui-screenshots/product-app-android-multimonth-finance.png`. iOS/Apple-Toolchain bleibt unter Windows **NOT_RUN**; Cloud-Default und produktives Deployment bleiben ausgeschlossen. Die freigegebene Render-Test-PWA darf nach erfolgreichen Gates aktualisiert werden.

## Aktueller autonomer Arbeitsstand 30.11.2026 – Finanzlogik und echte App-Abnahme

- `mobile/src/financeContext.mjs` trennt Kontostand, verfügbare Mittel, offene fällige Zahlungen, reservierte Rücklagen sowie Ist-/Prognoseüberschuss. Quartals- und Jahrespläne verwenden ihren tatsächlichen Fälligkeitsanker; unbekannte Scopes werden außerhalb des ausdrücklich lokalen Seeders ausgeschlossen.
- Die SQLite-Planung und das Backup berücksichtigen `first_due_on`. Bezahlte Fixkosten werden über die bestehende Plan-/Ist-Zuordnung nicht nochmals als offen abgezogen. Fachtests prüfen private/gemeinsame Filterung, Intervalle, Monatsgrenzen und unbekannte Datensätze.
- Die echte Android-App wurde mit dem synthetischen Mehrmonats-Haushalt auf `emulator-5554` bedient. Sichtbar geprüft wurden unter anderem € 9.845,00 Kontostand, € 8.175,00 verfügbares Kontogeld, € 1.670,00 offene fällige Zahlungen und € 7.919,83 nach Zahlungen/Rücklagen. Die aktuelle Galerie liegt in `docs/ui-screenshots/actual-app-gallery-2026-11-30.html`.
- Der native `react-native-svg`-Codegen-Fehler mit langen Windows-Pfaden wurde durch einen plattformgetrennten Iconpfad und den dokumentierten Android-Autolinking-Ausschluss behoben; Webexport und Android-Debug-Build sind PASS. Die Webansicht verwendet SVG-Icons, Android nutzt den sicheren nativen Fallback.
- Beide AVDs (`emulator-5554`, `emulator-5556`) sind verbunden. Testperson 1/2, gemeinsamer Bereich, Aktualisierung und der bestätigte leere Synchronisationslauf wurden sichtbar bedient. Der isolierte synthetische Backend-Vertrag besteht 11/11; der vollständige sichtbare UI-Nachweis für Konflikt, Offline-Replay, Löschung, Rechteentzug und Haushaltstrennung bleibt **NOT_RUN** und wird nicht durch den Backendlauf ersetzt.

## Aktueller autonomer Arbeitsstand 30.11.2026 – Finanzkorrektur und echte Produktgalerie

- `node scripts/run-full-regression.cjs` besteht mit **1002/1002 PASS**; die gezielten Fachtests bestehen mit **17/17**. Webexport, Browser-Praxis **2/2**, Mobile-Audit **0 vulnerabilities**, Secret-Scan und Diff-Check sind PASS.
- Die Finanzzusammenfassung verwendet tatsächliche Fälligkeitsanker, behandelt fehlende Anker fail-closed und lässt bezahlte fällige Verpflichtungen zukünftige Rücklagen nicht mehr reduzieren. `first_due_on` ist in SQLite-Migration und Backup enthalten.
- Der zentrale ThemeProvider enthält die kompakte Kennzahlendarstellung ohne Umbruch langer österreichischer Eurobeträge. Die echte Android-App wurde auf beiden vorhandenen AVDs mit synthetischen Daten geprüft; die Galerie liegt in `docs/ui-screenshots/actual-app-gallery-2026-11-30.html`.
- Die frühere App-SafeArea-Warnung wurde behoben. Verbleibende Android-Gradle-/Expo-Warnungen sind Abhängigkeiten/SDK-Deprecations und werden transparent als offen dokumentiert.
- Der vollständige sichtbare Zwei-AVD-Nachweis für Konflikt, Offline-Replay, Löschsynchronisierung, Rechteentzug und Haushaltstrennung bleibt **NOT_RUN**; iOS unter Windows bleibt **NOT_RUN**.

## Dauerhafte Regeln für Projektablage und Bereinigung

- Das von Codex für die aktuelle Aufgabe angegebene Haushaltsapp-Repository ist die maßgebliche Arbeitskopie. Keine zusätzlichen vollständigen Klone anlegen.
- Ein verknüpfter Git-Worktree ist nur für einen klar begrenzten Branch zulässig. Pfad, Branch und Zweck dokumentieren; nach Merge erst entfernen, wenn Status, Commits, ignorierte Dateien und lokale Artefakte geprüft sind.
- Vor jeder Bereinigung Git-Status einschließlich untracked/ignored, Commit-Abstammung, aktive Prozesse und mögliche lokale Daten/Schlüssel prüfen. Dateiname und Alter allein sind kein Löschgrund.
- Eindeutig regenerierbare Caches und Build-Zwischendateien dürfen nach Prozessprüfung in den Windows-Papierkorb verschoben werden. Signierte APKs, Keystores, Datenbanken, Nutzerdaten und einzigartige Testnachweise bleiben erhalten.
- Den Papierkorb niemals automatisch leeren. Speichergewinn erst als freigegeben melden, wenn der freie Laufwerksspeicher danach tatsächlich gestiegen ist.
- In bereits veränderten Arbeitskopien keine pauschalen Stage-, Reset-, Clean- oder Checkout-Aktionen verwenden. Nur ausdrücklich geprüfte Pfade bearbeiten und veröffentlichen; vor Push Secret-Scan und relevante Qualitätsgates ausführen.
