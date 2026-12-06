# Praktische Abnahme – 01.12.2026

Dieser Nachtrag bewertet ausschließlich den aktuellen Checkout auf
`integration/complete-haushaltsapp-consolidation`. Es wurden nur synthetische
Daten verwendet; Cloud-Default, Deployment, Produktivmigration und `main`
bleiben ausgeschlossen.

## Aktuelle Gates

- `node scripts/run-full-regression.cjs`: **1064/1064 PASS** inklusive des visuellen Gates (Root CJS 649, Root ESM 12, Mobile CJS 21, Mobile ESM 296, Backend 86).
- Aktueller Native-Zwei-AVD-Nachweis nach Commit `4bf931b`: **8/8 PASS,
  0 FAIL, 0 NOT_RUN, 0 BLOCKED** auf `emulator-5554` und `emulator-5556`.
  Der isolierte Lauf startet pro Szenario einen frischen loopback-only Prozess
  mit `DB_PATH=:memory:` und weist `persistentDataTouched: false` sowie
  `appDataReset: false` aus.
- `node scripts/browser-practical-test.cjs` mit dem vorhandenen lokalen Playwright-Runner: **2/2 PASS**.
- `node scripts/android-ui-scenarios.test.cjs`: **5/5 PASS**.
- `node --test scripts/mobile-ui-structure.test.cjs`: **21/21 PASS**.
- Gezielte Android-/Native-Tests (`android-ui-scenarios.test.cjs`,
  `android-build-config.test.cjs`, `native-input-integration.test.cjs`):
  **16/16 PASS**.
- `node scripts/run-two-user-isolated-test.cjs`: **11/11 PASS** in frischer
  In-Memory-Datenbank; keine Cloud-Zugangsdaten.
- `node scripts/check-pwa.cjs`: **PASS**.
- `node --test scripts/visual-regression.test.cjs`: **2/2 PASS**; zusätzlich im Gesamtcollector enthalten.
- `npm audit --prefix mobile --audit-level=high` und `--omit=dev`: **0 vulnerabilities**. Die kritische transitive `cross-spawn`-Version wurde durch den gezielten Override auf `7.1.2` behoben.
- `npx expo-doctor`: **20/20 PASS**; `npx expo export --platform web`: **PASS**.
- Native Owner-UI-Smoke und isoliertes Offline-Replay auf `emulator-5554`:
  **1/1 PASS** mit lokalem Metro-Server, `adb reverse` für 8081/8787 und
  synthetischem Loopback-Backend. Eine synthetische Haushaltsbuchung wurde offline
  vorgemerkt, nach Wiederverbindung synchronisiert und in der Haushaltsliste
  wiedergefunden. Der APK-Debug-Container wird ohne Metro nicht als Produktabnahme
  gewertet.

## Neuer visueller Gate

`docs/ui-screenshots/visual-baselines.json` versioniert vier repräsentative
Produktaufnahmen der tatsächlichen App. `scripts/visual-regression.test.cjs`
prüft beim Regressionlauf:

- dass jede Baseline im Galerie-Manifest vorhanden ist,
- dass alle Galeriepfade innerhalb des Repositorys liegen,
- dass die PNG-Signatur und der IHDR gültig sind,
- dass die erwartete Desktop-/Smartphone-Größe erhalten bleibt,
- dass die SHA-256-Signatur der Referenzaufnahme unverändert ist.

Eine bewusst gewünschte visuelle Änderung muss daher zusammen mit einer
aktualisierten Aufnahme, Baseline und dokumentierten Abnahme erfolgen.

## Aktuelle offene Nachweise

- Vollständiger nativer Zwei-AVD-Nachweis für Konflikt, Offline-Replay,
  Löschungssynchronisierung, Rechteentzug und Haushaltstrennung: **BLOCKED /
  NOT_RUN**, weil `emulator-5556` auch nach einem frischen nichtdestruktiven
  Startversuch kein stabiles ADB-Gerät bereitstellte.
- Der einzelne Owner-Smoke-Test ist davon getrennt und ersetzt keinen Zwei-AVD-
  Nachweis. Das isolierte Backend bleibt fachlich mit 11/11 belegt.
- Echte iPhone-/Safari-Geräteausführung und Apple-Toolchain unter Windows:
  **NOT_RUN**.

## Massgeblicher aktueller Nachtrag 03.12.2026 - vollstaendige echte Produktgalerie

- **PASS:** Der unabhängige Capture-Lauf
  `scripts/capture-current-complete-gallery.cjs` erzeugte aus der echten
  Expo-PWA in `mobile/dist` **52/52** Aufnahmen. Edge meldete dabei **0 Dialoge
  und 0 Browser-/JavaScriptfehler**.
- **FIXTURE/ISOLATION:** Verwendet wurde ausschließlich
  `synthetic-multimonth-household-v1` in einem temporären Browserprofil. Es
  wurden keine realen Finanzdaten, Dokumente, Recovery-Schlüssel oder Secrets
  verwendet. Der Quellstand ist im Manifest mit Commit `8efcf42` verknüpft.
- **ABDECKUNG:** 23 erreichbare Routen wurden im Desktop-Hell- und
  Desktop-Dunkelmodus aufgenommen; sechs mobile Webansichten bei `390x844`
  ergänzen die Desktopabdeckung. Die Galerie liegt unter
  `docs/ui-screenshots/current-complete-product-gallery-2026-12-03.html`, das
  Maschinenmanifest unter dem gleichnamigen `.json`.
- **VERIFIKATION:** `node --test scripts/current-complete-gallery.test.cjs`
  besteht **1/1 PASS** und prüft 52 PNGs, Pfade, Abmessungen, SHA-256-Hashes,
  Fixture, Commitformat und Secretmuster. Der Test ist in der zentralen
  Root-CJS-Regression enthalten; der aktuelle Gesamtgate besteht mit
  **1072/1072 PASS** (657/657 Root CJS, 12/12 Root ESM, 21/21 Mobile CJS,
  296/296 Mobile ESM, 86/86 Backend).
- **UX-KLARHEIT:** Der lokale, nicht synchronisierte Planungsbildschirm ist
  ausdrücklich als **„Lokaler Planungsentwurf“** beschriftet; die
  serverseitige **„Gemeinsame Planung“** bleibt davon getrennt.
- **ACCESSIBILITY:** Der vollständige PWA-Smoke-Test bei `390x844` bestätigt
  **573 sichtbare Controls, 0 unbenannte Controls, 0 Fokusfehler, 15
  deaktivierte Controls und 0 Browser-/JavaScriptfehler**. Der Bericht ist mit
  Commit `8efcf42` in
  `docs/ui-screenshots/current-complete-pwa-accessibility-audit-2026-12-03.json`
  verknüpft; die Prüfung ersetzt weiterhin keine manuelle Screenreader- oder
  iOS-Abnahme.
- **ABGRENZUNG:** Mobile Web ist kein iOS-Nativnachweis. iOS/Apple-Toolchain,
  reale Smartphones, Kamera, echte Audioquelle und manuelle Screenreader-
  Prüfung bleiben ehrlich **NOT_RUN**; Android-Nativstatus und vollständiger
  Zwei-AVD-Status sind separat dokumentiert.

## Aktueller vollständiger PWA-Accessibility-Nachweis 03.12.2026

Der erweiterte Lauf mit `PWA_A11Y_COMPLETE=1` prüft alle 23 Routen der echten
Produktgalerie im mobilen Webviewport `390x844`. Er besteht mit **573 sichtbaren
Controls, 0 unbenannten Controls, 0 Fokusfehlern und 0 Browser-/JavaScript-
fehlern**. Der maschinenlesbare Bericht ist
`docs/ui-screenshots/current-complete-pwa-accessibility-audit-2026-12-03.json`;
der Vertragstest `scripts/current-complete-accessibility.test.cjs` ist Teil der
Root-CJS-Regression. Dies ist ein automatisierter Accessible-Name-/Fokusnachweis,
keine manuelle Screenreader- oder iOS-Abnahme.

## Massgeblicher aktueller Nachtrag 02.12.2026 - aktuelle Produktgalerie

- **PASS:** `scripts/capture-current-product-gallery.cjs` bedient die echte
  Expo-PWA aus `mobile/dist` in einer isolierten Edge-Instanz mit COOP/COEP,
  temporärem Browserprofil und der synthetischen Fixture
  `synthetic-multimonth-household-v1`. Der Lauf erzeugte **10 aktuelle
  Aufnahmen**, ohne Browserdialoge oder JavaScript-/Konsolenfehler.
- **PASS:** Die Galerie deckt Start, Finanzen, Erfassung, Planung, Mehr und
  Darstellung ab, jeweils mit Desktop-/Smartphonezuständen sowie Hell-/Dunkel-
  varianten. Manifest, Viewport, Fixture, Quellcommit und SHA-256 stehen in
  `docs/ui-screenshots/current-product-gallery-2026-12-02.json`; die sichtbare
  Galerie liegt in `current-product-gallery-2026-12-02.html`.
- **VERIFIKATION:** Der Galerievertrag prüft **10/10** Bilder, PNG-Signaturen,
  Viewports, Pfadsicherheit und Hashes. iOS bleibt unter Windows ausdrücklich
  `NOT_RUN`; Android-Aufnahmen bleiben separat als AVD-Nachweise dokumentiert.

## Massgeblicher aktueller Nachtrag 02.12.2026 - unabhängige Native-Zwei-AVD-Abnahme

- **FIX:** `scripts/run-two-avd-native-ui-isolated.cjs` führt jedes Szenario gegen einen frisch gestarteten loopback-only Backendprozess mit `DB_PATH=:memory:` aus. Vor jedem Start wird geprüft, dass der Testport frei ist. Auf den AVDs werden ausschließlich `am force-stop` und `am start` eingesetzt; es gibt kein `pm clear`, kein Wipe und keine automatische Löschung bestehender App-, AVD- oder Datenbankdaten.
- **FIX:** Der Rechteentzug prüft den geschützten synthetischen Haushaltsnamen. Die stets sichtbare Bereichsüberschrift `Gemeinsamer Haushalt (Test)` ist kein Beleg für eine noch vorhandene Haushaltsberechtigung.
- **PASS:** Der vollständige unabhängige Native-UI-Lauf besteht mit **8/8 PASS, 0 FAIL, 0 NOT_RUN, 0 BLOCKED**. Owner-/Member-Sitzung, Kontofreigabe, Versionskonflikt, Offline-Replay, Löschsynchronisierung, Rechteentzug und Haushaltstrennung wurden sichtbar auf den beiden AVDs ausgeführt.
- **VERIFIKATION:** Die isolierte Ausgabe weist `syntheticOnly: true`, `persistentDataTouched: false`, `appDataReset: false` und `backendStorage: :memory: fresh process per scenario` aus. Syntaxprüfungen bestehen; Android-/Harness-Tests **7/7 PASS**; zentrale Regression `node scripts/run-full-regression.cjs` **1060/1060 PASS**.
- **ABGRENZUNG:** Die Abnahme verwendet ausschließlich synthetische Testdaten und den lokalen Testserver. iOS unter Windows, reale Geräte, Kamera und echte Audioquelle bleiben **NOT_RUN**; Cloud-Default, Deployment und Produktivmigration bleiben deaktiviert.

## Massgeblicher aktueller Nachtrag 02.12.2026 - Android-Artefakt und Release-Fail-Closed

- **HÄRTUNG:** Die Gradle-Erkennung behandelt jetzt auch qualifizierte Aufgaben
  wie `:app:build`, `:app:assemble` und `:app:bundle` als Release-gefährdet.
  Ohne geschützte lokale Test-Signaturvariablen wird die Konfiguration
  abgebrochen; Debug-Aufgaben bleiben ohne diese Variablen ausführbar.
- **PASS:** Der Negativtest `gradlew.bat :app:build` ohne
  `HAUSHALTSAPP_TEST_*`-Variablen brach reproduzierbar mit
  `Protected local test signing variables are required for a release task`
  ab. Es wurden keine Schlüsselwerte ausgegeben, erzeugt oder gespeichert.
- **PASS:** Der x86_64-Debug-Build wurde mit dem vorhandenen lokalen Gradle-
  Cache erneut verifiziert. Die Test-APK `app.haushalt.planer.test` hat die
  SHA-256 `51AFA7EB320353F66EC9D4F65DA605EF2B7A636FF3C09E0F43A4B19EDF4E9CEF`.
  Der Build ist kein Produktions- oder Release-Artefakt.
- **VERIFIKATION:** `scripts/android-build-config.test.cjs` besteht **3/3**;
  `scripts/actual-pwa.test.cjs` besteht **1/1**. Die aktuelle PWA-Galerie
  bleibt an synthetische Fixtures und den Web-Nachweis gebunden. iOS unter
  Windows und reale Smartphone-/Apple-Installationen bleiben **NOT_RUN**.

## Massgeblicher aktueller Nachtrag 02.12.2026 - Responsive Finanzkennzahlen

- **FIX:** Auf Smartphone-Breiten bis 420px verwendet `HomeOverview` eine
  kompakte, weiterhin einzeilige Kennzahlendarstellung. Dadurch wird der
  österreichische Eurobetrag in der Kontostand-Karte nicht mehr als
  `€ 1.200,...` abgeschnitten.
- **PASS:** Die echte Expo-PWA wurde nach dem Fix neu exportiert und mit
  `GIT_COMMIT=36362b3` in einer isolierten Edge-Instanz erneut aufgenommen:
  **10/10** Galerieaufnahmen, **0** Dialoge, **0** Browser-/JavaScriptfehler.
  Die Smartphone-Aufnahme zeigt `€ 1.200,00` vollständig.
- **VERIFIKATION:** `scripts/mobile-ui-structure.test.cjs` besteht **23/23**;
  der zentrale Gate-Lauf `node scripts/run-full-regression.cjs` besteht mit
  **1061/1061 PASS**. Die Änderung ist auf die Darstellung begrenzt und
  verändert keine Finanzberechnung oder Sicherheitsregel.

## Massgeblicher aktueller Nachtrag 02.12.2026 - Dark-Mode-Kontrast

- **FIX:** Die dunkle Farbpalette verwendet für getönte Oberflächen jetzt
  akzentbezogene dunkle Tint-Flächen. Heller Haupttext auf dem Bereichsschalter
  und den Informationsflächen bleibt damit kontrastreich; die hellen
  Auswahlflächen und die Primärkarte behalten ihre eigene Textrolle.
- **PASS:** Die echte Expo-PWA wurde mit Quellcommit `6e985ba` erneut in Edge
  bedient. Die Galerie umfasst **10/10** Aufnahmen ohne Dialoge oder
  Browser-/JavaScriptfehler; die aktualisierte Smartphone-Dunkelaufnahme zeigt
  den Bereichsschalter lesbar.
- **VERIFIKATION:** `mobile/src/designSystem.test.mjs` prüft die Tint-Kontraste
  für alle vier Akzentfarben in Hell- und Dunkelmodus. Die zentrale Regression
  bleibt bei **1061/1061 PASS**.

## Massgeblicher aktueller Nachtrag 02.12.2026 - Hero-Kontrast aller Akzentfarben

- **FIX:** Die Hero-Unterzeilen verwenden auf der Primärfläche jetzt die
  kontrastgesicherte `onPrimary`-Farbrolle statt der akzentabhängigen Soft-
  Fläche. Damit bleibt auch Koralle bei normaler kleiner Schrift lesbar.
- **PASS:** Die Kontrastprüfung berechnet die Rollen für Teal, Blau, Violett
  und Koralle in Hell- und Dunkelmodus; die PWA-Galerie wurde mit Quellcommit
  `13c9ba7` erneut mit **10/10** Aufnahmen, 0 Dialogen und 0 Browserfehlern
  erzeugt.
- **VERIFIKATION:** Mobile-UI-Strukturtests **24/24**, zentrale Regression
  **1062/1062 PASS**. Keine Finanz- oder Sicherheitslogik wurde verändert.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Web-PWA-Transaktionen und Demohaushalt

- **FIX:** Der lokale SQLite-Transaktionsadapter verwendet im Browser
  `withTransactionAsync` und bewahrt auf nativen Plattformen
  `withExclusiveTransactionAsync`. Atomare Buchungen, Kontokorrekturen und
  Sparziel-Transfers scheitern im Expo-Weblauf damit nicht mehr an einer
  nativen-only API.
- **FIX:** Der synthetische Demohaushalt ueberspringt im Browser nur die
  native Dokumentdatei und zeigt diesen Unterschied ehrlich an; die lokalen
  synthetischen Haushalts- und Finanzdaten werden trotzdem erzeugt.
- **PASS:** `npm.cmd run pwa:build` wurde erfolgreich ausgefuehrt. Ein frischer
  Edge-Produktlauf auf der echten Expo-PWA oeffnete ueber `Mehr` den
  `Beispielhaushalt`, navigierte zu `Start` und zeigte
  `Synthetik - Mehrmonats-Haushalt`, `EUR 1.200,00` und `Anna - Privatkonto`.
  Dialoge und Browserfehler: **0**.
- **VERIFIKATION:** Mobile-Strukturtests **22/22 PASS**, die kombinierten
  Transaktions-/UI-Guards **30/30 PASS**, zentrale Regression
  `node scripts/run-full-regression.cjs` **1057/1057 PASS**; Syntaxpruefung
  und `git diff --check` bleiben PASS.
- **ABGRENZUNG:** Der Browsernachweis ersetzt nicht den vollstaendigen
  sichtbaren Zwei-AVD-Lauf. `emulator-5556` bleibt **BLOCKED/NOT_RUN**;
  iOS, echte Kamera und echte Audioquelle bleiben unter Windows **NOT_RUN**.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Aktuelle echte PWA-Galerie

- **PASS:** Vier neue Aufnahmen der echten Expo-PWA wurden mit dem Commit
  `c1c5086` und der Fixture `synthetic-multimonth-household-v1` erstellt:
  Desktop-Startseite, Smartphone-Startseite, Desktop-Planung und Desktop-
  Mehrbereich.
- **PASS:** `docs/ui-screenshots/manifest.json` fuehrt fuer jede Aufnahme
  Plattform, Browser, Viewport, Modus, Commit und SHA-256-Hash. Der visuelle
  Integritaetslauf besteht mit **2/2 PASS**; alle vier Dateien sind vorhanden.
- **ABGRENZUNG:** Diese Galerie erweitert den Browsernachweis und ersetzt
  weder die offene vollstaendige Zwei-AVD-Sequenz noch iOS, Darkmode auf der
  aktuellen PWA, Kamera oder Audioquelle. Diese bleiben **NOT_RUN** bzw.
  **NOT_CAPTURED**.
- Echte Audioquelle für die lokale deutsche Spracheingabe:
  **NOT_RUN**; ohne Audio gibt es keinen Transkriptionsnachweis.
- Die iPhone-/Safari-Geräteabnahme bleibt offen; sie ist unabhängig vom
  erfolgreichen lokalen PWA-Export.

Diese offenen Punkte werden nicht durch Backend-, Browser- oder
Einzel-AVD-Nachweise als erledigt markiert.

## Massgeblicher aktueller Nachtrag 02.12.2026 - Echte PWA-Dunkelmodus-Abnahme

- **PASS:** Der echte Expo-PWA-Produktlauf oeffnete mit synthetischem
  Mehrmonats-Haushalt `Mehr -> Darstellung -> Dunkel`. Die Darstellungseite
  wurde im Dunkelmodus visuell geprueft; Browserfehler und Dialoge: **0**.
- **PASS:** Die Aufnahme
  `product-app-current-settings-desktop-dark.png` ist mit Viewport
  `1440x1100`, Microsoft Edge, Fixture `synthetic-multimonth-household-v1`,
  Commit `c1c5086` und SHA-256 im Manifest verknuepft.
- **ABGRENZUNG:** Dies ist ein Browsernachweis fuer den echten Produktpfad.
  iOS, echte Kamera, Audioquelle und der vollstaendige Zwei-AVD-Lauf bleiben
  unveraendert **NOT_RUN** bzw. **BLOCKED/NOT_RUN**.

## Aktueller Nachtrag 01.12.2026 – Hashprüfung beim Öffnen lokaler Dokumente

- **PASS:** Beim Öffnen eines lokalen Dokuments werden die tatsächlichen Bytes
  erneut gehasht und gegen den gespeicherten SHA-256-Wert geprüft. Ein fehlender
  oder veränderter Hash verhindert die Anzeige; ältere Einträge ohne Hash werden
  erst nach erfolgreicher Prüfung rückwärtskompatibel aktualisiert.
- **PASS:** Hash-Unit-Tests und der native Dokument-/OCR-Integrationssatz
  bestehen mit **10/10**; der zentrale Gate-Lauf meldet **1023/1023 PASS**
  (Root CJS 623, Root ESM 12, Mobile CJS 20, Mobile ESM 291, Backend 77).
- **PASS:** Expo-PWA-Export und Browserpraxis (**2/2 PASS**) wurden danach
  erneut ausgeführt. Secret-Scan und `git diff --check` bleiben PASS.
- **OFFEN:** Hardware-, iOS- und vollständige Zwei-AVD-Nachweise bleiben
  unverändert **NOT_RUN/BLOCKED**.

## Aktueller Nachtrag 01.12.2026 – Dateisignatur vor Dokumentkopie

- **PASS:** Lokale PDF-, JPEG- und PNG-Importe werden vor dem Kopieren anhand
  ihrer tatsächlichen Byte-Signatur gegen den deklarierten MIME-Typ geprüft.
  Leere, unbekannte oder widersprüchliche Inhalte werden fail-closed abgelehnt;
  es werden keine Finanzbuchung und keine lokale Dokumentkopie angelegt.
- **PASS:** `mobile/src/documentSignature.test.mjs` prüft gültige Signaturen,
  leere Daten, MIME-Spoofing und nicht unterstützte Typen. Der zentrale
  Regression-Gate meldet **1021/1021 PASS** (Root CJS 622, Root ESM 12,
  Mobile CJS 20, Mobile ESM 290, Backend 77).
- **PASS:** Expo-PWA-Export und Browserpraxis (**2/2 PASS**) wurden danach
  erneut ausgeführt; Secret-Scan und `git diff --check` bleiben ausstehend bis
  zum Commit und werden unmittelbar davor wiederholt.
- **OFFEN:** Kamera-/Picker-Hardware, iOS und der vollständige Zwei-AVD-
  Nachweis bleiben unverändert **NOT_RUN/BLOCKED**.

## Aktueller Nachtrag 01.12.2026 – benannte mobile Eingabefelder

- **PASS:** Die bisher namenlosen numerischen und Notizfelder in der echten
  mobilen App, der Planung und der gemeinsamen Finanzkorrektur verwenden jetzt
  explizite `accessibilityLabel`-Werte; Placeholder bleiben ergänzende Hinweise.
- **PASS:** Der Strukturtest prüft alle erkannten mobilen `<TextInput>`-Stellen
  auf `accessibilityLabel` oder `placeholder` und besteht mit **6/6**. Der
  zentrale Gate-Lauf meldet **1018/1018 PASS** (Root CJS 621, Root ESM 12,
  Mobile CJS 20, Mobile ESM 288, Backend 77).
- **PASS:** Expo-PWA-Export und Browser-Praxis (**2/2 PASS**) wurden nach der
  Änderung erneut ausgeführt; Secret-Scan und `git diff --check` bleiben PASS.
- **OFFEN:** Ein vollständiger manueller Screenreader-Lauf auf Android/iOS ist
  weiterhin nicht durchgeführt; Zwei-AVD-Folgeflüsse und iOS bleiben
  **BLOCKED/NOT_RUN**.

## Aktueller Nachtrag 01.12.2026 – zentraler Accessibility-Texthelfer

- **PASS:** Die rekursive Label-Auflösung der fünf mobilen `Pressable`-Wrapper
  liegt jetzt gemeinsam in `mobile/src/accessibilityText.mjs`; der Helfer ist
  ohne React-Abhängigkeit mit verschachtelten React-ähnlichen Kindern getestet.
- **PASS:** Der neue Verhaltenstest `mobile/src/accessibilityText.test.mjs`,
  der mobile Strukturtest und die Syntaxprüfungen bestehen; der zentrale Gate-
  Lauf meldet **1017/1017 PASS** (Root CJS 620, Root ESM 12, Mobile CJS 20,
  Mobile ESM 288, Backend 77).
- **PASS:** `npm.cmd run pwa:build` erzeugt den Expo-Webexport und die PWA erneut
  erfolgreich (368 Module); der praktische Browserlauf bleibt mit **2/2 PASS**
  grün. Secret-Scan und `git diff --check` sind ebenfalls PASS.
- **OFFEN:** Der vollständige sichtbare Zwei-AVD-Nachweis, iOS/Apple-
  Toolchain und echte Audioaufnahme bleiben unverändert **BLOCKED/NOT_RUN**.

## Nachtrag – Fixkosten-Darstellung der echten mobilen App

- **PASS:** Nicht als Abonnement klassifizierte wiederkehrende Zahlungen werden
  in `mobile/App.js` jetzt einzeln mit Bezeichnung, Abbuchungstag, Kategorie,
  Betrag und Bearbeiten-Aktion dargestellt. Der bisher wiederholte generische
  Hinweis wurde entfernt.
- **PASS:** Der neue Strukturtest `scripts/mobile-ui-structure.test.cjs` besteht;
  `node scripts/run-full-regression.cjs` meldet danach **1011/1011 PASS**.
- **PASS:** `npm.cmd run pwa:build` erzeugt den Expo-Webexport erfolgreich; npm
  Audit (inklusive `--omit=dev`) meldet **0 vulnerabilities**.

## Nachtrag – dynamische Accessibility-Labels der mobilen App

- **PASS:** Die gemeinsamen `Pressable`-Wrapper in `App.js`, Cloud-Backup,
  Planung, gemeinsamer Finanzansicht und Spracheingabe lesen verschachtelte
  und dynamische JSX-Texte rekursiv aus. Wechselnde Button-Texte werden dadurch
  nicht mehr pauschal als `action` angekündigt; explizite Labels behalten Vorrang.
- **PASS:** `scripts/mobile-ui-structure.test.cjs` prüft die rekursive
  Textauflösung und den sicheren Fallback statisch; der aktuelle zentrale
  Gate-Lauf beträgt **1012/1012 PASS**.
- **PASS:** Syntaxprüfung, `git diff --check`, Secret-Scan und Expo-PWA-Export
  bleiben erfolgreich. Der offene Zwei-AVD-Nachweis und iOS unter Windows
  bleiben unverändert **BLOCKED/NOT_RUN**.

## Nachtrag – explizite Labels für rohe mobile Aktionen

- **PASS:** Startseitenkarten, Zeitraumchips, Profilsprachwahl, Profilspeichern
  und Haushaltsauswahl setzen jetzt eigene `accessibilityLabel`-Werte; ausgewählte
  Zeiträume und Haushalte liefern zusätzlich einen ausgewählten Zustand.
- **PASS:** Der Strukturtest deckt die gezielten rohen `Pressable`-Stellen ab;
  der zentrale Gate-Lauf meldet danach **1013/1013 PASS**.
- **OFFEN:** Dies verbessert die statische Accessibility-Abdeckung, ersetzt
  aber keinen vollständigen manuellen Screenreader-Lauf auf Android/iOS.

## Nachtrag – nativer Member-Smoke auf dem verfügbaren AVD

- **PASS:** `node scripts/run-two-avd-native-ui.cjs` wurde mit dem isolierten
  Szenario `member-session` auf `emulator-5554` ausgeführt: **1/1 PASS**.
  Testperson 2, der gemeinsame Haushalt und die Aktion zur Datenaktualisierung
  waren über den Accessibility-Baum sichtbar und bedienbar.
- **Einschränkung:** Owner und Member wurden dabei bewusst nacheinander auf
  demselben verfügbaren AVD geprüft. Der konkurrierende Zwei-AVD-Nachweis bleibt
  deshalb **BLOCKED/NOT_RUN**; es wurden keine Daten zurückgesetzt oder gelöscht.

## Nachtrag – erneuter nicht-destruktiver Zweit-AVD-Start

- **BLOCKED:** `HaushaltsappCryptoApi35Fresh2` wurde auf Port 5556 ohne
  `-wipe-data` und mit `-no-snapshot-save` gestartet. WHPX wurde als verfügbar
  erkannt, aber der Emulator konnte die globale Datei
  `emu-last-feature-flags.protobuf.lock` nicht anlegen (`error: 5`).
- **PASS:** Der gestartete Prozess wurde anschließend gezielt beendet; der
  bestehende AVD `emulator-5554` blieb unverändert verbunden. Es wurden keine
  Emulator-, App- oder Datenbankdaten gelöscht.

## Nachtrag – vollständiger statischer Raw-Pressable-Audit

- **PASS:** `scripts/mobile-ui-structure.test.cjs` prüft jetzt alle fünf
  Module mit direkt importiertem React-Native-`Pressable` und verlangt für jede
  Instanz ein explizites `accessibilityLabel`. Der gezielte Lauf besteht mit
  **4/4 PASS**.
- **PASS:** Der zentrale Regression-Gate besteht danach mit **1014/1014 PASS**
  (Root CJS 619, Root ESM 12, Mobile CJS 20, Mobile ESM 286, Backend 77).

## Nachtrag – zentrale Theme-Farbrollen in der echten App

- **PASS:** Die gemeinsame Ausgabenübersicht verwendet für Trennlinien jetzt
  `palette.divider` statt eines festen `#ddd`; die Akzentfarbauswahl verwendet
  `palette.onPrimary` statt eines festen Weißwerts. Damit bleiben Hell-/Dunkel-
  modus und alle vier Akzentfarben an den ThemeProvider gebunden.
- **PASS:** Der gezielte Accessibility-/Theme-Strukturtest besteht mit **5/5**;
  der zentrale Regression-Gate meldet **1015/1015 PASS**.
- **PASS:** Der Expo-PWA-Export wurde nach der Änderung erfolgreich erzeugt.
- **PASS:** Der isolierte Browser-Praxislauf wurde nach der Änderung mit dem
  temporären Playwright-Runner wiederholt: **2/2 PASS**. Geprüft wurden
  Navigation, Konto, Buchung, Fixkosten, Jahresplan, Budget, Sparziel sowie
  synthetischer Foto/PDF-Import und Bestätigungszustände.

## Nachtrag – Android-Signaturkonfiguration und Windows-Buildgrenze

- **PASS:** `mobile/android/app/build.gradle` wertet geschützte lokale
  Release-Signaturvariablen nur bei Release-/Bundle-Aufgaben aus. Ein
  Konfigurationslauf mit `gradlew.bat help` war mit lokalen Gradle-/Android-
  Benutzerverzeichnissen erfolgreich, ohne Release-Secrets zu lesen oder zu
  erzeugen. Der statische Konfigurationstest besteht.
- **PASS:** `node scripts/run-full-regression.cjs` meldet nach diesem Test
  **1024/1024 PASS** (Root CJS 624, Root ESM 12, Mobile CJS 20, Mobile ESM
  291, Backend 77).
- **BLOCKED:** Der Debug-Build mit `assembleDebug -PnewArchEnabled=false
  -PreactNativeArchitectures=arm64-v8a` erreicht die native CMake-Phase, bricht
  aber reproduzierbar an `Filename longer than 260 characters` im Gradle-
  Cache ab. Der APK-Pfad wird deshalb nicht als Nachweis dieses aktuellen
  Commits gewertet.
- **SICHERHEIT:** Ein Release-Build wurde nicht gestartet. Ohne geschützte
  lokale Test-Signaturvariablen bleibt er fail-closed; es wurden keine
  Ersatzschlüssel erzeugt und keine Signaturwerte protokolliert.

## Nachtrag – erneuter Android-Diagnosebuild mit kurzem Cachepfad

- **BLOCKED:** Ein temporärer Junction-Pfad für `GRADLE_USER_HOME` umging die
  zuvor nachgewiesene Pfadlängenbegrenzung. Die native CMake-Phase scheitert in
  der verwalteten Windows-Umgebung anschließend an `clang++.exe: Permission
  denied`; deshalb bleibt der aktuelle Debug-APK-Nachweis offen.
- **PASS:** Die temporäre Junction wurde nach dem Lauf entfernt. Checkout,
  Emulator- und Datenbankdaten wurden nicht gelöscht oder zurückgesetzt.

## Nachtrag – unabhängiger Zwei-Nutzer-Browser-Transport

- **PASS:** `node scripts/browser-two-user-ui-test.cjs` besteht mit **8/8 PASS**
  in zwei echten Edge-Kontexten gegen einen frischen Loopback-Server und eine
  In-Memory-Datenbank. Geprüft wurden Identität/Haushalt, Konflikt-409,
  Offline-Replay, Löschsynchronisierung, Kontofreigabe, Rechteentzug,
  Haushaltstrennung und private Datentrennung.
- **EINSCHRÄNKUNG:** Der Lauf ist ein unabhängiger Server-/Transportnachweis
  mit synthetischen Daten. Er ersetzt nicht die noch offene sichtbare
  Zwei-AVD-Bedienung.

## Nachtrag – offene Einladungen sicher verwalten

- **PASS:** Eigentümer und Administratoren können offene persönliche
  Einladungen über `GET /households/:id/invitations` einsehen und über den
  bestehenden Widerruf-Endpunkt zurückziehen. Die Antwort enthält nur ID,
  Zieladresse und Ablaufzeit; insbesondere werden keine Einladungstoken an
  den Verwaltungsclient zurückgegeben.
- **PASS:** Die mobile Haushaltsansicht zeigt offene Einladungen nur für
  berechtigte Rollen, verlangt vor dem Widerruf eine Bestätigung und lädt den
  Bestand anschließend neu. Der gezielte Backend-/UI-Strukturtest besteht mit
  **8/8 PASS**; `node scripts/run-full-regression.cjs` meldet danach
  **1025/1025 PASS** (Root CJS 625, Root ESM 12, Mobile CJS 20,
  Mobile ESM 291, Backend 77).
- **SICHERHEIT:** Der Backend-Test prüft zusätzlich, dass Nichtmitglieder
  keinen Bestand lesen können und dass ein widerrufenes Token nicht in der
  offenen Liste verbleibt.

## Nachtrag – Android-APK, Paketkonsistenz und Owner-Smoke

- **PASS:** Der Android-Debug-Build wurde über einen temporären kurzen
  Junction-Pfad mit `assembleDebug -PnewArchEnabled=false
  -PreactNativeArchitectures=x86_64` erfolgreich abgeschlossen. Der erzeugte
  APK enthält das erwartete Testpaket `app.haushalt.planer.test`; die direkte
  Compilerprüfung und der Gradle-Lauf waren erfolgreich. Die temporäre
  Junction wurde anschließend entfernt.
- **PASS:** `mobile/app.json`, `mobile/android/app/build.gradle` und der
  native UI-Runner verwenden jetzt konsistent das Testpaket. Der Runner nutzt
  außerdem die tatsächliche Activity-Klasse
  `app.haushalt.planer.MainActivity`, die bei einem Testpaket bewusst unter
  dem Namespace ohne `.test` bleibt.
- **PASS:** Der x86_64-APK wurde mit `adb -r` auf `emulator-5554` aktualisiert
  und ohne Datenlöschung gestartet. Der isolierte Owner-Smoke des nativen
  Runners besteht mit **1/1 PASS**; Accessibility-Baum, Testperson-Login,
  gemeinsamer Bereich und Datenaktualisierung waren sichtbar bedienbar.
- **PASS:** Der zentrale Regression-Gate steht nach dem Paket-/Runner-Abgleich
  bei **1026/1026 PASS** (Root CJS 626, Root ESM 12, Mobile CJS 20,
  Mobile ESM 291, Backend 77).
- **OFFEN:** Der vollständige konkurrierende Zwei-AVD-Lauf bleibt weiterhin
  **BLOCKED/NOT_RUN**, weil nur ein AVD stabil registriert ist. iOS,
  reale Geräte, Kamera und echte Audioaufnahme bleiben **NOT_RUN**.

## Nachtrag – Zwei-AVD-Gate mit read-only Zweit-AVD

- **PASS:** Ein zweiter API-35-x86_64-AVD wurde ohne `-wipe-data` und ohne
  Zurücksetzen bestehender AVD-Daten auf Port 5556 gestartet. Der frisch
  gebaute Test-APK `app.haushalt.planer.test` wurde auf beide AVDs
  installiert; beide meldeten zunächst `device` und der Bootstatus war
  abgeschlossen.
- **BLOCKED:** Der reproduzierbare Runner
  `node scripts/run-two-avd-native-ui.cjs` erreichte auf `emulator-5556`
  einen Android-System-/Launcher-ANR. Ergebnis:
  `two-avd-native-ui-runner-v2`, **0 PASS, 5 BLOCKED, 3 NOT_RUN**. Der erste
  AVD blieb erreichbar; der Zweit-AVD war zwar als Prozess und Activity
  vorhanden, lieferte aber keine belastbare zugängliche Oberfläche.
- **ABGRENZUNG:** Damit ist der parallele Zweit-AVD technisch gestartet,
  aber der sichtbare Nachweis für Konflikt, Offline-Replay,
  Löschsynchronisierung, Rechteentzug und Haushaltstrennung weiterhin nicht
  erbracht. Browser-Transport **8/8 PASS** und Backend **11/11 PASS** ersetzen
  diesen UI-Nachweis nicht.
- **AUFRÄUMEN:** Die temporäre Loopback-/Metro-Sitzung und der Zweit-AVD
  wurden beendet; `emulator-5554` blieb unangetastet. Es wurden keine
  Repository-, Emulator- oder Datenbankdaten gelöscht.

## Nachtrag – centgenauer Kostenausgleich im gemeinsamen Haushalt

- **PASS:** Der autoritative Server-Summary berechnet für bestätigte
  gemeinsame Buchungen mit expliziter Prozentaufteilung je Mitglied
  bezahlte Summe, Sollanteil, Netto-Saldo und deterministische
  Überweisungsvorschläge. Cent-Restbeträge werden reproduzierbar dem letzten
  Mitglied zugeordnet.
- **PASS:** Buchungen ohne ausdrückliche Aufteilung werden nicht geraten oder
  in einen falschen Ausgleich einbezogen. Sie erscheinen als nicht aufgeteilt;
  die mobile Oberfläche zeigt den offenen Betrag und erklärt, warum noch kein
  Ausgleich vorgeschlagen wird.
- **PASS:** Der gezielte Backend-/UI-Satz besteht mit **14/14 PASS**; der
  zentrale Gate-Lauf danach mit **1028/1028 PASS** (Root CJS 627, Root ESM 12,
  Mobile CJS 20, Mobile ESM 291, Backend 78). Expo-PWA-Export und
  Browser-Praxis (**2/2 PASS**) wurden anschließend erfolgreich ausgeführt.
- **ABGRENZUNG:** Die Berechnung betrifft nur serverseitig bestätigte,
  sichtbare gemeinsame Buchungen. Private oder nicht aufgeteilte Einträge
  werden nicht offengelegt und nicht als scheinbar geklärter Ausgleich
  dargestellt.

## Nachtrag – Kostenanteile für beliebig viele Haushaltsmitglieder

- **PASS:** Die mobile gemeinsame Buchung rendert bei zwei oder mehr
  Mitgliedern für jede Person ein eigenes, zugängliches Prozentfeld. Die
  Eingaben werden als mitgliederbezogene Map an denselben Serververtrag
  übergeben; die bestehende Zwei-Nutzer-Eingabe bleibt kompatibel.
- **PASS:** Leere/ungültige Anteile werden nicht stillschweigend als gültige
  Aufteilung gespeichert; die Summe muss weiterhin exakt 100 Prozent ergeben.
  Strukturtest, Expo-PWA-Export und Gesamtregression bestehen erneut; der
  aktuelle Gate-Stand bleibt **1028/1028 PASS**. PWA-Version:
  `190f09a1271343bb`.

## Nachtrag – Autoritativer Feed für ausstehende gemeinsame Freigaben

- **PASS:** `GET /households/:id/shared-bookings` liefert jetzt neben den
  bestätigten Summen auch den berechtigten Booking-Feed mit Version,
  Freigabezähler, erforderlicher Freigabeanzahl und freigebenden Mitgliedern.
  Ausstehende Buchungen werden nicht in bestätigte Summen oder den
  Kostenausgleich eingerechnet.
- **PASS:** `SharedFinancePanel` verwendet ausschließlich diesen Feed. Die
  alte, fachlich getrennte Haushaltsbuchungsliste wird nicht mehr verwendet,
  um IDs an den Freigabe-Endpunkt zu senden. Dadurch sind `0/N`- und `N/N`-
  Zustände sichtbar und Freigaben bleiben versionsgebunden.
- **PASS:** Store-, HTTP- und UI-Strukturtests sowie der zentrale Gate-Lauf
  bestehen mit **1029/1029 PASS** (Root CJS 627, Root ESM 12, Mobile CJS 20,
  Mobile ESM 291, Backend 79). Der Expo-PWA-Export ist PASS, Version
  `a6ca61dca180e571`.

## Nachtrag – UUIDs für mobile Freigabe-Requests

- **PASS:** `SharedFinancePanel` erzeugt Create- und Korrektur-Requests jetzt
  mit `expo-crypto`-UUIDs statt mit `Math.random()`-Fragmenten. Dadurch bleiben
  Idempotenzschlüssel auch bei zeitgleichen lokalen Aktionen eindeutig und
  nicht vorhersehbar.
- **PASS:** Der UI-Strukturtest verbietet die frühere `Math.random()`-Erzeugung;
  Gesamtregression **1029/1029 PASS**, Browser-Praxis **2/2 PASS** und der
  isolierte Zwei-Nutzer-Transport **8/8 PASS**. Expo-PWA-Export PASS, Version
  `49dd2d17b88a537b`.

## Nachtrag – Gemeinsame Einnahmen in der Freigabestrecke

- **PASS:** Gemeinsame Buchungen tragen nun einen validierten Typ `expense` oder
  `income`; ältere Datensätze migrieren mit dem sicheren Default `expense`.
  Unbekannte Typen werden abgewiesen. Die mobile Oberfläche bietet eine
  eindeutige Auswahl für Ausgabe oder Einnahme.
- **PASS:** Vollständig freigegebene Einnahmen werden separat mit Summe,
  Anzahl und Empfänger-/Zahlerzuordnung ausgewiesen. Sie erscheinen weiterhin
  im autoritativen Freigabe-Feed, werden aber weder als Ausgabe noch im
  Kostenausgleich verwendet. Kostenaufteilungen bleiben auf Ausgaben begrenzt.
- **PASS:** Vertrags-, Store-, HTTP- und UI-Strukturtests bestehen **23/23**;
  die zentrale Regression besteht mit **1032/1032 PASS** (Root CJS 627,
  Root ESM 12, Mobile CJS 20, Mobile ESM 291, Backend 82). Browser-Praxis
  **2/2 PASS**, isolierter Zwei-Nutzer-Transport **8/8 PASS**, Expo-PWA-Export
  PASS, Version `91fb86b8c690db68`. Keine Produktions- oder Cloud-Defaults
  wurden aktiviert.

## Nachtrag – Versionsgebundene gemeinsame Planung

- **PASS:** Die gemeinsame Planung nutzt eine serverseitige SQLite-Strecke mit
  per Mitglied gespeicherten Beiträgen, gemeinsam sichtbaren Budgets und einer
  Haushaltsversion. Die mobile Haushaltsansicht kann Beiträge und Budgets
  lesen, hinzufügen und entfernen; lokale Planwerte werden dabei nicht als
  gemeinsame Serverwerte ausgegeben.
- **PASS:** Speichern ist mit `request_id` idempotent und mit
  `expected_version` gegen konkurrierende Geräte geschützt. Ein veralteter
  Schreibstand wird fail-closed mit HTTP 409 abgewiesen; der gezielte Store-
  und HTTP-Lauf besteht **4/4 PASS**.
- **ABGRENZUNG:** Die Planung bleibt hinter demselben lokalen
  `SHARED_FINANCE_EXPERIMENTAL`-Entwicklungsflag wie die freigabepflichtige
  Shared-Finance-Strecke. Kein Produktions- oder Cloud-Default wurde aktiviert.

## Nachtrag – Browsernachweis für gemeinsame Planung

- **PASS:** Der isolierte echte Edge-Mehrnutzerlauf enthält jetzt das Szenario
  `shared-planning-sync`: Owner-Beitrag und gemeinsames Budget werden im
  Member-Kontext sichtbar; ein veralteter Planstand wird mit HTTP 409
  abgewiesen. Der Lauf besteht mit **9/9 PASS**.
- **ABGRENZUNG:** Dies ist ein synthetischer Browser-/Transportnachweis in
  zwei unabhängigen Kontexten. Der vollständige sichtbare Zwei-AVD-Lauf der
  offenen Konflikt-/Offline-/Löschsequenzen bleibt davon unberührt.

## Nachtrag – Aktueller Gate-Stand nach gemeinsamer Planung

- **PASS:** `node scripts/run-full-regression.cjs` meldet **1037/1037 PASS**
  (Root CJS 628, Root ESM 12, Mobile CJS 20, Mobile ESM 291, Backend 86).
  Der Browser-Transportrunner v3 besteht mit **9/9 PASS** einschließlich
  `shared-planning-sync`; der Expo-PWA-Export ist PASS, Version
  `e908b23e41796ef1`.
- **SICHERHEIT:** Der CORS-Test lässt `PUT` nur für den exakt passenden
  `/households/:id/joint-plan`-Pfad zu; `PUT` auf anderen Endpunkten bleibt im
  Preflight mit 405 gesperrt.

## Nachtrag – Gemeinsame Einnahmen aus dem zentralen Erfassungsflow

- **PASS:** Der Bereich „Erfassen“ blockiert gemeinsame Einnahmen nicht mehr.
  Der Erfassungsentwurf übergibt Typ, Betrag, Beschreibung und Kategorie an
  den autoritativen gemeinsamen Finanzbereich; dieser übernimmt die Angaben
  sichtbar in die Einnahme-/Ausgabe-Auswahl vor der ausdrücklichen Speicherung
  und Freigabe.
- **PASS:** Der mobile Strukturtest prüft die Weitergabe von `kind` und die
  Entwurfsübernahme; die Gesamtregression besteht mit **1038/1038 PASS**.
  Expo-PWA-Export PASS, Version `02d70bc9c4db475e`.

## Nachtrag – Lokale Einkaufsliste und Backup-Abdeckung

- **PASS:** Die echte App enthält jetzt eine lokale Einkaufsliste mit Artikel,
  Menge, optionalem Schätzwert, erledigtem Zustand und explizit bestätigter
  Entfernung. Schätzwerte verändern weder Kontostände noch Buchungen.
- **PASS:** `shopping_items` ist haushaltsbezogen persistiert und wird in den
  lokalen Cloud-Snapshot-/Restore-Tabellen mitgeführt. Die Funktion bleibt
  ausdrücklich lokal; eine gemeinsame Online-Synchronisierung ist nicht
  vorgetäuscht oder aktiviert.
- **PASS:** SQLite-Integrations-, Backup- und UI-Strukturprüfungen bestehen;
  die Gesamtregression meldet **1039/1039 PASS** (Root CJS 630, Root ESM 12,
  Mobile CJS 20, Mobile ESM 291, Backend 86). Der Expo-PWA-Export ist PASS,
  Version `2269c8b81e045580`.

## Nachtrag – Fahrzeugplanung und Scope-Trennung

- **PASS:** Die echte App enthält eine Fahrzeugplanung für Auto, Motorrad,
  Fahrrad, öffentliche Verkehrsmittel und sonstige Fahrzeuge. Monatliche
  laufende Kosten sowie jährliche Versicherung, Abgaben und Wartung werden
  centgenau zu einer monatlichen Rücklage zusammengeführt.
- **PASS:** Fahrzeugpläne werden mit `finance_scope` und `owner_user_key`
  haushaltsbezogen gefiltert, bearbeitet und ausdrücklich gelöscht. Die
  Planung erzeugt keine Buchung, verändert keinen Kontostand und behauptet
  keine aktivierte Online-Synchronisierung.
- **PASS:** Regel-, SQLite-, Backup- und UI-Strukturtests bestehen; die
  Gesamtregression meldet **1042/1042 PASS** (Root CJS 631, Root ESM 12,
  Mobile CJS 20, Mobile ESM 293, Backend 86). Der Expo-PWA-Export ist PASS,
  Version `44e6c16050e7c7b6`.
- **PLATTFORM:** Der lokale Android-Debug-Build mit
  `assembleDebug -PnewArchEnabled=false -PreactNativeArchitectures=x86_64`
  ist **PASS**; das APK wurde unter
  `mobile/android/app/build/outputs/apk/debug/app-debug.apk` erzeugt.

## Nachtrag – Familienkostenplanung und Rücklagen

- **PASS:** Die echte App enthält eine lokale Familienkostenplanung für
  synthetische Haushaltsdaten. Monatliche Lebenshaltung sowie jährliche
  Bildung, Gesundheit und Aktivitäten werden validiert und zu einer
  nachvollziehbaren Jahres- und Monatsrücklage zusammengeführt.
- **PASS:** Familienpläne werden haushaltsbezogen sowie nach
  `finance_scope` und `owner_user_key` gefiltert, können bearbeitet und nur
  nach ausdrücklicher Bestätigung entfernt werden. Die Funktion speichert
  keine sensiblen Profile, erzeugt keine automatischen Buchungen und behauptet
  keine aktivierte Online-Synchronisierung.
- **PASS:** Die Tabelle `family_plans` ist in lokaler Snapshot-/Restore-Logik
  enthalten. Regel-, SQLite-, Backup- und UI-Strukturtests bestehen; die
  zentrale Regression meldet **1045/1045 PASS** (Root CJS 632, Root ESM 12,
  Mobile CJS 20, Mobile ESM 295, Backend 86). Der Expo-PWA-Export ist PASS,
  Version `ad0a078115b89d6c`.
- **PLATTFORM/SICHERHEIT:** Der lokale Android-Debug-Build ist nach der
  Änderung **BUILD SUCCESSFUL**. `git diff --check` und der Secret-Scan sind
  PASS; der Scan meldet 0 credential-förmige Treffer.

## Nachtrag – Haustierplanung: Scope, Bearbeitung und sichere Entfernung

- **PASS:** Haustierpläne werden jetzt bereits in den lokalen SQLite-CRUD-
  Abfragen nach Finanzbereich und `owner_user_key` gefiltert. Ein Benutzer kann
  keinen fremden privaten Plan ändern oder löschen; gemeinsame Pläne bleiben
  auf den gemeinsamen Scope begrenzt.
- **PASS:** Die Planung bietet Bearbeiten und eine ausdrückliche
  Löschbestätigung. Die Anzeige ordnet die Monatsrücklage je Datensatz über
  die stabile ID zu und verwechselt gleichnamige Tiere nicht.
- **PASS:** Backup/Restore migriert und erhält `finance_scope` und
  `owner_user_key` der Tabelle `pets`. Gezielte SQLite-, Backup- und
  Accessibility-/UI-Strukturtests bestehen **19/19 PASS**; die zentrale
  Regression meldet **1046/1046 PASS** (Root CJS 633, Root ESM 12,
  Mobile CJS 20, Mobile ESM 295, Backend 86). Der Expo-PWA-Export ist PASS,
  Version `8a7beb4094d16fd6`.
- **PLATTFORM/SICHERHEIT:** Der Android-Debug-Build ist erneut
  **BUILD SUCCESSFUL**. Diff-Check und Secret-Scan sind PASS mit 0
  credential-förmigen Treffern.

- **BROWSER:** Der isolierte Browser-Praxistest besteht nach der
  Navigationsanpassung weiterhin mit **2/2 PASS**.

## Nachtrag – Konten und Kredite: Scope bis in mutierende Operationen

- **PASS:** Finanzkonten und Kredite erzwingen `finance_scope` und
  `owner_user_key` jetzt in lokalen Listen, Anlage, Änderung und Kreditdetails.
  Fremde private Datensätze sind auch bei direktem SQLite-CRUD nicht sichtbar
  oder änderbar.
- **PASS:** Der Scope wird zusätzlich in kontogebundenen Buchungen,
  Umbuchungen, Stornierungen, manuellen Kontostandskorrekturen sowie deren
  Journalabfragen geprüft. Idempotenzschlüssel binden den Finanzbereich und
  Benutzerkontext mit ein.
- **PASS:** Snapshot/Restore migriert und erhält die Scope-Felder von
  `financial_accounts` und `loans`. Gezielte Struktur-, Guard-, SQLite- und
  Backup-Tests bestehen zusammen **28/28 PASS**; die Gesamtregression meldet
  **1048/1048 PASS** (Root CJS 635, Root ESM 12, Mobile CJS 20,
  Mobile ESM 295, Backend 86).
- **PLATTFORM:** Expo-PWA-Export **PASS**, Version `6686a20f33a6046c`;
  Browser-Praxis **2/2 PASS**; Android-Debug-Build **BUILD SUCCESSFUL**.
  Mobile-Produktionsaudit: **0 vulnerabilities**.
- **SICHERHEIT/ABGRENZUNG:** `git diff --check` und Secret-Pattern-Scan
  bestehen mit **0 Hochrisiko-Treffern**. Keine Cloud-Aktivierung, kein
  Deployment, keine Produktivmigration; iOS unter Windows bleibt `NOT_RUN`.

## Nachtrag – Fixkosten und Abonnements: Scope und Entfernung

- **PASS:** Wiederkehrende Kosten und Abonnements werden nun bereits in den
  lokalen SQLite-Abfragen nach `finance_scope` und `owner_user_key` gefiltert.
  Änderungen oder Löschungen eines fremden privaten Plans werden fail-closed
  abgewiesen; die Darstellung in Fixkosten und Planung nutzt denselben Scope.
- **PASS:** Das Bearbeiten eines Fixkosten-/Abo-Plans bietet eine ausdrücklich
  bestätigte Entfernung. Bereits gebuchte Buchungen bleiben dabei erhalten;
  nur der zukünftige Planwert wird entfernt.
- **PASS:** Snapshot/Restore migriert und erhält die Besitzerfelder für
  `recurring_costs`. Gezielte Tests bestehen **20/20 PASS**; die zentrale
  Regression meldet **1047/1047 PASS** (Root CJS 634, Root ESM 12,
  Mobile CJS 20, Mobile ESM 295, Backend 86). Der Expo-PWA-Export ist PASS,
  Version `3de2613b4ab731b3`; Browser-Praxis **2/2 PASS**.
- **PLATTFORM/SICHERHEIT:** Der Android-Debug-Build ist
  **BUILD SUCCESSFUL**. Diff-Check und Secret-Scan bleiben PASS mit 0
  credential-förmigen Treffern.

## Maßgeblicher letzter Nachtrag – Konten und Kredite

Der oben dokumentierte Scope-Nachweis für Konten und Kredite ist der aktuelle
Stand dieses Abnahmetags: Gesamtregression **1048/1048 PASS**, PWA-Version
`6686a20f33a6046c`, Browser **2/2 PASS**, Android **BUILD SUCCESSFUL**,
npm Audit **0 vulnerabilities** und Secret-Pattern-Scan **0 Hochrisiko-Treffer**.

## Maßgeblicher letzter Nachtrag – Sparziele und Einzahlungen

- **PASS:** Sparziele, manuelle Einzahlungen, Kontoüberträge und Rücknahmen
  prüfen jetzt ebenfalls `finance_scope` und `owner_user_key` in den lokalen
  SQL-Lese- und Änderungsoperationen. Idempotenzschlüssel enthalten den
  Finanzbereich und Besitzer.
- **PASS:** Backup/Restore migriert und erhält die Scope-Felder von
  `savings_goals`. Gezielte Sparziel-Idempotenztests **8/8 PASS**,
  Strukturtests **17/17 PASS**, SQLite **1/1 PASS**, Backup **4/4 PASS**;
  Gesamtregression **1049/1049 PASS**.
- **PLATTFORM/SICHERHEIT:** PWA-Export **PASS**, Version
  `de5a8a13cbb972ee`; Browser-Praxis **2/2 PASS**; Android-Debug-Build
  **BUILD SUCCESSFUL**; npm Audit **0 vulnerabilities**; Secret-Pattern-Scan
  **0 Hochrisiko-Treffer**.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Buchungen, Budgets und Dokumente gehaertet

- **PASS:** Lokale Einnahmen, Ausgaben, Planungslisten, Journalabfragen und
  Stornierungen erzwingen jetzt `finance_scope` und `owner_user_key` bis in
  die mutierenden SQLite-Operationen. Fremde private Buchungen koennen damit
  weder ueber direkte lokale CRUD-Aufrufe sichtbar gemacht noch veraendert
  oder storniert werden.
- **PASS:** Budgets erhalten eine scope-sichere Eindeutigkeit. Private
  Budgets werden je Besitzer getrennt, gemeinsame Budgets bleiben je Haushalt
  eindeutig; die Migration bewahrt vorhandene Zeilen. Lokale Dokumente und
  Belegverknuepfungen pruefen denselben Scope bei Anlage, Anzeige,
  Metadaten-Aenderung und Entfernung.
- **PASS:** Backup/Restore migriert und bewahrt die Scope-Felder fuer
  `entries`, `budgets` und `local_documents`. Gezielte Guards, Struktur-,
  SQLite- und Backup-Tests bestehen **30/30 PASS**; die Gesamtregression
  meldet **1050/1050 PASS** (Root CJS 637, Root ESM 12, Mobile CJS 20,
  Mobile ESM 295, Backend 86).
- **PLATTFORM:** Expo-PWA-Export **PASS**, Version
  `661834eaf569a99d`; Browser-Praxis **2/2 PASS**; Android-Debug-Build
  **BUILD SUCCESSFUL**.
- **SICHERHEIT/ABGRENZUNG:** npm Audit **0 vulnerabilities**, Diff-Check und
  Secret-Pattern-Scan **0 Hochrisiko-Treffer** sind PASS; Cloud-Defaults,
  Deployment und Produktivmigration bleiben ausgeschlossen. Der vollstaendige
  sichtbare Zwei-AVD-Folgefluss und iOS unter Windows bleiben offen bzw.
  `NOT_RUN`.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Planungsszenarien und Planungsplaene gehaertet

- **PASS:** Fahrzeug- und Familienplaene erzwingen `finance_scope` und
  `owner_user_key` jetzt auch bei Bearbeitung und Entfernung. Zukunftsszenarien
  und die lokale Planungsliste verwenden denselben Scope bei Lesen und Anlage;
  fremde private Datensaetze bleiben fail-closed.
- **PASS:** Backup/Restore migriert und bewahrt die Scope-Felder von
  `future_scenarios`. Gezielte Guard-, Struktur-, SQLite- und Backup-Tests
  bestehen **31/31 PASS**; die Gesamtregression meldet **1051/1051 PASS**
  (Root CJS 638, Root ESM 12, Mobile CJS 20, Mobile ESM 295, Backend 86).
- **PLATTFORM:** Expo-PWA-Export **PASS**, Version `3c14a7d75fe479e7`;
  Browser-Praxis **2/2 PASS**; Android-Debug-Build **BUILD SUCCESSFUL**.
- **SICHERHEIT/ABGRENZUNG:** npm Audit **0 vulnerabilities**, Diff-Check und
  Secret-Pattern-Scan **0 Hochrisiko-Treffer**; Cloud-Defaults, Deployment
  und Produktivmigration bleiben ausgeschlossen. Zwei-AVD-Folgefluss und iOS
  unter Windows bleiben offen bzw. `NOT_RUN`.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Legacy-Reports scope-sicher delegiert

- **PASS:** Die weiterhin exportierten Legacy-Funktionen `getPeriodReport`
  und `getExpenseComparison` delegieren jetzt an die scope-sicheren
  Implementierungen. Private Reportdaten und Vergleiche werden damit auch
  ueber die alte API je `owner_user_key` getrennt; der SQLite-Nachweis prueft
  synthetisch Benutzer A gegen Benutzer B.
- **VERIFIKATION:** Syntaxpruefung, SQLite-Integrationstest und mobile
  Strukturtests bestehen; die zentrale Regression bleibt **1051/1051 PASS**
  (638/638 Root CJS, 12/12 Root ESM, 20/20 Mobile CJS, 295/295 Mobile ESM,
  86/86 Backend). Cloud-Defaults, Deployment und Produktivmigration bleiben
  ausgeschlossen.
- **PLATTFORM:** Der aktualisierte Expo-PWA-Export ist **PASS**, Version
  `6d9b6efd56ae9550`; die Browser-Praxis bleibt **2/2 PASS**, der
  Android-Debug-Build ist **BUILD SUCCESSFUL**.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Kontobuchungen scope-sicher

- **PASS:** Konto-verknuepfte Einnahmen und Ausgaben schreiben nun den
  Finanzscope und Besitzer auch auf Entry- und Belegebene. Die atomare
  Kontostornierung prueft denselben Scope vor Rueckbuchung und bleibt fuer
  fremde private Nutzer fail-closed.
- **VERIFIKATION:** SQLite-Integrationstest, Strukturtest und zentrale
  Regression bestehen **1051/1051 PASS**. Browser-Praxis **2/2 PASS** und
  Android-Debug-Build **BUILD SUCCESSFUL**; npm Audit bleibt bei **0
  vulnerabilities**, Secret-Pattern-Scan und Diff-Check sind PASS.
- **PLATTFORM:** Aktualisierter Expo-PWA-Export **PASS**, Version
  `cb7421bf604af425`. Cloud-Aktivierung, Deployment und
  Produktivmigration bleiben ausgeschlossen.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Vergleichszeiträume korrigiert

- **PASS:** `getExpenseComparisonForScope` übergibt das Ende eines
  Vergleichszeitraums jetzt inklusiv an die Report-API. Ein synthetischer
  Folgetag wird nicht mehr versehentlich in den aktuellen Vergleich
  einbezogen; Monats- und Tagesvergleiche bleiben centgenau.
- **VERIFIKATION:** SQLite-Folgetag-Regression, Syntaxprüfung,
  Strukturprüfung und zentrale Regression **1051/1051 PASS**. Browser-Praxis
  **2/2 PASS**; der aktualisierte Expo-PWA-Export ist **PASS**, Version
  `f42699b40ace7816`.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Kryptografische Backup-IDs

- **PASS:** Restore-Vorschau-Token und HTTP-Backup-Request-IDs verwenden
  jetzt kryptografisch sichere Zufallsbytes statt `Math.random()`. Der
  Restore bleibt an Vorschau, erneuten Download, Integritätsprüfung und
  ausdrückliche Bestätigung gebunden; Cloud bleibt deaktiviert.
- **VERIFIKATION:** Gezielte Cloud-Controller-/Transporttests **5/5 PASS**,
  zentrale Regression **1051/1051 PASS**, Browser-Praxis **2/2 PASS** und
  Android-Debug-Build **BUILD SUCCESSFUL**. Der PWA-Export ist **PASS**,
  Version `5eeb81e8182df42d`; im Cloud-Backup-Code verbleiben keine
  `Math.random()`-Aufrufe.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Backup-Restore atomar scope-sicher

- **PASS:** Alle Scope-/Besitzerfelder des lokalen Backup-Restores werden
  direkt innerhalb der exklusiven SQLite-Transaktion eingefügt. Die früheren
  nachgelagerten `UPDATE`-Schritte wurden entfernt; auch der Transfer-Import
  verwendet seine Spaltenliste jetzt eindeutig.
- **VERIFIKATION:** Cloud-Backup-Adaptertests **4/4 PASS**, Syntaxprüfung
  **PASS**, zentrale Regression **1051/1051 PASS** (Root CJS 638, Root ESM
  12, Mobile CJS 20, Mobile ESM 295, Backend 86), Browser-Praxis **2/2
  PASS**. Der Expo-PWA-Export ist **PASS**, Version
  `09d25f161e80e906`; der Android-Debug-Build ist **BUILD SUCCESSFUL**.
- **SICHERHEIT/ABGRENZUNG:** npm Audit **0 vulnerabilities**, Diff-Check und
  Secret-Pattern-Scan **0 Hochrisiko-Treffer**. Cloud-Defaults,
  Deployment und Produktivmigration bleiben ausgeschlossen; der vollständige
  sichtbare Zwei-AVD-Folgefluss und iOS unter Windows bleiben offen bzw.
  `NOT_RUN`.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Backup-Metadaten fail-closed

- **PASS:** Der lokale Restore validiert `finance_scope` und
  `owner_user_key` aus dem Snapshot bereits bei Preview/Apply. Nicht erlaubte
  Scope- oder Besitzerwerte werden vor Dateistaging und vor jeder SQLite-
  Änderung zurückgewiesen; Legacy-Snapshots ohne diese optionalen Felder
  behalten ihre sicheren Defaults.
- **VERIFIKATION:** Cloud-Backup-Adaptertests **5/5 PASS**, Syntaxprüfung
  **PASS**, zentrale Regression **1052/1052 PASS** (Root CJS 638, Root ESM
  12, Mobile CJS 20, Mobile ESM 296, Backend 86), PWA-Verpackung und
  Browser-Praxis **2/2 PASS**. PWA-Version `19be29aa33aed0ea`, Android-
  Debug-Build **BUILD SUCCESSFUL**.
- **SICHERHEIT/ABGRENZUNG:** npm Audit **0 vulnerabilities**, Diff-Check und
  Secret-Pattern-Scan **0 Hochrisiko-Treffer**. Cloud-Defaults,
  Deployment und Produktivmigration bleiben ausgeschlossen; Zwei-AVD-
  Folgefluss und iOS unter Windows bleiben offen bzw. `NOT_RUN`.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Auswertungsbereich fail-closed

- **SICHERHEIT:** Die lokale Auswertungs-API weist unbekannte Finanzbereiche,
  ungültige Besitzerkennungen und ungültige Haushalts-IDs vor der SQL-
  Ausführung zurück. Ein unbekannter Bereich wird nicht stillschweigend als
  privat interpretiert.
- **VERIFIKATION:** SQLite-Integrationstest **1/1 PASS**, zentrale Regression
  weiterhin **1052/1052 PASS** (Root CJS 638, Root ESM 12, Mobile CJS 20,
  Mobile ESM 296, Backend 86), PWA-Neuverpackung und Browser-Praxis
  **2/2 PASS**. Aktuelle PWA-Version: `30bf83d283d363e8`.
- **SICHERHEIT/ABGRENZUNG:** npm Audit **0 vulnerabilities**, Secret-Scan
  **0 Hochrisiko-Treffer**, Diff-Check **PASS**. Der sichtbare Zwei-AVD-
  Nachweis sowie iOS unter Windows bleiben offen bzw. `NOT_RUN`.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Zwei-AVD-UI-Nachweis erneut versucht

- **FACHLICH:** Der isolierte synthetische Vertrag `node scripts/run-two-user-isolated-test.cjs`
  besteht weiterhin mit **11/11 PASS**. Er verwendet eine In-Memory-Datenbank
  und keine Cloud-Zugangsdaten.
- **NATIVE:** Der aktuelle native Runner meldet **0 PASS, 5 BLOCKED, 3 NOT_RUN**:
  `emulator-5554` ist online und die APK installiert, `emulator-5556` fehlt;
  auf dem ersten AVD war `Mehr` im aktuellen Accessibility-Zustand nicht
  auffindbar. Die Folgeflüsse wurden deshalb nicht künstlich hochgestuft.
- **UMGEBUNG:** Nicht-destruktive Starts von `HaushaltsappCryptoApi35Fresh2`
  auf Port 5556 ohne Snapshot-Speicherung und ohne `-wipe-data` scheiterten
  am Emulator-Lock (Fehler 5). Auch ein isoliertes Emulator-Home änderte den
  Zustand nicht. Keine App-, Emulator- oder Datenbankdaten wurden gelöscht;
  iOS unter Windows bleibt `NOT_RUN`.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Native Loopback-Teilnachweis und sichere Szenarioauswahl

- **PASS:** Der native Owner-Session-Teilnachweis wurde auf
  `emulator-5554` mit lokalem Loopback-Backend, Metro-Dev-Client und
  expliziten Testschaltern erneut bedient. Synthetische Anmeldung als
  Testperson 1, gemeinsamer Bereich und Auswahl des serverseitig erzeugten
  synthetischen Online-Haushalts waren sichtbar.
- **SICHERHEIT:** Der Runner behandelt abgelaufene Sitzungshinweise und den
  leeren Offline-Auftrag kontrolliert. Die Haushaltsauswahl faellt nicht mehr
  auf `household-1` oder einen anderen lokalen SQLite-Haushalt zurueck,
  sondern akzeptiert nur den synthetischen Zwei-Nutzer-Haushalt.
- **NOT_RUN/BLOCKED:** `emulator-5556` fehlt weiterhin. Das Element
  `shared-account-create` wurde im langen gemeinsamen Bereich auch mit
  erweitertem Scroll-/Wartebudget nicht sichtbar erreicht. Daher werden
  Konto-Freigabe sowie die vollstaendigen sichtbaren Zwei-AVD-Sequenzen fuer
  Konflikt, Offline-Replay, Loeschsynchronisierung, Rechteentzug und
  Haushaltstrennung nicht als bestanden ausgewiesen. Keine App-, Emulator-
  oder Datenbankdaten wurden geloescht.
- **VERIFIKATION:** Android-Szenario-Strukturtests **4/4 PASS**, zentrale
  Regression **1052/1052 PASS**, PWA-Test **1/1 PASS**, Browser-Praxis
  **2/2 PASS**, npm Audit **0 vulnerabilities**, Diff-Check und
  Secret-Pattern-Scan **0 Hochrisiko-Treffer**. iOS unter Windows bleibt
  **NOT_RUN**.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Native Konto-Freigabe und Synchronisations-Race

- **PASS:** Das isolierte native Szenario `shared-account-permission` besteht
  auf `emulator-5554` mit **1/1 PASS**. Sichtbar bedient wurden die Auswahl
  des serverseitigen synthetischen Haushalts, Kontoanlage, Freigabe auf
  gemeinsam (`Privat machen`) und die anschliessende Ruecknahme
  (`Fuer Haushalt freigeben`). Es wurden nur synthetische Kontowerte
  verwendet.
- **FIX:** Die Kontenaktualisierung ruft nach einer erfolgreichen Aenderung
  keinen konfliktanfälligen Pending-Reconcile mehr auf, wenn parallel die
  laufende Offline-Synchronisation die per-Konto-Sperre haelt. Dadurch bleibt
  die erfolgreiche Kontoaenderung sichtbar, ohne einen irrefuehrenden
  `Synchronisierung oder Bearbeitung läuft`-Hinweis zu erzeugen.
- **VERIFIKATION:** Gezielte Struktur-/Sicherheitstests **24/24 PASS**,
  zentrale Regression **1053/1053 PASS**, PWA-Test **1/1 PASS**,
  Browser-Praxis **2/2 PASS**, PWA-Version `8fdc093f3603d4e5`,
  Android-Debug-Build **BUILD SUCCESSFUL**,
  npm Audit **0 vulnerabilities** und Diff-Check **PASS**.
- **ABGRENZUNG:** `emulator-5556` fehlt weiterhin. Damit ist der sichtbare
  Zwei-AVD-Konflikt-/Offline-/Loesch-/Rechteentzug-/Trennlauf weiterhin
  **BLOCKED/NOT_RUN**; der einzelne Owner-Konto-Teilnachweis wird nicht als
  vollstaendige Zwei-AVD-Abnahme gewertet. iOS unter Windows bleibt
  **NOT_RUN**.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Native Offline-Reconnect-Teilnachweis

- **PASS:** Das isolierte Szenario `offline-replay` besteht auf
  `emulator-5554` mit **1/1 PASS**. Sichtbar wurden der gemeinsame Bereich,
  die synthetische Haushaltsauswahl, die Synchronisierungsaktion, der
  kontrollierte Hinweis fuer eine leere Offline-Warteschlange und danach
  wieder `Daten aktualisieren` bedient.
- **FIX:** Der Runner setzt nach dem Hinweis den Scrollstand auf den Anfang
  zurueck, weil die Aktualisierungsaktion oberhalb des Synchronisierungs-
  buttons liegt. Der Test bleibt nicht-destruktiv und verwendet keine
  Recovery-Schluessel oder echten Finanzdaten.
- **ABGRENZUNG:** Dieser Lauf belegt den leeren-Outbox-/Wiederanlauf-
  Teilfluss auf einem AVD, nicht das Erzeugen und spaetere Replay einer
  echten Offline-Buchung und nicht die vollstaendige Zwei-AVD-Abnahme.
  `emulator-5556` fehlt weiterhin; Konflikt, Loeschsynchronisierung,
  Rechteentzug und Haushaltstrennung bleiben **BLOCKED/NOT_RUN**.
- **VERIFIKATION:** Die gezielten Struktur-/Sicherheitstests bleiben
  **24/24 PASS**, die zentrale Regression **1053/1053 PASS**.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Native Bounds und AVD-Blockade

- **FIX:** Der native Runner akzeptiert jetzt auch gueltige Accessibility-
  Grenzen der konfigurierten 1080x2400-AVDs. Die bisherige Obergrenze von
  1920 Pixeln verwarf die untere Hauptnavigation und war ein Harness-Fehler.
- **PASS:** Der korrigierte Owner-Session-Smoke auf `emulator-5554` besteht
  mit lokalem synthetischem Loopback-Backend und Metro mit **1/1 PASS**.
  Sichtbar bestaetigt wurden `Mehr`, `Gemeinsamer Haushalt`, die synthetische
  Sitzung sowie `Daten aktualisieren`.
- **BLOCKED/NOT_RUN:** `emulator-5556` und der read-only Ersatz-AVD auf
  Port 5558 zeigen `Pixel Launcher isn't responding`; der Lite-AVD war nach
  dem Boot nicht stabil per ADB bedienbar. Deshalb bleiben Konflikt,
  Loeschsynchronisierung, Rechteentzug und Haushaltstrennung als sichtbarer
  Zwei-AVD-Nachweis offen. Es wurden keine AVD- oder App-Daten geloescht.
- **VERIFIKATION:** Gezielte Android-/Native-Tests **14/14 PASS** und
  zentrale Regression **1053/1053 PASS**.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Native Eingabepruefung im Offline-Szenario

- **FIX:** Der native Runner verifiziert jetzt jeden synthetischen Textwert
  nach der ADB-Eingabe im Accessibility-Baum, schliesst die Android-Tastatur
  kontrolliert und behandelt geklippt gemeldete Accessibility-Grenzen erst
  nach erneutem Scroll als klickbar. Die Szenarien fuer Offline-Replay,
  Konflikt und Loeschsynchronisierung legen dafuer echte synthetische
  Vorbedingungen an.
- **NOT_RUN:** Auf `emulator-5554` wurden Betrag und Beschreibung sichtbar
  uebernommen, unmittelbar vor dem Speichern war die Beschreibung sichtbar;
  der App-Submit meldete dennoch `Beschreibung fehlt`. Das ist ein offener
  React-Native-State-/ADB-Eingabemismatch, kein bestaetigter Offline-PASS.
  Weitere Versuche waren zudem durch die bekannte AVD-Scroll-/Session-
  Instabilitaet verlangsamt. `emulator-5556` bleibt nicht verfuegbar.
- **VERIFIKATION:** Node-Syntaxpruefung, gezielte Android-/Native-Tests
  **14/14 PASS**, zentrale Regression **1053/1053 PASS**, Diff-Check und
  Secret-Pattern-Scan **0 Hochrisiko-Treffer**. Es wurden keine App-, AVD-
  oder Datenbankdaten geloescht; iOS unter Windows bleibt **NOT_RUN**.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Android-Build und Eingabegrenzen

- **PASS:** `npx.cmd expo export --platform web` bleibt erfolgreich. Der lokale
  Android-Debug-Build mit `gradlew.bat assembleDebug
  -PreactNativeArchitectures=arm64-v8a` endet über einen temporären kurzen
  Laufwerksalias mit **BUILD SUCCESSFUL**. Der Alias wurde danach entfernt.
- **ABGRENZUNG:** Ein Build im normalen langen Checkoutpfad und die vollständige
  Mehrarchitekturvariante stoßen bei CMake/Ninja auf die Windows-260-Zeichen-
  Grenze in React-Native-/Boost-Headerpfaden. Das ist als Toolchain-/Pfadlimit
  dokumentiert; es wurde keine Android-Konfiguration geändert, um es zu umgehen.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Eingabegrenzen und Kontowechsel

- **FIX:** Die zentrale mobile App sowie die Haushalts- und Finanz-TextInput-
  Wrapper begrenzen
  Beschreibungen, Kategorien, Beträge, Datumswerte, E-Mail-Adressen und
  Passwörter auf die serverseitig akzeptierten Längen. Der persönliche
  Einrichtungscode bleibt bewusst ungekürzt, damit lokale Testzugänge nicht
  durch eine UI-Annahme abgeschnitten werden.
- **FIX:** Der ausgewählte Zahler im gemeinsamen Finanzbereich wird bei einem
  Wechsel der authentifizierten Benutzer-ID zurückgesetzt; ein vorheriger
  Benutzer kann dadurch nicht versehentlich als Zahler übernommen werden.
- **VERIFIKATION:** Mobile-Strukturtests **21/21 PASS**, zentrale Regression
  `node scripts/run-full-regression.cjs` **1055/1055 PASS**, Syntaxprüfung,
  `git diff --check` und Secret-Pattern-Scan **0 Hochrisiko-Treffer**.
- **ABGRENZUNG:** Die bestehende Bewertung bleibt unverändert: der vollständige
  sichtbare Zwei-AVD-Lauf bleibt wegen `emulator-5556` **BLOCKED/NOT_RUN**;
  iOS unter Windows bleibt **NOT_RUN**. Es wurden keine App-, AVD- oder
  Datenbankdaten gelöscht.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Native Offline-Replay bestanden

- **PASS:** Das isolierte Szenario `offline-replay` besteht auf
  `emulator-5554` mit **1/1 PASS**. Mit synthetischer Testperson 1 wurde eine
  synthetische Haushaltsbuchung ohne API-Reverse lokal vorgemerkt, nach der
  Wiederverbindung synchronisiert, bestaetigt und anschliessend wieder in der
  sichtbaren Haushaltsliste gefunden.
- **FIX:** Der Runner setzt Betrag vor Beschreibung, bestaetigt den sichtbaren
  nativen Textwert, schliesst die Tastatur, erkennt authentifizierte Sitzungen
  nur noch ueber echte Aktions-Selektoren und scrollt vor der Replay-Aktion
  deterministisch an den Synchronisierungsbutton. Der statische Text-/State-
  Mismatch ist damit fuer diesen reproduzierbaren Ablauf behoben.
- **ABGRENZUNG:** Dies ist ein Owner-Teilnachweis auf einem AVD. Der
  vollstaendige Zwei-AVD-Lauf fuer Konflikt, Loeschsynchronisierung,
  Rechteentzug und Haushaltstrennung bleibt wegen `emulator-5556`
  **BLOCKED/NOT_RUN**; iOS unter Windows bleibt **NOT_RUN**.
- **FACHLICHER VERTRAG:** `node scripts/run-two-user-isolated-test.cjs`
  besteht aktuell mit **11/11 PASS** in einer frischen In-Memory-Datenbank;
  dieser API-Nachweis ersetzt ausdruecklich nicht den offenen UI-Nachweis.
- **AKTUELLER GERAETESTATUS:** Ein erneuter nichtdestruktiver Start von
  `HaushaltsappCryptoApi35Fresh` auf Port 5556 blieb nach 60 Sekunden ohne
  ADB-Geraet und ohne offenen TCP-Port; nur die gestarteten Emulator-/QEMU-
  Prozesse wurden beendet, keine AVD-Daten.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Gemeinsame Planung mit Eingabegrenzen

- **FIX:** `SharedPlanningPanel` begrenzt Budgetkategorien auf 80 Zeichen und
  eigene Beiträge sowie Budgetbeträge auf 12 Zeichen. Die Grenzen entsprechen
  der Backend-Normalisierung; serverseitige Validierung bleibt weiterhin aktiv.
- **VERIFIKATION:** Mobile-Strukturtests **21/21 PASS** und zentrale Regression
  `node scripts/run-full-regression.cjs` **1055/1055 PASS**. Der PWA-Test war
  zunächst nur wegen des fehlenden vorbereiteten `mobile/dist` nicht startfähig;
  der lokale Ablauf `npm.cmd run pwa:build` wurde danach erfolgreich ausgeführt
  und `scripts/actual-pwa.test.cjs` bestand **1/1 PASS**.
- **SICHERHEIT/ABGRENZUNG:** `git diff --check` und Secret-Pattern-Scan bleiben
  PASS; keine Secrets, echten Finanzdaten oder produktiven Dienste wurden
  verwendet. Zwei-AVD-Folgefluss bleibt wegen `emulator-5556`
  **BLOCKED/NOT_RUN**, iOS unter Windows **NOT_RUN**.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Planungsfelder vollständig begrenzt

- **FIX:** Die echten lokalen Planungsformulare begrenzen nun Namen auf 80
  Zeichen, Zukunftsszenarien auf 100, Eurobeträge auf 12, ISO-Daten auf 10 und
  Szenariomonate auf 3 Zeichen. Das betrifft Kosten-, Haustier-, Fahrzeug-,
  Familien- und Zukunftsplanung und entspricht den vorhandenen Datenbank-
  Grenzen.
- **VERIFIKATION:** Mobile-Strukturtests **21/21 PASS**, Syntaxprüfung und
  zentrale Regression `node scripts/run-full-regression.cjs` **1055/1055 PASS**.
- **SICHERHEIT/ABGRENZUNG:** Es wurden keine Persistenzregeln gelockert und
  keine echten Daten verwendet. Die praktische Planungsabnahme auf Geräten
  sowie der vollständige Zwei-AVD-Lauf bleiben offen; iOS unter Windows bleibt
  **NOT_RUN**.

## Massgeblicher aktueller Nachtrag 02.12.2026 - x86_64-AVD und Native-UI-Harness

- **FIX:** Der lokale Android-Debug-Build wurde passend zu den beiden laufenden
  x86_64-AVDs mit
  `gradlew.bat assembleDebug -PnewArchEnabled=false -PreactNativeArchitectures=x86_64`
  erfolgreich erstellt. Die APK enthält `lib/x86_64/libreactnative.so` und hat
  SHA-256
  `51AFA7EB320353F66EC9D4F65DA605EF2B7A636FF3C09E0F43A4B19EDF4E9CEF`.
  Beide AVDs (`emulator-5554`, `emulator-5556`) meldeten `device`, die echte
  App war installiert und `Meine Finanzen`, `Mehr` und `Start` waren sichtbar;
  keine System-UI-ANR wurde beobachtet.
- **FIX:** Der nicht-produktive Native-UI-Runner leert synthetische Eingabefelder
  vor `adb input text`, wartet nach der Haushaltsauswahl bis zu 30 Sekunden auf
  das dynamische Formular, wartet nach der Navigation auf belastbare Shared-
  Selektoren und erkennt native Bestätigungsbuttons unabhängig von der
  Android-Großschreibung (`LÖSCHEN`, `ENTFERNEN`, `VERLASSEN`).
- **PASS:** Der aktuelle gezielte Konto-/Berechtigungsfluss besteht mit **1/1
  PASS**, der Owner-Session-Smoke mit **1/1 PASS**. Im vollständigen Lauf
  wurden `member-session`, `shared-account-permission` und `offline-replay`
  sichtbar bestanden; die Dialogbestätigungen für Löschen und Rechteentzug
  wurden ebenfalls sichtbar ausgeführt.
- **AKTUELLER GESAMTSTATUS:** Der vollständige Lauf meldete **3 PASS, 1 FAIL,
  4 NOT_RUN, 0 BLOCKED**. `concurrent-conflict` scheiterte am nachgelagerten
  Bearbeitungsfeld, `delete-sync` und `revoke-access` erreichten die zweite
  Geräteprüfung nicht, und `household-separation` konnte nach dem veränderten
  Mitgliedszustand nicht mehr starten. Der Lauf ist deshalb ausdrücklich kein
  8/8-PASS.
- **OFFENE BLOCKADE:** Die Szenarien laufen derzeit in einer gemeinsamen
  In-Memory-Testsession. Rechteentzug, Haushaltstrennung und UI-Unterpanel-
  Zustand beeinflussen dadurch nachfolgende Szenarien; ein automatisches
  Zurücksetzen oder Löschen bestehender Testobjekte wurde nicht eingeführt.
  Der vollständige unabhängige Zwei-AVD-Nachweis bleibt damit **NOT_RUN**.
- **VERIFIKATION:** `node --check scripts/run-two-avd-native-ui.cjs`, die
  gezielten Android-/Harness-Tests **6/6 PASS** und
  `node scripts/run-full-regression.cjs` **1057/1057 PASS**. Es wurden keine
  App-, AVD- oder Datenbankdaten gelöscht; iOS unter Windows bleibt
  **NOT_RUN**.

## Aktueller PWA-Artefakt- und Update-Nachweis 03.12.2026

- **PASS:** Der echte Export `npm.cmd --prefix mobile run pwa:build`,
  `node scripts/actual-pwa.test.cjs` und `node scripts/check-pwa.cjs` bestehen.
  Der aktuelle Service-Worker-Build ist `d4953c1f1e6eebda`; seine Allowlist
  umfasst zehn gehashte Shell-/Bundle-Dateien inklusive SQLite-WASM.
- **VERIFIKATION:** `scripts/current-pwa-artifact.test.cjs` besteht und prüft
  das Manifest `docs/ui-screenshots/current-pwa-artifact-2026-12-03.json`,
  Pfadsicherheit, Bytezahlen, SHA-256-Werte und dass Backup-/Session-/
  Autorisierungsdaten nicht in den PWA-Cache gelangen. Der Test ist im
  Standard ohne ignoriertes `mobile/dist` reproduzierbar; der direkte Laufzeit-
  abgleich erfolgt mit `$env:PWA_ARTIFACT_REQUIRE_DIST='1'; node --test
  scripts/current-pwa-artifact.test.cjs`.
- **UPDATE:** Die Service-Worker-Registrierung verwendet `updateViaCache: 'none'`;
  damit wird der Update-Check nicht durch einen alten HTTP-Cache verdeckt. Das
  Verhalten ist im aktuellen PWA-Packaging-Test vertraglich abgesichert.
- **PRAXIS:** Der separate Lauf `scripts/pwa-update-practical-test.cjs` besteht
  in einem frischen Edge-Profil mit **3/3 PASS**. Registrierung, aktiver
  versionierter Shell-Cache, Allowlist, Reload, echte Versionsrotation mit
  Entfernung des alten Shell-Caches und Fehlerfreiheit wurden gegen
  `mobile/dist` geprüft; das temporäre Profil wird danach entfernt.
- **REPORT:** Der Lauf ist in
  `docs/ui-screenshots/current-pwa-install-update-2026-12-03.json` mit
  synthetischer Fixture, Commit, Browser, Service-Worker-Version und
  gecachten Allowlist-Dateien dokumentiert.
- **SPEICHER:** `scripts/pwa-storage-practical-test.cjs` besteht in zwei
  frischen Edge-Tabs mit **4/4 PASS**. Lesen nach Schreiben über den zweiten
  Tab, parallele synthetische Schreibvorgänge, die 15-MB-Grenze und ungültige
  Pfade wurden gegen den echten `webDocumentStore.mjs` geprüft.
- **SPEICHERREPORT:** Der maschinenlesbare Nachweis liegt in
  `docs/ui-screenshots/current-pwa-storage-2026-12-03.json`; vorhandene
  App-/Browserdaten wurden nicht gelöscht.
- **ABGRENZUNG:** Das ist ein lokales synthetisches Artefakt, keine produktive
  Signierung, Veröffentlichung oder iPhone-Installation. iOS und echte
  Geräte bleiben **NOT_RUN**.

## Aktueller Nachtrag 04.12.2026 – Konfliktprüfung und Gerätegrenze

- **PASS:** Commit `ca2ca9a` verbessert die Konfliktansicht mit lesbaren
  Betrags-/Datums-/Beschreibung-/Kategorie-Zusammenfassungen und ergänzt einen
  stabilen nativen Save-Selector. Der Runner akzeptiert keine beliebigen
  Abweichungen, sondern nur denselben numerischen Wert mit Punkt/Komma.
- **PASS:** `node scripts/run-full-regression.cjs` **1074/1074**, gezielte
  Android-/Mobile-Tests **32/32**, PWA-Galerie **52/52**, Accessibility 573/0/0.
  PWA-Build `2ac5daef60cea09c`; Android-Debug-Build PASS via Pfadverkürzung.
- **BLOCKED:** Der post-fix native Konfliktlauf wurde am 04.12.2026 mit beiden
  AVDs gestartet, aber Android System UI/Launcher meldeten auf beiden Geräten
  einen ANR; der Bericht lautet **1/1 BLOCKED, 0 UI-Schritte**. Der letzte
  vollständige flag-korrekte Lauf vor dem Harness-Fix war 7/8 PASS und 1
  NOT_RUN; dieser Nachweis wird nicht als 8/8 umgedeutet.
- **OFFEN:** iOS/Apple-Toolchain, echte Geräte, manuelle Screenreader-, Kamera-
  und Audioabnahme bleiben unter Windows `NOT_RUN`; Cloud-Default, Deployment,
  Produktivmigration und echte Finanzdaten bleiben ausgeschlossen.

## Aktueller Recovery-/Harness-Nachtrag 04.12.2026

- Beide AVDs wurden nach dem historischen System-UI-/Launcher-ANR
  nichtdestruktiv erholt; `adb devices` meldete erneut beide als `device`, und
  die ANR-Fenster waren danach nicht mehr sichtbar.
- Der isolierte Runner setzt vor dem Buchungsspeichern die Scrollposition
  reproduzierbar zurueck. Der Orchestrator wertet seine Ready-Pruefung nun auch
  dann korrekt aus, wenn der ADB-Helfer direkt einen String liefert.
- Der anschliessende Konfliktversuch blieb **NOT_RUN**: Die synthetische
  Eingabe wurde erreicht, danach war am zweiten AVD der Speichern-Selector bzw.
  die frische synthetische Sitzung nicht stabil sichtbar. Der native Nachweis
  bleibt offen; kein 8/8-Status wird behauptet.
- **VERIFIKATION:** Android-/Mobile-Tests **32/32 PASS**, zentrale Regression
  **1074/1074 PASS**, Secret-Pattern-Scan, Syntaxpruefung, Audit (**0
  vulnerabilities**) und `git diff --check` PASS.

## Aktueller Native-Konflikt-Nachweis 04.12.2026

- Der anschliessende isolierte Lauf fuer `concurrent-conflict` besteht mit
  **1/1 PASS**, **0 FAIL**, **0 NOT_RUN**. Beide AVDs waren aktiv; das Backend
  war frisch, loopback-only und In-Memory.
- Sichtbar bestanden wurden Anmeldung beider Testpersonen, gemeinsame Buchung,
  Owner-/Member-Edit, Synchronisierung, Konfliktdialog und Vergleich mit dem
  aktuellen Serverstand. Der vollstaendige 8-Szenarien-Lauf bleibt offen.

## Aktueller Nachtrag 05.12.2026 – Native-Harness und Emulatorgrenze

- **PASS:** Der aktuelle Branch bestand den zentralen Lauf mit
  **1083/1083 PASS**. Syntaxprüfung, gezielte Native-Strukturtests,
  Mobile-Audit (**0 vulnerabilities**) und Secret-Pattern-Scan (**0
  Hochrisiko-Treffer**) sind ebenfalls PASS.
- **PASS:** Der neue synthetische Performance-Test verarbeitet 10.000
  Buchungen und 250 Konten in der Finanzzusammenfassung innerhalb des lokalen
  Zeitbudgets und prüft dabei die resultierenden Kennzahlen.
- **FIX:** Die gemeinsame Erfasser-Übersicht ist jetzt ausdrücklich von der
  serverautorisierten Kostenaufteilung und dem bestätigungsgebundenen
  Kostenausgleich getrennt; die frühere widersprüchliche Fehlanzeige wurde
  entfernt.
- **PASS:** Vorgemerkte Offline-Löschungen bleiben bis zur Serverbestätigung
  sichtbar und werden in der gemeinsamen Oberfläche eindeutig gekennzeichnet;
  private und haushaltsbezogene Aufträge werden getrennt projiziert.
- **FIX:** Der Native-Runner prüft den tatsächlichen Vordergrund über
  `mCurrentFocus`, `mFocusedApp` und `topResumedActivity`; verdeckte historische
  App-Tasks können dadurch keinen erfolgreichen UI-Zustand vortäuschen.
- **PASS:** Die gezielten synthetischen Szenarien
  `shared-account-permission` und `offline-replay` bleiben separat mit **1/1
  PASS** belegt. Der Backend-Vertrag und diese Teilnachweise ersetzen keinen
  vollständigen sichtbaren Zwei-AVD-Lauf.
- **BLOCKED/NOT_RUN:** `emulator-5556` reproduziert nach nichtdestruktivem
  Neustart weiterhin `Application Not Responding: com.android.systemui`;
  ein frischer API-35-AVD auf Port 5558 zeigt denselben System-UI-/Launcher-
  ANR. Der vollständige sichtbare Lauf für Force-Reauth, Konflikt,
  Löschsynchronisierung, Rechteentzug und Haushaltstrennung bleibt offen.
  Es wurden keine AVD-Daten gelöscht, kein `pm clear` und kein Wipe ausgeführt.
- **ABGRENZUNG:** iOS/Apple-Toolchain, reale Geräte, manuelle Screenreader-,
  Kamera- und Audioabnahme sowie produktive Cloud-Aktivierung, Deployment und
  Produktivmigration bleiben unter Windows **NOT_RUN** bzw. ausgeschlossen.
- **BLOCKED (Build):** Der aktuelle Android-Debug-Gradle-Build scheitert trotz
  kurzer Cachevarianten reproduzierbar an einem CMake/Ninja-Pfad über 260
  Zeichen im React-Native-Transformcache. Der Expo-Webexport bleibt PASS.

## Aktueller Build-Nachtrag 05.12.2026

- **PASS:** `scripts/build-android-debug-short-path.ps1` erzeugt den
  Android-Debug-APK erfolgreich. Der temporäre Laufwerksalias sowie
  isolierte Android-/Kotlin-Userpfade umgehen den CMake/Ninja-Pfad über 260
  Zeichen. Der APK-Hash ist
  `E8A5188DACFA84C48269E94B85E8718828AF319DB48DEDEC13024D045780A465`.
- **SICHERHEIT:** Das Skript hebt die Laufwerkszuordnung im `finally` auf;
  AVD-, App- und Datenbankdaten wurden nicht gelöscht. Alte generierte
  `.cxx`-Metadaten werden nur mit dem ausdrücklichen recoverable Schalter
  `-ResetCmakeCache` verschoben.

## Aktueller Native-Retry 05.12.2026

- **BLOCKED/NOT_RUN:** Der isolierte Retry mit drei synthetischen Szenarien
  endete mit **0/3 PASS, 1 BLOCKED, 2 NOT_RUN**. `concurrent-conflict` wurde
  wegen des Android-System-/Launcher-ANR auf `emulator-5556` blockiert;
  `shared-account-permission` und `offline-replay` liefen in den 120-s-Timeout.
- **SICHERHEIT:** `persistentDataTouched=false` und `appDataReset=false`;
  keine Wipes, `pm clear`-Aufrufe oder Datenbanklöschungen.

## Aktueller Native-Retry 06.12.2026

- **BLOCKED:** Beide vorhandenen AVDs erreichten nach einem
  nichtdestruktiven Start `sys.boot_completed=1`; die Android-System-UI
  meldete jedoch auf `emulator-5554` und `emulator-5556` einen ANR. Der
  isolierte Runner endete mit **0/3 PASS, 3 BLOCKED, 0 NOT_RUN** für die drei
  synthetischen Szenarien.
- **SICHERHEIT:** `persistentDataTouched=false` und `appDataReset=false`;
  keine Wipes, `pm clear`-Aufrufe oder Datenbanklöschungen. Der 05.12.-Lauf
  bleibt als historischer Timeoutnachweis erhalten.

### Technische ANR-Diagnose

- Beide AVDs meldeten `sys.boot_completed=1`; `com.android.systemui` stand
  laut `dumpsys activity processes` dennoch auf `mNotResponding=true`, und der
  Window-Manager fokussierte den System-UI-ANR.
- Ein nichtdestruktiver `am force-stop` der System-UI löste den Zustand nicht;
  der Runner blieb deshalb fail-closed. Es wurden keine System-, App- oder
  Testdaten zurückgesetzt.

## Aktueller Buchungs-Idempotenz-Nachtrag 06.12.2026

- **PASS:** Manuelle Einnahmen, kontolose Ausgaben, Ausgaben mit Beleg und
  kontogebundene Buchungen verwenden jetzt denselben transaktionalen
  `booking_operation_keys`-Mechanismus wie Umbuchungen. Wiederholungen mit
  identischem Schlüssel und identischen Daten liefern dieselbe Ergebnis-ID;
  abweichende Nutzdaten werden abgelehnt.
- **PASS:** Der SQLite-Integrationstest deckt die drei zuvor offenen lokalen
  Buchungswege einschließlich atomarer Belegzuordnung ab; der gezielte Lauf
  besteht mit **42/42 PASS**, der zentrale Gate-Lauf mit **1086/1086 PASS**.

## Aktueller Journal-Suche-Nachtrag 06.12.2026

- **FIX:** Das mobile Buchungsjournal bietet jetzt eine lokale, scope-geschützte
  Suche über Beschreibung, Geschäft und Kategorie sowie Typfilter für alle
  Buchungen, Einnahmen, Ausgaben und Stornierungen.
- **PASS:** `node --test mobile/tests/journalFilter.test.cjs` prüft
  Kategorien-/Textsuche, Typfilter, Storno-Sichtbarkeit, Eingabelimits und die
  private Datentrennung; der gezielte Lauf besteht mit **43/43 PASS**.

## Aktueller Sparziel-Nachtrag 06.12.2026

- **FIX:** Sparziele können im aktiven Finanzbereich bearbeitet werden. Name,
  Zielbetrag, Anfangsbetrag, Monatsplanung und Zieltermin werden gemeinsam
  validiert und bleiben durch die bestehende private/gemeinsame Scope-Prüfung
  getrennt.
- **FIX:** Entfernen ist nur über eine ausdrückliche Bestätigung möglich und
  wird bei vorhandenen Einzahlungen fail-closed abgewiesen. Einzahlungen
  müssen vorher einzeln zurückgenommen werden; eine Kontorückbuchung wird
  dadurch nicht stillschweigend umgangen.
- **VERIFIKATION:** Der gezielte Mobile-/SQLite-Lauf besteht mit **35/35 PASS**;
  die zentrale Regression besteht mit **1090/1090 PASS**. Der PWA-Export nach
  Commit `5690239` ist Build `d925f426165617bf`; Galerie **52/52**, 0 Dialoge,
  0 Browser-/JavaScriptfehler. Accessibility: **590 Controls**, 0 unbenannt,
  0 Fokusfehler, 0 Browser-/JavaScriptfehler über 23 Routen.

## Aktueller Budget-Nachtrag 06.12.2026

- **FIX:** Budgets können im aktiven privaten oder gemeinsamen Finanzbereich
  nach ausdrücklicher Bestätigung entfernt werden. Der Löschpfad prüft
  Haushalt, Finanzbereich und Benutzerbereich; bereits gespeicherte Buchungen
  und Kontostände bleiben unverändert.
- **VERIFIKATION:** Die gezielte Mobile-/SQLite-Prüfung besteht mit **35/35
  PASS**, die zentrale Regression mit **1090/1090 PASS**. Der PWA-Export nach
  Commit `d7808a3` ist Build `7a3db25236068c59`; Galerie **52/52**, 0 Dialoge,
  0 Browser-/JavaScriptfehler. Accessibility: **595 Controls**, 0 unbenannt,
  0 Fokusfehler, 0 Browser-/JavaScriptfehler über 23 Routen.

## Aktueller Kredit-Nachtrag 06.12.2026

- **FIX:** Kredite können im aktiven privaten oder gemeinsamen Finanzbereich
  nach ausdrücklicher Bestätigung entfernt werden. Dabei wird nur die lokale
  Planungs-/Prognosezeile entfernt; bereits gespeicherte Buchungen bleiben
  unverändert.
- **VERIFIKATION:** Besitzer- und Fremdbenutzerpfad bestehen im gezielten
  Mobile-/SQLite-Lauf mit **35/35 PASS**, die zentrale Regression mit
  **1090/1090 PASS**. Der PWA-Export nach Commit `9c03c0b` ist Build
  `dc20830f5ba93c6a`; Galerie **52/52**, 0 Dialoge,
  0 Browser-/JavaScriptfehler. Accessibility: **596 Controls**, 0 unbenannt,
  0 Fokusfehler, 0 Browser-/JavaScriptfehler über 23 Routen.

## Aktueller Crash-Recovery-Nachtrag 06.12.2026

- **FIX:** Die echte Erfassungsoberfläche schreibt vor dem lokalen Commit einen
  begrenzten Entwurf in `booking_operation_drafts`. Der Entwurf enthält keine
  Secrets und führt keine automatische Wiederholung aus.
- **PASS:** Nach einem lokalen Datenbank-Verbindungsneustart wird der offene
  Entwurf mit demselben Vorgangsschlüssel wieder angeboten. Die ausdrückliche
  Fortsetzung verwendet dieselben Nutzdaten und – sofern vorhanden – dieselbe
  geprüfte Belegdatei. Nach erfolgreichem Commit wird nur der Entwurf gelöscht;
  die Buchungs- und Saldoänderung bleibt durch die bestehende SQLite-Transaktion
  und `booking_operation_keys` geschützt.
- **VERIFIKATION:** Node-22-SQLite-Integrationstest mit Entwurf, Verbindung-
  neustart, Wiederlesen, Commit und Bereinigung: **42/42 PASS**. Der echte
  Expo-PWA-Build ist ebenfalls PASS.
- **ABGRENZUNG:** Ein harter nativer Prozessabbruch, echte Hardware und iOS
  sind weiterhin nicht ausgeführt; diese Grenzen bleiben **NOT_RUN**.

## Aktueller Prozessgrenzen-Nachtrag 06.12.2026

- **PASS:** `node --test mobile/tests/bookingRecoveryProcess.test.cjs` beendet
  einen synthetischen Schreibprozess nach der Entwurfspersistierung mit einem
  absichtlichen Prozessgrenzen-Exit vor dem Commit. Ein zweiter Prozess liest
  denselben SQLite-Datensatz, commitet die Buchung mit demselben
  Vorgangsschluessel idempotent genau einmal und entfernt danach den Entwurf.
- **ABGRENZUNG:** Dieser Nachweis prueft die lokale Prozessgrenze, nicht den
  Android-Systemprozess oder einen nativen App-Abbruch. Ein harter nativer
  Prozessabbruch, iOS und echte Hardware bleiben deshalb weiterhin **NOT_RUN**.

## Aktueller Galerie-Nachtrag 06.12.2026

- **PASS:** Die vollständige echte Expo-PWA-Galerie wurde nach dem Commit
  `da652cd` aus `mobile/dist` mit der synthetischen Fixture
  `synthetic-multimonth-household-v1` neu aufgenommen: **52/52** Screenshots,
  0 Dialoge und 0 Browser-/JavaScriptfehler in Microsoft Edge.
- **PASS:** Galerie-, Produkt- und Accessibility-Vertragstest bestehen **3/3**;
  das Manifest `docs/ui-screenshots/current-complete-product-gallery-2026-12-03.json`
  enthält die Commitbindung und SHA-256-Werte der Aufnahmen. iOS bleibt
  `NOT_RUN`.

## Aktueller Accessibility-/PWA-Artefakt-Nachtrag 06.12.2026

- **PASS:** Der vollständige Accessibility-Lauf gegen den neuen Journalstand
  prüfte **578 sichtbare Controls**, 0 unbenannte Controls, 0 Fokusfehler und
  0 Browser-/JavaScriptfehler über alle 23 Galerie-Routen bei `390x844`.
- **PASS:** Das PWA-Artefaktmanifest wurde nach dem Export neu aufgezeichnet;
  Build-Version `e010607ea100f3d7`, 10 hashgeprüfte Dateien und Commitbindung
  `da652cd`. Der direkte Dist-Abgleich besteht.

## Maßgeblicher aktueller Nachtrag 06.12.2026 – Kontoverwaltung

- **FIX:** Konten können im aktiven privaten oder gemeinsamen Finanzbereich
  nach ausdrücklicher Bestätigung entfernt werden. Die Datenbank prüft dabei
  den Finanzbereich und den Benutzerbereich; ein fremder Benutzer kann das
  Konto nicht entfernen.
- **FAIL-CLOSED:** Konten mit Buchungen, Umbuchungen, manuellen
  Kontostandskorrekturen oder verknüpften Sparziel-Einzahlungen werden nicht
  entfernt. Historie und verbundene Daten werden nicht automatisch gelöscht.
- **NACHWEIS:** Besitzer-/Fremdbenutzer-Schutz, erfolgreicher Löschpfad und
  vier Historien-Sperren bestehen im gezielten Mobile-/SQLite-Lauf (**35/35
  PASS**); die zentrale Regression besteht mit **1090/1090 PASS**.
- **NACHWEIS:** Der PWA-Export ist an Commit `5b51438` und Build
  `801a110ff1283258` gebunden. Die synthetische Galerie besteht mit **52/52**
  ohne Dialoge oder Browserfehler; der vollständige Accessibility-Lauf prüfte
  **596 Controls**, 0 unbenannte Controls, 0 Fokusfehler und 0 Browser- bzw.
  JavaScriptfehler über 23 Routen.

## Maßgeblicher aktueller Nachtrag 06.12.2026 – Kategorienverwaltung

- **FIX:** Kategorien können im Bereich „Meine Kategorien“ nach ausdrücklicher
  Bestätigung entfernt werden. Freie Kategorien werden gelöscht; bestehende
  Buchungen werden nicht automatisch umkategorisiert.
- **FAIL-CLOSED:** Die Datenbank blockiert das Entfernen bei Unterkategorien,
  Buchungen, Budgets oder Kostenplänen. Ein fehlender oder ungültiger
  Kategorienachweis wird ebenfalls abgewiesen.
- **NACHWEIS:** Die gezielte Mobile-/SQLite-Prüfung besteht mit **36/36 PASS**;
  die zentrale Regression besteht mit **1091/1091 PASS**.
- **NACHWEIS:** Der PWA-Export ist an Commit `c363f09` und Build
  `db1555568a02c3d2` gebunden. Die synthetische Galerie besteht mit **52/52**
  ohne Dialoge oder Browserfehler; der vollständige Accessibility-Lauf prüfte
  **612 Controls**, 0 unbenannte Controls, 0 Fokusfehler und 0 Browser- bzw.
  JavaScriptfehler über 23 Routen.

## Maßgeblicher aktueller Nachtrag 06.12.2026 – Dokument-Hash beim Import

- **FIX:** Nach jeder erfolgreichen lokalen Dokumentkopie berechnet die echte
  App den SHA-256-Hash der tatsächlich gespeicherten Bytes. Das gilt für den
  unabhängigen Dokumentimport sowie für Belege an privaten und kontogebundenen
  Buchungen; Web-Dokumente werden nach dem Schreiben erneut aus dem lokalen
  Store gelesen.
- **FAIL-CLOSED:** Ungültige Hashwerte werden vor dem SQLite-Commit abgewiesen.
  Der Hash wird in `local_documents` gespeichert und in die lokale
  Idempotenzsignatur aufgenommen. Beim Wiederaufnehmen eines Erfassungsentwurfs
  wird die vorhandene Datei erneut gehasht.
- **NACHWEIS:** Gezielte Integritäts-/SQLite-/Native-Tests **20/20 PASS**;
  zentrale Regression **1092/1092 PASS**; npm Audit **0 vulnerabilities**;
  Secret-Scan **0 Hochrisiko-Treffer**.
- **NACHWEIS:** Code-Commit `87eeff3`. Der PWA-Export ist an Build
  `b94b900a228566cb` gebunden; Galerie **52/52**, 0 Dialoge, 0 Browser- oder
  JavaScriptfehler; Accessibility **612 Controls**, 0 unbenannt, 0 Fokusfehler,
  0 Fehler über 23 Routen. iOS bleibt unter Windows `NOT_RUN`.

## Maßgeblicher aktueller Nachtrag 06.12.2026 – Kategorie-Referenzintegrität

- **FIX:** Buchungen, beleggebundene Buchungen sowie einfache und periodische
  Fixkostenpläne prüfen vor dem Schreiben, ob jede referenzierte Kategorie
  tatsächlich existiert. Ungültige IDs und nicht existente Kategorien werden
  fail-closed mit `Kategorie nicht gefunden` abgewiesen.
- **TRANSAKTIONSSICHERHEIT:** Die Prüfung erfolgt innerhalb derselben lokalen
  SQLite-Transaktion wie die jeweilige Buchung; bei einem Fehler bleibt kein
  Teilobjekt zurück.
- **NACHWEIS:** Gezielt **13/13 PASS**; zentrale Regression **1093/1093 PASS**;
  Code-Commit `0659e01`; npm Audit **0 vulnerabilities** und Secret-Scan ohne
  Hochrisiko-Treffer.

## Maßgeblicher aktueller Nachtrag 06.12.2026 – Haushalts-Existenzguards

- **FIX:** Neue Fixkostenpläne, periodische Kostenpläne, Kredite, Sparziele,
  Haustiere, Fahrzeuge, Familienpläne und Zukunftsszenarien prüfen vor dem
  Insert, ob der angegebene Haushalt tatsächlich existiert.
- **FAIL-CLOSED:** Ungültige Haushalts-IDs werden mit `Haushalt nicht gefunden`
  abgewiesen; dadurch entstehen in den Planungstabellen keine verwaisten
  Datensätze.
- **NACHWEIS:** Gezielte SQLite-/Guard-Prüfung **14/14 PASS**; zentrale
  Regression **1094/1094 PASS**; Code-Commit `8f3ab89`; npm Audit **0
  vulnerabilities** und Secret-Scan ohne Hochrisiko-Treffer.
