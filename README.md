# Haushaltsapp

Private Entwicklung einer persönlichen und gemeinsamen Haushaltsplanungs-App für iPhone und Android. **Entwicklungsprototyp – nicht für echte Finanzdaten freigegeben.**

## Verbindlicher Produktumfang

**Haushaltsplanung, keine Banking-App.** Einnahmen, Ausgaben, Budgets, Fixkosten und Abos werden privat oder ausdrücklich gemeinsam geplant und erfasst. Keine Überweisungen, keine Zahlungsaufträge und keine automatische Bankanbindung. Banknamen und Kontostände sind höchstens freiwillige manuelle Planungshilfen. Zwei getrennte persönliche Zugänge und ein gemeinsamer Haushalt sind das Ziel; geräteübergreifende Kopplung ist noch nicht freigegeben.

## Bestehender technischer Stand

Klare Trennung von Kontoständen, tatsächlich gebuchten Geldbewegungen, Verpflichtungen und Planungen. Umbuchungen sind keine Ausgaben. Österreichische Banken lassen sich auch ohne automatische Bankanbindung manuell erfassen.

## Aktueller Stand

- Expo-/React-Native-App unter [mobile/](mobile/) mit lokaler SQLite-Datenbank.
- Einnahmen, Ausgaben, Kategorien, Budgets, Fixkosten, Sparziele und Buchungsjournal.
- Historisch implementierte lokale Kontobuchungen, interne Umbuchungs-Rechenlogik, Storno und protokollierte Kontostandskorrekturen. Diese lösen keine echten Banküberweisungen aus und sind nicht der Produktfokus.
- Foto-/PDF-Belege an Buchungen. Native Android-OCR ist lokal verdrahtet und
  übernimmt Vorschläge erst nach ausdrücklicher Bestätigung; im Web/iPhone ist
  die Texterkennung nicht als automatisch verfügbar zugesagt.
- Getrennter lokaler Beispielhaushalt über **Mehr → Demo-Haushalt öffnen**.
- Vorgangsschlüssel schützen manuelle Einnahmen, Ausgaben mit/ohne Beleg,
  Kontobuchungen und Umbuchungen innerhalb einer laufenden UI-Aktion. Offene
  Erfassungsentwürfe werden vor dem Commit begrenzt lokal gespeichert und nach
  einem Neustart ausdrücklich zur Fortsetzung angeboten; ein harter nativer
  Prozessabbruch bleibt separat nicht simuliert.
- Automatisierte Cent-Rechen-, Beleg- und Datenbank-Schutzprüfungen in [GitHub Actions](.github/workflows/mobile-unit-tests.yml).

## Ausprobieren

Die **öffentliche, rein statische Beispiel-Demo** ist unter [haushaltsplaner-vorschau.onrender.com](https://haushaltsplaner-vorschau.onrender.com) bereitgestellt (Quellcode: [public-demo/](public-demo/)). Sie speichert nur lokale Demodaten im jeweiligen Browser; **kein Login, keine Synchronisierung, keine echten Konten**. Die Bedienung auf echten iPhones ist noch nicht abgenommen. Eine getrennte [lokale Browser-Vorschau](docs/browser-test/index.html) liegt weiterhin im privaten Repository. Die native App benötigt derzeit einen lokalen Expo-Entwicklungsserver; ein TestFlight-Build steht noch nicht bereit. Siehe [Testanleitung](docs/testfreigabe-und-demo.md). Bitte nur erfundene Testdaten verwenden.

Für die tatsächliche lokale App steht der zentrale Start unter [docs/LOKALE-APP-START.md](docs/LOKALE-APP-START.md) und `scripts/start-local-app.ps1` bereit.

## Dokumentation

**Bei jedem Entwicklungsschritt fortschreiben:** [Projektübergabe](docs/UEBERGABE.md) und [Entwicklungsplan](docs/ENTWICKLUNGSPLAN.md). Diese beiden Dateien ermöglichen den direkten Wiedereinstieg in einem neuen Chat.

- [Finanzmodell und Architektur](docs/finanzmodell-und-produktarchitektur.md)
- [Produktprinzipien und Qualitätskriterien](docs/produktprinzipien-und-qualitaetskriterien.md)
- [Testfreigabe und Demo](docs/testfreigabe-und-demo.md)
- [Mobile-App und Entwicklungsgrenzen](mobile/README.md)

## Noch offen

Die aktuelle Qualitätsmatrix in
[docs/ABNAHMEMATRIX-7-PHASEN.md](docs/ABNAHMEMATRIX-7-PHASEN.md) ist maßgeblich.
Offen bzw. bewusst nicht freigegeben bleiben iOS/Apple-Geräte, echte
Smartphones, manuelle Screenreader-Abnahme, Kamera-/Audio-Hardware, geschützte
Android-Release-Signierung, produktive Cloud-Aktivierung, Deployment und
Produktivmigration. Die Entwicklungs-Synchronisierung und der isolierte
synthetische Zwei-AVD-Nachweis sind geprüft, ersetzen aber keine
Produktionsfreigabe. Die öffentliche statische Demo bleibt eine lokale
Vorschau ohne Login und ohne Synchronisierung.

## Historischer Qualitätsstand 03.12.2026

- `node scripts/run-full-regression.cjs`: **1072/1072 PASS**.
- Vollständige aktuelle PWA-Galerie: **52/52** synthetische Aufnahmen über 23
  Routen; Accessibility-Audit: 573 Controls, 0 unbenannte Controls, 0
  Fokusfehler, 0 Browserfehler.
- PWA-Artefakt, Service-Worker-Update (**3/3**) und Zwei-Tab-/Quota-
  Grenztests (**4/4**) sind versioniert dokumentiert.
- Android-Native-Zwei-AVD-Abnahme: **8/8 PASS** mit isolierten synthetischen
  Szenarien; iOS bleibt unter Windows **NOT_RUN**.
- Die reale App verwendet die fünf Bereiche `Start`, `Finanzen`, `Erfassen`,
  `Planung` und `Mehr`. Der lokale Planungsentwurf ist ausdrücklich vom
  serverseitigen Bereich „Gemeinsame Planung“ getrennt.

## Sicherheit

Keine echten Bank- oder Finanzdaten für Tests verwenden. Keine Passwörter, Tokens oder Umgebungsdateien mit Geheimnissen committen.

## Historischer Qualitätsstand 04.12.2026

- Commit `ca2ca9a` verbessert die Konfliktprüfung im gemeinsamen Haushalt:
  lokale und aktuelle Serverstände werden als lesbare Betrags-, Datums-,
  Beschreibungs- und Kategorie-Zusammenfassungen angezeigt; interne Queue-
  IDs und rohe JSON-Daten erscheinen nicht mehr in der normalen UI.
- Der Bearbeiten-Speichern-Button besitzt einen expliziten stabilen nativen
  Selector. Der isolierte Android-Runner akzeptiert bei numerischen Eingaben
  nur denselben Wert mit lokaler Punkt-/Komma-Schreibweise.
- `node scripts/run-full-regression.cjs`: **1074/1074 PASS**; gezielte
  Android-/Mobile-Vertragstests: **32/32 PASS**. PWA-Export und Artefakt-
  Vertrag sind PASS, Build-Version `2ac5daef60cea09c`.
- Die aktuelle PWA-Galerie ist **52/52 PASS**; Accessibility umfasst 573
  Controls, 0 unbenannte Controls, 0 Fokusfehler und 0 Browser-/JS-Fehler.
  Die aktuellen Reports sind an Commit `ca2ca9a` gebunden.
- Der Android-Debug-Build ist über den temporären kurzen Pfad PASS;
  APK-SHA-256: `08CE593BB21137A5F70DD5902327EE85C2179BF650B3185ABBC4A8AC2293A90D`.
- **OFFEN/BLOCKED:** Der post-fix native Konflikt-Einzeltest wurde mit beiden
  AVDs gestartet, aber Android System UI/Launcher meldeten auf beiden Geräten
  einen ANR; Ergebnis **1/1 BLOCKED, 0 UI-Schritte**. Der letzte vollständige
  flag-korrekte Lauf vor dem finalen Harness-Fix war 7/8 PASS, 1 NOT_RUN; kein
  8/8-Status wird daraus abgeleitet. iOS, reale Geräte, Screenreader, Kamera
  und Audio bleiben NOT_RUN.

## Aktueller Recovery-/Harness-Nachtrag 04.12.2026

- Beide AVDs wurden ohne Datenloeschung von System-UI-/Launcher-ANR erholt;
  beide meldeten danach `device` und keine sichtbaren ANR-Fenster.
- Der Native-Runner setzt vor dem Buchungsspeichern die Scrollposition
  reproduzierbar zurueck; der isolierte Orchestrator wertet seine ADB-Ready-
  Antwort jetzt korrekt aus. Regression bleibt **1074/1074 PASS**.
- Der anschliessende Konfliktlauf bleibt **NOT_RUN**, weil nach synthetischer
  Eingabe am zweiten AVD der Speichern-Selector bzw. die frische Sitzung nicht
  stabil sichtbar war. Kein 8/8-Status wird daraus abgeleitet.

## Historischer Native-Konflikt-Nachweis 04.12.2026

- Der nachfolgende isolierte Lauf
  `NATIVE_UI_ISOLATED_SCENARIOS=concurrent-conflict node scripts/run-two-avd-native-ui-isolated.cjs`
  besteht mit **1/1 PASS**, **0 FAIL**, **0 NOT_RUN**. Beide AVDs waren aktiv;
  das Backend war frisch, loopback-only und In-Memory.
- Sichtbar bestanden wurden Anmeldung beider synthetischer Testpersonen,
  gemeinsame Buchung, Owner-/Member-Edit, Synchronisierung, Konfliktdialog und
  Vergleich mit dem aktuellen Serverstand. Der vollständige 8-Szenarien-
  Nachweis bleibt davon getrennt offen.


## Verbindlicher Entwicklungs-Masterplan

Die weitere Entwicklung folgt dem vollständigen [7-Phasen-Masterplan](docs/MASTERPLAN-7-PHASEN.md). PR #43 bleibt Draft; produktive Migrationen, Deployments und Merges nach `main` erfolgen nur nach ausdrücklicher Freigabe.

## Aktueller Qualitätsstand 06.12.2026

- Der aktuelle Produkt-/Harnessstand ist auf
  `integration/complete-haushaltsapp-consolidation` geprüft.
- `node scripts/run-full-regression.cjs` besteht mit **1086/1086 PASS**;
  Mobile-Audit meldet **0 vulnerabilities**, der Secret-Scan **0
  Hochrisiko-Treffer**.
- `scripts/finance-performance.test.cjs` belastet die Finanzzusammenfassung
  mit 10.000 synthetischen Buchungen und 250 Konten innerhalb des lokalen
  Zeitbudgets.
- Die gemeinsame Haushaltsoberfläche trennt jetzt die Erfasser-Übersicht klar
  vom serverautorisierten, bestätigungsgebundenen Kostenausgleich.
- Vorgemerkte Offline-Löschungen bleiben bis zur Serverbestätigung sichtbar;
  die getrennte UI-Projektion verhindert ein irreführendes vorzeitiges
  Verschwinden von Buchungen.
- Das Buchungsjournal unterstützt jetzt lokale Suche nach Beschreibung,
  Geschäft und Kategorie sowie Filter für Einnahmen, Ausgaben und Stornierungen.
- Die aktuelle PWA-Galerie bleibt mit **52/52 PASS** und 578 Controls,
  0 unbenannten Controls, 0 Fokusfehlern und 0 Browserfehlern belegt.
- Die Galerie wurde am 06.12.2026 aus dem aktuellen `mobile/dist` neu erzeugt;
  ihr Manifest ist an `da652cd` gebunden. Der isolierte Capture-Lauf meldete
  52/52 Aufnahmen, 0 Dialoge und 0 Browser-/JavaScriptfehler.
- Der Native-Runner prüft den tatsächlichen Vordergrund jetzt fail-closed.
  Der vollständige sichtbare Zwei-AVD-Lauf ist aktuell **BLOCKED/NOT_RUN**:
  `emulator-5556` sowie ein frischer API-35-AVD auf Port 5558 reproduzieren
  einen Android-System-UI-/Launcher-ANR. Es wurden keine AVD-Daten gelöscht.
- Der aktuelle Android-Debug-Gradle-Build ist über
  `scripts/build-android-debug-short-path.ps1` **PASS**; der temporäre
  Laufwerksalias und die isolierten Android-/Kotlin-Userpfade umgehen den
  CMake/Ninja-Pfad über 260 Zeichen. APK-SHA-256:
  `E8A5188DACFA84C48269E94B85E8718828AF319DB48DEDEC13024D045780A465`.
  Bei einem vorhandenen alten `.cxx`-Zustand steht dafür der explizite,
  recoverable Schalter `-ResetCmakeCache` zur Verfügung. Expo-Webexport und
  JavaScript-Gate bleiben PASS.
  Die gezielten Szenarien `shared-account-permission` und `offline-replay`
  bleiben separat bestanden; daraus wird kein 8/8-Status abgeleitet.
- iOS/Apple-Toolchain, reale Geräte, manuelle Screenreader-, Kamera- und
  Audioabnahme sowie produktive Cloud-Aktivierung, Deployment und
  Produktivmigration bleiben **NOT_RUN** bzw. ausgeschlossen.
