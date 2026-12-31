# Abnahmematrix der sieben Entwicklungsphasen
## Arbeitsnachtrag 30.12.2026 – PWA-Bankdokumente lokal lesen und Android v55

- **PASS – Implementierung:** LohnCheck in der PWA akzeptiert private TXT/PDF/JPG/PNG-Belege. PDF-Text wird lokal extrahiert; Bild und Scan-PDF verwenden lokale deutsche OCR. Extrahierter Text ist bearbeitbar. Der bestätigte Abgleich gegen ein archiviertes Lohnzettel-Netto bucht nichts.
- **PASS – Ablauf:** Synthetischer Chromium- und WebKit-End-to-End-Test umfasst Bank-PDF-Text, Bankbild-OCR, gescanntes Bank-PDF, Tresorarchiv und Nettovergleich. Chromium verwendet Expo-SQLite; WebKit ausdrücklich den IndexedDB-Testadapter. Beide: 0 externe Requests, 0 Browserfehler.
- **PASS – Gates:** LohnCheck **33/33**, Gesamtregression **1229/1229**, Android-/iOS-JavaScript-Export und PWA-Build `1ca773e9b9e81168`.
- **PASS – Android-Artefakt:** signierte APK v55, Paket `app.haushalt.planer.test2`, VersionCode 55, RSA-3072/V2-Testzertifikat; SHA-256 `17A2AD6E1A3E61C0B0DD6B140F089E62F971C83BEB35E5ECDF2C3987E4971FB9`.
- **NOT_RUN:** echte Safari-/iPhone-Nutzung, Android-Dateiauswahl/Foto-OCR auf Gerät und APK-Update mit echtem Datenerhalt. Browser-Fixtures beweisen keine OCR-Quote für echte Kontoauszugsbilder.
- **Ausstehend:** Commit, Push und Render-Live-Smoke für diesen Stand.

## Arbeitsnachtrag 30.12.2026 – privater Bankbeleg-/LohnCheck-Abgleich und Android v54

- **PASS – Implementierung:** LohnCheck kann private Bankbelege importieren, vorhandene Dokumentauswahl lokal auswerten und eindeutig extrahierte Kontoauszugszeilen mit einem gespeicherten Lohnzettel-Netto vergleichen. Original bleibt verschlüsselt archiviert; Vergleich erzeugt keine Finanzbuchung.
- **PASS – Qualität:** Parserfälle **5/5**, LohnCheck-Tests **32/32**, Gesamtregression **1228/1228**. Chromium-E2E mit synthetischer TXT-Kontoauszugsdatei deckt Tresor, lokale Zeilenerkennung, Archiv, Auswahl von Gehaltseingang und Lohnzettelmonat, explizite Bestätigung und exakten Vergleich ab.
- **PASS – Exporte:** Expo Android-JS, iOS-JS und PWA; PWA-Build `3800d44cbae7934c`.
- **PASS – Android-Artefakt:** signierte APK v54, `app.haushalt.planer.test2`, VersionCode 54 / `0.1.0-newtest.54`, vorhandenes RSA-3072/V2-Zertifikat; APK-SHA-256 `F7A9D0051FBCECB23588806BD7D5BB56C2CFA43EB24CDE905FAC1D55A1A013D2`.
- **NOT_RUN:** physischer Android-Import von PDF/Foto, ML-Kit-Erkennungsqualität, APK-Update samt Datenerhalt und iPhone-Safari. `adb devices` zeigt kein verbundenes Gerät. PWA-LohnCheck-Import ist auf TXT begrenzt; automatische OCR von Kontoauszugsfotos in iPhone-Safari ist nicht belegt.
- **PASS – Bereitstellung:** App-Commit `49bc63e1` auf dem Integrationsbranch; Render-Deploy `dep-dcqm3s6k1f9s7395j7lg` live. Live-Smoke nach Deploy bestätigt HTTPS, SQLite-WASM 200, aktiven Service Worker, synthetische Persistenz nach Reload und Offline-Start; keine Browserfehler.

## Arbeitsnachtrag 30.12.2026 – serialisierter Datenbankstart und APK v53

- **PASS:** Datenbankstart und Schema-Migration laufen gemeinsam single-flight. Timeouts starten keine parallele zweite Initialisierung; der Retry wartet auf den bestehenden Vorgang und ist selbst zeitbegrenzt. Gezielte Tests **5/5**, Gesamtregression **1221/1221**. Chromium-Produkt-E2E mit Expo SQLite, OCR-/PDF-/Buchungsfluss **PASS**.
- **Android-Artefakt:** signierte APK v53 für `app.haushalt.planer.test2`, VersionCode 53 / `0.1.0-newtest.53`, RSA-3072/V2. Zertifikat `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `933E6678F71CA3D3C84AA5162FB2B194A47713BEB09FF6AACCCC54A0A5A9666D`. Native Installation/Update und Datenerhalt **NOT_RUN**.
- **Bereitstellung:** PWA-Build `bca1ce9a0cc5ba23`; Commit `845f642d`, Render-Deploy `dep-dcqkgerncjis739igi6g` live; Live-Smoke für WASM, Worker, Reload-Persistenz und Offline-Start **PASS**.
- **NOT_RUN:** echte iPhone-Safari-OPFS-Altbestandsmigration und physischer Android-Update-/Datenerhalt. Browser- und WebKit-Testadapter sind kein Gerätebeweis.

## Arbeitsnachtrag 30.12.2026 – Speicherfehler verständlich erklärt, APK v51

- **PASS:** Speicherinitialisierungsfehler und Timeout zeigen eine verständliche, plattformneutrale Meldung mit Hinweis auf dauerhaften Website-Speicher und Safari im normalen Modus. Zieltest **2/2**, Regression **1218/1218**, Expo-PWA-Build `ad615c3627ee036d`.
- **Android-Artefakt:** signierte APK v51 für `app.haushalt.planer.test2`, VersionCode 51 / `0.1.0-newtest.51`, RSA-3072/V2. Zertifikat `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `CFB45461A4B9D76719FD768E951E083402D50641AC5DD2ABB7458480A1EA0B40`. Native Installation/Update und Datenerhalt **NOT_RUN**.
- **Bereitstellung:** Commit `bd2b396a`, Render-Deploy `dep-dcqk4v3ncjis739hqm8g` live; Live-Smoke für SQLite-WASM, Service Worker, Reload-Persistenz, Offline-Start und Fehlerfreiheit **PASS**.

## Arbeitsnachtrag 30.12.2026 – OPFS-Migrationstest wiederhergestellt

- **PASS:** Der synthetische Migrationstest nutzt `sourceLockHeld` statt des veralteten `sourceClosed`-Flags und enthält eine explizite Ablehnung ungesperrten Lesens. `scripts/verify-indexeddb-sqlite-adapter.cjs` besteht in Playwright WebKit und Chromium; der separate Chromium-OPFS-Workerlocktest besteht ebenfalls. Persistenz über Offline/Neustart und atomare Migration sind damit für Browseradapter-Fixtures belegt.
- **NOT_RUN:** Echtes iPhone-Safari, Safari-OPFS-Altbestandsmigration und natives Android-Update/Datenerhalt. Der aktuelle WebKit-UI-Lauf verwendet den IndexedDB-Testadapter; er ersetzt keine reale Safari-Abnahme. Kein Android-Gerät/Emulator ist verbunden.

## Arbeitsnachtrag 30.12.2026 – WebKit-OPFS-Prüfung und v50

- **PASS:** Regression 1218/1218; PWA-Build `a7491b1557f81a8a`; Expo-Abhängigkeitsprüfung; Android-Release-Build und iOS-JavaScript-Export. Chromium prüft den synthetischen Beleg-/OCR-/PDF-/Buchungs-/Kategorienablauf mit Expo SQLite. Separater Chromium-OPFS-Locktest weist bytegenauen Snapshot, Erkennung eines aktiven Writers, Sperre eines parallelen Writers und Freigabe nach Import nach. WebKit prüft UI-Abläufe separat mit dem ausdrücklich benannten IndexedDB-Testadapter.
- **NOT_RUN:** Safari-OPFS-Zugriff, echte iPhone-SQLite-Initialisierung, Altbestandsmigration auf iOS, Neustart-/Offline-Datenerhalt unter echtem iPhone-Safari und nativer APK-Update-Datenerhalt. Playwright WebKit liefert bei `navigator.storage.getDirectory()` `UnknownError`; dieser Runner kann die Produktions-OPFS-Frage nicht entscheiden.
- **Sicherheitsbedingung:** Der Produktionspfad hält während des Imports exklusive OPFS-Sperren auf allen Quelldateien, führt nur Leseaufrufe aus und importiert nur eine vollständige, integritätsgeprüfte Quelle. Bei nicht erreichbarer oder gesperrter Quelle bleibt die App geschlossen; sie startet keinen leeren Ersatzspeicher. Die Sperrsemantik wurde unter Chromium, noch nicht unter Safari belegt. Der Render-Dienst bleibt eine Test-PWA und ist keine Produktionsfreigabe.
- **Integrationsstatus:** OPFS-Lock-Commit `bdff37d5` wurde gepusht; Render-Deploy `dep-dcqjomgm7kps739jrirg` live und Smoke-Test PASS. GitHub-Workflow `52799241115` war FAIL mit fehlenden Jobschritten/-Logs; für bdff37d5 ist noch kein Run abrufbar. Kein Merge nach `main`.
- **GitHub:** Push-Workflows `52796189589` und `52796189566` endeten FAIL; Jobs liefern `steps: null`/`logs_url: null`. Prüfungen sind nicht als bestanden gewertet; kein Merge nach `main`.
- **Android-Artefakt:** signierte APK v50 (`app.haushalt.planer.test2`, VersionCode 50, RSA-3072/V2) liegt im Smartphone-Testordner. Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `F37E040C46DF38A9A8BD7C26E3AFE942DD39BDC8F0F88C183753F416B97A7660`. Geräteinstallation und Datenerhalt bleiben NOT_RUN.

## Arbeitsnachtrag 30.12.2026 – gemischte Text-/Scan-PDFs und Release v48

- Browser-PDF-OCR prüft nun jede Seite einzeln. Suchbarer PDF-Text bleibt erhalten; nur Seiten ohne nutzbaren Text werden lokal gerendert und per deutschem OCR gelesen. Die Ergebnisse werden in Seitenreihenfolge zusammengeführt. Jede gerenderte Seite wird danach freigegeben; maximal 10 Seiten/20 MB und die bestehende Textlängenbegrenzung bleiben bestehen.
- Synthetische Zwei-Seiten-Misch-PDF (eine Textseite, eine Scan-Seite): vollständiger Chromium- und WebKit-Ablauf **PASS**; Text, Händler/Datum und OCR-Endbetrag bleiben gemeinsam im editierbaren Entwurf. Keine externen Anfragen. Browser-OCR 1269 ms Chromium / 1099 ms WebKit. Der vollständige Buchungs-/LohnCheck-E2E besteht in beiden Engines.
- Zieltests `receiptPdfScan` **6/6 PASS**; vollständige Regression **1218/1218 PASS**. PWA-Build `815331f051781b8b` PASS.
- Signierte Android-Test-APK v48 geprüft: `app.haushalt.planer.test2`, VersionCode 48, VersionName `0.1.0-newtest.48`, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `D9D48C3ED1D966F2EE384DA8D6C9712717D3E0F062CB6F67CA58D9BC4CDCD2BF`. Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v48.apk`. Physisches Android-Update bleibt **NOT_RUN**.
- Render-Deploy `dep-dcqidm3ncjis739efgmg` ist live; `node scripts/verify-live-expo-pwa.cjs` PASS (WASM 200, Service Worker aktiv, synthetische Buchung nach Reload vorhanden, Offline-Start, keine Seitenfehler). GitHub Actions-Lauf `52783802375` ist `failure`; `pwa` und `backend` melden beide `steps: null`/`logs_url: null`. Kein CI-PASS und kein Merge nach `main` behauptet.
- Safari-WebKit-Browsertests sind keine reale iPhone-Safari-Abnahme. Native iPhone-Kamera/Installations- und Android-Geräteprüfungen bleiben **NOT_RUN**.
## Arbeitsnachtrag 30.12.2026 – Startseiten-Doppler entfernt, Release v47

- Die Monatsbilanz auf „Start“ enthält nur noch den Aufklappschalter für Berechnung/Prognose. Der zweite Link in derselben Karte wurde entfernt; der Zugang zur Auswertung bleibt im Kategorienmodul und in „Finanzen“ erhalten. Browser-E2E erzwingt genau einen Button in der Startseitenbilanz.
- Expo-PWA-Build `832b672b758b267e` PASS. Vollständige Browserabläufe Chromium und WebKit PASS: lokal erkannte Belege und Scan-PDF, editierbarer Entwurf, bestätigte Buchung, Kategorien, gemeinsamer Scope ohne private Belegdaten, LohnCheck. OCR 1118 ms Chromium / 840 ms WebKit; keine externen Requests oder Browserfehler. Vollregression **1216/1216 PASS**.
- Signierte Android-Test-APK v47 geprüft: Paket `app.haushalt.planer.test2`, VersionCode 47, VersionName `0.1.0-newtest.47`, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `756DA94F73D20B8F582BA8C01A610DF2F9DA0A77449F14183B5EBDA0D270D8F6`. Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v47.apk`. Physischer Update-/Datenerhalt bleibt NOT_RUN.
- Echte iPhone-Safari bleibt NOT_RUN. Keine Geräteprüfung wird aus WebKit abgeleitet.
## Arbeitsnachtrag 30.12.2026 – gemeinsame Finanzübersicht

- Die bestehende Start- und Finanzansicht verwenden jetzt dieselbe kompakte Kennzahlenkomponente. Sie trennt erfasste Einnahmen, Ausgaben und deren Differenz; verfügbare Mittel werden nur ausgewiesen, wenn ein Kontostand vorhanden ist. Fälligkeits- und Rücklagenwerte stehen unter einer einklappbaren Detailzeile. Die Startseite zeigt keine zweite abweichende Finanzübersicht mehr.
- Browser-E2E prüft die Betragsrechnung, aufklappbare Planungsdetails, alle sechs Ziele unter „Mehr“, Startseitenmodule und den synthetischen Belegfluss. Chromium und Playwright WebKit: PASS; OCR jeweils lokal, keine externen Requests oder Browserfehler.
- Der PWA-Audit umfasst 24 Ansichten bei 320×640 px in Hell- und Dunkelmodus, jeweils 471 Controls. Reports sind die beiden `current-complete-pwa-accessibility-audit-320x640-2026-12-30*.json`. Regression nach Änderungen: **1216/1216 PASS**; iOS-/Android-JavaScript-Exporte und Webexport PASS.
- Signierte Android-Test-APK v46 geprüft: `app.haushalt.planer.test2`, VersionCode 46, VersionName `0.1.0-newtest.46`, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `25C1FE899E9AEBDE686AE6B9EFE9976F19F6428C646DCC3DE0C265781F592F64`. Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v46.apk`. Physisches Installations-/Update-Erhalt bleibt NOT_RUN.
- Live auf Render: Deploy `dep-dcqbsiou01pc73e3jtp0` steht auf `live`. `node scripts/verify-live-expo-pwa.cjs` PASS: SQLite-WASM HTTP 200, Service Worker aktiviert, Monatsbilanz sichtbar, synthetische Buchung nach Reload erhalten, Offline-Start erfolgreich, keine Seitenfehler. `indexedDbDatabases` lieferte im Browser-Audit keine enumerierbaren Datenbanknamen; Persistenz wurde über den Testbuchungsfluss nach Reload nachgewiesen.
- Echte iPhone-Safari und physisches Android bleiben **NOT_RUN**. GitHub Actions mit fehlenden Runner-Schritten/Logs ist kein PASS und blockiert die reguläre Veröffentlichung nach den geltenden Regeln.

## Arbeitsnachtrag 30.12.2026 – 320×640-Smartphoneprüfung

- **UX/Web:** Die 24 erreichbaren Ansichten wurden zusätzlich auf 320×640 px in Hell- und Dunkelmodus geprüft. Je Modus 469 Controls, 0 Touch-Ziele unter 44×44 px, abgeschnittene Controls, horizontaler Überlauf, unbenannte Elemente, Fokus- oder Browserfehler. Neue Reports: `current-complete-pwa-accessibility-audit-320x640-2026-12-30.json` und `current-complete-pwa-accessibility-audit-320x640-dark-2026-12-30.json`.
- **Qualität:** Viewportparametrisierung und Regressionstest **3/3 PASS**; vollständige Regression **1216/1216 PASS**. Keine App-Codeänderung in diesem Paket; APK v44 bleibt aktuell. Echtes iPhone-Safari/native Android bleiben **NOT_RUN**.

## Arbeitsnachtrag 30.12.2026 – Touchflächen, PWA und Release v44

- **UX/Web:** Die reale Expo-PWA prüft 24 Ansichten bei 390×844 px in Hell- und Dunkelmodus. Je Ansichtssatz 469 Controls; 0 Ziele unter 44×44 px, 0 abgeschnittene Controls, 0 horizontaler Überlauf, 0 unbenannte Controls, 0 Fokusfehler und 0 Browserfehler. Hell-/Dunkelberichte `current-complete-pwa-accessibility-audit-2026-12-30.json` und `current-complete-pwa-accessibility-audit-dark-2026-12-30.json`.
- **Code/Qualität:** Gemeinsame Links, Chips, Auswahlfelder, Menügruppen, Kategorie-Aufklapper und Sortierpfeile nutzen größere Touch-Flächen. PWA-Build `d56866b492141a54`; gezielte Auditregression 2/2 und Gesamtregression **1215/1215 PASS**. Chromium und Playwright WebKit bestehen vollständige synthetische OCR-/Beleg-/Buchungs-/Kategorien-/LohnCheck-Flows; null externe Requests/Browserfehler. Keine tatsächliche iPhone-Safari-Abnahme.
- **Android:** APK v44 für `app.haushalt.planer.test2`, VersionCode 44, `0.1.0-newtest.44`, RSA-3072/V2. Zertifikat `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `BD2D2084D183B96ED1A8D7EF5EA6AF341D464E37BCC3A1E88AAB59255B86C337`. Native Installation, TalkBack und Update-Datenerhalt bleiben mangels Gerät **NOT_RUN**.
- **Abschluss/Plattformgrenzen:** Diff-Check und lokaler Changed-file-Secret-Pattern-Scan (9 Dateien, 0 Treffer) PASS. Commit `3d1cd9a0` wurde normal gepusht; Render-Deploy `dep-dcqagccs728c73a241a0` live, Live-Smoke-Test PASS. GitHub-Läufe `52697028710` und `52697028949` FAIL mit `steps: null`/`logs_url: null`; nicht als bestanden gewertet, deshalb kein Merge. Native Android- und iPhone-Prüfungen bleiben NOT_RUN.

## Arbeitsnachtrag 29.12.2026 – Liveprüfung und Abschluss des Accessibility-Pakets

- Commit `bcc2d2b24d9283436dd2c8e7c6190c066b985b70` ist auf `integration/complete-haushaltsapp-consolidation`; Render-Deploy `dep-dcq0oes9v7es73cujff0` steht auf `live`.
- Live-Smoke-Test der Render-PWA: HTTP/WASM 200, Service Worker aktiviert, synthetische Buchung nach Reload vorhanden, Offline-Start bestanden, keine Browserfehler. Es wurden keine echten Finanzdaten verwendet.
- Im Commit sind zusätzlich die zuvor fehlenden `aria-expanded`-Zustände für Startseiten- und Planungsdetails enthalten. Zusammen mit App.js und LohnCheck sind alle 15 Disclosure-Steuerungen statisch abgedeckt; Chromium und Playwright WebKit bestehen die praktischen Zustandsprüfungen.
- Signierte APK v43 liegt unter `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v43.apk`; SHA-256 `9C56ACEF317E5FEC2F905B51921B0BD851364BBC033F2A530C5ECD1F50EC915E`. Paket/Version/Zertifikat sind im vorherigen Nachtrag dokumentiert. Native Installation und Update-Datenerhalt bleiben **NOT_RUN** (kein angeschlossenes Gerät).
- GitHub Actions Push-Lauf `52598430040` ist fehlgeschlagen: Jobs `pwa` und `backend` beendeten sich ohne Steps oder abrufbare Logs (`steps: null`, `logs_url: null`). Der lokale Gate-Lauf **1215/1215 PASS** ersetzt diesen nicht; es wurde kein Merge vorgenommen.

## Arbeitsnachtrag 29.12.2026 – vollständige UI-Accessibility und v43

- UX/Web: 24 aktuelle Routen je im Hell- und Dunkelmodus bei 390×844 px geprüft. Je Modus 469 sichtbare Controls; 0 unbenannte, 0 Fokusfehler, 0 Browserfehler. Vollberichte `current-complete-pwa-accessibility-audit-2026-12-29.json` und `current-complete-pwa-accessibility-audit-dark-2026-12-29.json`.
- 15 Disclosure-Steuerelemente setzen `aria-expanded`; WebKit und Chromium bestehen vollständige synthetische Haushalts-/LohnCheck-E2E einschließlich Bild-/Scan-PDF-OCR, Persistenz, Händler-/Kategorievorschlag. **1215/1215 PASS**, Webexport `79501032e6fd22f8`.
- APK v43 (VersionCode 43, Paket `app.haushalt.planer.test2`, RSA-3072/V2) signaturverifiziert. SHA-256 `9C56ACEF317E5FEC2F905B51921B0BD851364BBC033F2A530C5ECD1F50EC915E`.
- Reale Android-/TalkBack-, Update-Datenerhalt- und iPhone-Safari-Abnahme weiterhin **NOT_RUN**.

## Arbeitsnachtrag 29.12.2026 – Expanded-Accessibility und APK v42

- Programm/UX: App- und LohnCheck-Aufklappschalter liefern `aria-expanded`; statischer Browserguard prüft alle 10 Deklarationen. WebKit und Chromium bestehen den vollständigen synthetischen Haushalts-/LohnCheck-Ablauf inklusive Bild-/PDF-OCR und Kategorien; 759/981 ms OCR, null externe Requests/Fehler.
- Qualität: **1215/1215 PASS**, PWA-Export `573345414b210825` PASS. Android-Testrelease v42 (Paket `app.haushalt.planer.test2`, VersionCode 42, RSA-3072/V2) signaturverifiziert; APK SHA-256 `365E2EE70C503EA875220FCDDC5B9F5B4012AC03E3B3DD8F886E9726F9DD61E9`.
- Android-Gerät fehlt; reale native Accessibility- und Update-/Datenerhalt-Abnahme bleibt **NOT_RUN**. Browser-WebKit ersetzt keine physische Safari-Prüfung.
- Push-Commit `80ff45ae` und Render-Deploy `dep-dcq08f6c6qcc73epjfhg`: live; Live-Smoke-Test PASS. GitHub-Läufe `52592359740` und `52592359707` FAIL ohne verfügbare Jobschritte/-logs; kein Merge.

## Arbeitsnachtrag 29.12.2026 – LohnCheck-Zustandsansage und Release v41

- UX/Web: Disclosure-Buttons setzen explizit `aria-expanded` und erhalten einen dynamischen Hinweis. Chromium-Prüfung bei 320×640 px/Dunkelmodus bestätigte geschlossen/geöffnet-Zustand in Gehalt und KV, verzögertes Anzeigen der erweiterten Inhalte sowie keinen horizontalen Überlauf.
- Code/Regression: **1215/1215 PASS**; Expo dependency check, Webexport `d0a1b238acc4dea4`, OCR-/PDF-/Persistenz-Browserablauf und vollständiges npm audit (0 vulnerabilities) PASS. Lokale Scan-PDF-OCR 1.114 ms; keine externen Requests/Browserfehler. Gitleaks 8.30.1 repo-weit PASS.
- Android-Artefakt: signierte APK v41 unabhängig auf Paket `app.haushalt.planer.test2`, VersionCode 41, RSA-3072/V2 und bestehendes Zertifikat geprüft. APK SHA-256 `2B0922F77B992F5277EF7A022CFA61D219E542BAF0C47A88E40F00A51BDE081B`.
- Render-Deployment `dep-dcpvsbjncjis738ivgv0` für `9337d5e6` live; Live-Smoke-Test bestätigt aktiven Service Worker, WASM 200, persistente synthetische Buchung, Offline-Start und null Browserfehler.
- Playwright WebKit besteht den vollständigen synthetischen Haushalts- und LohnCheck-Ablauf: Buchungspersistenz/Reload, Belegbild, Scan-PDF-OCR, wiederverwendete Händler-/Kategoriesuggestion, hierarchische Kategoriepflege, privates LohnCheck-Archiv und bestätigungspflichtiger Einnahmenentwurf; 773 ms OCR, null externe Requests/Fehler. Reale iPhone-Safari-Abnahme bleibt NOT_RUN.
- GitHub-Lauf `52587759688` ist FAIL; Job-Schritte fehlen und Logs ergeben `BlobNotFound`. Weiter offen: echte Android/TalkBack- und iPhone/Safari/Kamera-Abnahme sowie APK-Update samt gespeicherten Inhaltsdaten. Nicht ausgeführte oder nicht abrufbare Prüfungen werden nicht als PASS gewertet.

## Arbeitsnachtrag 29.12.2026 – LohnCheck-Navigation kompakt

- Programm-/Strukturprüfung: doppelte Prognoseverwaltung entfernt; häufige Funktionen direkt, seltene KV-Prüfungen einklappbar; 2/2 gezielte Strukturtests und Gesamtregression 1215/1215 PASS.
- Expo-Abhängigkeiten aktuell; lokaler PWA-Export PASS; repo-weiter Gitleaks-Scan 8.30.1 PASS. Signierte Test-APK v40 (VersionCode 40, Paket `app.haushalt.planer.test2`, RSA-3072/V2) unabhängig verifiziert.
- Der dokumentierte 100-Bild-PWA-OCR-Lauf besteht: Händler 100/100, Datum 100/100, Betrag 95/100, fünf unsichere Beträge leer und null falsche Vorausfüllungen. Native Kamera-/Safari-Abnahme, Android-TalkBack, APK-Update-Datenerhalt bleiben **NOT_RUN**. Vollständiges npm audit: 0 Schwachstellen. Render-Smoke-Test für c8690cb2 **PASS**. Dies ist keine vollständige Plattform- oder Release-Abnahme.
- Zusätzliche Threshold- und Belichtungsvarianten auf den fünf bekannten schwierigen Belegen verbesserten die Endbeträge nicht; alle blieben sicher leer. Keine zusätzliche Vorverarbeitung bleibt aktiv. Zwei 5-Fall-Diagnostiken sind unter `docs/ui-screenshots/receipt-ocr-image-diagnostic-*-2026-12-29.json` dokumentiert.

## Arbeitsnachtrag 28.12.2026 – LohnCheck-Vollbackup

## Arbeitsnachtrag 28.12.2026 – Node-22-Gates und Expo-CLI-Audit

- Lokale Gleichwertprüfungen zu den aktiven Workflows mit Node 22.24.0: Gesamt **1211/1211**, Mobile **39/39**, Backend **80/80**, PWA-Suite **167/167**; Expo-Abhängigkeitscheck und iOS/Android/Web-Export PASS.
- Lockfile setzt transitives Expo-CLI-`node-forge` auf 1.5.0. Frische Installation und `npm audit --audit-level=low`: **0 vulnerabilities**.
- PR #93 GitHub-Jobs meldeten `failure`, jedoch ohne verfügbare Steps/Logs; Ursache nicht nachweisbar. Kein Check als bestanden gewertet und kein Retry/Schutzregel-Bypass.
- PWA-Build `d3ec32464b9dec69`; Render-Liveprüfung bezieht sich weiterhin auf vorher gepushten Stand `c6d7d3f7`. Geräte/Safari weiterhin NOT_RUN.

## Arbeitsnachtrag 28.12.2026 – LohnCheck-Vollbackup

- **Navigation:** Die echte LohnCheck-App zeigt fünf Hauptziele (Start, Zeit, Prüfen, Gehalt, Mehr). Planung, KV, Archiv/Fristen und Datenschutz/Backup sind in einer einzigen „Mehr“-Liste gebündelt. Die bestehenden Direktaufrufe der Kernansichten bleiben erhalten.
- **Vollbackup v2:** Das neue AES-GCM-Backupfile enthält neben dem validierten LohnCheck-Zustand auch verschlüsselte Originale. Es verwendet die bestätigte Backup-Passphrase mit PBKDF2-SHA256/600.000 Iterationen und AES-256-GCM. Alte v1-Textbackups bleiben lesbar.
- **Wiederherstellung:** Nur in einen leeren LohnCheck-Vault. Originale werden nach Entschlüsselung mit dem lokalen Vault-Schlüssel neu archiviert; Metadaten/Hashes werden neu geprüft. Bis zu 8 MB Gesamtdaten pro Vollbackup. Ein unterbrochener Import kann Originale teilweise archivieren; erneutes Einspielen dedupliziert.
- **Verifikation:** Gesamtregression **1208/1208 PASS**, davon **20/20 LohnCheck-Integration**. Expo-PWA Build-ID `7785b2ef5c77adcc`. Chromium-E2E **PASS**: neuer LohnCheck-Navigationsablauf, lokales OCR, Dokumentarchiv und bestätigter privater Einnahmenentwurf; synthetische Bon-OCR 1.046 ms, Browserheap 29,4 MB, 0 externe Requests/Fehler. WebKit durchlief den LohnCheck-Abschnitt und scheiterte später im Haushalts-Belegablauf an einer nicht angezeigten wiederverwendeten Händler-/Kategoriesuggestion (**FAIL**). iPhone bleibt **NOT_RUN**.
- **Offen:** Nativer Backup-Dateidialog und native Wiederherstellung sind **NOT_RUN**; ebenfalls iPhone/Safari, OCR-Qualität auf realen Kassenbons, Bankauszugsabgleich und fachliche Vollständigkeit des KV-Katalogs. APK, Commit, Push, PR und Deployment wurden in diesem Schritt nicht erstellt.
- **Android-Testartefakt:** APK v34, Paket `app.haushalt.planer.test2`, VersionCode 34, RSA-3072/V2, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, SHA-256 `8272370D10277ED3E9CC808AD8FA5F896DCD80B21F9035C503E573FC3B74B5E2`; liegt im Smartphone-Testordner. Native Installation/Update und Datenerhalt **NOT_RUN**.

## Arbeitsnachtrag 28.12.2026 – LohnCheck-Belege und bestätigte Einnahmen

- **Privates Belegarchiv:** Ausgewählte Lohnzettel/TXT, PDFs und Bilder werden nach lokalem Einlesen in einer eigenen Tabelle `lohncheck_private_documents` verschlüsselt abgelegt. Dateiname, Typ, Inhalt und SHA-256-Prüfsumme liegen im AES-GCM-Umschlag; nur ein zufälliger Dokumentverweis und der Besitzer stehen außerhalb davon. Byte-identische Wiederholungen pro Besitzer erzeugen keinen zweiten Eintrag. Dateien bis 8 MB sind zugelassen.
- **Nutzung:** Das bestehende LohnCheck-Archiv listet Originale und öffnet sie auf ausdrückliche Berührung. Für das Öffnen wird eine temporäre Cachedatei erstellt und nach Rückkehr aus dem Systemdialog entfernt. Beim Tresor-Sperren werden Dateioperationen beendet und der Vault-Schlüssel verworfen.
- **Einnahmenfluss:** Eine bestätigte Abrechnung kann den festgestellten positiven Netto-Istbetrag als private Einnahme vorbereiten. Die App öffnet die übliche Buchungsmaske; Datum und Konto sind zu prüfen und die normale Schaltfläche muss weiterhin ausdrücklich speichern. Kein automatischer oder gemeinsamer Eintrag.
- **Verifikation:** LohnCheck gezielt **14/14 PASS**; vollständige lokale Regression **1202/1202 PASS**; Chromium-PWA-Ablauf **PASS** mit lokalem synthetischem Belegimport, verschlüsseltem Originalarchiv, vorausgefülltem privaten Nettoentwurf und Buchung nur nach Bestätigung. Keine externen Requests oder Browserfehler. Expo-Webexport/PWA-Aufbereitung PASS, Build-ID `e660deb194adbe12`; `git diff --check` PASS.
- **Android-Testartefakt:** signierte APK v33 für `app.haushalt.planer.test2`, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `3BF964881E54FE20C55D031F88E2A215BA48D667B83A328DE12E00DC82148389`, bereitgestellt unter `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v33.apk`. Update über bestehende v32-Installation mit `adb install -r` und App-Start bestanden; Installationszeitpunkt blieb erhalten. Inhaltliche Prüfung vorhandener Finanzdatensätze auf einem echten Smartphone ist **NOT_RUN**.
- **Offen:** iPhone/Safari und nativer Android-Dateiauswahldialog wurden mit diesem Arbeitspaket nicht praktisch geprüft. Die separate LohnCheck-Textbackup-Funktion schließt archivierte Originaldateien noch nicht ein; vor Gerätewechsel daher nicht als vollständiges Dokumentbackup verwenden. Commit, Push, PR und Live-Deployment sind für diesen Arbeitsstand **NOT_RUN**.

## Aktueller UX-Nachtrag 27.12.2026 – Kurzanleitung

- **Navigation:** Die kompakte Kurzanleitung ist unter Mehr erreichbar und verlinkt direkt in die fünf Hauptbereiche. Menütexte unter Mehr und Planung wurden gekürzt. Die bestehende Navigation und Finanzbereichstrennung bleiben unverändert.
- **Verifikation:** Gesamtregression 1187/1187 PASS. Expo-Webexport/PWA-Vorbereitung PASS (`7f6108c8cf1b733a`). Chromium-PWA-Ablauf PASS einschließlich Hilfe, LohnCheck-Vault-Neustart, synthetischem Belegbild, Text-/Scan-PDF und hierarchischer Kategoriepflege; null externe Requests und null Browserfehler. Visuelle Abnahme am echten Gerät bleibt offen.
- **Android:** Signierte APK v26, Paket `app.haushalt.planer.test2`, VersionCode 26, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `F67619D45AD0A3DD49CA69AEC39F7BFDE02FEECF210F79A20CDB66EC1F711ACC`; Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v26.apk`. Kein angeschlossenes Gerät; Installation und Datenerhalt **NOT_RUN**.
- **iOS:** Expo-JavaScript-Export **PASS**; kein IPA-/iPhone-Nachweis. **Offen:** Node-22-Gate und vollständiger Secret-Scanner **NOT_RUN**. Daher kein Push/Deployment dieses Pakets. Verwendete Laufzeit Node 24.19.0; gezielter manueller Secret-Pattern-Scan ohne Treffer.

## Arbeitsnachtrag 27.12.2026 – OCR-Bildtest und Konfidenzschutz

- **Bildverarbeitung:** Wenn kein Endbetrag geparst wird, erzeugt die Web-OCR zwei lokale adaptive Schwellenwertvarianten. Ein Wert wird nur übernommen, wenn beide dieselbe Summe mit mindestens 90 % Zeilenkonfidenz liefern und kein vorhandener OCR-Wert widerspricht. `Lid!` wird als konkrete Lidl-OCR-Verwechslung normalisiert.
- **100 synthetische PNG-Kassenbons:** Echter Expo-PWA-Bildimport, lokales Tesseract-WASM, sechs österreichische Händler und 13 Zustände. Händler **100/100**, Datum **100/100**, Endbetrag **95/100**, falsche Vorausfüllungen **0**, bearbeitbare Entwürfe **100/100**, automatische Buchungen **0**, externe Requests **0**, Browserfehler **0**. Fünf Endbeträge bleiben manuell zu ergänzen. Bericht `docs/ui-screenshots/receipt-ocr-image-benchmark-adaptive-2026-12-27.json`.
- **Gate:** Vollständige Regression **1187/1187 PASS** und PWA-Webexport PASS unter Node 24.19.0. Node 22 ist lokal nicht installiert; der dokumentierte Node-22-Lauf bleibt **NOT_RUN**. Native Kamera, echte Geräte und iPhone/Safari bleiben ebenfalls **NOT_RUN**.

## Arbeitsnachtrag 26.12.2026 – LohnCheck-Einbettung

- **Einbindung:** Die mobile App öffnet den übernommenen LohnCheck-Bereich aus „Mehr → Lohnprüfung“ und kann zur Haushaltsapp zurückkehren. Lokales Scanner-Modul wird durch Expo autolinking erkannt.
- **Datenschutzgrenze:** LohnCheck-Inhalt liegt verschlüsselt in einem getrennten lokalen Vault pro `financeOwnerKey`; die bestehende Haushaltsdatenbank bleibt unverschlüsselt und unverändert. Cloud-Snapshot-Allowlist schließt den Vault aus. Kein automatischer Gehaltstransfer in gemeinsame Finanzen.
- **Qualitätsnachweis:** Vault 4/4 und vollständige Regression 1183/1183 PASS; Expo-Abhängigkeitsprüfung PASS; nativer Android-Debug-APK-Build für alle vier ABI PASS. Chromium-PWA-E2E speichert eine synthetische Schicht im Vault, sperrt und öffnet ihn erneut, liest die Schicht erfolgreich zurück; 0 externe Requests und 0 Browserfehler.
- **Abnahme offen:** Der Android-Emulator bootete, aber `Pixel Launcher meldete „App antwortet nicht“`; `MainActivity`-Start blieb ohne Antwort. Kein physisches Android-Gerät angeschlossen. Screenshot-/UI-Abnahme fehlt; iOS unter Windows NOT_RUN. APK ist ein lokales Debug-Artefakt; keine Release- oder Produktionsbereitstellung.

## Arbeitsnachtrag 28.12.2026 – private Lohnzettel-Originale

- **Originalarchiv:** Importierte Lohnzettel werden nach lokalem Lesen zusätzlich AES-GCM-verschlüsselt in `lohncheck_private_documents` gespeichert. Dateiname, Typ, Größe, SHA-256 und Originalbytes liegen im chiffrierten Umschlag. Der Besitzer ist an die Zeile gebunden; identische Inhalte je Besitzer werden dedupliziert. Limit: 8 MB je Datei.
- **Bedienung:** Unter LohnCheck → Sicherheit sind archivierte Originale einzeln zu öffnen/zu sichern. Zum Teilen wird kurz eine entschlüsselte Cachedatei erzeugt und nach Rückkehr aus dem Systemdialog entfernt. OCR-Vorschläge bleiben auch dann verfügbar, wenn der Dateiarchiv-Schritt fehlschlägt. Kein Cloud-Upload.
- **Verifikation:** Gezielte LohnCheck-/Importtests **9/9 PASS**; `npx expo install --check` PASS; Expo-Webexport PASS; `git diff --check` PASS.
- **Gesamtgate:** **1165/1165 PASS**. Vier Root-CJS-Abweichungen wurden behoben: Webdokument-/SQLite-Testpfad, reale Gruppenzahl unter „Mehr“ und Galeriegröße (14 Screenshots). Expo-Webexport/PWA **PASS**, Build-ID `3b6e48867698926f`. Chromium-OCR-Prüfung **PASS**: Belegbild, Text-PDF, Scan-PDF und editierbarer Entwurf; 828 ms OCR, keine externen Requests oder Laufzeitfehler.
- **Offen:** Das bestehende separate LohnCheck-Backup enthält die Originaldateien noch nicht. Native Dateiauswahl/Teilen, echtes Android, iPhone/Safari und APK-Update sind **NOT_RUN**. Die Arbeitskopie steht auf `main` 57 Commits hinter `origin/main` und enthält viele bereits vorhandene lokale Änderungen; daher kein Commit, Push, PR oder Deployment.

## Arbeitsnachtrag 26.12.2026 – LohnCheck-Einbettung

- **Einbindung:** Die mobile App öffnet den übernommenen LohnCheck-Bereich aus „Mehr → Lohnprüfung“ und kann zur Haushaltsapp zurückkehren. Lokales Scanner-Modul wird durch Expo autolinking erkannt.
- **Datenschutzgrenze:** LohnCheck-Inhalt liegt verschlüsselt in einem getrennten lokalen Vault pro `financeOwnerKey`; die bestehende Haushaltsdatenbank bleibt unverschlüsselt und unverändert. Cloud-Snapshot-Allowlist schließt den Vault aus. Kein automatischer Gehaltstransfer in gemeinsame Finanzen.
- **Qualitätsnachweis:** Vault 4/4 und vollständige Regression 1183/1183 PASS; Expo-Abhängigkeitsprüfung PASS; nativer Android-Debug-APK-Build für alle vier ABI PASS. Chromium-PWA-E2E speichert eine synthetische Schicht im Vault, sperrt und öffnet ihn erneut, liest die Schicht erfolgreich zurück; 0 externe Requests und 0 Browserfehler.
- **Abnahme offen:** Der Android-Emulator bootete, aber `Pixel Launcher meldete „App antwortet nicht“`; `MainActivity`-Start blieb ohne Antwort. Kein physisches Android-Gerät angeschlossen. Screenshot-/UI-Abnahme fehlt; iOS unter Windows NOT_RUN. APK ist ein lokales Debug-Artefakt; keine Release- oder Produktionsbereitstellung.

## Fortsetzung 11.12.2026 – Pending-Queue im verschlüsselten Backup

- **Phase 1 / Backup und Restore:** Die mobile Snapshotintegration enthält jetzt `pendingSync` als separaten Abschnitt; serverseitige `booking_operation_keys` bleiben in der bisherigen `outbox` und Daten aus v1-Backups ohne `pendingSync` lassen eine vorhandene lokale Queue unberührt. AES-GCM verschlüsselt die gesamte Snapshotstruktur vor Upload.
- **Geräte-/Kontowechsel:** Export/Restore bindet Queueaufträge an die aktuell authentifizierte Owner-ID. Nur sichere Feldlisten für create/update/delete werden akzeptiert; Credential-/Tokenfelder werden verworfen. Request-ID und Haushaltsbindung bleiben erhalten. Konflikte werden als Blockiermarker mitgeführt.
- **Duplikat-/Fehlerbehandlung:** Restore führt zusammen, löscht oder ersetzt keine lokale Queue. Gleiche ID und gleicher Inhalt sind idempotent; gleicher ID-Wert mit abweichendem Inhalt oder fremdem Owner führt zum Abbruch. SecureStore-Payloads werden über SQLite-Metadaten-Staging wiederaufgenommen; Prüfung deckt Unterbrechung beim SecureStore-Schreiben ab. Merge vor Haushaltsrestore schützt offene Buchungen auch dann, wenn der spätere Tabellenrestore fehlschlägt.
- **Qualitätsnachweis:** 49 fokussierte Backup-/Queue-/Verschlüsselungstests PASS, einschließlich unterbrochenem Household-Restore und idempotentem Retry; Gesamtregression **1164/1164 PASS**; Expo-Webexport/PWA-Aufbereitung PASS, Build-ID `db00c098b5bc7460`.
- **Nicht als Geräteabnahme gewertet:** Kein echtes iPhone-/Android-SecureStore, kein Offline-Gerätewechsel mit Nutzerdaten, keine Quota-/Großwarteschlangenmessung; Cloud-Backup bleibt deaktiviert. Kein tatsächlicher Restore wurde ausgelöst.
- **Integration/Deployment:** App-Commit `d511b9fa5590955853bb84766fe3668385ed4169` wurde mit PR #69 regulär gemergt; beide Branches synchron auf `a1bb328e87ba520c030538bba8fbde1fe2e1f4e6`; bestehende Render-Test-PWA Deploy `dep-dce3hso32pbs739f1fhg` **live**. GitHub Actions erzeugte keine PR-Läufe.
- **Phase 1 / Safari:** unverändert offen; der geprüfte IndexedDB-Prototyp ist keine Expo-SQLite-Produktivmigration.

## Konkrete Fortsetzung 11.12.2026 – OCR-Kategoriezuordnung und Backup-Abgleich

- **Phase 2 / OCR:** `findExistingMerchantByName` gleicht OCR-Namen nach deutscher Umlaut-/ß-Schreibweise und Trennzeichen ab. Exakte Schreibweise hat Vorrang, normalisierte Treffer erfordern eindeutige Händleridentität im Land, Mehrdeutigkeit bleibt ohne Zuordnung. Kein Ähnlichkeits-/Fuzzy-Matching. Bisherige Kategorie wird nur im selben privaten/gemeinsamen Scope und Benutzerkontext als bestätigungspflichtiger Vorschlag angezeigt.
- **Praxis:** Chromium-PWA-End-to-End **PASS** mit synthetischen Belegen: erste bestätigte Buchung/Händler `TEST-MARKT`, zweite Foto-OCR `TESTMARKT`, gespeicherte Kategorie wurde als „Bitte prüfen“ angezeigt. Zusätzlich PWA-Restart, Bild-OCR, Text-PDF, Scan-PDF, Buchung, Archiv und private/gemeinsame Trennung geprüft; 0 externe Requests und 0 Browserfehler.
- **Automatisierung:** Resolver 4/4; SQLite-Adaptertests 3/3; gesamte Regression **1155/1155 PASS**; Expo-Webexport/PWA-Aufbereitung PASS (`71c5068f519d29f6`); End-to-End-Nachweis `repeatMerchantCategorySuggestion: true`.
- **Phase 1 / Backup, Restore und Sync:** Quellabgleich bestätigt, dass die ausstehende Offline-Queue getrennt von der Haushalts-Snapshotdatenbank in SQLite-Metadaten plus SecureStore-Payloads liegt. Snapshot exportiert stattdessen Idempotenzschlüssel, setzt Konflikte leer und enthält die Queue nicht. Kein tatsächlicher Restore geprüft/ausgeführt. Sichere Sperr-/Reconcile-Behandlung vor Restore bleibt offen.
- **Phase 1 / Safari:** Keine Integration geändert: vorhandene Expo-SQLite-OPFS-Daten sind noch nicht verlustfrei exportiert/übernommen. Kein App-Datenzugriff oder Safari-Migration.
- **Synchronisierung/Promotion:** Änderungspaket per Commit `3a00a14d33a8fa0ec48560a053b8c908b40d5d7a` auf Integrationsbranch gepusht und mit PR #67 regulär gemergt. `main` und Integration synchronisiert auf `8ce7da70ef236a16f121d8f49e0eda195f213143`; Render-Test-PWA Deploy `dep-dce31kk9v7es73bvo7mg` **live**. Für diesen PR wurden keine GitHub-Actions-Läufe angelegt; lokale Regression und Browser-Praxistest bestanden.

## Aktueller Integrations-/Hostingnachtrag 11.12.2026

- App-Commit `4cc0dd415aa1c729a809e58680fcf1e46da53d1b` wurde per PR #65 regulär nach `main` gemergt (Merge-Commit `bcab1e65ba75152320e46390570c3d60548bf42e`); lokaler Integrationsbranch ist per Fast-Forward auf `origin/main` synchronisiert. Gesamtregression 1151/1151 PASS, Expo-Webexport und PWA-Aufbereitung PASS.
- Bestehende Render-Test-PWA hat den Commit automatisch mit Deploy `dep-dce2a73bc2fs73f47e8g` auf **live** gesetzt. Kein Produktionsdienst und keine Produktionsmigration. Separater HTTP-Smoke vom Entwicklungsrechner blockiert: lokaler Proxy `127.0.0.1:9` verweigert Verbindung.
- GitHub Actions: drei betroffene Workflows meldeten auch nach Retry `failure`, ohne ausgeführte Schritte oder abrufbare Logs (`404 BlobNotFound`). Kein CI-PASS; diese Läufe wurden nicht als Anwendungstest gewertet. Der reguläre Merge erfolgte ohne Sicherheitsumgehung; als Nachweis gilt die bestandene lokale Regression.

## Fortschrittsnachtrag 11.12.2026 – konkrete Fortsetzung ab 151a795

- **Phase 1 – Persistenz/Safari:** Test-only IndexedDB/SQLite-Adapter besteht in Playwright WebKit und Chromium: Transaktionsrollback, SQLite-Integrität, Prüfsummen/Korruptionserkennung, Migration und Quellbackup, Fehlerfall ohne Zieländerung, Offline, Neustart und konkurrierende Tabs. WebKit besitzt OPFS, aber kein `createSyncAccessHandle`; App-Expo-SQLite bleibt unverändert. Kein sicherer Export/Import vorhandener Expo-OPFS-Daten belegt. Integration, Safari-Fix und echtes iPhone **OFFEN/NOT_RUN**.
- **Phase 2 – OCR/Appfluss:** Jeder neue Lauf setzt einen fehlenden Betrag und Buchungszeitpunkt jetzt leer, damit keine Werte des vorherigen Belegs stehen bleiben. Bei grenznaher Gesamtzeile wird eine zweite lokale Kontrast-OCR genutzt; abweichende Betragskandidaten werden verworfen. Basis-PWA 100 Bilder: Händler 100/100, Datum 100/100, Betrag 97/100; 0 falsche Vorausfüllungen. Separate erweiterte 30-Bilder-Diagnostik: Glanz 0/10 exakte Beträge (alle 10 leer), ungleichmäßige Beleuchtung 10/10, Niedrigauflösung 9/10; 0 falsche Vorausfüllungen. Der OCR-Stresstest ist keine Kaufbeleg-/Kameraprüfung.
- **Phase 3 – Browser/UI:** Webexport PASS. WebKit/Chromium bestehen den isolierten IndexedDB-Adaptertest; direkter App-Safari-Datenbankstart bleibt nicht unterstützt und wird nicht als behoben gewertet. Web-Icondarstellung per statischen SVG-DOM-Formen visuell im PWA-Screenshot `docs/ui-screenshots/ui-static-icon-validation-2026-12-11.png` kontrolliert. Kein Android-Gerät per ADB verbunden; native Laufzeit **NOT_RUN**.
- **Phase 4 – Abhängigkeitssicherheit:** `react-native-svg` wurde entfernt, damit verschwand die komplette mobile `css-select`/`css-what`-Kette. `npm ls` zeigt keinen Treffer; Offline-Cache-Audit zeigt 0. Live-Registry-Audit **NOT_RUN**, da der konfigurierte lokale Proxy `127.0.0.1:9` die Verbindung abweist.
- **Phase 5 – Android-Release:** Geschützter bestehender Testsignaturschlüssel auf diesem Computer weiterhin nicht verfügbar; kein Ersatz erstellt. Kein Android-Gerät angeschlossen. Kein Release-APK erstellt.
- **Phase 6 – Integration/Hosting:** Der dokumentierte Ausgangscommit ist `151a795340bf25fcc02da31e96680f3e5847df4e`. Dieser Arbeitsstand ist noch nicht gepusht, gemergt oder auf Render bereitgestellt. Vorher bestanden Webexport, Sicherheitsprüfung ohne Treffer und **1151/1151** Gesamtregression.
- **Phase 7 – Freigabe/Sicherheit:** Test-PWA bleibt die einzige zulässige Bereitstellung. Keine Produktivmigration, Datenlöschung, Schlüsselersetzung oder Sicherheitsumgehung vorgenommen. Online-Abhängigkeitsaudit und Render-Neubereitstellung dieses Arbeitsstands sind noch ausstehend.

## Arbeitsfortsetzung 11.12.2026 – verifizierter Ausgangsstand 545bc924

- **Phase 1 – Projekt-/Datenintegrität:** Ausgangscommit `545bc924d617e2be770c22271d495bbcbfa95585`; Arbeitsbaum beim Start sauber. In dieser Runde keine Nutzerdaten gelesen, gelöscht oder migriert.
- **Phase 2 – App-/OCR-Fluss:** Letzter praktischer Nachweis bleibt der 100-Bild-Lauf: Händler und Datum je 100/100, exakter Betrag 97/100; drei unsichere Endbeträge leer, null falsche Beträge vorausgefüllt, null automatische Buchungen. Kein neuer OCR-Lauf in dieser Fortsetzung.
- **Phase 3 – Browser/Plattform:** Expo SQLite 58.0.18 bindet Web an OPFS `AccessHandlePoolVFS`. Neuer Playwright-WebKit-Probeversuch **NOT_RUN**, da das passende Browserbinary auf diesem Computer fehlt. Echtes iPhone bleibt **NOT_RUN**; keine VFS-Änderung oder Datenmigration.
- **Phase 4 – Abhängigkeitssicherheit:** Drei moderate GitHub-Advisories betreffen den installierten `css-what@6.2.2`-Pfad: GHSA-2xp8-p559-r942, GHSA-9j36-46c5-8qff, GHSA-4x64-245j-54h4. Upstream-Fix 8.1.0; Major-/ESM- und App-Bundler-Kompatibilität nicht belegt. npm-Konfiguration `offline=true`; Audit-Ausgabe ohne Findings zählt nicht als sauberer vollständiger Audit. Keine inkompatible Änderung vorgenommen.
- **Phase 5 – Android-Release:** Geschützter bisheriger Testschlüssel auf diesem Computer nicht vorhanden; kein Ersatz erzeugt. APK v14 ist das letzte bekannte signierte Artefakt. Native Update-/Datenerhaltprüfung bleibt **NOT_RUN**.
- **Phase 6 – Integration/Hosting:** PR #62 regulär nach `main` gemergt (`074ea072ba5bd87464c3e1d86c7a3524f3d661b0`); PR #63 dokumentiert diesen Merge. Render-Testdeploy `dep-dce1c50u01pc73bqplkg` für Commit `c7c3fb6e58562260c10c593742658c882c2498db`: **live**. Edge-Live-Smoke: HTTP 200, SQLite-Start, Navigation zu „Erfassen“ und „Finanzen“, `crossOriginIsolated=true`, 0 Fehler/fehlgeschlagene Requests. Temporäres Browserprofil, keine Datenänderung.
- **Phase 7 – Freigabe:** Aktuelle Test-PWA-Bereitstellung weiterhin autorisiert; kein Produktivdeployment. Offene Punkte bleiben Safari-Persistenz, kompatible CSS-Advisory-Behebung, tatsächliche Geräteprüfung und Schlüsselverfügbarkeit.

## Aktive Freigabe und Regelvorrang 11.12.2026

- Projektbezogene Commits, normale Pushes auf `integration/complete-haushaltsapp-consolidation`, reguläre PR-Merges nach `main`, automatische Bereitstellungen auf die bestehende Render-Test-PWA `haushaltsapp-expo-pwa-test` sowie signierte Android-Test-APKs sind ausdrücklich freigegeben, sofern die jeweils relevanten Qualitäts- und Sicherheitsgates bestanden sind.
- Diese Freigabe ersetzt gegenteilige historische „kein Push/Merge/Deployment“-Sätze als aktuelle Handlungsregel. Sie autorisiert weder Produktivdeployment noch produktive Datenbankmigrationen, Force-Push, Datenlöschung, zusätzliche Kosten oder Sicherheitsumgehungen.
- Historische NOT_RUN-/BLOCKED-Berichte bleiben zeitgebundener Verlauf. Ein späterer PASS benötigt aktuelle, nachvollziehbare Ausführung; Browser-Simulation zählt nicht als native iPhone-/Android-Geräteabnahme.
- Für den aktuellen OCR-Abnahmelauf müssen mindestens 100 verschiedene synthetische Belegbilder durch die echte Bild-OCR laufen. Händler, Datum und Endbetrag werden getrennt ausgewertet; korrekte, falsche, fehlende und wegen Unsicherheit bewusst leere Vorschläge werden getrennt gezählt.

## Aktueller UX-/OCR-Abschlussnachtrag 11.12.2026

- **OCR 100 Bilder:** Die lokale Expo-PWA-Verarbeitung hat 100 verschiedene synthetisch gezeichnete Belegbilder über Tesseract-WASM verarbeitet. Händler 100/100, Datum 100/100, exakter Endbetrag 97/100. Drei niedrige Endbetrag-Konfidenzen (86–87 %) wurden leer gelassen; 0 falsche Werte vorausgefüllt, 100 bearbeitbare Entwürfe, 0 automatische Buchungen, 0 externe Requests. Bericht: `docs/ui-screenshots/receipt-ocr-image-benchmark-2026-12-11.json`. Kamera bleibt NOT_RUN.
- **Bestehende App / Kategorien:** Sortier-/Archiv-/Entfernungsaktionen sind im Kategoriebaum pro Kategorie eingeklappt. Browser-E2E für Haupt-/Unterkategorie, Auf-/Zuklappen, Archivieren und Reaktivieren PASS. Die direkt gerenderte App zeigt dadurch auf 360×780 mehr Kategorien im ersten Bildschirm.
- **Visuelle Abnahme:** 23 App-Routen, Desktop Hell/Dunkel und Smartphone 360×780 Hell/Dunkel, 92/92 Aufnahmen. Dynamischer Layoutguard: kein horizontaler Überlauf, kein sichtbares Element außerhalb des Viewports, kein abgeschnittener Text; 0 Dialoge und Browser-/JavaScript-/HTTP-Fehler. Vorher-/Nachherbelege: `docs/ui-screenshots/quality-review-2026-12-11.md`. Browser-Viewport ist kein nativer Gerätebeweis.
- **Safari:** Keine DB-Änderung; persistente SQLite-WASM-Initialisierung scheitert im lokalen WebKit an OPFS `createSyncAccessHandle` (`NotSupportedError`). Keine flüchtige Ersatzdatenbank oder ungetestete Migration. iPhone-Safari NOT_RUN.
- **Sicherheit:** Installierter Baum bleibt `react-native-svg@15.16.0 → css-select@5.2.2 → css-what@6.2.2`. Die drei moderaten Befunde [GHSA-2xp8-p559-r942](https://github.com/advisories/GHSA-2xp8-p559-r942), [GHSA-9j36-46c5-8qff](https://github.com/advisories/GHSA-9j36-46c5-8qff) und [GHSA-4x64-245j-54h4](https://github.com/advisories/GHSA-4x64-245j-54h4) sind upstream in `css-what` 8.1.0 behoben. Der nötige Major-/ESM-Stack ist nicht als kompatibel verifiziert. App nutzt statische SVG-Primitive, keine Nutzereingabe steuert CSS-Selektoren oder SVG-XML; Advisory bleibt offen, kein erzwungenes Override.
- **Release:** Nach der Änderung an `mobile/App.js` signierte Android-Test-APK v14 erstellt und unabhängig verifiziert: Paket `app.haushalt.planer.test2`, VersionCode 14, RSA-3072/V2, Zertifikat `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `D2B6AE25837EA5F792B07564ECCC4E8689917514911426EF4EB5AB5E16B66768`. Artefakt liegt im bestehenden Smartphone-Testordner. Installations-/Datenerhalt auf echtem Smartphone NOT_RUN.
- **Webexport:** Nach Änderung erfolgreich, PWA-Build-ID `81d91c1df89e2c34`.

## Arbeitsnachtrag 10.12.2026 – APK v10, Windows-Buildpfad und offene Gates

- **Android-Release:** Geschuetzte signierte APK v10 erstellt. Paket `app.haushalt.planer.test2`, VersionCode 10, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `51C9B8FE9599057F6DDC3B4D7047F649E0FA00C729E96F4CD958F0821C8FB08E`. Artefakt liegt im bestehenden Smartphone-Testordner. Die v2-Signatur, Paketname und Version wurden mit `scripts/verify-android-release-apk.cjs` verifiziert; Android-Update und Erhalt vorhandener Geraetedaten bleiben **NOT_RUN**.
- **Buildpfad:** Effektive PowerShell-Richtlinie war `Restricted`, alle Scopes einschliesslich MachinePolicy/UserPolicy waren `Undefined`. Nur der autorisierte Buildprozess erhielt `RemoteSigned` auf Process-Scope; nach dessen Ende wurde keine Richtlinienaenderung beibehalten. Gradle 9.4.1, CMake 3.31.6/Ninja 1.12.1 und NDK 27.1.12297006. Der Release-Build lief alle vier ABI-CMake-Stufen erfolgreich durch.
- **Dauerhafte Korrektur:** `scripts/build-android-debug-short-path.ps1` setzt jetzt idempotent `android.cmakeVersion=3.31.6` sowie `expo.android.cmakeObjectPathMax=2048` im expliziten Gradle-User-Home. Doppelte oder abweichende Werte brechen den Build ab; keine globale Gradle-Konfiguration wird veraendert. Alle vier ABI-CMake-Caches bestaetigen `CMAKE_OBJECT_PATH_MAX=2048`; Zieltests 4/4, PowerShell-Parser, Diff-Check und Gesamtregression **1139/1139 PASS**.
- **Safari/SQLite:** Bekannter WebKit-OPFS-Aufruf `createSyncAccessHandle` scheitert im Playwright-WebKit-Port. `wa-sqlite`-IndexedDB-VFS ist keine kompatible Drop-in-Implementierung fuer Expo SQLite. Kein Ersatzbackend aktiviert, bis Transaktionen, Versionierung, Migration, Offline-Neustart und Datenintegritaet belegt sind. Echtes iPhone-Safari **NOT_RUN**.
- **OCR/UX:** Lokaler Browser-OCR-/Receipt-Flow und synthetischer Scan-PDF-Test bestehen im dokumentierten Chromium-Nachweis. PDF-Erkennung rendert und erkennt nur Seite 1 des gescannten PDFs; die Beschraenkung wird sichtbar als Hinweis ausgegeben. Kein externer OCR-Dienst. Safari und native Kameraaufnahme sind **NOT_RUN**.
- **Sicherheit:** npm-Audit konnte den npm Bulk-Advisory-Endpunkt nicht erreichen. Die drei `css-what`-Advisories (Parser-Rekursion, Stringify-Rekursion, CSS-Selector-Escaping) sind upstream ab 8.1.0 behoben: [GHSA-2xp8-p559-r942](https://github.com/advisories/GHSA-2xp8-p559-r942), [GHSA-9j36-46c5-8qff](https://github.com/advisories/GHSA-9j36-46c5-8qff), [GHSA-4x64-245j-54h4](https://github.com/advisories/GHSA-4x64-245j-54h4), [Release 8.1.0](https://github.com/fb55/css-what/releases/tag/v8.1.0). Das lokale `react-native-svg` 15.16.0 -> `css-select` 5.2.2 -> `css-what` 6.2.2 passt nicht auf 8.1.0 ohne Major-Wechsel. Quellcode-Nutzung ist auf statische Svg-Primitive beschraenkt; keine Nutzerdaten erreichen Selector-/SVG-XML-Parsing. Audit bleibt offen, kein inkompatibler Override.

## Massgeblicher Arbeitsnachtrag 10.12.2026 – Android-Build, PWA und Safari-Speicher

- Ausgangsstand: `c109f71` auf `integration/complete-haushaltsapp-consolidation`. Der Android-Build wurde in `C:\HA` mit CMake **3.31.6**, Ninja **1.12.1**, NDK **27.1.12297006** und Gradle **9.4.1** ausgeführt. Windows LongPaths ist systemweit deaktiviert; der kurze isolierte Buildpfad und die vorhandenen Projekt-Aliase genügten für alle vier nativen ABI-Konfigurationen.
- Ursache des vorherigen falschen Release-Signierers: Gradle wertete die Release-Absicht über Tasknamen nicht zuverlässig aus. Der geschützte Release-Wrapper übergibt jetzt zusätzlich `-Phaushaltsapp.testRelease=true`; ohne diese explizite Eigenschaft wird der Debug-Build nicht verändert. Release wurde erneut mit dem geschützten Testschlüssel verifiziert.
- APK **VersionCode 9**, Paket `app.haushalt.planer.test2`, RSA-3072 und APK Signature Scheme v2: **PASS**. Artefakt: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v9.apk`. ADB meldet derzeit keine verbundenen Emulatoren; Updateinstallation und Datenerhalt auf einem Gerät bleiben **NOT_RUN**. Bestehende v8-APK und Installationen wurden nicht verändert.
- Node 22 Gesamtregression: **1134/1134 PASS**. Gezielte Android-Build-/SQLite-Fehlermeldungstests: **8/8 PASS**. Expo-Webexport und PWA-Aufbereitung sind erfolgreich; `scripts/actual-pwa.test.cjs` bestätigt Service Worker, Manifest, lokale OCR-Ressourcen, PDF-Worker und iOS-Webkonfiguration. iOS-JavaScript-Export ist erfolgreich, aber keine native iOS-Ausführung.
- Abschlusskontrollen am Arbeitsbaum: `git diff --check` **PASS**; Diff-Secret-Pattern-Scan über 9 geänderte/neue Textdateien **0 Hochrisiko-Treffer**. Bestehende, nicht zu diesem Arbeitspaket gehörende Android-Screenshotdateien blieben unangetastet.
- Safari-Root-Cause-Probe in Playwright WebKit: HTTPS, COOP/COEP, `crossOriginIsolated`, IndexedDB, Service Worker und SQLite-WASM-Download funktionieren. Expo SQLite scheitert beim benötigten OPFS `createSyncAccessHandle` mit `NotSupportedError: Backend does not support this operation`. Kein flüchtiger Datenbank-Fallback wird aktiviert. Dies ist ein reproduzierbarer WebKit-Port-Befund, kein iPhone-Safari-Gerätenachweis; echte iOS-/Safari-Ausführung bleibt **NOT_RUN**.
- Lokale OCR-Parser-/Chromium- und gescannte-PDF-Nachweise sind aus dem Nachtrag vom 09.12. weiterhin gültig; sie ersetzen keine Safari-Kamera-/OCR-Abnahme. Für den geprüften Chromium-Fotoablauf wurden 1,34 s und etwa 14,3 MB JS-Heap dokumentiert, ohne externe OCR-Anfragen.
- Ein davon getrennter synthetischer Tesseract-WebKit-Probeversuch initialisierte in zwei kontrollierten Anläufen die Modul-Promise nicht; kein OCR-Ergebnis und kein Safari-OCR-PASS. Weitere identische Wiederholungen sind bis zu einer neuen Ursache/Testvorrichtung ausgesetzt (**NOT_RUN**).
- Registry-Audit findet weiterhin **3 moderate** Befunde im Pfad `react-native-svg` → `css-select` → `css-what`. Die sichere kompatible Aktualisierung ist mit der aktuell CommonJS-basierten Selector-Nutzung nicht verfügbar; erzwungene ESM-only-Upgrades/Overrides oder Downgrades wurden daher nicht vorgenommen. Keine produktive Ausnutzung durch die App-Oberfläche festgestellt; Befund bleibt offen und ist kein bestandenes Audit.
- Wegen des offenen Safari-OPFS-Befunds, der nicht ausgeführten Geräte-/Updateprüfung und der moderaten Audit-Befunde wurden PR #50 nicht gemergt und kein neuer Render-Deploy ausgelöst. Render hatte `c109f71` bereits automatisch bereitgestellt; es wurde keine Live-Prüfung eines neueren Commits behauptet.

## Massgeblicher Arbeitsnachtrag 09.12.2026 – Browser-OCR und Kategorieauswahl

- Expo-PWA-Export **PASS**. Deutschsprachige Tesseract.js-v7-Ressourcen (Worker, WASM-Core, `deu` best-int) liegen im Export und werden im selben Origin geladen. Der Service Worker lässt OCR-Ressourcen zur Laufzeit cachen, lädt sie aber nicht während der Erstinstallation.
- Der geprüfte lokale Export wurde als `Haushaltsapp-iPhone-PWA-local-v5.zip` im Smartphone-Testordner gesichert; SHA-256 `2B0687B1C67ADC0DE57C4678B441353B4762F25DB5CEAA3129BE760FC7D97E12`. Er ersetzt keine HTTPS-Veröffentlichung.
- Synthetischer Chromium-Fotoablauf **PASS**: automatisch gestartete lokale OCR, erkannter Händler/Endbetrag/Datum, explizite Übernahme und korrekt befüllte editierbare Formularfelder. OCR-Laufzeit 1,34 s und JS-Heap ca. 14,3 MB in diesem Chromium-Lauf. Keine externen Browseranfragen. Dieser Nachweis gilt nicht als Safari-/iPhone-Abnahme.
- Kategorieauswahl ist in Buchung, Beleg und Budget hierarchisch. Keine Datenmigration oder automatische Änderung historischer Kategoriezuordnungen.
- Gesamtregression **1131/1131 PASS**; OCR-Parserfälle **9/9 PASS**; Build-, Syntax-, Diff- und lokaler Secret-Pattern-Scan **PASS** (0 Treffer). npm-Audit wegen Netzwerkverweigerung durch Registry **NOT_RUN**; gitleaks fehlt lokal.
- Android-Test-APK VersionCode **5** wurde erfolgreich mit `app.haushalt.planer.test2`, RSA-3072 und v2-Signatur gebaut; Zertifikat SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK SHA-256 `89D7ED3B211CA137A91D9234F6974FAEF5BBD27DD351F3902C76AFD5C542D233`. Native Installation/Update mit vorhandenen Gerätedaten und Kamera bleibt mangels Gerät **NOT_RUN**.
- Native iOS-/Safari-Kamera und Live-Renderdeploy bleiben **NOT_RUN**. Kein Deployment im Rahmen der aktuellen Projektregeln.

## Massgeblicher Nachtrag 09.12.2026 - Merge und Render-Folgekorrektur

- PR #43 ist mit Merge-Commit `25de6738fb12e59914f9cba00e92dfc3b457eca1`
  in `main` enthalten. Der vorherige `main`-Stand ist als
  `backup/main-before-merge-2026-12-09` gesichert.
- Die lokalen Nachweise bestehen aktuell mit **1128/1128 PASS**. Die
  vollstaendige dynamische Galerie besteht mit **52/52 PASS**; Accessibility
  prueft 614 Controls mit 0 unbenannten Controls, 0 Fokusfehlern und 0
  Browser-/JavaScriptfehlern.
- Der erste automatische Render-Deploy der bestehenden statischen
  `public-demo`-Vorschau scheiterte mit `Cannot find module 'pg'`, weil der
  Service nur Root-Abhaengigkeiten installierte. Es gab keinen produktiven
  Datenbank-, Backend- oder Mobile-Deploy.
- `render.yaml` und `scripts/check-render-build.cjs` beheben diesen
  Konfigurationsfehler durch einen gepinnten Backend-Dependency-Preflight vor
  dem unveraenderten Gate. Der reparierte lokale Render-Gate-Lauf besteht mit
  **323/323** isolierten Recovery-Tests und **80/80** Backend-Tests. Der
  Folge-PR mit dieser Korrektur ist der naechste externe Nachweis.

## Aktueller Deployment-Abgleich 09.12.2026

- Folge-PR #44 ist mit Merge-Commit
  `d960d6df82f09db1903ee782207784112c453a8c` in `main` enthalten. Der
  automatische Render-Deploy `dep-dcclpf60tbcc73fb7o7g` ist **live**.
- Der HTTPS-Livecheck der statischen `public-demo`-Vorschau besteht mit HTTP
  200 und der erwarteten PWA-Shell. HSTS, `nosniff`,
  `Referrer-Policy: no-referrer` und `X-Frame-Options: DENY` sind live
  verifiziert.
- Der Render-Dienst bleibt eine isolierte statische Vorschau. Kein produktiver
  Backend-/Datenbankbetrieb, keine Migration und keine echten Finanzdaten sind
  aktiviert. Native Android-Update- und iOS-Abnahmen bleiben `NOT_RUN`.

## Aktueller Bewertungsnachtrag 09.12.2026

Der aktuelle Code- und Nachweisstand ist `ab21607`. Die persoenlichen
Smartphone-Fehler wurden fuer den unabhaengig pruefbaren Teil behoben:
Auswahlkontraste sind themegebunden, Belegarchiv und Ausgabe sind getrennt,
OCR-Uebernahme ist bestaetigungspflichtig und setzt das Buchungsdatum korrekt,
Hashes/Adoption/Idempotenz verhindern Doppelbuchungen, und private sowie
gemeinsame Scopes bleiben getrennt.

Nachweis: Gesamtregression **1128/1128 PASS**, dynamische PWA-Galerie
**52/52 PASS**, Accessibility **614 Controls / 0 unbenannt / 0 Fokusfehler / 0
Laufzeitfehler**, Expo Doctor **20/20**, mobiles Audit **0 vulnerabilities**,
PWA-Export/-Check PASS und geschuetzte Android-Test-APK VersionCode 3. Der aktuelle Android-/PWA-Artefakt- und
Signaturnachweis steht in
[ANDROID-TESTSIGNING-2026-12-09.md](ANDROID-TESTSIGNING-2026-12-09.md).

Die Matrix bewertet keinen neuen nativen Geraetenachweis: `adb devices` war
leer, daher sind Android-Update mit erhaltenen Daten, Kamera-/OCR-Abnahme auf
dem Smartphone und neue native Screenshots **NOT_RUN**. iOS bleibt unter
Windows **NOT_RUN**. Historische Status weiter unten bleiben als Verlauf
erhalten.

## Aktueller Arbeitsnachtrag 09.12.2026

Der aktuelle Nachweis fuer den separaten Android-Testsignierer, die beiden
Release-APKs, die iPhone-PWA und die offenen Freigabegates steht in
[ANDROID-TESTSIGNING-2026-12-09.md](ANDROID-TESTSIGNING-2026-12-09.md).

Stand: 28.11.2026. Grundlage ist der geprüfte Branchstand `35b8e9a`. Historische Statusangaben in Übergabedokumenten werden nicht gelöscht; diese Matrix ist die aktuelle Bewertung.

Legende: `PASS` bedeutet den jeweils nachgewiesenen Testtyp, `Teilweise` einen begrenzten Nachweis, `NOT_RUN` einen nicht ausgeführten Nachweis. `Abnahmebereit` wird nur gesetzt, wenn alle für die Anforderung erforderlichen Plattform- und Sicherheitsnachweise vorliegen.

| Phase / Anforderung | Implementierungsstatus | Automatisiert getestet | Im Browser getestet | Im Android-Emulator getestet | Auf realem Gerät getestet | Abnahmebereit | Nachweis / offene Lücke |
|---|---|---|---|---|---|---|---|
| 1.1 Dateninventar aller Haushalts-, Finanz- und Recovery-Daten | Teilweise implementiert | PASS | Teilweise | PASS | NOT_RUN | Nein | Mobile Snapshot-/SQLite-Inventar und Browser-v4-Inventar vorhanden; Synchronisations- und Konfliktmetadaten sind nicht vollständig als Restore-Domäne abgebildet. |
| 1.2 Versionierter Backup-Vertrag | Implementiert | PASS | PASS (Harness) | PASS | NOT_RUN | Nein | v4-Browservertrag und mobile Snapshot-Version 1; Legacy-/Manifest-Kompatibilität getestet, echter Browser fehlt. |
| 1.3 Vollständiger Export einschließlich Dateibytes | Teilweise implementiert | PASS | PASS (Harness) | PASS | NOT_RUN | Nein | Zwei synthetische Dateien wurden über die mobile UI verschlüsselt gesichert; alle produktiven Dateiquellen und Browser-Realbetrieb sind noch nicht gemeinsam abgenommen. |
| 1.4 Sicherer Import mit Vorschau, Hash- und Pfadprüfung | Implementiert | PASS | PASS (Harness) | PASS | NOT_RUN | Nein | Fail-closed-Prüfungen, Symlink-/Traversal-Schutz, Vorschau und ausdrückliche Bestätigung; Safari-/Quota-Test offen. |
| 1.5 Recovery, Rollback und unterbrochene Wiederherstellung | Implementiert | PASS | PASS (Harness) | Teilweise | NOT_RUN | Nein | Browser-Journal/Rollback und mobiler Dateirestore-Rollback bei anschließendem SQLite-Fehler automatisiert geprüft; vollständige Geräte-/Abbruchabnahme bleibt offen. |
| 1.6 Verschlüsselung und geräteunabhängiger Recovery-Schlüssel | Implementiert | PASS | PASS (Harness) | PASS | NOT_RUN | Nein | AES-GCM, Schlüsselprüfung und geschützte Testübergabe; produktives Schlüssel-Wiederherstellungskonzept und echte Geräte fehlen. |
| 1.7 Reale Browser-/Geräte-/Abbruchtests | Teilweise implementiert | PASS | NOT_RUN (manuell) | PASS (synthetisch) | NOT_RUN | Nein | Zweiter frischer Android-AVD nach Prozessneustart geprüft; echter Browser, iOS und reale Geräte offen. |
| 2.1 Neon-Schema, Rollen und branchgebundene Storage-Architektur | Implementiert | PASS | NOT_RUN | PASS (isolierter Test) | NOT_RUN | Nein | Dev-Branch, direkte TLS-Verbindung, Runtime-Rechte, Immutability und Hash-Neuberechnung nachgewiesen; produktive Architektur absichtlich nicht aktiviert. |
| 2.2 Sichere Anmeldung und Sitzungen | Teilweise implementiert | PASS | NOT_RUN | PASS (synthetische UI) | NOT_RUN | Nein | Backend-Sitzungssicherheit und test-only Login geprüft; Profil-UI ist ergänzt, vollständige produktnahe Sitzungspraxisabnahme bleibt offen. |
| 2.3 Private Dokumentablage und Metadatenbindung | Implementiert | PASS | NOT_RUN | PASS | NOT_RUN | Nein | Neon Storage bleibt privat; authentifizierter Transport über Backend, keine App-Secrets; produktiver Betrieb nicht freigegeben. |
| 2.4 Offline-Outbox | Implementiert | PASS | NOT_RUN | NOT_RUN (manuell) | NOT_RUN | Nein | Outbox-/Secure-Store- und Replay-Tests bestanden; manueller Offline-Online-UI-Nachweis fehlt. |
| 2.5 Synchronisierung und Idempotenz | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Backend-/Mobile-Replay- und Idempotenztests; vollständige UI-Synchronisierung aller Datenbereiche offen. |
| 2.6 Konfliktbehandlung | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN (manuell) | NOT_RUN | Nein | Konfliktplaner, Rebase-Gates und Backend-409-Tests; reale Zwei-Nutzer-UI mit konkurrierenden Geräten fehlt. |
| 2.7 Fail-closed bei beschädigtem Cloudzustand | Implementiert | PASS | NOT_RUN | PASS | NOT_RUN | Nein | Tamper-, Fremdnutzer-, Part-, Manifest- und Dateihash-Prüfungen; Produktionsfreigabe fehlt. |
| 2.8 Löschsynchronisierung | Implementiert | PASS | NOT_RUN | NOT_RUN (manuell) | NOT_RUN | Nein | Server-/Outbox-Löschereignisse, Versionierung und fail-closed Retention-Gates sind automatisiert geprüft; vollständiger Zwei-Nutzer-UI-Nachweis fehlt. |
| 2.9 Isolierte synthetische Testumgebung | Implementiert | PASS | NOT_RUN | PASS | NOT_RUN | Nein | Exakte Projekt-/Branch-/Host-Gates und test-only UI-Endpunkte; keine produktive Aktivierung. |
| 2.10 Zwei-Geräte-Abnahme für Sync und Rechte | Teilweise implementiert | PASS | NOT_RUN | PASS (Restore) | NOT_RUN | Nein | Zwei AVDs, frische Installation, Recovery und Dateihashes PASS; Zwei-Nutzer-Offline-Sync und Rechteentzug offen. |
| 3.1 Persönliches Profil | Implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Authentifizierte GET-/PATCH-Profilroute, Benutzertrennung und secretfreie Mobile-UI vorhanden; manueller Geräte-/Datenschutznachweis offen. |
| 3.2 Persönlicher Haushalt mit Konten/Buchungen/Sparzielen | Implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Mobile SQLite-Funktionen und Rechen-/Datenbanktests; vollständiger manueller Praxistest fehlt. |
| 3.3 Partnereinladung mit Zustimmung | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Backend-Mitgliedschafts-/Einladungslogik getestet; vollständige mobile Einladung und Zustimmungsfluss nicht abgenommen. |
| 3.4 Gemeinsamer Haushalt | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Shared-Finance-Backend und UI-Testseite vorhanden; echte Zwei-Personen-UI-Abnahme offen. |
| 3.5 Private, freigegebene und gemeinsame Konten | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Rollen-/Redaktionsregeln getestet; vollständige Kontenfreigabe-UI fehlt. |
| 3.6 Kostenaufteilung 50/50, Prozent und individuelle Beträge | Implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Centgenaue Backend-Regeln und lokaler Planungsrechner decken Gleichteilung, Prozent und individuelle Centbeträge ab; manuelle UI-Abnahme offen. |
| 3.7 Zahlende Person und wirtschaftlicher Anteil | Implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Backend-Summary nach Zahler und lokaler Ausgleichsrechner sind verbunden; vollständiger Zwei-Nutzer-End-to-End-Nachweis offen. |
| 3.8 Vermeidung doppelter gemeinsamer Ausgaben | Implementiert | PASS | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Shared-Finance- und Idempotenztests; manueller Mehrgeräte-Nachweis fehlt. |
| 3.9 Optionaler Kostenausgleich | Implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Read-only Ausgleichsrechner für 50/50, Prozent und individuelle Beträge; kein Zahlungsfluss und keine automatische Kontenänderung. |
| 3.10 Haushaltswechsel und Trennung | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Mapping-/Cleanup-Sicherheitsmodule vorhanden; vollständige UI- und Rechteentzug-Abnahme offen. |
| 4.1 Einnahmen | Implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Mobile/PWA-Buchungslogik und Tests; kein vollständiger manueller Geräteabnahmelauf. |
| 4.2 Fixkosten, Abonnements und Kredite | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Monatliche Fixkosten, Abos und Kreditfelder vorhanden; vollständige Kategorien- und Planlogik offen. |
| 4.3 Quartals-/Jahreskosten und Monatsrücklagen | Implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Persistierte Planintervalle monatlich/quartalsweise/jährlich, Jahreszuschläge und Monatsrücklagen in Datenbank, UI und Pure-Rule-Tests ergänzt. |
| 4.4 Variable Budgets | Implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Centgenaue Budget- und Auswertungsregeln; vollständiger UI-Praxistest offen. |
| 4.5 Persönliche und gemeinsame Planung | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Lokaler gemeinsamer Plan und Backend-Shared-Finance vorhanden; echte Synchronisierung offen. |
| 4.6 Frei verfügbares Geld, Plan/Ist-Trennung | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | PWA-/Berechnungslogik und Tests; mobile Darstellung und vollständige Wiederkehrkosten offen. |
| 4.7 Sparziele und Rücklagen | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Sparziele, Einzahlungen und idempotente Transfers vorhanden; Zieltermine/gemeinsame Abnahme offen. |
| 4.8 Haustierplanung | Implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Persistierte Haustiere, wiederkehrende Kosten, Zusammenfassung und Löschaktion in lokaler Planung; echte Geräteabnahme offen. |
| 4.9 Zukunftsrechner | Implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Persistierte Szenarien und deterministische Monatsprognose in UI und Tests; produktnahe Abnahme offen. |
| 4.10 Monatsauswertungen und Trends | Implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Deterministische Monats-/Trendzusammenfassung in Planung und Tests; vollständige fachliche Auswertung sowie Praxisabnahme offen. |
| 5.1 Beleg- und Dokumentenarchiv | Implementiert | PASS | NOT_RUN | PASS | NOT_RUN | Nein | Zwei synthetische Dokumente nach Restore sichtbar; Browser-Realtest fehlt. |
| 5.2 Foto-/PDF-Erfassung | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Expo-Picker/Kamera/PDF-Pfade vorhanden; echte Kamera-/Picker-Bedienung nicht ausgeführt. |
| 5.3 Dokumentmetadaten | Teilweise implementiert | PASS | NOT_RUN | PASS | NOT_RUN | Nein | Name, MIME, Typ, Haushalt, Pfad, Datum und optionale Buchung; vollständige Betrags-/Kategorie-Metadaten fehlen. |
| 5.4 Suche und Filter | Implementiert | PASS | Teilweise (PWA) | Teilweise | NOT_RUN | Nein | Mobiles Buchungsjournal mit Suche nach Beschreibung, Geschäft und Kategorie sowie Typfilter; zusätzlich lokale Dokumentensuche nach Text, Typ, Datum und Verknüpfung; manuelle Plattformabnahme offen. |
| 5.5 Unabhängiges Archiv ohne Buchung | Implementiert | PASS | Teilweise | PASS | NOT_RUN | Nein | Lokales Dokument kann ohne Buchung gespeichert und wiederhergestellt werden; echter Browser fehlt. |
| 5.6 Aufbewahrung und Quarantäne | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Fail-closed-Retention-/Quarantänemodule getestet, noch nicht als vollständige UI-/Sync-Funktion integriert. |
| 5.7 Bestätigung vor Löschung | Implementiert | PASS | Teilweise | NOT_RUN | NOT_RUN | Nein | Explizite UI-Bestätigung und sichere Löschgates; keine automatische Löschung. |
| 5.8 Löschung und Backup-Aufbewahrung | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Regeln und Prüfmodule vorhanden; Cloud-Löschwirkung/Retention-End-to-End offen. |
| 5.9 Texterkennung | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN | NOT_RUN | Nein | OCR-Entwurf/Bestätigungslogik vorhanden; keine mobile OCR-Engine oder UI-Abnahme. |
| 5.10 Spracheingabe | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Sprachintentionen und Bestätigungsregeln vorhanden; keine native Speech-to-Text-Anbindung. |
| 6. Navigation und Kernbedienung | Teilweise implementiert | PASS | NOT_RUN (manuell) | PASS (Cloud-Fluss) | NOT_RUN | Nein | Navigation und Cloud-UI im AVD bedient; vollständige App-Praxisabnahme offen. |
| 6. Barrierearme Bedienung und Fehlermeldungen | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Rollen/Labels und verständliche Meldungen teilweise vorhanden; kein Accessibility-Audit. |
| 6. Plattform- und Abbruchtests | Teilweise implementiert | PASS | NOT_RUN | PASS (Prozessneustart) | NOT_RUN | Nein | Android-Prozesswechsel und Restore geprüft; Browser/iOS/echte Geräte/Unterbrechungen offen. |
| 7. Sicherheits- und Datenschutzabnahme | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Security-/Secret-/Dependency-Checks PASS; keine produktive Datenschutz- oder externe Auditfreigabe. |
| 7. Betriebsumgebungen, Monitoring und Restore-Betrieb | Nicht implementiert | Teilweise | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Produktivbetrieb und Monitoring bleiben bewusst nicht eingerichtet. |
| 7. Migration und Veröffentlichung | Nicht implementiert | Nein | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Ausdrücklich außerhalb der aktuellen Freigabe: Migration, Deployment, Store-Veröffentlichung. |

## Zusammenfassung

- **Automatisierter Ist-Lauf dieses Folgearbeitsstands:** Root CJS 596/596, Root ESM 12/12, Mobile CJS 20/20, Mobile ESM 261/261, Backend 74/74 und zusätzlicher Cloud-UI-Gate 2/2 PASS. Das sind 965 explizit gezählte Tests; die historische 966-Zählung verwendete einen abweichenden Collector. Die erneut ausgeführten Backend-/Mobile-Audits melden jeweils 0 vulnerabilities; Expo Doctor besteht mit 20/20. Die neuen Dateien sind dependency-frei.
- **Echter isolierter Android-Nachweis:** Zwei AVDs; der zweite wurde vor dem Restore mit `pm clear` frisch installiert. Authentifizierter Upload/Download über den Test-Backend-Transport, Vorschau, ausdrückliche Bestätigung, Prozessneustart, zwei Dateien und SHA-256-Bytevergleich PASS.
- **Nicht abnahmebereit:** manuelle Browser-/Android-Abnahme der neuen Bereiche, reale iOS-/Android-Geräte, vollständige Zwei-Nutzer-Synchronisierung, native OCR-/Speech-to-Text-Abnahme und produktive Betriebsfreigaben. Die Design-/UX-Folgephase ist verbindlich vorbereitet, aber noch nicht gestartet.
## Aktuelle Korrekturbewertung 28.11.2026

Dieser Nachtrag ueberstimmt die historischen Summen und Einzelbewertungen weiter oben, sobald sie abweichen. Der reproduzierbare aktuelle Lauf ist: Root CJS 602/602, Root ESM 12/12, Mobile CJS 20/20, Mobile ESM 264/264, Backend 77/77; Gesamt 975/975 PASS. Webexport und Android-Debug-Build sind PASS.

| Anforderung | Aktueller Status | Automatisiert | Browser | Android-AVD | Reales Geraet | Abnahmebereit | Nachweis / verbleibende Luecke |
|---|---|---|---|---|---|---|---|
| 2.2 Sichere Anmeldung und Sitzungen | Teilweise implementiert | PASS | NOT_RUN | PASS synthetisch | NOT_RUN | Nein | Zwei getrennte test-only Sitzungen und Rollen praktisch bedient; produktnahe Sitzungspraxis offen. |
| 2.5 Synchronisierung und Idempotenz | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Backend-/Outbox- und Sichtbarkeitspfad geprueft; vollstaendiger Offline-Mehrgeraetelauf offen. |
| 2.6 Konfliktbehandlung | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Optimistic concurrency und Konfliktplaner automatisiert; konkurrierende UI-Abnahme offen. |
| 2.10 Zwei-Geraete-Sync und Rechte | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Owner/Member und gemeinsame Sichtbarkeit PASS; Rechteentzug, Offline-/Loeschlauf offen. |
| 3.3 Partnereinladung mit Zustimmung | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Backend-Einladung/Annahme getestet; vollstaendige UI-Einladung nicht praktisch abgenommen. |
| 3.4 Gemeinsamer Haushalt | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Zwei AVDs mit synthetischem Haushalt, Owner/Member und gemeinsamer Anzeige; stabiler UI-Schreibnachweis offen. |
| 3.5 Private/freigegebene/gemeinsame Konten | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Backend-Rechte, Versionierung und SharedAccountsPanel vorhanden; vollstaendige UI-Freigabe offen. |
| 4.2 Fixkosten, Abos und Kredite | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Lokale Planung/Loan-Details vorhanden; vollstaendige fachliche UI-Abnahme offen. |
| 4.5/4.6 Planung und Frei-verfuegbar | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Plan/Ist-Trennung und Ruecklagenanzeige vorhanden; praktische End-to-End-Abnahme offen. |
| 4.7 Sparziele und Ruecklagen | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Zieltermine und idempotente Einzahlungen implementiert/tested; manuelle UI-Abnahme offen. |
| 5.2 Foto/PDF-Erfassung | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Picker/Kamera/PDF-Pfade vorhanden; echter Pickerlauf nicht ausgefuehrt. |
| 5.3 Dokumentmetadaten | Implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Datum, Betrag, Kategorie, Gegenpartei, OCR-Status und SHA-256 werden gespeichert; praktische Importabnahme offen. |
| 5.9 Texterkennung | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Native ML-Kit verdrahtet/buildbar und bestaetigungspflichtig; echter Bildlauf fehlt. |
| 5.10 Spracheingabe | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | On-device Recognizer und Confirm-Gate buildbar; deutsches Offline-Modell im AVD fehlt. |
| 6 Kernbedienung/Barrierearmut | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Navigation, Labels und Fehlermeldungen geprueft; kein vollstaendiger Accessibility-/Browseraudit. |
| 7 Betriebsbereitschaft | Nicht implementiert | Teilweise | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Monitoring, produktiver Betrieb, Migration und Release bleiben ausserhalb der Freigabe. |

**PASS:** Code-/Regressions- und Buildnachweise.

**PARTIAL:** Fachlich implementierte, aber noch nicht plattform- oder UI-vollstaendig abgenommene Bereiche.

**BLOCKED:** Browser-Realbedienung mangels separater autorisierter Browserinstanz/Playwright-Laufzeit.

**NOT_RUN:** iOS/echte Geraete, echte OCR/Spracheingabe, Picker-Realbetrieb und produktive Aktivierung.

## Aktuelle Evidenzkorrektur 29.11.2026

Dieser Nachtrag überschreibt für die genannten Nachweise die älteren Einträge weiter oben. Nicht genannte Anforderungen behalten ihren bisherigen Status. Die vollständige Ausführung ist in `docs/PRAKTISCHE-ABNAHME-2026-11-29.md` beschrieben.

| Phase / Anforderung | Implementierungsstatus | Automatisiert getestet | Im Browser getestet | Im Android-Emulator getestet | Auf realem Gerät getestet | Abnahmebereit | Aktueller Nachweis / offene Lücke |
|---|---|---|---|---|---|---|---|
| 4.1 Einnahmen und Buchungen | Implementiert | PASS | PASS (isolierte Edge-Instanz) | Teilweise | NOT_RUN | Nein | Synthetische Buchung und Persistenz praktisch geprüft; vollständige native Finanzabnahme offen. |
| 4.2 Fixkosten, Abonnements und Kredite | Teilweise implementiert | PASS | Teilweise | Teilweise | NOT_RUN | Nein | Fixkosten und Jahresplan im Browser praktisch geprüft; vollständige Kredit-/Plan-Ist-Abnahme offen. |
| 4.3 Quartals-/Jahreskosten und Monatsrücklagen | Implementiert | PASS | PASS (Jahresplan) | Teilweise | NOT_RUN | Nein | Jahresintervall und Fälligkeitsdaten praktisch geprüft; native Monatsrücklagenabnahme offen. |
| 4.4 Variable Budgets | Implementiert | PASS | PASS (Budgetfeld) | Teilweise | NOT_RUN | Nein | Synthetische Budgetänderung und Persistenz praktisch geprüft. |
| 4.7 Sparziele und Rücklagen | Teilweise implementiert | PASS | PASS (Zieltermin und Bestätigung) | Teilweise | NOT_RUN | Nein | Zieltermin und lokale Anzeige praktisch geprüft; gemeinsame Synchronisierung offen. |
| 5.1 Beleg- und Dokumentenarchiv | Implementiert | PASS | PASS (lokaler Import) | PASS | NOT_RUN | Nein | PDF und PNG über echten Android-Picker gespeichert und byte-/hashgleich verifiziert; Browserarchiv ohne produktiven Backendbetrieb. |
| 5.2 Foto-/PDF-Erfassung | Teilweise implementiert | PASS | PASS (synthetische Dateien) | PASS (PDF/PNG-Picker) | NOT_RUN | Nein | Picker- und lokale Speicherpfade PASS; Kamerahardware und vollständige Geräteabnahme offen. |
| 5.3 Dokumentmetadaten | Implementiert | PASS | Teilweise | PASS | NOT_RUN | Nein | Typ, Datum, Betrag, Kategorie, Gegenpartei, OCR-Status und tatsächliche Datei-Hashwerte praktisch geprüft. |
| 5.9 Texterkennung | Implementiert | PASS | NOT_RUN | PASS | NOT_RUN | Nein | Native ML-Kit-OCR erkannte synthetische Angaben; Übernahme erfolgte erst nach ausdrücklicher Bestätigung. |
| 5.10 Spracheingabe | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Deutsches Offline-Modell installiert, On-Device-Recognizer gestartet/beendet; echte Audio-Transkription mangels Audioquelle NOT_RUN. |
| 6.1 Navigation und Kernbedienung | Teilweise implementiert | PASS | PASS (isolierte Edge-Instanz) | PASS (Picker/OCR-Dokumentpfad) | NOT_RUN | Nein | Relevante Browser- und Android-Flows bedient; vollständiger Accessibility-/Praxisrundgang offen. |
| 2.1 Neon-Schema und Verifikationsfunktionen | Implementiert | PASS | NOT_RUN | PASS (MCP-Read-only/isolierter Nachweis) | NOT_RUN | Nein | Rollen-, Funktions-, Trigger- und Zustandsabfrage sowie aktueller direkter verschlüsselter Upload-/Restore-E2E PASS; keine automatische Löschung. |
| 2.10 Zwei-Geräte-Sync und Rechte | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Zwei AVDs online und frühere Restore-Nachweise vorhanden; vollständiger konkurrierender Offline-/Lösch-/Rechteentzug-UI-Lauf bleibt offen. |

### Aktuelle zusammengefasste Gates

- **PASS:** 976/976 Regression, Browser 2/2, Android PDF-/PNG-Import und OCR-Bestätigung, SHA-256-/Bytevergleich, direkter Neon-E2E, Neon-SQL-Read-only-Prüfung, npm Audit 0, Expo Doctor 20/20.
- **FAIL:** kein Fehler im aktuellen Lauf.
- **BLOCKED:** vollständiger Zwei-Nutzer-Offline-/Konflikt-/Lösch-/Rechteentzug-UI-Lauf sowie reale iOS-Abnahme wegen fehlender externer Plattformnachweise.
- **NOT_RUN:** echte Sprachaufnahme, Kamerahardware, reale Geräte, iOS, vollständiger Zwei-Nutzer-Offline-/Konflikt-/Lösch-/Rechteentzug-UI-Lauf und produktiver Betrieb.

## Aktueller Evidenznachtrag – Zwei-Nutzer-Praxis, Screenshot-Galerie und UX-Vorbereitung – 29.11.2026

Dieser Nachtrag ist für die genannten Anforderungen maßgeblich. Er ersetzt keine fehlenden Geräte-, iOS- oder Produktivnachweise und markiert keinen API-Nachweis automatisch als vollständige UI-Abnahme.

| Phase / Anforderung | Implementierungsstatus | Automatisiert getestet | Im Browser getestet | Im Android-Emulator getestet | Auf realem Gerät getestet | Abnahmebereit | Aktueller Nachweis / offene Lücke |
|---|---|---|---|---|---|---|---|
| 2.2 Anmeldung und Sitzungen | Teilweise implementiert | PASS | PASS (isolierte Vorschau) | PASS (zwei synthetische Sitzungen) | NOT_RUN | Nein | Zwei getrennte test-only Bearer-Sitzungen wurden auf zwei AVDs verwendet; produktnahe Authentifizierung bleibt separat offen. |
| 2.4 Offline-Outbox | Implementiert | PASS | NOT_RUN | PASS (Offline-Erfassung und Wiederverbindung) | NOT_RUN | Nein | Serverstopp führte zu einer lokalen vorgemerkten Buchung; nach Wiederverbindung wurde sie genau einmal übertragen. |
| 2.5 Synchronisierung und Idempotenz | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Frischer Backend-Lauf 11/11 PASS inklusive Idempotenz; echter Zwei-AVD-End-to-End-Sync aller Domänen ist noch nicht vollständig bedient. |
| 2.6 Konfliktbehandlung | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN (UI) | NOT_RUN | Nein | Stale-Update wird im frischen synthetischen Backend-Lauf mit 409 abgewiesen; konkurrierende Eingabe über zwei UI-Geräte bleibt NOT_RUN. |
| 2.8 Löschsynchronisierung | Implementiert | PASS | NOT_RUN | NOT_RUN (UI) | NOT_RUN | Nein | Bestätigte synthetische Löschung und Sichtbarkeitstrennung im 11/11-Lauf PASS; keine automatische Löschung und kein vollständiger UI-Löschlauf. |
| 2.10 Zwei-Geräte-Sync und Rechte | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Einladung/Annahme, gemeinsame Ansicht sowie Offline-Wiederverbindung praktisch bedient; Konflikt, Rechteentzug und Trennung sind zusätzlich automatisiert, nicht vollständig als UI-Sequenz. |
| 3.3 Partnereinladung mit Zustimmung | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Einladung wurde auf AVD 1 erstellt und im Posteingang von AVD 2 angenommen; erneute Einladung, Rechteentzug und Haushaltstrennung sind im API-Test PASS. |
| 3.4 Gemeinsamer Haushalt | Teilweise implementiert | PASS | PASS (Vorschau) | Teilweise | NOT_RUN | Nein | Owner/Member, gemeinsame Buchung und freigegebene Zusammenfassung sichtbar; vollständige Fachabnahme sämtlicher Haushaltswechsel bleibt offen. |
| 3.5 Private, freigegebene und gemeinsame Konten | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Privates Konto, bewusste Freigabe und Rücknahme sind im 11/11-Lauf PASS; die vollständige native Kontenfreigabe-UI ist nicht komplett abgenommen. |
| 3.6/3.7 Kostenaufteilung und Zahler | Implementiert | PASS | Teilweise | Teilweise | NOT_RUN | Nein | 60/40-Aufteilung, Zahler und Centziele wurden synthetisch geprüft; die mobile Anzeige verwendet nun Mitgliedslabels statt technischer IDs. |
| 3.10 Haushaltswechsel und Trennung | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN (vollständige UI) | NOT_RUN | Nein | Eigentumsübertragung, Rückgabe, Austritt und erneute Einladung im 11/11-Lauf PASS; vollständiger sichtbarer UI-Nachweis fehlt. |
| 4.6 Frei verfügbares Geld und Plan/Ist | Teilweise implementiert | PASS | PASS | Teilweise | NOT_RUN | Nein | Browser-Planung und Android-Planungsansicht geprüft; ein vollständig befüllter Android-Plan-/Ist-Datensatz ist noch nicht praktisch dokumentiert. |
| 5.9 Texterkennung | Implementiert | PASS | PASS (Vorschau) | PASS | NOT_RUN | Nein | Native OCR und ausdrückliche Übernahmebestätigung bestehen; Kamerahardware bleibt offen. |
| 5.10 Spracheingabe | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Offline-Recognizer startet; echte deutsche Audio-Transkription bleibt mangels sicherer Audioquelle NOT_RUN. |
| 6.1 Navigation und Kernbedienung | Teilweise implementiert | PASS | PASS | PASS (belegte Teilflüsse) | NOT_RUN | Nein | Zwei-AVD-Einladung, gemeinsamer Haushalt, Offline-Wiederanlauf, Planung und Dokument-/OCR-Pfade bedient; kein vollständiger Accessibility-Rundgang. |
| Design-/UX-Vorbereitung | Implementiert | PASS (Manifest) | PASS (20 Aufnahmen) | PASS (2 Aufnahmen) | NOT_RUN | Nein | `docs/ui-screenshots/index.html` enthält 22 echte Aufnahmen; UX-Befund steht in `docs/UI-UX-PRUEFBERICHT-2026-11-29.md`. Dunkelmodus ist im aktuellen Browser-Demo nicht vorhanden. |

### Aktuelle Gates

- **PASS:** 976/976 Gesamtregression, 11/11 frischer synthetischer Zwei-Nutzer-Backend-Lauf, Browser 2/2, Screenshot-Galerie 22 Aufnahmen, npm Audit 0; bestehende Neon-E2E-/SQL-/Android-OCR-/Dateihash-Nachweise bleiben gültig.
- **FAIL:** kein Fehler im aktuellen Lauf.
- **BLOCKED:** keine unabhängige lokale Codeaufgabe; reale iOS-Ausführung ist unter Windows ohne Apple-Toolchain technisch nicht verfügbar.
- **NOT_RUN:** vollständige Zwei-Nutzer-UI-Sequenz für Konflikt/Löschung/Rechteentzug/Haushaltstrennung, echte Audioaufnahme, Kamerahardware, Dunkelmodus und reale Geräte.

## Nachtrag 29.11.2026 – Plan/Ist-Abgleich und UX-Bestandsaufnahme

| Anforderung | Implementierung | Automatisiert | Browser | Android-AVD | Abnahmebereit | Nachweis / Restgate |
|---|---|---|---|---|---|---|
| Fixkosten nicht doppelt als Ist und Plan zählen | Implementiert | PASS (8/8 neue Fachtests, 979/979 Gesamtregression) | PASS (synthetischer Plan/Ist-Nachweis) | Teilweise (Planungsansicht aufgenommen) | Nein | `reconcileRecurringPlanActuals` ordnet nur bei eindeutiger ID oder Name/Betrag zu; mehrdeutige Fälle bleiben als Hinweis sichtbar. Vollständige UI-Fachabnahme steht noch aus. |
| Plan-, Ist- und verfügbarer Betrag | Implementiert | PASS | PASS | Teilweise | Nein | Plan und Ist bleiben getrennt; die Android-Aufnahme belegt die Ansicht, nicht alle fachlichen Szenarien. |
| Deutschsprachige UI und Formatierung | Implementiert | PASS | PASS | PASS für die neu aufgenommenen Ansichten | Nein | Mojibake in den geprüften Mobile-/Backend-Quellen bereinigt. Bereits gespeicherte alte synthetische Demo-Bezeichnungen wurden aus Sicherheitsgründen nicht gelöscht und bleiben ein dokumentierter Altbestand. |
| Zwei-AVD-Einladung und gemeinsame Sichtbarkeit | Teilweise implementiert | PASS (isoliert) | PASS | PASS für die bedienten Teilflüsse | Nein | Einladung/Annahme, gemeinsame Buchung, Kontenfreigabe und bestätigte Löschung wurden praktisch bedient. |
| Zwei-AVD-Konflikt, Rechteentzug und Haushaltstrennung | Teilweise implementiert | PASS (Backend) | NOT_RUN | BLOCKED / NOT_RUN | Nein | Backend-Vertrag ist abgedeckt; durchgängige UI-Abnahme aller Sequenzen fehlt. Ein Lauf gegen den persistenten UI-Server war wegen Altbestand nicht isoliert und wurde verworfen. |
| Wiederholbarer Zwei-Nutzer-Lauf | Implementiert | PASS (11/11) | NOT_RUN | NOT_RUN | Ja für Backend-Test | `scripts/run-two-user-isolated-test.cjs` startet einen Loopback-Testserver mit In-Memory-Datenbank und übergibt keine Cloud-Secrets. |
| Design-/UX-Vorbereitung | Implementiert | PASS (Galerie-/Manifestprüfung) | PASS (20) | PASS (7) | Nein | `docs/DESIGN-UX-KONZEPT-2026-11-29.md`, `docs/UI-UX-PRUEFBERICHT-2026-11-29.md`, Galerie mit 27 realen Aufnahmen. Dunkelmodus/iOS bleiben offen. |

### Aktueller Nachweisstatus

### Aktueller Nachtrag 30.11.2026 – Finanzkontext und persönliche Startseite

| Anforderung | Implementierungsstatus | Automatisiert getestet | Browser | Android-Emulator | Abnahmebereit | Nachweis / offene Lücke |
|---|---|---|---|---|---|---|
| Private/gemeinsame Finanzfilterung und getrennte Kennzahlen | Teilweise implementiert | PASS (3 Fachfälle) | Teilweise | PASS für private synthetische Startseite | Nein | `mobile/src/financeContext.mjs` trennt Konten, Buchungen, Pläne und Rücklagen; die vollständige gemeinsame UI-Projektion über alle Unterbereiche bleibt offen. |
| Fixkosten ohne Doppelzählung und Intervalle | Implementiert | PASS (17/17 gezielte Fachtests) | PASS (Webexport) | PASS (echte synthetische Kennzahlen sichtbar) | Nein | Bestehende `reconcileRecurringPlanActuals`-Logik wird verwendet; monatlich, vierteljährlich und jährlich werden getrennt behandelt. |
| Persönliche Startseiten je Haushaltsmitglied | Implementiert | PASS (Migrations-/Scope-Tests) | Teilweise | Teilweise | Nein | `household_module_preferences(household_id,user_key,module_key)` erhält Altbestände und wird in Cloud-Snapshot/Restore aufgenommen. Gerätewechsel-/Restore-UI bleibt offen. |
| Realistische synthetische Mehrmonatsdaten | Implementiert | PASS (Seeder-Syntax und Regression) | NOT_RUN | PASS (sichtbare echte Werte) | Nein | `ensureSyntheticMultiMonthHousehold()` erzeugt sechs Monate, zwei synthetische Personen, Konten, Fixkosten, Kredit, Haustier, Budgets, Sparziel und Szenario. Dokumentdatei-Import bleibt separat. |

- **PASS:** Android-Screenshot `product-app-android-multimonth-finance.png` zeigt ausschließlich synthetische Daten und getrennte Werte für Kontostand, verfügbares Kontogeld, offene Zahlungen und Rücklagen.
- **PASS:** `emulator-5556` wurde ohne Datenlöschung durch Auswahl von „Wait“, lokalen Metro-Reverse und App-Neustart wieder in einen funktionsfähigen App-Zustand gebracht.
- **OFFEN:** Die vollständige Zwei-Nutzer-UI-Sequenz benötigt weiterhin den test-only Loopback-Transport und sichtbare Bediennachweise für alle acht Szenarien.

### Aktueller Nachtrag 30.11.2026

- **PASS:** Weitere echte Unterpanels verwenden den ThemeProvider; gemeinsamer Finanzbereich und Dunkelmodus-Auswahlkontraste wurden praktisch geprüft.

- **PASS:** Die echte Expo-/React-Native-App startet im Browser mit SQLite-WASM/Worker und im Android-AVD. Die Nachweise liegen in `docs/ui-screenshots/product-app-*.png`; sie enthalten ausschließlich synthetische Zustände.
- **PASS:** Responsive Shell mit Desktop-Seitenleiste und beschrifteter Smartphone-Navigation; ThemeProvider mit Hell/Dunkel/System, vier Akzentfarben und plattformgerechtem Einstellungsadapter.
- **PASS:** `node scripts/run-full-regression.cjs` **991/991**, Expo-Webexport PASS, Android-Debug-Build/Installation PASS, npm-Audit **0 vulnerabilities**, Secret-Scan PASS.
- **OFFEN:** Expo-HTML-Root liefert COOP/COEP im verwendeten Dev-Server nicht weiter, obwohl Metro-Bundles die Header enthalten. Vollständige Unterpanel-Tokenisierung, durchgängiger Finanzkontext und Zwei-AVD-UI-Abnahme bleiben Folgepakete; iOS bleibt unter Windows `NOT_RUN`.

## Aktueller Nachtrag 29.11.2026 – isolierte UI-Szenarien und gerenderte Designvarianten

Dieser Nachtrag aktualisiert nur die ausdrücklich genannten Nachweise. Historische Bewertungen bleiben als Verlauf erhalten.

| Anforderung | Implementierungsstatus | Automatisiert getestet | Im Browser getestet | Im Android-Emulator getestet | Auf realem Gerät getestet | Abnahmebereit | Nachweis / offene Lücke |
|---|---|---|---|---|---|---|---|
| Stabile mobile Accessibility-IDs und kurze UI-Szenarien | Implementiert | PASS (3/3) | NOT_RUN | Teilweise | NOT_RUN | Nein | `scripts/android-ui-scenarios.json`; App, Haushalt, Konten, Finanzen, Planung, Cloud und Spracheingabe verwenden deterministische Präfixe. |
| Zwei-AVD-Konflikt, Rechteentzug und Haushaltstrennung | Teilweise implementiert | PASS (Backend 11/11) | NOT_RUN | BLOCKED / NOT_RUN | NOT_RUN | Nein | Die lange instabile Sequenz wurde in acht isolierte Szenarien zerlegt; vollständige Bedienausführung auf beiden AVDs fehlt weiterhin. |
| Designprototypen A/B/C | Implementiert | PASS (6 Artefakte + Interaktionslauf) | PASS (isoliertes Edge-Profil) | NOT_RUN | NOT_RUN | Nein | `docs/design-preview/`, sechs PNGs und Galerie; keine Änderung der bestehenden App, endgültige Richtung noch offen. |
| Alternative Navigation Start–Finanzen–Erfassen–Planung–Mehr | Implementiert | PASS | PASS (Vorschau) | NOT_RUN | NOT_RUN | Nein | In der isolierten Vorschau mit stabilen `data-testid`-IDs bedienbar; Produktnavigation bleibt unverändert bis zur Designentscheidung. |

### Aktueller Nachweisstatus

- **PASS:** 985/985 Gesamtregression, 8/8 neue Planungsfachtests, isolierter Zwei-Nutzer-Lauf 11/11, Browser-Praxistest 2/2, sechs neue Designaufnahmen, npm Audit 0; Backend-Textmeldungen enthalten wieder korrekte deutsche Umlaute.
- **PASS:** Der einmalige Backend-Starttimeout in `shared-finance-http.test.js` wurde auf einen dynamischen freien Loopback-Port und eine robuste Health-Wartezeit zurückgeführt. Zwei direkte Wiederholungsläufe und der anschließende Gesamtcollector bestehen.
- **FAIL (diagnostisch, behoben):** Ein direkter Lauf ohne isolierte Datenbank gegen den bereits für die AVDs verwendeten Server lieferte vier Altbestandsfehler. Der Runner verlangt jetzt eine explizite Testbasis; der neue Wrapper verhindert diese Verfälschung und besteht 11/11.
- **BLOCKED:** vollständige Zwei-AVD-UI-Sequenz für Konflikt, Rechteentzug und Haushaltstrennung ist noch nicht reproduzierbar abgeschlossen; eine frühere Bedienung lief in eine abgelaufene synthetische Sitzung. Das ist kein Nachweis gegen den Backend-Vertrag.
- **NOT_RUN:** echte deutsche Audioaufnahme/Transkription, Kamerahardware, Dunkelmodus, iOS/Apple-Hardware und reale Geräte.

## Aktueller Nachtrag – responsive Designrevision und echter Zwei-AVD-Teilnachweis – 29.11.2026

Dieser Nachtrag ergänzt den vorherigen Verlauf. Historische BLOCKED-/NOT_RUN-Angaben bleiben unverändert; für den aktuellen Stand gilt dieser Abschnitt.

| Anforderung | Implementierungsstatus | Automatisiert getestet | Browser | Android-Emulator | Abnahmebereit | Nachweis / offene Lücke |
|---|---|---|---|---|---|---|
| Responsive Designprototypen A/B/C | Implementiert | PASS (Manifest-/Interaktionstests) | PASS (12/12 Edge-Aufnahmen) | NOT_RUN | Nein | `docs/design-preview/`; je Variante Smartphone/Desktop in Hell/Dunkel, `390×844` und `1440×1000`, Breakpoint-/Overflow-/Navigation-/Touch-/Label-Prüfungen PASS. Keine Übertragung in die bestehende App. |
| Frei verfügbar, Kontostand, Fixkosten und Plan/Ist | Implementiert | PASS (synthetische Berechnung) | PASS (12/12 Aufnahmen) | Teilweise | Nein | `4.260,00 € - 1.034,90 € - 180,00 € = 3.045,10 €`; Ist-Ausgaben werden nicht erneut vom bereits aktuellen Kontostand abgezogen. |
| Zwei-AVD Owner-/Member-Sitzung | Teilweise implementiert | PASS (Backend 11/11) | NOT_RUN | PASS (zwei synthetische AVDs) | Nein | Owner auf `emulator-5554`, Member auf `emulator-5556`; beide Sitzungen, Datenaktualisierung und Member-Synchronisationsdialog wurden praktisch bedient. |
| Zwei-AVD Konflikt, Offline-Replay, Löschung, Rechteentzug und Haushaltstrennung | Teilweise implementiert | PASS (Backend 11/11) | NOT_RUN | NOT_RUN (UI) | Nein | Die vollständigen Folgeflüsse wurden im aktuellen Lauf nicht durchgängig bedient. Der Backend-Nachweis wird nicht als UI-Abnahme gewertet. |

### Aktueller Nachweisstatus

- **PASS:** responsive Design-Capture `12/12`, zwei echte synthetische AVD-Sitzungen (Owner/Member), Member-Datenaktualisierung und Synchronisationsdialog.
- **BLOCKED:** vollständiger Zwei-AVD-UI-Lauf für konkurrierende Änderungen, Offline-Replay, Löschsynchronisierung, Rechteentzug und Haushaltstrennung.
- **NOT_RUN:** iOS/Apple-Hardware, reale Geräte, echte Audioaufnahme, Kamerahardware und produktive Aktivierung.

## Aktueller Nachtrag – kombinierte Finanzvorschau über alle Bereiche – 29.11.2026

Dieser Nachtrag ergänzt den vorherigen Designnachweis. Die bestehende App wurde weiterhin nicht umfassend optisch übertragen; historische Status bleiben als Verlauf erhalten.

| Anforderung | Implementierungsstatus | Automatisiert getestet | Browser | Android-Emulator | Abnahmebereit | Nachweis / offene Lücke |
|---|---|---|---|---|---|---|
| Kombinierte Designrichtung A+B+C | Implementiert | PASS (3 Vorschautests + Interaktionslauf) | PASS (48/48 Edge-Aufnahmen) | NOT_RUN | Nein | `variant=final` verbindet Finanzzentrale, Euro-Analyse und Schnellaktionen. Der Capture umfasst alle Preview-Bereiche in Smartphone/Desktop und Hell/Dunkel. |
| Startseite, Finanzberechnung und Plan/Ist-Trennung | Implementiert | PASS | PASS | NOT_RUN | Nein | `4.260,00 € - 1.034,90 € - 180,00 € = 3.045,10 €` verfügbares Kontogeld; monatlicher Überschuss wird separat berechnet und erklärt. Bereits gebuchte Ist-Ausgaben werden nicht nochmals subtrahiert. |
| Startseitenmodule und Darstellung | Implementiert | PASS (Interaktion) | PASS | NOT_RUN | Nein | Akzentfarben, Hell/Dunkel/System, Drag-and-drop-/Auf-Ab-Reihenfolge und Ausblenden sind in `Mehr`/`Darstellung` bedienbar. |
| Vollständige Designvorschau der App-Bereiche | Implementiert | PASS (Capture-/Accessibility-Prüfung) | PASS | NOT_RUN | Nein | Finanzen, Erfassung, Planung, Mehr, Konten, Haushalt und Sicherheit/Einstellungen verwenden dasselbe Symbol-, Karten-, Farb- und Navigationssystem. |

### Aktueller Nachweisstatus

- **PASS:** kombinierte Vorschau `48/48`, responsive Viewport-/Overflow-/Touch-/Label-Prüfungen, interaktive Browserbedienung von Erfassung, Modulsteuerung, Darstellung und Akzentfarbe.
- **BLOCKED:** vollständiger Zwei-AVD-UI-Lauf für Konflikt, Offline-Replay, Löschung, Rechteentzug und Haushaltstrennung bleibt ein separates funktionales Gate.
- **NOT_RUN:** Übertragung des Designs in die bestehende App, iOS/Apple-Hardware, reale Geräte, echte Audioaufnahme, Kamerahardware und produktive Aktivierung.

### Aktueller Zwei-AVD-Ausführungsnachweis – 29.11.2026

- **PASS:** Owner-/Member-Teilfluss auf `emulator-5554` und `emulator-5556` mit lokalem Loopback-Testbackend: getrennte synthetische Anmeldung, Datenaktualisierung und bestätigter leerer Synchronisierungsdialog.
- **PASS:** `node scripts/run-two-user-isolated-test.cjs` mit `11/11`; die fachlichen Folgeflüsse bleiben zusätzlich durch den isolierten Backend-Lauf belegt.
- **BLOCKED / NOT_RUN (UI):** Vollständige native Konflikt-, Offline-Replay-, Lösch-, Rechteentzugs- und Haushaltstrennungssequenzen sind weiterhin kein abgeschlossener Gerätebeweis. Historische offene Status wurden nicht überschrieben.
-
## Aktueller Nachtrag 30.11.2026 – Produkt-Designsystem und Hauptnavigation

| Anforderung | Implementierungsstatus | Automatisiert getestet | Browser | Android-Emulator | Abnahmebereit | Nachweis / offene Lücke |
|---|---|---|---|---|---|---|
| Gemeinsames Designsystem in der echten App | Teilweise implementiert | PASS (3/3 Designsystemtests, 988/988 Gesamtregression) | Webexport PASS; Produktbedienung NOT_RUN/BLOCKED wegen Web-SQLite-Initialzustand | NOT_RUN (ADB-Dienst startet nicht) | Nein | `mobile/src/designSystem.mjs`, `mobile/App.js`, `docs/DESIGNSYSTEM.md`; vollständige Unterpanel-Übertragung und Produkt-Screenshot-Galerie fehlen noch. |
| Hauptnavigation Start–Finanzen–Erfassen–Planung–Mehr | Implementiert | PASS | NOT_RUN | NOT_RUN | Nein | Echte Shell verwendet die fünf Labels und mappt auf bestehende Seiten; produktiver Browser-/Android-Bediennachweis steht noch aus. |
| Hell/Dunkel/System und individuelle Akzentfarbe | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN | Nein | Vier Akzentfarben und geschützte lokale Präferenzen sind in der Shell vorhanden; vollständige Plattformabnahme fehlt. |
| Direkter Wechsel privat/gemeinsam | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN | Nein | Sichtbarer Bereichsschalter in `mobile/App.js`; vollständiger Zwei-AVD-Rechte-/Trennungsnachweis bleibt offen. |

### Aktueller Nachweisstatus

- **PASS:** 988/988 Gesamtregression, Expo-Webexport, 3/3 Designsystemtests, 6/6 gezielte Design-/Szenariotests und Mobile-Audit 0 vulnerabilities.
- **BLOCKED/NOT_RUN:** Produktiver Browserlauf wartet auf die Web-SQLite-Initialisierung; ADB konnte nicht starten; vollständiger Zwei-AVD-UI-Lauf und iOS bleiben offen.
- **NICHT GEÄNDERT:** Cloud-Default, Sicherheits-/Bestätigungspflichten, produktive Daten, Deployment, automatische Löschung und `main`-Branch.
-
### Aktueller Nachtrag 30.11.2026 – Zwei verbundene AVDs

- **PASS:** `emulator-5554` und `emulator-5556` wurden ohne Datenlöschung gestartet; der geprüfte Debug-APK ist auf beiden AVDs installiert.
- **PASS:** `node scripts/run-two-user-isolated-test.cjs` erreicht **11/11** im isolierten synthetischen Backend-Lauf.
- **NOT_RUN:** Der vollständige sichtbare native UI-Lauf für konkurrierende Änderungen, Offline-Replay, Löschsynchronisierung, Rechteentzug und Haushaltstrennung ist noch nicht abgeschlossen. Die Geräteverbindung und der API-Lauf werden nicht als UI-Abnahme gewertet.

### Aktueller Nachtrag 30.11.2026 – Finanzkontext und reale Produktaufnahmen

- **PASS:** `financeContext.mjs` filtert nach privatem bzw. gemeinsamem Scope, verwendet tatsächliche Fälligkeitsanker für wiederkehrende Pläne und trennt Kontostand, verfügbare Mittel, offene Zahlungen, Rücklagen sowie Ist-/Prognoseüberschuss.
- **PASS:** `household_module_preferences` ist benutzerbezogen (`household_id`, `user_key`, `module_key`) und wird in SQLite-Integration sowie Snapshot/Restore geprüft.
- **PASS:** Die echte Android-App wurde mit synthetischen Mehrmonatsdaten auf AVD 5554 und der isolierte zweite Testnutzer auf AVD 5556 geprüft. Galerie: `docs/ui-screenshots/actual-app-gallery-2026-11-30.html`.
- **PASS:** Regression **1000/1000**, Webexport, npm-Audit, Manifestprüfung, Diff-Check und Secret-Scan.
- **NOT_RUN:** Vollständige sichtbare Zwei-AVD-Sequenzen für Konflikt, Offline-Replay, Löschung, Rechteentzug und Haushaltstrennung; iOS unter Windows.
### Aktueller Nachtrag 30.11.2026 - Finanzkontext, persönliche Module und echte App

- **PASS:** `node scripts/run-full-regression.cjs` meldet **1000/1000 PASS** (609/609 Root CJS, 12/12 Root ESM, 20/20 Mobile CJS, 282/282 Mobile ESM, 77/77 Backend). Webexport, npm-Audit (0 vulnerabilities), Manifest-JSON, Diff- und Secret-Scan sind PASS.
- **PASS:** `mobile/src/financeContext.mjs` verwendet die bestehende Plan-/Ist-Abstimmung und begrenzt Monats-Istwerte auf den gewählten Monat. Die Fachtests decken private/gemeinsame Filterung, bezahlte Fixkosten ohne Doppelabzug und monatliche/vierteljährliche/jährliche Intervalle ab.
- **PASS:** `household_module_preferences` speichert pro `household_id,user_key,module_key`; Legacy-Werte werden nur für `local-device` migriert. SQLite-Integration prüft zwei getrennte Benutzerprofile sowie Reset; Snapshot/Restore enthält die neue Tabelle.
- **PASS:** Die echte App wurde mit dem synthetischen Mehrmonats-Seeder und einem synthetischen Dokumentfixture auf `emulator-5554` geprüft. Nachweis: `docs/ui-screenshots/product-app-android-multimonth-finance.png`.
- **PASS:** Beide AVDs `emulator-5554` und `emulator-5556` sind als `device` verbunden und zeigen `app.haushalt.planer/.MainActivity`. Die Wiederherstellung des zweiten AVDs erfolgte ohne Zurücksetzen oder Löschen von Emulator-/Datenbankdaten.
- **NOT_RUN:** Der vollständige sichtbare Zwei-AVD-UI-Nachweis für konkurrierende Änderungen, Konfliktlösung, Offline-Replay, Löschsynchronisierung, Rechteentzug und Haushaltstrennung ist weiterhin offen; der isolierte Backend-Lauf ersetzt diesen Nachweis nicht. iOS bleibt unter Windows NOT_RUN.

## Aktueller Nachtrag – Finanzkorrektur und echte Android-Galerie – 30.11.2026

| Anforderung | Status | Nachweis |
|---|---|---|
| Rücklagen-/Plan-Ist-Berechnung ohne Doppelabzug | PASS | `financeContext.mjs`, gezielte Fachtests 17/17; bezahlte fällige Kosten verbrauchen keine zukünftigen Rücklagen. |
| Tatsächliche Fälligkeitsanker | PASS | `first_due_on` in Berechnung, SQLite-Migration und Backup; fehlende Anker werden nicht stillschweigend einem Monat zugeordnet. |
| Echte Produktoberfläche | PASS | Android-Debug-Build auf beiden AVDs; Galerie mit geladenen synthetischen Ansichten für Start, Finanzen, Erfassen, Planung und Mehr. |
| Safe-Area-/App-Warnungen | TEILWEISE PASS | App-SafeArea-Warnung behoben; verbleibende Hinweise stammen aus Expo-/Gradle-Abhängigkeiten. |
| Vollständige Zwei-AVD-UI-Folgeflüsse | OFFEN | Konflikt, Offline-Replay, Löschsynchronisierung, Rechteentzug und Haushaltstrennung noch nicht als durchgängiger sichtbarer UI-Nachweis ausgeführt. |

Aktueller Gate-Stand: **1002/1002 Regression PASS**, Browser-Praxis **2/2 PASS**, Mobile-Audit **0 vulnerabilities**. iOS/Apple-Toolchain bleibt **NOT_RUN**.

## Aktueller Nachtrag – Produktoberfläche und Planung – 30.11.2026

| Anforderung | Status | Nachweis |
|---|---|---|
| Finanzhierarchie und Kontrast | PASS | Kontokarten nutzen dunkle Textbeträge auf hellen Flächen; Hero-Betrag bleibt auf Primärfläche kontrastreich. Vier Akzente und beide Modi sind durch den neuen Designsystemtest abgedeckt. |
| Kompakte Buchungserfassung | PASS | Echte Android-Aufnahme `actual-app-android-5554-current-entry.png`; Ausgabe/Einnahme, Privat/Gemeinsam, Betrag, Datum, Konto, Kategorie, Beschreibung und Belegoption sind in der App vorhanden. |
| Planung als Zusammenfassung | PASS | `PlanningPanel.js` zeigt gespeicherte Pläne zuerst und öffnet Kosten-, Haustier-, Szenario- und Ausgleichsformulare erst auf Anforderung. |
| Zeichencodierung und doppelte Haushaltschips | PASS | Zentrale Darstellungskorrektur in `ThemeText` sowie deduplizierte Haushaltschips; echte Aufnahme `actual-app-android-5554-current-synthetic.png`. |
| Vollständiger Zwei-AVD-UI-Nachweis | OFFEN | Beide AVDs sind verbunden; Fachlauf 11/11 PASS. Konflikt, Offline-Replay, Löschsynchronisierung, Rechteentzug und Haushaltstrennung bleiben als sichtbare native UI-Sequenzen offen. |

Aktueller Gate-Stand: **1003/1003 Regression PASS**, Browser-Praxis **2/2 PASS**, Zwei-Nutzer-Fachlauf **11/11 PASS**, Android-Build **PASS**. iOS bleibt **NOT_RUN**.

## Aktueller Nachtrag - Finanzkontext, native Verknuepfung und Zwei-AVD-Gate - 30.11.2026

- **PASS:** `node scripts/run-full-regression.cjs` meldet **1004/1004 PASS**; gezielte Finanz-/Planungstests: **14/14 PASS**; npm Audit: **0 vulnerabilities**; Secret-Scan und `git diff --check`: **PASS**.
- **PASS:** Private Berichte und Vergleichszeiträume werden nun zusaetzlich mit `ownerUserKey` gefiltert. Startseite, Finanzuebersicht und Planung erhalten denselben Finanzbereich; der Vergleich verwendet ein korrektes exklusives Tagesende.
- **PASS:** `react-native-svg` ist als echte Android-Abhaengigkeit registriert und im `MainApplication` explizit eingebunden, weil Expo-Autolinking das Modul in diesem SDK-Build nicht in `PackageList.java` aufgenommen hat. Debug-/Release-Build und APK-Installation wurden ohne Datenreset geprueft.
- **PASS:** Der neue nicht-destruktive Gate `node scripts/run-two-avd-native-ui.cjs` prueft beide AVDs, startet ausschliesslich die bestehende Activity und liest Fenster-/Accessibility-Zustand. Er loescht keine App-, Emulator- oder Datenbankdaten.
- **BLOCKED:** Der aktuelle Gate-Lauf erkennt auf `emulator-5554` und `emulator-5556` eine Android-System-/Launcher-ANR; deshalb sind alle acht nativen UI-Szenarien korrekt **BLOCKED** und nicht als bestanden bewertet. Prozess und Activity sind vorhanden, aber keine belastbare zugaengliche App-Oberflaeche.
- **NOT_RUN:** iOS/Apple-Toolchain und vollstaendige native Folgefluesse nach Wiederherstellung der AVD-Oberflaechen. Der isolierte Backend-Lauf 11/11 bleibt ein fachlicher Nachweis und ersetzt den UI-Nachweis nicht.

## Aktueller Nachtrag - nativer Runner v2 und Emulator-Diagnose - 30.11.2026

- **AKTUELLER BROWSER-NACHWEIS:** Der echte isolierte Browser-Transportlauf `node scripts/browser-two-user-ui-test.cjs` erreicht **8/8 PASS** mit zwei authentifizierten synthetischen Benutzern, frischem In-Memory-Backend je Szenario, echtem Offline-Replay, Konfliktstatus 409, Rechteentzug status 403, Loeschsynchronisierung und privater Datentrennung.
- **AKTUELLER GATE-STAND:** `node scripts/run-full-regression.cjs` erreicht **1007/1007 PASS**; Expo-Webexport, `expo-doctor` **20/20**, Secret-Scan, `git diff --check` und npm Audit **0 vulnerabilities** sind PASS.
- **REGRESSIONSSCHUTZ:** `scripts/browser-two-user-ui-test.test.cjs` prueft die Test- und Sicherheitsgrenzen. Die Test-CORS-Freigabe ist an `MOBILE_TWO_USER_UI_TEST=1`, Loopback und den synthetischen Header gebunden.
- **LOKALER START:** `scripts/start-local-app.ps1` und `docs/LOKALE-APP-START.md` stellen einen reproduzierbaren lokalen Startpunkt fuer die echte App bereit.
- **ABHAENGIGKEITEN:** Das Mobile-Lockfile verwendet `fast-xml-parser 5.12.1`; der autorisierte npm Audit meldet **0 vulnerabilities**. Ein CLI-Major-Upgrade wurde wegen des Breaking-Change-Risikos nicht vorgenommen.
- **OFFEN/BLOCKED:** Native Zwei-AVD-Folgefluesse und Android-zu-Browser-Kombinationen bleiben wegen des fehlenden stabilen zweiten AVD getrennt offen; der Browsernachweis wird nicht als Android-Nachweis angerechnet.

- **REGRESSION:** Nach dem Runner-Gate-Test umfasst `node scripts/run-full-regression.cjs` **1005/1005 PASS** (Root CJS 610, Root ESM 12, Mobile CJS 20, Mobile ESM 286, Backend 77).
- **PASS:** Der native Runner führt nun echte Accessibility-basierte Taps, Eingaben, Scrolls und native Bestätigungen aus. Unsichtbare/off-screen uiautomator-Knoten werden verworfen; ein Szenario erhält nur bei beobachteten Soll-Zuständen den Status PASS.
- **PASS:** Ein echter Dev-Client-Login auf `emulator-5560` wurde mit synthetischer Testperson 1 nach UI-Abmeldung und erneuter Anmeldung ausgeführt. `owner-session` meldet fünf von fünf geplanten Schritten PASS.
- **PASS:** Der Browser-Zwei-Kontext-Lauf bestätigt die private Datentrennung für zwei synthetische Benutzer. Die statische Browser-Fixture liefert keinen Transportnachweis für Konflikt, Offline-Replay, Löschung, Rechteentzug oder Trennung; diese fünf Szenarien bleiben NOT_RUN.
- **BLOCKED:** Ein zweites API-35-AVD konnte wegen des globalen Emulator-Feature-Flags-Locks und der Host-Ressourcenlage nicht parallel responsiv gestartet werden. Der vollständige native Zwei-AVD-Nachweis bleibt offen; es erfolgte keine Datenlöschung.
- **SICHERHEIT:** Mobile-NPM-Audit mit `--audit-level=high` erfolgreich; sieben transitive Low-Severity-Hinweise der Expo/React-Native-CLI bleiben für ein separates kompatibles Toolchain-Upgrade offen. Kein automatisches Audit-Fix und keine produktive Aktivierung.
## Aktueller Nachtrag 01.12.2026 – unabhängige Qualitätsprüfung

- **PASS:** Der aktuelle zentrale Lauf inklusive des visuellen Tests besteht mit `node scripts/run-full-regression.cjs` in **1010/1010** (Root CJS 615, Root ESM 12, Mobile CJS 20, Mobile ESM 286, Backend 77).
- **PASS:** Die lokale Browser-Praxisprüfung wurde mit dem vorhandenen isolierten Playwright-Runner wiederholt: **2/2 PASS**. Geprüft wurden Browser-Vorschau sowie die öffentliche synthetische Demo mit Navigation, Buchungen, Fixkosten, Jahresplan, Budget, Sparziel, Foto-/PDF-Vorschau und Bestätigungszuständen.
- **PASS:** `scripts/check-pwa.cjs` und die Android-Szenario-Prüfung mit **4/4** bestehen.
- **PASS:** Ein neuer visueller Regressionstest prüft Manifest-Vollständigkeit, Pfadsicherheit, PNG-Integrität, feste Desktop-/Smartphone-Viewports und SHA-256-Baselines für vier aktuelle Produktaufnahmen. Der gezielte Lauf besteht mit **2/2 PASS**; durch die Dateinamenskonvention wird er auch vom zentralen CJS-Collector erfasst.
- **PASS:** `npm audit --prefix mobile --audit-level=high` und `--omit=dev` melden nach dem gezielten `cross-spawn`-Override auf `7.1.2` jeweils **0 vulnerabilities**. `npx expo-doctor` besteht mit **20/20**, der Expo-Webexport ist **PASS**.
- **BLOCKED/NOT_RUN:** Vollständiger sichtbarer Zwei-AVD-Nachweis der negativen Mehrbenutzerszenarien bleibt offen, bis ein zweites AVD stabil parallel responsiv bedienbar ist.
- **NOT_RUN:** Echte iPhone-/Safari-Ausführung und echte deutsche Audioaufnahme bleiben unter Windows ohne geeignete externe Hardware/Toolchain offen.

## Aktueller Nachtrag 01.12.2026 – echter lokaler Android-Owner-Smoke-Test

- **PASS:** Der native Runner `node scripts/run-two-avd-native-ui.cjs` meldet für
  `owner-session` auf `emulator-5554` **1/1 PASS**. Verwendet wurden ausschließlich
  synthetische Testdaten, der lokale Metro-Server mit
  `EXPO_PUBLIC_MOBILE_TWO_USER_UI_TEST=1` und das loopbackgebundene Backend mit
  `MOBILE_TWO_USER_UI_TEST=1`, `DB_PATH=:memory:` und deaktiviertem Cloud-Backup.
- **PASS:** Accessibility-Nachweise bestätigen die synthetische Testperson-1-
  Sitzung, `Gemeinsamer Haushalt (Test)` und die sichtbare Aktion
  `shared-action-daten-aktualisieren`. Kein Recovery-Schlüssel, Passwort oder
  sonstiges Secret wurde als Toolargument, Datei oder Log ausgegeben.
- **OFFEN:** Dies ist bewusst nur ein Einzel-AVD-Smoke-Test. Konflikt, Offline-
  Replay, Löschungssynchronisierung, Rechteentzug und Haushaltstrennung bleiben
  als vollständiger sichtbarer Zwei-AVD-Nachweis **NOT_RUN/BLOCKED**.

## Aktueller Nachtrag 01.12.2026 – Fixkosten-Darstellung

- **PASS:** Die echte mobile Fixkostenansicht listet Nicht-Abo-Zahlungen nun als
  eigene Karten mit Name, Abbuchungstag, Kategorie, Betrag und Bearbeiten-Aktion.
  Der zuvor pro Eintrag wiederholte allgemeine Hinweis wurde entfernt.
- **PASS:** `scripts/mobile-ui-structure.test.cjs` schützt die Darstellung
  statisch; der aktuelle zentrale Gate-Lauf beträgt **1011/1011 PASS**.
- **PASS:** Expo-Webexport und npm Audit (inklusive Produktionssicht) bleiben
  erfolgreich; der vollständige Zwei-AVD-Nachweis und iOS bleiben unverändert
  offen.

## Aktueller Nachtrag 01.12.2026 – dynamische Accessibility-Labels

- **PASS:** Die gemeinsamen mobilen `Pressable`-Wrapper in der Haupt-App,
  Cloud-Backup, Planung, gemeinsamer Finanzansicht und Spracheingabe extrahieren
  verschachtelte und dynamische JSX-Texte rekursiv. Explizite Accessibility-Labels
  bleiben vorrangig.
- **PASS:** `scripts/mobile-ui-structure.test.cjs` schützt diese Struktur;
  `node scripts/run-full-regression.cjs` meldet **1012/1012 PASS**.
- **PASS:** Expo-PWA-Export, Syntaxprüfung, Diff-Check und Secret-Scan sind
  erfolgreich.
- **OFFEN:** Der vollständige sichtbare Zwei-AVD-Nachweis sowie iOS/Apple-
  Toolchain und echte deutsche Audioaufnahme bleiben **BLOCKED/NOT_RUN**.

## Aktueller Nachtrag 01.12.2026 - Android-Build und geschützte Signatur

- **PASS:** Die Android-Gradle-Konfiguration verlangt geschützte lokale
  Test-Signaturvariablen nur für Release-/Bundle-Aufgaben. `gradlew.bat help`
  besteht mit lokalen Benutzerverzeichnissen; der statische Konfigurationstest
  schützt Debug- und Release-Verhalten.
- **PASS:** Der zentrale Regression-Gate meldet danach **1024/1024 PASS**
  (Root CJS 624, Root ESM 12, Mobile CJS 20, Mobile ESM 291, Backend 77).
- **BLOCKED:** `assembleDebug -PnewArchEnabled=false
  -PreactNativeArchitectures=arm64-v8a` scheitert in der nativen CMake-/Ninja-
  Phase reproduzierbar an der Windows-Pfadgrenze von 260 Zeichen im Gradle-
  Cache. Das ist ein Umgebungsblocker; kein APK-Nachweis für diesen Lauf wird
  behauptet.
- **SICHERHEIT:** Release wurde ohne geschützte Signaturwerte nicht gebaut.
  Es wurden keine Ersatzschlüssel erstellt, keine Secrets ausgegeben und
  keine produktiven Signatur- oder Deployment-Schritte ausgeführt.

## Aktueller Nachtrag 01.12.2026 - Hashprüfung beim Öffnen lokaler Dokumente

- **PASS:** Der lokale Dokumentpfad berechnet beim Öffnen erneut SHA-256 über
  die tatsächlichen Bytes und verweigert die Anzeige bei fehlender Datei,
  ungültigem Hash oder Inhaltsänderung. Legacy-Dokumente ohne gespeicherten
  Hash werden erst nach erfolgreicher Prüfung ergänzt.
- **PASS:** `assertSha256` ist unit-getestet; der zentrale Lauf meldet
  **1023/1023 PASS** (Root CJS 623, Root ESM 12, Mobile CJS 20, Mobile ESM
  291, Backend 77). PWA-Export und Browserpraxis **2/2 PASS** wurden nach der
  Änderung erneut geprüft.
- **OFFEN:** Ein vollständiger Geräte-/Kamera-/iOS-Nachweis und der native
  Zwei-AVD-Folgefluss bleiben **NOT_RUN/BLOCKED**.

## Aktueller Nachtrag 01.12.2026 - Dateisignatur vor Dokumentkopie

- **PASS:** `mobile/src/documentSignature.mjs` prüft PDF-, JPEG- und
  PNG-Signaturen aus den tatsächlichen Dateibytes und vergleicht sie mit dem
  deklarierten MIME-Typ. Der lokale Import kopiert erst nach erfolgreicher
  Prüfung; unbekannte, leere oder manipulierte Inhalte werden fail-closed
  abgelehnt.
- **PASS:** Die neuen Byte-Tests prüfen gültige Formate und MIME-Spoofing.
  `node scripts/run-full-regression.cjs` meldet **1021/1021 PASS** (Root CJS
  622, Root ESM 12, Mobile CJS 20, Mobile ESM 290, Backend 77). PWA-Export und
  Browserpraxis **2/2 PASS** wurden nach der Änderung wiederholt.
- **OFFEN:** Echte Kamera-/Picker-Hardware, iOS/Apple-Toolchain und der
  vollständige sichtbare Zwei-AVD-Folgefluss bleiben **NOT_RUN/BLOCKED**.

## Aktueller Nachtrag 01.12.2026 - benannte mobile Eingabefelder

- **PASS:** Numerische, datumsbezogene und Notizfelder ohne Placeholder in der
  echten App, Planung und gemeinsamer Finanzkorrektur haben explizite
  `accessibilityLabel`-Werte erhalten. Damit bleibt der sichtbare Feldname auch
  bei leerem Eingabefeld für assistive Technologien verfügbar.
- **PASS:** `scripts/mobile-ui-structure.test.cjs` prüft alle erkannten mobilen
  `<TextInput>`-Instanzen auf einen zugänglichen Namen und besteht mit **6/6**.
  Der zentrale Gate-Lauf meldet **1018/1018 PASS** (Root CJS 621, Root ESM 12,
  Mobile CJS 20, Mobile ESM 288, Backend 77). PWA-Export und Browserpraxis
  **2/2 PASS** wurden danach erneut geprüft.
- **OFFEN:** Der manuelle Screenreader-Nachweis, der vollständige sichtbare
  Zwei-AVD-Lauf sowie iOS/Apple-Toolchain und echte Audioaufnahme bleiben
  **BLOCKED/NOT_RUN**.

## Aktueller Nachtrag 01.12.2026 - explizite Labels fuer rohe mobile Aktionen

- **PASS:** Startseitenkarten, Zeitraumchips, Profilsprachwahl, Profilspeichern
  und Haushaltsauswahl verwenden jetzt eigene `accessibilityLabel`-Werte;
  Auswahlzustände werden für Zeitraum und Haushalt gesetzt.
- **PASS:** `scripts/mobile-ui-structure.test.cjs` prüft diese Stellen; der
  zentrale Gate-Lauf besteht mit **1013/1013 PASS**.
- **OFFEN:** Ein vollständiger manueller Screenreader-Lauf auf Android/iOS ist
  weiterhin nicht durchgeführt; iOS/Apple-Toolchain bleibt unter Windows
  **NOT_RUN**.

## Maßgeblicher aktueller Nachtrag 04.12.2026 – Konflikt-UI und Prüfstatus

- **FIX:** `mobile/src/SharedHouseholds.js` zeigt Konfliktstände jetzt als
  verständliche Zusammenfassung von Betrag, Datum, Beschreibung und Kategorie.
  Interne Request-IDs, Queue-Arten und rohe JSON-Daten werden nicht mehr in
  der normalen Benutzeroberfläche ausgegeben.
- **FIX:** Der Bearbeiten-Speichern-Button besitzt den expliziten Selector
  `shared-action-anderungen-speichern`; der Native-Runner vergleicht lokale
  Dezimalwerte sicher mit Punkt- oder Kommaschreibweise.
- **PASS:** Commit `ca2ca9a`, zentrale Regression **1074/1074 PASS**,
  gezielte Android-/Mobile-Vertragstests **32/32 PASS**, PWA-Galerie **52/52**,
  Accessibility **573 Controls / 0 unbenannt / 0 Fokusfehler / 0 Fehler**.
  PWA-Build-Version: `2ac5daef60cea09c`.
- **PASS:** Android-Debug-Build über einen temporär verkürzten Windows-Pfad;
  APK-SHA-256 `08CE593BB21137A5F70DD5902327EE85C2179BF650B3185ABBC4A8AC2293A90D`.
- **OFFEN/BLOCKED:** Der native Konflikt-Einzeltest nach dem Harness-Fix
  startete mit beiden AVDs, wurde aber wegen Android-System-/Launcher-ANR auf
  beiden Geräten als **1/1 BLOCKED, 0 UI-Schritte** beendet. Der letzte
  vollständige flag-korrekte Lauf vor diesem Fix war **7/8 PASS, 1 NOT_RUN**;
  daher wird kein 8/8-Status behauptet. iOS und reale Geräte bleiben `NOT_RUN`.

## Aktueller Nachtrag 01.12.2026 - nativer Member-Smoke

- **PASS:** Das isolierte Szenario `member-session` des nativen Runners besteht
  auf `emulator-5554` mit **1/1 PASS**. Testperson 2, gemeinsamer Haushalt und
  Datenaktualisierung wurden über Accessibility-Knoten bedient.
- **EINSCHRÄNKUNG:** Der Lauf verwendete Owner und Member nacheinander auf
  demselben AVD. Er ist daher kein Zwei-AVD-Nachweis; konkurrierende Konflikt-,
  Offline-, Lösch-, Rechteentzugs- und Trennungsszenarien bleiben
  **BLOCKED/NOT_RUN**.

## Aktueller Nachtrag 01.12.2026 - erneuter Zweit-AVD-Start

- **BLOCKED:** `HaushaltsappCryptoApi35Fresh2` konnte auf Port 5556 ohne
  `-wipe-data` und mit `-no-snapshot-save` nicht registriert werden. Obwohl WHPX
  verfügbar ist, scheitert der Emulator wiederholt an
  `emu-last-feature-flags.protobuf.lock` mit `error: 5`.
- **PASS:** Der von diesem Versuch gestartete Prozess wurde gezielt beendet;
  `emulator-5554` blieb verbunden. Es erfolgte keine Datenlöschung oder ein
  Zurücksetzen eines AVDs.

## Aktueller Nachtrag 01.12.2026 - vollständiger Raw-Pressable-Audit

- **PASS:** `scripts/mobile-ui-structure.test.cjs` prüft alle fünf Module mit
  direkt importiertem React-Native-`Pressable` und verlangt für jede Instanz ein
  explizites `accessibilityLabel`; der gezielte Lauf besteht mit **4/4 PASS**.
- **PASS:** `node scripts/run-full-regression.cjs` meldet danach
  **1014/1014 PASS** (Root CJS 619, Root ESM 12, Mobile CJS 20, Mobile ESM 286,
  Backend 77).

## Aktueller Nachtrag 01.12.2026 - zentrale Theme-Farbrollen

- **PASS:** Gemeinsame Ausgabenübersicht und Akzentfarbauswahl verwenden keine
  festen Kontrastfarben mehr, sondern `palette.divider` beziehungsweise
  `palette.onPrimary` aus dem zentralen ThemeProvider.
- **PASS:** Der gezielte Accessibility-/Theme-Strukturtest besteht mit **5/5**;
  der zentrale Regression-Gate besteht mit **1015/1015 PASS**. Der PWA-Export
  wurde danach ebenfalls erfolgreich erzeugt.
- **PASS:** Der isolierte Browser-Praxislauf besteht nach der Änderung erneut
  mit **2/2 PASS**; synthetische Navigation, Finanzbuchung, Fixkosten, Planung,
  Budget, Sparziel sowie Foto/PDF-Bestätigung wurden bedient.

## Aktueller Nachtrag 01.12.2026 - zentraler Accessibility-Texthelfer

- **PASS:** Die gemeinsame rekursive Label-Auflösung der mobilen `Pressable`-
  Wrapper wurde nach `mobile/src/accessibilityText.mjs` verschoben. Der Helfer
  verarbeitet verschachtelte Kinder, normalisiert Leerraum und hält den sicheren
  Fallback `action`; explizite Labels behalten Vorrang.
- **PASS:** `mobile/src/accessibilityText.test.mjs` und der mobile
  Strukturtest bestehen. `node scripts/run-full-regression.cjs` meldet
  **1017/1017 PASS** (Root CJS 620, Root ESM 12, Mobile CJS 20, Mobile ESM
  288, Backend 77). Expo-PWA-Export und Browser-Praxis **2/2 PASS** wurden
  nach der Änderung erneut geprüft; Secret-Scan und Diff-Check sind PASS.
- **OFFEN:** Der vollständige sichtbare Zwei-AVD-Nachweis sowie iOS/Apple-
  Toolchain und echte deutsche Audioaufnahme bleiben **BLOCKED/NOT_RUN**.

## Maßgeblicher aktueller Stand 01.12.2026

- **PASS:** Der reproduzierbare Regression-Gate steht bei **1024/1024 PASS**
  (Root CJS 624, Root ESM 12, Mobile CJS 20, Mobile ESM 291, Backend 77).
  Secret-Scan, Diff-Check, PWA-Export und der synthetische Browser-Praxislauf
  (**2/2 PASS**) sind nach den letzten Codeänderungen belegt.
- **PASS:** Lokale Dokumentimporte prüfen Dateisignatur, Pfadsicherheit und
  SHA-256 beim Öffnen fail-closed. Die mobile Shell verwendet zentrale
  Accessibility- und Theme-Wrapper; private und gemeinsame Finanzbereiche
  bleiben getrennt.
- **PASS mit Einschränkung:** Der native Owner-/Member-Smoke besteht auf dem
  verfügbaren AVD. Der isolierte synthetische Zwei-Nutzer-Backendvertrag steht
  bei **11/11 PASS**; dies ist kein Ersatz für die sichtbare Mehrgeräte-UI.
- **BLOCKED:** Der vollständige sichtbare Zwei-AVD-Lauf für Konflikt,
  Offline-Replay, Löschsynchronisierung, Rechteentzug und Haushaltstrennung
  bleibt offen. Der zweite AVD scheitert aktuell am Emulator-Feature-Flags-
  Lock; ein kurzer Gradle-Cache umgeht zwar die Pfadgrenze, endet aber in der
  verwalteten Umgebung an `clang++.exe: Permission denied`.
- **NOT_RUN:** iOS/Apple-Toolchain, reale Geräte, echte Kameraausführung und
  echte deutsche Audioaufnahme. Cloud-Default, Deployment, produktive
  Migration und echte Finanzdaten bleiben ausgeschlossen.
- **PASS:** `node scripts/browser-two-user-ui-test.cjs` besteht isoliert mit
  **8/8 PASS** in zwei echten Edge-Kontexten gegen einen frischen Loopback-
  Server mit In-Memory-Datenbank. Konflikt-409, Offline-Replay, Löschsync,
  Kontofreigabe, Rechteentzug, Haushaltstrennung und private Datentrennung
  wurden unabhängig geprüft.
- **EINSCHRÄNKUNG:** Dieser Transport-/Servernachweis ist kein sichtbarer
  Zwei-AVD-UI-Nachweis und ändert den offenen nativen Status nicht.

## Maßgeblicher aktueller Nachtrag 01.12.2026 - Einladungsverwaltung

- **PASS:** Die Haushaltsverwaltung kann offene persönliche Einladungen jetzt
  sicher auflisten und vor Annahme widerrufen. Der neue Lese-Endpunkt ist auf
  Eigentümer/Administratoren beschränkt und gibt keine Einladungstoken aus;
  die mobile Oberfläche zeigt die Aktion nur in diesen Rollen und bestätigt
  den Widerruf.
- **PASS:** Backend-, Accessibility-/UI-Struktur- und Syntaxprüfungen decken
  den neuen Pfad ab. Der zentrale Gate-Lauf steht bei **1025/1025 PASS**
  (Root CJS 625, Root ESM 12, Mobile CJS 20, Mobile ESM 291, Backend 77).
- **OFFEN:** Die bereits dokumentierten Grenzen bleiben unverändert:
  sichtbarer Zwei-AVD-Folgefluss **BLOCKED/NOT_RUN**, iOS/Apple-Toolchain,
  reale Geräte, Kamera und echte Audioaufnahme **NOT_RUN**; Cloud-Default,
  Deployment, produktive Migration und echte Finanzdaten bleiben außerhalb
  des Auftrags.

## Maßgeblicher aktueller Nachtrag 01.12.2026 - Android-Build und Paketabgleich

- **PASS:** Der Android-Debug-Build wurde über einen temporären kurzen
  Junction-Pfad mit der tatsächlich verbundenen x86_64-Architektur erfolgreich
  erstellt. Der APK ist als `app.haushalt.planer.test` paketiert; die frühere
  arm64-only Variante wurde nicht als AVD-Nachweis verwendet.
- **PASS:** Expo-Konfiguration, Gradle-`applicationId` und nativer Runner sind
  auf das Testpaket abgestimmt. Der Runner startet die reale Activity
  `app.haushalt.planer.MainActivity` und erlaubt weiterhin explizite
  Paket-/Activity-Overrides für isolierte Teststände.
- **PASS:** Der frisch gebaute x86_64-APK wurde nicht-destruktiv per `adb -r`
  auf `emulator-5554` installiert; der Owner-Smoke besteht mit **1/1 PASS**.
  Der Accessibility-Baum belegte Testperson 1, den gemeinsamen Haushalt,
  Navigation und Datenaktualisierung.
- **PASS:** Der zentrale Regression-Gate steht nach diesem Abgleich bei
  **1026/1026 PASS** (Root CJS 626, Root ESM 12, Mobile CJS 20,
  Mobile ESM 291, Backend 77).
- **OFFEN:** Der vollständige sichtbare Zwei-AVD-Folgefluss bleibt trotz
  erfolgreichem Einzel-AVD-Build und Smoke **BLOCKED/NOT_RUN**, solange ein
  zweiter AVD nicht stabil parallel bedienbar ist. iOS/Apple-Toolchain,
  reale Geräte, Kamera und echte Audioaufnahme bleiben **NOT_RUN**.

## Maßgeblicher aktueller Nachtrag 01.12.2026 – Zwei-AVD-Gate mit read-only Zweit-AVD

- **PASS:** Ein zweiter API-35-x86_64-AVD wurde ohne `-wipe-data` und ohne
  Zurücksetzen bestehender AVD-Daten auf Port 5556 gestartet. Der x86_64-
  Test-APK `app.haushalt.planer.test` wurde auf beide AVDs installiert; beide
  meldeten zunächst `device` und der Bootstatus war abgeschlossen.
- **BLOCKED:** `node scripts/run-two-avd-native-ui.cjs` erreichte auf
  `emulator-5556` einen Android-System-/Launcher-ANR. Das Ergebnis des
  Schemas `two-avd-native-ui-runner-v2` lautet **0 PASS, 5 BLOCKED,
  3 NOT_RUN**. `emulator-5554` blieb erreichbar, aber die parallele
  Bedienoberfläche des Zweit-AVD war nicht belastbar zugänglich.
- **ABNAHMESTATUS:** Der sichtbare native Nachweis für Konflikt,
  Offline-Replay, Löschsynchronisierung, Rechteentzug und Haushaltstrennung
  bleibt deshalb **BLOCKED/NOT_RUN**. Der unabhängige Browser-Transportlauf
  **8/8 PASS** und der Backendvertrag **11/11 PASS** werden weiterhin nicht
  als Android-UI-Nachweis angerechnet.
- **AUFRÄUMEN:** Loopback-/Metro-Sitzung und Zweit-AVD wurden beendet;
  `emulator-5554` blieb unangetastet. Keine Repository-, Emulator- oder
  Datenbankdaten wurden gelöscht.

## Maßgeblicher aktueller Nachtrag 01.12.2026 – centgenauer Kostenausgleich

- **PASS:** Der Server-Summary berechnet für bestätigte gemeinsame Buchungen
  mit expliziter Prozentaufteilung je Mitglied bezahlte Summe, Sollanteil,
  Netto-Saldo und deterministische Überweisungsvorschläge. Cent-Restbeträge
  werden reproduzierbar dem letzten Mitglied zugeordnet.
- **PASS:** Buchungen ohne ausdrückliche Aufteilung werden fail-closed als
  nicht aufgeteilt gezählt. Die mobile Oberfläche zeigt den offenen Betrag
  und schlägt dafür keinen scheinpräzisen Ausgleich vor.
- **PASS:** Der gezielte Backend-/UI-Satz besteht mit **14/14 PASS**; der
  zentrale Gate-Lauf danach mit **1028/1028 PASS** (Root CJS 627, Root ESM 12,
  Mobile CJS 20, Mobile ESM 291, Backend 78). Expo-PWA-Export und
  Browser-Praxis **2/2 PASS** wurden ebenfalls erneut ausgeführt.
- **ABGRENZUNG:** Der Ausgleich verwendet ausschließlich bestätigte,
  sichtbare gemeinsame Buchungen. Private, fremde oder nicht aufgeteilte
  Details werden weder offengelegt noch automatisch zugerechnet.

## Maßgeblicher aktueller Nachtrag 01.12.2026 – Kostenanteile für mehrere Mitglieder

- **PASS:** Die mobile gemeinsame Buchung rendert für zwei oder mehr
  Haushaltsmitglieder je ein zugängliches Prozentfeld und übergibt die
  mitgliederbezogene Aufteilung an denselben validierten Serververtrag. Die
  bisherige Zwei-Nutzer-Eingabe bleibt kompatibel.
- **PASS:** Ungültige oder nicht auf 100 Prozent summierende Aufteilungen
  werden vor dem Speichern abgewiesen. Strukturtest, Expo-PWA-Export und
  Gesamtregression bestehen erneut; aktueller Gate-Stand **1028/1028 PASS**,
  PWA-Version `190f09a1271343bb`.

## Maßgeblicher aktueller Nachtrag 01.12.2026 – Autoritativer Freigabe-Feed

- **PASS:** `GET /households/:id/shared-bookings` liefert zusätzlich zu den
  bestätigten Summen den berechtigten Booking-Feed mit Version,
  Freigabezähler, erforderlicher Freigabeanzahl und freigebenden Mitgliedern.
  Ausstehende Buchungen bleiben aus bestätigten Summen und Ausgleich heraus.
- **PASS:** `SharedFinancePanel` liest und bestätigt ausschließlich diesen
  Feed. Die frühere Vermischung mit der separaten Haushaltsbuchungsliste ist
  beseitigt; `0/N`- und `N/N`-Freigabestatus sind sichtbar und bleiben an die
  Serverversion gebunden.
- **PASS:** Store-, HTTP- und UI-Strukturtests sowie der zentrale Gate-Lauf
  bestehen mit **1029/1029 PASS** (Root CJS 627, Root ESM 12, Mobile CJS 20,
  Mobile ESM 291, Backend 79). Expo-PWA-Export PASS, Version
  `a6ca61dca180e571`.

## Maßgeblicher aktueller Nachtrag 01.12.2026 – UUIDs für mobile Freigabe-Requests

- **PASS:** `SharedFinancePanel` nutzt für neue und korrigierte gemeinsame
  Buchungen `expo-crypto`-UUIDs als Idempotenzschlüssel. Die frühere
  `Math.random()`-Konstruktion ist entfernt; der UI-Strukturtest schützt diese
  Vorgabe gegen eine Wiedereinführung.
- **PASS:** Gesamtregression **1029/1029**, Browser-Praxis **2/2** und
  isolierter Zwei-Nutzer-Transport **8/8**; Expo-PWA-Export PASS, Version
  `49dd2d17b88a537b`.

## Maßgeblicher aktueller Nachtrag 01.12.2026 – Gemeinsame Einnahmen

- **PASS:** Die freigabepflichtige Shared-Finance-Strecke speichert und
  validiert `expense`/`income`; Bestandsdaten erhalten bei der Migration den
  Default `expense`, unbekannte Typen werden fail-closed abgewiesen. Die
  mobile Oberfläche macht die Auswahl sichtbar und zugänglich.
- **PASS:** Freigegebene Einnahmen werden getrennt von Ausgaben summiert und
  im Feed gekennzeichnet. Sie gehen nicht in Kostenaufteilung, Settlement oder
  Ausgabensummen ein; Aufteilungen bleiben ausschließlich für Ausgaben aktiv.
- **PASS:** Gezielte Vertrags-, Store-, HTTP- und UI-Strukturtests **23/23**;
  zentrale Regression **1032/1032 PASS** (Root CJS 627, Root ESM 12,
  Mobile CJS 20, Mobile ESM 291, Backend 82), Browser-Praxis **2/2 PASS**,
  isolierter Zwei-Nutzer-Transport **8/8 PASS**, Expo-PWA-Export PASS,
  Version `91fb86b8c690db68`.

## Maßgeblicher aktueller Nachtrag 01.12.2026 – Gemeinsame Planung synchronisiert

- **PASS:** Gemeinsame Beiträge werden pro Haushaltsmitglied serverseitig
  gespeichert; gemeinsame Budgets werden mit Haushaltsversion gelesen und
  geschrieben. Die mobile Haushaltsansicht ist an diesen API-Pfad angebunden.
- **PASS:** `request_id` schützt Wiederholungen, `expected_version` schützt
  konkurrierende Änderungen. Der gezielte Store-/HTTP-Satz besteht **4/4
  PASS**; veraltete Schreibstände werden mit HTTP 409 abgewiesen.
- **ABGRENZUNG:** Der Pfad bleibt hinter `SHARED_FINANCE_EXPERIMENTAL` und
  damit im lokalen Entwicklungs-/Testbetrieb. Produktive Cloud-Aktivierung,
  Deployment und automatische Löschung bleiben ausgeschlossen.

## Maßgeblicher aktueller Nachtrag 01.12.2026 – Browsernachweis gemeinsame Planung

- **PASS:** Das isolierte Edge-Szenario `shared-planning-sync` prüft die
  geräteübergreifende Sichtbarkeit eines Owner-Beitrags und gemeinsamen Budgets
  sowie die 409-Sperre für einen veralteten Planstand. Der gesamte
  Zwei-Nutzer-Browserlauf besteht mit **9/9 PASS**.
- **ABGRENZUNG:** Der Browsernachweis ersetzt nicht den weiterhin offenen
  vollständigen sichtbaren Zwei-AVD-Lauf für konkurrierende UI-Änderungen,
  Offline-Replay, Löschsynchronisierung, Rechteentzug und Haushaltstrennung.

## Maßgeblicher aktueller Nachtrag 01.12.2026 – Gate nach gemeinsamer Planung

- **PASS:** Gesamtregression **1037/1037** (Root CJS 628, Root ESM 12,
  Mobile CJS 20, Mobile ESM 291, Backend 86); Browser-Transportrunner v3
  **9/9 PASS** inklusive `shared-planning-sync`; Expo-PWA-Export PASS,
  Version `e908b23e41796ef1`.
- **SICHERHEIT:** Die CORS-Allowlist erweitert `PUT` ausschließlich für den
  konkreten Joint-Plan-Pfad. Ein fremder `PUT`-Preflight bleibt 405; der
  Browser-Origin-Test besteht im Gesamtgate.

## Maßgeblicher aktueller Nachtrag 01.12.2026 – Erfassung gemeinsamer Einnahmen

- **PASS:** Der zentrale Erfassungsflow leitet gemeinsame Einnahmen nicht mehr
  in eine veraltete Fehlermeldung. Typ, Betrag, Beschreibung und Kategorie
  werden als Entwurf an den autoritativen Shared-Finance-Bereich übergeben und
  dort vor Speicherung/Freigabe vorausgefüllt.
- **PASS:** Der mobile Integrationsstrukturtest schützt die Weitergabe und
  Entwurfsübernahme; Gesamtregression **1038/1038 PASS**, Expo-PWA-Export PASS,
  Version `02d70bc9c4db475e`.

## Maßgeblicher aktueller Nachtrag 01.12.2026 – Lokale Einkaufsliste

- **PASS:** Die App bietet eine persistierte Einkaufsliste für den gewählten
  Haushalt. Artikelname und Menge sind begrenzt validiert; optionale
  Schätzwerte werden nur als Planung angezeigt. Erledigen, Wiederöffnen und
  das Entfernen erfordern klar beschriftete Bedienaktionen; das Entfernen ist
  zusätzlich ausdrücklich zu bestätigen.
- **PASS:** Die neue Tabelle `shopping_items` ist in lokaler Snapshot- und
  Restore-Logik enthalten. Haushaltsfilter verhindern die Anzeige fremder
  Listen; die Funktion erzeugt keine Finanzbuchung und aktiviert keinen
  Cloud-/Shared-Default.
- **PASS:** `node scripts/run-full-regression.cjs` meldet **1039/1039 PASS**
  (Root CJS 630, Root ESM 12, Mobile CJS 20, Mobile ESM 291, Backend 86).
  Der Expo-PWA-Export ist PASS, Version `2269c8b81e045580`.

## Maßgeblicher aktueller Nachtrag 01.12.2026 – Fahrzeugplanung

- **PASS:** Die Fahrzeugplanung unterstützt mehrere Fahrzeugarten und trennt
  monatliche laufende Kosten von jährlichen Versicherung-, Abgaben- und
  Wartungskosten. Die Darstellung zeigt Jahreskosten und die daraus
  abgeleitete Monatsrücklage ohne Doppelzählung in Kontostand oder Buchungen.
- **PASS:** Die Tabelle `vehicle_plans` ist in lokale Snapshot-/Restore-Logik
  aufgenommen. Private Pläne werden nach `owner_user_key` gefiltert;
  gemeinsame lokale Pläne bleiben hinter dem bestehenden Scope und werden
  nicht als Online-Synchronisierung ausgegeben. Bearbeitung und Entfernung
  sind bestätigt bzw. klar bedienbar.
- **PASS:** `node scripts/run-full-regression.cjs` meldet **1042/1042 PASS**
  (Root CJS 631, Root ESM 12, Mobile CJS 20, Mobile ESM 293, Backend 86).
  Der Expo-PWA-Export ist PASS, Version `44e6c16050e7c7b6`.
- **PLATTFORM:** Der lokale Android-Debug-Build mit deaktivierter New
  Architecture für den x86_64-Emulator war **BUILD SUCCESSFUL**; das APK
  liegt unter `mobile/android/app/build/outputs/apk/debug/app-debug.apk`.

## Maßgeblicher aktueller Nachtrag 01.12.2026 – Familienkostenplanung

- **PASS:** Die App bietet eine lokale Planung für Familienkosten und
  Rücklagen. Monatliche Lebenshaltung sowie jährliche Bildung, Gesundheit und
  Aktivitäten werden mit validierten Centwerten zu Jahreskosten und einer
  monatlichen Rücklage zusammengeführt. Es werden keine Profile, Buchungen
  oder automatischen Finanzänderungen erzeugt.
- **PASS:** `family_plans` ist haushaltsbezogen und nach
  `finance_scope`/`owner_user_key` getrennt. Bearbeiten und Löschen sind
  möglich; Löschen verlangt eine ausdrückliche Bestätigung. Snapshot und
  Restore berücksichtigen die neue Tabelle.
- **PASS:** Gesamtregression **1045/1045 PASS** (Root CJS 632, Root ESM 12,
  Mobile CJS 20, Mobile ESM 295, Backend 86); Expo-PWA-Export PASS,
  Version `ad0a078115b89d6c`. Der Android-Debug-Build mit
  `assembleDebug -PnewArchEnabled=false -PreactNativeArchitectures=x86_64`
  ist **BUILD SUCCESSFUL**.
- **SICHERHEIT/ABGRENZUNG:** Diff-Check und Secret-Scan sind PASS mit 0
  credential-förmigen Treffern. Cloud-/Shared-Defaults bleiben unverändert
  deaktiviert; der vollständige sichtbare Zwei-AVD-Nachweis und iOS unter
  Windows bleiben wie zuvor offen bzw. `NOT_RUN`.

## Maßgeblicher aktueller Nachtrag 01.12.2026 – Haustierplanung gehärtet

- **PASS:** Haustierpläne werden in den lokalen SQLite-Abfragen nach
  `finance_scope` und `owner_user_key` gefiltert. Private Pläne eines anderen
  Benutzers sind weder sichtbar noch veränderbar; der gemeinsame Scope wird
  separat behandelt. Bestehende lokale Datensätze erhalten sichere Default-
  Werte über die vorhandene Finanzbereichsmigration.
- **PASS:** Die echte Planung unterstützt Bearbeiten und verlangt vor dem
  Löschen eine ausdrückliche Bestätigung. Monatsrücklagen werden je stabiler
  Datensatz-ID berechnet und dargestellt.
- **PASS:** Snapshot-/Restore-Logik enthält die Scope-Felder von `pets`,
  einschließlich Migration älterer Tabellen. Gezielte Tests **19/19 PASS**;
  Gesamtregression **1046/1046 PASS** (Root CJS 633, Root ESM 12,
  Mobile CJS 20, Mobile ESM 295, Backend 86); Expo-PWA-Export PASS,
  Version `8a7beb4094d16fd6`. Android-Debug-Build **BUILD SUCCESSFUL**.
- **SICHERHEIT/ABGRENZUNG:** Diff-Check und Secret-Scan: PASS, 0
  credential-förmige Treffer. Keine Cloud-Aktivierung, kein Deployment und
  keine automatische Löschung; Zwei-AVD-Folgefluss und iOS bleiben offen bzw.
  `NOT_RUN`.

- **BROWSER:** Der isolierte Browser-Praxistest besteht nach der
  Navigationsanpassung weiterhin mit **2/2 PASS**.

## Maßgeblicher aktueller Nachtrag 01.12.2026 – Fixkosten und Abos gehärtet

- **PASS:** Wiederkehrende Kosten und Abonnements erzwingen bei Lesen,
  Änderung und Löschung die Trennung nach `finance_scope` und
  `owner_user_key`. Ein fremder privater Plan wird auch bei direktem lokalen
  CRUD-Aufruf nicht verändert oder entfernt.
- **PASS:** Die Bearbeitungsansicht bietet eine ausdrücklich bestätigte
  Entfernung. Bestehende Buchungen werden nicht gelöscht; nur der Planwert
  für zukünftige Fälligkeiten endet.
- **PASS:** Backup/Restore migriert und erhält die Scope-Felder von
  `recurring_costs`. Gezielte Tests **20/20 PASS**, Gesamtregression
  **1047/1047 PASS** (Root CJS 634, Root ESM 12, Mobile CJS 20,
  Mobile ESM 295, Backend 86), Expo-PWA-Export PASS Version
  `3de2613b4ab731b3`, Browser-Praxis **2/2 PASS**; Android-Debug-Build
  **BUILD SUCCESSFUL**.
- **SICHERHEIT/ABGRENZUNG:** Diff-Check und Secret-Scan: PASS, 0
  credential-förmige Treffer. Cloud-Defaults, Deployment, automatische
  Löschung außerhalb bestätigter Benutzeraktionen, Zwei-AVD-Folgefluss und
  iOS bleiben unverändert begrenzt bzw. offen.

## Maßgeblicher aktueller Nachtrag 01.12.2026 – Konten und Kredite gehärtet

- **PASS:** `financial_accounts` und `loans` werden in lokalen Listen,
  Anlage, Änderung und Kreditdetail-Updates nach `finance_scope` und
  `owner_user_key` getrennt. Fremde private Datensätze bleiben fail-closed.
- **PASS:** Kontobuchungen, Umbuchungen, Rückgängigmachungen,
  Kontostandsabgleiche und Journalabfragen prüfen denselben Scope auch in
  den mutierenden SQL-Operationen. Idempotenzschlüssel sind zusätzlich an
  Scope und Besitzer gebunden.
- **PASS:** Backup-/Restore-Migration und Nachbearbeitung bewahren die
  Scope-Felder für Konten und Kredite. Gezielte Struktur-, Guard-, SQLite-
  und Backup-Tests **28/28 PASS**; Gesamtregression **1048/1048 PASS**
  (Root CJS 635, Root ESM 12, Mobile CJS 20, Mobile ESM 295, Backend 86).
  Expo-PWA-Export Version `6686a20f33a6046c`, Browser-Praxis **2/2 PASS**,
  Android-Debug-Build **BUILD SUCCESSFUL**.
- **SICHERHEIT/ABGRENZUNG:** npm Audit **0 vulnerabilities**,
  `git diff --check` und Secret-Pattern-Scan PASS mit 0 Hochrisiko-Treffern.
  Cloud-Defaults, Deployment und Produktivmigration bleiben ausgeschlossen;
  der vollständige sichtbare Zwei-AVD-Folgefluss und iOS unter Windows
  bleiben offen bzw. `NOT_RUN`.

## Maßgeblicher letzter Nachtrag 01.12.2026 – Sparziele gehärtet

- **PASS:** Sparziele und Einzahlungen werden in Listen, manueller Erfassung,
  Kontoübertrag und Rücknahme nach `finance_scope` und `owner_user_key`
  getrennt. Idempotenzschlüssel binden Scope und Besitzer.
- **PASS:** Snapshot-/Restore-Migration bewahrt die Scope-Felder von
  `savings_goals`. Gezielte Sparziel-Idempotenztests **8/8 PASS**,
  Strukturtests **17/17 PASS**, SQLite **1/1 PASS**, Backup **4/4 PASS**;
  Gesamtregression **1049/1049 PASS**. PWA-Version
  `de5a8a13cbb972ee`, Browser-Praxis **2/2 PASS**, Android-Debug-Build
  **BUILD SUCCESSFUL**.
- **SICHERHEIT/ABGRENZUNG:** npm Audit **0 vulnerabilities** und
  Secret-Pattern-Scan **0 Hochrisiko-Treffer**. Cloud-Defaults, Deployment
  und Produktivmigration bleiben ausgeschlossen; iOS unter Windows bleibt
  `NOT_RUN`.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Buchungen, Budgets und Dokumente gehaertet

- **PASS:** Einnahmen, Ausgaben, Planungslisten, Journalabfragen und
  Stornierungen erzwingen `finance_scope` und `owner_user_key` auch in den
  lokalen mutierenden SQLite-Operationen. Private Finanzdaten eines anderen
  Benutzers bleiben fail-closed verborgen und unveraenderbar.
- **PASS:** Die Budgetmigration trennt private Budgets pro Besitzer und haelt
  gemeinsame Budgets je Haushalt eindeutig. Lokale Dokumente und
  Belegverknuepfungen tragen Scope-Felder und pruefen sie bei Anlage,
  Anzeige, Metadaten-Aenderung und Entfernung.
- **PASS:** Backup/Restore bewahrt die Scope-Felder fuer `entries`, `budgets`
  und `local_documents`. Gezielte Tests **30/30 PASS**; zentrale Regression
  **1050/1050 PASS** (637/637 Root CJS, 12/12 Root ESM, 20/20 Mobile CJS,
  295/295 Mobile ESM, 86/86 Backend).
- **PLATTFORM:** PWA-Version `661834eaf569a99d`, Browser-Praxis **2/2 PASS**,
  Android-Debug-Build **BUILD SUCCESSFUL**.
- **ABGRENZUNG:** npm Audit **0 vulnerabilities**, Diff-Check und
  Secret-Pattern-Scan **0 Hochrisiko-Treffer** sind PASS. Keine
  Cloud-Aktivierung, kein Deployment und keine
  Produktivmigration; sichtbarer Zwei-AVD-Folgefluss und iOS unter Windows
  bleiben offen bzw. `NOT_RUN`.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Planungsszenarien und Planungsplaene gehaertet

- **PASS:** Fahrzeug- und Familienplaene erzwingen `finance_scope` und
  `owner_user_key` auch bei Bearbeitung und Entfernung. Zukunftsszenarien und
  die lokale Planungsliste sind bei Lesen und Anlage scope-getrennt.
- **PASS:** Backup/Restore migriert und bewahrt die Scope-Felder von
  `future_scenarios`. Gezielte Tests **31/31 PASS**; zentrale Regression
  **1051/1051 PASS** (638/638 Root CJS, 12/12 Root ESM, 20/20 Mobile CJS,
  295/295 Mobile ESM, 86/86 Backend).
- **PLATTFORM:** PWA-Version `3c14a7d75fe479e7`, Browser-Praxis **2/2 PASS**,
  Android-Debug-Build **BUILD SUCCESSFUL**.
- **ABGRENZUNG:** npm Audit **0 vulnerabilities**, Diff-Check und
  Secret-Pattern-Scan **0 Hochrisiko-Treffer**. Keine Cloud-Aktivierung, kein
  Deployment und keine Produktivmigration; sichtbarer Zwei-AVD-Folgefluss und
  iOS unter Windows bleiben offen bzw. `NOT_RUN`.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Legacy-Reports scope-sicher delegiert

- **PASS:** Die exportierten Legacy-APIs `getPeriodReport` und
  `getExpenseComparison` verwenden nun dieselben scope-sicheren Abfragen wie
  die aktuellen Aufrufer. Private synthetische Reportdaten werden damit je
  `owner_user_key` getrennt; Benutzer-A/B-Assertions bestehen im SQLite-Test.
- **NACHWEIS:** Syntaxpruefung, SQLite-Integrationstest, mobile
  Strukturpruefung und zentrale Regression **1051/1051 PASS**. Die offenen
  Zwei-AVD-, iOS- und echten Hardware-Nachweise bleiben unveraendert offen;
  Cloud-Aktivierung, Deployment und Produktivmigration sind weiterhin
  ausgeschlossen.
- **PLATTFORM:** Aktualisierter Expo-PWA-Export **PASS**, Version
  `6d9b6efd56ae9550`; Browser-Praxis **2/2 PASS** und Android-Debug-Build
  **BUILD SUCCESSFUL**.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Kontobuchungen scope-sicher

- **PASS:** Konto-verknuepfte Entries und Belege tragen bei Anlage nun
  `finance_scope` und `owner_user_key`. Die Kontostornierung validiert den
  Scope vor der atomaren Rueckbuchung; fremde private Nutzer erhalten keinen
  Zugriff.
- **NACHWEIS:** SQLite-Integrationstest, Strukturtest und zentrale
  Regression **1051/1051 PASS**; Browser-Praxis **2/2 PASS** und
  Android-Debug-Build **BUILD SUCCESSFUL**.
- **PLATTFORM:** PWA-Export **PASS**, Version `cb7421bf604af425`.
  npm Audit, Secret-Scan und Diff-Check sind PASS; Cloud-Aktivierung,
  Deployment und Produktivmigration bleiben ausgeschlossen.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Vergleichszeiträume korrigiert

- **PASS:** Die scope-sichere Vergleichsauswertung reicht das Ende des
  ausgewählten Zeitraums nun inklusiv an die Report-API weiter. Ein
  synthetischer Folgetag wird dadurch nicht mehr mitgezählt.
- **NACHWEIS:** SQLite-Folgetag-Regression, Syntax-/Strukturprüfung und
  zentrale Regression **1051/1051 PASS**; Browser-Praxis **2/2 PASS**.
- **PLATTFORM:** Aktualisierter PWA-Export **PASS**, Version
  `f42699b40ace7816`; Android-Build und die übrigen Sicherheitsnachweise
  bleiben Bestandteil des aktuellen Gates.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Kryptografische Backup-IDs

- **PASS:** Restore-Vorschau-Token und HTTP-Backup-Request-IDs werden aus
  kryptografisch sicheren Zufallsbytes erzeugt; `Math.random()` wird für
  sicherheitsrelevante Backup-IDs nicht mehr verwendet. Cloud bleibt
  standardmäßig deaktiviert.
- **NACHWEIS:** Gezielte Cloud-Controller-/Transporttests **5/5 PASS**,
  zentrale Regression **1051/1051 PASS**, Browser-Praxis **2/2 PASS** und
  Android-Debug-Build **BUILD SUCCESSFUL**.
- **PLATTFORM:** PWA-Export **PASS**, Version `5eeb81e8182df42d`.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Backup-Restore atomar scope-sicher

- **PASS:** Der lokale Backup-Restore schreibt `finance_scope` und
  `owner_user_key` jetzt direkt in den INSERTs innerhalb derselben exklusiven
  SQLite-Transaktion. Nachgelagerte Scope-Updates außerhalb der Transaktion
  wurden entfernt; der Restore kann dadurch keine zwischenzeitlich falsch
  klassifizierten Datensätze sichtbar machen.
- **NACHWEIS:** Gezielte Cloud-Backup-Adaptertests **4/4 PASS** und
  `node --check` PASS; die zentrale Regression bleibt **1051/1051 PASS**
  (638/638 Root CJS, 12/12 Root ESM, 20/20 Mobile CJS, 295/295 Mobile ESM,
  86/86 Backend). Browser-Praxis **2/2 PASS**.
- **PLATTFORM/SICHERHEIT:** Expo-PWA-Export **PASS**, Version
  `09d25f161e80e906`; Android-Debug-Build **BUILD SUCCESSFUL**, npm Audit
  **0 vulnerabilities**, Diff-Check und Secret-Pattern-Scan **0
  Hochrisiko-Treffer**. Cloud-Aktivierung, Deployment und
  Produktivmigration bleiben ausgeschlossen.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Backup-Metadaten fail-closed

- **PASS:** Der Restore weist `finance_scope` und `owner_user_key` aus einem
  Snapshot vor Preview, Dateistaging und SQLite-Änderungen gegen die erlaubten
  Werte und das bestehende Besitzerformat zurück. Ungültige Snapshot-Metadaten
  werden damit fail-closed abgewiesen.
- **NACHWEIS:** Gezielte Cloud-Backup-Adaptertests **5/5 PASS**; die zentrale
  Regression **1052/1052 PASS** (638/638 Root CJS, 12/12 Root ESM, 20/20
  Mobile CJS, 296/296 Mobile ESM, 86/86 Backend), PWA-Verpackung und
  Browser-Praxis **2/2 PASS**.
- **PLATTFORM/SICHERHEIT:** PWA-Version `19be29aa33aed0ea`, Android-
  Debug-Build **BUILD SUCCESSFUL**. npm Audit **0 vulnerabilities**,
  Diff-Check und Secret-Pattern-Scan **0 Hochrisiko-Treffer**.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Zwei-AVD-UI-Nachweis erneut versucht

- **NACHWEIS:** `node scripts/run-two-user-isolated-test.cjs` besteht weiterhin
  mit **11/11 PASS** im rein synthetischen In-Memory-Backend. Das ist kein
  Ersatz für die sichtbare native Bedienung.
- **NATIVE UI:** Der aktuelle Lauf von `node scripts/run-two-avd-native-ui.cjs`
  meldet **0 PASS, 5 BLOCKED, 3 NOT_RUN**. `emulator-5554` ist als `device`
  verbunden und die App ist installiert; `emulator-5556` ist nicht vorhanden.
  Auf dem ersten AVD fehlte im aktuellen Accessibility-Zustand der Selektor
  `Mehr`, daher wurden die abhängigen Schritte nicht als bestanden gewertet.
- **BLOCKER:** Mehrere nicht-destruktive Starts des vorhandenen zweiten API-35-
  AVDs ohne `-wipe-data` scheiterten am Emulator-Lock mit Fehler 5

  (`emu-last-feature-flags.protobuf.lock`), sowohl im Standard- als auch im
  isolierten Emulator-Home. Es wurden keine App-, Emulator- oder Datenbankdaten
  gelöscht; Konflikt, Offline-Replay, Löschsynchronisierung, Rechteentzug und
  Haushaltstrennung bleiben **BLOCKED/NOT_RUN**.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Auswertungsbereich fail-closed

- **SICHERHEIT:** Die lokale Auswertungs-API weist unbekannte Finanzbereiche,
  ungültige Besitzerkennungen und ungültige Haushalts-IDs jetzt vor der
  SQL-Ausführung zurück. Ein unbekannter Bereich wird damit nicht mehr
  stillschweigend als privat behandelt.
- **VERIFIKATION:** SQLite-Integrationstest **1/1 PASS**, zentrale Regression
  weiterhin **1052/1052 PASS** (638/638 Root CJS, 12/12 Root ESM, 20/20
  Mobile CJS, 296/296 Mobile ESM, 86/86 Backend). PWA-Neuverpackung und
  Browser-Praxis **2/2 PASS**, aktuelle PWA-Version `30bf83d283d363e8`.
- **SICHERHEIT/ABGRENZUNG:** npm Audit **0 vulnerabilities**, Secret-Scan
  **0 Hochrisiko-Treffer** und Diff-Check **PASS**. Der sichtbare Zwei-AVD-
  Nachweis sowie iOS unter Windows bleiben entsprechend dem vorherigen
  Nachtrag offen bzw. `NOT_RUN`.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Native Loopback-Teilnachweis und sichere Szenarioauswahl

- **PASS:** Der native Owner-Session-Teilnachweis wurde auf `emulator-5554`
  mit lokalem Loopback-Backend, Metro-Dev-Client und ausschliesslich
  expliziten Testschaltern erneut bedient. Anmeldung als synthetische
  Testperson 1, Anzeige des gemeinsamen Bereichs und Auswahl des
  synthetischen Online-Haushalts wurden sichtbar bestaetigt.
- **SICHERHEIT:** Der Runner schliesst bekannte abgelaufene Sitzungshinweise
  und den leeren Offline-Auftrag kontrolliert. Die Haushaltsauswahl akzeptiert
  nur den serverseitig erzeugten synthetischen Zwei-Nutzer-Haushalt und faellt
  nicht mehr auf den lokalen SQLite-Haushalt zurueck.
- **OFFEN:** `emulator-5556` ist weiterhin nicht als ADB-Geraet verfuegbar.
  Die Kontoanlage im langen gemeinsamen Bereich (`shared-account-create`)
  wurde auch mit erweitertem Scroll-/Wartebudget nicht sichtbar erreicht;
  deshalb bleiben Konto-Freigabe, Konflikt, Offline-Replay,
  Loeschsynchronisierung, Rechteentzug und Haushaltstrennung als vollstaendige
  sichtbare Zwei-AVD-Abnahme **BLOCKED/NOT_RUN**. Es wurden keine lokalen
  Daten zurueckgesetzt oder geloescht.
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

- **PASS:** Expo-Webexport bleibt erfolgreich. Der lokale Android-Debug-Build
  für `arm64-v8a` endet über einen temporären kurzen Laufwerksalias mit
  **BUILD SUCCESSFUL**; der Alias wurde danach entfernt.
- **ABGRENZUNG:** Der normale lange Checkoutpfad und die vollständige
  Mehrarchitekturvariante treffen bei CMake/Ninja auf die Windows-260-Zeichen-
  Grenze in React-Native-/Boost-Headerpfaden. Keine Android-Konfiguration wurde
  dafür geändert.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Eingabegrenzen und Kontowechsel

- **FIX:** Die zentrale mobile App sowie die Haushalts- und Finanz-TextInput-
  Wrapper begrenzen
  Beschreibungen, Kategorien, Beträge, Datumswerte, E-Mail-Adressen und
  Passwörter auf die serverseitig akzeptierten Längen. Der persönliche
  Einrichtungscode bleibt bewusst ungekürzt.
- **FIX:** Der ausgewählte Zahler im gemeinsamen Finanzbereich wird bei einem
  Wechsel der authentifizierten Benutzer-ID zurückgesetzt.
- **VERIFIKATION:** Mobile-Strukturtests **21/21 PASS**, zentrale Regression
  **1055/1055 PASS**, Syntaxprüfung, `git diff --check` und Secret-Pattern-Scan
  **0 Hochrisiko-Treffer**.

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
  weder die offene vollstaendige Zwei-AVD-Sequenz noch iOS, Kamera oder
  Audioquelle. Diese bleiben **NOT_RUN** bzw.
  **NOT_CAPTURED**.
- **PASS:** Der echte Expo-PWA-Produktlauf oeffnete mit synthetischem
  Mehrmonats-Haushalt `Mehr -> Darstellung -> Dunkel`. Die Darstellungseite
  wurde im Dunkelmodus visuell geprueft; Browserfehler und Dialoge: **0**.
- **PASS:** Die Aufnahme `product-app-current-settings-desktop-dark.png`
  ist mit Viewport `1440x1100`, Microsoft Edge, Fixture
  `synthetic-multimonth-household-v1`, Commit `c1c5086` und SHA-256 im
  Manifest verknuepft.
- **ABGRENZUNG:** Der vollständige sichtbare Zwei-AVD-Lauf bleibt wegen
  `emulator-5556` **BLOCKED/NOT_RUN**; iOS unter Windows bleibt **NOT_RUN**.
  Keine App-, AVD- oder Datenbankdaten wurden gelöscht.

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

## Historische konsolidierte Qualitätsmatrix – 01.12.2026

Diese Tabelle ist die aktuelle Kurzbewertung des Generalauftrags. Historische
Einzelstände bleiben als Verlauf erhalten; maßgeblich sind diese Zeilen und die
jüngsten Nachträge darüber.

| Phase | Aktueller Status | Belastbarer Nachweis | Verbleibende Lücke |
|---|---|---|---|
| 1 · Inventar, Backup, Recovery | Implementiert, teilweise praktisch geprüft | Versionierte lokale/mobile Backup-Verträge, Hash-/Signaturprüfung, Restore-Rollback, visuelles Gate | Vollständiger Browser-/iOS-/Abbruchnachweis auf realen Plattformen |
| 2 · Cloud, Offline, Synchronisierung | Implementiert, Geräteabnahme teilweise | Regression **1055/1055**, isolierter Zwei-Nutzer-Vertrag **11/11**, Owner-Offline-Replay **1/1** | Vollständiger sichtbarer Zwei-AVD-Lauf für Konflikt, Löschung, Rechteentzug und Trennung |
| 3 · Persönlicher und gemeinsamer Haushalt | Implementiert, UI teilweise geprüft | Rollen-/Scope-Tests, Shared Finance, native Konto-Freigabe, getrennte private/gemeinsame Daten | Vollständiger konkurrierender Zwei-Geräte-UI-Nachweis |
| 4 · Finanzplanung und Auswertungen | Fachlogik implementiert, Praxis teilweise | Centgenaue Plan-/Ist- und Fälligkeitslogik, Rücklagen, Ziele, Kredite, Budgets, Trends in Regressionstests | Vollständiger Rundgang aller Planungs- und Auswertungszustände auf Geräten |
| 5 · Dokumente, OCR, Sprache | Implementiert, Plattformnachweis teilweise | Synthetischer PDF-/PNG-Import, Byte-/SHA-256-Prüfung, lokale OCR mit Bestätigung, Offline-Sprachpfad | Kamera-/Picker-Realbetrieb und echte Audioquelle; deutsche Transkription bleibt `NOT_RUN` |
| 6 · Navigation, Design, Accessibility | Produktübertragung aktiv, teilweise abgenommen | Fünf Hauptbereiche, ThemeProvider, Baseline-/Visual-Gate, Accessibility-Strukturtests **21/21** | Vollständiger Accessibility-/Tastatur-/Großschrift-Rundgang auf allen Zielplattformen |
| 7 · Sicherheit und Betrieb | Sicherheitsgates PASS, Produktivbetrieb bewusst ausgeschlossen | Secret-Scan **0**, Diff-Check PASS, npm Audit **0 vulnerabilities**, Cloud-Default deaktiviert | Keine produktive Migration, Veröffentlichung oder externe Datenschutz-/Betriebsfreigabe im Auftrag |

### Aktuelle nächste Arbeitspakete

1. Zweites responsives AVD wieder verfügbar machen und den vollständigen
   Zwei-Nutzer-UI-Lauf sichtbar durchführen; keine Datenlöschung als Mittel.
2. Danach Browser-/Android-Screenshots je Manifestzustand aktualisieren und
   mit Plattform, Fixture-Version und Commit dokumentieren.
3. iOS, echte Kamera, echte Audioquelle und reale Geräte nur mit vorhandener
   Apple-/Hardware-Toolchain prüfen; andernfalls ehrlich `NOT_RUN` belassen.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Gemeinsame Planung mit Eingabegrenzen

- **FIX:** `SharedPlanningPanel` begrenzt Budgetkategorien auf die serverseitig
  akzeptierten 80 Zeichen sowie eigene Beiträge und Budgetbeträge auf 12
  Zeichen. Explizite `maxLength`-Vorgaben bleiben für Wiederverwendung möglich;
  der persönliche Betrag wird weiterhin vor dem Speichern centgenau validiert.
- **VERIFIKATION:** Mobile-Strukturtests **21/21 PASS**, zentrale Regression
  **1055/1055 PASS**; der erforderliche Expo-PWA-Export wurde über das lokale
  `mobile`-CLI mit anschließender PWA-Aufbereitung erfolgreich erneuert.
- **ABGRENZUNG:** Die Grenze verhindert überlange UI-Eingaben, ersetzt aber
  nicht die serverseitige Validierung. Zwei-AVD-Folgefluss und iOS unter
  Windows bleiben unverändert **BLOCKED/NOT_RUN** bzw. **NOT_RUN**.

## Massgeblicher aktueller Nachtrag 01.12.2026 - Planungsfelder vollständig begrenzt

- **FIX:** Auch die lokale Kosten-, Haustier-, Zukunfts-, Fahrzeug- und
  Familienplanung verwendet jetzt explizite Eingabegrenzen: 80 Zeichen für
  Namen, 100 für Zukunftsszenarien, 12 für Eurobeträge, 10 für ISO-Daten und
  3 für die Szenariomonate. Die Grenzen ergänzen die bereits vorhandenen
  SQLite-Validierungen und verhindern abgeschnittene bzw. unkontrolliert lange
  Eingaben in den echten Produktpanels.
- **VERIFIKATION:** Mobile-Strukturtests **21/21 PASS**, zentrale Regression
  **1055/1055 PASS** und Syntaxprüfung der vier geänderten JavaScript-Dateien
  erfolgreich.
- **ABGRENZUNG:** Die fachliche Geräteabnahme der Planungsformulare und der
  vollständige Zwei-AVD-Lauf bleiben wegen `emulator-5556` offen.

## Massgeblicher aktueller Nachtrag 02.12.2026 - x86_64-AVD und Native-UI-Harness

- **FIX:** Der Android-Debug-Build für die beiden lokalen x86_64-AVDs wurde mit
  `gradlew.bat assembleDebug -PnewArchEnabled=false -PreactNativeArchitectures=x86_64`
  erfolgreich erstellt. Die APK enthält `lib/x86_64/libreactnative.so`;
  SHA-256:
  `51AFA7EB320353F66EC9D4F65DA605EF2B7A636FF3C09E0F43A4B19EDF4E9CEF`.
  Beide Geräte waren als `device` verbunden, die echte App lief und zeigte
  `Meine Finanzen`, `Mehr` und `Start`; keine System-UI-ANR wurde beobachtet.
- **FIX:** Der Native-UI-Runner leert synthetische Textfelder vor der ADB-
  Eingabe, wartet auf langsam nachladende Haushaltsformulare und Shared-
  Navigation und erkennt native Bestätigungsbuttons case-insensitiv. Die
  Änderungen bleiben auf den test-only Runner beschränkt.
- **PASS:** Gezielt bestehen Konto-/Berechtigungsfluss und Owner-Session mit
  jeweils **1/1 PASS**. Im vollständigen Lauf bestanden `member-session`,
  `shared-account-permission` und `offline-replay`; die sichtbaren nativen
  Dialogbestätigungen für Löschen und Rechteentzug wurden ausgeführt.
- **AKTUELLER GESAMTSTATUS:** Der vollständige Native-UI-Lauf meldete
  **3 PASS, 1 FAIL, 4 NOT_RUN, 0 BLOCKED**. `concurrent-conflict`,
  `delete-sync`, `revoke-access` und `household-separation` liefern wegen
  fehlender unabhängiger Szenario-Isolation noch keinen belastbaren Abschluss;
  der Lauf gilt nicht als 8/8-PASS.
- **OFFENE BLOCKADE:** Der Runner verwendet weiterhin eine gemeinsame
  synthetische In-Memory-Testsession. Nach Rechteentzug oder Unterpanel-
  Änderungen sind nachfolgende Szenarien fachlich beeinflusst. Es wurde kein
  automatisches Zurücksetzen und keine automatische Löschung bestehender
  Testobjekte eingeführt. Der unabhängige Zwei-AVD-Nachweis bleibt
  **NOT_RUN**; iOS unter Windows bleibt **NOT_RUN**.
- **VERIFIKATION:** Node-Syntaxprüfung, gezielte Android-/Harness-Tests
  **6/6 PASS** und zentrale Regression **1057/1057 PASS**; keine App-, AVD-
  oder Datenbankdaten wurden gelöscht.

## Massgeblicher aktueller Nachtrag 02.12.2026 - aktuelle Produktgalerie

- **PASS:** Die echte Expo-PWA wurde mit
  `scripts/capture-current-product-gallery.cjs` in einer isolierten Edge-
  Instanz aus `mobile/dist` bedient. Der synthetische Mehrmonats-Haushalt
  erzeugte **10/10** aktuelle Aufnahmen ohne Browserdialoge oder
  JavaScript-/Konsolenfehler.
- **PASS:** Die Aufnahmen decken Start, Finanzen, Erfassung, Planung, Mehr und
  Darstellung ab; Desktop `1440x1100` und Smartphone `390x844` sowie Hell- und
  Dunkelmodus sind im Maschinenmanifest mit Fixture, Quellcommit und SHA-256
  verknüpft. Vertragstest: **10/10 PASS**.
- **ABGRENZUNG:** Dies ist ein aktueller Browser-/PWA-Nachweis der echten App,
  keine Designvorschau und kein iOS-Hardwaretest. iOS unter Windows bleibt
  `NOT_RUN`; Android wird separat über die beiden AVD-Nachweise bewertet.

## Massgeblicher aktueller Nachtrag 02.12.2026 - unabhängige Native-Zwei-AVD-Abnahme

- **PASS:** Der vollständige unabhängige Lauf `node scripts/run-two-avd-native-ui-isolated.cjs` besteht mit **8/8 PASS, 0 FAIL, 0 NOT_RUN, 0 BLOCKED**. Die acht synthetischen Szenarien wurden sichtbar auf `emulator-5554` und `emulator-5556` ausgeführt: Sitzungen, Kontofreigabe, Konflikt, Offline-Replay, Löschung, Rechteentzug und Haushaltstrennung.
- **ISOLATION:** Vor jedem Szenario startet der Orchestrator einen frischen loopback-only Backendprozess mit `DB_PATH=:memory:` und prüft, dass der Testport frei ist. `persistentDataTouched: false` und `appDataReset: false` sind Bestandteil des maschinenlesbaren Berichts; `pm clear`, Wipe, Cloud-Zugangsdaten und produktive Pfade werden nicht verwendet.
- **FIX:** Die Rechteentzugsprüfung unterscheidet die immer sichtbare Bereichsüberschrift vom geschützten Haushaltsdatensatz und bestätigt nach der Aktualisierung, dass `Synthetic two-user household` nicht mehr sichtbar ist.
- **VERIFIKATION:** Syntaxprüfungen und Android-/Harness-Tests **7/7 PASS**; zentrale Regression `node scripts/run-full-regression.cjs` **1060/1060 PASS**. Keine App-, AVD- oder Datenbankdaten wurden gelöscht.
- **AKTUELLER MATRIX-STATUS:** Phase 2 (Cloud/Offline/Synchronisierung) und Phase 3 (persönlicher/gemeinsamer Haushalt) haben damit den sichtbaren synthetischen Zwei-AVD-Nachweis **PASS**. iOS unter Windows, reale Geräte, Kamera und echte Audioquelle sind **NOT_RUN**; Cloud-Default, Deployment und Produktivbetrieb bleiben ausgeschlossen.

## Massgeblicher aktueller Nachtrag 02.12.2026 - Android-Artefakt und Release-Fail-Closed

- **HÄRTUNG:** Die Gradle-Signaturprüfung erkennt neben direkten Release-
  Aufgaben auch qualifizierte `:app:build`, `:app:assemble` und `:app:bundle`-
  Aufgaben. Ohne geschützte lokale Test-Signaturvariablen wird fail-closed
  abgebrochen; Debug-Aufgaben bleiben ohne diese Variablen möglich.
- **PASS:** Der Negativtest `gradlew.bat :app:build` ohne geschützte
  `HAUSHALTSAPP_TEST_*`-Variablen endete erwartungsgemäß mit dem geschützten
  Konfigurationsfehler. Keine Signaturwerte wurden protokolliert oder erzeugt.
- **PASS:** Der x86_64-Debug-APK wurde mit dem bestehenden lokalen Gradle-Cache
  verifiziert. Paket `app.haushalt.planer.test`, Version `0.1.0-test`,
  SHA-256 `51AFA7EB320353F66EC9D4F65DA605EF2B7A636FF3C09E0F43A4B19EDF4E9CEF`.
  Das ist ein lokales Testartefakt, keine Produktionsfreigabe.
- **VERIFIKATION:** Android-Signatur-/Pakettests **3/3 PASS** und PWA-
  Verpackungstest **1/1 PASS**. iOS/Apple-Toolchain, echte Smartphone-
  Installation und produktive Release-Signierung bleiben **NOT_RUN** bzw.
  geschützt offen.

## Massgeblicher aktueller Nachtrag 02.12.2026 - Responsive Finanzkennzahlen

- **FIX:** Die drei Startseiten-Kennzahlen reduzieren auf Smartphone-Breiten
  bis 420px ihre Schriftbreite kontrolliert, bleiben einzeilig und zeigen
  lange österreichische Eurobeträge vollständig. Der zuvor sichtbare Wert
  `€ 1.200,...` ist damit behoben.
- **PASS:** Der echte PWA-Produktlauf wurde nach dem Fix mit synthetischer
  Fixture und Quellcommit `36362b3` in Edge wiederholt: **10/10** aktuelle
  Aufnahmen, keine Dialoge und keine Browser-/JavaScriptfehler. Die korrigierte
  Smartphone-Ansicht ist im aktuellen Galerie-Manifest verknüpft.
- **VERIFIKATION:** Mobile-UI-Strukturtests **23/23 PASS**, Galerievertrag
  **3/3 PASS**, zentrale Regression **1061/1061 PASS**. Keine fachliche
  Finanzlogik oder Sicherheitsgrenze wurde geändert.

## Massgeblicher aktueller Nachtrag 02.12.2026 - Dark-Mode-Kontrast

- **FIX:** Getönte Flächen der dunklen Palette verwenden jetzt akzentbezogene
  dunkle Oberflächen. Haupttext bleibt auf Bereichsschalter und Infoflächen
  lesbar; die bestehenden Auswahl- und Primärflächen behalten ihre
  kontrastgesicherten Rollen.
- **PASS:** Der echte PWA-Produktlauf mit Quellcommit `6e985ba` erzeugte nach
  dem Fix **10/10** aktuelle synthetische Aufnahmen ohne Dialoge oder
  Browser-/JavaScriptfehler. Die aktualisierte Smartphone-Dunkelansicht ist
  im Manifest mit SHA-256 dokumentiert.
- **VERIFIKATION:** Der Kontrasttest deckt alle vier Akzentfarben in Hell- und
  Dunkelmodus ab; zentrale Regression **1061/1061 PASS**. Keine Finanzlogik,
  Benutzertrennung oder Sicherheitsregel wurde verändert.

## Massgeblicher aktueller Nachtrag 02.12.2026 - Hero-Kontrast aller Akzentfarben

- **FIX:** Hero-Unterzeilen verwenden auf der Primärfläche die
  kontrastgesicherte `onPrimary`-Rolle. Die Darstellung bleibt damit auch bei
  der Korallen-Akzentfarbe und kleiner Schrift lesbar.
- **PASS:** Kontrastberechnung für Teal, Blau, Violett und Koralle in Hell- und
  Dunkelmodus sowie echte PWA-Aufnahme mit Quellcommit `13c9ba7`: **10/10**
  synthetische Galerieaufnahmen, 0 Dialoge, 0 Browser-/JavaScriptfehler.
- **VERIFIKATION:** Mobile-UI-Strukturtests **24/24**, zentrale Regression
  **1062/1062 PASS**. Keine Finanzlogik, Benutzertrennung oder
  Sicherheitsregel wurde geändert.
## Massgeblicher aktueller Nachtrag 02.12.2026 - automatisierter PWA-Accessibility-Audit

- **PASS:** Die echte Expo-PWA wurde mit
  `scripts/current-pwa-accessibility-audit.cjs` auf sechs Bereichen (Start,
  Finanzen, Erfassen, Planung, Mehr und Darstellung) in Edge bei `390x844`
  bedient. Der Lauf verwendete ausschliesslich die synthetische Fixture
  `synthetic-multimonth-household-v1` und meldete **148** sichtbare Controls,
  **0** unbenannte Controls, **0** Fokusfehler, **11** deaktivierte Controls und
  **0** Browser-/JavaScriptfehler.
- **NACHWEIS:** Der maschinenlesbare Bericht liegt in
  `docs/ui-screenshots/current-pwa-accessibility-audit-2026-12-02.json` und ist
  mit Quellcommit `13c9ba7`, Viewport und Fixture-Version verknuepft.
- **ABGRENZUNG:** Dies ist ein automatisierter Accessible-Name-/Tastaturfokus-
  Smoke-Test der PWA, keine manuelle Screenreader-Abnahme. iOS, echte
  Smartphones und die manuelle Screenreader-Pruefung bleiben unter Windows
  `NOT_RUN`.
- **VERIFIKATION:** Der Vertragstest besteht mit **2/2 PASS**; die zentrale
  Regression nach Aufnahme des Nachweises umfasst **1064/1064 PASS**.

## Massgeblicher aktueller Nachtrag 03.12.2026 - vollstaendige isolierte Native-Zwei-AVD-Abnahme

- **FIX:** Der isolierte Orchestrator wartet nach jedem App-Neustart auf eine
  belastbare native Navigation (`Mehr`) und startet jede Szenario-Backendinstanz
  weiterhin frisch mit `DB_PATH=:memory:`. Der Native-Runner erzwingt im
  ausdruecklich gesetzten Testmodus eine sichtbare Abmeldung dieser
  Geraetesitzung und beginnt die langen Rechte-/Kontenbereiche nach der
  Haushaltsauswahl wieder am Panelanfang. Dadurch werden keine alten Sitzungen
  oder Scrollpositionen als neuer Szenariozustand fehlinterpretiert.
- **PASS:** Der vollstaendige Lauf nach Commit `4bf931b` besteht mit **8/8 PASS,
  0 FAIL, 0 NOT_RUN, 0 BLOCKED** auf `emulator-5554` und `emulator-5556`.
  Bestanden wurden Owner-/Member-Sitzung, Kontofreigabe, konkurrierender
  Konflikt, Offline-Replay, bestaetigte Loeschung, Rechteentzug und
  Haushaltstrennung.
- **ISOLATION:** Der maschinenlesbare Bericht meldet
  `syntheticOnly: true`, `persistentDataTouched: false`, `appDataReset: false`
  und `backendStorage: :memory: fresh process per scenario`. Es wurden weder
  `pm clear` noch Wipe, Cloud-Zugangsdaten, produktive Pfade oder automatische
  Loeschungen verwendet.
- **FIXTURE/PLATTFORM:** Verwendet wurden der Manifeststand
  `android-ui-scenarios-v1`, die Test-App `app.haushalt.planer.test`,
  `emulator-5554` als Owner und `emulator-5556` als Member; Cloud-Backup war
  deaktiviert und das Backend loopback-only.
- **VERIFIKATION:** `node scripts/run-full-regression.cjs` besteht mit
  **1064/1064 PASS**; Syntaxpruefungen, `git diff --check` und die Android-
  Harness-Vertragstests **5/5 PASS**. Der aktuelle native UI-Gesamtstatus ist
  damit fuer die beiden vorhandenen AVDs **PASS**.
- **OFFENE GRENZEN:** iOS/Apple-Toolchain unter Windows, reale Smartphones,
  Kameraaufnahmen und eine echte Audioquelle bleiben ehrlich **NOT_RUN**.
  Cloud-Default, Deployment, Produktivmigration, `main` und kostenpflichtige
  Dienste bleiben ausgeschlossen.

## Aktueller Matrix-Abgleich 03.12.2026

Der ältere Kurzblock `Konsolidierte aktuelle Qualitätsmatrix – 01.12.2026`
bleibt als historischer Zwischenstand erhalten. Für die Gegenwartsbewertung
überschreibt der Native-Nachtrag vom 03.12.2026 dessen offene Zwei-AVD-Lücke:
Phase 2 und Phase 3 haben auf den beiden vorhandenen AVDs den sichtbaren
synthetischen Nachweis **PASS** mit **8/8**. Die verbleibenden praktischen
Grenzen sind iOS/Apple-Toolchain, reale Geräte, Kamera, echte Audioquelle und
manuelle Screenreader-Abnahme; sie bleiben **NOT_RUN** und sind keine
fehlenden lokalen Codearbeiten.

## Massgeblicher aktueller Nachtrag 03.12.2026 - vollstaendige echte PWA-Produktgalerie

- **PASS:** `scripts/capture-current-complete-gallery.cjs` hat die aktuelle
  Expo-PWA aus `mobile/dist` mit der synthetischen Fixture
  `synthetic-multimonth-household-v1` in Edge bedient und **52/52** Aufnahmen
  ohne Dialoge oder Browser-/JavaScriptfehler erzeugt.
- **ABDECKUNG:** Die Galerie umfasst 23 erreichbare App-Routen jeweils im
  Desktop-Viewport `1440x1100` in Hell- und Dunkelmodus sowie sechs
  repräsentative mobile Webansichten im Viewport `390x844`. Erfasst sind neben
  Start, Finanzen, Erfassen, Planung und Mehr auch gemeinsamer Haushalt,
  Journal, Budgets, Sparziele, Einkaufsliste, Haustier-, Fahrzeug- und
  Familienplanung, Dokumente, Kredite, Kategorien, Einrichtung, Darstellung
  und Startseitenanpassung.
- **NACHWEIS:** Maschinenmanifest und Galerie liegen in
  `docs/ui-screenshots/current-complete-product-gallery-2026-12-03.json` und
  `docs/ui-screenshots/current-complete-product-gallery-2026-12-03.html`.
  Jeder PNG-Pfad, die Abmessung und der SHA-256-Hash werden durch
  `scripts/current-complete-gallery.test.cjs` geprüft; die Galerie trägt den
  Quellcommit `8efcf42` und enthält keine echten Finanzdaten oder Secrets.
- **GATE:** Nach Aufnahme des Galerie-Vertragstests besteht die zentrale
  Regression aktuell mit **1072/1072 PASS** (Root CJS 657/657, Root ESM
  12/12, Mobile CJS 21/21, Mobile ESM 296/296, Backend 86/86).
- **ACCESSIBILITY:** Der vollständige mobile Browser-Smoke-Test bei `390x844`
  bestätigt 573 sichtbare Controls, 0 unbenannte Controls, 0 Fokusfehler und
  0 Browser-/JavaScriptfehler. Der automatisierte Nachweis ist mit Commit
  `8efcf42` verknüpft; manuelle Screenreader-/iOS-Abnahme bleibt `NOT_RUN`.
- **ABGRENZUNG:** Die sechs schmalen Aufnahmen sind mobile Browser-Webansichten
  und kein iOS-Nativnachweis. iOS/Apple-Toolchain, reale Smartphones, Kamera,
  echte Audioquelle und manuelle Screenreader-Abnahme bleiben unter Windows
  **NOT_RUN**. Android-Nativnachweise stehen separat in der Galerie und im
  8/8-Zwei-AVD-Nachweis.
- **UX-KLARHEIT:** Der nicht synchronisierte Menüpunkt und Bildschirm heißen
  jetzt ausdrücklich **„Lokaler Planungsentwurf“** und nennen die Speicherung
  nur auf diesem Gerät. Die serverseitig versionsgebundene **„Gemeinsame
  Planung“** bleibt als eigener Bereich getrennt.

## Massgeblicher aktueller Nachtrag 03.12.2026 - Accessibility-Abdeckung aller PWA-Routen

- **PASS:** Der vollständige Accessibility-Smoke-Test wurde von sechs
  Hauptbereichen auf alle 23 erreichbaren Galerie-Routen erweitert. Bei
  `390x844` wurden **573 sichtbare Controls**, **0 unbenannte Controls**, **0
  Fokusfehler** und **0 Browser-/JavaScriptfehler** geprüft.
- **NACHWEIS:** Der Bericht steht in
  `docs/ui-screenshots/current-complete-pwa-accessibility-audit-2026-12-03.json`;
  der Vertragstest `scripts/current-complete-accessibility.test.cjs` prüft
  Route-Reihenfolge, Fixture, Commitbindung, Vollständigkeit und Nullfehler.
- **ABGRENZUNG:** Der automatisierte Accessible-Name-/Fokuslauf ersetzt keine
  manuelle Screenreader-Abnahme. iOS/Apple-Toolchain und reale Geräte bleiben
  unter Windows **NOT_RUN**.

## Massgeblicher aktueller Nachtrag 03.12.2026 - PWA-Artefakt und Updatevertrag

- **PASS:** `npm.cmd --prefix mobile run pwa:build` erzeugt die aktuelle echte
  Expo-PWA; `node scripts/actual-pwa.test.cjs` und `node scripts/check-pwa.cjs`
  bestehen. Der buildabhängig versionierte Service Worker trägt Version
  `d4953c1f1e6eebda` und cached ausschließlich zehn explizit dokumentierte
  Shell-/Bundle-Dateien einschließlich SQLite-WASM, niemals Backup-, Session-
  oder Autorisierungsdaten.
- **NACHWEIS:** Das hashbare Artefaktmanifest liegt in
  `docs/ui-screenshots/current-pwa-artifact-2026-12-03.json`; der Vertragstest
  `scripts/current-pwa-artifact.test.cjs` prüft Version, Allowlist, Pfadsicherheit,
  Bytezahl, SHA-256 und die Cache-Ausschlussregeln ohne Abhängigkeit von
  `mobile/dist`. Der direkte Byte-/Service-Worker-/Manifest-Abgleich gegen den
  lokalen Export läuft reproduzierbar mit
  `$env:PWA_ARTIFACT_REQUIRE_DIST='1'; node --test scripts/current-pwa-artifact.test.cjs`.
- **UPDATE:** `mobile/web/pwa-bootstrap.js` registriert den versionierten Service
  Worker mit `updateViaCache: 'none'`, damit ein vorhandener HTTP-Cache den
  Update-Check nicht veraltet. Der Packaging-Test prüft diese Einstellung direkt.
- **PRAXIS:** `scripts/pwa-update-practical-test.cjs` besteht mit **3/3 PASS**
  in einer frischen Edge-Session: aktiver Service Worker, versionierter
  Allowlist-Cache, Reload, echte Versionsrotation mit Entfernung des alten
  Shell-Caches und 0 Browser-/JavaScriptfehler.
- **REPORT:** Der maschinenlesbare Laufzeitnachweis liegt in
  `docs/ui-screenshots/current-pwa-install-update-2026-12-03.json` und ist an
  Fixture, Commit, Browser, Service-Worker-Version und Cache-Allowlist gebunden.
- **SPEICHER:** `scripts/pwa-storage-practical-test.cjs` besteht mit **4/4 PASS**
  in zwei frischen Edge-Tabs. Der echte `webDocumentStore.mjs`-Browserpfad
  bestätigt Lesen nach Schreiben im zweiten Tab, parallele Schreibvorgänge,
  fail-closed Größen- und Pfadgrenzen sowie 0 Browser-/JavaScriptfehler.
- **SPEICHERREPORT:** Der Nachweis liegt in
  `docs/ui-screenshots/current-pwa-storage-2026-12-03.json`; er enthält nur
  synthetische Dokumentnamen und bindet Fixture, Commit, Browser und Tabzahl.
- **ABGRENZUNG:** Dies ist ein lokaler synthetischer Testartefakt-Nachweis,
  keine produktive Signierung, Veröffentlichung oder iPhone-Installation.
  Geschützte Android-Release-Signierung und iOS bleiben separat offen bzw.
  **NOT_RUN**.

## Maßgeblicher aktueller Nachtrag 04.12.2026 - Recovery und Harness

- Die beiden AVDs wurden nach dem historischen System-UI-/Launcher-ANR ohne
  Wipe oder `pm clear` wiederhergestellt; beide meldeten danach `device` und
  keine sichtbaren ANR-Fenster.
- Der Native-Runner setzt vor dem Speichern reproduzierbar die Scrollposition
  zurück; der isolierte Orchestrator behandelt seine ADB-Ready-Antwort korrekt.
- Der anschließende Konfliktversuch blieb **NOT_RUN**, weil nach synthetischer
  Eingabe am zweiten AVD kein stabil sichtbarer Speichern-Selector bzw. keine
  frische synthetische Sitzung vorlag. Der Zwei-AVD-Nachweis bleibt offen und
  wird nicht als 8/8 bewertet.
- **GATE:** `node scripts/run-full-regression.cjs` **1074/1074 PASS**;
  Android-/Mobile-Harness-Tests **32/32 PASS**, Secret-Scan, Syntaxprüfung,
  Audit (**0 vulnerabilities**) und Diff-Check PASS.

## Aktueller Native-Konflikt-Nachweis 04.12.2026

- Der isolierte Lauf fuer `concurrent-conflict` besteht mit **1/1 PASS**,
  **0 FAIL**, **0 NOT_RUN** auf beiden AVDs.
- Verifiziert wurden frisches loopback-only In-Memory-Backend, beide
  synthetischen Testpersonen, gemeinsame Buchung, konkurrierende Edits,
  Synchronisierung, Konfliktdialog und Serververgleich. Der vollstaendige
  8-Szenarien-Lauf bleibt davon getrennt offen.

## Massgeblicher aktueller Nachtrag 05.12.2026 - Native-Harness-Haertung

- **PASS:** `node scripts/run-full-regression.cjs` besteht nach den aktuellen
  Runner-/Accessibility-Aenderungen mit **1075/1075 PASS**. Die gezielten
  Android-Szenariovertraege bestehen mit **5/5 PASS**, die Mobile-Strukturtests
  mit **28/28 PASS**; Syntax- und `git diff --check` sind ebenfalls PASS.
- **FIX:** Der gemeinsame Kontenbereich besitzt einen echten Scroll-Anker und
  die test-only UI bietet den expliziten Sprung `Gemeinsame Konten oeffnen`.
  Der Native-Runner wartet bei erzwungener Wiederanmeldung ausreichend lange
  auf den realen Logout am Ende der langen Seite, meldet einen fehlenden
  Selektor fail-closed und legt das tiefe Haushaltsbuchungsformular begrenzt
  frei, bevor synthetische Eingaben erfolgen.
- **PASS (letzter belastbarer Einzelnachweis):**
  `shared-account-permission` wurde isoliert mit **1/1 PASS**, **0 FAIL** und
  **0 NOT_RUN** auf den beiden vorhandenen AVDs bis zum Wechsel privat/gemeinsam
  und zur Rueckkehr auf privat bedient. Nachfolgende Runner-Haertungen wurden
  lokal statisch und durch die Gesamtregression verifiziert, aber noch nicht
  erneut als Geraetelauf abgeschlossen.
- **NOT_RUN:** Der letzte belastbare Offline-Einzelversuch erreichte Login,
  Haushaltsauswahl und den Beginn der Buchungssequenz, blieb aber beim tiefen
  Buchungsformular an der Accessibility-Scrollstrecke stehen. Ein anschliessender
  Wiederholungsversuch endete ohne maschinenlesbaren Runner-Bericht (Pipe-Abbruch)
  und wird nicht als PASS gewertet. Der vollstaendige sichtbare Zwei-AVD-Lauf
  bleibt deshalb fuer Offline-Replay, Loeschung, Rechteentzug und Trennung offen.
- **PLATTFORMGRENZE:** Der ADB-Daemon war beim letzten lokalen Folgecheck nicht
  erreichbar; iOS/Apple-Toolchain, reale Geraete, manuelle Screenreader-, Kamera-
  und Audioabnahme bleiben unter Windows **NOT_RUN**. Keine Produktionsdaten,
  Secrets, Wipes oder automatischen Loeschungen wurden verwendet.
## Aktueller Harness-Nachtrag 04.12.2026 – Sitzungswiederherstellung und Isolierung

- **PASS:** Der Native-Runner wartet bei der test-only Sitzungswiederherstellung
  auf den React-Zustand und schliesst einen asynchron erscheinenden Hinweis
  `Sitzung nicht wiederhergestellt` vor dem synthetischen Login. Der isolierte
  Orchestrator setzt den Loopback-Port auf beiden AVDs mit `adb reverse` und
  verwendet weiterhin pro Szenario einen frischen `:memory:`-Backendprozess.
- **PASS:** `node scripts/run-full-regression.cjs` **1075/1075**; die ergänzten
  Android-/Mobile-Struktur- und Harness-Prüfungen bestehen **33/33**.
  Mobile-Audit **0 vulnerabilities**, Secret-Pattern-Scan **0 Hochrisiko-
  Treffer**, Syntax- und Diff-Check PASS.
- **NACHWEIS:** Ein gezielter isolierter Lauf erreichte nach dem Fix beide
  synthetischen Login-Schritte, den gemeinsamen Haushalt und die Haushaltsauswahl.
  Das tiefer liegende Kontoformular blieb wegen der langsamen Accessibility-
  Scrollstrecke im verfügbaren Szenario-Timeout **NOT_RUN**. Das ist kein
  fachlicher PASS und wird nicht als Berechtigungsabnahme gewertet.
- **OFFEN:** Der vollständige sichtbare 8-Szenarien-Zwei-AVD-Lauf für Konto-
  Berechtigung, Offline-Replay, Löschung, Rechteentzug und Haushaltstrennung;
  iOS/Apple-Toolchain, echte Geräte, manuelle Screenreader-, Kamera- und
  Audioabnahme bleiben unter Windows **NOT_RUN**. Produktivbetrieb, Cloud-Default,
  Deployment, Migration und echte Finanzdaten bleiben ausgeschlossen.

## Massgeblicher aktueller Nachtrag 05.12.2026 - Native Teilnachweise und offene Reauth-Grenze

- **PASS:** Der reale direkte Zwei-AVD-Runner meldete fuer `shared-account-permission`
  **1/1 PASS** und fuer `offline-replay` **1/1 PASS**, jeweils auf
  `emulator-5554` und `emulator-5556`. Verifiziert wurden synthetische
  Konto-Freigabe privat/gemeinsam/privat sowie Offline-Vormerkung, lokale
  Bestaetigung, Wiederverbindung und Replay. `dataReset: false` blieb aktiv.
- **PASS:** Der normale Member-Session-Lauf bestand mit **1/1 PASS**. Der
  Native-Runner wurde zusaetzlich gegen verdeckte Activity-Tasks, Rueckkehr aus
  der langen Logout-Suche und verzögert gerenderte Login-Selektoren gehärtet;
  Strukturvertrag **5/5 PASS**, zentrale Regression **1075/1075 PASS**.
- **NOT_RUN:** Der erzwungene Reauth-Zweig blieb auf `emulator-5556` trotz
  mehrerer nichtdestruktiver Fokus-/Startversuche an der Navigation zum
  gemeinsamen Bereich instabil. Das wird nicht als fachlicher Fehler oder PASS
  gewertet; der vollstaendige sichtbare Zwei-AVD-Lauf fuer Konflikt,
  Loeschsynchronisierung, Rechteentzug und Haushaltstrennung bleibt offen.
- **SICHERHEIT/ABGRENZUNG:** Secret-Scan **0 Hochrisiko-Treffer**,
  `git diff --check` PASS; die synthetischen Testdaten blieben lokal. iOS,
  reale Geraete, manuelle Screenreader-, Kamera- und Audioabnahme bleiben unter
  Windows **NOT_RUN**. Es wurden keine Wipes, `pm clear`-Aufrufe,
  Produktionsaktivierungen oder automatischen Loeschungen verwendet.

## Massgeblicher aktueller Nachtrag 05.12.2026 - CurrentFocus-Gate und Emulatorgrenze

- **FIX:** Der Native-Runner wertet eine App nur dann als im Vordergrund,
  wenn `mCurrentFocus`, `mFocusedApp` oder `topResumedActivity` tatsaechlich
  die Test-Activity nennen. Versteckte historische App-Tasks koennen damit
  keinen Launcher-Zustand mehr als bereit maskieren.
- **NACHWEIS:** Strukturvertrag und Syntaxpruefung bestehen nach dem Fix;
  die gezielte Force-Reauth-Wiederholung wurde auf `emulator-5556` korrekt als
  **BLOCKED** mit `Android-System/Launcher meldet ANR` ausgegeben.
- **BLOCKER:** `emulator-5556` zeigt den System-UI-ANR bereits nach einem
  nichtdestruktiven Reboot und erneut beim Kaltstart der Test-App. Der
  vorhandene frische API-35-AVD `HaushaltsappCryptoApi35Fresh2` reproduzierte
  denselben System-UI-ANR auf Port `5558`. Es wurden weder Wipes noch
  `pm clear` oder Datenbankloeschungen verwendet.
- **ABGRENZUNG:** Die belastbaren Teilnachweise `shared-account-permission`
  und `offline-replay` bleiben PASS; der vollstaendige sichtbare Zwei-AVD-
  Nachweis fuer Force-Reauth, Konflikt, Loeschung, Rechteentzug und Trennung
  bleibt wegen des wiederholbaren Emulator-ANR **BLOCKED/NOT_RUN**. iOS,
  reale Geraete, Kamera, Audio und manuelle Screenreader-Abnahme bleiben
  unter Windows **NOT_RUN**.

## Maßgeblicher aktueller Abgleich 06.12.2026 – Matrix und nächste Arbeitspakete

Dieser Abschnitt supersediert die älteren Kurzbewertungen und priorisierten
Arbeitspakete oben, ohne historische Nachweise zu löschen. Der aktuelle Branch
enthält den zuletzt geprüften Produkt-/Harnessstand und den neuen
Finanz-Performance-Test.

| Bereich | Aktueller belastbarer Stand | Offene Grenze |
|---|---|---|
| Technische Regression und Sicherheit | `node scripts/run-full-regression.cjs` **1105/1105 PASS**, Syntaxprüfung PASS, Mobile-Audit **0 vulnerabilities**, Secret-Scan **0 Hochrisiko-Treffer**; 10.000-Buchungen-Performance-Test, Shared-Finance-Dokumentationskonsistenz, Pending-Delete-UI-Projektion, lokale Buchungs-Idempotenz, persistenter lokaler Erfassungsentwurf, Journal-Suche, gespeicherte Dokument-Hashes, fail-closed Kategorie-Referenzen, Haushalts-Existenzguards, gemeinsamer Plan-Existenzguard, Modulpräferenz-Existenzguard, Dokumentimport-Existenzguard, Recovery-Draft-Existenzguard, Journal-Posting-Existenzguard, Darstellungseinstellungs-Guard, Einkaufslisten-Existenzguard, Fixkosten-Lese-Existenzguard, weitere konten-/planungsbezogene Lese-Existenzguards, Berichts-/Sparziel-/Dokument-/Journal-/Kontobuchungslisten-Existenzguards sowie eindeutige Native-UI-Selektoren für private und gemeinsame Erfassung und eine globale Eindeutigkeitsprüfung für literale Native-`testID`s PASS | Kein bekannter reproduzierbarer Fehler im automatisierten Gate; harter nativer Prozessabbruch und iPhone-Abnahme bleiben offen |
| Browser/PWA und visuelles Gate | Aktuelle echte Galerie **52/52 PASS**, am 06.12.2026 aus `mobile/dist` erzeugt; Artefaktmanifest an Quellcommit `87eeff3` und Build `b94b900a228566cb` gebunden; Accessibility **612 Controls, 0 unbenannt, 0 Fokusfehler, 0 Browser-/JavaScriptfehler**; PWA-Update/Quota-Nachweise vorhanden | Manuelle Screenreader- und reale iPhone-Abnahme bleiben offen |
| Native Android | Debug-APK-Build über `scripts/build-android-debug-short-path.ps1` **PASS** (SHA-256 `E8A5188DACFA84C48269E94B85E8718828AF319DB48DEDEC13024D045780A465`); der optionale `-ResetCmakeCache`-Pfad ist recoverable abgesichert; der erneute isolierte Suite-Lauf vom 06.12. endete **0 PASS, 0 FAIL, 5 BLOCKED, 3 NOT_RUN**, weil `emulator-5556` während des Laufs den Android-System-/Launcher-ANR reproduzierte | Vollständiger sichtbarer Zwei-AVD-Lauf bleibt **BLOCKED**; `owner-session`, `shared-account-permission` und `offline-replay` liefen in Timeouts, fünf weitere Szenarien wurden wegen des ANR blockiert. Keine Datenlöschung oder App-Zurücksetzung verwendet |
| Fachfunktionen und Finanzlogik | Plan-/Ist-Trennung, Fälligkeitsanker, Rücklagen, Scope-Trennung, Dokument-Hashprüfung und Synchronisationsverträge automatisiert geprüft | Vollständiger praktischer Rundgang aller Unterseiten und Hardwarepfade bleibt teilweise offen |

Die gemeinsame Haushaltsoberfläche weist die ältere Erfassung-nach-Person-
Übersicht jetzt ausdrücklich vom serverautorisierten Kostenausgleich ab; der
Shared-Finance-Bereich bleibt die einzige Quelle für bestätigte Zahler-,
Aufteilungs- und Transferempfehlungen.

### Prozessgrenzen-Nachweis fuer lokale Erfassungsentwuerfe

- **PASS:** `node --test mobile/tests/bookingRecoveryProcess.test.cjs` prueft
  mit einer synthetischen SQLite-Datei den Exit eines Schreibprozesses vor dem
  Buchungscommit, das Wiederlesen im Folgeprozess, den idempotenten Commit mit
  demselben Vorgangsschluessel und die anschliessende Entwurfsbereinigung.
- **ABGRENZUNG:** Das ist kein nativer Android-Crashnachweis. Der harte
  native Prozessabbruch, iOS und echte Hardware bleiben separat **NOT_RUN**.

## Maßgeblicher aktueller Nachtrag 06.12.2026 - Kreditentwicklung

- **PASS:** `forecastLoanRepayment()` in `mobile/src/phase4Planning.mjs`
  berechnet die Kreditentwicklung centgenau mit monatlicher Zins-/Tilgungs-
  trennung, begrenzter Laufzeit und fail-closed-Verhalten bei einer Rate, die
  die Zinsen nicht deckt. Die Fachtests decken vollständige Tilgung,
  laufzeitbegrenzte Restschuld und den Zinsfehler ab.
- **PASS:** `mobile/src/HomeOverview.js` zeigt die Entwicklung für bis zu drei
  sichtbare Kredite auf der echten Startseite. Fehlende Vertragsdaten werden
  verständlich benannt; es wird keine automatische Buchung und keine
  Bankverbindung behauptet.
- **NACHWEIS:** `mobile/src/phase4Planning.test.mjs` **9/9 PASS**;
  `node scripts/run-full-regression.cjs` **1087/1087 PASS**;
  `npm.cmd --prefix mobile run pwa:build` **PASS** mit Build
  `f1e5f37392a94a74`; aktuelle Galerie **52/52 PASS**, Accessibility
  **588 Controls / 0 unbenannt / 0 Fokusfehler / 0 Browserfehler**, PWA-
  Artefaktmanifest hashkonsistent mit Commit `06cfd02`.
- **FIX:** „Kreditentwicklung“ ist ein reguläres, ausblendbares und
  verschiebbares Startseitenmodul. Reset, Auf-/Ab-Steuerung und Drag-and-drop
  verwenden weiterhin dieselben Layoutfunktionen.
- **FIX:** Die Finanz-/Budget-/Analyseansicht unterstützt jetzt den Zeitraum
  „Jahr“. Die Jahresgrenze beginnt am 1. Jänner, bleibt centgenau und ist in
  der SQLite-Integration mit Jahresbudget und Jahresaggregation verifiziert.
- **OFFEN:** Vollständige praktische Rundgänge, native Zwei-AVD-Konflikt-/
  Lösch-/Rechteentzug-/Trennungssequenzen, iOS/Apple, manuelle
  Screenreader-/Kamera-/Audioabnahme und geschützte Release-Signierung bleiben
  wegen der dokumentierten Plattformgrenzen offen. Die Prognose ist kein
  Ersatz für Vertrags- oder Bankdaten.

### Priorisierte offene Arbeitspakete

1. Nach einer externen Stabilisierung oder Bereitstellung eines responsiven
   Android-Testsystems den vollständigen nativen Konflikt-, Lösch-,
   Rechteentzugs- und Haushaltstrennungslauf erneut sichtbar durchführen. Kein
   Wipe, `pm clear` oder automatisches Löschen als Wiederherstellungsmaßnahme.
2. Die manuelle Abnahme von Screenreader, Großschrift, Tastatur-/Touchpfaden,
   Kamera, echter Audioquelle und iOS nur mit geeigneter Hardware/Toolchain
   durchführen; bis dahin bleibt sie ehrlich **NOT_RUN**.
3. Geschützte Android-Release-Signierung und produktive Betriebsfreigaben
   nicht simulieren: ohne autorisierten Schlüssel bleiben sie **NOT_RUN** bzw.
   außerhalb des Auftrags. Cloud-Default, Deployment und Produktivmigration
   bleiben deaktiviert bzw. ausgeschlossen.

## Maßgeblicher aktueller Nachtrag 06.12.2026 – Safe-Area- und Tastatur-Schutz

- **FIX:** Die echte native App-Shell verwendet jetzt `react-native-safe-area-
  context` mit `SafeAreaProvider` und gemessenen `insets.top`/`insets.bottom`.
  Dadurch werden iOS-Notch, Home Indicator und Android-Systemleisten nicht
  über feste Geräteannahmen behandelt. Der gemeinsame `KeyboardAvoidingView`
  bleibt für iOS-Tastaturen aktiv; Android behält den nativen Resize-Pfad.
- **NACHWEIS:** Der gezielte Mobile-UI-Strukturtest besteht mit **34/34 PASS**;
  die zentrale Regression besteht mit **1090/1090 PASS**. Der PWA-Export ist
  Build `afb3ae6318fc7387`; Galerie, Accessibility und Artefakt sind an
  Quellcommit `fed9243` gebunden. Ein manueller iOS-Tastatur-/Safe-Area-Lauf
  ist unter Windows weiterhin **NOT_RUN**.

## Maßgeblicher aktueller Nachtrag 06.12.2026 – Kreditdetailseite und Produktnachweis

- **FIX:** Die echte Kreditdetailseite verwendet jetzt dieselbe centgenaue,
  fail-closed Tilgungsprognose wie das Startseitenmodul. Sie zeigt bei
  vollständigen Vertragsdaten voraussichtliche Tilgungsdauer, Restschuld und
  Zinskosten; fehlende oder nicht tragfähige Daten werden verständlich als
  nicht verfügbare Prognose benannt.
- **NACHWEIS:** Die zentrale Regression besteht nach der Integration mit
  **1088/1088 PASS**; der gezielte UI-/Fachtest besteht mit **41/41 PASS**.
  Der PWA-Export ist Build `fcc9fee96173821b`; Galerie und Artefakt sind an
  Quellcommit `a375993` gebunden.
- **NACHWEIS:** Die erneuerte echte Produktgalerie enthält **52/52**
  synthetische Aufnahmen, **0 Dialoge** und **0 Browserfehler**. Die
  Accessibility-Abnahme deckt alle 23 Galerierouten mit **588 Controls**,
  **0 unbenannten Controls**, **0 Fokusfehlern** und **0 Browser-/JavaScript-
  fehlern** ab.
- **ABGRENZUNG:** Die Prognose ist eine lokale Information und löst keine
  automatische Zahlung aus. Vollständige native Zwei-AVD-Folgeflüsse,
  iOS/Apple, manuelle Screenreader-/Kamera-/Audioabnahme und geschützte
  Release-Signierung bleiben unverändert BLOCKED bzw. NOT_RUN.

## Maßgeblicher aktueller Nachtrag 06.12.2026 – Report-Validierung

- **FIX:** `getPeriodReport()` validiert jetzt alle nicht-benutzerdefinierten
  Zeiträume gegen `week`, `two_weeks`, `four_weeks`, `month`, `year` und
  `custom`. Unbekannte Werte werden fail-closed mit
  `Ungültiger Auswertungszeitraum` abgewiesen und nicht mehr stillschweigend
  als 7-Tage-Zeitraum interpretiert.
- **NACHWEIS:** `mobile/tests/sqliteIntegration.test.cjs` prüft den Guard für
  einen unbekannten Zeitraum; der zentrale Gate-Lauf besteht mit
  **1087/1087 PASS**. Es wurden keine Datenbestände, Cloud-Flags oder
  produktiven Pfade aktiviert.

## Maßgeblicher aktueller Nachtrag 06.12.2026 – Sparzielverwaltung

- **FIX:** Sparziele können im aktiven privaten oder gemeinsamen Finanzbereich
  bearbeitet werden. Name, Zielbetrag, Anfangsbetrag, Monatsplanung und
  Zieltermin werden gemeinsam validiert und scope-geschützt aktualisiert.
- **FIX:** Ein Sparziel kann nur nach ausdrücklicher UI-Bestätigung entfernt
  werden. Die Datenbank weist das Entfernen fail-closed ab, solange noch
  Einzahlungen existieren; dadurch werden Einzahlungshistorie und mögliche
  Kontorückbuchungen nicht stillschweigend gelöscht.
- **NACHWEIS:** Scope-, Bearbeitungs- und Löschpfade bestehen im gezielten
  Mobile-Lauf mit **35/35 PASS** sowie in der SQLite-Integration. Die zentrale
  Regression bleibt **1090/1090 PASS**.
- **NACHWEIS:** Der PWA-Export nach Commit `5690239` ist Build
  `d925f426165617bf`; die synthetische Galerie besteht mit **52/52** ohne
  Dialoge oder Browserfehler. Die Accessibility-Prüfung umfasst jetzt **590
  Controls**, 0 unbenannte Controls, 0 Fokusfehler und 0 Browser-/
  JavaScriptfehler über 23 Routen.

## Maßgeblicher aktueller Nachtrag 06.12.2026 – Budgetverwaltung

- **FIX:** Budgets können im aktiven privaten oder gemeinsamen Finanzbereich
  nach ausdrücklicher Bestätigung entfernt werden. Der Löschpfad prüft
  Haushalt, Finanzbereich und Benutzerbereich; ein fremder Benutzer kann kein
  Budget entfernen.
- **ABGRENZUNG:** Das Entfernen verändert keine bereits gespeicherten
  Buchungen, Kontostände oder historischen Auswertungen.
- **NACHWEIS:** Die Budget-Scope- und Löschprüfung ist im gezielten
  Mobile-/SQLite-Lauf enthalten (**35/35 PASS**); die zentrale Regression
  besteht mit **1090/1090 PASS**.
- **NACHWEIS:** Nach Commit `d7808a3` besteht der PWA-Export mit Build
  `7a3db25236068c59`, die Galerie mit **52/52** ohne Dialoge/Fehler und die
  Accessibility-Prüfung mit **595 Controls**, 0 unbenannten Controls,
  0 Fokusfehlern und 0 Browser-/JavaScriptfehlern über 23 Routen.

## Maßgeblicher aktueller Nachtrag 06.12.2026 – Kreditverwaltung

- **FIX:** Kredite können im aktiven privaten oder gemeinsamen Finanzbereich
  nach ausdrücklicher Bestätigung entfernt werden. Der Pfad ist
  scope-geschützt und entfernt ausschließlich die lokale Kredit-/Prognosezeile;
  vorhandene Buchungen bleiben unverändert.
- **NACHWEIS:** Fremdbenutzer-Schutz und erfolgreicher Besitzer-Löschpfad sind
  in der SQLite-Integration sowie im gezielten Mobile-Lauf (**35/35 PASS**)
  verifiziert. Die zentrale Regression bleibt **1090/1090 PASS**.
- **NACHWEIS:** Nach Commit `9c03c0b` besteht der PWA-Export mit Build
  `dc20830f5ba93c6a`, die Galerie mit **52/52** ohne Dialoge/Fehler und die
  Accessibility-Prüfung mit **596 Controls**, 0 unbenannten Controls,
  0 Fokusfehlern und 0 Browser-/JavaScriptfehlern über 23 Routen.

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

## Maßgeblicher aktueller Nachtrag 06.12.2026 – Gemeinsamer Plan-Existenzguard

- **FIX:** `getJointPlan()` prüft jetzt vor dem Anlegen oder Lesen der
  gemeinsamen Plan-Tabellen, ob der Haushalt existiert. Beiträge, Budgetzeilen
  und Löschvorgänge laufen dadurch über denselben fail-closed Guard und können
  keine verwaisten `joint_plan`- oder `joint_plan_budgets`-Zeilen für fremde
  Haushalts-IDs erzeugen.
- **NACHWEIS:** Die gezielte SQLite-/Guard-Prüfung besteht mit **15/15 PASS**;
  die zentrale Regression besteht mit **1095/1095 PASS**. Ein gültiger
  synthetischer Haushalt wurde weiterhin erfolgreich gelesen, beschrieben und
  bereinigt; bestehende Testobjekte wurden nicht automatisch gelöscht.
- **ABGRENZUNG:** Der Guard ist lokale Datenintegrität und ersetzt weder den
  offenen nativen Zwei-AVD-Nachweis noch iOS-/Hardwareabnahmen.

## Maßgeblicher aktueller Nachtrag 06.12.2026 – Modulpräferenz-Existenzguard

- **FIX:** `prepareModuleScope()` prüft jetzt vor Migration, Lesen, Schreiben
  und Zurücksetzen der persönlichen Startseitenpräferenzen, ob der Haushalt
  existiert. Die Tabellen ohne Datenbank-Fremdschlüssel können dadurch keine
  verwaisten Modulreihenfolgen oder Sichtbarkeiten für unbekannte Haushalte
  aufnehmen.
- **NACHWEIS:** Die gezielte SQLite-/Guard-Prüfung besteht mit **16/16 PASS**;
  die zentrale Regression besteht mit **1096/1096 PASS**. Ein gültiger
  synthetischer Haushalt wurde weiterhin über Lesen, Umschalten, Sortieren und
  Zurücksetzen geprüft.
- **ABGRENZUNG:** Der Guard betrifft lokale Darstellungseinstellungen; Cloud-
  Default, Deployment und die offenen nativen/iOS-Abnahmen bleiben unverändert.

## Maßgeblicher aktueller Nachtrag 06.12.2026 – Dokumentimport-Existenzguard

- **FIX:** Die beiden direkten lokalen Dokument-Insertpfade prüfen jetzt vor
  der Metadaten-/Importpersistenz, ob der Haushalt existiert. Das schließt die
  Lücke der historischen `local_documents`-Tabelle ohne Fremdschlüssel; ein
  unbekannter Haushalt kann keine verwaiste Dokumentzeile erhalten.
- **NACHWEIS:** Die gezielte SQLite-/Guard-Prüfung besteht mit **17/17 PASS**;
  die zentrale Regression besteht mit **1097/1097 PASS**; npm Audit meldet
  **0 vulnerabilities**. Die gebuchten Belege bleiben durch ihre bestehende
  Buchungstransaktion geschützt.
- **ABGRENZUNG:** Der Pfad bleibt lokal und synthetisch; Cloud-Default,
  Produktivmigration sowie iOS-/Hardwareabnahmen bleiben ausgeschlossen.

## Maßgeblicher aktueller Nachtrag 06.12.2026 – Recovery-Draft-Existenzguard

- **FIX:** Prozessgrenzen-Entwürfe für Buchungen prüfen jetzt sowohl beim
  Speichern als auch beim Lesen die Existenz des Haushalts. Die lokale
  Recovery-Tabelle ohne Fremdschlüssel kann dadurch keine Entwürfe für
  unbekannte Haushalte aufnehmen oder als gültige Wiederherstellung ausgeben.
- **FIX:** Ein bereits verwendeter Entwurfsschlüssel wird bei abweichendem
  Haushalt, Finanzbereich oder Besitzer fail-closed abgewiesen; dadurch kann
  eine Schlüssel-Kollision keinen fremden Recovery-Entwurf überschreiben.
- **NACHWEIS:** Die gezielte SQLite-/Guard-Prüfung besteht mit **18/18 PASS**;
  der separate harte Prozessgrenzen-Test besteht mit **1/1 PASS**; die zentrale
  Regression besteht mit **1098/1098 PASS**. npm Audit meldet **0
  vulnerabilities**.
- **ABGRENZUNG:** `clearBookingOperationDraft()` bleibt ein schlüsselbasierter
  lokaler Aufräumpfad; automatische Löschung, Cloud-Default und produktive
  Migration wurden nicht aktiviert.

## Maßgeblicher aktueller Nachtrag 06.12.2026 – Journal-Posting-Existenzguard

- **FIX:** Einnahmen, Ausgaben und beleggebundene Ausgaben prüfen jetzt vor
  jeder Persistenz innerhalb ihrer SQLite-Transaktion, ob der Haushalt
  existiert. Dadurch werden ungültige Journalbuchungen mit `Haushalt nicht
  gefunden` abgewiesen, bevor Idempotenzschlüssel, Buchung, Kategorien oder
  Belegzeilen geschrieben werden.
- **NACHWEIS:** Die gezielte SQLite-/Guard-Prüfung besteht mit **18/18 PASS**;
  die zentrale Regression besteht mit **1098/1098 PASS**. Der Performance-
  Test besteht isoliert mit 477 ms; npm Audit und Secret-Scan bleiben sauber.
- **ABGRENZUNG:** Die bestehende centgenaue Plan-/Ist-Logik und die
  Bestätigungspflichten wurden nicht verändert.

## Maßgeblicher aktueller Nachtrag 06.12.2026 – Darstellungseinstellungs-Guard

- **FIX:** `getDetailLevel()` und `setDetailLevel()` prüfen jetzt die
  Haushalts-Existenz. `setDetailLevel()` akzeptiert ausschließlich
  `simple`, `standard` oder `detailed`; unbekannte gespeicherte Altwerte werden
  beim Lesen sicher als `standard` behandelt.
- **NACHWEIS:** Die gezielte SQLite-/Guard-Prüfung besteht mit **19/19 PASS**;
  die zentrale Regression besteht mit **1099/1099 PASS**. Die drei gültigen
  Darstellungszustände bleiben nutzbar; kein Daten- oder Cloudpfad wurde
  aktiviert.
- **ABGRENZUNG:** Der Guard betrifft nur lokale Darstellungseinstellungen und
  verändert weder Finanzwerte noch Datenschutz-/Bestätigungslogik.

## Maßgeblicher aktueller Nachtrag 06.12.2026 – Einkaufslisten-Existenzguard

- **FIX:** Lesen, Anlegen, Umschalten und Löschen lokaler Einkaufsartikel
  prüfen jetzt vor dem jeweiligen Datenbankzugriff die Haushalts-Existenz.
  Dadurch liefern unbekannte Haushalte konsistent `Haushalt nicht gefunden`
  statt eines konfigurationsabhängigen Fremdschlüssel- oder Leerlisten-
  Verhaltens.
- **NACHWEIS:** Die gezielte SQLite-/Guard-Prüfung besteht mit **20/20 PASS**;
  die zentrale Regression besteht mit **1100/1100 PASS**. Der gültige
  synthetische Einkaufslistenpfad bleibt vollständig nutzbar.
- **ABGRENZUNG:** Es wurden keine vorhandenen Einkaufsobjekte gelöscht und
  keine Cloud- oder Produktivpfade aktiviert.

## Maßgeblicher aktueller Nachtrag 06.12.2026 – Nichtdestruktive AVD-Recovery

- **NACHWEIS:** Beide AVDs `emulator-5554` und `emulator-5556` waren per ADB
  erreichbar. Ein Reboot ohne `pm clear`, Wipe oder Datenbanklöschung beseitigte
  den System-UI-ANR auf `emulator-5554` vollständig.
- **OFFEN/BLOCKED:** `emulator-5556` meldet nach Reboot, erneutem
  `com.android.systemui`-Force-Stop und einem erneuten Emulatorstart weiterhin
  `mNotResponding=true`. Der vollständige Zwei-AVD-Lauf bleibt deshalb
  **BLOCKED**; der gesunde Einzel-AVD wurde nicht als Zwei-AVD-Abnahme gewertet.
- **SICHERHEIT:** Es wurden ausschließlich nichtdestruktive Neustarts verwendet;
  keine App-Daten, Emulatordaten, Testobjekte oder Cloud-/Produktivpfade wurden
  gelöscht oder aktiviert.

### Maßgeblicher aktueller Nachtrag 06.12.2026 – Fixkosten-Lese-Existenzguard

- **FIX:** `listRecurringCosts` und `listRecurringPlans` prüfen vor der
  jeweiligen SQLite-Abfrage die Existenz des Haushalts. Unbekannte IDs werden
  damit fail-closed mit `Haushalt nicht gefunden` abgewiesen, statt eine leere
  Liste als scheinbar gültiges Ergebnis zu liefern.
- **NACHWEIS:** Fokussierte SQLite-/Guard-Prüfung **21/21 PASS** und zentrale
  Regression **1101/1101 PASS**. Der gültige synthetische Fixkosten-/Kostenplan-
  Leseweg bleibt unverändert nutzbar; keine Cloud-, Produktiv- oder
  Löschpfade wurden aktiviert.

### Maßgeblicher aktueller Nachtrag 06.12.2026 – Weitere Lese-Existenzguards

- **FIX:** Konten, Kredite, Umbuchungen, Saldenkorrekturen, Haustier-,
  Fahrzeug-, Familien- und Szenarioplanung sowie Planungseinträge prüfen vor
  dem Lesen die Existenz des Haushalts. Ungültige IDs liefern damit fail-closed
  `Haushalt nicht gefunden` statt einer konfigurationsabhängigen leeren Liste.
- **NACHWEIS:** Fokussierte SQLite-/Guard-Prüfung **22/22 PASS** und zentrale
  Regression **1102/1102 PASS**. Die synthetischen gültigen Lesewege bleiben
  nutzbar; keine Cloud-, Produktiv- oder Löschpfade wurden aktiviert.

### Maßgeblicher aktueller Nachtrag 06.12.2026 – Berichts-, Sparziel- und Dokument-Lese-Existenzguards

- **FIX:** Berichte, Sparziel- und Einzahlungslisten, lokale Dokumente,
  Belegausgaben, Buchungsjournal sowie kontogebundene Buchungslinks prüfen vor
  dem Lesen die Haushalts-Existenz. Unbekannte IDs werden fail-closed mit
  `Haushalt nicht gefunden` abgewiesen.
- **NACHWEIS:** Fokussierte SQLite-/Guard-Prüfung **23/23 PASS** und zentrale
  Regression **1103/1103 PASS**. Gültige synthetische Lesewege bleiben nutzbar;
  keine Cloud-, Produktiv- oder Löschpfade wurden aktiviert.

### Maßgeblicher aktueller Nachtrag 06.12.2026 – Isolierter Native-Zwei-AVD-Retry

- **NACHWEIS:** `node scripts/run-two-avd-native-ui-isolated.cjs` wurde mit
  frischem In-Memory-Backend und beiden AVDs ausgeführt. Der Bericht meldet
  **0 PASS, 0 FAIL, 5 BLOCKED, 3 NOT_RUN**; `emulator-5556` meldete im
  `member-session`-Schritt den Android-System-/Launcher-ANR. Die drei
  Timeouts betreffen `owner-session`, `shared-account-permission` und
  `offline-replay`.
- **ABGRENZUNG:** Das Ergebnis ist kein Zwei-AVD-PASS. Der Runner verwendete
  ausschließlich `adb reverse`, App-Force-Stop/Neustart und eine neue
  `:memory:`-Backendinstanz. Es wurden keine App-, AVD-, Datenbank- oder
  Testobjekte gelöscht; iOS und reale Hardware bleiben `NOT_RUN`.

### Maßgeblicher aktueller Nachtrag 06.12.2026 – Eindeutige Selektoren im Haushaltsformular

- **FIX:** Private Online-Buchungen und gemeinsame Haushaltsbuchungen verwenden
  nicht mehr dieselben automatisch aus Platzhaltern abgeleiteten `testID`s.
  Beschreibung, Betrag, Kategorie sowie Bearbeiten-/Löschen-Aktionen besitzen
  jetzt eindeutige private bzw. gemeinsame Selektoren. Damit kann der Native-
  Runner nicht mehr versehentlich das private Beschreibungsfeld befüllen und
  anschließend beim gemeinsamen Speichern `Beschreibung fehlt` auslösen.
- **NACHWEIS:** `node --test scripts/android-ui-scenarios.test.cjs
  scripts/mobile-ui-structure.test.cjs` besteht mit **42/42 PASS**; die
  zentrale Regression besteht mit **1105/1105 PASS**. Der zusätzliche Test
  prüft die Eindeutigkeit aller literalen Native-`testID`s im mobilen
  Quellbaum. Der gezielte isolierte
  `owner-session`-Lauf endete mit **0 PASS, 0 FAIL, 0 BLOCKED, 1 NOT_RUN**
  wegen des definierten 90-Sekunden-Native-Runner-Timeouts und wird nicht als
  praktischer Geräte-PASS gewertet.

## Maßgeblicher aktueller Nachtrag 07.12.2026 – Android-Prebuild und Bundlepfade

- **FIX:** Der Expo-Config-Plugin `withReactNativeSvgAndroid` patcht die
  generierte `MainApplication` jetzt über `withMainApplication` und ist damit
  auch bei einem frischen `expo prebuild --platform android --no-install`
  robust. Der Short-Path-Build trennt Bundle-/Gradle-Root, physische
  React-Native-Codegen-Quellen und den kurzen CMake-Node-Modules-Alias ohne
  produktive Flags oder Cloud-Aktivierung.
- **NACHWEIS:** Frischer Expo-Prebuild **PASS**, fokussierte Android-/Runner-
  Tests **48/48 PASS**, `node scripts/run-full-regression.cjs` **1107/1107
  PASS**, Mobile-npm-Audit **0 vulnerabilities**, Secret-Scan **0
  Hochrisiko-Treffer**, `git diff --check` **PASS**. Der lokale Build
  `scripts/build-android-debug-short-path.ps1 -DriveLetter Y:
  -NativeDriveLetter Q: -ResetCmakeCache` endete mit **BUILD SUCCESSFUL**;
  der APK enthält `assets/index.android.bundle`. Aliasse und geschützte
  Prozessvariablen waren danach bereinigt.
- **FIX:** Der native Runner verwendet nun die tatsächlich generierte
  Test-Activity `app.haushalt.planer.test.MainActivity` statt des veralteten
  nicht vorhandenen Activity-Pfads.
- **OFFEN/BLOCKED:** Der erneute isolierte Owner-Flow blieb **0 PASS, 0 FAIL,
  0 BLOCKED, 1 NOT_RUN**. Der direkte Runner startet die App und bestätigt
  den ersten Tap auf `emulator-5554`, aber `emulator-5556` meldet weiterhin
  einen Android-System-/Launcher-ANR. Dies ist kein Zwei-AVD-PASS. Es wurden
  keine App-, AVD-, Datenbank- oder Testobjekte gelöscht; iOS und reale
  Hardware bleiben `NOT_RUN`.

## Massgeblicher aktueller Nachtrag 07.12.2026 - Native-Runner-Scroll und lokaler Fixture-Pfad

- **FIX:** Der test-only Native-Runner sucht nach Abschnittsspruengen jetzt in
  einer begrenzten Abwaerts-/Aufwaerts-/Abwaertsfolge. Damit koennen sowohl
  tiefer liegende Haushaltsbuchungsfelder als auch oberhalb eines sichtbaren
  Kontenbuttons liegende Eingabefelder erreicht werden. Die Formularsuche nach
  der Haushaltsauswahl erhaelt dafuer maximal 90 Sekunden; fehlende Selektoren
  bleiben `NOT_RUN`.
- **NACHWEIS:** `node --check scripts/run-two-avd-native-ui.cjs`, die
  fokussierten Android-/Native-Tests **8/8 PASS** sowie die zentrale Regression
  **1107/1107 PASS**. Ein lokaler Metro-Lauf mit
  `EXPO_PUBLIC_MOBILE_TWO_USER_UI_TEST=1`, loopback-only In-Memory-Backend und
  `adb reverse` bestand fuer `owner-session` und `member-session` jeweils mit
  **1/1 PASS** auf den vorgesehenen AVDs.
- **ABGRENZUNG:** Der eingebettete Standard-APK bleibt ohne Testschalter. Die
  `__DEV__`-geschuetzten synthetischen Testpersonen sind nur im ausdruecklich
  gestarteten lokalen Metro-Fixture-Prozess sichtbar. Die vollstaendige
  isolierte Suite meldete in diesem Nachweis **2 PASS, 0 FAIL, 0 BLOCKED,
  6 NOT_RUN**; Konto-Freigabe, Konflikt, Offline-Replay,
  Loeschsynchronisierung, Rechteentzug und Haushaltstrennung sind deshalb nicht
  als Gesamt-PASS bewertet. Keine App-/AVD-Daten, Testobjekte oder Secrets
  wurden geloescht bzw. transportiert; iOS und reale Hardware bleiben `NOT_RUN`.

## Massgeblicher aktueller Nachtrag 07.12.2026 - Selbststaendiger Metro-Orchestrator

- **FIX:** `scripts/run-two-avd-native-ui-isolated.cjs` startet fuer den
  ausdruecklich isolierten Lauf jetzt selbst den lokalen Expo-Metro-Prozess
  ueber die lokale CLI. Die Prozessumgebung setzt ausschliesslich fuer dieses
  Testfixture `EXPO_PUBLIC_MOBILE_TWO_USER_UI_TEST=1` und die loopback-only
  API-URL; beide AVDs erhalten zusaetzlich ein `adb reverse` fuer Metro. Der
  Runner prueft beide Ports mit Abort-Timeouts und entfernt den Metro-Reverse
  sowie den eigenen Prozess im `finally`-Pfad.
- **NACHWEIS:** Mit `NATIVE_UI_TIMEOUT_MS=30000` und frischem
  `DB_PATH=:memory:`-Backend bestanden `owner-session` und `member-session`
  gemeinsam mit **2/2 PASS**. Der erweiterte synthetische Flow
  `shared-account-permission` bestand mit **1/1 PASS**, einschliesslich
  gemeinsamer Kontoanlage, Freigabe und Rueckschaltung auf privat. Die
  zentrale Regression besteht weiterhin mit **1107/1107 PASS**; der fokussierte
  Android-Szenariotest besteht mit **8/8 PASS**.
- **ABGRENZUNG:** Die vollstaendige Acht-Szenarien-Suite wurde nach dieser
  Orchestrator-Aenderung noch nicht als Gesamtlauf gewertet. Konflikt,
  Offline-Replay, Loeschsynchronisierung, Rechteentzug und Haushaltstrennung
  bleiben deshalb offen, bis jeder Flow erneut sichtbar PASS erreicht. Kein
  `pm clear`, Wipe, Datenbankreset, Testobjekt-Delete, Cloud-/Produktivpfad
  oder Secret-Transport wurde verwendet; iOS und reale Hardware bleiben
  `NOT_RUN`.

## Massgeblicher aktueller Nachtrag 07.12.2026 - Formular-Viewport-Haertung

- **FIX:** Der test-only Native-Runner setzt nach der synthetischen
  Haushaltsauswahl und vor der Buchungsformularsuche den Scrollbereich auf eine
  reproduzierbare Startposition. Betrag und Speichern werden danach mit
  begrenzten formularspezifischen Suchschritten gesucht; langsame
  Accessibility-Dumps auf den AVDs verbrauchen damit nicht den gesamten
  Suchzyklus in der falschen Richtung.
- **NACHWEIS:** Syntaxpruefung und fokussierte Android-Szenariotests bestehen
  mit **8/8 PASS**, die zentrale Regression mit **1107/1107 PASS**. Ein
  anschliessender isolierter Offline-Replay-Versuch erreichte Anmeldung,
  Haushaltsauswahl, Betrag- und Beschreibungseingabe sichtbar, lief beim
  nachfolgenden ADB-/UI-Schritt jedoch in den aeusseren 300-Sekunden-Timeout.
- **ABGRENZUNG:** Daraus wird kein Offline-Replay-PASS abgeleitet. Die fuenf
  erweiterten Native-Flows bleiben offen, bis jeder sichtbar und reproduzierbar
  PASS erreicht. Beide AVDs waren danach weiterhin `device`; keine App-/AVD-
  Daten, Testobjekte oder Secrets wurden geloescht bzw. transportiert.

## Massgeblicher aktueller Nachtrag 07.12.2026 - Native-UI-Timeout-Diagnostik

- **FIX:** Der isolierte Orchestrator startet und prueft nur die AVD-Rollen,
  die das jeweilige Manifest-Szenario benoetigt. Der Native-Runner verwendet
  fuer Scroll-Gesten kurze ADB-Timeouts, tappt bereits gefundene
  Accessibility-Knoten direkt und kann optional nur Metadaten-Fortschritt
  ausgeben. Eingabewerte und ADB-Ausgaben werden dabei nicht protokolliert.
- **NACHWEIS:** Syntaxpruefung und fokussierte Android-Szenariotests bestehen
  mit **8/8 PASS**. Der diagnostische Offline-Replay-Lauf liefert jetzt einen
  strukturierten Bericht; Owner-Login, Haushaltsbereich, Haushalts-Tap und
  Formularaktionen wurden in frueheren Versuchen bis zur Beschreibungseingabe
  beobachtet. Der letzte Lauf blieb nach dem Haushalts-Tap innerhalb des
  nativen Einzelprozesses im 240-Sekunden-Timeout. Die zentrale Regression
  besteht nach diesem Quellstand mit **1107/1107 PASS**.
- **ABGRENZUNG:** Offline-Replay, Konflikt, Loeschsynchronisierung,
  Rechteentzug und Haushaltstrennung bleiben ohne vollstaendigen sichtbaren
  PASS offen. Keine App-/AVD-Daten, Testobjekte oder Secrets wurden geloescht
  bzw. transportiert.

## Massgeblicher aktueller Nachtrag 07.12.2026 - Formularsuche weiter eingegrenzt

- **FIX:** `selectSyntheticHousehold()` fuehrt nach dem direkten Tap auf den
  synthetischen Haushalt keine doppelte Formularsuche mehr aus. Die
  szenariospezifischen Buchungsfunktionen behalten die autoritative,
  fail-closed Suche nach dem Betragsfeld. Der Offline-Replay-Schritt meldet
  zusaetzlich nur datensparsame Phasenmarker.
- **NACHWEIS:** `node --check` fuer beide Native-Runner und der fokussierte
  Android-Szenariotest bestehen mit **8/8 PASS**. Der diagnostische
  `offline-replay`-Lauf mit frischem `:memory:`-Backend endete nach 180
  Sekunden `NOT_RUN`; zuletzt beobachtet wurden Haushaltsauswahl,
  Netzwerk-Trennung und der Beginn der Betragsfeldsuche. Der angrenzende
  `shared-account-permission`-Lauf endete nach 120 Sekunden ebenfalls
  `NOT_RUN` nach erfolgreicher synthetischer Anmeldung und sichtbarem
  gemeinsamen Bereich.
- **AKTUELLER STATUS:** Kein erweiterter Native-Flow wird daraus als PASS
  bewertet. Beide AVDs blieben `device`; Ports und lokale Prozesse wurden im
  Cleanup beendet. Es wurden keine App-/AVD-Daten, Testobjekte oder Secrets
  geloescht bzw. transportiert. Zentrale Regression, Audit und Secret-Scan
  werden fuer diesen Quellstand vor dem Commit erneut ausgefuehrt.

## Massgeblicher aktueller Nachtrag 07.12.2026 - Browser- und Accessibility-Gate

- **NACHWEIS:** Der isolierte Browser-Praxislauf mit frischem Edge-Profil und
  synthetischen lokalen Fixtures besteht mit **2/2 PASS**. Geprueft wurden
  Navigation, Konto, Buchung, Fixkosten, Persistenz sowie Finanzplanung,
  Jahresplan, Budget, Sparziel, Foto-/PDF-Import und die ausdrueckliche
  Belegbestaetigung.
- **NACHWEIS:** Der vollstaendige aktuelle PWA-Accessibility-Lauf wurde auf
  Commit `7ecef62` erneut erzeugt: **23 Routen, 612 Controls, 0 unbenannte
  Controls, 0 Fokusfehler, 0 Browser-/JavaScriptfehler** bei `390x844`.
  Der Bericht liegt in
  `docs/ui-screenshots/current-complete-pwa-accessibility-audit-2026-12-07.json`.
- **ABGRENZUNG:** iOS, echte Screenreader-Hardware und reale Geraete bleiben
  unter Windows `NOT_RUN`; der offene native Zwei-AVD-Folgefluss wird durch
  diesen Browsernachweis nicht ersetzt.

## Massgeblicher aktueller Nachtrag 07.12.2026 - Direkter Sprung zu gemeinsamen Buchungen

- **FIX:** Die echte gemeinsame Haushaltsseite bietet nach der
  Haushaltsauswahl jetzt den sichtbaren Button `Gemeinsame Buchungen öffnen`.
  Er verwendet denselben gemessenen Abschnittssprung wie die gemeinsamen
  Konten; der Buchungsbereich meldet seine Layoutposition explizit. Damit
  werden lange Scrollstrecken fuer Benutzer und test-only Native-Runner
  verkuerzt, ohne Daten-, Berechtigungs- oder Synchronisationslogik zu
  veraendern.
- **NACHWEIS:** Native Struktur-/Szenariotests bestehen mit **8/8 PASS**,
  der Expo-Webexport ist **PASS**, Browser-Praxis **2/2 PASS** und der
  vollstaendige PWA-Accessibility-Lauf bleibt bei **23 Routen, 612 Controls,
  0 unbenannten Controls, 0 Fokusfehlern und 0 Browser-/JavaScriptfehlern**.
  Ein erneuter isolierter Offline-Replay-Versuch blieb wegen der variablen
  AVD-/Accessibility-Ausfuehrung `NOT_RUN`; daraus wird kein nativer PASS
  abgeleitet.
- **ABGRENZUNG:** Die fuenf erweiterten Native-Flows bleiben offen, bis sie
  sichtbar und reproduzierbar PASS erreichen. Keine App-/AVD-Daten,
  Testobjekte oder Secrets wurden geloescht bzw. transportiert.

## Massgeblicher aktueller Nachtrag 07.12.2026 - Native-Speicher-Viewport

- **FIX:** Nach Betrag und Beschreibung scrollt der test-only Runner nicht
  mehr zurueck an den Seitenanfang. Die Suche nach `Haushaltsbuchung speichern`
  startet im aktuellen Formular-Viewport und scrollt nur noch begrenzt in
  Richtung des Buttons; ein datensparsamer Marker kennzeichnet diesen Schritt.
- **NACHWEIS:** Die fokussierten Android-Szenariotests bestehen mit **8/8
  PASS**; die zentrale Regression besteht nach Wiederholung mit **1107/1107
  PASS**. Ein isolierter Offline-Replay-Lauf erreichte mit dem neuen
  Abschnittssprung bereits Betrag, Beschreibung und Sichtbarkeitspruefung,
  blieb aber vor einem vollstaendigen sichtbaren Speicher-/Synchronisations-
  PASS; ein nachfolgender Lauf war wegen variabler AVD-Reaktionszeiten schon
  frueher `NOT_RUN`.
- **ABGRENZUNG:** Kein erweiterter Native-Flow wird als PASS bewertet. Beide
  AVDs und das lokale Cleanup blieben funktionsfaehig; keine Datenloeschung,
  kein Wipe und kein Secret-Transport.

## Massgeblicher aktueller Nachtrag 07.12.2026 - PWA-Speicher und Update

- **NACHWEIS:** Der praktische Browser-Speichertest besteht mit **4/4 PASS**:
  Zwei Tabs lesen einen synthetischen Dokumenteintrag, parallele Schreibungen
  werden zusammengefuehrt, eine 15-MB-Datei wird abgewiesen und ein Pfad mit
  `..` bleibt fail-closed. Der aktuelle Bericht ist
  `docs/ui-screenshots/current-pwa-storage-2026-12-07.json`.
- **NACHWEIS:** Der praktische Install-/Update-Test besteht mit **3/3 PASS**:
  Service-Worker-Installation, Allowlist-Cache und Versionrotation mit
  Entfernung des alten Shell-Caches wurden auf der echten Expo-PWA geprueft.
  Der aktuelle Bericht ist
  `docs/ui-screenshots/current-pwa-install-update-2026-12-07.json`.
- **ABGRENZUNG:** iOS-Installation und echte Apple-Hardware bleiben unter
  Windows `NOT_RUN`; keine produktive PWA- oder Cloud-Aktivierung.

## Massgeblicher aktueller Nachtrag 08.12.2026 - Native Session-/Offline-Retry

- **FIX:** Der test-only Native-Runner stabilisiert den authentifizierten
  Bereich nach dem Login, bevorzugt sichtbare Eingabefelder, begrenzt die
  Formular- und Scrollsuche und wartet native Bestätigungsdialoge ohne lange
  Scrollsuche. Diese Änderungen betreffen keine Fachlogik und keinen
  produktiven Pfad.
- **NACHWEIS:** `owner-session` und `member-session` bestehen aktuell jeweils
  mit **1/1 PASS** auf `emulator-5554` bzw. `emulator-5556`. Beide AVDs melden
  `device`; der Runner verwendet weiterhin ein frisches Loopback-Backend mit
  `DB_PATH=:memory:`.
- **NOT_RUN:** `offline-replay` erreicht Auswahl, Bereichssprung, Betrag,
  Beschreibung und den sichtbaren Speichern-Tap; der anschliessende native
  Dialog-/Viewport-Lauf bleibt wegen variabler AVD-/Accessibility-Reaktion
  `NOT_RUN`. Daraus wird kein Offline-Replay-PASS abgeleitet.
- **ABGRENZUNG:** Keine App-/AVD-Daten, Testobjekte oder Secrets wurden
  gelöscht bzw. transportiert; iOS und echte Apple-Hardware bleiben unter
  Windows `NOT_RUN`.

## Massgeblicher aktueller Nachtrag 08.12.2026 - Native Accessibility-Dump und Navigation

- **FIX:** Der test-only Native-Runner verwendet für UI-Abfragen jetzt den
  komprimierten `uiautomator`-Dump. Zusätzlich unterstützt der Runner die
  aktuelle Produktnavigation `Mehr` -> `Start` -> `Gemeinsamer Finanzbereich`,
  falls der gemeinsame Bereich nicht als eigener Mehr-Menüeintrag erscheint.
- **NACHWEIS:** Die fokussierten Android-Szenariotests bestehen mit **8/8 PASS**;
  Syntaxprüfung und Diff-Check sind PASS. Ein erneuter `owner-session`-Lauf
  besteht mit **1/1 PASS**. Der Offline-Lauf blieb im aktuellen Versuch nach
  Auswahl und Beginn der Betragsfeldsuche wegen variabler AVD-/Accessibility-
  Reaktion nach 180 Sekunden `NOT_RUN`.
- **ABGRENZUNG:** Der Offline-Replay wird weiterhin nicht als PASS bewertet.
  Komprimierte Dumps und Navigations-Fallback ändern ausschließlich den
  test-only Nachweis; Fachlogik, Cloud-Default, Datenbestand und Secrets
  bleiben unverändert.

## Massgeblicher aktueller Nachtrag 08.12.2026 - Native ADB-Timeouts

- **FIX:** UI-Dumps und Scroll-Gesten des test-only Runners laufen jetzt über
  eigene asynchrone, harte ADB-Timeouts. Der native Reset verwendet nur zwei
  begrenzte Gesten; die fachliche Selektorsuche bleibt zusätzlich begrenzt und
  fail-closed.
- **NACHWEIS:** Strukturtests bestehen mit **8/8 PASS**; ein erneuter
  `owner-session`-Lauf besteht mit **1/1 PASS**. Damit blockiert ein hängender
  ADB-Kindprozess nicht mehr den Runner selbst. Der vollständige
  `offline-replay`-Speicher-/Synchronisationsnachweis bleibt `NOT_RUN`.
- **ABGRENZUNG:** Keine produktive Fachlogik, keine Cloud-Aktivierung und kein
  Daten-/Secret-Transport wurden geändert.

## Massgeblicher aktueller Nachtrag 08.12.2026 - Native Harness-Kindprozesse

- **FIX:** Der test-only Native-Runner begrenzt jetzt auch Taps, Texteingaben,
  Tastaturaktionen und Bestätigungsdialoge mit harten ADB-Timeouts. Die
  optionale Re-Authentifizierung sucht das Logout-Element nur noch in einem
  begrenzten Zeitfenster; der isolierte Windows-Orchestrator beendet bei einem
  Szenario-, Metro- oder Backend-Timeout den eigenen Prozessbaum.
- **NACHWEIS:** `node scripts/run-full-regression.cjs` besteht mit
  **1107/1107 PASS**, fokussierte Android-Strukturtests mit **8/8 PASS**,
  Mobile-Audit mit **0 vulnerabilities**, `git diff --check` und der
  Secret-Pattern-Scan mit **0 Hochrisiko-Treffern**. Ein erneuter isolierter
  `offline-replay`-Lauf endet am definierten Szenario-Timeout mit `NOT_RUN`;
  ein sichtbarer Speicher-/Synchronisations-PASS wird weiterhin nicht
  behauptet.
- **ABGRENZUNG:** Die Änderung betrifft ausschließlich den test-only Harness.
  Keine App-/AVD-/Datenbankdaten wurden gelöscht, kein Wipe ausgeführt und
  keine Secrets oder produktiven Cloud-Pfade verwendet.

## Massgeblicher aktueller Nachtrag 08.12.2026 - Native Session- und Form-Timing

- **FIX:** Der test-only Runner liest Ready-Selektoren nach Navigation mit
  einem gemeinsamen Accessibility-Dump, wartet nach einem Bereichswechsel
  länger auf die Session-Wiederherstellung und lässt einen sichtbaren Login
  nach einer erfolglosen Logout-Suche fail-closed, aber ohne den Login-Pfad
  vorzeitig abzubrechen. Nach der Betragseingabe sucht die Formularhilfe
  zuerst in der fachlich passenden Richtung und bestätigt verzögert
  veröffentlichte native Textwerte noch einmal.
- **NACHWEIS:** Die fokussierten Android-Strukturtests bestehen mit **8/8
  PASS**, `node scripts/run-full-regression.cjs` mit **1107/1107 PASS** und
  der isolierte Owner-Flow mit **1/1 PASS** im 120-Sekunden-Fenster. Der
  isolierte `offline-replay` erreicht Auswahl, Bereichssprung, Eingabefeld
  und zwischenzeitlich auch die synthetische Betragseingabe; der jüngste
  180-Sekunden-Lauf bleibt bei der variablen Accessibility-Formularsuche
  `NOT_RUN`. Ein vollständiger Speicher-/Synchronisations-PASS wird nicht
  behauptet.
- **ABGRENZUNG:** Keine Produktivfachlogik, kein Wipe, keine automatische
  Löschung, kein Secret-Transport und keine Cloud-Aktivierung wurden ergänzt.

## Massgeblicher aktueller Nachtrag 08.12.2026 - Buchungsnavigation

- **FIX:** Der sichtbare Sprung zu "Gemeinsame Buchungen" misst jetzt das
  erste tatsächliche Beschreibungseingabefeld statt nur die Abschnittsüberschrift.
  Dadurch bleibt der Formulareinstieg auch bei unterschiedlichen Android-
  Viewports erreichbar; die Buchungsfachlogik wurde nicht verändert.
- **NACHWEIS:** Die fokussierten Android-/Mobile-Strukturtests bestehen mit
  **43/43 PASS**, die zentrale Regression mit **1107/1107 PASS**, der
  isolierte Owner-Flow mit **1/1 PASS**, npm Audit mit **0 vulnerabilities**
  und der Secret-Pattern-Scan mit **0 Hochrisiko-Treffern**. Der isolierte
  `offline-replay` bleibt nach 180 Sekunden `NOT_RUN`; ein sichtbarer
  Speicher-/Synchronisations-PASS wird nicht behauptet.
- **ABGRENZUNG:** Nur synthetische, loopback-only Testpfade; kein Wipe, keine
  automatische Löschung, kein Secret-Transport und keine Cloud-Aktivierung.

## Massgeblicher aktueller Nachtrag 08.12.2026 - Transport- und Formularrobustheit

- **FIX:** Der Shared-Buchungssprung misst jetzt die direkt im ScrollView
  liegende Buchungskarte und scrollt sofort. Idempotente mobile GET-Lesezugriffe
  wiederholen einen transienten Transportabbruch begrenzt; Mutationen bleiben
  single-shot. Der test-only Native-Runner verwendet gefundene Feldknoten
  weiter, liest Accessibility-Hierarchien synchron mit hartem Timeout und
  beendet hängende asynchrone ADB-Kommandos über einen begrenzten Prozessbaum.
- **NACHWEIS:** `node scripts/run-full-regression.cjs` besteht mit
  **1108/1108 PASS**, fokussierte Android-Szenariotests mit **8/8 PASS**,
  npm Audit mit **0 vulnerabilities**, Diff-Check und Secret-Pattern-Scan mit
  **0 Hochrisiko-Treffern**. Der aktuelle isolierte `offline-replay` erreicht
  Haushaltsauswahl, Buchungssprung, Betrag und Beschreibung; die abschließende
  native Wertbestätigung des Beschreibungsfelds bleibt `NOT_RUN` wegen des
  variablen UI-Automator-/Keyboard-Verhaltens. Kein Offline-PASS wird behauptet.
- **ABGRENZUNG:** Nur lokale synthetische/loopback-only Testpfade; kein Wipe,
  keine automatische Löschung, kein Secret-Transport und keine produktive
  Cloud-Aktivierung.

## Massgeblicher aktueller Nachtrag 08.12.2026 - Aktuelle Produktgalerie und PWA-Artefakt

- **NACHWEIS:** Die echte Expo-PWA wurde am Commit `4df9be4` mit der
  synthetischen Fixture `synthetic-multimonth-household-v1` neu aufgenommen.
  Die aktuelle Galerie besteht aus **52/52 PASS**: 46 Desktop-Aufnahmen über
  23 Routen in Hell/Dunkel und sechs mobile Webansichten; 0 Dialoge und 0
  Browser-/JavaScriptfehler.
- **ACCESSIBILITY/ARTEFAKT:** Die 23-Routen-Prüfung besteht mit **612
  Controls, 0 unbenannten Controls, 0 Fokusfehlern und 0 Fehlern**. Das
  aktuelle PWA-Artefakt ist mit 10 Allowlist-Dateien und Build-Version
  `2d6a670dd444c482` an `4df9be4` gebunden. Die maschinenlesbaren Nachweise
  liegen in `docs/ui-screenshots/current-complete-product-gallery-2026-12-08.json`,
  `current-complete-pwa-accessibility-audit-2026-12-08.json` und
  `current-pwa-artifact-2026-12-09.json`.
- **ABGRENZUNG:** iOS, echte Apple-Hardware und manuelle Screenreader-Abnahme
  bleiben unter Windows **NOT_RUN**; ausschließlich synthetische Daten.

## Massgeblicher aktueller Nachtrag 08.12.2026 - Native Texteingabe mit hartem Timeout

- **FIX:** Der test-only Native-Runner nutzt für die einzelne ADB-
  Texteingabe jetzt den synchronen, harten Timeoutpfad. Dadurch bleibt ein
  unter Windows nicht zurückkehrender ADB-Kindprozess begrenzt und wird nicht
  als Erfolg gewertet. Online-Felder werden weiterhin unmittelbar bestätigt;
  der Offlinepfad prüft den fachlichen Endzustand erst nach Vormerken und
  Wiederverbindung.
- **NACHWEIS:** `node scripts/run-full-regression.cjs` **1108/1108 PASS**,
  fokussierte Struktur-/Security-Tests **56/56 PASS**, Syntaxprüfung PASS,
  npm Audit **0 vulnerabilities**, Diff-Check PASS und Secret-Pattern-Scan
  **0 Hochrisiko-Treffer**. Der isolierte `offline-replay` bleibt im
  120-Sekunden-Orchestratorlauf `NOT_RUN`; seine letzte beobachtete Stelle
  wechselt abhängig vom AVD-Timing zwischen Beschreibungseingabe und
  Betragsfeldsuche. Ein vollständiger nativer Offline-/Synchronisations-
  Nachweis bleibt offen.
- **ABGRENZUNG:** Nur synthetische, loopback-only Testpfade; kein Wipe, keine
  automatische Löschung, kein Secret-Transport und keine produktive
  Cloud-Aktivierung.

## Massgeblicher aktueller Nachtrag 08.12.2026 - Native Offline-Harness-Grenze

- **FIX:** Der test-only Runner trennt die Loopback-Verbindung jetzt erst
  unmittelbar vor dem ausdruecklichen Speichern der synthetischen Buchung.
  Betrag und Beschreibung werden online navigiert/eingegeben; damit liegt die
  Offline-Grenze an der fachlichen Mutation und nicht an der Keyboard- oder
  Accessibility-Interaktion.
- **FIX:** Die einzelne ADB-Texteingabe verwendet den synchronen,
  timeout-begrenzten Pfad. Wenn Windows ADB trotzdem einen Timeout meldet,
  darf der Runner nur bei einem frischen, vom Vorwert verschiedenen,
  hierarchisch bestaetigten Feldwert weiterlaufen; sonst bleibt die Aktion
  fail-closed.
- **NACHWEIS:** `node scripts/run-full-regression.cjs` besteht mit
  **1108/1108 PASS**; die fokussierten Android-Szenariotests bestehen mit
  **8/8 PASS**, Syntaxpruefung und Diff-Check sind PASS. Drei gezielte
  isolierte `offline-replay`-Versuche blieben wegen variabler AVD-/ADB-
  Reaktion **NOT_RUN** und erreichten keinen vollstaendigen
  Speichern-/Warteschlangen-/Synchronisationsbeleg. Kein nativer Offline-
  PASS wird behauptet.
- **ABGRENZUNG:** Ausschliesslich test-only, loopback-only und synthetisch;
  keine App-/AVD-Daten, Testobjekte oder Secrets wurden geloescht bzw.
  transportiert. iOS, echte Apple-Hardware und manuelle Screenreader-
  Abnahme bleiben unter Windows **NOT_RUN**.

## Massgeblicher aktueller Nachtrag 08.12.2026 - Backendvertrag und Browserpraxis

- **NACHWEIS:** `node scripts/run-two-user-isolated-test.cjs` besteht mit
  **11/11 PASS**. Der Lauf verwendet getrennte synthetische Sitzungen, ein
  In-Memory-Backend und prüft Haushaltstrennung, Kontenfreigabe,
  Synchronisierung, Idempotenz, Versionskonflikt, Kostenaufteilung,
  Löschung, Rechteentzug, Einladung, Übertragung und Trennung.
- **NACHWEIS:** `node scripts/browser-practical-test.cjs` besteht mit
  **2/2 PASS**, ausgeführt über den vorhandenen isolierten lokalen
  Playwright-Runner. Geprüft wurden Browserpreview/Persistenz sowie die
  Public-Demo mit Finanzplanung, Budget, Sparziel, Dokumentimport und
  Bestätigung. Dieser Lauf ersetzt keinen nativen iOS- oder Screenreader-Test.
- **ABGRENZUNG:** Ausschließlich synthetische lokale Daten; keine produktive
  Cloud-Aktivierung, kein Deployment und keine echte Finanzquelle.

## Massgeblicher aktueller Nachtrag 08.12.2026 - Fail-closed Offline-Auftragsstruktur

- **FIX:** `mobile/src/pendingSync.js` prüft geschützte Offline-Aufträge vor
  Receipt-Abfrage und Replay jetzt strukturell nach Vorgangstyp. Ungültige
  Änderungsziele, Versionen, Beträge, Datumswerte, Sichtbarkeiten und
  Textgrenzen bleiben lokal erhalten und erzeugen keinen fehlerhaften
  Mutationsaufruf. Die bestehende Kompatibilität mit alten
  Entwicklungseinträgen bleibt erhalten; der Server bleibt für erforderliche
  Erstellungsfelder autoritativ.
- **NACHWEIS:** Der dedizierte Outbox-/Konflikttest besteht mit **29/29 PASS**;
  die fokussierte Regression besteht mit **85/85 PASS**, die zentrale
  Regression mit **1109/1109 PASS** (Root CJS 675/675, Root ESM 12/12,
  Mobile CJS 37/37, Mobile ESM 299/299, Backend 86/86). npm Audit meldet
  **0 vulnerabilities**, Diff-Check und Secret-Pattern-Scan sind PASS mit
  **0 Hochrisiko-Treffern**.
- **ABGRENZUNG:** Dieser Nachweis ersetzt keinen vollständigen sichtbaren
  nativen Offline-/Synchronisationslauf. Der isolierte Android-
  `offline-replay` bleibt wegen variabler AVD-/ADB-Accessibility-Reaktion
  **NOT_RUN**; iOS, echte Apple-Hardware und manuelle Screenreader-Abnahme
  bleiben unter Windows **NOT_RUN**.

## Massgeblicher aktueller Nachtrag 08.12.2026 - Native Prozessgrenzen erneut gehärtet

- **FIX:** Der test-only Native-Runner verwendet für einzelne ADB-
  Texteingaben und asynchrone `uiautomator`-Dumps jetzt den begrenzten
  Prozessbaum-Timeout. Ein synchron blockierendes Windows-ADB-Kind darf den
  Szenario-Runner dadurch nicht mehr unbegrenzt festhalten; ein nicht
  bestätigter UI-Wert bleibt fail-closed.
- **NACHWEIS:** Strukturtests und Syntaxprüfung bestehen mit **8/8 PASS**.
  Der aktuelle isolierte `offline-replay` erreichte Betragseingabe und
  teilweise die Beschreibungsbestätigung, blieb danach wegen variabler
  AVD-/ADB-Reaktion bei **NOT_RUN**. Ein erneuter Owner-Flow blieb ebenfalls
  im definierten 120-Sekunden-Fenster **NOT_RUN**; daraus wird kein nativer
  Offline- oder Zwei-AVD-PASS abgeleitet.
- **ABGRENZUNG:** Ausschließlich lokale synthetische/loopback-only
  Testpfade; kein Wipe, keine automatische Löschung, kein Secret-Transport.
  iOS, echte Apple-Hardware und manuelle Screenreader-Abnahme bleiben unter
  Windows **NOT_RUN**.

## Massgeblicher aktueller Nachtrag 08.12.2026 - Wiederkehrende Einnahmen

- **UMGESETZT:** Die mobile Planung besitzt eine getrennte Tabelle
  `recurring_incomes` mit Intervall, Faelligkeitsanker, jaehrlichem
  Zusatzbetrag und privater/gemeinsamer Scope-/Owner-Trennung. CRUD-Aufrufe
  validieren
  Haushalt, Betrag, Datum, Intervall und Berechtigungsbereich fail-closed.
- **FACHLOGIK:** Wiederkehrende Einnahmen werden als Forecast aggregiert und
  nie automatisch gebucht. `buildFinanceSummary` liefert die geplanten und im
  Monat faelligen Einnahmen separat; bestehende Ist-/Reserve-/Kontokennzahlen
  und die Kostenplan-Reconciliation werden nicht veraendert.
- **BACKUP/RESTORE:** Snapshot-Manifest, lokale Restore-Transaktion und
  Schemaanlage sichern die neue Tabelle mit. Bestehende mobile Datenbanken
  bleiben durch additive Migration kompatibel.
- **NACHWEIS:** Fokussierte Datenbank-, Finanz-, Backup- und Guard-Tests
  **45/45 PASS**; zentrale Regression **1111/1111 PASS** (Root CJS 675/675,
  Root ESM 12/12, Mobile CJS 37/37, Mobile ESM 301/301, Backend 86/86).
  Syntax- und Diff-Check PASS.
- **ABGRENZUNG:** Keine Bankanbindung, kein automatisches Buchen und keine
  produktive Cloud-Aktivierung. Native AVD-Vollszenarien, iOS, reale Apple-
  Hardware und manuelle Screenreader-Abnahme bleiben **NOT_RUN**.

## Massgeblicher aktueller Nachtrag 08.12.2026 - Commitgebundene Produktgalerie

- **PASS:** Die echte Expo-PWA wurde nach dem aktuellen Quellstand mit
  Build-Version `4b03bac2236ada78` exportiert. Die Galerie verwendet Commit
  `e3fa797` und ausschliesslich `synthetic-multimonth-household-v1`.
- **PASS:** Die aktuelle Produktgalerie umfasst **52/52 PASS** ohne Dialoge
  oder Browser-/JavaScriptfehler. Sie deckt 23 Desktop-Routen in Hell/Dunkel
  sowie sechs mobile Webansichten ab.
- **PASS:** Der Accessibility-Audit umfasst **614 Controls**, 0 unbenannte
  Controls, 0 Fokusfehler und 0 Browserfehler auf allen 23 Routen bei
  `390x844`.
- **NACHWEIS:** `docs/ui-screenshots/current-complete-product-gallery-2026-12-08.html`
  und `.json` sowie `current-complete-pwa-accessibility-audit-2026-12-08.json`
  sind hashgeprueft und an den aktuellen Commit gebunden.
- **ABGRENZUNG:** Dies ersetzt keine echte iOS-/Screenreader-/Android-
  Native-Abnahme. iOS und manuelle Screenreader bleiben unter Windows
  **NOT_RUN**; produktive Aktivierung und Deployment bleiben ausgeschlossen.

## Massgeblicher aktueller Nachtrag 08.12.2026 - Native-UI-Abgleich

- **GERÄTE:** Eine lesende ADB-Prüfung meldet `emulator-5554` und
  `emulator-5556` als `device`. Owner- und Member-Sitzungsfluss bestehen
  isoliert jeweils mit **1/1 PASS**.
- **HARNESS-FIX:** Der Native-Runner wiederholt nach der Haushaltsauswahl
  keinen bereits erledigten vollständigen Accessibility-Scan; der optionale
  Buchungs-Section-Jump kann im Kontofreigabeszenario übersprungen werden.
- **STATUS:** Die vollständige Orchestrierung meldete **0 PASS, 0 FAIL,
  2 BLOCKED, 6 NOT_RUN**. Der gezielte Kontofreigabelauf erreicht den
  Konto-Editor, bestätigt aber die ADB-Texteingabe nicht und bleibt daher
  **NOT_RUN**. Kein nativer Voll-PASS wird behauptet.
- **SICHERHEIT:** Frisches In-Memory-Backend je Szenario, kein App-/AVD-Wipe,
  keine automatische Löschung, keine Secrets. Strukturtests **8/8 PASS**,
  Gesamtregression **1112/1112 PASS**; iOS sowie manuelle
  Screenreader-/Audioabnahme bleiben **NOT_RUN**.

## Massgeblicher aktueller Nachtrag 08.12.2026 - App-Integration Einnahmen-Forecast

- **FIX:** `mobile/App.js` lädt `recurring_incomes` im aktiven Scope und
  übergibt die Daten an `buildFinanceSummary`. Die echte Startseite zeigt
  gebuchte Einnahmen, geplante Einnahmen (Forecast) und die Prognose inklusive
  Einnahmenplänen getrennt an.
- **ABGRENZUNG:** Forecast-Einnahmen erzeugen weiterhin keine automatische
  Buchung. Kontostand, Ist-Buchungen, Rücklagen und offene Zahlungen bleiben
  fachlich getrennt; die bestehende Owner-/Scope-Filterung gilt auch für den
  neuen Startseitenwert.
- **NACHWEIS:** Struktur- und Fachtests **53/53 PASS**, zentrale Regression
  **1112/1112 PASS**. PWA-Build `4b03bac2236ada78`, Galerie **52/52 PASS**,
  Accessibility **614 Controls**, 0 unbenannte Controls, 0 Fokus- und 0
  Browserfehler; gezielte Galerie-/PWA-Tests **4/4 PASS**. npm Audit:
  **0 vulnerabilities**; Diff-Check PASS und Hochrisiko-Secret-Scan:
  **0 Treffer**.
- **GRENZE:** Ausschliesslich synthetische Fixture-Daten. iOS, echte
  Apple-Hardware, manuelle Screenreader-/Audioabnahme und vollständige native
  Zwei-AVD-Szenarien bleiben **NOT_RUN**.

## Massgeblicher aktueller Nachtrag 08.12.2026 - Synthetischer Forecast-Fixture

- **PASS:** Commit `a9238d1` ergaenzt den synthetischen Mehrmonats-Haushalt um
  deterministische private Plaene fuer Gehalt und Quartalsbonus. Der Seeder
  backfillt nur fehlende Zeilen und loescht oder ueberschreibt keine Daten.
- **NACHWEIS:** Fokussierte Tests **59/59 PASS**, zentrale Regression
  **1113/1113 PASS**; PWA-Build `13a2000c3eaa4b12`, Galerie **52/52 PASS**,
  Accessibility **614 Controls** mit 0 unbenannten Controls und 0 Fokusfehlern,
  PWA-Tests **4/4 PASS**, npm Audit **0 vulnerabilities**.
- **ABGRENZUNG:** Die Fixture bleibt test-only und synthetisch. iOS, reale
  Apple-Hardware, manuelle Screenreader-/Audioabnahme und der vollstaendige
  native Zwei-AVD-Lauf bleiben **NOT_RUN**.

## Massgeblicher aktueller Nachtrag 08.12.2026 - Native Section-Jump

- **PASS:** Commit `4196cb3` begrenzt Layout-Retries im echten gemeinsamen
  Bereich und richtet die test-only Konten-Navigation an der beobachteten
  Android-Viewport-Richtung aus. Strukturtests **8/8 PASS**.
- **GRENZNACHWEIS:** Regression **1113/1113 PASS**. Ein isolierter Lauf
  erreichte die Kontoanlage und synthetischen Eingaben; der sichtbare
  abschliessende Native-PASS bleibt wegen variabler ADB-/AVD-Reaktion
  **NOT_RUN**. Kein Zwei-AVD-PASS wird daraus abgeleitet.
- **PWA:** Export `be259d6e8f1572bf`, Galerie **52/52 PASS**, Accessibility
  **614 Controls**, 0 unbenannt/0 Fokusfehler, PWA-Tests **4/4 PASS**.

## Massgeblicher aktueller Nachtrag 08.12.2026 - Android-Debug-Artefakt

- **PASS:** Commit `c17d138` behebt den Short-Path-CMake-Handoff fuer das
  React-Native-Autolinking. Die generierte Datei wird bei einem Alias-Lauf
  auch gegen Gradle-`UP-TO-DATE` erneut umgeschrieben und enthaelt danach
  `R:/react-native-safe-area-context/...`.
- **PASS:** Der reproduzierbare Build mit
  `scripts/build-android-debug-short-path.ps1 -DriveLetter Y:
  -NativeDriveLetter R: -ResetCmakeCache` meldet `BUILD SUCCESSFUL`. Das
  CMake-Backup ist recoverable; es gab keinen Wipe, kein `pm clear` und keine
  automatische Loeschung.
- **PASS:** Debug-APK `app-debug.apk`, 205180636 Bytes, SHA-256
  `0C4EEB5A2A176230C6665698E6C4B46D9848FFAF9544A3AF3CB51D3D7E11A6C3`,
  Paket `app.haushalt.planer.test`. Installation per `adb install -r` auf
  beiden verbundenen AVDs bestand mit `Success`.
- **NACHWEIS:** Zentrale Regression **1113/1113 PASS**, fokussierte Android-
  Konfigurations-/Syntaxpruefungen **5/5 PASS**, Diff-Check und Secret-Scan
  **PASS**. Dies ist ein Debug-Artefakt; geschuetzte Release-Signierung,
  iOS/Apple-Hardware und der vollstaendige sichtbare Zwei-AVD-Lauf bleiben
  **NOT_RUN** bzw. offen.

## Massgeblicher aktueller Nachtrag 08.12.2026 - PWA-/UX-Artefaktbindung

- **PASS:** Expo-Webexport, Galerie, Accessibility-Bericht und APK-Nachweis
  sind auf den Quellstand `c17d138` bezogen. PWA-Build-Version:
  `be259d6e8f1572bf`; Galerie: **52/52 PASS** mit 23 Desktop-Routen in
  Hell/Dunkel und sechs mobilen Webansichten; Accessibility: **614 Controls**,
  0 unbenannt, 0 Fokusfehler, 0 Browserfehler.
- **PASS:** Das PWA-Artefakt ist mit 10 gehashten Artefaktdateien, davon 9
  Allowlist-Assets, belegt.
  Installations-/Update-Smoke-Test **3/3 PASS** und Zwei-Tab-/Storage-Test
  **4/4 PASS** sind mit synthetischen Fixtures und demselben Quellstand
  dokumentiert.
- **ABGRENZUNG:** Die sechs mobilen Aufnahmen ersetzen keine iOS-Ausführung.
  iOS/Apple-Hardware, manuelle Screenreader-Abnahme und der sichtbare
  vollständige Zwei-AVD-Funktionslauf bleiben **NOT_RUN** bzw. offen.

## Massgeblicher aktueller Nachtrag 09.12.2026 - Native-Harness und Kontenformular

- **FIX:** Commit `f18fc80` entfernt die verschachtelte Doppelverarbeitung im
  gemeinsamen Kontenformular. Der Native-Runner sucht Kontenanlage und
  Freigabestatus begrenzt in der jeweils passenden Scrollrichtung; UI-Dumps
  sind über `NATIVE_UI_DUMP_TIMEOUT_MS` mit 10 Sekunden begrenzt.
- **NACHWEIS:** Regression **1114/1114 PASS**, fokussierte Native-/Strukturtests
  und Syntaxprüfung **17/17 PASS**, Diff-Check und Hochrisiko-Secret-Scan
  **PASS / 0 Treffer**. `shared-account-permission` wurde isoliert synthetisch
  mit Kontoanlage, Freigabe und Rücknahme als **1/1 PASS** beobachtet.
- **GRENZE:** Die Rebind-Prüfung des neuen Dump-Timeout-Defaults und der
  vollständige sichtbare Zwei-AVD-Lauf bleiben wegen des aktuell nicht
  startbaren lokalen ADB-Daemons **NOT_RUN**. Kein Wipe, kein `pm clear`, keine
  App-/AVD-Datenlöschung und kein produktiver Pfad.

## Massgeblicher aktueller Nachtrag 09.12.2026 - ADB-/AVD-Bootgrenze

- **PASS:** Der lokale ADB-Server konnte außerhalb der eingeschränkten
  Prozessumgebung gestartet werden; dadurch ist der frühere reine ADB-Daemon-
  Fehler abgegrenzt.
- **BLOCKED:** Die bestehenden API-35-AVD-Prozesse erreichten unter der
  aktuellen Windows-Grafikumgebung weder Port 5554 noch Port 5556. Verbose-
  Diagnose bestätigte WHPX/CPU/Datenträger, aber `Failed to load opengl32sw`;
  auch der explizite `swiftshader_indirect`-Fallback ergab kein ADB-Gerät.
- **ABGRENZUNG:** Der sichtbare Zwei-AVD-Funktionslauf bleibt deshalb
  **BLOCKED/NOT_RUN**. Die Diagnose verwendete keinen Wipe, kein `pm clear`,
  keine App-/AVD-Datenlöschung und keinen Produktivpfad.

## Massgeblicher aktueller Nachtrag 09.12.2026 - Layoutschutz und UTF-8-Meldungen

- **UMGESETZT:** Commit `f0a56e8` ergänzt zentrale `flexShrink`-/`minWidth`-
  Regeln für Karten, Zeilen, Kennzahlen, Warnungen, Labels und Aktionen. Damit
  werden lange deutsche Beschriftungen, große Beträge und schmale Smartphone-
  Ansichten nicht mehr durch die gemeinsamen Layoutrollen abgeschnitten.
- **UMGESETZT:** Fehlertexte für jährliche Zusatzbeträge und ungültige
  Einnahmenpläne wurden von tatsächlichem Mojibake auf korrektes UTF-8
  korrigiert; ein Regressionstest verhindert neue Treffer in den betroffenen
  Produktionsquellen.
- **NACHWEIS:** Mobile UI-Struktur **39/39 PASS**, zentrale Regression
  **1117/1117 PASS**, npm Audit **0 vulnerabilities**, Hochrisiko-Secret-Scan
  **0 Treffer**, Diff-Check und Syntaxprüfung PASS.
- **NACHWEIS:** Der vollständige Galerie-Runner besitzt jetzt einen
  fail-closed Layoutguard für horizontales Überlaufen, Out-of-viewport-
  Elemente und explizites Text-Clipping. Der strukturelle Vertragstest besteht
  **2/2 PASS**; die neue dynamische 52-Aufnahmen-Ausführung bleibt wegen
  fehlendem Playwright-Runner **NOT_RUN**.
- **OFFEN:** Der neue dynamische Browsernachweis, der vollständige sichtbare
  Zwei-AVD-Funktionslauf, iOS/Apple, reale Geräte, manuelle Screenreader- und
  Audioabnahme sowie Release-Signierung bleiben separat offen.
## Massgeblicher aktueller Nachtrag 09.12.2026 - Metadaten, Release-Signatur und PWA

- **UMGESETZT:** Commit `0e71fe2` validiert den lokalen OCR-Zustandsautomaten
  fail-closed. `not_requested`/`unavailable` dürfen keinen OCR-Text tragen;
  `draft`/`confirmed` benötigen einen nichtleeren Vorschlag. Texte werden vor
  dem Speichern getrimmt. Bereichsrechte werden vor Metadatenfehlern geprüft,
  damit private Daten nicht über Validierungsdetails verraten werden.
- **UMGESETZT:** Die Android-Gradle-Konfiguration hält bei Release-Aufgaben
  die geschützte lokale Testsignatur aktiv; die frühere nachfolgende
  Debug-Zuweisung konnte sie nicht mehr überschreiben. Der Schutzvertrag
  besteht **4/4 PASS**. Ein echter Original-Release-Key ist weiterhin nicht
  im Checkout oder in der geschützten Prozessumgebung vorhanden.
- **NACHWEIS:** Regression **1117/1117 PASS**, SQLite-Dokumentmetadaten,
  OCR-/Sprachbestätigung und Android-Signaturtests PASS; PWA-Export,
  `node scripts/actual-pwa.test.cjs`, PWA-Shell-Prüfung und aktuelles
  Artefaktmanifest PASS. PWA-Build `19a8f385f867c375` ist mit 10 Dateien
  an `0e71fe2` gebunden.
- **ABGRENZUNG:** Eine signierte Release-APK benötigt die persönliche,
  geschützte Bereitstellung des Original-Key-Stores samt Passwörtern; bis
  dahin **BLOCKED**. Keine Schlüsselwerte wurden erzeugt, gelesen oder
  ausgegeben. iPhone-PWA ist vorbereitet; native iOS-Ausführung bleibt unter
  Windows **NOT_RUN**.
## Massgeblicher aktueller Nachtrag 09.12.2026 - Signaturpfad, Browserlayout und Restabnahme

- **Phase 1-5:** Fachlogik, private Datenbereiche, lokale Dokumente, OCR-/
  Spracheingabe mit ausdruecklicher Bestaetigung, Finanzplanung, Profile und
  gemeinsame Testvertraege bleiben durch die zentrale Regression und die
  bestehenden synthetischen Fachnachweise abgedeckt. Der Cloud-Default bleibt
  deaktiviert; produktive Aktivierung und externe Daten bleiben ausgeschlossen.
- **Phase 6 - Design/UX:** Der dynamische Browsernachweis besteht mit 52/52
  Aufnahmen, 23 Routen, Hell-/Dunkelzuständen und sechs mobilen Ansichten.
  Der Layoutguard prueft Ueberlauf, Viewportgrenzen und Text-Clipping; 614
  Controls bestehen die Accessibility-Pruefung ohne unbenannte Controls,
  Fokusfehler oder Laufzeitfehler. Keine bekannte reproduzierbare Darstellung-
  stoerung wurde in den getesteten synthetischen Zuständen gefunden.
- **Phase 7 - Sicherheit/Betrieb:** npm-Audit fuer App und isolierte
  Playwright-Umgebung meldet jeweils 0 vulnerabilities; Regression **1120/1120**,
  Secret-Scan und Diff-Check bestehen. Der historische APK-Signer ist mit
  RSA-3072/v2 und dem oeffentlichen Zertifikat verifiziert. Der Original-
  Keystore selbst bleibt nach der lokalen Bestandsaufnahme nicht auffindbar;
  die geschuetzte, reproduzierbare Update-Strecke ist vorbereitet und bleibt
  ohne Originalzugang fail-closed.
- **ABNAHMESTATUS:** Die getrennte Debug-Alternative
  `app.haushalt.planer.alternative` wurde gebaut, aber nicht installiert oder
  aktiviert. iOS native, reale Geräte und der sichtbare vollständige Zwei-AVD-
  Lauf bleiben **NOT_RUN/BLOCKED** und werden nicht durch Browser- oder
  Backendnachweise ersetzt.
- **RESTARBEITSPLAN:** (1) Original-Keystore und Zugang ausschließlich über
  geschützte lokale Prozessübergabe bereitstellen und danach den signierten
  VersionCode-2-Updatebau prüfen; (2) bei weiter fehlendem Original-Key nur
  nach persönlicher Freigabe die getrennte Alternative verteilen; (3) sichtbare
  Zwei-AVD-Sequenzen und iOS/Apple-Abnahme mit geeigneter Hardware nachholen;
  (4) danach die eigenständige Design-/UX-Freigabe und eine spätere
  Veröffentlichungsentscheidung getrennt behandeln. Keine dieser offenen
  Freigaben wird automatisch ausgeführt.

## Aktueller Nachtrag 09.12.2026 – UX, Kategorien, OCR

- **Abnahmehinweise:** Hierarchische Kategorien verfügen über Sortieren, Umbenennen und reversibles Archivieren; Archivierung erhält historische Buchungsreferenzen. Händler-Kategorievorschläge sind bestätigungsbasiert und nach Haushalt, Finanzbereich sowie Eigentümer getrennt.
- **Navigation:** Der Bereich „Mehr“ gruppiert weitere Ziele in vier anfangs geschlossene, beschriftete Bereiche. Der gezielte Mobile-Strukturtest besteht 40/40.
- **Browserpraxis:** Synthetischer lokal erkannter Beleg, editierbare Vorschläge, Kategorie erstellen/archivieren/wiederherstellen: PASS in Chromium; keine externen Requests. Dies belegt weder Safari/WebKit noch native Kamerafunktion.
- **Regression:** 1131/1131 PASS. Expo-Webexport und PWA-Shell-Prüfung PASS. Android Release VersionCode 7: Build läuft, Signatur-/Hashnachweis wird nach Abschluss ergänzt.
- **Offen:** Live-Deploy der separaten Test-PWA samt Response-Headerprüfung nach Push; echtes iOS/Safari, native Kamera und reales Android-Update **NOT_RUN**.
## Finale Nachprüfung 09.12.2026

- Regression **1132/1132 PASS** (CJS root 690, ESM root 12, CJS mobile 37, ESM mobile 307, Backend 86); Mobile-UI-Struktur **40/40 PASS**.
- Lokale synthetische Beleg-OCR/Kategorienpraxis in Chromium: PASS, keine externen Requests; keine Aussage über Safari oder native Kamera. PWA-Export `57f9a50b9c234c1a`, Paket-/Shellchecks PASS.
- Geschützte Android-Test-APK VersionCode 7, `app.haushalt.planer.test2`, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `624F7846054435388B4A8D894EB41D8A8C0E0F34EB37C550F6321F59C1246961`.
- Render-Test-PWA-Deploy/Liveheader für den neuen Commit, Git-Push und PR-Abschluss: noch ausstehend. iPhone/Safari, native Kamera und reales Android-Update: **NOT_RUN**.
- PDF-Belegtext wird im Import nicht automatisch extrahiert; OCR gescannter PDFs ist offen. Der UI-Hinweis nennt diese Grenze ausdrücklich.
## Abschlussnachtrag – Merge, Deployment und Geräteabgrenzung

- PR #48 → `main`: merged als `0af43a90834cfe9d15eff84576ee64c896745a92`.
- Separater Render-Deploy `dep-dccrk37f3r2c73a4pdo0`: Render meldet `live` für `42a9e6c`; `public-demo`-Quellinhalt wurde nicht geändert. Aktuelle direkte HTTP-/Header-/PWA-Laufzeitprüfung **NOT_VERIFIED**, da alle verfügbaren Browser-/Web-Egresswege blockiert waren. Die in der Testsite-Blueprintdatei festgelegten Header und lokale PWA-Prüfungen ersetzen keinen Live-HTTP-Nachweis.
- Kein ADB-Gerät verbunden; Android-Update/Datenerhalt **NOT_RUN**. iOS/Safari, native Kamera **NOT_RUN**.
- PDF-Textauslese und OCR gescannter PDFs im Belegimport bleiben offen.
## Aktueller Abgleich 09.12.2026 – PDF-Belegfluss und hierarchische Budgets

- **Programmierung:** Durchsuchbare PDF-Dateien werden in der Expo-PWA lokal mit PDF.js (20 MB/10 Seiten Begrenzung) extrahiert und in den bestehenden bestätigungspflichtigen editierbaren Belegentwurf übergeben. PDF.js Worker same-origin ausgeliefert. Scannte PDFs werden weiterhin nicht lokal gerastert/OCR-verarbeitet; die Oberfläche bietet Bildimport/manuelle Erfassung.
- **Finanzlogik:** Hauptkategorie-Budgets summieren direkte und kindliche Allokationen; Unterkategorie-Budgets bleiben spezifisch. Statistiken zeigen Pfade und zählen Beträge nicht doppelt. Synthetische SQLite-Regression PASS.
- **Verifikation:** Gesamtregression 1132/1132 PASS; Mobile-UI-Struktur 41/41 PASS; synthetische Chromium-Fotobeleg/Text-PDF/Scan-PDF- und Kategoriegallerie PASS, keine externen Requests oder Browserfehler; PWA-Export/-Paket PASS; Diff-Secret-Scan 0 Hochrisikotreffer.
- **NOT_RUN:** npm Audit (Registry nicht erreichbar); echte Safari/WebKit- und iPhone-Prüfung; native Kamera; APK-Update und Datenerhalt am Gerät; neuer Live-HTTP-/Headercheck.
- **Bereitstellung:** Separate Test-PWA und `public-demo`-Abgrenzung unverändert. APK v8-Build läuft; GitHub- und Render-Abschluss folgen erst nach erfolgreicher Signatur-/Artefaktprüfung.
## Mobile-Artefaktprüfung v8 – 09.12.2026

- **Android-Release:** VersionCode 8, `0.1.0-newtest.8`, Paket `app.haushalt.planer.test2`; geschützter Build erfolgreich, Signaturzertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `C65EC7A9C173C5AE2C10A5914CC7E2E7BF67F547925C4F802CEF5D9CD6858022`.
- **iPhone-PWA:** Expo-Export `58b872508a8ab48f`; lokales ZIP-SHA-256 `518B53CD4C56B20903956EB8700DE6AA1C53D53A6CC947768ACDCAFD584EDDD2`; Installationslink/QR-Ziel `https://haushaltsapp-expo-pwa-test.onrender.com/`.
- **Grenzen:** Android-Update mit erhaltenen Gerätedaten, iPhone-Installation/Safari/WebKit und native Kamera NOT_RUN. Render-Autodeploy und anschließende Liveprüfung folgen nach Push.
## Live-Bereitstellung / CI-Nachtrag 09.12.2026

- Render-Deploy `dep-dccsgl4ipgvc7387t6dg` des Integrationscommits ist **live**; HTTPS 200, COOP `same-origin`, COEP `require-corp`, CORP `same-origin`, HSTS.
- Live-Chromium-Smoke: crossOriginIsolated true, Service Worker aktiviert, SQLite-WASM 641254 Bytes, synthetische Buchung über Reload/Offline-Neustart erhalten, keine Browserfehler.
- PR #50 bleibt offen. GitHub Actions scheiterten in drei Workflows auch nach einem Retry vor dem Start der Steps; `steps=null`, keine Logs. Als NOT_RUN dokumentiert, nicht als bestandene CI gewertet. Keine Mergefreigabe aus diesem Status abgeleitet.
- npm Audit wegen Registry-Netzwerkfehler NOT_RUN; Geräte-/Safari-Abnahmen NOT_RUN.

## CI-Runner-Diagnose und lokale Scan-PDF-OCR – 10.12.2026

- **GitHub Actions-Verfügbarkeit:** Die drei betroffenen Workflows sind laut GitHub API `active`. Ihre Konfiguration verwendet reguläre `ubuntu-latest`-Runner; kein selbst gehosteter Runner ist eingetragen. Die verbundene GitHub-Integration meldet für das Repository Admin-/Schreibrechte.
- **Kontrollierter Rerun:** Für PR #50 / Commit `d80ad9e680f06b8296afd1fd68519233dce8cb1a` wurde je Workflow genau ein Rerun ausgelöst (Attempt 2). Alle vier Jobs beendeten sich binnen 2–3 Sekunden mit `failure`, `runner_id=0`, leerem `runner_name` und `steps=[]`. Der Logabruf liefert `404 BlobNotFound`. Damit wurden keine Workflow-Schritte ausgeführt; diese Läufe gelten nicht als Qualitätsprüfungen.
- **Ursache/Abrechnung:** Die Workflowdateien enthalten normale Runner-Auswahl und keine erkennbare lokale Konfigurationsblockade. Repository-Berechtigungen und aktive Workflows sind bestätigt. Auf die privaten Actions-/Billing-Einstellungsseiten konnte die Sitzung nicht zugreifen: die GitHub-API-Integration unterstützt diese Endpunkte nicht und die lokale Computer-Use-Verbindung war nicht verfügbar. Ob ein Kontingent oder eine Abrechnungssperre besteht, ist daher **nicht verifiziert**; die Runnerdaten belegen einen Dispatch-/Zuweisungsfehler, aber nicht dessen kontobezogene Ursache. Es wurde kein kostenpflichtiges Limit geändert.
- **npm Audit:** Wiederholt; die Anfrage an `registry.npmjs.org/-/npm/v1/security/advisories/bulk` scheiterte weiterhin. Ergebnis **NOT_RUN**, nicht PASS.
- **Scan-PDF-OCR:** Die Expo-PWA rendert ein Text-loses PDF lokal mit PDF.js und erkennt Seite 1 mit dem bereits lokal gebündelten deutschen Tesseract-WASM. Rendering ist auf 4 Megapixel begrenzt; bestehende Limits von 20 MB und 10 Seiten gelten weiter. Mehrseitige Scans zeigen den Hinweis, dass nur Seite 1 erkannt wurde. Vorschläge bleiben editierbar und bestätigungspflichtig; es erfolgt keine externe Übertragung oder automatische Buchung.
- **Lokale Nachweise:** `node scripts/run-full-regression.cjs` **1132/1132 PASS**; tatsächlicher Expo-Webexport erfolgreich (PWA-Build-ID `63c0343330b0a701`); PWA-Paketcheck, JS-Syntax und `git diff --check` PASS. Synthetischer Chromium-Lauf erkannte Bildbeleg, Text-PDF und Bild-Scan-PDF; **0 externe Requests**, 0 Browserfehler. Diff-Geheimnismusterprüfung: 0 Treffer.
- **WebKit-Abgrenzung:** Playwright WebKit unter Windows meldete `crossOriginIsolated=true`, konnte aber SQLite wegen `The operation failed for an unknown transient reason (e.g. out of memory)` nicht starten; die App zeigte „Start nicht möglich“. WebKit-Prüfung **NOT_PASS**, echtes iPhone/Safari **NOT_RUN**. Kein unveränderter Wiederholungsversuch.
- **Folgelauf nach Sicherung:** OCR-Code und Nachweis wurden als `ed01b4a` auf den Integrationsbranch gepusht. GitHub startete darauf automatisch drei PR- und zwei Push-Workflow-Läufe; alle sieben Jobs endeten erneut ohne Schritte (`steps=null`). Dies waren automatische Push-/PR-Läufe, kein weiterer manueller Retry.
- **Abschlussgrenze:** PR #50 bleibt offen und wurde nicht gemergt. GitHub-CI ist für den aktuellen Code nicht erfolgreich ausgeführt; ein Merge wäre damit nicht freigegeben. Eine aktuelle Render-Deployment-Version wurde in diesem Arbeitsschritt nicht festgestellt.

## Lokale Build- und Actions-Gegenpruefung - 10.12.2026

- **Expo-Kompatibilitaet:** `expo install --check` meldete `react-native@0.88.1` ausserhalb der SDK-58-Kompatibilitaet. Deklaration und Lockfile wurden auf `0.88.2` angeglichen; Expo install check und Expo Doctor **20/20 PASS**. iOS-, Android- und Web-Exports liefen unter Node 22.
- **Lokale Workflow-Paritaet:** Gesamtregression **1132/1132 PASS**; Mobile-Syntax/Mobiletests, 167 Projektqualitaetstests, 323 Phase-1-Backuptests, Render-Static-/PWA-Shellpruefungen und alle genannten Workflow-Kommandos lokal PASS. Der Sammelrunner erkennt jetzt beide Node-Testreportformate. Kommandos und Grenzen: `docs/LOCAL-QUALITY-GATES-2026-12-10.md`.
- **Actions-/Merge-Gate:** GitHub-Repositoriesettings waren ueber die Integration nicht direkt lesbar. Das Repository ist privat; laut GitHub-Dokumentation sind Branch Protection/Rulesets fuer private Repositories kostenpflichtigen Plaenen vorbehalten, und die API meldet Upgradebedarf. Die Workflows sind damit als automatische Pruefungen zu behandeln, nicht als nachgewiesene Merge-Voraussetzung. Keine Regeln wurden umgangen. Runner-/Billing-Kontingent blieb unbestaetigt.
- **npm Audit:** Backend **0** gemeldete Schwachstellen. Mobile **3 moderate transitive** Findings fuer `css-what@6.2.2` in der nicht von Nutzerdaten gesteuerten CSS-Selector-Kette von `react-native-svg`; keine sichere kompatible Korrektur bestaetigt. Kein Force-Fix. Audit-Meldung bleibt offen.
- **APK:** VersionCode 9 wurde zweimal lokal gebaut. Beide Versuche scheiterten im Windows-CMake/Ninja-Compile von `expo-modules-core` bei der Erzeugung eines verschachtelten Objektverzeichnisses aus einem absoluten `C:/Users/...`-Quellpfad. Auch das einmalige Voranlegen der im Ninja-Graph genannten Zielordner beseitigte den Fehler nicht. APK Version 9 **nicht erstellt/bestaetigt**; keine weiteren Versuche ohne neue Erkenntnis.
- **NOT_RUN:** echter iOS/Safari-Geraetelauf; der vorhandene Windows-WebKit-Lauf bleibt wegen SQLite-Initialisierung fehlerhaft. Echter Android-Update-/Datenerhaltstest mit VersionCode 9 mangels APK ebenfalls **NOT_RUN**.
- **Abschluss:** PR #50 nicht gemergt, Render nicht aktualisiert, weil Mobile Audit, Release-Build und Geraeteabnahme offen sind. Die automatische Gratis-Lokalstrategie und Workflow-Zuordnung sind dokumentiert.

## Fortschrittssicherung 10.12.2026 - WebKit-Speicher, OCR-Zuordnung und Signaturpfad

- **Android-Build:** Der Release-Signer wurde dauerhaft an den expliziten Gradle-Parameter `-Phaushaltsapp.testRelease=true` gebunden; der kurze isolierte Buildpfad `C:\HA` verwendet den geschuetzten RSA-3072-Testschluessel und vermeidet die zuvor fehlerhafte Ableitung aus dem Tasknamen. Lokaler Aenderungsstand ist Commit `b035b3e`. APK-Version 9 wurde mit diesem korrigierten Pfad signiert und ihre APK-/Zertifikat-Hashes ausserhalb des Repositories verifiziert. Kein angeschlossenes ADB-Geraet: Update und Erhalt vorhandener App-Daten bleiben **NOT_RUN**.
- **Safari/SQLite:** Der WebKit-Fehler tritt bei Expo SQLite AccessHandlePoolVFS auf, wenn der Worker den OPFS SharedAccessHandle anfordert. Ein fluechtiger Speicher-Fallback bleibt ausgeschlossen. SQLite dokumentiert OPFS SAH-Pool fuer Safari 16.4+ unter COOP/COEP; WebKit in der Windows-Playwright-Umgebung implementiert den benoetigten Backend-Aufruf jedoch nicht. `wa-sqlite` bietet mit IDBBatchAtomicVFS eine persistente, batch-atomare IndexedDB-Option, ist wegen asynchroner VFS-/Worker-API aber kein kompatibler Austausch fuer Expo SQLite. Ein Adapterwechsel wuerde eine gesondert migrierte, transaktionssichere Datenbankstrecke mit Integritaets- und Rueckfallnachweis erfordern. Es wurde keine Datenbank umgestellt und keine fluechtige Ersatzdatenbank eingefuehrt. Echtes iPhone-Safari bleibt **NOT_RUN**.
- **OCR-Kategorisierung:** Nach bestaetigter OCR-Uebernahme sucht die App nun lokal nach einem vorhandenen, exakt passenden Haendler und liest dessen fruehere Kategorie ausschliesslich mit Haushalt, Finanzbereich und Eigentuemerschluessel. Ein fehlender Treffer bleibt leer und wird als manuell auszuwaehlen angezeigt. Verspaetete Vorschlaege werden verworfen, wenn der Finanzkontext wechselt oder die Person inzwischen selbst Haendler/Kategorie bearbeitet. OCR bleibt ein editierbarer Entwurf und loest keine Buchung aus; weder Bild noch OCR-Text werden an einen externen Dienst gesendet.
- **Abhaengigkeitssicherheit:** Die drei moderaten Befunde gehoeren zur transitiven `css-what`-Kette. Der Upstream-Fix liegt in css-what 8.1.0; die derzeitige `react-native-svg`/`css-select`-Kette ist CommonJS-/Versions-gebunden und ein erzwungenes Upgrade waere kein bestaetigter kompatibler Fix. Die App verwendet nur statische, entwicklerdefinierte SVG-Icons und bindet keine Nutzereingaben in SVG-CSS-Selector-Parsing oder Stylesheet-Ausgabe ein. Befund und fehlende Upstream-Kompatibilitaet bleiben dokumentiert; kein inkompatibles Override wurde gesetzt.
- **Darstellung:** Die aktuelle 52/52-Galerie (`docs/ui-screenshots/current-complete-product-gallery-2026-12-10.json`) deckt 23 Routen in Desktop-Hell/Dunkel sowie sechs Smartphone-Routen bei 390x844 ab; 0 Dialoge und 0 Browserfehler. Sie deckte einen zu dunklen Text auf aktivem Auswahlchip auf. `activeText` fehlte als registrierter ThemeProvider-Stil und wurde ergaenzt; der Smartphone-Neuaufnahme zeigt weisse Schrift. Kontrasttests fuer aktive Primaerchips bestaetigen mindestens 4,5:1 fuer vier Akzentfarben in Hell-/Dunkelmodus. Layoutguard meldet keinen horizontalen Ueberlauf und kein abgeschnittenes sichtbares Element. Die Galerie belegt Browser, nicht native Android-/iPhone-Darstellung.
- **PWA/OCR:** Expo-Webexport nach Korrektur PASS, Build-ID `e03e253f705fe70f`. Browser-Artefakt-, Galerie-, Accessibility- und OCR-Integrationschecks bestehen 17/17; lokaler synthetischer Chromium-Beleglauf PASS: Foto, Text-PDF und gescanntes PDF, editierbare Felder/Kategorien, OCR 1.358 ms, gemessener Browserheap 19,3 MB, 0 externe Requests, 0 Fehler. Kein Safari-/iPhone-Nachweis.
- **Regression:** Abschliessende Gesamtregression nach allen Code-, Galerie- und Dokumentationsaenderungen **1136/1136 PASS** unter Node 24.19.0. Der gezielte Design-/Galerietest nach Stilfix besteht 8/8; der Artefakt-/OCR-Integrationsblock besteht 17/17. Node 22 bleibt **NOT_RUN**, da der lokale `npm exec`-Paketabruf haengen blieb; kein weiterer Versuch.
- **Android-Artefakt:** Ein neuer VersionCode-10-Testbuild wurde einmal angefordert, aber Windows PowerShell verweigerte das autorisierte Skript wegen aktiver Execution Policy. Diese Sicherheitsvorgabe wurde nicht umgangen; deshalb kein APK-v10-Artefakt. Der zuvor verifizierte APK-v9-Build und seine geschuetzte Buildloesung bleiben erhalten. Update-/Datenerhalt am Geraet **NOT_RUN**.
- **Sicherheit / Bereitstellung:** Diff-Check PASS und Geheimnismusterpruefung des Diffs 0 Treffer. Die drei moderaten transitiven `css-what`-Befunde bleiben mangels bestaetigter kompatibler Abhaengigkeitskette offen. Kein Push, Merge oder Deployment; der Integrationsbranch deployt automatisch auf Render und ein iPhone-Safari-Speicherfehler bleibt ungelost. Ein Zwischenstand mit diesem bekannten Browserfehler wird nicht live veroeffentlicht.

## Abgleich Generalauftrag nach lokalem Node-22-Gate - 10.12.2026

- **Programmierung/OCR/UX:** Der lokale Stand `612f0f9` umfasst OCR-Haendler-/Kategorieempfehlungen, aktiven Auswahlkontrast und eine aktuelle 52/52-PWA-Galerie. Keine automatische Buchung; nur synthetische Belege.
- **Abhaengigkeiten:** Expo SDK `~58.1.2`, React Native `0.88.2`; Paketmanifest und Lockfile unveraendert seit dem online bestaetigten Expo-Check auf `c109f71`. Aktueller Offline-Check warnt vor eingeschraenkter Aussagekraft. Expo Doctor 20/20 ist fuer den vorherigen unveraenderten Dependency-Stand dokumentiert.
- **Lokale Actions-Paritaet:** Node 22 Regression **1136/1136 PASS**; Mobile-/Backendsyntax, Render Static, Public-Demo-/PWA-Shell und Demo-Manifest-/Service-Worker-Pruefungen PASS. Die CI-Testdateien sind durch den Sammelrunner abgedeckt. Keine kostenpflichtigen Actions/EAS-Dienste.
- **Plattformexport:** iOS, Android und Web-JavaScript PASS unter Node 22 mit `--no-bytecode` fuer native JavaScript-Bundles; Web-PWA-Build-ID `e03e253f705fe70f`. Der CI-identische Hermes-Bytecodeaufruf scheitert unter Windows an `hermesc.exe: permission denied`; kein iOS-/Android-Nativbuild daraus abgeleitet.
- **GitHub:** PR #50 offen, Remote-Head `c109f71`, GitHub meldet `mergeable=true`; vier Actions-Runs am Remote-Head sind als failure gelistet und Commitstatus liefert eine leere Statusliste. YAML-Dateien enthalten Trigger/Jobs, aber keine Branch-Regel. Die aktive Ruleset-/Branch-Protection-Konfiguration konnte mit den verfuegbaren Integrationen nicht gelesen werden; keine Schutzregel wird umgangen.
- **Render:** Testsite `https://haushaltsapp-expo-pwa-test.onrender.com`, Service `srv-dccmt3vlot8c73df00kg`, Auto-Deploy aktiv fuer den Integrationsbranch; aktuell live bleibt Deploy `dep-dcd8qri9lscs73dljkn0` von `c109f71`. Ein Push wuerde sofort einen neuen Deploy starten.
- **Blocker / Freigabe:** WebKit-SQLite-Persistenz und echter iPhone-Safari-Lauf offen; drei moderate transitive CSS-Selector-Befunde bleiben ohne kompatiblen Upstreampfad; Android-Test-APK v10 konnte wegen aktiver PowerShell-Execution-Policy nicht erzeugt werden. Der v9-Signerpfad bleibt gesichert. Deshalb kein Push, Merge nach `main` oder Render-Deploy; der PWA-Live-Stand ist nicht der lokale Stand `612f0f9`.

## Aktueller Abgleich 10.12.2026 - Scan-PDF OCR und Release

- **Phase 1 / Belege:** Lokaler Mehrseiten-Scan-OCR-Pfad implementiert und im Chromium-Arbeitsablauf mit synthetischen zwei Seiten nachgewiesen. Betrag nur auf Seite 2, Review-Entwurf sichtbar, keine Buchung ohne bestaetigte Eingabe. Regression **1143/1143 PASS**, Scan-Pipeline **4/4 PASS**, Live-Chromium **PASS**; keine externen Requests. iPhone/Safari nicht durch diesen Nachweis bewertet.
- **Phase 2 / Datenintegritaet:** OCR bleibt nur Vorschlag. Seiten werden sequenziell verarbeitet und freigegeben, PDF.js-Task wird erst nach Ende der OCR geschlossen; maximal zehn Seiten und 12.000 OCR-Zeichen. Bestehende Buchungs- und Scope-Tests bleiben in der Gesamtregression enthalten.
- **Phase 3 / Plattform:** PWA-Webexport `8636ca931291ddbc` PASS. SQLite-WASM/OPFS-Problem in Playwright WebKit bleibt offen; IndexedDB-Schreibfaehigkeit allein ist kein SQLite-Persistenznachweis. iOS/Safari und nativer Android-Update-/Datenerhalt **NOT_RUN**.
- **Phase 4 / Sicherheit:** keine neuen Dependencies, keine externen OCR-Aufrufe, keine Datenloeschung. Drei moderate `css-what` Findings bleiben offen; Registry-Audit NOT_RUN wegen nicht erreichbarer Registry.
- **Phase 5 / Release:** APK v10 wurde mit dem geschuetzten Testschluessel geprueft. Artefakt liegt im bestehenden Smartphone-Testordner. Die aktuelle OCR-Aenderung betrifft Web-PDF-Code; kein neuer APK-Build erforderlich, solange kein nativer Android-Code geaendert wird.
- **Phase 6 / Git und Testhosting:** PR #52 regulaer gemergt (`02c3b628fb1e5a833d9fc687f99e0db9d9582a48`); sein Render-Testdeploy ist live. Der neue lokale OCR-Fix ist noch nicht gepusht; daher noch kein zugehoeriger PR oder Render-Deploy.
- **Phase 7 / Freigabe:** keine Produktionsfreigabe. Offen: Safari-Persistenz, echtes iPhone-/Android-Geraet, Android-Update-Datenerhalt und kompatible Aktualisierung der moderaten Abhaengigkeiten.

## Merge- und Hosting-Nachtrag 10.12.2026

- **GitHub:** PR #53 regulär gemergt; Merge-Commit `a63e61069cf2f666d9f93db53e7438be1b77609e`.
- **Render-Testhosting:** API-Status `live` für `dep-dcdhg27b9u1s73b5a950`, Commit `3e420c2db487d8a9b4e4bbe521a3f031dbbf7335`. Externer HTTPS-Abruf blockiert; Header-/Live-Browserabnahme **NOT_VERIFIED**.
## Aktueller Abgleich 11.12.2026 - Navigation, visuelle Galerie und OCR-Bildtests

- **Programmierung/UX:** Die bestehende Expo-App fuehrt Finanzfunktionen unter Finanzen, Erfassung unter Erfassen, Planungswerkzeuge unter Planung und Organisation/Archiv/Einstellungen unter Mehr. Kategoriepflege ist eine einzige hierarchische, einklappbare Liste mit kontextbezogenen Aktionen. Scope-Kopf wird auf nicht-finanziellen Seiten nicht wiederholt. Seitenueberschriften sind semantisch ausgezeichnet.
- **Bild-OCR:** 100 synthetische PNG-Kassenbons wurden ueber den echten PWA-Bildimport durch die lokale WASM-Texterkennung verarbeitet. Haendler: 100/100; Datum: 100/100; Endbetrag: 97/100. Schatten und verblasster Druck erzeugten drei falsche Endbetraege; unsichere Vorschlaege bleiben zur Korrektur sichtbar. 100 Entwuerfe, keine Buchung ohne Nutzeraktion, keine externen Requests. Kamera-/Geraete-OCR NOT_RUN.
- **Visueller Nachweis:** Vorher/Nachher-Galerien umfassen 23 aktuelle App-Routen auf Desktop in Hell/Dunkel sowie auf 360x780 Smartphone in Hell/Dunkel, jeweils 92 Screenshots. Layoutguard ohne Clipping/Browserdialog/Fehler. Links: `docs/ui-screenshots/current-complete-product-gallery-2026-12-10-before-all.html` und `docs/ui-screenshots/current-complete-product-gallery-2026-12-11.html`.
- **Geraetegrenze:** 360x780 sind PWA-Browser-Viewport-Simulationen. Keine native Android- oder echte iPhone-Ansicht in dieser Runde; beide bleiben NOT_RUN.
- **Regression:** `node scripts/run-full-regression.cjs` **1146/1146 PASS** (692+12+37+319+86). Echte Chromium-PWA-Ablaufpruefung fuer Bild, Text-PDF und mehrseitigen Scan-PDF PASS; ca. 1.338 ms OCR, 27,6 MB Heap, keine externen Requests.
- **Android:** Signierte Test-APK VersionCode 11 erstellt unter `C:\HA11` (CMake 3.31.6, NDK 27.1.12297006, Gradle 9.4.1). Paket `app.haushalt.planer.test2`; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `3FD7E927A744E38D8E814B0A90223E4D2E875F54E526C58742FD39FED7F02054`. Kein angeschlossenes Androidgeraet; Update/Datenuebernahme NOT_RUN.
- **Offene Freigabepunkte:** SQLite-WASM-Worker via OPFS in WebKit bleibt fehlerhaft; keine persistente IndexedDB-Migration als Ersatz aktiviert. iPhone/Safari/Kamera NOT_RUN. Drei moderate transitive CSS-Befunde bleiben mangels kompatibler Upstream-Version offen.

## Arbeitsnachtrag 11.12.2026 – Haushaltsauswahl und Android v12

- **FEHLERURSACHE:** Der Browser-Neustart stellte den ersten Haushalt wieder her statt des zuvor ausgewählten. Dadurch wirkte das private Konto nach Reload verloren, obwohl es in der SQLite-Datenbank verblieb. Zusätzlich klassifizierte die alte Demo-Normalisierung Finanzdatensätze bei jedem Start erneut. Beide Fehler wurden korrigiert: aktive Haushaltsauswahl wird lokal in `app_preferences` gespeichert und wiederhergestellt; die synthetische Scope-Normalisierung wird transaktionsgesichert einmalig protokolliert und bewahrt das private Beispielkonto.
- **NACHWEIS:** PWA-Browserablauf nach erneutem Start besteht einschließlich ausgewähltem Beispielhaushalt, privatem Konto und Betrag `1.200,00`; Bild-OCR sowie Text- und Scan-PDF-Prüfungen bestehen ohne externe Requests. Gesamtregression **1148/1148 PASS**. PWA-Build-ID `ff271f672e62467b`.
- **ANDROID:** Signierte Release-APK VersionCode **12**, VersionName `0.1.0-newtest.12`, Paket `app.haushalt.planer.test2`, RSA-3072/V2. Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `F48F908B7AFCA76EC376E9DFCAD0CE86FDC11BC1A90365A3ED5392731EE55B95`. Artefakt `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v12.apk`. Der erste Versuch im langen Checkout scheiterte am CMake/Ninja-Pfad; der zweite Build in der bekannten kurzen Kopie `C:\HA11` war erfolgreich. Persönlicher Installations-/Datenerhaltstest mangels angeschlossenem Smartphone **NOT_RUN**.
- **GIT/DEPLOY:** Commit `665c74ceb5ca53eb06113ee540b7cdfe3c14ada0` regulär auf den Integrationsbranch gepusht; PR #56 ohne Umgehung regulär gemergt (Merge-Commit `2ebcdc0617e0079a2878a2363af7f40ab549383d`). Render meldet Testdeploy `dep-dcdkp4bbc2fs73b95lk0` für `665c74c` als **live**. Direkter externer HTTPS-Header-/Browserabruf aus dieser Umgebung war blockiert; dafür kein Live-PASS behauptet. Kein Produktivdeployment.
- **WEITER OFFEN:** WebKit/Safari-SQLite über OPFS, echte iPhone-/Kamera-Abnahme und drei moderate transitive CSS-Befunde. Die 100-Bon-Benchmarkwerte und die 23-Routen-Vorher/Nachher-Galerien sind im vorherigen Abschnitt dokumentiert; die PWA-Viewport-Simulation ersetzt keine native Geräteabnahme.

## Safari- und Abhaengigkeitsnachtrag 11.12.2026

- **Expo-SQLite-Webpfad:** Im installierten `expo-sqlite` 58.0.18 bindet `mobile/node_modules/expo-sqlite/web/worker.ts` `AccessHandlePoolVFS` als persistentes VFS fest ein. `MemoryVFS` wird nur fuer `:memory:`-Datenbanken registriert. `configureWeb({wasmURL})` tauscht laut SDK-Dokumentation den WASM-Build, nicht das Dateisystem/VFS. Der beobachtete WebKit-Fehler kann daher nicht sicher per Header- oder WASM-URL-Aenderung behoben werden.
- **IndexedDB-Alternative:** Das upstream wa-sqlite-Projekt fuehrt `IDBBatchAtomicVFS` mit IndexedDB und atomaren Schreibbatches; der Beispielcode benoetigt asynchrone SQLite-Exports (Asyncify/JSPI) und ist laut Projekt als Beispiel/Proof of Concept gekennzeichnet. Ein Wechsel erfordert einen eigenen Expo-Worker-/VFS-Adapter, bestehenden SQLite-Bestand migrieren, Mehrtab-/Lock-/Crash-/Offline-Neustarttests und Datenintegritaetsvergleich. Kein Backendwechsel wurde aktiviert und kein Bestand geoeffnet, geloescht oder migriert.
- **Safari-Nachweis:** Der lokale Playwright-WebKit-Port wirft fuer das aktuelle `createSyncAccessHandle` `NotSupportedError: Backend does not support this operation`. Das belegt nur diesen Testport; echtes iPhone-Safari bleibt **NOT_RUN**.
- **Abhaengigkeitsbefunde:** Lokaler Baum: `react-native-svg` 15.16.0 -> `css-select` 5.2.2 -> `css-what` 6.2.2. App-Quellen importieren nur statische `Svg`/`Path`/`Circle`/`Rect`-Icons; `SvgXml`/`SvgCss`/dynamische XML-Eingaben werden nicht verwendet. Das senkt die beobachtete Angriffsoberflaeche, hebt die drei moderaten Advisory-Befunde aber nicht auf. `npm audit` wurde bei nicht erreichbarer Registry nicht wiederholt; kein inkompatibles Override gesetzt.
- **Quellen:** [Expo SDK 58 SQLite](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/), [wa-sqlite-Beispiele und VFS-Eigenschaften](https://github.com/rhashimoto/wa-sqlite/blob/master/src/examples/README.md).

## Entwicklungsumgebung und Regressionsnachtrag 11.12.2026

- **Repository:** `cstaudy/Haushaltsapp`; `main` und `integration/complete-haushaltsapp-consolidation` auf `87a896c8b1d7c031237d7c75b2406298f3906d71`, PR #59 enthalten. Lokaler Branch verfolgt das gleichnamige Remote. VS Code im verifizierten Projektpfad geöffnet.
- **Produktphasen:** Der bestehende dokumentierte Abschluss bleibt gültig: OCR 100 Bilder mit 97 % exakten Beträgen und null falsch vorausgefüllten Werten, 92 visuelle App-Aufnahmen sowie Android-Testversion 14. Dieses Arbeitspaket startet keine abgeschlossene Phase neu.
- **Zusätzliche Gate-Korrekturen:** Release-Signier-Regression für Windows/Expo-Gradle-Template abgesichert; Noble-Esm-Integritätstest ist unabhängig von Windows-CRLF. Gesamtregression **1150/1150 PASS**. Diff-Check PASS und Secret-Pattern-Scan ohne Treffer.
- **Lokaler Android-Status:** ADB Platform-Tools 37.0.3, Android-Plattform 37.0, Build-Tools 37.0.0, NDK 27.1.12297006 und CMake 3.31.6 sind installiert. Gradle 9.4.1 Debug-Build über Kurzpfad für alle vier ABIs **PASS**; Debug-APK `mobile/android/app/build/outputs/apk/debug/app-debug.apk` (Paket `app.haushalt.planer.test`, VersionCode 1, SHA-256 `270AF38BABF778B73231AA6D4BE3B527E20BFE4D4E08CF9B804818CD0890B650`). Android Studio verlangt Adminrechte und wurde nicht eingerichtet; kein ADB-Gerät angeschlossen, echter Gerätetest **NOT_RUN**.
- Code-/Dokumentänderungen aus Commit `555abb87` wurden regulär nach PR #60 gemergt; Merge-Commit `e5eeee22ee733baf29f172de9fce40a272770c55` steht auf `main` und nach Fast-Forward auch auf Integration. Render-Test-PWA Deploy `dep-dce11lbtqb8s739s6ji0` **live**. Keine Produktivbereitstellung. Drei moderate CSS-Advisories, WebKit/OPFS und echte iPhone-/Geräteabnahmen bleiben wie zuvor dokumentiert offen.
## Arbeitspaket 11.12.2026 – Restore-Sperre für ausstehende Synchronisierung

- **Phase 1 / Backup und Wiederherstellung – CODE PASS:** Vor dem Import ausstehender Buchungen wird pro Konto eine dauerhafte SQLite-Sperre mit Backup-ID und Integritätsprüfsumme gesetzt. Sync, Empfangsbestätigungsabgleich, Queue-Änderung und Backup-Export bleiben bis zum erfolgreichen Haushalts-DB-Commit blockiert. Ein abgebrochener Restore lässt die Sperre zur sicheren Wiederholung bestehen; eine andere Backup-ID kann sie nicht übernehmen.
- **Wiederaufnahme:** Ein erneuter Versuch mit derselben Backupkennung ist idempotent. Der Adapter hebt die Sperre erst nach erfolgreicher SQLite- und Dateiwiederherstellung auf. Wiederhergestellte Queue-IDs werden additiv und wiederholbar übernommen.
- **Nachweise:** Gezielte Controller-/Adapter-/Queue-Suite **48/48 PASS**; Persistenz-/Abbruch-/In-Flight-Tests enthalten. Vollregression **1166/1166 PASS**. Expo-PWA-Build `4ed52e8aa43913cf`. Chromium-Praxislauf **PASS**: Scope-Persistenz nach Reload, Bild-OCR, Text-/Scan-PDF, editierbarer Entwurf und Haupt-/Unterkategoriepflege; 1326 ms OCR, 23,1 MB Heap, 0 externe Requests, 0 Browserfehler. Separater SQLite-/IndexedDB-Prototyplauf: **23/23 PASS** über WebKit und Chromium einschließlich Neustart, Offline, paralleler Tabs, Rollback, Integrität und Migration.
- **Sicherheitsgrenze:** Nur synthetische Browser-Fixtures; kein tatsächlicher Cloud-Upload, Haushaltsrestore über Netzwerk oder iPhone-Safari-Lauf. Die Sperre ist in der produktiven Restore-Verdrahtung implementiert, aber vor aktiviertem Cloud-Backup bleibt ein isolierter echter Geräte-/Cloud-End-to-End-Lauf erforderlich.
- **Weiter offen:** Persistenter Safari-/iPhone-SQLite-VFS samt datenerhaltendem Migrationspfad, reale iOS-Abnahme sowie bislang offene Punkte der Phasen 1–7 werden nicht durch diesen Einzelbaustein als abgeschlossen gewertet.
- **Veröffentlichung:** PR #71 regulär gemergt mit Merge-Commit `1bb97f0a3d27c2d682bca4ef45389d9b6dc39f91`; beide Branches fast-forward-synchronisiert. Render-Test-PWA Deploy `dep-dce3unirblcs73a7ieig` meldet denselben Commit **live**; öffentlicher HTTPS-Smoke: HTTP 200, Titel „Haushaltsplaner“.

## Safari-/SQLite-Integrationsadapter – 11.12.2026

- **Phase 1 – SQLite-Datenpfad / synthetischer Abnahmestand:** Ein asynchroner Expo-SQLite-kompatibler Adapter und eine persistente SQLite-/IndexedDB-Ablage sind implementiert. Die echte App kann diese Ablage ausschließlich über `__HAUSHALTSAPP_SQLITE_BACKEND_TEST__ === 'indexeddb'` verwenden; der normale Backendpfad ist nicht umgeschaltet.
- **Datenerhaltende Kopie:** Ein bereits geöffneter und transaktionsfreier Expo-SQLite-Bestand kann in ein leeres Ziel kopiert werden. Der Vorgang prüft SHA-256, `integrity_check`, `foreign_key_check`, optionale Schema-Migration und fachliche Validierung; das unveränderte Quellabbild wird im gleichen atomaren IndexedDB-Schritt gesichert. Überschreiben, abweichende Wiederholung und Migration eines aktiven Transaktionsbestands werden verweigert.
- **Praxisnachweis:** Synthetischer Haushaltsbestand mit Buchung, Haupt-/Unterkategorie, Konto, Fremdschlüsseln und Dokumentbytes bestand in WebKit und Chromium einschließlich Rollback, parallelen Tabs, Offlinezugriff, Migration/Wiederholung und Neustart. Die vollständige Expo-PWA bestand zusätzlich Bild-/PDF-OCR, editierbare Buchung, Belegvorschau und hierarchische Kategorien in beiden Browsern. Gesamtregression **1166/1166 PASS**; keine externen Requests oder Seitenfehler.
- **Dateiablage:** Neue lokale Webbelege werden als ArrayBuffer-Bytes statt Safari-`File`/`Blob`-Objekte in IndexedDB abgelegt; alte Blobdatensätze bleiben lesbar. Dateigröße/-signatur und dekodierte gespeicherte Bildvorschau sind praktisch geprüft.
- **Phase 4 – Abhängigkeiten:** Registry-Audit für Mobile-Produktions- und Gesamtgraph meldet jeweils null Vulnerabilities; `react-native-svg`, `css-select` und `css-what` sind im Mobile-Dependency-Baum nicht vorhanden.
- **Weiterhin offen / kein Go-Live:** Das installierte Expo-Web-SQLite-Backend kann seinen persistierenden OPFS-Bestand im Playwright-WebKit-Port wegen fehlendem `createSyncAccessHandle` nicht öffnen. Dadurch konnte kein echtes Quellabbild aus Safari-OPFS exportiert und keine bestehende Safari-Datenbank migriert werden. Der synthetische Kopierpfad ist kein Nachweis für dieses Quell-VFS. Kein automatischer Backendwechsel und keine Bestandsmigration; echtes iPhone-Safari bleibt **NOT_RUN**.
- **Veröffentlichung:** Änderungspaket lokal geprüft; Diff-/Secret-Gates, Commit, Push, regulärer PR-Merge und Render-Testbereitstellung stehen noch aus.

## Promotionsnachtrag 11.12.2026

- Diff- und Secret-Gates bestanden. Commit `e8b48008a68996585305d7baa214771c12c0acfa` wurde regulär gepusht; PR #73 ist regulär nach `main` gemergt (Merge-Commit `f510049b2a80626130813b9c0648df91ecc7d9ac`), Integration ist per Fast-Forward synchron.
- Render-Testbereitstellung noch zu verifizieren; der Render-Connector erfordert zunächst die Auswahl des Workspaces „My Workspace“ (`tea-da5cvhgu01pc73eqrbe0`).
# Aktueller Abgleich 27.12.2026 – OCR-Bildbenchmark und Android v25

- **Phase 1 / Belegerfassung:** 100 unterschiedliche synthetische Belegbilder über den Expo-PWA-Upload und lokale Tesseract-WASM-OCR verarbeitet. Händler 100/100, Datum 100/100, Endbetrag 95/100; falsche Vorschläge 0, unerkannte Beträge 5, editierbare Entwürfe 100/100, automatische Buchungen 0, externe Requests 0, Browserfehler 0. Unsichere Endbeträge bleiben leer. Vollständiger Nachweis: `docs/ui-screenshots/receipt-ocr-image-benchmark-adaptive-2026-12-27.json`. Das ist Chromium/Edge-Bildimport, keine Geräte-/Kamera- oder Safari-Abnahme.
- **Programmierung und Tests:** Lidl-OCR-Korrektur und konservativer Retry über zwei adaptive lokale Bildvarianten; gleiche erkannte Summe und jeweils mindestens 90 % Zeilenkonfidenz erforderlich. Gesamtregression 1187/1187 PASS, OCR-Tests 16/16 PASS, Expo-Webexport PASS, `git diff --check` PASS, manueller Secret-Pattern-Scan ohne Treffer. Ausgeführt unter Node 24.19.0. Node 22 nicht installiert (**NOT_RUN**); vollständiger Secret-Scanner nicht verfügbar.
- **Android:** Signierte Test-APK VersionCode 25 erstellt: Paket `app.haushalt.planer.test2`, VersionName `0.1.0-newtest.25`, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `EF1BAD13BC416C30A4F6DA000797553C8E80B1481C1C20540D570512C05A1067`. Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v25.apk`. ADB meldet keine Geräte; Installation/Update und Datenerhalt **NOT_RUN**.
- **Veröffentlichung:** Stand ist lokal in `C:\HA21`; Commit, Push, PR, Merge und Render-Deployment dieses Pakets **NOT_RUN**. Echte iPhone/Safari- sowie native Android-Kameraabnahme **NOT_RUN**.

## Zusatznachweis 27.12.2026 – OPFS-Quellkopie für Safari

- Der Web-only Migrationsbaustein liest eine geschlossene Expo-OPFS-Dateihülle, validiert Metadaten/SQLite-Version und importiert Quellbytes mit SHA-256, SQLite-Integritäts- und Fremdschlüsselprüfung atomar in das persistente IndexedDB-Ziel. Exakte Quellbytes werden als Rücksicherung aufbewahrt. Wiederholung derselben Quelle ist idempotent; bestehendes abweichendes Ziel oder nicht bestätigter Quellverschluss wird abgewiesen.
- Prüfung mit synthetischer OPFS-Hülle und SQLite-Datenbank in Playwright WebKit und Chromium. Dies ist ein Browser-Engine-Test, keine iPhone-Safari-Abnahme und kein Beweis realer OPFS-Exklusivität. Da `sourceClosed` eine Caller-Assertion ist, bleibt Aktivierung im normalen Start gesperrt.
- Implementierung und synthetischer Nachweis PASS; reale Safari-OPFS-Migration, Appstart mit umgeschaltetem Backend, iPhone-Reload/Offline/Update und native Gerätetests **NOT_RUN**. Kein Benutzerdatenbestand wurde verändert.
- PR #80 regulär gemergt (`53d6d3b31503f682432d9e119676c115b05bb7ef`); Render-Testdeploy `dep-dcol0aom7kps739jkr10` live, HTTPS 200 und COOP/COEP/CORP bestätigt. Mobile-/Backend-Audit jeweils 0 Findings; betroffene alte CSS-Pakete nicht im aktuellen Mobile-Baum.
- Signierte Android-Test-APK v27 ist für den synchronisierten App-Stand erstellt und geprüft: Paket `app.haushalt.planer.test2`, VersionCode 27, RSA-3072/V2, Zertifikat `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, SHA-256 `2E4A6B3E3514C80C4EF8ABB9627E9970ABC03C29C7A9FA9C4CC13F95A2172FD2`; lokaler Smartphone-Testordner. Installation/Update und Datenerhalt auf echtem Android **NOT_RUN**.

## Navigationsnachtrag 28.12.2026 – Finanz- und Planungsbereiche

- **Struktur:** Finanzen enthält Buchungsjournal, Ausgabenanalyse, Konten und Haushalt. Budgets, Fixkosten/Abos, Kredite und Sparziele sind zentral unter Planung gruppiert. Die zentrale Seitentab-Zuordnung und Strukturregression sichern diese Plätze ab; keine zweite Verwaltungsoberfläche wurde angelegt.
- **Benutzerführung:** Planungsseiten zeigen den gewählten privaten/gemeinsamen Bereich kompakt mit einem Link zum Ändern. Der irreführende zusätzliche Titel „Meine Finanzen“ ist dort entfernt. Die vier Funktionsgruppen bleiben zunächst eingeklappt.
- **Nachweise:** Gezielte Navigation-/Strukturtests **53/53 PASS**; Gesamtregression **1192/1192 PASS**; Expo-PWA-Export `90c6ebb764eef840` **PASS**. Tatsächliche Expo-PWA-Galerie: 52 Screenshots mit synthetischen Daten, **0** Dialogen und **0** Browserfehlern. Galerie-Manifest: `docs/ui-screenshots/current-complete-product-gallery-2026-12-28.json`; mobile Planung: `docs/ui-screenshots/product-app-complete-2026-12-28-planning-light-390x844.png`.
- **Android:** Signierte Release-APK v31 erstellt und verifiziert: Paket `app.haushalt.planer.test2`, VersionCode 31, RSA-3072/V2, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `EEAAB91637094DBC0EC8368BCED71C148BAD253631DA1650873F821664972ADE`; Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v31.apk`. Geräteinstallation und Datenerhalt **NOT_RUN**.
- **Veröffentlichung / Grenzen:** Diese Änderung ist lokal geprüft; Commit, Push, PR, Merge und Render-Deployment dieses Pakets stehen noch aus. Echte iPhone-/Safari-Prüfung, persistente Safari-Datenbankmigration und Android-Update auf einem Gerät bleiben **NOT_RUN**. Android-Build meldete vorhandene CMake-/Gradle-Deprecations, aber keinen Buildfehler.

## UX-Nachtrag 28.12.2026 – Nutzerfeedback und progressive Planung

- **Nutzerfeedback:** Eine qualitative Sichtung öffentlicher YNAB-, Wallet-, Splitwise- und Finanzguru-Seiten fand wiederkehrendes Lob für schnelle Erfassung, verständliche verfügbare Mittel, nützliche Erklärungen und einfaches Teilen. Wiederkehrende Kritik betraf zusätzliche Schritte, überladene bzw. häufig veränderte Navigation, schwer anpassbare Kategorien und Vertrauen in Synchronisierung/Salden. Das Material ist anekdotisch und nicht repräsentativ; Quellen und Grenzen stehen in `docs/USER-RESEARCH-UX-2026-12-28.md`.
- **Umsetzung:** Die echte Planungsseite beginnt mit „Monatsplanung“ und einer verfügbaren Kennzahl. Seltenere Werkzeuge sind hinter einer beschrifteten, zugänglichen Aufklappaktion verborgen. Keine neue Verwaltungsoberfläche und keine Datenlogik wurden eingeführt.
- **Prüfung:** `node scripts/mobile-ui-structure.test.cjs` **46/46 PASS**; `node scripts/run-full-regression.cjs` **1192/1192 PASS**; `npm.cmd --prefix mobile run pwa:build` **PASS**, Export-ID `c07f41fd18f2f5f0`. Produktgalerie **53 Aufnahmen, 0 Dialoge, 0 Browserfehler**; Manifest `docs/ui-screenshots/current-complete-product-gallery-2026-12-28.json`. Mobile 390×844 zeigt die kompakte und die geöffnete Planung. Das sind Browsernachweise, keine native iPhone-/Android-Abnahme.
- **Android:** Signierte Release-Test-APK v32: `app.haushalt.planer.test2`, VersionCode 32, VersionName `0.1.0-newtest.32`, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`. APK `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v32.apk`, SHA-256 `D88E278975A7695F1C645D732FCD168E4C17D65899F334EAB8084B301D71090A`. Der Release-Build war erfolgreich; Installation/Upgrade und Datenerhalt auf einem physischen Android-Gerät **NOT_RUN**.
- **Offene Nachweise:** Echte iPhone-/Safari-Ausführung, reale Android-Geräteprüfung und erneuter Live-Render-Smoketest für diesen Änderungssatz sind vorerst **NOT_RUN**. Diese UX-Änderung schließt die bekannten Safari-OPFS-/Migrationsgrenzen nicht.

## Android-Praxisnachtrag 28.12.2026 – APK v32, Buchung, OCR und Updatepfad

- **Gerät:** Android-35-Emulator `HaushaltsappCryptoApi35Fresh2`, API 35, Pixel-6-Profil. Zu Testbeginn war `app.haushalt.planer.test2` nicht installiert. Nur synthetische Testinhalte verwendet.
- **Buchung:** Auf dem echten nativen Expo-Screen eine private Ausgabe mit € 12,34, synthetischem Geschäft „SynthetischerMarkt“ und Hauptkategorie „Lebensmittel“ gespeichert. Bestätigungsdialog erschien. Anschließend stand der Eintrag mit Datum, Betrag und Kategorie im privaten Buchungsjournal: **PASS**.
- **Update/Datenhalt:** Erstinstallation VersionCode 32; `firstInstallTime` 16:15:12. Danach APK v31 mit gleicher Signatur und ADB-Downgrade-Option installiert. `firstInstallTime` blieb gleich und der synthetische Eintrag war in v31 sichtbar. Anschließend v32 regulär darüber installiert; `firstInstallTime` blieb gleich und der Eintrag war in v32 weiterhin sichtbar: **PASS** für diesen Emulatorlauf. Das ist kein Test mit einem früheren echten Benutzerdatenbestand oder physischem Smartphone.
- **Native OCR-Bildimport:** Synthetisches Receipt-PNG über den Android-Systembildwähler ausgewählt. Lokale ML-Kit-Erkennung übernahm Betrag € 12,34 und Datum 28.12.2026 in den bearbeitbaren Entwurf. Die App zeigte „Bitte die Angaben prüfen; es wurde noch nichts gebucht.“: **PASS** für Betrag/Datum und Bestätigungsschutz. Händlererkennung und Kategorie-/Unterkategorievorschlag wurden bei diesem Beleg nicht nachgewiesen; Fotoaufnahme/Kamera wurde nicht getestet. Der OCR-Entwurf wurde nicht gespeichert.
- **Screenshots:** `docs/ui-screenshots/product-app-android-v32-ocr-draft-api35-1080x2400.png` und `docs/ui-screenshots/product-app-android-v32-journal-api35-1080x2400.png`; synthetische Daten, Emulatorhellmodus.
- **Offen:** Physisches Android, echte Kamera, Android-Offline/Neustart nach OCR und echtes iPhone/Safari bleiben **NOT_RUN**. Der Android-Emulatorlauf ist kein physischer Gerätebeweis.

## Produktnachtrag 28.12.2026 – LohnCheck und Haushaltseinnahmen

- **Ist-Analyse:** LohnCheck hält Monatsdaten in einem AES-GCM-verschlüsselten lokalen Tresor. Der Quellimport liest Dokumenttext/OCR zur Prüfung, archiviert die Originaldatei aber aktuell nicht dauerhaft im Vault. Bestätigte LohnCheck-Monate erzeugen noch keine Haushaltseinnahme. Das allgemeine Haushalts-Belegarchiv ist ein separater lokaler Speicher.
- **Fachliche Grenze:** Der lokale KV-Katalog enthält ausgewählte Metall-KV-Referenzen mit offenem Quellen-/Fachabnahmestatus, keine allgemeine österreichische Anspruchsprüfung. Die Steuerreferenz 2026/2027 ist kein vollständiger Brutto-Netto-Rechner.
- **Nächster Umsetzungsvorschlag:** Dokumente lokal prüfen; Original-Lohnzettel und Detaildaten im verschlüsselten privaten Tresor archivieren; bestätigtes Netto danach optional als private Einnahme in die normale Buchungsmaske vorbereiten. Kontoauszug ohne Bankverbindung lokal vergleichen und Treffer vor Duplikatvermeidung bestätigen. Kein automatischer Import oder gemeinsames Teilen.
- **Spezifikation:** `docs/LOHNCHECK-EINNAHMEN-UND-BELEGFLUSS-2026-12-28.md` enthält Datenfluss, Speichergrenzen, fachliche Prüfregeln, Navigation und Abnahmekriterien. Dies ist eine Anforderungsspezifikation, keine implementierte Funktion und kein Testnachweis.

## Aktueller Arbeitsnachtrag 28.12.2026 – WebKit-Händlerfluss

- Programmierung: Händlerauflösung beim bestätigten Speichern ergänzt; kontogebundene Belege speichern bestätigte Händler-/Kategorieempfehlungen transaktional und owner-/scope-getrennt.
- Regression: **1211/1211 PASS**. Browserpraxis: synthetischer Ablauf in Playwright WebKit und Chromium **PASS** für persistente Buchung, Bild-/PDF-OCR, wiederholte Händlerkategorie, Kategorienhierarchie, LohnCheck-Vollbackup und bestätigungspflichtigen Nettoentwurf.
- Expo-PWA-Build `de7633229e29f1af`.
- Android-Gerät nicht verbunden; native Installations-/Upgrade-/Datenerhalt und iOS-Geräteprüfung **NOT_RUN**. Echte Safari-Bestandsmigration **NOT_RUN**.
- KV-Quellenprüfung: Metallgewerbe-Arbeiter:innen 2027 mit WKO-Tabelle abgeglichen; übrige Angestellten-/Branchen-KVs und fachliche Abnahme offen.
- Veröffentlichung bleibt aus: lokaler Secret-Scanner fehlt; kein Push/PR/Deploy ausgeführt.
- Signierte Android-APK v35 erstellt; Paket `app.haushalt.planer.test2`, VersionCode 35, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `A6CF1667B1424B60F34C0FA92935629639DECC9442A9F70E2C858FD7DF4BECAB`. Geräteinstallation und Update-/Datenerhalt bleiben NOT_RUN.

- **Secret-Scan-Korrektur:** Gitleaks v8.30.1 verifiziert und staged Diff 0 Leaks. Kein Push oder PR, bevor der Branchabstand zum Integrationsziel geklärt und die reguläre Mergebasis hergestellt ist.

## Arbeitsnachtrag 28.12.2026 – Android-LohnCheck OCR

- Android-LohnCheck Contract 3 erlaubt ab Android 15 lokale Bilddateien sowie Text-/Scan-PDFs. ML Kit Text Recognition ist als gebündelte Bibliothek im Android-Modul eingebunden; Scan-PDF-Seiten werden im bestehenden isolierten Prozess auf höchstens 2600 px gerendert, Bilder auf höchstens 3000 px / 40 MP begrenzt. Es gibt keinen Netzwerk- oder Dateischreibpfad im Scanner.
- Importvertragstests: **6/6 PASS**; Gesamtregression unter Node 22: **1212/1212 PASS**; `:app:compileDebugKotlin` PASS; geschützter Release-Build PASS.
- APK v36: `app.haushalt.planer.test2`, VersionCode 36 / `0.1.0-newtest.36`, RSA-3072/V2, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `C236053E6AFA0FF46C2198108E7744257C9E12F52038E2065423513BBCABE55B`; `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v36.apk`.
- Expo-PWA neu gebaut: `0237557d4aaa0d55`. Android-Debug- und Release-Kompilierung sind PASS; echte Android-Dateiauswahl, On-device ML Kit OCR und iPhone-Prüfung bleiben **NOT_RUN** mangels verbundenem Gerät. Keine neue Render-Liveprüfung in diesem Arbeitspaket.

## Arbeitsnachtrag 29.12.2026 – OCR-Ressourcensicherheit und APK v37

- Android-Bild-OCR schließt jetzt den übergebenen Read-only-Dateideskriptor auch bei Decoderfehlern zuverlässig. Nach der lokalen ML-Kit-Erkennung wird die Dateigröße erneut verglichen; Änderungen am Quelldokument schlagen fehlgeschlossen fehl.
- `:app:compileDebugKotlin` **PASS**; LohnCheck-Importtests **6/6 PASS**; Gesamtregression **1212/1212 PASS**.
- Geschützte Android-Test-APK v37 gebaut und unabhängig verifiziert: Paket `app.haushalt.planer.test2`, VersionCode 37, Version `0.1.0-newtest.37`, RSA-3072, Signatur v2, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`. APK-SHA-256 `B1703AFC2799921660C9A3CEE9ECE275EA0EA66DB23835200FDC5AE3FDC771F7`; Ablage `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v37.apk`.
- Expo-PWA neu exportiert: Build-ID `225defa9e3af0eda`, SQLite-WASM im Webbundle enthalten. Kein neuer Live-Deploy in diesem Arbeitspaket.
- Echte Android-Kamera-/Dateiauswahl und OCR-Laufzeit, APK-Update samt Datenerhalt, iPhone/Safari und nativer gerätebezogener OCR bleiben **NOT_RUN**; kein Gerät angeschlossen.

## Arbeitsnachtrag 29.12.2026 – Live- und OCR-Vertragsprüfung

- Render-Testdienst `srv-dccmt3vlot8c73df00kg`: Deployment `dep-dcptuei9lscs73eusl9g` für Commit `2bc0ff5a` steht auf **live**. `node scripts/verify-live-expo-pwa.cjs` besteht: crossOriginIsolated, aktiver Service Worker, SQLite-WASM HTTP 200 (641254 Byte), synthetische Buchung nach Reload und Offline-Start erhalten, keine Browserfehler.
- Scanner-Vertragstest ergänzt: falsche Dokumentmethode, Seitenzuordnung, unsicherer Text und überhöhte Seitenzahl werden abgelehnt. Zieltests **7/7 PASS**, Gesamtregression **1213/1213 PASS**.
- PR #93 für `2bc0ff5a`: vier GitHub-Actions-Jobs `backend`, `pwa`, `unit`, `expo-bundle` stehen auf `failure`; Diagnostik hat keine Logs/Annotationen. Ein gezielter Logdetailabruf lieferte HTTP 502. Lokale Gates sind bestanden; verbindliche Remote-Prüfungen werden nicht umgangen und der Merge bleibt offen.
- `emulator-5554` ist nicht verbunden; native Foto-/Scan-OCR und Installations-/Datenerhalt bleiben **NOT_RUN**. iPhone/Safari-Gerätetest ebenfalls **NOT_RUN**. APK v37 ist der aktuelle signierte Testbuild; der reine Testcode-Nachtrag ändert keine Android-Binärdatei.

## Arbeitsnachtrag 29.12.2026 – EXIF-Ausrichtung für Android-Belegbilder

- Android-Bild-OCR liest nun die lokale EXIF-Orientierung und richtet gedrehte oder gespiegelte Fotos vor ML Kit aus. Fehlerhafte/fehlende EXIF-Daten verwenden die normale Orientierung. Die Verarbeitung bleibt im isolierten Prozess und vollständig lokal.
- `:app:compileDebugKotlin` **PASS**; Gesamtregression **1213/1213 PASS**.
- Signierte Test-APK v38 unabhängig verifiziert: Paket `app.haushalt.planer.test2`, VersionCode 38 / `0.1.0-newtest.38`, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`. APK-SHA-256 `C2FCB7EECDC7395B5DC54E959CA76EAD0CD2A72B05ED3164B1F99651FC7F4324`; Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v38.apk`.
- Die Orientierungskorrektur ist kompiliert, aber ohne Android-Gerät nicht bildbasiert praktisch bestätigt (**NOT_RUN**). Das ist kein OCR-Genauigkeitsnachweis.

## Arbeitsnachtrag 29.12.2026 – sichtbarer LohnCheck-Importstatus

- Beim Öffnen des privaten LohnCheck-Tresors werden jetzt verständliche, für Android-Live-Regionen markierte Schritte angezeigt: Tresor öffnen, Dokument lokal lesen/OCR ausführen und Original verschlüsselt archivieren. Der Buchungs-/Prüfentwurf bleibt weiterhin bestätigungspflichtig.
- Gesamtregression **1213/1213 PASS** unter lokal vorhandenem Node **24.19.0**. Der dokumentierte Node-22-Lauf ist in dieser Umgebung **NOT_RUN**, da Node 22 nicht installiert ist. Android-Debug-Kompilierung **PASS**.
- Expo-PWA neu exportiert: Build-ID `437c84b0680ee7fa`; SQLite-WASM enthalten.
- Signierte APK v39 unabhängig geprüft: Paket `app.haushalt.planer.test2`, VersionCode 39 / `0.1.0-newtest.39`, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`. APK-SHA-256 `21FE11D57DB737A29909B4F94CF4D5C6D91F3CA3DC201CE7D7BED35861D48296`; Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v39.apk`.
- Echte Android-Geräte-/Screenreaderprüfung, Foto-OCR und Update-Datenerhalt bleiben mangels Gerät **NOT_RUN**. Der PWA-Export wurde gebaut; Render-Liveprüfung für diesen noch lokalen Stand **NOT_RUN**.
# Aktueller Nachtrag 30.12.2026 – Abhängigkeiten und lokale Plattformartefakte

## Nachtrag 30.12.2026 – vollständiger WebKit-App-E2E

- Synthetischer Expo-PWA-Ablauf in WebKit, IndexedDB-Testadapter: Belegbild, Text-/Scan-PDF, editierbarer Buchungsentwurf, Händler-Kategorievorschlag, Kategoriehierarchie, Scope-Persistenz und Disclosure-Steuerelemente **PASS**.
- OCR 937 ms, externe Requests 0, Browserfehler 0. Das ist kein physischer Safari-/iOS-Nachweis; iPhone bleibt **NOT_RUN**.

- Moderate npm-Prüfung: **0 vulnerabilities** nach kompatiblen Overrides (`minimatch` 11.0.31, `ua-parser-js` 1.0.42). Expo SDK-Abhängigkeitsprüfung PASS.
- iOS- und Android-JavaScript-Export PASS; Expo-Web-/PWA-Export PASS (`d56866b492141a54`); vollständige Regression **1216/1216 PASS**.
- Chromium- und WebKit-OCR-/Buchungs-/LohnCheck-E2E PASS (zuletzt 1038 ms / 752 ms), keine externen Requests oder Browserfehler. Der automatisierte Ablauf wartet vor der Kategorieauswahl auf den Abschluss der OCR-Händleraktualisierung.
- „Mehr“-Navigation praktisch in Chromium und WebKit geprüft: alle sechs Ziele öffnen; Startseitenmodul aus-/einschalten und Rückkehrnavigation bestehen. OCR im letzten Lauf 1038/752 ms, null externe Requests/Browserfehler.
- APK v45 wurde erfolgreich signiert und anhand von Paket, VersionCode, RSA-3072-Zertifikat und SHA-256 verifiziert. Physischer Android-Update-/Datenerhalt-Test und echte iPhone-Safari-Abnahme **NOT_RUN**.
- Push-Commit `0d57a709` und Render-Deploy `dep-dcqb44uc6qcc73f8vca0` live; Live-Smoke-Test für COI, WASM, Service Worker, lokale Persistenz und Offline-Start PASS. GitHub-Lauf `52702929749` mit fehlenden Job-Steps/Logs bleibt failure; kein Merge daraus abgeleitet.

## Nachtrag 30.12.2026 – persistente Safari-Migration

- Ein bereits migrierter IndexedDB-Snapshot trägt das Übergabe-SHA-256 über normale Schreibvorgänge weiter. App-Neustart überspringt OPFS nur, wenn der aktuelle Datenbank-Snapshot und das exakte Quellbackup beide erfolgreich verifiziert sind.
- Unit **2/2 PASS**, Gesamtregression **1223/1223 PASS**, synthetischer Adapterlauf in WebKit und Chromium PASS. Expo-PWA-Build `6ee790b4dcba42f4` PASS.
- Commit `649d4cd6` auf Integrationsbranch, Render-Deploy `dep-dcqkmbff3r2c73ckr6d0` live; Live-Smoke PASS für WASM, Service Worker, synthetische Persistenz/Reload und Offline-Start. Reale iPhone-Safari-Ausführung **NOT_RUN**; Browserautomation ist kein physischer Safari-Nachweis.

## Nachtrag 30.12.2026 – lokaler LohnCheck-Bankdokumentimport

- Web-LohnCheck: PDF-Textauslesung sowie lokale Bild-/Scan-PDF-OCR implementiert. Erlaubte Eingaben PDF/JPG/PNG, begrenzte Dateigröße/Seitenanzahl, editierbarer Entwurf und expliziter Vergleich; keine automatische Buchung und keine externen OCR-Requests.
- Scanner-Vertragstests **8/8 PASS**, Gesamtregression **1229/1229 PASS**. Chromium und WebKit synthetische End-to-End-Szenarien **PASS**; native iOS-/Android-Scannerpfade wurden dadurch nicht abgenommen.
- Expo PWA-Export samt lokalem OCR-Chunk, Android-JS-Export und iOS-JS-Export **PASS**. Signierte APK v55 unabhängig geprüft; Paket `app.haushalt.planer.test2`, VersionCode 55, RSA-3072/V2, APK-SHA-256 `17A2AD6E1A3E61C0B0DD6B140F089E62F971C83BEB35E5ECDF2C3987E4971FB9`.
- Commit `0c94d576b1a6ec8fa836c1cd3d816557d6272cc7` gepusht; Render-Deploy `dep-dcqmv8s9v7es73e1ck10` **live**. Live-Smoke: crossOriginIsolated, WASM, Service Worker, synthetische persistente Buchung, Offline-Start **PASS**; Browserfehler 0.
- Physisches iPhone/Safari, Android-Dateiauswahl/Kamera und Update-Datenerhalt **NOT_RUN**. Keine reale Dokumentenerkennungsquote erhoben; synthetische Belege erlauben keine Aussage zur Genauigkeit echter Bankunterlagen.

## Nachtrag 31.12.2026 – CSV-Kontoauszüge und produktionsnaher Archivblocker

- CSV-Parser für Semikolon/Tabulator sowie Buchungsdatum, Buchungstext, Betrag und Haben/Soll implementiert; uneindeutige Daten werden nicht geraten. CSV bis 400 KB wird lokal in den privaten LohnCheck-Import geführt. Keine automatische Buchung.
- Dokument-ID-Kollisionen im privaten Archiv werden begrenzt wiederholt; gezielter Kollisions-/Archivtest **PASS**. Gesamtregression **1234/1234 PASS**. Expo PWA-Paketierung **PASS**, iOS-/Android-JS-Exporte **PASS**.
- WebKit IndexedDB-Testadapter: drei CSV-Importe, verschlüsseltes Archiv, keine externen Requests oder Browserfehler **PASS**. Chromium Expo-SQLite-WASM: CSV-Auswertung sichtbar, verschlüsseltes Originalarchiv meldet `OperationError` bei dem Kontoauszugsablauf (**BLOCKED**). Dieser Adapterunterschied ist nicht als produktive SQLite-Abnahme zu werten.
- APK v56 signiert und unabhängig verifiziert: `app.haushalt.planer.test2`, VersionCode 56, RSA-3072/V2, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `9B67C9C3CDC0E3856A0A5BED0153A71AF2A37B39F3B27AC8CF3964692E8E11B7`.
- Wegen des noch offenen Chromium-/Expo-SQLite-Archivpfads bleibt dieses Änderungspaket lokal. Push, PR und Render-Deploy **NOT_RUN**. Echte iPhone-Safari- und physische Android-Tests/Datenerhalt **NOT_RUN**.
