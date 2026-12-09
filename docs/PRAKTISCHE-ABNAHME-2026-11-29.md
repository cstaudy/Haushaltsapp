# Praktische Abnahme - 29.11.2026

Dieser Nachweis trennt lokale Praxispruefungen, Neon-Read-only-Pruefungen und nicht ausgefuehrte externe Abnahmen. Es wurden ausschliesslich synthetische Daten verwendet.

## Browser

`scripts/browser-practical-test.cjs` startet eine eigene temporaere Edge-Instanz mit einem neuen Profil und einem lokalen Repository-Server. Bestehende Browserprofile werden nicht geoeffnet. Playwright wird nur aus dem temporaeren Runner geladen.

Reproduzierbarer Aufruf:

```powershell
$runner = Join-Path $env:TEMP 'haushaltsapp-playwright-runner'
$env:NODE_PATH = Join-Path $runner 'node_modules'
node scripts/browser-practical-test.cjs
Remove-Item Env:NODE_PATH -ErrorAction SilentlyContinue
```

Ergebnis: **PASS 2/2**. Geprueft wurden Navigation, Konto, Buchung, Fixkosten, Jahresplan, Budget, Sparziel, synthetischer Foto-/PDF-Import, lokale Persistenz und die Bestaetigungspruefung.

## Android-Dateien und OCR

Beide AVDs `emulator-5554` und `emulator-5556` waren online und hatten die Debug-App installiert. Der echte Android-Dokumenten-Picker zeigte die synthetischen Dateien aus einem temporaeren Download-Ordner.

- Synthetische PDF: **14 Bytes**, gespeicherte App-Datei bytegleich, SHA-256 `f246a0043abad99c6fe9964c6dbd54b20a506bdd2720b0bf7b14a21f9bc4aa61`.
- Synthetisches OCR-PNG: **8899 Bytes**, gespeicherte App-Datei bytegleich, SHA-256 `3004658ec14fa9a74cf3cc1f82431e3ba29302c000eef78ecf46e6f67bd909e1`.

Der PDF- und PNG-Pfad wurde ueber den nativen Picker ausgewaehlt und ueber "Datei dauerhaft lokal speichern" gespeichert. Die lokale ML-Kit-OCR wurde auf dem groesseren synthetischen Bild ausgefuehrt. Das Ergebnis enthielt einen synthetischen Haendler, Betrag und Datum und wurde erst nach der ausdruecklichen Schaltflaeche "UEBERNEHMEN" in die Metadatenfelder uebernommen. Die native Pipeline meldete einen erfolgreichen lokalen Vision-Kit-Lauf. Ein absichtlich zu kleines 1x1-Pixel-Bild wurde fail-closed mit der Mindestgroessenpruefung abgewiesen.

## Spracheingabe

Das deutsche Android-On-Device-Sprachmodell wurde ueber den Systemdialog installiert. Der Recognizer startete anschliessend mit `de-DE` und wurde wieder beendet. Ohne eine Audioquelle meldete Android erwartungsgemaess `no-speech`; eine echte Transkription und die anschliessende Buchungsbestaetigung sind daher **NOT_RUN**, nicht PASS.

## Neon-Read-only-Pruefung und E2E

Der autorisierte Neon-MCP bestaetigte erneut ausschliesslich den Zielbranch `green-rice-05247782` / `dev-cloud-storage` (`br-quiet-base-bgggo9zw`) und die Datenbank `haushaltsapp`:

- Branchzustand `ready`, direkter Testbranch; keine Aenderung an anderen Projekten.
- `haushaltsapp_cloud_backend`: kein Superuser, kein CREATEDB/CREATEROLE, kein BYPASSRLS, Login ueber Passwort.
- `backup_manifest_sha256`, Legacy-Variante und `complete_backup` sind `SECURITY DEFINER` und fuer die Runtime-Rolle ausfuehrbar.
- Drei aktive Immutability-Trigger fuer Backup-Sets, Backup-Parts und Backup-Dateien.
- Vorhandener Neon-Zustand: 8 vollstaendige Backup-Saetze mit 13 Parts und 12111 registrierten Bytes; 12 unvollstaendige Saetze ohne Parts. Es erfolgte keine Loeschung.

Der lokale Neon-CLI-Befehl ist nicht im PATH installiert; der vorgesehene `npx neon@latest`-Aufruf konnte jedoch die bereits autorisierte lokale CLI-Sitzung verwenden. Die bestehende branchgebundene Credential-ID wurde einmal in-place erneuert, das Passwort der bestehenden Backend-Rolle einmal gezielt aktualisiert und anschliessend nur der veraltete Storage-Secret-Wert derselben Credential-ID neu abgerufen. Es wurde kein zusaetzlicher Schluessel angelegt. Werte wurden ausschliesslich im lokalen Prozess verarbeitet und direkt im Windows Credential Manager gespeichert.

Der anschliessende echte synthetische Neon-E2E lief mit Exit-Code 0. Direkter Host, TLS-Zertifikats- und Hostnamenpruefung, verschluesselter Upload, gespeicherte Bytes, SHA-256, Download, Entschluesselung, Restart-Restore und Benutzertrennung wurden geprueft. Ergebnis: **PASS**, `objects=4`; keine automatische Loeschung.

Die anschliessende schreibfreie MCP-Kontrolle sah 9 vollstaendige Backup-Saetze mit 15 Parts und 12609 registrierten Bytes sowie 13 unvollstaendige Saetze ohne Parts. Der neue Lauf liess alle Testobjekte bestehen.

## Qualitaetsgates

- Zentrale Regression: **976/976 PASS**, Exit-Code 0.
- Isolierter Browserlauf: **2/2 PASS**.
- Backend- und Mobile-`npm audit --omit=dev --audit-level=high`: **0 vulnerabilities**.
- Expo Doctor: **20/20 PASS**.
- `start-neon-cloud-test.ps1 -ValidateOnly`: **PASS**, ohne Netzwerk und ohne Zugangsdaten.
- Node-Syntaxpruefung, PowerShell-Validierung und `git diff --check`: **PASS**.
- Secret-Scan: **PASS**. Die einzigen Treffer sind explizite synthetische Platzhalter in Testquellen; keine echten Zugangsdaten wurden gefunden.

## Status

### PASS

Lokale Regression, Browser-Praxis, Android-Picker, lokale OCR mit Bestaetigungs-Gate, Datei-Byte-/Hashvergleich, aktueller direkter Neon-E2E, Neon-SQL-Read-only-Pruefung, Audits und statische Sicherheitsgates.

### FAIL

Keine Fehler im ausgefuehrten Lauf.

### BLOCKED

Vollstaendiger Zwei-Nutzer-Offline-/Konflikt-/Loesch-/Rechteentzug-UI-Lauf und reale iOS-Abnahme bleiben durch fehlende externe Plattformnachweise offen.

### NOT_RUN

Echte Sprachaufnahme, Kamerahardware, reales Android-/iOS-Geraet, iOS unter Windows und produktive Betriebsabnahme. Cloud bleibt standardmaessig deaktiviert.

## Nachtrag – Zwei-Nutzer-Praxis und UX-Galerie

Der aktuelle Nachweis praezisiert die historische Statuszeile oben:

- **PASS:** `scripts/two-user-practical-test.cjs` wurde gegen einen frischen lokalen synthetischen Serverprozess mit `MOBILE_TWO_USER_UI_TEST=1` und `SHARED_FINANCE_EXPERIMENTAL=1` ausgefuehrt. Alle 11 Schritte bestanden: getrennte Sitzungen, Rollen, private/gemeinsame Konten, Freigabe/Ruecknahme, Sichtbarkeit privater Buchungen, Idempotenz, Versionskonflikt, Zahler/Kostenaufteilung, bestaetigte Loeschsynchronisierung, Eigentumsuebertragung, Austritt und erneute Einladung.
- **PASS:** Zwei Android-AVDs bedienten den test-only Einladungs-/Annahmefluss. Der Offline-Queue-/Wiederanlaufpfad wurde mit unterbrochenem Loopback-Server und anschliessendem synthetischem Wiederanlauf praktisch bedient; die vorgemerkte Buchung wurde genau einmal uebertragen. Das ist ein echter Teilnachweis, nicht die Behauptung einer vollstaendigen Zwei-AVD-UI-Abnahme.
- **PASS:** Der Logout-Fehler durch eine nicht definierte State-Referenz wurde entfernt. Die gemeinsame Finanzanzeige verwendet Mitgliedslabels statt technischer IDs.
- **PASS:** `docs/ui-screenshots/index.html` enthaelt 22 echte Aufnahmen mit `synthetic-ui-v2`: 20 isolierte Browseraufnahmen und zwei Android-Aufnahmen fuer Planung und gemeinsamen Haushalt. `docs/UI-UX-PRUEFBERICHT-2026-11-29.md` bewertet jede erfasste Ansicht.

### Aktueller Status dieses Nachtrags

- **PASS:** Gesamtregression 976/976, Browser 2/2, Zwei-Nutzer-Transport 11/11, npm Audit 0, vorhandene Neon-/Android-/OCR-/Dateiintegritaetsnachweise.
- **FAIL:** Kein Fehler im aktuellen Lauf.
- **BLOCKED:** Keine unabhaengige lokale Codeaufgabe; reale iOS-Ausfuehrung ist unter Windows ohne Apple-Toolchain nicht moeglich.
- **NOT_RUN:** Vollstaendige Zwei-AVD-UI-Sequenz fuer konkurrierende Aenderungen, Loeschsynchronisierung, Rechteentzug und Trennung; echte Audioaufnahme, Kamera, Dunkelmodus, reale Geraete, iOS und produktiver Betrieb.

## Nachtrag 29.11.2026

## Massgeblicher aktueller Nachtrag 06.12.2026 - Kreditentwicklung

- **PASS:** `forecastLoanRepayment()` trennt Restschuld, monatliche Zinsen,
  Tilgung und Gesamtzins in ganzzahligen Centbeträgen. Eine Rate, die die
  monatlichen Zinsen nicht deckt, wird fail-closed abgewiesen. Laufzeiten sind
  auf 1 bis 600 Monate begrenzt; eine kürzere Laufzeit bleibt ausdrücklich als
  nicht vollständig getilgte Prognose sichtbar.
- **PASS:** Die echte Startseite zeigt bei vorhandenen Krediten eine Karte
  „Kreditentwicklung“ mit Restschuld, voraussichtlichem Tilgungsende bzw.
  verbleibender Restschuld und geschätzten Zinskosten. Fehlen Laufzeit oder
  Zinssatz, wird keine scheinpräzise Prognose angezeigt.
- **PASS:** Die Fachprüfung `mobile/src/phase4Planning.test.mjs` besteht 9/9;
  die zentrale Regression besteht nach der Änderung mit **1087/1087 PASS**.
  Der aktuelle PWA-Export ist Build `f1e5f37392a94a74`; die erneuerte echte
  Galerie enthält 52/52 synthetische Aufnahmen, 0 Dialoge und 0 Browserfehler
  und ist an Commit `06cfd02` gebunden. Accessibility bleibt bei 588 Controls,
  0 unbenannten Controls, 0 Fokusfehlern und 0 Browser-/JavaScriptfehlern.
- **PASS:** „Kreditentwicklung“ ist ein reguläres, ausblendbares und
  verschiebbares Startseitenmodul; Reset, Auf-/Ab-Steuerung und Drag-and-drop
  bleiben über die bestehenden Layoutfunktionen erreichbar.
- **PASS:** Der Zeitraum „Jahr“ ist in der Finanz-, Budget- und Analyseansicht
  verfügbar. Die Jahresauswertung beginnt am 1. Jänner; Jahresbudget und
  aggregierte Einnahmen werden durch den SQLite-Integrationstest verifiziert.
- **ABGRENZUNG:** Das ist eine lokale Prognose und keine automatische
  Bank-/Vertragsabrechnung. Vollständige Zwei-AVD-UI-Sequenzen, iOS,
  manuelle Screenreader-, Kamera- und Audioabnahme sowie geschützte
  Release-Signierung bleiben wie zuvor BLOCKED bzw. NOT_RUN.

- **PASS:** Gesamtregression 979/979, neue Planungsfachtests 8/8, Browser-Praxistest 2/2, Backend- und Mobile-Audit jeweils 0 vulnerabilities, Expo Doctor 20/20.
- **PASS:** `node scripts/run-two-user-isolated-test.cjs` besteht 11/11 in einer neuen Loopback-/In-Memory-Umgebung. Ein nicht isolierter Aufruf gegen den bereits verwendeten AVD-Server wurde als Altbestandsfehler erkannt und durch einen expliziten Isolation-Gate aus dem gültigen Nachweis entfernt.
- **PASS:** 27 reale Galerieaufnahmen (20 Browser, 7 Android) und der Design-/UX-Befund wurden aktualisiert. Alle Aufnahmen verwenden synthetische Daten; Dunkelmodus ist im vorhandenen Produktstand nicht verfügbar.
- **BLOCKED:** Eine vollständige konkurrierende Zwei-AVD-Bediensequenz für Konfliktprüfung, Rechteentzug und Haushaltstrennung bleibt wegen des instabilen/abgelaufenen UI-Testzustands offen. Die serverseitigen Vertragsprüfungen sind davon getrennt und bestehen isoliert.
- **PASS:** Nach Abmeldung und erneuter Anmeldung wurden auf beiden AVDs frische synthetische Sitzungen hergestellt; AVD 1 wurde als Owner und AVD 2 als Member desselben Testhaushalts angezeigt. Damit ist die Session-Erneuerung und Haushaltsauswahl praktisch bestätigt.
- **BLOCKED:** Die anschließende lange UI-Sequenz für konkurrierende Eingabe, Rechteentzug und Trennung konnte in diesem Lauf wegen eines nicht stabil reproduzierbaren Scroll-/Eingabestatus nicht bis zum Ende bedient werden. Es wurden keine Altbestände gelöscht und keine Statusaufwertung vorgenommen.
- **NOT_RUN:** Echte deutsche Audioaufnahme, Kamerahardware, iOS/Apple-Hardware, Dunkelmodus und reale Geräte.

### Maßgeblicher aktueller Nachtrag 06.12.2026 – Report-Validierung

- **FIX:** `getPeriodReport()` weist unbekannte Zeiträume jetzt fail-closed
  ab. Zulässig sind nur `week`, `two_weeks`, `four_weeks`, `month`, `year`
  und `custom`; dadurch kann ein Tippfehler nicht mehr unbemerkt eine
  7-Tage-Auswertung erzeugen.
- **NACHWEIS:** Der SQLite-Guardtest für den unbekannten Zeitraum besteht;
  `node scripts/run-full-regression.cjs` meldet **1087/1087 PASS**.
- **NACHWEIS:** Der isolierte Browser-Praxislauf gegen den frisch exportierten
  PWA-Stand besteht mit **2/2 PASS**. Geprüft wurden Navigation, Konto,
  Buchung, Fixkosten, lokale Persistenz, Jahresplan, Budget, Sparziel sowie
  synthetischer PDF-/Fotoimport mit Bestätigungsprüfung.

### Maßgeblicher aktueller Nachtrag 06.12.2026 – Kreditdetailseite und Galerie

- **FIX:** Die Kreditdetailseite zeigt jetzt dieselbe lokale Tilgungsprognose
  wie die Startseite. Laufzeit, Restschuld und Zinskosten werden nur bei
  ausreichenden Vertragsdaten berechnet; eine Prognose löst keine Zahlung aus.
- **NACHWEIS:** Gesamtregression **1088/1088 PASS**, gezielter UI-/Fachtest
  **41/41 PASS**, PWA-Build `fcc9fee96173821b`.
- **NACHWEIS:** Echte Galerie **52/52**, 0 Dialoge, 0 Browserfehler;
  vollständiger Accessibility-Lauf über 23 Routen: 588 Controls, 0
  unbenannt, 0 Fokusfehler, 0 Browser-/JavaScriptfehler. Alle Nachweise sind
  an Quellcommit `a375993` gebunden und verwenden ausschließlich synthetische
  Fixtures.

### Maßgeblicher aktueller Nachtrag 06.12.2026 – Safe-Area- und Tastatur-Schutz

- **FIX:** Die native App-Shell verwendet jetzt gemessene Insets aus
  `react-native-safe-area-context` für iOS-Notch, Home Indicator und
  Android-Systemleisten. Der `KeyboardAvoidingView` hält Formularinhalte beim
  Öffnen der iOS-Tastatur erreichbar.
- **NACHWEIS:** Mobile-UI-Strukturtest **34/34 PASS**, Gesamtregression
  **1090/1090 PASS**, PWA-Build `afb3ae6318fc7387`. Galerie, Accessibility und
  Artefakt sind an Quellcommit `fed9243` gebunden; der manuelle iOS-Lauf bleibt
  unter Windows ehrlich **NOT_RUN**.

### Maßgeblicher aktueller Nachtrag 06.12.2026 – Gemeinsamer Plan-Existenzguard

- **FIX:** Der gemeinsame Plan prüft vor Lesen, Schreiben und Löschen die
  Existenz des Haushalts. Nicht existente IDs werden mit `Haushalt nicht
  gefunden` abgewiesen; dadurch entstehen keine verwaisten gemeinsamen
  Beitrags- oder Budgetzeilen.
- **NACHWEIS:** Gezielte SQLite-/Guard-Prüfung **15/15 PASS** und zentrale
  Regression **1095/1095 PASS**. Der gültige synthetische Planpfad bleibt
  nutzbar; kein Cloud-Default, keine Produktivmigration und keine automatische
  Löschung wurden aktiviert.

### Maßgeblicher aktueller Nachtrag 06.12.2026 – Modulpräferenz-Existenzguard

- **FIX:** Persönliche Startseitenpräferenzen prüfen vor Migration, Lesen,
  Umschalten, Sortieren und Zurücksetzen die Haushalts-Existenz. Unbekannte
  Haushalts-IDs werden fail-closed mit `Haushalt nicht gefunden` abgewiesen.
- **NACHWEIS:** Gezielte SQLite-/Guard-Prüfung **16/16 PASS**, zentrale
  Regression **1096/1096 PASS**, npm Audit **0 vulnerabilities** und keine
  Secret-Scan-Hochrisiko-Treffer. Der gültige synthetische Präferenzpfad bleibt
  nutzbar.

### Maßgeblicher aktueller Nachtrag 06.12.2026 – Dokumentimport-Existenzguard

- **FIX:** Direkte lokale Dokumentimporte mit und ohne Metadaten prüfen vor dem
  Insert die Haushalts-Existenz. Nicht existente Haushalte werden fail-closed
  mit `Haushalt nicht gefunden` abgewiesen.
- **NACHWEIS:** Gezielte SQLite-/Guard-Prüfung **17/17 PASS**, zentrale
  Regression **1097/1097 PASS**, npm Audit **0 vulnerabilities** und kein
  Secret-Scan-Hochrisiko-Treffer. Die Belegpfade bleiben transaktional an ihre
  Buchung gebunden.

### Maßgeblicher aktueller Nachtrag 06.12.2026 – Recovery-Draft-Existenzguard

- **FIX:** Lokale Buchungsentwürfe prüfen vor Speichern und Lesen die
  Haushalts-Existenz. Dadurch kann die Prozessgrenzen-Wiederherstellung keine
  verwaisten Entwürfe fremder oder nicht vorhandener Haushalte übernehmen.
- **FIX:** Schlüssel-Kollisionen zwischen Haushalten, Finanzbereichen oder
  Besitzern werden vor dem Upsert fail-closed abgewiesen; ein vorhandener
  fremder Recovery-Entwurf bleibt unverändert.
- **NACHWEIS:** Gezielte SQLite-/Guard-Prüfung **18/18 PASS**, separater
  Prozessgrenzen-Test **1/1 PASS**, zentrale Regression **1098/1098 PASS**,
  npm Audit **0 vulnerabilities** und kein Secret-Scan-Hochrisiko-Treffer.
  Der bestehende synthetische Exit-/Recovery-/Idempotenznachweis bleibt grün.

### Maßgeblicher aktueller Nachtrag 06.12.2026 – Journal-Posting-Existenzguard

- **FIX:** Einnahmen, Ausgaben und beleggebundene Ausgaben prüfen innerhalb
  ihrer gemeinsamen SQLite-Transaktion die Haushalts-Existenz. Ungültige IDs
  werden vor Idempotenz-, Buchungs-, Kategorie- oder Belegpersistenz mit
  `Haushalt nicht gefunden` abgewiesen.
- **NACHWEIS:** Fokussierte SQLite-/Guard-Prüfung **18/18 PASS**, zentrale
  Regression **1098/1098 PASS**, isolierter Finanz-Performance-Test 477 ms,
  npm Audit **0 vulnerabilities** und kein Secret-Scan-Hochrisiko-Treffer.

### Maßgeblicher aktueller Nachtrag 06.12.2026 – Darstellungseinstellungs-Guard

- **FIX:** Die lokale Detailstufe prüft beim Lesen und Schreiben den Haushalt
  und akzeptiert nur `simple`, `standard` oder `detailed`. Beschädigte Altwerte
  werden fail-closed als `standard` dargestellt.
- **NACHWEIS:** Fokussierte SQLite-/Guard-Prüfung **19/19 PASS**, zentrale
  Regression **1099/1099 PASS**, npm Audit **0 vulnerabilities** und kein
  Secret-Scan-Hochrisiko-Treffer.

### Maßgeblicher aktueller Nachtrag 06.12.2026 – Einkaufslisten-Existenzguard

- **FIX:** Alle lokalen Einkaufslistenoperationen prüfen vor dem Zugriff die
  Haushalts-Existenz. Unbekannte IDs werden konsistent mit `Haushalt nicht
  gefunden` abgewiesen; gültige synthetische Listen bleiben unverändert
  bedienbar.
- **NACHWEIS:** Fokussierte SQLite-/Guard-Prüfung **20/20 PASS**, zentrale
  Regression **1100/1100 PASS**, npm Audit **0 vulnerabilities** und kein
  Secret-Scan-Hochrisiko-Treffer.

### Maßgeblicher aktueller Nachtrag 06.12.2026 – Nichtdestruktive AVD-Recovery

- **NACHWEIS:** `emulator-5554` und `emulator-5556` waren per ADB verbunden.
  Nach einem Reboot ohne Datenlöschung ist `emulator-5554` ohne
  System-UI-ANR; die App-Daten blieben erhalten.
- **BLOCKED:** `emulator-5556` bleibt trotz Reboot, Force-Stop von
  `com.android.systemui` und erneutem Emulatorstart bei `mNotResponding=true`.
  Deshalb wurde kein vollständiger Zwei-AVD-Status aufgewertet.

### Maßgeblicher aktueller Nachtrag 06.12.2026 – Fixkosten-Lese-Existenzguard

- **FIX:** `listRecurringCosts` und `listRecurringPlans` prüfen vor dem Lesen
  die Existenz des Haushalts. Unbekannte IDs werden konsistent mit
  `Haushalt nicht gefunden` abgewiesen; gültige synthetische Fixkosten- und
  Kostenplanlisten bleiben nutzbar.
- **NACHWEIS:** Fokussierte SQLite-/Guard-Prüfung **21/21 PASS**, zentrale
  Regression **1101/1101 PASS**, npm Audit **0 vulnerabilities** und kein
  Secret-Scan-Hochrisiko-Treffer.

### Maßgeblicher aktueller Nachtrag 06.12.2026 – Weitere Lese-Existenzguards

- **FIX:** Konten, Kredite, Umbuchungen, Saldenkorrekturen, Haustier-,
  Fahrzeug-, Familien- und Szenarioplanung sowie Planungseinträge prüfen vor
  dem Lesen die Haushalts-Existenz. Unbekannte IDs werden konsistent mit
  `Haushalt nicht gefunden` abgewiesen.
- **NACHWEIS:** Fokussierte SQLite-/Guard-Prüfung **22/22 PASS**, zentrale
  Regression **1102/1102 PASS**, npm Audit **0 vulnerabilities** und kein
  Secret-Scan-Hochrisiko-Treffer.

### Maßgeblicher aktueller Nachtrag 06.12.2026 – Berichts-, Sparziel- und Dokument-Lese-Existenzguards

- **FIX:** Berichte, Sparziel- und Einzahlungslisten, lokale Dokumente,
  Belegausgaben, Buchungsjournal sowie kontogebundene Buchungslinks prüfen vor
  dem Lesen die Haushalts-Existenz. Unbekannte IDs werden konsistent mit
  `Haushalt nicht gefunden` abgewiesen.
- **NACHWEIS:** Fokussierte SQLite-/Guard-Prüfung **23/23 PASS**, zentrale
  Regression **1105/1105 PASS**, npm Audit **0 vulnerabilities** und kein
  Secret-Scan-Hochrisiko-Treffer.

### Maßgeblicher aktueller Nachtrag 06.12.2026 – Isolierter Native-Zwei-AVD-Retry

- **NACHWEIS:** `node scripts/run-two-avd-native-ui-isolated.cjs` meldete mit
  frischem synthetischem In-Memory-Backend **0 PASS, 0 FAIL, 5 BLOCKED,
  3 NOT_RUN**. Während `member-session` reproduzierte `emulator-5556` den
  Android-System-/Launcher-ANR; `owner-session`, `shared-account-permission`
  und `offline-replay` liefen in den definierten Runner-Timeout.
- **SICHERHEIT:** Der Lauf verwendete nur `adb reverse`, App-Force-Stop und
  App-Neustart. Keine App-, AVD-, Datenbank- oder Testobjekte wurden gelöscht;
  Cloud- und Produktivpfade blieben deaktiviert.

### Maßgeblicher aktueller Nachtrag 06.12.2026 – Eindeutige Selektoren im Haushaltsformular

- **FIX:** Private und gemeinsame Erfassungsfelder sowie ihre Bearbeiten-/
  Löschaktionen verwenden jetzt getrennte, stabile native Selektoren. Der
  bekannte Selektor-Konflikt zwischen zwei Feldern „Geschäft / Beschreibung“
  ist damit im Quellcode behoben.
- **NACHWEIS:** UI-Struktur-/Szenariotests **42/42 PASS**, zentrale Regression
  **1105/1105 PASS**. Zusätzlich prüft ein statischer Test die Eindeutigkeit
  aller literalen Native-`testID`s im mobilen Quellbaum. Der gezielte
  `owner-session`-Native-Lauf blieb wegen des
  90-Sekunden-Timeouts **NOT_RUN**; kein praktischer Geräte-PASS wird behauptet.

### Maßgeblicher aktueller Nachtrag 07.12.2026 – Android-Prebuild und Runnerpfad

- **PASS:** Ein frischer Expo-Prebuild, der Short-Path-Android-Debug-Build
  sowie der APK-Nachweis wurden wiederholbar ausgeführt. Der Build endete
  mit **BUILD SUCCESSFUL** und `assets/index.android.bundle` ist im APK
  enthalten. Die fokussierten Android-/Runner-Tests bestehen mit **48/48
  PASS**, die zentrale Regression mit **1107/1107 PASS**; npm Audit meldet
  **0 vulnerabilities**, der Secret-Scan **0 Hochrisiko-Treffer**.
- **FIX:** Der Runner startet die generierte Test-Activity
  `app.haushalt.planer.test.MainActivity`; die zuvor falsche Activity war ein
  Harness-Fehler und ist behoben. Beide AVDs erhielten den APK per `adb install
  -r`, ohne App-Datenreset oder Wipe.
- **BLOCKED/NOT_RUN:** Der Owner-Flow bestätigte auf dem gesunden AVD den
  ersten gemeinsamen Scope-Tap, blieb insgesamt aber **0 PASS, 0 FAIL, 0
  BLOCKED, 1 NOT_RUN**, weil `emulator-5556` erneut den Android-System-/
  Launcher-ANR meldete. Der vollständige sichtbare Zwei-AVD-Lauf für
  Konflikt, Offline-Replay, Löschsynchronisierung, Rechteentzug und
  Haushaltstrennung bleibt offen; iOS/Apple-Toolchain und reale Hardware
  bleiben `NOT_RUN`.

### Massgeblicher aktueller Nachtrag 07.12.2026 - Metro-Fixture und bidirektionaler Native-Runner

- **FIX:** Der test-only Runner durchsucht lange React-Native-Scrollbereiche
  jetzt in begrenzten bidirektionalen Phasen. Der fruehere 30-Sekunden-Deckel
  fuer das Haushaltsbuchungsformular wurde auf maximal 90 Sekunden angehoben;
  fehlende Zustaende bleiben fail-closed `NOT_RUN`.
- **PASS:** Mit einem lokalen Metro-Prozess, ausschliesslich synthetischem
  `EXPO_PUBLIC_MOBILE_TWO_USER_UI_TEST=1`, `adb reverse` und einem frischen
  `DB_PATH=:memory:`-Backend bestanden `owner-session` und `member-session`
  jeweils **1/1 PASS**. Das eingebettete Standard-APK wurde dabei nicht als
  Testfixture umgedeutet; der Cloud-/Zwei-Nutzer-Test bleibt an den lokalen
  Entwicklungsprozess gebunden.
- **AKTUELLER GESAMTSTATUS:** Der anschliessende isolierte Suite-Lauf meldete
  **2 PASS, 0 FAIL, 0 BLOCKED, 6 NOT_RUN**. Die sechs erweiterten Sequenzen
  sind damit weiterhin offen und werden nicht durch die beiden Login-Smokes
  ersetzt. Zentrale Regression **1107/1107 PASS**, fokussierte Native-Tests
  **8/8 PASS**; keine App-/AVD-Datenloeschung, kein Wipe und kein Secret-
  Transport. iOS und reale Hardware bleiben `NOT_RUN`.

## Aktueller Native-Nachtrag 07.12.2026 - Isolierter Metro-Orchestrator

Der test-only Wrapper `scripts/run-two-avd-native-ui-isolated.cjs` startet den
lokalen Expo-Metro-Prozess nun selbst mit `EXPO_PUBLIC_MOBILE_TWO_USER_UI_TEST=1`
und `EXPO_PUBLIC_API_URL=http://127.0.0.1:8787`. Der Standard-APK bleibt damit
flag-frei; der Dev-Testtransport wird je AVD ausschliesslich ueber `adb reverse`
angebunden. Portpruefungen besitzen Abort-Timeouts, und Metro-/ADB-Handoffs
werden im `finally`-Pfad bereinigt.

Der gezielte echte Lauf gegen ein neues `:memory:`-Backend bestand mit
`owner-session` und `member-session` **2/2 PASS**. Der erweiterte
`shared-account-permission`-Flow bestand **1/1 PASS** und pruefte Eingabe,
gemeinsame Freigabe, Speicherung sowie die Rueckschaltung auf privat. Die
zentrale Regression bleibt **1107/1107 PASS**; der fokussierte Android-
Szenariotest bleibt **8/8 PASS**.

Die komplette Acht-Szenarien-Suite wurde nach dieser Orchestrator-Aenderung
noch nicht erneut als Gesamt-PASS gewertet. Die fuenf weiteren Flows bleiben
offen, bis sie einzeln sichtbar und reproduzierbar PASS erreichen. Es wurden
keine App-/AVD-Daten geloescht, kein Wipe oder `pm clear` verwendet und keine
Secrets transportiert; iOS, reale Hardware und produktive Pfade bleiben
`NOT_RUN` bzw. ausgeschlossen.

## Aktueller Native-Nachtrag 07.12.2026 - Formular-Viewport-Haertung

Der test-only Runner setzt nach der Haushaltsauswahl und vor Betrag-/
Speicheraktionen den langen Scrollbereich reproduzierbar zurueck. Eine
begrenzte Formularsuche fuer den Speichern-Button beruecksichtigt danach den
langsamen Accessibility-Dump der vorhandenen AVDs.

Die statischen Android-Szenariotests bleiben **8/8 PASS**, die zentrale
Regression **1107/1107 PASS**. Der anschliessende isolierte Offline-Replay-
Versuch erreichte Anmeldung, Haushaltsauswahl sowie Betrag- und
Beschreibungseingabe; der nachfolgende ADB-/UI-Schritt lief jedoch in den
aeusseren 300-Sekunden-Timeout. Deshalb wird weiterhin kein Offline-Replay-
PASS behauptet.

## Aktueller Native-Nachtrag 07.12.2026 - Timeout-Diagnostik

Der isolierte Orchestrator prueft pro Szenario nur die benoetigten Rollen. Der
Native-Runner begrenzt Scroll-ADB-Aufrufe, verwendet bereits gefundene
Accessibility-Knoten direkt und bietet einen datensparsamen Fortschrittskanal
ohne Eingabewerte oder rohe ADB-Ausgaben.

Der letzte diagnostische Offline-Replay-Lauf endet weiterhin im nativen
240-Sekunden-Timeout nach dem synthetischen Haushalts-Tap. Es wird daraus kein
Offline-Replay-PASS abgeleitet; die vollstaendige negative Zwei-AVD-Abnahme
bleibt offen.

## Aktueller Native-Nachtrag 07.12.2026 - Formularsuche weiter eingegrenzt

Nach dem direkten Tap auf den synthetischen Haushalt fuehrt der Runner keine
doppelte Formularsuche mehr aus. Die Buchungshelfer suchen das Betragsfeld
weiterhin selbst und fail-closed; der Offline-Schritt schreibt nur
datensparsame Phasenmarker.

Der fokussierte Android-Szenariotest besteht mit **8/8 PASS**. Ein frischer
isolierter `offline-replay`-Lauf mit `:memory:`-Backend blieb nach 180 Sekunden
`NOT_RUN`; zuletzt wurden Haushaltsauswahl, Offline-Trennung und der Beginn
der Betragsfeldsuche beobachtet. `shared-account-permission` blieb in einem
separaten 120-Sekunden-Lauf nach synthetischer Anmeldung und sichtbarem
gemeinsamem Bereich `NOT_RUN`. Daher bleiben Offline-Replay, Konflikt,
Loeschsynchronisierung, Rechteentzug und Haushaltstrennung offen.

## Aktueller Native-/UX-Nachtrag 07.12.2026

Die gemeinsame Haushaltsseite besitzt jetzt einen sichtbaren Sprung zu
`Gemeinsame Buchungen öffnen`. Der Sprung wird über die gemessene
Abschnittsposition ausgeführt und ist auch im test-only Native-Runner
selektorstabil hinterlegt. Strukturtests **8/8 PASS**, Expo-Webexport **PASS**
und Browser-Praxis **2/2 PASS**; der erneute Offline-Replay-Versuch bleibt
wegen der variablen AVD-/Accessibility-Ausführung `NOT_RUN`.

Der Runner scrollt nach den Eingaben nicht mehr zum Seitenanfang zurück,
sondern sucht den Speichern-Button aus dem aktuellen Formular-Viewport. Ein
diagnostischer Lauf erreichte damit Betrag, Beschreibung und Sichtbarkeits-
prüfung, aber noch keinen vollständigen Offline-Replay-PASS.

## Aktueller PWA-Nachtrag 07.12.2026

Der praktische echte PWA-Speichertest besteht mit **4/4 PASS**; der
Install-/Update-Test mit **3/3 PASS**. Die dated reports liegen separat unter
`current-pwa-storage-2026-12-07.json` und
`current-pwa-install-update-2026-12-07.json`; die historischen 03.12.-Berichte
bleiben unverändert.

## Aktueller Native-Runner-Nachtrag 08.12.2026

Die isolierten Session-Flows bestehen aktuell mit **1/1 PASS** für Owner auf
`emulator-5554` und **1/1 PASS** für Member auf `emulator-5556`. Der Runner
verwendet ein frisches Loopback-Backend im Speicher und führt keinen Reset aus.
Der Offline-Replay erreicht inzwischen beide Eingaben und den sichtbaren
Speichern-Tap, bleibt danach wegen variabler AVD-/Accessibility-Reaktion
`NOT_RUN`; ein vollständiger Speicher-/Synchronisations-PASS wird nicht
behauptet.

## Aktueller Browser-/Accessibility-Nachtrag 07.12.2026

Der reproduzierbare Browser-Praxislauf mit isoliertem Edge-Profil besteht mit
**2/2 PASS**. Der vollstaendige aktuelle PWA-Accessibility-Lauf besteht auf
`196c175` mit **23 Routen, 612 Controls, 0 unbenannten Controls, 0
Fokusfehlern und 0 Browser-/JavaScriptfehlern**. iOS und echte
Screenreader-Hardware bleiben `NOT_RUN`; die native Zwei-AVD-Luecke bleibt
separat offen.

## Aktueller Native-Runner-Nachtrag 08.12.2026 - Dump- und Navigations-Fallback

Der test-only Runner nutzt komprimierte `uiautomator`-Dumps und erkennt die
aktuelle Produktnavigation über `Mehr` -> `Start` -> `scope-shared`, wenn der
gemeinsame Bereich nicht als eigener Mehr-Menüeintrag sichtbar ist. Die
fokussierten Strukturtests bestehen mit **8/8 PASS**; `owner-session` besteht
mit **1/1 PASS**. Der jüngste isolierte Offline-Lauf blieb nach der
Haushaltsauswahl und dem Beginn der Betragsfeldsuche nach 180 Sekunden
`NOT_RUN`; ein vollständiger Speicher-/Synchronisationsnachweis wird nicht
behauptet.

## Aktueller Native-Runner-Nachtrag 08.12.2026 - Harte ADB-Grenzen

UI-Dumps und Scroll-Gesten werden im test-only Runner nun mit eigenen
asynchronen ADB-Timeouts ausgeführt. Der native Reset ist auf zwei Gesten
begrenzt; alle weiteren Formulardumps bleiben selektorspezifisch und
fail-closed. Die Strukturtests bestehen mit **8/8 PASS**, `owner-session`
mit **1/1 PASS**. Der Offline-Replay bleibt ohne vollständigen sichtbaren
Speicher-/Synchronisationsnachweis `NOT_RUN`.

## Aktueller Native-Runner-Nachtrag 08.12.2026 - Eingabe-Timeouts und Cleanup

Der test-only Runner begrenzt jetzt auch native Taps, Texteingaben,
Tastaturaktionen und Bestätigungsdialoge pro ADB-Aufruf. Die optionale
Re-Authentifizierung sucht das Logout-Element nur noch in einem begrenzten
Zeitfenster. Der isolierte Windows-Orchestrator beendet bei einem Szenario-,
Metro- oder Backend-Timeout den eigenen Prozessbaum und hinterlässt keine
verwaisten testseitigen Kindprozesse.

Die zentrale Regression besteht mit **1107/1107 PASS**, die fokussierten
Android-Strukturtests mit **8/8 PASS**, der Mobile-Audit meldet **0
vulnerabilities**, `git diff --check` ist PASS und der Secret-Pattern-Scan
findet **0 Hochrisiko-Treffer**. Der erneute isolierte `offline-replay`-Lauf
endet am definierten 90-Sekunden-Szenario-Timeout mit `NOT_RUN`; ein
vollständiger sichtbarer Speicher-/Synchronisations-PASS bleibt offen.

Die Änderung ist test-only, loopback-only und synthetisch. Es gab keinen Wipe,
keine automatische Löschung, keinen Secret-Transport und keine produktive
Cloud-Aktivierung.

## Aktueller Native-Runner-Nachtrag 08.12.2026 - Session- und Form-Timing

Der test-only Runner verwendet nach der Navigation einen gemeinsamen
Accessibility-Dump für mehrere Bereitschaftsselektoren, wartet bei der
Session-Wiederherstellung länger auf den sichtbaren Login und bricht einen
fehlenden Logout nicht mehr ab, wenn der unauthentifizierte Login inzwischen
angezeigt wird. Nach der Betragseingabe sucht die Formularhilfe zunächst nach
oben und bestätigt native Textwerte mit einer kurzen, begrenzten Wiederholung.

Der isolierte Owner-Flow besteht im 120-Sekunden-Fenster mit **1/1 PASS**;
Regression **1107/1107 PASS** und Android-Strukturtests **8/8 PASS** bleiben
grün. Der jüngste isolierte `offline-replay`-Lauf erreicht Haushalt,
Buchungssprung und Betragsfeld, bleibt aber bei der variablen nativen
Formularsuche nach 180 Sekunden `NOT_RUN`. Das ist kein Offline-Replay-PASS.

Die Änderung bleibt test-only, loopback-only und synthetisch; Daten, Wipes,
Secrets und produktive Cloud-Pfade wurden nicht verändert.

## Aktueller Produkt-Nachtrag 08.12.2026 - Buchungsnavigation

Der Abschnittssprung zu den gemeinsamen Buchungen ist jetzt am ersten echten
Beschreibungseingabefeld verankert und nicht mehr an der Abschnittsüberschrift.
Damit landet die Navigation auf dem Formulareinstieg, auch wenn Android je
nach AVD-Viewport unterschiedlich scrollt.

Die fokussierten Android-/Mobile-Strukturtests bestehen mit **43/43 PASS**,
die Regression mit **1107/1107 PASS**, der isolierte Owner-Flow mit **1/1
PASS**, npm Audit mit **0 vulnerabilities** und der Secret-Pattern-Scan mit
**0 Hochrisiko-Treffern**. Der isolierte `offline-replay` bleibt nach 180
Sekunden wegen der variablen nativen Formularsuche **NOT_RUN**; daraus wird
kein Offline-Replay-PASS abgeleitet.

Die Produktänderung ist lokal und synthetisch verifiziert. Es gab keinen Wipe,
keine automatische Löschung, keinen Secret-Transport und keine Aktivierung
produktiver Cloud-Pfade.

## Aktueller Robustheits-Nachtrag 08.12.2026 - Transport und native Formularsuche

Der Shared-Buchungssprung verwendet nun die direkt im ScrollView liegende
Buchungskarte als Messanker und scrollt ohne Animationsrace. Der mobile
API-Client wiederholt ausschließlich idempotente GET-Lesezugriffe nach einem
transienten Transportabbruch; POST/PATCH/DELETE und Versionskonflikte werden
nicht automatisch wiederholt.

Der test-only Native-Runner vermeidet redundante UI-Dumps, reicht gefundene
Feldknoten weiter, liest Hierarchien synchron mit hartem Timeout und beendet
hängende asynchrone ADB-Kommandos über einen begrenzten Prozessbaum. Regression
**1108/1108 PASS**, Android-Szenariotests **8/8 PASS**,
npm Audit **0 vulnerabilities** und Secret-Pattern-Scan **0 Hochrisiko-Treffer**
sind grün. Der jüngste isolierte Offline-Lauf erreicht Betrag und Beschreibung,
bleibt bei der nativen Wertbestätigung des Beschreibungsfelds **NOT_RUN**.

Damit ist der Offline-/Synchronisationsnachweis weiterhin offen; es wird kein
vollständiger nativer Offline-PASS abgeleitet.

## Aktueller Native-Text-Timeout-Nachtrag 08.12.2026

Der test-only Runner führt die einzelne native Texteingabe nun über den
vorhandenen synchronen ADB-Aufruf mit hartem Timeout aus. Damit wird ein unter
Windows nicht zurückkehrender ADB-Kindprozess fail-closed beendet. Online-
Eingaben bleiben feldbestätigt; beim Offline-Replay wird der gespeicherte
Endzustand nach dem ausdrücklichen Vormerken und der anschließenden
Synchronisierung bewertet.

Regression **1108/1108 PASS**, fokussierte Struktur-/Security-Tests **56/56
PASS**, Syntaxprüfung, Diff-Check und Secret-Pattern-Scan mit **0
Hochrisiko-Treffern** sowie npm Audit mit **0 vulnerabilities** sind grün. Der
isolierte `offline-replay` bleibt im 120-Sekunden-Orchestratorlauf
`NOT_RUN`; der aktuelle AVD beendet die Folge je nach Timing bei der
Beschreibungseingabe oder bereits bei der Betragsfeldsuche. Ein vollständiger
Speicher-/Synchronisations-PASS bleibt offen.

Die Änderung ist test-only, loopback-only und synthetisch; es gab keinen Wipe,
keine automatische Löschung, keinen Secret-Transport und keine produktive
Cloud-Aktivierung.
