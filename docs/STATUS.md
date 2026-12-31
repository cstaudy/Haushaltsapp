# Projektstatus – Haushaltsapp
## Ergänzung 31.12.2026 – Finanzdiagnose und bestätigte LohnCheck-Abgleiche

- Die Auswertung zeigt Diagnosewerte für Ausgaben im gewählten Zeitraum: vollständige Kategorienzuordnung, fehlende Kategorien, nicht deckungsgleiche Kategorieanteile und zugeordnete Belege. Archivierte, noch nicht gebuchte Kassenbons werden separat gezählt. SQL-Abfragen filtern Haushalt, Finanzbereich und privaten Eigentümer.
- LohnCheck speichert bestätigte Bank-zu-Lohnzettel-Abgleiche jetzt im passwortgeschützten privaten Tresor und zeigt die letzten drei. Es werden nur die für den Vergleich bestätigten Zahlungsdaten gespeichert; keine Buchung wird erzeugt. Tresorversion 8 migriert ältere Zustände ohne Löschung ihrer Inhalte.
- Regression **1239/1239 PASS** (LohnCheck **43/43**); Browser-End-to-End Chromium mit Expo-SQLite-WASM, lokalem Beleg-/Scan-PDF-OCR, Bestätigung, verschlüsseltem Abgleich und Wiederöffnung des Tresors **PASS**, externe Requests **0**.
- Expo-PWA-Export `23c57830bbd8b9d5` **PASS**. APK v59 geprüft: Paket `app.haushalt.planer.test2`, VersionCode 59 / `0.1.0-newtest.59`, RSA-3072/V2, Zertifikat `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, SHA-256 `8B162839609EFD35BD655B63A4286FE502A2720065E904B3536215F6DDD441D6`.
- WebKit-Retest blieb beim LohnCheck-Tresor-Entsperren hängen, bevor Finanzdiagnose/Verlauf erreicht wurden. Echtes iPhone/Safari sowie physischer Android-Update-/Datenerhalt bleiben **NOT_RUN**.
- Noch offen: automatische Zuordnung der letzten drei Kontoauszugseingänge zu drei Lohnzettelmonaten, Bank-Sync (nicht geplant) sowie Steuer-/Umsatzsteuerprüfung (nicht implementiert). Details stehen in `docs/FINANZDIAGNOSE-LOHNCHECK-2026-12-31.md`.

## Ergänzung 31.12.2026 – LohnCheck-Archivierung im Expo-SQLite-WASM-Pfad

- Behoben: Das LohnCheck-Dokumentarchiv liest IDs zuerst und holt verschlüsselte BLOBs einzeln ab, bevor SQLite-WASM den Speicher wiederverwenden kann. Ciphertext wird vor asynchroner Entschlüsselung kopiert und danach aus dem temporären Speicher entfernt. Ein Regressionstest simuliert wiederverwendete WASM-BLOB-Ansichten.
- Gesamtregression `node scripts/run-full-regression.cjs`: **1236/1236 PASS**; integrierte LohnCheck-Tests **40/40 PASS**. Expo-Abhängigkeiten aktuell; iOS- und Android-JavaScript-Exports **PASS**; PWA-Export/Packaging **PASS**, Build-ID `8792f773f0008125`.
- Vollständiger synthetischer Chromium-Produktablauf auf Expo-SQLite-WASM **PASS**: Lohnzettelarchiv, Bank-PDF-Text/CSV, Bankfoto-OCR, Scan-PDF-OCR, exakter Auszahlungsvergleich und Buchung erst nach Bestätigung; keine externen Requests oder Browserfehler. Wiederholte CSV-Archivierung ebenfalls **PASS**.
- Vollständiger WebKit-Browserablauf **PASS** mit dem isolierten IndexedDB-Testadapter. Das ist kein Safari-/iPhone-Gerätenachweis und kein WebKit-Nachweis für Expo-SQLite-WASM.
- Signierte Android-Test-APK v57 unabhängig verifiziert: Paket `app.haushalt.planer.test2`, VersionCode 57 / `0.1.0-newtest.57`, RSA-3072/V2, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`. APK-SHA-256 `9D0463621E91652D8D595527EB47F1096A4BE841C39AB7C65B3194730777B756`; Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v57.apk`.
- Registry-Audit fand zwei hohe transitive CLI-Befunde. Normale, kompatible Patchupdates (ohne Override/Force) heben `js-yaml` auf 4.3.3 sowie `ws` auf 7.5.16 und 6.2.9; erneuter `npm audit --audit-level=moderate`: **0 vulnerabilities**. Expo-Abhängigkeitsprüfung bleibt **PASS**; Regression nach Updates **1236/1236 PASS**.
- Gitleaks v8.30.1 aus dem offiziellen Release mit verifizierter Prüfsumme; gestagte Änderungen **0 Leaks**. `git diff --cached --check` **PASS**.
- Commit `abc68c3f` (inklusive `0a9bff80`) ist normal auf `integration/complete-haushaltsapp-consolidation` gepusht. Die bestehende Render-URL besteht den synthetischen Live-Smoke: Isolation, Service Worker, SQLite-WASM, Reload-Persistenz, Offline-Start und 0 Browserfehler. Der vom Live-HTML referenzierte App-Bundle-Hash weicht jedoch vom lokalen Export ab; daher ist genau dieser Commit **nicht als live bestätigt**. Render-MCP-Deploystatus wartet auf Workspace-Bestätigung.
- Für Commit `abc68c3f` wurden keine GitHub-Actions-Läufe oder Statuschecks gefunden. Die Branch-Protection-/Ruleset-API antwortet für die verbundene GitHub-Integration mit 403; verbindliche Merge-Voraussetzungen sind damit nicht einsehbar. PR #93 bleibt offen, ohne Mergeversuch. Native APK-Installation/Update samt Datenerhalt und iPhone-Safari bleiben **NOT_RUN**.

## Ergänzung 30.12.2026 – LohnCheck-Bankdokumente in der PWA und Android v55

- LohnCheck kann in der PWA neben TXT jetzt auch lokale PDF-, JPG- und PNG-Dateien prüfen. Bei durchsuchbaren PDFs wird der Text der gewählten Seite extrahiert; Scan-PDFs und Bilder verwenden den vorhandenen deutschen OCR-Worker im Browser. Kontoauszug und Lohnzettel bleiben privat im verschlüsselten Tresor. Es gibt keinen externen OCR-Aufruf.
- Die Auswahl führt unmittelbar in die Bankprüfung. Erkannten Text kann man vor dem Parsen bearbeiten; unklare Zeilen, Mehrfachbeträge und mögliche Duplikate bleiben markiert. Erst nach manueller Auswahl und Bestätigung wird mit einem archivierten Lohnzettel-Netto verglichen. Es wird keine Finanzbuchung erstellt.
- Zentrale Regression **1229/1229 PASS**, LohnCheck **33/33 PASS**. Chromium-E2E mit Expo-SQLite-Testlauf und WebKit-E2E mit IndexedDB-Testadapter bestehen jeweils für synthetischen Bank-PDF-Text, Bild-OCR, Scan-PDF-OCR und den bestätigten Nettovergleich. In beiden Läufen **0 externe Requests, 0 Browserfehler**. WebKit ist kein echtes iPhone-Safari-Gerät.
- Expo-Android-/iOS-JavaScript-Exports **PASS**; PWA-Build `1ca773e9b9e81168` **PASS**. Android-Release-APK v55 wurde mit dem geschützten Testschlüssel signiert und verifiziert: Paket `app.haushalt.planer.test2`, VersionCode 55 / `0.1.0-newtest.55`, RSA-3072/V2-Zertifikat `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`. APK-SHA-256 `17A2AD6E1A3E61C0B0DD6B140F089E62F971C83BEB35E5ECDF2C3987E4971FB9`, Größe 121703813 Byte; Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v55.apk`.
- **NOT_RUN:** physischer iPhone-Safari-Test, native Android-Installation/Update und Datenerhalt. `adb devices` zeigte kein verbundenes Gerät. OCR-Nachweis nutzt synthetische, scharfe Browser-Fixtures; er belegt keine Erkennungsquote für echte Bankdokumente oder native Kameraaufnahmen.
- Push und Render-Verifikation dieses Arbeitsstands folgen nach Commit.

## Ergänzung 30.12.2026 – Kontoauszug in LohnCheck prüfen, Android v54

- LohnCheck bietet jetzt getrennte Aktionen für „Lohnzettel prüfen“ und „Bankbeleg / Kontoauszug prüfen“. Die ausgewählte Quelldatei wird nach dem Entsperren lokal gelesen; das Original bleibt im privaten, verschlüsselten LohnCheck-Archiv. Es gibt keinen Bankzugriff und keine Übertragung an einen OCR-Dienst.
- Neue lokale Auswertung erkennt nur eindeutig datierte Zeilen mit genau einem österreichisch formatierten Betrag. Zahlungsrichtung wird aus explizitem Vorzeichen oder eindeutigen Buchungstexten abgeleitet; unklare Zeilen, mehrere Beträge und mögliche Duplikate bleiben sichtbar. Kein Wert wird ergänzt oder geraten.
- Ein ausgewählter Zahlungseingang kann nach ausdrücklicher Bestätigung mit einem bereits archivierten Lohnzettel-Netto verglichen werden. Eine Abweichung ist kein automatisches Fehlerurteil. Der Ablauf erstellt keine Finanzbuchung; eine spätere Buchung muss weiterhin separat vorbereitet und bestätigt werden.
- LohnCheck-Tests **32/32 PASS** einschließlich fünf neuer Parser-/Vergleichstests; zentrale Regression **1228/1228 PASS**. Chromium-E2E mit synthetischem Kontoauszug bestätigt lokalen Import, verschlüsseltes Archiv, Auswahl eines Lohnzettelmonats und exakten Nettoabgleich; keine Finanzbuchung.
- Expo-Android- und iOS-JavaScript-Exports **PASS**; aktuelle Expo-PWA **PASS**, Build-ID `3800d44cbae7934c`. Die vollständige Web-E2E besteht mit 0 externen Requests und 0 Browserfehlern.
- Signierte Android-Test-APK v54: Paket `app.haushalt.planer.test2`, VersionCode 54 / `0.1.0-newtest.54`, vorhandenes RSA-3072/V2-Testzertifikat `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`. APK-SHA-256 `F7A9D0051FBCECB23588806BD7D5BB56C2CFA43EB24CDE905FAC1D55A1A013D2`, Größe 121703005 Byte; Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v54.apk`.
- Grenzen: Die PWA nimmt für diesen LohnCheck-Ablauf UTF-8-TXT an. PDF-Text und lokale Foto-/Scan-OCR sind für den Android-Testbuild vorgesehen; reales Gerät, Kamera/OCR-Qualität, APK-Update und Datenerhalt sind **NOT_RUN**, da `adb devices` kein verbundenes Gerät meldet. Kein iPhone/Safari-Gerätenachweis.
- Commit `49bc63e1` ist auf `integration/complete-haushaltsapp-consolidation`; Render-Deploy `dep-dcqm3s6k1f9s7395j7lg` des App-Commits ist **live**. Live-Smoke nach Deploy **PASS**: HTTPS, SQLite-WASM 200, Service Worker aktiv, synthetische Buchung nach Reload erhalten, Offline-Start und keine Seitenfehler.

## Ergänzung 30.12.2026 – vollständiger WebKit-App-Ablauf

- Die echte Expo-PWA bestand den synthetischen WebKit-Ablauf mit persistentem IndexedDB-Testadapter: Bildbeleg, durchsuchbares PDF, gescanntes PDF, sichtbarer und editierbarer Buchungsentwurf, wiederkehrender Händlervorschlag, Kategorie-Unterkategorie anlegen/archivieren/wiederherstellen, Scope-Persistenz und 14 Disclosure-Steuerelemente.
- OCR-Laufzeit **937 ms**, externe Requests **0**, Browserfehler **0**. Der Testadapter ist kein Nachweis für das native Expo-SQLite-Backend in iPhone-Safari. Physisches iPhone/Safari bleibt **NOT_RUN**.
- Dies ist Browser-E2E-Nachweis für den vorhandenen Quellstand; kein zusätzlicher OCR-100er-Lauf und keine native Geräteabnahme.

## Ergänzung 30.12.2026 – Safari-Migrationsnachweis bleibt nach Schreibvorgängen gültig

- IndexedDB-Snapshots behalten jetzt den SHA-256-Nachweis der einmaligen OPFS-Übergabe. Beim Start darf OPFS nur übersprungen werden, wenn sowohl die aktuelle SQLite-Datei als auch das unveränderliche Quellbackup exakt zu ihren gespeicherten SHA-256-Werten passen. Frische, unvollständige oder beschädigte Übergaben fallen nicht in diesen Pfad zurück.
- Neue Unit-Tests **2/2 PASS**; gesamte Regression **1223/1223 PASS**. Adapterpraxis in WebKit und Chromium bestätigt Migration, exaktes Backup, Beibehaltung des Nachweises nach normalem Schreiben, Persistenz nach Browserneustart und Offlinezugriff.
- Expo-PWA neu exportiert: Build-ID `6ee790b4dcba42f4`, SQLite-WASM enthalten. Diese Browserläufe sind keine reale iPhone-Safari-Abnahme; iPhone bleibt **NOT_RUN**.
- Commit `649d4cd6` auf den Integrationsbranch gepusht; Render-Deploy `dep-dcqkmbff3r2c73ckr6d0` live. Live-Smoke PASS: SQLite-WASM 200, Service Worker aktiv, synthetische Buchung nach Reload vorhanden, Offline-Start und keine Browserfehler. Die zwei bereits vorhandenen untracked Verzeichnisse `mobile/dist-ci-all/` und `mobile/dist-ci/` bleiben unberührt.

## Ergänzung 30.12.2026 – Start-Timeout-Race behoben, APK v53

- Datenbankstart, Schema-Migration und LohnCheck-Schema laufen jetzt als ein gemeinsamer, einzelner Startvorgang. Ein Timeout beendet die UI-Wartezeit, setzt eine noch laufende Verbindung aber nicht zurück. „Erneut versuchen“ wartet auf denselben Vorgang; auch der Retry hat ein Zeitlimit. Fehler nach abgeschlossenem Start invalidieren Verbindung und Koordinator gemeinsam.
- Koordinator-/Meldungstests **5/5 PASS**; vollständige Regression **1221/1221 PASS**. Chromium-Produkt-E2E mit Expo SQLite **PASS**: Buchung, OCR/PDF, Kategorien und LohnCheck, 0 externe Requests, 0 Browserfehler. Echte iPhone-Safari bleibt davon getrennt.
- Expo-PWA-Build `bca1ce9a0cc5ba23` **PASS**.
- Signierte Android-APK v53: Paket `app.haushalt.planer.test2`, VersionCode 53, VersionName `0.1.0-newtest.53`, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `933E6678F71CA3D3C84AA5162FB2B194A47713BEB09FF6AACCCC54A0A5A9666D`. Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v53.apk`. Geräteinstallation und Datenerhalt **NOT_RUN**.
- Commit `845f642d` gepusht; Render-Deploy `dep-dcqkgerncjis739igi6g` live. Live-Smoke **PASS**: SQLite-WASM HTTP 200, Service Worker aktiv, Buchung nach Reload erhalten, Offline-Start, keine Browserfehler.

## Ergänzung 30.12.2026 – verständliche Speicher-Fehlermeldung und APK v51

- Startfehler bei nicht erreichbarem dauerhaftem SQLite-Speicher und beim 12-Sekunden-Timeout verwenden nun dieselbe kurze, plattformneutrale Meldung. Sie erklärt den sicheren Abbruch, rät bei Safari zum normalen Modus und vermeidet den technischen Hinweis „SQLite-Web-Header“.
- Zieltest **2/2 PASS**; vollständige Regression **1218/1218 PASS**. Expo-PWA-Build `ad615c3627ee036d` **PASS**.
- Signierte Android-APK v51: Paket `app.haushalt.planer.test2`, VersionCode 51, VersionName `0.1.0-newtest.51`, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `CFB45461A4B9D76719FD768E951E083402D50641AC5DD2ABB7458480A1EA0B40`. Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v51.apk`. Geräteinstallation und Datenerhalt **NOT_RUN**.
- Commit `bd2b396a` regulär auf den Integrationsbranch gepusht. Render-Testdeploy `dep-dcqk4v3ncjis739hqm8g` ist live. `node scripts/verify-live-expo-pwa.cjs` **PASS**: SQLite-WASM HTTP 200, Service Worker aktiv, synthetische Buchung nach Reload erhalten, Offline-Start und keine Browserfehler. Keine produktive Aktivierung oder Datenmigration.

## Ergänzung 30.12.2026 – OPFS-Migrationstest wiederhergestellt

- `scripts/verify-indexeddb-sqlite-adapter.cjs` wurde an den aktuellen Sicherheitsvertrag angepasst: synthetische OPFS-Migrationsfixtures setzen jetzt ausdrücklich `sourceLockHeld`; ein gesonderter Fall bestätigt, dass ein ungesperrter Leseversuch abgewiesen wird. Der echte exklusive Worker-Lock wird separat im Chromium-OPFS-Locktest geprüft.
- Adapterprüfung in Playwright WebKit und Chromium: sämtliche Prüfungen **PASS**, einschließlich atomarer Migration, unveränderter OPFS-Quellbytes, exaktem Backup, idempotentem Wiederholungsversuch, Rollback, Offline-Nutzung und Persistenz über Browserneustart. Der anfängliche Fehlversuch war ein veralteter Testaufruf und hat keine App-Daten verändert.
- Gezielter Worker-Locktest: **PASS**; native Android-Geräte/Emulatoren sind derzeit nicht verbunden. Echtes iPhone-Safari bleibt **NOT_RUN**.

## Arbeitsnachtrag 30.12.2026 – WebKit-OPFS-Diagnose und Testrelease v50

- Safari-Webdatenbank: Der echte App-Pfad prüft die `createSyncAccessHandle`-Fähigkeit im Worker, da Expo SQLite seine OPFS-VFS dort ausführt. Playwright WebKit meldet die Worker-API als vorhanden, aber `navigator.storage.getDirectory()` schlägt sowohl im Fenster als auch im Worker mit `UnknownError` fehl. Das ist eine Grenze des lokalen WebKit-Runners, kein Safari-Gerätenachweis. Die App startet dort deshalb sicherheitshalber nicht mit leerem Ersatzspeicher; vorhandene OPFS-Daten werden nicht überschrieben.
- Die einmalige OPFS→IndexedDB-Übernahme erwirbt jetzt im Dedicated Worker exklusive Sync-Access-Handles für alle Dateien und hält die Sperren bis nach dem transaktionsgebundenen Import. Es werden nur Leseaufrufe ausgeführt; die OPFS-Quelle wird nicht geschrieben. Chromium-OPFS-Test: aktive Schreibersperre erkannt, konkurrierender Writer während Snapshot blockiert, Snapshotbytes identisch, Writer nach Freigabe wieder möglich (**PASS**). Safari unterstützt OPFS im normalen Modus ab iOS 15.2; WebKit dokumentiert, dass OPFS in Safari Private Browsing nicht verfügbar ist ([WebKit](https://webkit.org/blog/12257/the-file-system-access-api-with-origin-private-file-system/)). Echte Safari-Implementierung, iPhone-Upgrade/Neustart/Offline bleiben **NOT_RUN**.
- Browser-E2E: Chromium mit Expo SQLite **PASS**; WebKit mit explizitem `indexeddb-test-adapter` **PASS**. Beide prüfen den synthetischen Beleg-/OCR-/PDF-/Buchungs-/Kategorienablauf, keine externen Requests, keine Browserfehler. WebKit-UI-PASS ist ausdrücklich kein Produktions-SQLite- oder iPhone-Safari-PASS. Vollregression **1218/1218 PASS**.
- Expo-Android/iOS/Web-Export und Expo-Abhängigkeitsprüfung **PASS**; PWA-Build `c955c8657ac42953` **PASS**. `npm audit --omit=dev --audit-level=moderate`: **0 Findings**.
- Nach der Lock-Änderung: gezielter OPFS-Locktest **PASS**, Regression **1218/1218 PASS**, PWA-Build `a7491b1557f81a8a` **PASS**. Chromium-End-to-End **PASS** (OCR 1420 ms); WebKit-UI-E2E **PASS** nur mit IndexedDB-Testadapter (letzter Lauf 760 ms), nicht Produktions-SQLite. Der Lockworker nutzt die standardmäßige exklusive Access-Handle-Sperre für breitere Safari-Kompatibilität; er führt keine Schreiboperation aus.
- Signierte Test-APK v50: `app.haushalt.planer.test2`, VersionCode 50, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `F37E040C46DF38A9A8BD7C26E3AFE942DD39BDC8F0F88C183753F416B97A7660`. Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v50.apk`. Native Update-/Datenerhalt bleibt **NOT_RUN**.
- Aktueller OPFS-Lockstand ist Commit `bdff37d5`, normal auf `integration/complete-haushaltsapp-consolidation` gepusht. Render-Testdeploy `dep-dcqjomgm7kps739jrirg` ist live. `node scripts/verify-live-expo-pwa.cjs` PASS: HTTPS-App, WASM 200, Worker aktiviert, synthetische Buchung nach Reload erhalten, Offline-Start und keine Seitenfehler.
- GitHub Actions: Project quality checks `52799241115` **FAIL**; Jobs `backend` und `pwa` liefern `steps: null` und `logs_url: null`. Für Commit `bdff37d5` lieferte GitHub beim Abgleich noch keinen Run zurück. Kein CI-PASS und kein Merge nach `main`.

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

## Arbeitsnachtrag 30.12.2026 – Sicherheitsupdates, Plattformexporte und APK v45

- `mobile/package.json` und Lockfile aktualisieren die vorhandenen Overrides auf `minimatch` **11.0.31** und `ua-parser-js` **1.0.42**. Beides bleibt in den bisherigen Hauptversionen; `npm audit --audit-level=moderate` meldet **0 vulnerabilities**. `npx expo install --check` meldet „Dependencies are up to date“.
- Lokale Expo-JavaScript-Exporte für **iOS und Android** wurden in temporäre Ausgabeverzeichnisse erstellt. Der Expo-Webexport mit SQLite-WASM/Worker und PWA-Vorbereitung besteht; Build-ID **d56866b492141a54**.
- Vollständige lokale Regression: **1216/1216 PASS**. Chromium- und Playwright-WebKit-PWA-E2E PASS: synthetisches Belegbild, lokale Scan-PDF-OCR, korrigierbarer Vorschlag, Kategorien, persistente Buchung und LohnCheck; zuletzt 1038 ms Chromium-OCR / 752 ms WebKit-OCR, 0 externe Requests und 0 Browserfehler. Der Ablauf wartet nun auf das Ende der sichtbaren Händler-/Kategorie-Aktualisierung, bevor die Kategorie bestätigt wird.
- Die sechs Ziele von „Mehr“ sind nun im vollständigen Chromium- und WebKit-E2E direkt bedient: Kurzanleitung, LohnCheck, Belegarchiv, Kategorien, Startseite und Darstellung. Startseitenverwaltung öffnet „Startseite anpassen“; das Kontostände-Modul lässt sich aus- und wieder einschalten. Darstellung öffnet die Farbmodus-/Akzentfarbenansicht. Letzter OCR-Lauf: 1038 ms Chromium / 752 ms WebKit; keine externen Requests oder Browserfehler.
- Signierte Android-Test-APK v45 wurde erfolgreich gebaut und unabhängig verifiziert: Paket `app.haushalt.planer.test2`, VersionCode 45, VersionName `0.1.0-newtest.45`, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `78666F4B8B9524FBD8E9DB3C194659ACBB84F9DD5D9AB58425D9DA4481B5A808`. Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v45.apk`.
- Commit `0d57a709342af5fb55cb7eb83129d273e1081d4c` wurde regulär auf den Integrationsbranch gepusht. Render-Deploy `dep-dcqb44uc6qcc73f8vca0` ist live. Live-Smoke-Test bestätigt COI, aktivierten Service Worker, WASM HTTP 200, persistente synthetische Buchung und Offline-Start ohne Browserfehler.
- GitHub Actions-Lauf `52702929749` meldet `pwa` und `backend` als failure, aber beide Jobs haben `steps: null` und `logs_url: null`. Ursache und Ausführung sind damit nicht nachweisbar; es wurde nichts als CI-PASS gewertet und kein Merge behauptet.
- Physisches Android-Update samt Datenerhalt und echte iPhone-Safari-Abnahme sind mangels Gerät/Apple-Umgebung weiterhin **NOT_RUN**. WebKit ist kein Ersatz für reale Safari-Hardware. Bestehende Gradle-/CMake-Deprecation-Warnungen bleiben offen.

## Arbeitsnachtrag 30.12.2026 – schmaler Smartphone-Viewport

- Der vollständige PWA-Audit ist jetzt auch bei **320×640 px** auf 24 Ansichten in Hell und Dunkel gelaufen. Je Modus: **469 Controls**, 0 Touch-Ziele unter 44×44 px, 0 abgeschnittene Controls, 0 Seitenüberläufe, 0 unbenannte Controls, 0 Fokusfehler und 0 Browserfehler. Berichte: `docs/ui-screenshots/current-complete-pwa-accessibility-audit-320x640-2026-12-30.json` und `current-complete-pwa-accessibility-audit-320x640-dark-2026-12-30.json`.
- Der Audit ist über `PWA_A11Y_VIEWPORT` konfigurierbar; die Regression umfasst jetzt beide Viewports und beide Farbschemata (**3/3 PASS**). Gesamtregression **1216/1216 PASS**. Dies war eine Prüf- und Dokumentationserweiterung; App-Code blieb unverändert und APK v44 bleibt das aktuelle Testartefakt.
- Echte iPhone-Safari- und native Android-/TalkBack-Prüfungen bleiben **NOT_RUN**.

## Arbeitsnachtrag 30.12.2026 – Touch-Flächen und Release v44

- Die reale PWA wurde auf 24 Ansichten bei 390×844 px jeweils in Hell und Dunkel erneut geprüft. Je Modus: 469 sichtbare Controls, **0 Touch-Ziele unter 44×44 px**, 0 abgeschnittene Controls, 0 horizontaler Überlauf, 0 unbenannte Controls, 0 Fokusfehler und 0 Browserfehler. Berichte: `docs/ui-screenshots/current-complete-pwa-accessibility-audit-2026-12-30.json` und `current-complete-pwa-accessibility-audit-dark-2026-12-30.json`.
- Gemeinsame Bedienelemente, Menügruppen und Kategorie-Aufklapper haben nun ausreichend große Touch-Flächen. Expo-PWA-Build `d56866b492141a54` PASS; gezielte Auditregression 2/2 PASS; vollständige Regression **1215/1215 PASS**. Chromium und Playwright WebKit bestehen Beleg-/Scan-PDF-OCR, Vorschlagskorrektur, persistente synthetische Buchung, Kategorien und LohnCheck ohne externe Anfragen oder Browserfehler. Reale iPhone-Safari bleibt NOT_RUN.
- Signierte APK v44: `app.haushalt.planer.test2`, VersionCode 44, VersionName `0.1.0-newtest.44`, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `BD2D2084D183B96ED1A8D7EF5EA6AF341D464E37BCC3A1E88AAB59255B86C337`. Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v44.apk`.
- Kein Android-Gerät angeschlossen; native Installation, TalkBack und Update-Datenerhalt bleiben **NOT_RUN**. Bestehende Gradle-/CMake-Deprecation-Warnungen bleiben dokumentiert.
- Commit `3d1cd9a0c96e197595bf3309216b5cb5184e14dd` wurde regulär auf den Integrationsbranch gepusht. Render-Deploy `dep-dcqagccs728c73a241a0` ist live; Live-Smoke-Test bestätigt WASM 200, aktiven Service Worker, persistente synthetische Buchung, Offline-Start und keine Browserfehler.
- GitHub-Läufe `52697028710` und `52697028949` meldeten **FAIL**. Der Unit-Job sowie PWA-/Backend-Jobs haben `steps: null` und `logs_url: null`; ihre Ausführung ist nicht nachweisbar. Kein Merge wurde vorgenommen. `git diff --check` und der lokale Changed-file-Secret-Pattern-Scan für 9 geprüfte Dateien (0 Treffer) bestanden.

## Arbeitsnachtrag 29.12.2026 – komplette Ansichtenprüfung und Release v43

- Das vollständige PWA-Accessibility-Audit wurde auf **24 tatsächlich erreichbaren Ansichten**, jeweils bei 390×844 px im Hell- und Dunkelmodus, durchgeführt. Beide Läufe prüften **469 sichtbare Bedienelemente**: 0 unbenannte Elemente, 0 Fokusfehler, 0 Browserfehler. Reports: `docs/ui-screenshots/current-complete-pwa-accessibility-audit-2026-12-29.json` und `current-complete-pwa-accessibility-audit-dark-2026-12-29.json`.
- **15** Aufklapp-Steuerelemente in Hauptnavigation, Startseite, Planung, Kategorien und LohnCheck setzen `aria-expanded` explizit und behalten native Accessibility-Zustände. Vollständige Browser-E2E in WebKit und Chromium bestehen; Belegbild-/Scan-PDF-OCR, Wiederverwendung des Händler-/Kategoriesuggestions, Kategorien, Planung und LohnCheck ohne externe Anfragen oder Browserfehler. OCR 760 ms WebKit / 996 ms Chromium.
- Gesamtregression **1215/1215 PASS** unter Node 24.19.0; Expo-PWA-Export PASS (`79501032e6fd22f8`). Signierte APK v43 verifiziert: Paket `app.haushalt.planer.test2`, VersionCode `43`, VersionName `0.1.0-newtest.43`, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `9C56ACEF317E5FEC2F905B51921B0BD851364BBC033F2A530C5ECD1F50EC915E`. Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v43.apk`.
- Kein Android-Gerät angeschlossen; native Screenreader- und Upgrade-/Datenerhalt-Abnahme bleibt **NOT_RUN**. Die beiden Browsermodi ersetzen keine echte iPhone-Safari-Prüfung.

## Arbeitsnachtrag 29.12.2026 – Aufklappzustände in Web und Release v42

- Alle gefundenen Aufklappschalter in Hauptapp, Kategorienverwaltung und LohnCheck spiegeln den offenen Zustand jetzt zusätzlich explizit mit `aria-expanded`; native `accessibilityState`-Angaben bleiben erhalten.
- Vollständige Browserabläufe auf dem aktuellen Expo-Export bestehen in Playwright WebKit und Chromium. Der Test prüft statisch alle **10** Expanded-Steuerelemente und praktisch Mehr-Menügruppe, Kategorie-Hierarchie und Aktionen; Belegbild-/Scan-PDF-OCR, persistente Buchung, Kategorien und LohnCheck bleiben PASS. OCR: WebKit **759 ms**, Chromium **981 ms**; keine externen Requests oder Browserfehler. Das ist keine echte Safari- oder Android-Geräteabnahme.
- Gesamtregression **1215/1215 PASS** unter Node 24.19.0; Expo-Webexport PASS (PWA-Build `573345414b210825`). Signierte Android-APK v42 unabhängig verifiziert: Paket `app.haushalt.planer.test2`, VersionCode `42`, VersionName `0.1.0-newtest.42`, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `365E2EE70C503EA875220FCDDC5B9F5B4012AC03E3B3DD8F886E9726F9DD61E9`. Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v42.apk`.
- `adb devices` meldet kein angeschlossenes Gerät; native Screenreader- und Update-/Datenerhalt-Abnahme bleibt **NOT_RUN**.
- Commit `80ff45ae` ist gepusht; Render-Deployment `dep-dcq08f6c6qcc73epjfhg` ist live. Live-Smoke-Test: Service Worker aktiviert, WASM 200, Buchung persistent, Offline-Start und keine Seitenfehler. GitHub-Läufe `52592359740`/`52592359707` sind FAIL; Jobs liefern keine Schritt-/Logdetails. Kein Merge behauptet.

## Arbeitsnachtrag 29.12.2026 – LohnCheck-Disclosure und APK v41

- Ein echter Web-Accessibility-Fehler wurde im Chromium-Lauf gefunden: React Native Web veröffentlichte `accessibilityState.expanded` nicht als `aria-expanded`. `Disclosure` setzt diesen Webzustand jetzt explizit und gibt einen passenden dynamischen accessibility hint aus.
- Die praktische Chromium-Prüfung bediente Gehalt und Kollektivvertrag bei 320×640 px im Dunkelmodus. Gruppen beginnen geschlossen, werden korrekt als geöffnet angekündigt und zeigen ihren Inhalt erst nach Auswahl; bei 320 px tritt kein horizontaler Überlauf auf. Der Netto-Modellbereich bleibt standardmäßig geschlossen. Danach lief der vorhandene OCR-/PDF-/Persistenz-E2E weiter erfolgreich: lokale Scan-PDF-OCR 1.114 ms, keine externen Requests oder Browserfehler.
- Gesamtregression **1215/1215 PASS** unter Node 24.19.0; Expo-Abhängigkeitsprüfung PASS; Expo-Webexport PASS (Build-ID `d0a1b238acc4dea4`). Vollständiges npm audit: **0 vulnerabilities**. Repo-weiter Gitleaks-8.30.1-Scan zuletzt **PASS**, keine Treffer.
- Signierte Android-Test-APK v41 verifiziert: Paket `app.haushalt.planer.test2`, VersionCode `41`, VersionName `0.1.0-newtest.41`, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `2B0922F77B992F5277EF7A022CFA61D219E542BAF0C47A88E40F00A51BDE081B`. Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v41.apk`.
- Render-Deployment `dep-dcpvsbjncjis738ivgv0` für Commit `9337d5e6` ist live. Der Live-PWA-Smoke-Test besteht: Service Worker aktiviert, WASM HTTP 200, synthetische Buchung persistent, Offline-Start erfolgreich, keine Seitenfehler.
- Der vollständige synthetische Playwright-WebKit-Ablauf besteht jetzt ebenfalls: Reload-Persistenz, Belegbild und Scan-PDF lokal erkannt, editierbarer Entwurf, gespeicherte Händler-/Kategoriesuggestion, hierarchische Kategorien sowie privates verschlüsseltes LohnCheck-Archiv und bestätigungspflichtige Einnahme. OCR 773 ms; keine externen Requests oder Browserfehler. Der zuvor dokumentierte WebKit-Belegfehler reproduziert sich im aktuellen Stand nicht. Dies ist keine echte iPhone-Safari-Geräteabnahme.
- GitHub-Lauf `52587759688` schlug fehl. Job-Abfrage lieferte keine Schritte; Logabrufe für PWA/Backend gaben `BlobNotFound` zurück. Daher bleibt GitHub-CI **FAIL/DIAGNOSTICS_UNAVAILABLE**, kein Merge daraus abgeleitet.
- Der 100-Beleg-Bildbenchmark bleibt gültig: Händler 100/100, Datum 100/100, Endbetrag 95/100, fünf unsichere Beträge leer und keine falschen Vorausfüllungen. Native Android-/TalkBack-, echtes iPhone-/Safari-, Kamera- und APK-Update-Datenerhalt bleiben **NOT_RUN**.

## Arbeitsnachtrag 29.12.2026 – LohnCheck-Navigation kompakt

- Gehaltsprofile bleiben direkt sichtbar; Gehaltsprognosen/-verlauf sowie das unverbindliche Netto-Modell sind in zugänglichen einklappbaren Gruppen. Der gespeicherte Prognosevergleich wird nur noch im Archiv verwaltet.
- Im KV-Bereich bleiben Profile und Hauptprüfung direkt erreichbar; seltenere Zulagen- und Lohnprüfungen liegen in einer einklappbaren Gruppe. Inhalte bleiben beim Einklappen im Komponentenbaum erhalten.
- Gezielte Strukturtests **2/2 PASS**, Gesamtregression **1215/1215 PASS** unter Node 24.19.0, Expo-Abhängigkeitsprüfung **PASS**, Expo-Webexport **PASS** (Build-ID `a8ec68c686dd8282`).
- APK v40 **PASS**: `app.haushalt.planer.test2`, VersionCode 40, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `24AC14AB0F31FEE284010B0E55248512DFB52F1AAEFC163CF3F46E01526BD60E`; Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v40.apk`.
- Der vorhandene 100-Bild-Benchmark vom 27.12.2026 bleibt gültig (seitdem kein OCR-Quellcode geändert): Händler 100/100, Datum 100/100, Endbetrag 95/100; fünf unsichere Beträge leer, null falsche Vorausfüllungen. Native Android-/TalkBack-, iPhone-/Safari-Kameraabnahme und APK-Update samt Datenerhalt bleiben **NOT_RUN**. npm audit einschließlich Entwicklungspaketen **PASS**, 0 Schwachstellen. Node 22 ist nicht installiert. Das offizielle Gitleaks 8.30.1 wurde temporär ausgeführt; Repo-weiter Scan **PASS**, keine Treffer. GitHub-Actions-Prüfungen fehlgeschlagen; Joblogs liefern BlobNotFound. Kein Merge daraus abgeleitet.
- Zwei gezielte Versuche mit zusätzlichen adaptiven Schwellenwerten und Belichtungsvorverarbeitung auf den fünf schwierigen Fällen brachten keinen sicheren Endbetrag zurück. Alle fünf blieben leer; Händler/Datum jeweils 5/5 korrekt, falsche Betragsvorschläge 0. Die zusätzliche Verarbeitung wurde verworfen, um keine Laufzeit ohne Qualitätsgewinn zu verursachen. Diagnostik: `docs/ui-screenshots/receipt-ocr-image-diagnostic-glare-2026-12-29.json` und `receipt-ocr-image-diagnostic-exposure-2026-12-29.json`.

## Arbeitsnachtrag 28.12.2026 – LohnCheck-Vollbackup und Integration

- Die LohnCheck-Hauptnavigation ist auf **Start, Zeit, Prüfen, Gehalt, Mehr** reduziert. Planung, Kollektivvertrag, Archiv/Fristen und Datenschutz/Backup sind über eine einzelne „Mehr“-Liste erreichbar; keine Funktion wurde entfernt.
- Unter **Sicherheit** gibt es jetzt ein getrenntes AES-GCM-Vollbackup, das Zustand und private Originalbelege gemeinsam sichert. Alte Textbackups bleiben kompatibel, beinhalten weiterhin keine Dateien. Vollbackup-Anhang maximal 8 MB; große Archivbestände brechen mit Hinweis ab, statt still zu kürzen.
- Wiederherstellung ist nur in einen leeren Vault erlaubt. Originale werden im privaten Besitzer-Vault neu verschlüsselt. Teilweise Wiederherstellung ist idempotent: erneutes Einspielen erkennt vorhandene Byteinhalte.
- Gesamtregression **1208/1208 PASS**; LohnCheck **20/20 PASS**. Expo-PWA `7785b2ef5c77adcc` gebaut. Chromium-PWA-Ablauf einschließlich LohnCheck-Vault/Archiv und bestätigungspflichtiger privater Einnahme **PASS**; synthetische Bon-OCR 1.046 ms, Browserheap 29,4 MB, 0 externe Requests/Browserfehler. WebKit hat LohnCheck-Tresor/Archiv/Einnahmenablauf erreicht, scheitert später im Haushaltsapp-Belegablauf bei der erwarteten wiederverwendeten Händler-/Kategoriesuggestion (**FAIL**). Echtes iPhone bleibt **NOT_RUN**.
- Signierte APK v34 wurde erstellt und geprüft: `app.haushalt.planer.test2`, VersionCode 34, RSA-3072/V2, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `8272370D10277ED3E9CC808AD8FA5F896DCD80B21F9035C503E573FC3B74B5E2`; Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v34.apk`. Native Update-/Datenerhaltstest bleibt **NOT_RUN**.
- Der Release-Build brauchte 9m37s und gab viele Gradle-Cacheintegritätswarnungen aus, wurde aber erfolgreich signiert und verifiziert. Belegte Laufwerkszuordnungen X:/Q: blieben unverändert; für diesen Lauf wurden M:/N: nur temporär verwendet und anschließend entfernt.
- Native Sicherungs-/Wiederherstellungsdialoge, echtes Android, iPhone/Safari, realer Bankauszugabgleich und vollständige KV-Datenprüfung bleiben offen.

## Arbeitsnachtrag 28.12.2026 – LohnCheck-Belege und Einnahmen

- Originale Lohnzettel/TXT, PDFs und Bilder werden nach lokalem Import im privaten LohnCheck-Vault mit AES-GCM archiviert. Metadaten und Inhalt sind zusammen verschlüsselt; SHA-256 verhindert byte-identische Duplikate pro Besitzer. Der Archivbereich kann die Datei nach einer ausdrücklichen Nutzeraktion öffnen.
- Ein bestätigter positiver Netto-Istbetrag kann als private Haushaltseinnahme in der normalen Buchungsmaske vorbereitet werden. Auszahlungstag/Konto kontrollieren und anschließend selbst speichern. Kein Autoimport und keine gemeinsame Buchung.
- Verifikation: lokale Regression **1202/1202 PASS**, LohnCheck-Tests **14/14 PASS**, Chromium-PWA-Ablauf **PASS** (keine externen Requests/Browserfehler), Expo-Webexport/PWA **PASS** (`e660deb194adbe12`), `git diff --check` PASS.
- Android: signierte APK v33 für `app.haushalt.planer.test2` erstellt und im Smartphone-Testordner abgelegt. Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `3BF964881E54FE20C55D031F88E2A215BA48D667B83A328DE12E00DC82148389`. `adb install -r` über v32 sowie App-Start bestanden; Installationszeitpunkt erhalten.
- Einschränkungen: Dokumentoriginale sind noch nicht im LohnCheck-Textbackup enthalten; die UI weist darauf hin. iOS/Safari und nativer Dateiauswahldialog sind **NOT_RUN**; tatsächliche gespeicherte Finanzdatensätze wurden beim Update nicht inhaltlich verglichen. Push/PR/Deployment **NOT_RUN**.

## Fortsetzung 27.12.2026 – kompakte Navigation und Kurzanleitung

- Unter **Mehr** gibt es jetzt eine kurze In-App-Anleitung mit direkten Links zu Start, Erfassen, Finanzen, Planung und Mehr. Sie erklärt knapp den Belegablauf, die Privat-/Gemeinsam-Auswahl und dass LohnCheck privat bleibt.
- Die zusätzlichen Menüpunkte unter **Mehr** und **Planung** wurden sprachlich gekürzt; die fünf Hauptbereiche und vorhandenen Funktionen bleiben bestehen.
- **Nachweise:** Gesamtregression **1187/1187 PASS**; Expo-Webexport/PWA-Vorbereitung **PASS** (`7f6108c8cf1b733a`); tatsächlicher Chromium-PWA-Ablauf mit Kurzanleitung, LohnCheck-Tresor, Belegbild, Text-/Scan-PDF und Kategoriepflege **PASS**, keine Browserfehler oder externen Requests. `git diff --check` PASS.
- Signierte Test-APK v26 **PASS**: `app.haushalt.planer.test2`, VersionCode `26`, VersionName `0.1.0-newtest.26`, RSA-3072/V2, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `F67619D45AD0A3DD49CA69AEC39F7BFDE02FEECF210F79A20CDB66EC1F711ACC`. Datei: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v26.apk`.
- iOS-JavaScript-Export **PASS** (`mobile/dist-ios`); dies ist kein IPA und kein iPhone-Gerätenachweis. ADB meldet kein angeschlossenes Gerät; native Android-Installation/Update und Datenerhalt **NOT_RUN**. Node 24.19.0 verwendet; Node 22 nicht installiert. Kein vollständiger Secret-Scanner gefunden; gezielter manueller Secret-Pattern-Scan ohne Treffer. Noch kein Push oder Deployment.

## Fortsetzung 27.12.2026 – OCR-Abschluss und Android-Testbuild v25

- Die zusätzliche lokale OCR-Wiederholung wird nur bei fehlendem Betragsentwurf ausgeführt. Zwei adaptive Bildvarianten müssen denselben Betrag jeweils mit mindestens 90 % Konfidenz liefern; vorherige widersprüchliche Lesungen verhindern die Übernahme. Unsichere Werte bleiben leer.
- Voller Lauf mit 100 unterschiedlichen synthetischen Belegbildern über den echten Expo-PWA-Bildimport: Händler **100/100**, Datum **100/100**, Endbetrag **95/100**, falsche Vorschläge **0**, bearbeitbare Entwürfe **100/100**, externe Requests **0**, automatische Buchungen **0**, Browserfehler **0**. Die fünf nicht erkannten Beträge bleiben manuell zu ergänzen. Nachweis: `docs/ui-screenshots/receipt-ocr-image-benchmark-adaptive-2026-12-27.json`.
- Gesamtregression **1187/1187 PASS** unter Node 24.19.0; gezielte OCR-Tests **16/16 PASS**, Syntax- und Diff-Prüfung PASS. Node 22 ist nicht installiert (**NOT_RUN**); ein vollständiger Secret-Scanner war nicht verfügbar, daher nur manueller Secret-Pattern-Scan ohne Treffer.
- Signierte Android-Test-APK v25 erstellt und gegen geschützte Signaturmetadaten verifiziert: Paket `app.haushalt.planer.test2`, VersionCode `25`, VersionName `0.1.0-newtest.25`, RSA-3072/V2, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `EF1BAD13BC416C30A4F6DA000797553C8E80B1481C1C20540D570512C05A1067`. Datei: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v25.apk`. Release-Build mit frischem isoliertem Gradle-Home `C:\g25` erfolgreich; bekannte NDK/CMake/AGP-Deprecation-Warnungen bleiben.
- ADB meldet kein angeschlossenes Gerät; Installation, Update und Datenerhalt **NOT_RUN**. Chromium/Edge-Bildimport ist kein Nachweis für native Kamera oder iPhone/Safari. Die Änderungen sind lokal und noch nicht veröffentlicht.

## Fortsetzung 27.12.2026 – OCR-Bildprüfung

- Die gemeinsame Händlerauswertung korrigiert die konkrete OCR-Verwechslung `Lid!` zu `Lidl`. Wenn die Web-OCR keinen Endbetrag parsen kann, prüft sie zwei adaptive lokale Bildvarianten und übernimmt einen Betrag nur bei identischem Wert und mindestens 90 % Konfidenz in beiden Varianten; widersprüchliche Ergebnisse bleiben leer.
- Der vollständige synthetische Bildtest über den echten Expo-PWA-Upload und lokales Tesseract-WASM besteht: Händler **100/100**, Datum **100/100**, Endbetrag **95/100**, **0 falsche Vorausfüllungen**, **100 bearbeitbare Entwürfe**, **0 automatische Buchungen**, **0 externe Requests**, **0 Browserfehler**. Fünf Endbeträge blieben zur manuellen Eingabe leer. 13 synthetische Bildzustände, sechs österreichische Händler.
- Bericht: `docs/ui-screenshots/receipt-ocr-image-benchmark-adaptive-2026-12-27.json`. Das ist ein Chromium/Edge-Bildimporttest; native Kamera und echtes iPhone/Safari bleiben **NOT_RUN**.
- Die Regression besteht mit **1187/1187 PASS**; Expo-Webexport und PWA-Vorbereitung sind PASS. Die vorhandene lokale Node-Version ist 24.19.0; Node 22 ist nicht installiert. Damit ist der projektseitig dokumentierte Node-22-Gate **NOT_RUN**.

## Fortsetzung 27.12.2026 – Belegerfassung, LohnCheck und Release v20

- Der Belegablauf im Hauptbereich **Erfassen** bietet einen bearbeitbaren Buchungsentwurf mit zwei klaren Abschlüssen: Ausgabe nach Bestätigung speichern oder **„Nur archivieren – keine Ausgabe buchen“**. Das Archiv ist auf Suche, Öffnen und späteres Verbuchen ausgerichtet; weitere Dokumenttypen bleiben eingeklappt.
- Die Integration von LohnCheck wurde mit dem aktualisierten Integrationsbranch zusammengeführt. Private LohnCheck-Daten bleiben im verschlüsselten, vom Haushaltsbestand getrennten Vault; die Lohnprüfung führt als Unterbereich zurück in die Haushaltsapp.
- Nach dem Abgleich mit den zwei neuen Integrationscommits besteht die Gesamtregression **1183/1183 PASS** (Root CJS 702, Root ESM 12, Mobile CJS 39, Desktop CJS 4, Mobile ESM 336, LohnCheck 4, Backend 86). `npm ci` meldete **0 Schwachstellen**; `npx expo install --check`, Expo-Webexport und PWA-Vorbereitung sind PASS.
- Chromium-End-to-End mit synthetischem Beleg: OCR, bearbeitbare Angaben, Archivierung ohne Ausgabe, späteres Verbuchen derselben Datei, Belegvorschau, Text-PDF, Scan-PDF, Kategoriehinweis sowie private/gemeinsame Trennung **PASS**; 0 externe Anfragen, 0 Laufzeitfehler, OCR 1,426 s. Das ist kein Safari-/iPhone-Nachweis.
- Signierte Release-APK v20 **PASS**: Paket `app.haushalt.planer.test2`, VersionCode `20`, VersionName `0.1.0-newtest.20`, RSA-3072/V2, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `50619C898BA927396337C64140A8DEB59871407C7CA5E10C05E2DFFF2E631712`. Datei: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v20.apk`. Der erste Buildlauf erreichte das Kotlin-Metaspace-Limit bei 512 MB; ein zweiter Lauf mit vorübergehend 1024 MB bestand. `mobile/android/gradle.properties` wurde bytegenau zurückgesetzt. Geräteinstallation und Datenerhalt bleiben **NOT_RUN**.
- PR #76 ist regulär nach `integration/complete-haushaltsapp-consolidation` gemergt (Merge-Commit `73e92d5f34f1a4d8d290570e32a4976dc3eabf81`). Render-Deploy `dep-dco4oc7b9u1s73eku010` ist **live** unter `https://haushaltsapp-expo-pwa-test.onrender.com`.
- Live-HTTP/Chromium: HTTPS 200; COOP `same-origin`, COEP `require-corp`, CORP `same-origin`; `crossOriginIsolated=true`; Manifest, Service Worker, Expo-SQLite-WASM, Worker und Expo-App-Bundle laden mit 200. Der Service Worker kontrollierte die Seite; keine JavaScript-Fehler. Ein synthetischer Beispielhaushalt blieb nach Neuladen sichtbar. Die Storage-Persistenzanfrage ergab `false`; Browserneustart und Safari/iPhone bleiben **NOT_RUN**.

## Fortsetzung 26.12.2026 – Navigation und ein Belegfluss

- Die Zuordnung der Unterseiten zu fünf Hauptreitern bleibt zentral in `mobile/src/navigationState.mjs`.
- Belege werden nun über **Erfassen** fotografiert oder ausgewählt. Lokale OCR füllt einen korrigierbaren Buchungsentwurf. Die Person bestätigt entweder die Buchung oder wählt **„Nur archivieren – keine Ausgabe buchen“**. Das Archiv ist für Suche, Öffnen und spätere Verbuchung da; sonstige Dokumente sind dort eingeklappt.
- Chromium-End-to-End mit synthetischem Beleg prüfte OCR, editierbare Werte, Archiv-only, späteres Verbuchen desselben Inhalts ohne zweite Datei, Belegvorschau, Text-PDF, Scan-PDF, Kategoriehinweis und private/gemeinsame Trennung: **PASS**, 0 externe Anfragen, 0 Laufzeitfehler, OCR 2,484 s.
- Expo-Webexport, `expo install --check` und Gesamtregression **1179/1179 PASS**. Native Android-Kamera und echtes iPhone/Safari bleiben **NOT_RUN**.
- Signierte Test-APK v19 erstellt: `app.haushalt.planer.test2`, VersionCode `19`, RSA-3072/v2, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `2C17E21CDF7FB4F63A1CD9A0619BC9767E71A8440CA3179084D3708C627BEFC8`. Datei: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v19.apk`. Die Signatur, der Paketname und VersionCode wurden nach dem Kopieren erneut geprüft. Android-Update mit erhaltenen Gerätedaten ist **NOT_RUN**.
- Gradle 9.4.1/APK-Build war erfolgreich, meldete aber viele fehlende/veränderte Transformationseinträge im vorhandenen `%TEMP%\g`-Cache. Es wurde nichts daraus gelöscht. Für den nächsten nativen Build ein frisches, isoliertes Gradle-User-Home wählen.

## Fortsetzung 26.12.2026 – kostenloser iPhone-App-Test mit Expo Go

- Die bestehende Expo-App lädt projektspezifische native Module für Kassenbon-OCR (ML Kit) und lokale Spracheingabe. Diese beiden Module sind nicht Bestandteil von Expo Go. Sie werden jetzt erst bei Bedarf geladen; in Expo Go erscheint eine kurze Erklärung und der restliche native App-Test kann weiterlaufen. SQLite und SecureStore bleiben im nativen App-Pfad.
- Die iOS- und Android-Hermes-Exporte nach dieser Änderung bestehen; `npx expo install --check` meldet kompatible Abhängigkeiten. Gesamtregression: **1178/1178 PASS**. Der Test deckt die Runtime-Erkennung und die getrennten nativen Adapter ab, ersetzt aber keinen iPhone-Lauf.
- **So kann der kostenlose Test praktisch versucht werden:** Expo Go aus dem App Store auf dem iPhone installieren; auf Windows im Ordner `mobile` `npx expo start --lan` starten und den angezeigten QR-Code mit Expo Go öffnen. PC und iPhone müssen währenddessen im selben erreichbaren Netz sein und der PC muss eingeschaltet bleiben. Die Expo-Go-App wird nicht zu einer eigenständig installierten Haushaltsapp; OCR und Spracheingabe fehlen darin.
- **NOT_RUN:** Es gibt keinen iPhone-/Expo-Go-Gerätetest. Ob Expo Go im App Store und auf dem konkreten iPhone mit dem aktuellen SDK verfügbar ist und ob Router/SQLite auf dem Gerät starten, muss am Gerät bestätigt werden. Für eine eigenständige native iPhone-App ist weiterhin ein iOS-Build erforderlich; dieses Ergebnis schafft weder IPA noch TestFlight-Installation.
- **Android Release v17:** Signierter Release-Build PASS nach frischer Expo-Prebuild-Generierung und CMake-Clean unter dem isolierten Kurzpfad `C:\HA17`. Paket `app.haushalt.planer.test2`, VersionCode `17`, VersionName `0.1.0-newtest.17`, RSA-3072/V2, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `AF0D6FFD0290274BDF0CAA0EAACDC65A8689F9BA19047B17627440E757B14C29`. Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v17.apk`. Der vorhandene Schlüssel wurde verwendet; Installations-/Datenübernahme auf echtem Android bleibt **NOT_RUN**.
- Der Android-Shortpath-Config-Pluginpatch ermittelt jetzt zusätzlich den tatsächlich in Expo-Autolinking ausgegebenen `node_modules`-Stamm und schreibt Autolinking-JSON/CMake-Pfade in den kurz gemappten Node-Modules-Pfad um. Gezielte Android-Buildkonfigurationstests **7/7 PASS**.
- **Web-Praxis:** Chromium-PWA-Ablauf PASS nach dem Expo-Go-Adapter: lokale Bild-/Scan-PDF-OCR, editierbarer Entwurf, Kategorien, Reload-Persistenz, 0 externe Requests und 0 Laufzeitfehler.

## Fortsetzung 26.12.2026 – Electron-Desktop-Testpaket

- **Gemeinsamer App-Code:** Expo-Abhängigkeitsprüfung PASS. iOS-JavaScript-Export und Android-JavaScript-Export bestehen jeweils mit einem 2,8-MB-Hermes-Bundle. Web-/PWA-Export ist ebenfalls PASS (`da43c20c801c898d`). Die Bundle-Prüfung wurde auf Quellstand `be97fd6` mit den seither unveränderten App-Modulen ausgeführt; sie ist kein nativer iOS-/Android-Build.
- **Electron:** `desktop/electron` kapselt den bestehenden Expo-Webexport als Windows-Portable-Testversion **0.1.1**. Der Server bindet `127.0.0.1:41739`, verwendet aber `http://localhost:41739`, damit der vorhandene PWA-Bootstrap den Service Worker registriert. COOP/COEP/CORP, WASM-MIME und CSP sind aktiv; externe Requests und Navigation werden blockiert. Persistenz bleibt auf demselben lokalen Origin; bestehende PWA-/Mobile-Daten werden nicht migriert.
- **Sicherheit/Build:** `electron-builder` wurde wegen Auditbefunden (8 Schwachstellen, darunter 1 hoch) nicht übernommen. Die kleinere fest versionierte Electron-Runtime-Abhängigkeit besteht `npm audit` mit **0 vulnerabilities**. Eigener Windows-Paketierer überschreibt vorhandene Ziele nicht und startet die App nicht.
- **Nachweise:** Electron-Server-/Paketlayouttests **4/4 PASS**; in die zentrale Regression aufgenommen, Gesamtstand **1176/1176 PASS**. Ein headless Chromium-Praxistest gegen die tatsächlichen gepackten Rendererdateien besteht: Service Worker aktiviert, SQLite-WASM 641254 Byte geladen, synthetische Buchung über Reload und Offline-Neustart erhalten, 0 externe Requests und 0 Seitenfehler. Portable Paket liegt als Version 0.1.1 am Desktop. Der Electron-Prozess selbst wurde nicht gestartet. Cloud-Synchronisierung ist im Desktop-Testpaket wegen externer Request-Sperre nicht verfügbar.
- **Grenzen:** echtes Electron-Laufzeit-/Kamera-/Datenpersistenz-Smoke **NOT_RUN** (entsprechend Nutzeranweisung keine App gestartet); native iPhone-Ausführung und Android-Geräteprüfung weiterhin **NOT_RUN**. Desktop-Testpaket ist nicht signiert und enthält keinen Installer oder Updater.

## Fortsetzung 25.12.2026 – Safari-OPFS-Export sicher eingegrenzt

- **Neue WebKit-Diagnose:** In einem persistenten Playwright-WebKit-Kontext funktionieren OPFS-Verzeichniszugriff und `getFile()`. Der von Expo SQLite benötigte `createSyncAccessHandle()` scheitert im Worker mit `NotSupportedError: Backend does not support this operation`; `createWritable()` scheitert ebenfalls mit `UnknownError`. Das belegt nur diesen Playwright-WebKit-Port, nicht reales iPhone-Safari.
- **Sicherer Baustein:** `mobile/src/expoSqliteOpfsReader.mjs` liest die Expo-VFS-Dateien schreibfrei aus, prüft den 4096-Byte-VFS-Header, dessen Digest, den exakten DB-Pfad und die SQLite-Signatur. Export wird bei fehlender/mehrdeutiger Hauptdatei, beschädigtem Header, falschem SQLite-Dateityp oder vorhandenem Journal/WAL fail-closed verweigert. Es wird nichts am OPFS-Quellbestand verändert.
- **Tests:** Gezielte Reader-Tests **4/4 PASS**; vollständige Regression **1172/1172 PASS** (Root CJS 702, Root ESM 12, Mobile CJS 37, Mobile ESM 335, Backend 86). Ausgeführt mit vorhandenem Node v24.19.0; Node-22-Gleichwertigkeit wurde in diesem Lauf nicht nachgewiesen.
- **Grenze/Weiterarbeit:** `sourceClosed` ist eine Aufrufer-Zusicherung, kein OPFS-Lock. Es gab keinen echten, bereits befüllten Expo-OPFS-Bestand, den dieser Browserport sicher exportieren konnte; daher sind tatsächliche Bestandsmigration, Startreihenfolge und Datenvergleich weiterhin **NOT_RUN**. Der Reader ist nicht an den App-Start angeschlossen und der IndexedDB-Testadapter bleibt test-only. Kein Safari-Fix und kein iPhone-PASS.

## Arbeitsnachtrag 28.12.2026 – privates Lohnzettelarchiv

- Importierte Originale können im bestehenden privaten LohnCheck-Vault separat AES-GCM-verschlüsselt archiviert und unter **Sicherheit** geöffnet werden. Archivmetadaten und Dokumentbytes sind verschlüsselt, Besitzertrennung und bytegleiche Deduplizierung sind umgesetzt.
- Prüfung: LohnCheck-Import/Vault **9/9 PASS**, Expo-Abhängigkeiten PASS, Gesamtregression **1165/1165 PASS**. Chromium-PWA/OCR-Ablauf PASS (Bild, Text-PDF, Scan-PDF, Vorschlagsentwurf; 828 ms, keine externen Requests oder Fehler). PWA-Build-ID `3b6e48867698926f`.
- Das bisherige LohnCheck-Backup schließt die Originaldateien noch nicht ein. Nativer Dateidialog, echte Geräte, Safari/iPhone und signierte APK sind **NOT_RUN**. Kein Push oder Deployment; lokale Arbeitskopie liegt 57 Commits hinter `origin/main` und enthält weitere bereits vorhandene Änderungen.

## Fortsetzung 27.12.2026 – Belegerfassung, LohnCheck und Release v20

- Der Belegablauf im Hauptbereich **Erfassen** bietet einen bearbeitbaren Buchungsentwurf mit zwei klaren Abschlüssen: Ausgabe nach Bestätigung speichern oder **„Nur archivieren – keine Ausgabe buchen“**. Das Archiv ist auf Suche, Öffnen und späteres Verbuchen ausgerichtet; weitere Dokumenttypen bleiben eingeklappt.
- Die Integration von LohnCheck wurde mit dem aktualisierten Integrationsbranch zusammengeführt. Private LohnCheck-Daten bleiben im verschlüsselten, vom Haushaltsbestand getrennten Vault; die Lohnprüfung führt als Unterbereich zurück in die Haushaltsapp.
- Nach dem Abgleich mit den zwei neuen Integrationscommits besteht die Gesamtregression **1183/1183 PASS** (Root CJS 702, Root ESM 12, Mobile CJS 39, Desktop CJS 4, Mobile ESM 336, LohnCheck 4, Backend 86). `npm ci` meldete **0 Schwachstellen**; `npx expo install --check`, Expo-Webexport und PWA-Vorbereitung sind PASS.
- Chromium-End-to-End mit synthetischem Beleg: OCR, bearbeitbare Angaben, Archivierung ohne Ausgabe, späteres Verbuchen derselben Datei, Belegvorschau, Text-PDF, Scan-PDF, Kategoriehinweis sowie private/gemeinsame Trennung **PASS**; 0 externe Anfragen, 0 Laufzeitfehler, OCR 1,426 s. Das ist kein Safari-/iPhone-Nachweis.
- Signierte Release-APK v20 **PASS**: Paket `app.haushalt.planer.test2`, VersionCode `20`, VersionName `0.1.0-newtest.20`, RSA-3072/V2, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `50619C898BA927396337C64140A8DEB59871407C7CA5E10C05E2DFFF2E631712`. Datei: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v20.apk`. Der erste Buildlauf erreichte das Kotlin-Metaspace-Limit bei 512 MB; ein zweiter Lauf mit vorübergehend 1024 MB bestand. `mobile/android/gradle.properties` wurde bytegenau zurückgesetzt. Geräteinstallation und Datenerhalt bleiben **NOT_RUN**.
- PR #76 ist regulär nach `integration/complete-haushaltsapp-consolidation` gemergt (Merge-Commit `73e92d5f34f1a4d8d290570e32a4976dc3eabf81`). Render-Deploy `dep-dco4oc7b9u1s73eku010` ist **live** unter `https://haushaltsapp-expo-pwa-test.onrender.com`.
- Live-HTTP/Chromium: HTTPS 200; COOP `same-origin`, COEP `require-corp`, CORP `same-origin`; `crossOriginIsolated=true`; Manifest, Service Worker, Expo-SQLite-WASM, Worker und Expo-App-Bundle laden mit 200. Der Service Worker kontrollierte die Seite; keine JavaScript-Fehler. Ein synthetischer Beispielhaushalt blieb nach Neuladen sichtbar. Die Storage-Persistenzanfrage ergab `false`; Browserneustart und Safari/iPhone bleiben **NOT_RUN**.

## Fortsetzung 26.12.2026 – Navigation und ein Belegfluss

- Die Zuordnung der Unterseiten zu fünf Hauptreitern bleibt zentral in `mobile/src/navigationState.mjs`.
- Belege werden nun über **Erfassen** fotografiert oder ausgewählt. Lokale OCR füllt einen korrigierbaren Buchungsentwurf. Die Person bestätigt entweder die Buchung oder wählt **„Nur archivieren – keine Ausgabe buchen“**. Das Archiv ist für Suche, Öffnen und spätere Verbuchung da; sonstige Dokumente sind dort eingeklappt.
- Chromium-End-to-End mit synthetischem Beleg prüfte OCR, editierbare Werte, Archiv-only, späteres Verbuchen desselben Inhalts ohne zweite Datei, Belegvorschau, Text-PDF, Scan-PDF, Kategoriehinweis und private/gemeinsame Trennung: **PASS**, 0 externe Anfragen, 0 Laufzeitfehler, OCR 2,484 s.
- Expo-Webexport, `expo install --check` und Gesamtregression **1179/1179 PASS**. Native Android-Kamera und echtes iPhone/Safari bleiben **NOT_RUN**.
- Signierte Test-APK v19 erstellt: `app.haushalt.planer.test2`, VersionCode `19`, RSA-3072/v2, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `2C17E21CDF7FB4F63A1CD9A0619BC9767E71A8440CA3179084D3708C627BEFC8`. Datei: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v19.apk`. Die Signatur, der Paketname und VersionCode wurden nach dem Kopieren erneut geprüft. Android-Update mit erhaltenen Gerätedaten ist **NOT_RUN**.
- Gradle 9.4.1/APK-Build war erfolgreich, meldete aber viele fehlende/veränderte Transformationseinträge im vorhandenen `%TEMP%\g`-Cache. Es wurde nichts daraus gelöscht. Für den nächsten nativen Build ein frisches, isoliertes Gradle-User-Home wählen.

## Fortsetzung 26.12.2026 – kostenloser iPhone-App-Test mit Expo Go

- Die bestehende Expo-App lädt projektspezifische native Module für Kassenbon-OCR (ML Kit) und lokale Spracheingabe. Diese beiden Module sind nicht Bestandteil von Expo Go. Sie werden jetzt erst bei Bedarf geladen; in Expo Go erscheint eine kurze Erklärung und der restliche native App-Test kann weiterlaufen. SQLite und SecureStore bleiben im nativen App-Pfad.
- Die iOS- und Android-Hermes-Exporte nach dieser Änderung bestehen; `npx expo install --check` meldet kompatible Abhängigkeiten. Gesamtregression: **1178/1178 PASS**. Der Test deckt die Runtime-Erkennung und die getrennten nativen Adapter ab, ersetzt aber keinen iPhone-Lauf.
- **So kann der kostenlose Test praktisch versucht werden:** Expo Go aus dem App Store auf dem iPhone installieren; auf Windows im Ordner `mobile` `npx expo start --lan` starten und den angezeigten QR-Code mit Expo Go öffnen. PC und iPhone müssen währenddessen im selben erreichbaren Netz sein und der PC muss eingeschaltet bleiben. Die Expo-Go-App wird nicht zu einer eigenständig installierten Haushaltsapp; OCR und Spracheingabe fehlen darin.
- **NOT_RUN:** Es gibt keinen iPhone-/Expo-Go-Gerätetest. Ob Expo Go im App Store und auf dem konkreten iPhone mit dem aktuellen SDK verfügbar ist und ob Router/SQLite auf dem Gerät starten, muss am Gerät bestätigt werden. Für eine eigenständige native iPhone-App ist weiterhin ein iOS-Build erforderlich; dieses Ergebnis schafft weder IPA noch TestFlight-Installation.
- **Android Release v17:** Signierter Release-Build PASS nach frischer Expo-Prebuild-Generierung und CMake-Clean unter dem isolierten Kurzpfad `C:\HA17`. Paket `app.haushalt.planer.test2`, VersionCode `17`, VersionName `0.1.0-newtest.17`, RSA-3072/V2, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `AF0D6FFD0290274BDF0CAA0EAACDC65A8689F9BA19047B17627440E757B14C29`. Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v17.apk`. Der vorhandene Schlüssel wurde verwendet; Installations-/Datenübernahme auf echtem Android bleibt **NOT_RUN**.
- Der Android-Shortpath-Config-Pluginpatch ermittelt jetzt zusätzlich den tatsächlich in Expo-Autolinking ausgegebenen `node_modules`-Stamm und schreibt Autolinking-JSON/CMake-Pfade in den kurz gemappten Node-Modules-Pfad um. Gezielte Android-Buildkonfigurationstests **7/7 PASS**.
- **Web-Praxis:** Chromium-PWA-Ablauf PASS nach dem Expo-Go-Adapter: lokale Bild-/Scan-PDF-OCR, editierbarer Entwurf, Kategorien, Reload-Persistenz, 0 externe Requests und 0 Laufzeitfehler.

## Fortsetzung 26.12.2026 – Electron-Desktop-Testpaket

- **Gemeinsamer App-Code:** Expo-Abhängigkeitsprüfung PASS. iOS-JavaScript-Export und Android-JavaScript-Export bestehen jeweils mit einem 2,8-MB-Hermes-Bundle. Web-/PWA-Export ist ebenfalls PASS (`da43c20c801c898d`). Die Bundle-Prüfung wurde auf Quellstand `be97fd6` mit den seither unveränderten App-Modulen ausgeführt; sie ist kein nativer iOS-/Android-Build.
- **Electron:** `desktop/electron` kapselt den bestehenden Expo-Webexport als Windows-Portable-Testversion **0.1.1**. Der Server bindet `127.0.0.1:41739`, verwendet aber `http://localhost:41739`, damit der vorhandene PWA-Bootstrap den Service Worker registriert. COOP/COEP/CORP, WASM-MIME und CSP sind aktiv; externe Requests und Navigation werden blockiert. Persistenz bleibt auf demselben lokalen Origin; bestehende PWA-/Mobile-Daten werden nicht migriert.
- **Sicherheit/Build:** `electron-builder` wurde wegen Auditbefunden (8 Schwachstellen, darunter 1 hoch) nicht übernommen. Die kleinere fest versionierte Electron-Runtime-Abhängigkeit besteht `npm audit` mit **0 vulnerabilities**. Eigener Windows-Paketierer überschreibt vorhandene Ziele nicht und startet die App nicht.
- **Nachweise:** Electron-Server-/Paketlayouttests **4/4 PASS**; in die zentrale Regression aufgenommen, Gesamtstand **1176/1176 PASS**. Ein headless Chromium-Praxistest gegen die tatsächlichen gepackten Rendererdateien besteht: Service Worker aktiviert, SQLite-WASM 641254 Byte geladen, synthetische Buchung über Reload und Offline-Neustart erhalten, 0 externe Requests und 0 Seitenfehler. Portable Paket liegt als Version 0.1.1 am Desktop. Der Electron-Prozess selbst wurde nicht gestartet. Cloud-Synchronisierung ist im Desktop-Testpaket wegen externer Request-Sperre nicht verfügbar.
- **Grenzen:** echtes Electron-Laufzeit-/Kamera-/Datenpersistenz-Smoke **NOT_RUN** (entsprechend Nutzeranweisung keine App gestartet); native iPhone-Ausführung und Android-Geräteprüfung weiterhin **NOT_RUN**. Desktop-Testpaket ist nicht signiert und enthält keinen Installer oder Updater.

## Fortsetzung 25.12.2026 – Safari-OPFS-Export sicher eingegrenzt

- **Neue WebKit-Diagnose:** In einem persistenten Playwright-WebKit-Kontext funktionieren OPFS-Verzeichniszugriff und `getFile()`. Der von Expo SQLite benötigte `createSyncAccessHandle()` scheitert im Worker mit `NotSupportedError: Backend does not support this operation`; `createWritable()` scheitert ebenfalls mit `UnknownError`. Das belegt nur diesen Playwright-WebKit-Port, nicht reales iPhone-Safari.
- **Sicherer Baustein:** `mobile/src/expoSqliteOpfsReader.mjs` liest die Expo-VFS-Dateien schreibfrei aus, prüft den 4096-Byte-VFS-Header, dessen Digest, den exakten DB-Pfad und die SQLite-Signatur. Export wird bei fehlender/mehrdeutiger Hauptdatei, beschädigtem Header, falschem SQLite-Dateityp oder vorhandenem Journal/WAL fail-closed verweigert. Es wird nichts am OPFS-Quellbestand verändert.
- **Tests:** Gezielte Reader-Tests **4/4 PASS**; vollständige Regression **1172/1172 PASS** (Root CJS 702, Root ESM 12, Mobile CJS 37, Mobile ESM 335, Backend 86). Ausgeführt mit vorhandenem Node v24.19.0; Node-22-Gleichwertigkeit wurde in diesem Lauf nicht nachgewiesen.
- **Grenze/Weiterarbeit:** `sourceClosed` ist eine Aufrufer-Zusicherung, kein OPFS-Lock. Es gab keinen echten, bereits befüllten Expo-OPFS-Bestand, den dieser Browserport sicher exportieren konnte; daher sind tatsächliche Bestandsmigration, Startreihenfolge und Datenvergleich weiterhin **NOT_RUN**. Der Reader ist nicht an den App-Start angeschlossen und der IndexedDB-Testadapter bleibt test-only. Kein Safari-Fix und kein iPhone-PASS.

## Fortsetzung 11.12.2026 – verschlüsselte Sicherung der Offline-Queue

- Ausgangspunkt `dc0c3d802e6faeef7ef8df6d257550769167b583`; App-Code ergänzt eine optionale, kontogebundene `pendingSync`-Sektion im bestehenden AES-GCM-verschlüsselten Cloud-Snapshot. Die vorhandene `outbox` für serverseitige `booking_operation_keys` bleibt rückwärtskompatibel unverändert.
- **Integration/Deployment:** App-Commit `d511b9fa5590955853bb84766fe3668385ed4169` wurde per [PR #69](https://github.com/cstaudy/Haushaltsapp/pull/69) regulär gemergt. Main und beide Integrationsrefs sind auf `a1bb328e87ba520c030538bba8fbde1fe2e1f4e6`; Render-Test-PWA ist mit Deploy `dep-dce3hso32pbs739f1fhg` **live**. Für den PR wurden keine Actions-Läufe angelegt.
- Export umfasst private und gemeinsame Pending-Erstellungen, Änderungen, Löschungen und Konfliktkennungen. Restore akzeptiert nur den aktuell authentifizierten Owner, validiert Auftrags-/Konfliktreferenzen und erlaubte Payload-Felder; credentialartige Felder werden abgewiesen. Es werden keine Sitzungs- oder Zugangsdaten gesichert.
- Queue-Wiederherstellung ist additiv, behält Request-IDs und ursprüngliche Reihenfolge und erkennt identische Wiederholungen. Abweichende Inhalte mit gleicher ID blockieren vor jeder Queueänderung. Geschützte SecureStore-Payloads plus metadata-only SQLite-Staging ermöglichen Wiederaufnahme nach Prozessabbruch; der Queue-Merge geschieht vor dem Ersetzen der lokalen Haushaltstabellen und kann sicher erneut ausgeführt werden.
- **Nachweise:** 49 gezielte Tests PASS (Queue, Konflikte, zwei Geräte, doppelte Übertragung, Kontotrennung, Credential-Ablehnung, simulierte SecureStore-Unterbrechung, abgebrochener Haushalt-restore mit idempotentem Retry, AES-GCM-Export/Restore); komplette Regression **1164/1164 PASS**; Expo-Web/PWA-Build PASS (`db00c098b5bc7460`). Der echte Chromium-PWA-OCR-/Kategorienablauf bleibt ebenfalls PASS. Es wurden nur synthetische Daten und Testadapter benutzt.
- **Grenzen:** kein Restore am echten iPhone/Android-Gerät, keine Größen-/Quota-Abnahme der SecureStore-Warteschlange und keine Übertragung echter Nutzdaten ausgeführt. Die Cloud-Funktion bleibt standardmäßig deaktiviert. Ein Fehler im späteren Haushaltsrestore kann bereits additiv übernommene Queue-Einträge zurücklassen; erneuter Restore ist idempotent und die ursprüngliche Queue wird nie gelöscht.
- **Weiter offen:** iPhone-Safari/Expo-SQLite-Migrationspfad, reale SecureStore-/Offline-Geräteabnahme, vollständige Household-Gerätewechselprüfung, OCR/UI-Generalauftrag.

## Konkrete Fortsetzung 11.12.2026 – OCR-Händlerabgleich und Integrationssynchronisierung

- Integrationsbranch zuerst per Fast-Forward mit `origin/main` abgeglichen (`182f72cf15395084373f645bc251619ee14af318`).
- **Integration/Deployment:** Commit `3a00a14d33a8fa0ec48560a053b8c908b40d5d7a` wurde als [PR #67](https://github.com/cstaudy/Haushaltsapp/pull/67) regulär gemergt; Main- und Integrationsbranch stehen auf `8ce7da70ef236a16f121d8f49e0eda195f213143`. Render-Test-PWA ist unter Deploy `dep-dce31kk9v7es73bvo7mg` **live**. Für den PR wurden keine Actions-Läufe angelegt; lokale Qualitätsnachweise sind separat dokumentiert.
- **Codeänderung:** OCR-Händler werden jetzt nach deutscher Umlaut-/ß-Schreibweise und ohne Trennzeichen normalisiert mit bereits gespeicherten Händlern abgeglichen. Der Resolver verwendet weiterhin nur Gleichheit, keine unscharfe Ähnlichkeit; ein exakt geschriebener Treffer hat Vorrang, bei mehrdeutigen normalisierten Treffern bleibt der Händler unverknüpft. Der gefundene Händler erhält weiterhin nur die in derselben privaten/gemeinsamen Benutzerdomäne gespeicherte Kategorie und wird als prüfbarer Vorschlag angezeigt.
- **Praktischer PWA-Nachweis:** `node scripts/verify-browser-ocr-runtime.cjs chromium` **PASS**. Synthetischer erster Beleg speicherte `TEST-MARKT` und dessen bestätigte Kategorie; beim zweiten Foto las OCR `TESTMARKT`, ordnete den eindeutigen bestehenden Händler zu und zeigte den Kategoriehinweis „Bitte prüfen“. Der vollständige Ablauf bestand einschließlich PWA-Neustart, Bild-OCR, Text-PDF/Scan-PDF, Buchung, Archiv und Sichtbarkeitstrennung; 0 externe Requests, 0 Laufzeitfehler. Keine Buchung wurde automatisch gespeichert.
- **Tests/Build:** Resolver 4/4 PASS; SQLite-Testadapter 3/3 PASS einschließlich `findExistingMerchantByName`; Gesamtregression **1155/1155 PASS**. Expo-Webexport und PWA-Aufbereitung PASS, Build-ID `71c5068f519d29f6`. Browser-End-to-End weist zusätzlich `repeatMerchantCategorySuggestion: true` aus.
- **Backup-/Sync-Abgleich:** Der mobile Cloud-Snapshot exportiert derzeit `booking_operation_keys` als `outbox`, setzt `conflicts` leer und liest nicht die getrennte `pending`-Datenbank samt SecureStore-Payloads aus `pendingSync.js`. Das ist ein noch offener Sicherungs-/Restore-Vertrag: ungesendete Aufträge dürfen nicht stillschweigend wie synchronisierte Haushaltsdaten behandelt werden. Es wurde weder ein Restore noch eine Datenänderung ausgeführt.
- **Weiter offen:** Safari-Expo-SQLite-Integration (kein sicherer Export der OPFS-Bestandsdaten belegt), sichere Behandlung nicht synchronisierter Aufträge im Backup/Restore, Live-Registry-Audit und iPhone-/Android-Geräteabnahmen.

## Fortschrittsnachtrag 11.12.2026 – konkrete Datenbank-, Abhängigkeits- und OCR-Arbeit

- Ausgangspunkt: synchronisierter Commit `151a795340bf25fcc02da31e96680f3e5847df4e`, Integrationsbranch `integration/complete-haushaltsapp-consolidation`; der geschützte APK-Schlüssel wurde nicht ersetzt.
- **Safari-/SQLite-Prototyp:** `scripts/indexeddb-sqlite-adapter.mjs` bleibt absichtlich vom App-Datenpfad isoliert. Playwright WebKit und Chromium bestehen je 11 Adapterprüfungen (**22**), zusätzlich besteht der globale Test ohne externe Requests: **23/23 PASS** insgesamt. Geprüft wurden SQLite-Transaktionen/Rollback, SHA-256 und `integrity_check`, absichtlich beschädigte Snapshots, atomare Schema-Migration mit unveränderter Quellkopie, fehlgeschlagene Migration, zwei parallele Tabs, Offlinebetrieb und Browserneustart. WebKit meldet OPFS vorhanden, aber `createSyncAccessHandle` nicht vorhanden. Daher wurde keine App-Umschaltung oder Datenmigration vorgenommen: Die isolierte SQL.js-API ist kein Expo-SQLite-Drop-in und ein sicherer Export der vorhandenen Expo-OPFS-Dateien ist noch nicht nachgewiesen. Die Safari-Produktivursache bleibt offen; echte iPhone-Safari **NOT_RUN**.
- **Abhängigkeitssicherheit:** `react-native-svg` wurde nach Ersetzen der statischen Icondarstellung entfernt; `css-select` und `css-what` sind weder im mobilen Paketbaum noch Lockfile vorhanden. Web nutzt direkte statische SVG-DOM-Elemente ohne CSS-Selector-Paket, Android React-Native-Textsymbole. Der Android-Shortpath-Build-Config-Pluginpfad bleibt als `withAndroidBuildCompatibility` erhalten. `npm ls` bestätigt die entfernte Kette; der Offline-Cache-Audit zeigt 0 Befunde. Der vollständige Live-Registry-Audit ist **NOT_RUN**, weil npm mit dem vorhandenen lokalen Proxy `127.0.0.1:9` keine Verbindung herstellen kann.
- **OCR:** Der Betrag des vorherigen Belegs wird bei jedem OCR-Lauf geleert, wenn der neue Vorschlag keinen Betrag enthält. Bei grenznaher Summenzeile wird lokal mit einer Kontrastvariante erneut gelesen; widersprüchliche erkannte Beträge werden nicht vorausgefüllt. Die Gesamtschwelle bleibt unverändert. Voller Basislauf durch die echte Edge-PWA: Händler 100/100, Datum 100/100, exakter Betrag 97/100; 0 falsche Vorausfüllungen, 100 editierbare Vorschläge, 3 sichere manuelle Betragsfälle. Separater 30-Bild-Stresstest: je 10 Glanz, ungleichmäßige Beleuchtung, Niedrigauflösung; Betrag exakt 19/30, 0 falsche Vorausfüllungen. Bei starkem Glanz blieben alle 10 Beträge leer. Belege synthetisch, kein automatisches Buchen, keine externen OCR-Aufrufe.
- **Visuelle Prüfung:** Statische Web-Icons wurden im echten PWA-Export geprüft; Nachweis `docs/ui-screenshots/ui-static-icon-validation-2026-12-11.png`. `adb devices` zeigte keine verbundenen Android-Geräte; native Android-Screenshotprüfung bleibt **NOT_RUN**.
- **Gates und Integration:** Webexport und PWA-Vorbereitung **PASS**; Gesamtregression **1151/1151 PASS**; `git diff --check` PASS; Secret-Token-/Private-Key-Mustersuche ohne Treffer. Online-Registry-Audit NOT_RUN wie oben. App-Commit `4cc0dd415aa1c729a809e58680fcf1e46da53d1b` wurde in PR #65 regulär nach `main` gemergt; Merge-Commit `bcab1e65ba75152320e46390570c3d60548bf42e`. Lokaler Integrationsbranch ist per Fast-Forward auf `origin/main` synchronisiert. Drei GitHub-Actions-Workflows meldeten nach zwei regulären Läufen `failure`, aber jeweils ohne ausgeführte Schritte und ohne abrufbare Logs (Logs-API 404 BlobNotFound); deshalb kein CI-PASS. Der normale Merge wurde von GitHub akzeptiert, ohne Schutzregeln oder Sicherheitsumgehung anzufordern; lokale vollständige Regression bleibt PASS. Der bestehende Render-Testdienst `haushaltsapp-expo-pwa-test` hat den App-Commit automatisch erfolgreich als `dep-dce2a73bc2fs73f47e8g` auf **live** gesetzt. Ein separater HTTP-Smoke war von diesem Rechner wegen des verweigerten lokalen Proxys `127.0.0.1:9` nicht ausführbar.

## Nächste Schritte

- Safari-Adapter nicht integrieren, bis dieselbe Datenbank-API, Upgradepfad, Abwärtskompatibilität und verlustfreie Übernahme vorhandener Safari-Daten praktisch nachgewiesen sind.
- Glanz-/Schatten-OCR weiter verbessern, ohne widersprüchliche oder unsichere Endbeträge einzusetzen.
- Web-/Android-Symbolansicht auf echter Android-Laufzeit prüfen, sobald ein AVD oder Gerät verfügbar ist.
- Abhängigkeitsbaum erneut gegen Live-Registry prüfen, sobald der reguläre Registry-Zugang auf diesem Computer verfügbar ist.

## Fortschrittsnachtrag 10.12.2026 – Android-Release v10 und Buildpfad

- Ausgangscommit `7d60525a092a1060c76d5c573962e1b84d6fe05f` stimmt mit dem aktuellen Integrationsbranch und dem zuvor gemergten App-Stand ueberein. Die signierte Test-APK v10 wurde mit dem geschuetzten Schluessel gebaut: Paket `app.haushalt.planer.test2`, VersionCode `10`, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `51C9B8FE9599057F6DDC3B4D7047F649E0FA00C729E96F4CD958F0821C8FB08E`. Datei: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v10.apk`.
- `Get-ExecutionPolicy -List` zeigte alle Scopes `Undefined`; weder MachinePolicy noch UserPolicy setzte die effektive Richtlinie `Restricted`. Fuer den einen autorisierten Buildprozess wurde `RemoteSigned` nur im Process-Scope verwendet. Nach Prozessende gilt wieder die vorherige Richtlinie; es gab keine dauerhafte, systemweite oder Bypass-Aenderung.
- Toolchain: Gradle 9.4.1, CMake 3.31.6/Ninja 1.12.1, NDK 27.1.12297006; Android Release und JavaScript-Bundle fuer alle vier ABIs abgeschlossen. Ein erster Versuch scheiterte vor Gradle, weil `mobile/android` im frischen Git-Arbeitsbaum ignoriert und daher nicht ausgecheckt ist. Der erfolgreiche Lauf verwendete einen isolierten `C:\HA10`-Arbeitsbaum, eine Kopie der installierten Node-Abhaengigkeiten und nur das Android-Projektgeruest ohne generierte Caches. Der aeltere `C:\HA`-Baum blieb unberuehrt.
- Der bestehende Shortpath-Helper wurde gehaertet: Er schreibt die verifizierten CMake-Einstellungen idempotent in das angegebene Gradle-User-Home und verweigert doppelte oder widerspruechliche Werte. Alle vier ABI-CMake-Caches bestaetigen Ninja 1.12.1 und `CMAKE_OBJECT_PATH_MAX=2048`. Gezielte Signierungs-/Buildhelpertests **4/4 PASS**, PowerShell-Parser, `git diff --check` und Gesamtregression **1139/1139 PASS**.
- Das aktuelle Offline-Ergebnis fuer `npm audit --omit=dev --audit-level=moderate` ist **NOT_RUN/Registry-Fehler**: npm konnte den Bulk-Advisory-Endpunkt nicht erreichen. Die drei `css-what`-Befunde sind upstream als Parser-Rekursion, Stringify-Rekursion und CSS-Selector-Escaping dokumentiert; alle sind ab `css-what` 8.1.0 korrigiert ([Parse](https://github.com/advisories/GHSA-2xp8-p559-r942), [Stringify](https://github.com/advisories/GHSA-9j36-46c5-8qff), [Selector-Ausgabe](https://github.com/advisories/GHSA-4x64-245j-54h4), [Release](https://github.com/fb55/css-what/releases/tag/v8.1.0)). Im lokalen Baum liegt `css-what` 6.2.2 unter `css-select` 5.2.2; `react-native-svg` 15.16.0 erlaubt nur die css-select-5-Kette. Die App verwendet statische `Svg`/`Path`/`Rect`/`Circle`-Icons und keinen SVG-XML-/CSS-Selector-Import aus Nutzerdaten. Damit ist der dokumentierte Angriffsinput im aktuellen Appfluss nicht gefunden, der Auditbefund bleibt dennoch offen; kein Major-Override.
- Safari: Der dokumentierte WebKit-Fehler beim Expo-SQLite-OPFS-`createSyncAccessHandle` bleibt offen. IndexedDB ist als persistente Plattform vorhanden, aber ein transaktionssicherer SQLite-VFS-Ersatz mit Migration und Neustart-/Offlinebeleg ist noch nicht implementiert. Keine fluechtige Ersatzdatenbank. Echtes iPhone-Safari bleibt **NOT_RUN**.
- OCR: Browser-OCR, editierbare Vorschlaege, lokale Erkennung gescannter PDF-Seiten und die Belegbuchung sind im letzten Chromium-Arbeitsablauf geprueft; fuer mehrseitige Bild-PDFs wird derzeit nur Seite 1 erkannt. Nativer Android-/iPhone-Kameraablauf und Safari-OCR sind nicht durch diesen Lauf neu abgenommen.
- Die Aenderungen in diesem Nachtrag betreffen Buildskript und Dokumentation; sie veraendern keinen PWA-Appcode. Vor einem Push ist der aktuelle Render-Livezustand erneut ueber den autorisierten Dienst zu kontrollieren, da der Integrationsbranch automatisch deployt.

## Aktueller Merge-Nachtrag 10.12.2026

- PR #50 wurde regulaer nach `main` gemergt. Merge-Commit: `c070ac6664818e973125f2ea58bb4fd3f4ba3025`.
- `origin/main` enthaelt den Merge; der lokale Integrationsbranch wurde per Fast-Forward auf denselben Commit synchronisiert. Die Datei-Baeume von `main` und der gemergten Integration stimmen ueberein. Ungetrackte lokale Screenshots und `mobile/dist-ios/` blieben erhalten und uncommitted.
- Node-22-Gesamtregression vor dem Merge: **1136/1136 PASS**. GitHub Actions auf den letzten PR-Stand liefen ohne Runner-Schritte und sind kein PASS. Safari/iPhone, Mobile-Audit und APK v10 bleiben offen; dieser Merge ist keine Produktionsfreigabe.
- Die vollstaendige Merge-/Render-Pruefung steht in `docs/FINALSTATUS-2026-12-10.md`.

## Aktueller Arbeitsnachtrag 09.12.2026 – lokale OCR und Kategorienverwaltung

- **Kategorien:** `categories` besitzt nun rückwärtskompatible Felder für
  `sort_order` und `archived_at`. Reihenfolge wird zwischen Geschwistern
  transaktional angepasst. Archivierung ist reversibel, erhält Buchungs- und
  Budgetverknüpfungen und blendet die Kategorie sowie Kinder eines archivierten
  Elternteils aus neuen Auswahlfeldern aus.
- **Backup/Restore:** Snapshot/Restore überträgt Sortierung und Archivstatus;
  ältere Sicherungen erhalten beim Restore sichere Standardwerte. Keine
  vorhandene Zuordnung wird automatisch geändert.
- **Formulare:** Der gemeinsame Textfeld-Wrapper reicht Platzhalter jetzt
  sichtbar an die Plattform weiter. Die Kategorienverwaltung bündelt Sortieren,
  Archivieren, Bearbeiten und ausdrücklich bestätigtes Entfernen an einem Ort.
- **Dynamischer Webnachweis:** `node scripts/verify-browser-ocr-runtime.cjs`
  besteht in Chromium: synthetischer OCR-Beleg erkannt, Angaben editierbar,
  Haupt-/Unterkategorie erstellt, archiviert und wiederhergestellt; keine
  externen Anfragen und keine Laufzeitfehler. OCR benötigte in diesem Lauf
  1,92 s; gemessener Chromium-JS-Heap ca. 15,2 MB. Kein Safari-/iPhone-Nachweis.
- **Regression:** `node scripts/run-full-regression.cjs` besteht mit
  **1131/1131 PASS**. Gezielte SQLite-Kategorienintegration **1/1**, Backup/
  Restore **5/5**, UI-Struktur **40/40**, PWA-Paketierung und `git diff --check`
  bestehen ebenfalls.
- **Noch offen:** Lokale OCR in echtem iPhone-Safari, Kameraaufnahme und
  WebKit-SQLite-Start; gescannte PDFs; Händlervorschläge; reale Android-
  Installation/Update und Datenübernahme. Keine dieser Plattformprüfungen wird
  durch Chromium- oder SQLite-Tests ersetzt.

## Arbeitsnachtrag 09.12.2026 – lokale PWA-OCR und Kategorien

- Die iPhone-PWA verwendet nun eine lokal gehostete Tesseract.js-v7-Erkennung mit deutschem `best_int`-Modell. Worker, WebAssembly-Core und Sprachdaten werden aus dem Expo-Webexport bereitgestellt; das Modell wird erst bei OCR-Nutzung geladen und durch den Service Worker für spätere Offline-Nutzung zwischengespeichert. Es gibt keinen externen OCR-Endpunkt.
- Die Web-Dateiauswahl startet OCR direkt nach dem Foto. Ein sichtbarer Ladezustand, ein prüfbarer Vorschlag und getrennte Übernehmen-/Verwerfen-Aktionen führen in editierbare Händler-, Betrags- und Datumsfelder. Es wird nichts automatisch gebucht. Native OCR bleibt lokal auf Android; gescannte PDFs werden weiterhin nicht automatisch erkannt.
- Buchungs-, Beleg- und Budgetformulare bieten jetzt getrennte Haupt- und Unterkategorieauswahl ohne Änderung gespeicherter Zuordnungen.
- Expo-PWA-Export besteht. `scripts/verify-browser-ocr-runtime.cjs` besteht mit einem synthetischen Testbon in Chromium: Händler, Datum und Endbetrag wurden erkannt und in editierbare Felder übertragen; OCR 1,34 s, gemessener Chromium-JS-Heap danach ca. 14,3 MB, keine externen Seitenanfragen. Das ist kein Safari-/iPhone-Nachweis.
- Der aktuelle Expo-Webexport ist im Testordner als `Haushaltsapp-iPhone-PWA-local-v5.zip` verfügbar (SHA-256 `2B0687B1C67ADC0DE57C4678B441353B4762F25DB5CEAA3129BE760FC7D97E12`). Das Archiv ist ein lokaler Build, kein installierbarer HTTPS-Link.
- `node scripts/run-full-regression.cjs`: **1131/1131 PASS**. Gezielte Parserfälle: **9/9 PASS**. `git diff --check`, Syntaxprüfung und lokaler Secret-Pattern-Scan: PASS, 0 Treffer.
- npm-Audit konnte die npm-Registry im eingeschränkten Netzwerk nicht erreichen; `gitleaks` ist lokal nicht installiert. iPhone-Safari/Kamera, Android-Geräte-/Updateprüfung und Live-Render-Deploy sind **NOT_RUN**. Deployment bleibt gemäß Arbeitsregeln ausgeschlossen.
- Signierter Android-Testrelease **VersionCode 5** wurde mit Paket `app.haushalt.planer.test2` gebaut und geprüft: RSA-3072, Signaturschema v2, Zertifikat `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`. APK: `Haushaltsapp-neuer-test-v5.apk`, SHA-256 `89D7ED3B211CA137A91D9234F6974FAEF5BBD27DD351F3902C76AFD5C542D233`. Installations-/Datenübernahme auf einem Android-Gerät bleibt mangels verbundenem Gerät offen.

## Aktueller technischer Stand 09.12.2026

Der aktuelle Quellstand ist `ab21607` auf dem freigegebenen
Entwicklungsbranch. Die Beleg-/OCR-/Kontrastkorrekturen sowie die private
und gemeinsame Scope-Trennung sind implementiert und mit **1128/1128 PASS**,
Expo Doctor **20/20** und mobilem Audit **0 vulnerabilities** geprueft.

Die erneute dynamische PWA-Galerie besteht mit **52/52 PASS**; der aktuelle
Accessibility-Lauf umfasst 23 Routen, 614 Controls, 0 unbenannte Controls,
0 Fokusfehler und 0 Laufzeitfehler.

Die neue geschuetzte Test-APK VersionCode 3 und die aktuelle PWA liegen im
zentralen Smartphone-Testordner. Oeffentliche SHA-256-Nachweise und der
geschuetzte Signaturpfad stehen in
[ANDROID-TESTSIGNING-2026-12-09.md](ANDROID-TESTSIGNING-2026-12-09.md).

In dieser Runde offen bleiben die ehrlich nicht ausfuehrbaren
Plattformnachweise: Android-Update/Kameraabnahme ohne verbundenes ADB-Geraet,
native iOS-Abnahme ohne Apple-Toolchain sowie die bereits dokumentierten
fachlichen Folge-/Produktiv- und Deployment-Gates. Es wurden keine Daten
geloescht und keine Secrets dokumentiert.

## Aktueller Arbeitsnachtrag 09.12.2026

Der neue geschuetzte Android-Testpfad, die verifizierten Test-APKs, die
iPhone-PWA und die offenen Geraete-Gates sind vollstaendig dokumentiert in
[ANDROID-TESTSIGNING-2026-12-09.md](ANDROID-TESTSIGNING-2026-12-09.md).

Stand: v0.4-Entwicklungsbasis in GitHub (16.11.2026)

## In GitHub vorhanden
- `mobile/App.js` – mobile Hauptoberfläche mit Buchung, Budget, Analyse, Einstellungen
- `mobile/src/database.js` – lokale SQLite-Datenhaltung für Buchungen, Kategorien, Geschäfte und Budgets
- `mobile/src/SharedHouseholds.js` – Testoberfläche für Anmeldung und Einladungen
- `mobile/src/householdApi.js` – HTTP-Client für Haushaltsbackend
- `backend/server.js` – Node.js-/SQLite-Entwicklungsbackend
- `backend/test.js` – Tests für Einladungen und Zugriffstrennung
- `.github/workflows/backend-tests.yml` – automatischer Backend-Testlauf

## Zu prüfen
- Die übertragenen mobilen Dateien wurden noch nicht mit Expo auf einem Gerät gebündelt oder ausgeführt.
- GitHub-Actions-Ergebnis des Backend-Tests prüfen.
- API-Client und Backend-Antwortformate Ende-zu-Ende testen.

## Noch nicht umgesetzt
- Synchronisierung der lokalen Buchungen zwischen Geräten
- Öffentlich erreichbares, sicher gehärtetes Backend mit HTTPS
- Bankverbindung, Beleg-OCR, echter E-Mail-Versand
- Installierbare iOS-Testversion oder gehostete Browser-Testversion
- Produktionsreife Sicherheit, Datenschutz und Lösch-/Exportprozesse

## Nächste Schritte
1. GitHub Actions und mobile Expo-Buildprüfung erfolgreich durchlaufen lassen.
2. Datenmodell und API-Integration für gemeinsame Buchungen vervollständigen.
3. Sicheren iPhone-Testweg ohne Windows-PC vorbereiten.

**Nur Testdaten verwenden.**
## 26.11.2026 - Cloud-Backup-Folgephase

- **PASS:** Neon-Testbranch-E2E mit aktueller SQL-Version, Version 1/2-Manifestkompatibilität, TLS, Storage-Integrität, Restore und Benutzertrennung.
- **PASS:** Browser-/Mobile-Transport vorbereitet; Cloud-Flags bleiben standardmäßig deaktiviert.
- **PASS:** 917/917 Regressionstests, Expo Doctor 18/18, lokaler Webexport.
- **NOT_RUN:** reale Android-/iOS-Geräteausführung unter den verfügbaren Windows-Werkzeugen.
- GitHub-Push auf den Entwicklungsbranch dauerhaft freigegeben; kein Force-Push und kein `main`.
- Expo SDK 58.1.0 aktualisiert, npm Audit **0 vulnerabilities**.
- Android-Emulator und UI-E2E noch zu prüfen; iOS unter Windows nur eingeschränkt bzw. ohne Apple-Gerät möglich.

## Verifikation 26.11.2026

## Authentifizierte Cloud-UI und Wiederherstellungscontroller - 26.11.2026

- **PASS:** Authentifizierter Snapshot-/Cloud-/Recovery-Controller implementiert und mit der Cloud-Oberfläche verbunden. Uploads verlassen das Gerät ausschließlich als AES-GCM-Ciphertext; Integrität wird vor und nach der Wiederherstellung geprüft.
- **PASS:** Wiederherstellung bleibt an Vorschau und ausdrückliche Bestätigung gebunden. Ohne vorhandene Sicherung wird ein nicht eingerichteter Schlüssel nicht als gültig gemeldet.
- **PASS:** Lokaler synthetischer UI-Transport erfolgreich im Android-Emulator getestet: verschlüsselter Upload, Speicherverbrauch, Sicherungsliste, Vorschau und bestätigte Wiederherstellung; 2.409 verschlüsselte Bytes und 17 synthetische Datensätze. Keine Neon- oder Produktionsdaten verwendet.
- **PASS:** Frische Controller-Instanz mit leerem lokalen Schlüsselbestand konnte die verschlüsselte Sicherung nach Schlüsselübergabe prüfen und wiederherstellen.
- **BLOCKED:** Vollständige Interaktion auf der zweiten frischen Emulatorinstanz konnte wegen instabiler UI-Eingabe/Navigationszustände nicht abschließend nachgewiesen werden. Der Recovery-Schlüssel wurde nicht protokolliert oder in einer Datei abgelegt.
- **NOT_RUN:** Wiederherstellung echter lokaler Beleg-/Dokumentbytes in der App. Der Expo-Dateiadapter verweigert den Zugriff weiterhin fail-closed, solange die Laufzeit keinen belastbaren Symlink-Sicherheitsnachweis liefert.
- **PASS:** Drei vollständige Regressionläufe nach der Controllerkorrektur: jeweils **927/927 PASS**. Der zuvor reproduzierbare SQLite-Testfehler war eine fehlerhafte mojibake-Testregex und ist korrigiert.
- **PASS:** `npm audit --audit-level=high` meldet **0 vulnerabilities**; Expo Doctor **20/20 PASS**; Expo-Webexport **PASS**.

- **PASS:** Normaler Android-Debug-Build mit Expo SDK 58.1.0 erfolgreich; APK auf `HaushaltsappCryptoApi35` installiert.
- **PASS:** Metro-Start, `adb reverse` und realer UI-Smoke-Test erfolgreich. Die App startet mit synthetisch/leeren lokalen Daten.
- **PASS:** Cloud-Sicherungsbereich Ã¼ber die echte Android-OberflÃ¤che erreichbar; Status `Deaktiviert`, Aktionen deaktiviert, Hinweis bestÃ¤tigt: keine DatenÃ¼bertragung im Default-Build.
- **PASS:** Backend 71/71 und Gesamtsuite 917/917 nach Wiederholung.
- **PASS:** VollstÃ¤ndiger `npm audit` und `npm audit --omit=dev`: 0 vulnerabilities.
- **PASS:** Android SDK/Emulator verfÃ¼gbar; iOS bleibt unter Windows ohne Xcode/Apple-GerÃ¤t **NOT_RUN**.
- **NOT_RUN:** Aktivierter Cloud-UI-E2E mit authentifiziertem Benutzer und echter Snapshot-/Recovery-Adapterverkabelung; die produktive Aktivierung bleibt absichtlich aus.
- **PASS:** Expo-Webexport nach SDK-Update erfolgreich; Browser-Bundle und SQLite-WASM wurden erzeugt.

## 26.11.2026 - Dateiwiederherstellung und Emulator-Folgepruefung

- **PASS:** Native Dokumentbruecke `mobile/src/cloudBackupFileSystem.mjs` beschraenkt Dateizugriffe auf den privaten, kanonisierten Beleg-Root und generierte Haushaltsdateinamen. Traversal, fremde Haushalte, falsche Endungen und Symlink-Ziele werden fail-closed abgewiesen.
- **PASS:** Synthetische PDF-/Dokumentbytes werden beim Snapshot mit Groesse und SHA-256 erfasst. Restore prueft alle Bytes vor SQLite-Aenderungen, schreibt anschliessend ueber die geschuetzte Bridge und verifiziert den Read-back erneut. Zieltests: **5/5 PASS**.
- **PASS:** Erster Android-Emulator: authentifizierter synthetischer Upload, Speicherverbrauch (**2.409 Bytes**), Sicherungsliste, Restore-Vorschau und ausdruecklich bestaetigte Wiederherstellung (**17 Datensaetze**) erfolgreich.
- **PASS:** Zweiter frischer Emulator: Neuinstallation, Login, Navigation, Schluessel-Einrichtung, verschluesselter Upload, Sicherungsliste und Speicherverbrauch (**4.818 Bytes**) erfolgreich. Ein Upload ohne lokalen Recovery-Schluessel wurde korrekt fail-closed abgewiesen.
- **BLOCKED:** Vollstaendiger Cross-Device-Restore mit dem Recovery-Schluessel konnte nicht automatisiert abgeschlossen werden, weil die sichere Eingabe aus der Sandbox nicht als ADB-Kommandoargument oder Log transportiert werden darf. Die UI selbst blieb stabil; ein manueller geschuetzter Recovery-Key-Eintrag waere der einzige verbleibende Schritt.
- **BLOCKED/NOT_RUN:** Neuer direkter Neon-E2E-Lauf gegen den aktuellen SQL-Stand. Der autorisierte MCP-Reset/Storage-Credential-Rollover war moeglich, die lokale Uebergabe an den Windows Credential Manager wurde innerhalb der Sandbox mit `Access denied` verweigert. `-ValidateOnly` bleibt **PASS**; keine Secrets wurden ausgegeben oder gespeichert.
- **NOT_RUN:** Reale iOS-Ausfuehrung unter Windows mangels Xcode/iOS-Simulator/Apple-Geraet.

## Verifikation 27.11.2026 - aktueller Cloud- und Geraetewechselstand

## Korrektur und aktueller Abgleich 28.11.2026

- **PASS:** Neuer vollständiger Testcollector: **966/966** Tests bestanden. Die frühere Zahl 936 war der Stand vor der zusammengeführten v4-/Cloud-Testausführung.
- **PASS:** Die mobile Cloud-UI lief im isolierten synthetischen Test mit authentifiziertem Backend-Transport bis zum direkten Neon-Testbranch. Upload, vollständige Liste, verschlüsselter Download, Entschlüsselung, Restore und Benutzer-/Branchtrennung wurden nachgewiesen; der produktive Default bleibt deaktiviert.
- **PASS:** Der zweite AVD wurde vor dem Restore mit `pm clear` frisch gestartet. Nach Preview und ausdrücklicher Bestätigung wurden ein synthetischer Beleg und ein synthetisches PDF wiederhergestellt. Ein anschließender Prozessneustart zeigte beide Dateien; Bytegrößen und SHA-256 stimmten.
- **PASS:** Neue Backup-Sätze speichern den Gesamt-Ciphertext-Hash. Alte vollständige Sätze mit leerem Hash bleiben über die versionierte Legacy-Regel lesbar; neue Sätze werden zusätzlich gegen den Gesamt-Hash geprüft.
- **PASS:** `CloudBackupPanel` aktualisiert nach erfolgreichem Restore den lokalen Datenbestand über `onRestoreCompleted`; der Neustarttest bleibt ein unabhängiger Nachweis.
- **NOT_RUN:** echter Browserbedienungstest, reale iOS-/Android-Geräte, vollständige Zwei-Nutzer-Synchronisierung und produktive Betriebsabnahme.
- **BLOCKED:** keine unabhängige Entwicklungsaufgabe; die offenen Nachweise benötigen reale Geräte/Apple-Toolchain oder eine ausdrücklich nicht erteilte Produktivfreigabe.
- **FAIL:** kein Fehler im aktuellen automatisierten oder isolierten Android-Lauf.

- **PASS:** Lokale Neon-CLI-/Credential-Manager-Anbindung ausserhalb der Sandbox geprueft. Das Backend-Rollenpasswort wurde serverseitig gesetzt; das vorhandene branchgebundene Storage-Credential wurde wiederverwendet. Keine Credential-Werte wurden ausgegeben oder in Git abgelegt.
- **PASS:** Echter synthetischer Neon-E2E-Lauf auf `green-rice-05247782` / `dev-cloud-storage` mit direktem Host und aktivierter TLS-Zertifikats-/Hostnamenpruefung: Upload, gespeicherte Bytes/Hashes, Download, Entschluesselung, Restore und Fremdbenutzer-Ablehnung; Exit-Code 0, keine automatische Loeschung.
- **PASS:** Mobile Cloud-UI ueber authentifizierten Transport im isolierten Loopback-Fixture getestet. Der erste Emulator erzeugte `complete · 4797 Bytes`; Speicherpruefung und Sicherungsliste stimmten ueberein.
- **PASS:** Zweiter Emulator wurde vor dem Restore mit `pm clear` frisch gestartet. Recovery-Key wurde ausschliesslich ueber den dev-only Testkanal in den SecureStore uebernommen; Vorschau meldete 21 Datensaetze; Restore erforderte und erhielt ausdrueckliche Bestaetigung und endete mit `Wiederhergestellt`.
- **PASS:** Synthetische Dateien wurden bytegenau geraeteuebergreifend wiederhergestellt: PNG 68 Bytes, PDF 14 Bytes. Beide SHA-256-Pruefsummen stimmten auf Emulator 1 und Emulator 2 ueberein. SQLite-Vergleich: je 1 Haushalt, 16 Kategorien, 1 synthetischer Eintrag, 1 Allocation und 2 lokale Dokumente.
- **PASS:** UI-Navigationsfehler behoben: `CloudBackupPanel` liegt wieder innerhalb der scrollbaren Einstellungsseite; Zurueck-Link und Tab-Navigation bleiben nach Upload/Restore erreichbar. Test-Fixture liefert den neuesten vollstaendigen Backup-Satz zuerst.
- **PASS:** Gesamter Testcollector **966/966**, Backend **73/73**, PWA-/Render-Checks bestanden, Expo Doctor **20/20**, Backend- und Mobile-`npm audit --omit=dev`: **0 vulnerabilities**.
- **PASS:** Direkte Neon-Anbindung aus der mobilen Benutzeroberflaeche im isolierten Testprozess; die App nutzte ausschliesslich den authentifizierten Backend-Transport, waehrend DB- und Storage-Secrets ausserhalb der App blieben. Produktive Aktivierung bleibt deaktiviert.
- **NOT_RUN:** Reale iOS-Ausfuehrung unter Windows mangels Xcode, iOS-Simulator und Apple-Geraet.
- **BLOCKED:** Keine technische Blockade fuer die unabhaengig ausfuehrbaren Entwicklungsaufgaben. Eine produktive Aktivierung, Migration, Deployment oder Freigabe fuer echte Daten bleibt ausdruecklich ausserhalb des Auftrags.
- **FAIL:** Keine neuen Fehler in diesem Lauf.

## Aktueller Nachtrag 29.11.2026

### Isolierte UI-Szenarien und Designprototypen

- **PASS:** Die zuvor einmalig fehlgeschlagene Suite `shared-finance-http.test.js` wurde auf freien Loopback-Port und längere Startwartezeit umgestellt. Zwei direkte Wiederholungsläufe sowie der anschließende Gesamtcollector bestehen ohne den Timeout.
- **PASS:** `node scripts/run-full-regression.cjs` meldet **985/985 PASS** (Root CJS 609, Root ESM 12, Mobile CJS 20, Mobile ESM 267, Backend 77).
- **PASS:** Die neue Android-Szenario-Definition und die stabilen Accessibility-IDs bestehen **3/3**. Der Szenariovertrag enthält ausschließlich synthetische Testdaten und fordert den Cloud-Default `0`.
- **PASS:** Die lokale Designvorschau rendert sechs Aufnahmen für drei Varianten. Der isolierte Edge-Interaktionslauf prüfte Variante C im Dunkelmodus, bestätigungspflichtige Erfassung und eine ein-/ausblendbare Startseitenkarte.
- **FAIL:** Keine neuen Fehler im abschließenden Lauf.
- **BLOCKED:** Vollständige konkurrierende Zwei-AVD-UI-Bedienung bleibt offen; die bisherige lange Sequenz wurde bewusst nicht als Nachweis gewertet.
- **NOT_RUN:** iOS/Apple-Hardware, reale Geräte, echte Audioquelle, produktiver Dark Mode und produktive Cloud-Aktivierung.

- **PASS:** 979/979 Gesamtregression, 11/11 isolierter Zwei-Nutzer-Lauf, Browser 2/2, Expo Doctor 20/20 und beide npm-Audits 0 vulnerabilities.
- **PASS:** Eindeutige Plan-/Ist-Zuordnung für wiederkehrende Kosten verhindert doppelte Verrechnung; mehrdeutige Fälle bleiben prüfpflichtig. Die Design-/UX-Grundlage und 27 reale synthetische Screenshots sind dokumentiert.
- **FAIL (behoben):** Ein Testlauf gegen einen persistenten, bereits für die Android-AVDs verwendeten Server war nicht isoliert und erzeugte vier Altbestandsfehler. Der zentrale Runner verweigert jetzt unisolierte Aufrufe und verwendet ausschließlich eine In-Memory-Testdatenbank.
- **BLOCKED/NOT_RUN:** Vollständige Zwei-AVD-UI-Abnahme für Konflikt/Rechteentzug/Trennung, echte deutsche Audioaufnahme, Dunkelmodus, iOS und reale Geräte bleiben offen.
-
## Aktueller Nachtrag 30.11.2026 – echte App-Shell

- **PASS:** Die freigegebene kombinierte Designrichtung ist in der echten Mobile-/Web-Shell begonnen umgesetzt: gemeinsame Token, Hell/Dunkel/System, vier Akzentfarben, persistierte Darstellungsauswahl und die fünf Bereiche Start/Finanzen/Erfassen/Planung/Mehr.
- **PASS:** `node scripts/run-full-regression.cjs` **988/988**, Expo-Webexport PASS, Designsystem **3/3**, gezielte Design-/Szenariotests **6/6**, Mobile-Audit **0 vulnerabilities**.
- **BLOCKED/NOT_RUN:** Isolierter Edge-Produktlauf blieb beim Web-SQLite-Initialzustand; deshalb keine neuen Produkt-Screenshots. ADB-Dienst startete nicht. iOS unter Windows bleibt NOT_RUN.
- **OFFEN:** Vollständige Übertragung der Tokens in alle Funktionspanels, Kennzahlenkarte für Kontostand/Plan/Ist/Rücklagen/Verfügbarkeit ohne Doppelzählung und der vollständige Zwei-AVD-UI-Lauf.
-
## Aktueller Nachtrag 04.12.2026 – technischer Gate- und Harness-Stand

- **PASS:** `node scripts/run-full-regression.cjs` **1075/1075**; die ergänzten
  Android-/Mobile-Struktur- und Harness-Prüfungen bestehen **33/33**.
- **PASS:** Mobile-Audit **0 vulnerabilities**, Secret-Pattern-Scan **0
  Hochrisiko-Treffer**, Syntax- und `git diff --check` PASS.
- **PASS:** Der isolierte Runner behandelt die verspätete synthetische
  Sitzungswarnung, wartet auf den abgeschlossenen Restore-Zustand und verbindet
  beide AVDs ausschließlich mit dem lokalen In-Memory-Fixture über `adb reverse`.
- **NOT_RUN:** Das Kontoformular der gemeinsamen Berechtigungssequenz lag im
  aktuellen Lauf nach Login und Haushaltsauswahl noch außerhalb des verfügbaren
  Accessibility-Timeouts. Der vollständige sichtbare Zwei-AVD-Nachweis bleibt
  daher offen; iOS unter Windows bleibt **NOT_RUN**.

## Aktueller Nachtrag 05.12.2026 – Vordergrundprüfung, Performance und Android-ANR

- **PASS:** Der aktuelle Branch besteht mit
  `node scripts/run-full-regression.cjs` **1083/1083**; Mobile-Audit und
  Secret-Scan melden **0 vulnerabilities** bzw. **0 Hochrisiko-Treffer**.
- **PASS:** `scripts/finance-performance.test.cjs` prüft die
  Finanzzusammenfassung mit 10.000 synthetischen Buchungen und 250 Konten
  innerhalb des lokalen Zeitbudgets.
- **FIX/PASS:** Offline-Löschaufträge werden in der gemeinsamen Oberfläche
  sichtbar als vorgemerkt gehalten, bis eine Serverbestätigung vorliegt; die
  private/haushaltsbezogene Projektion ist mit 2 zusätzlichen ESM-Tests und
  dem Strukturtest abgesichert.
- **FIX:** Die gemeinsame Erfasser-Übersicht behauptet nicht mehr, dass
  Kostenaufteilung und Kostenausgleich fehlen; sie verweist auf den
  bestätigungsgebundenen serverautorisierten Shared-Finance-Bereich.
- **PASS:** Der native Runner wertet für Blocker- und Session-Gates nur die
  tatsächlichen Vordergrund-Activity-Felder aus. Verdeckte historische Tasks
  können dadurch keinen falschen UI-Erfolg mehr erzeugen.
- **BLOCKED/NOT_RUN:** `emulator-5556` und ein frischer API-35-AVD auf Port
  5558 reproduzieren einen Android-System-UI-/Launcher-ANR. Der vollständige
  sichtbare Zwei-AVD-Lauf für Konflikt, Offline-Replay, Löschung,
  Rechteentzug und Haushaltstrennung bleibt offen. Es erfolgte keine
  Datenlöschung, kein `pm clear` und kein Wipe.
- **PASS:** Die gezielten synthetischen Szenarien
  `shared-account-permission` und `offline-replay` bleiben separat bestanden;
  sie werden nicht als Ersatz für den vollständigen Zwei-AVD-Nachweis gewertet.
- **PASS:** Die vollständige echte PWA-Galerie wurde aus dem aktuellen Export
  neu erzeugt und an Commit `da652cd` gebunden: 52/52 Aufnahmen, 0 Dialoge,
  0 Browser-/JavaScriptfehler; Galerie- und Accessibility-Verträge bleiben
  bestanden.
- **PASS (Build):** Der Android-Debug-Gradle-Build besteht jetzt über
  `scripts/build-android-debug-short-path.ps1`. Der temporäre Laufwerksalias
  und isolierte Android-/Kotlin-Userpfade vermeiden den CMake/Ninja-Pfad über
  260 Zeichen; der Debug-APK trägt SHA-256
  `E8A5188DACFA84C48269E94B85E8718828AF319DB48DEDEC13024D045780A465`.
  Das Skript hebt den Alias im `finally` wieder auf; AVD-/App-Daten werden
  nicht gelöscht. Für alte generierte `.cxx`-Metadaten gibt es nur den
  ausdrücklichen recoverable Schalter `-ResetCmakeCache`.

## Aktueller Native-Retry 05.12.2026

- **BLOCKED/NOT_RUN:** Der aktuelle isolierte Retry mit
  `NATIVE_UI_ISOLATED_SCENARIOS=concurrent-conflict,shared-account-permission,offline-replay`
  endete mit **0/3 PASS, 1 BLOCKED, 2 NOT_RUN**. Der Konfliktlauf wurde
  fail-closed wegen `emulator-5556: Android-System/Launcher meldet ANR`;
  die beiden übrigen Läufe erreichten den 120-s-Timeout.
- **SICHERHEIT:** Der Runner meldete `persistentDataTouched=false` und
  `appDataReset=false`; es wurden keine Wipes, `pm clear`-Aufrufe oder
  Datenbanklöschungen verwendet. Die gezielten früheren Teilnachweise bleiben
  als historische PASS-Nachweise getrennt vom aktuellen Retry bestehen.

## Aktueller Native-Retry 06.12.2026

- **BLOCKED:** Nach nichtdestruktivem Start beider vorhandener AVDs meldeten
  `emulator-5554` und `emulator-5556` jeweils `sys.boot_completed=1`, aber die
  Android-System-UI blieb im ANR-Zustand. Der isolierte Runner endete deshalb
  mit **0/3 PASS, 3 BLOCKED, 0 NOT_RUN** für
  `shared-account-permission`, `concurrent-conflict` und `offline-replay`.
- **SICHERHEIT:** Der Runner meldete erneut `persistentDataTouched=false` und
  `appDataReset=false`; es wurden keine Wipes, `pm clear`-Aufrufe oder
  Datenbanklöschungen verwendet. Dieser Nachweis ist maßgeblich für den
  aktuellen nativen Status; der 05.12.-Timeoutlauf bleibt als Verlauf erhalten.

### Technische ANR-Diagnose

- Beide AVDs meldeten `sys.boot_completed=1`; `dumpsys activity processes`
  wies jedoch für `com.android.systemui` `mNotResponding=true` aus und der
  Window-Manager fokussierte `Application Not Responding: com.android.systemui`.
- Der System-UI-Neustart über `am force-stop` beseitigte den Zustand nicht;
  der anschließende Runner blieb deshalb fail-closed. Es wurden keine
  Systemdaten oder Testdaten zurückgesetzt.

## Aktueller Buchungs-Idempotenz-Nachtrag 06.12.2026

- **PASS:** Manuelle Einnahmen, kontolose Ausgaben und Belegbuchungen nutzen
  jetzt den vorhandenen transaktionalen Vorgangsschlüssel zusätzlich zu
  kontogebundenen Buchungen, Spartransfers und Umbuchungen. Gleiche Daten
  werden bei Wiederholung dedupliziert; geänderte Nutzdaten mit demselben
  Schlüssel werden fail-closed abgelehnt.
- **VERIFIKATION:** SQLite-/Strukturtests **42/42 PASS**, zentrale Regression
  **1086/1086 PASS**, npm Audit **0 vulnerabilities**, Secret-Scan **0
  Hochrisiko-Treffer**.

## Aktueller Crash-Recovery-Nachtrag 06.12.2026

- **FIX:** Vor dem lokalen Schreibvorgang legt die echte Erfassungsoberfläche
  einen begrenzten Eintrag in `booking_operation_drafts` ab. Der Datensatz
  enthält nur die synthetische Formularbeschreibung, den Vorgangsschlüssel
  und bei Bedarf geprüfte Belegmetadaten; es wird nichts automatisch erneut
  gespeichert.
- **PASS:** Nach Datenbank-Verbindungsneustart wird ein offener Entwurf im
  aktuellen privaten Finanzbereich sichtbar angeboten. Fortsetzen verwendet
  denselben Schlüssel und dieselbe Belegdatei; Verwerfen entfernt nur den
  Entwurfsdatensatz. Nach erfolgreichem Commit wird der Entwurf gelöscht,
  während die transaktionale Ergebnis-ID-Deduplizierung bestehen bleibt.
- **VERIFIKATION:** Der echte Node-22-SQLite-Test prüft Speichern,
  `resetDbConnection()`, Wiederlesen, idempotentes Commit und anschließendes
  Aufräumen. Der gezielte Lauf besteht mit **42/42 PASS**; der Expo-PWA-Build
  ist PASS.
- **ABGRENZUNG:** Ein harter nativer Prozessabbruch und eine manuelle
  Gerätebedienung sind weiterhin nicht simuliert; iPhone bleibt unter
  Windows **NOT_RUN**.

## Aktueller Native-Fixture-Nachtrag 07.12.2026

- **FIX/PASS:** Der isolierte Native-UI-Orchestrator startet Metro jetzt nur
  im ausdruecklichen `:memory:`-Testlauf selbst, setzt die beiden lokalen
  `EXPO_PUBLIC_*`-Testvariablen prozessgebunden und verbindet beide AVDs mit
  `adb reverse`. Owner- und Member-Session bestanden **2/2 PASS**;
  `shared-account-permission` bestand **1/1 PASS**.
- **VERIFIKATION:** Zentrale Regression **1107/1107 PASS**, fokussierte
  Android-Szenariotests **8/8 PASS**, npm Audit **0 vulnerabilities** und
  Secret-Scan **0 Hochrisiko-Treffer**.
- **OFFEN:** Die vollstaendige Acht-Szenarien-Suite wurde nach dem neuen
  Orchestrator noch nicht als Gesamt-PASS gewertet. Die fuenf weiteren
  nativen Flows, iOS/Apple-Toolchain, reale Hardware und manuelle
  Screenreader-/Audioabnahmen bleiben `NOT_RUN` bzw. offen. Keine App-/AVD-
  Datenloeschung, kein Wipe, kein `pm clear`, kein Produktivpfad.

## Aktueller Native-Formular-Nachtrag 07.12.2026

- **FIX:** Scroll-Reset nach Haushaltsauswahl sowie begrenzte Suche nach
  Betrag und Speichern im gemeinsamen Buchungsformular ergänzt.
- **VERIFIKATION:** Android-Szenariotests **8/8 PASS**, zentrale Regression
  **1107/1107 PASS**. Offline-Replay erreichte die Eingaben, endete im
  anschliessenden ADB-/UI-Schritt aber mit dem aeusseren 300-Sekunden-Timeout.
- **OFFEN:** Kein Offline-Replay-PASS abgeleitet; fuenf erweiterte Native-
  Flows bleiben offen. Keine Datenloeschung, kein Wipe, kein `pm clear`.

## Aktueller Native-Diagnostik-Nachtrag 07.12.2026

- **FIX:** Szenarien starten nur ihre benoetigten AVD-Rollen; Scroll-ADB-
  Aufrufe haben kurze Timeouts; gefundene UI-Knoten werden direkt getippt.
  Ein optionaler Fortschrittskanal meldet nur Metadaten.
- **STATUS:** Offline-Replay bleibt nach dem Haushalts-Tap im nativen
  240-Sekunden-Timeout `NOT_RUN`; kein PASS wird behauptet. Keine Daten-
  oder Testobjektloeschung.

## Aktueller Native-Diagnostik-Nachtrag 07.12.2026 - Formularsuche

- **FIX:** Nach der synthetischen Haushaltsauswahl wird die redundante zweite
  Formularsuche uebersprungen; die jeweiligen Buchungshelfer behalten die
  autoritative Betragsfeldsuche und bleiben fail-closed.
- **STATUS:** Fokussierte Android-Szenariotests **8/8 PASS**. Der erneute
  isolierte Offline-Replay-Lauf mit frischem `:memory:`-Backend blieb nach
  180 Sekunden `NOT_RUN` und erreichte zuletzt die Betragsfeldsuche. Der
  separate gemeinsame-Konten-Lauf blieb nach 120 Sekunden ebenfalls
  `NOT_RUN`. Kein erweiterter Native-Flow wird als PASS behauptet; beide
  AVDs blieben `device`, ohne Datenloeschung oder Secret-Transport.

## Aktueller Browser-/Accessibility-Nachtrag 07.12.2026

- **PASS:** Browser-Praxislauf mit isoliertem Edge-Profil **2/2**; Navigation,
  lokale Persistenz, Buchungen, Fixkosten, Jahresplanung, Budget, Sparziel,
  Foto-/PDF-Import und Bestaetigung wurden mit synthetischen Fixtures geprueft.
- **PASS:** Vollstaendiger PWA-Accessibility-Lauf auf Commit `196c175`:
  **23 Routen, 612 Controls, 0 unbenannt, 0 Fokusfehler, 0
  Browser-/JavaScriptfehler**.
- **OFFEN:** iOS/echte Screenreader-Hardware und der vollstaendige native
  Zwei-AVD-Folgefluss bleiben `NOT_RUN` bzw. offen.

## Aktueller Native-/UX-Nachtrag 07.12.2026

- **FIX:** Nach der Haushaltsauswahl gibt es einen direkten, gemessenen
  Abschnittssprung zu `Gemeinsame Buchungen öffnen`; der Native-Runner nutzt
  den stabilen test-only Selector.
- **NACHWEIS:** Strukturtests **8/8 PASS**, Expo-Webexport **PASS**,
  Browser-Praxis **2/2 PASS**, Accessibility **23 Routen / 612 Controls / 0
  unbenannt / 0 Fokusfehler / 0 Browserfehler**.
- **OFFEN:** Offline-Replay und die vier weiteren erweiterten Native-Flows
  bleiben trotz des UI-Fixes `NOT_RUN`, bis ein sichtbarer reproduzierbarer
  Zwei-AVD-PASS vorliegt.

## Aktueller Native-Runner-Nachtrag 07.12.2026

- **FIX:** Die Formularspeichersuche bleibt nach der Eingabe im aktuellen
  Viewport und scrollt nicht mehr unnötig an den Anfang zurück.
- **NACHWEIS:** Fokussierte Szenariotests **8/8 PASS**, zentrale Regression
  **1107/1107 PASS**. Offline-Replay bleibt ohne vollständigen sichtbaren
  Speicher-/Synchronisationsnachweis `NOT_RUN`.

## Aktueller PWA-Speicher-/Update-Nachtrag 07.12.2026

- **PASS:** Echter PWA-Speichertest **4/4**: Multi-Tab-Lesen,
  konkurrierende synthetische Dokumente, Größenlimit und Pfadschutz.
- **PASS:** Echter PWA-Install-/Update-Test **3/3**: Service Worker,
  Allowlist und Cache-Versionrotation.
- **NACHWEIS:** Aktuelle Reports sind separat datiert; historische
  03.12.-Reports wurden nicht überschrieben. iOS bleibt `NOT_RUN`.

## Aktueller Native-Session-/Offline-Nachtrag 08.12.2026

- **PASS:** Isolierter Owner-Session-Flow **1/1** auf `emulator-5554` und
  Member-Session-Flow **1/1** auf `emulator-5556`.
- **NOT_RUN:** Offline-Replay erreicht Betrag, Beschreibung und Speichern,
  bleibt beim anschliessenden nativen Dialog-/Viewport-Schritt variabel
  `NOT_RUN`; kein vollständiger Offline-PASS wird abgeleitet.
- **SICHERHEIT:** Loopback-only, synthetisch, `DB_PATH=:memory:`, keine
  Löschung, kein Wipe, kein Secret-Transport. iOS bleibt `NOT_RUN`.

## Aktueller Native-Dump-/Navigations-Nachtrag 08.12.2026

- **FIX:** Komprimierte `uiautomator`-Dumps und der aktuelle Fallback
  `Mehr` -> `Start` -> `scope-shared` sind im test-only Runner aktiv.
- **NACHWEIS:** Strukturtests **8/8 PASS**, `owner-session` **1/1 PASS**.
  Der erneute Offline-Lauf blieb nach Auswahl und Beginn der Betragsfeldsuche
  nach 180 Sekunden `NOT_RUN`; kein vollständiger Offline-PASS wird behauptet.
- **SICHERHEIT:** Nur synthetisch und loopback-only, `DB_PATH=:memory:`, kein
  Wipe, keine Löschung und kein Secret-Transport.

## Aktueller Native-ADB-Timeout-Nachtrag 08.12.2026

- **FIX:** UI-Dumps und Scroll-Gesten nutzen harte asynchrone ADB-Timeouts;
  der Reset ist auf zwei Gesten begrenzt.
- **NACHWEIS:** Strukturtests **8/8 PASS**, `owner-session` **1/1 PASS**.
  `offline-replay` bleibt ohne vollständigen Speicher-/Synchronisationsbeleg
  `NOT_RUN`.
- **SICHERHEIT:** Nur test-only, synthetisch und loopback-only; keine
  Produktivdaten, Löschung oder Secrets.

## Aktueller Native-Harness-Nachtrag 08.12.2026 - Eingaben und Prozessbereinigung

- **FIX:** Native Taps, Texteingaben, Tastaturaktionen und Bestätigungsdialoge
  verwenden jetzt harte ADB-Timeouts. Die optionale Re-Authentifizierung ist
  zeitlich begrenzt. Der isolierte Windows-Orchestrator beendet bei seinem
  eigenen Szenario-/Server-Timeout den zugehörigen Prozessbaum.
- **NACHWEIS:** Regression **1107/1107 PASS**, Android-Strukturtests **8/8
  PASS**, Mobile-Audit **0 vulnerabilities**, Diff-Check PASS und
  Secret-Pattern-Scan **0 Hochrisiko-Treffer**. `offline-replay` bleibt nach
  dem definierten isolierten Timeout `NOT_RUN`; kein nativer Offline-PASS wird
  daraus abgeleitet.
- **SICHERHEIT:** Test-only, loopback-only, synthetisch; kein Wipe, keine
  automatische Löschung, kein Secret-Transport und keine produktive
  Cloud-Aktivierung.

## Aktueller Native-Text-Timeout-Nachtrag 08.12.2026

- **FIX:** Die einzelne native Texteingabe verwendet jetzt den bestehenden
  synchronen, harten ADB-Timeout. Ein auf Windows nicht zurückkehrender ADB-
  Kindprozess kann den Offline-Runner dadurch nicht still blockieren. Die
  strenge Bestätigung bleibt für Online-Eingaben aktiv; der Offlinepfad prüft
  den Wert über Speichern und anschließende Synchronisierung.
- **NACHWEIS:** Regression **1108/1108 PASS**, fokussierte Struktur-/Security-
  Tests **56/56 PASS**, Syntaxprüfung PASS, npm Audit **0 vulnerabilities**,
  Diff-Check PASS und Secret-Pattern-Scan **0 Hochrisiko-Treffer**. Der
  isolierte `offline-replay` bleibt im 120-Sekunden-Orchestratorlauf
  `NOT_RUN`; je nach AVD-Zustand endet er bei der Beschreibungseingabe oder
  bei der begrenzten Suche nach dem Betragsfeld. Kein nativer Offline-PASS
  wird behauptet.
- **SICHERHEIT:** Ausschließlich test-only, loopback-only und synthetisch;
  kein Wipe, keine automatische Löschung, kein Secret-Transport und keine
  produktive Cloud-Aktivierung.

## Aktueller Native-Timing-Nachtrag 08.12.2026 - Session und Formular

- **FIX:** Gemeinsame Ready-Selektoren werden nach Navigation mit einem
  gemeinsamen UI-Dump geprüft. Die Session-Wiederherstellung erhält ein
  begrenztes längeres Fenster; ein sichtbarer Login nach erfolgloser
  Logout-Suche wird nicht vorzeitig verworfen. Die Formularsuche scrollt nach
  der Betragseingabe zuerst nach oben und bestätigt native Textwerte mit einer
  kurzen Wiederholung.
- **NACHWEIS:** Owner isoliert **1/1 PASS** im 120-Sekunden-Fenster,
  Regression **1107/1107 PASS**, Android-Strukturtests **8/8 PASS**. Der
  Offline-Replay erreicht inzwischen Auswahl, Bereichssprung und Betragsfeld,
  bleibt im jüngsten 180-Sekunden-Lauf bei der variablen Formularsuche
  `NOT_RUN`; kein vollständiger Offline-PASS wird behauptet.
- **SICHERHEIT:** Test-only, loopback-only und synthetisch; keine Datenlöschung,
  kein Wipe, kein Secret-Transport und keine produktive Cloud-Aktivierung.

## Aktueller Produkt-Nachtrag 08.12.2026 - Buchungsnavigation

- **FIX:** Der Sprung zu den gemeinsamen Buchungen misst jetzt das erste
  Beschreibungseingabefeld statt der Überschrift. Der native Formulareinstieg
  bleibt damit bei unterschiedlichen Android-Viewports erreichbar.
- **NACHWEIS:** Fokussierte Android-/Mobile-Strukturtests **43/43 PASS**,
  Regression **1107/1107 PASS**, isolierter Owner-Flow **1/1 PASS**, npm Audit
  **0 vulnerabilities**, Secret-Pattern-Scan **0 Hochrisiko-Treffer**.
  `offline-replay` bleibt nach 180 Sekunden `NOT_RUN`; kein vollständiger
  Offline-Speicher-/Synchronisations-PASS wird behauptet.
- **SICHERHEIT:** Nur lokale synthetische/loopback-only Testpfade; kein Wipe,
  keine automatische Löschung, kein Secret-Transport und keine produktive
  Cloud-Aktivierung.

## Aktueller Robustheits-Nachtrag 08.12.2026 - Transport und Formularsuche

- **FIX:** Der Shared-Buchungssprung misst die direkt im ScrollView liegende
  Karte und scrollt sofort. Mobile GET-Lesezugriffe haben einen begrenzten
  transienten Retry; Mutationen und Versionskonflikte bleiben single-shot.
  Der Native-Runner vermeidet redundante UI-Dumps, nutzt gefundene Feldknoten
  weiter, liest Hierarchien synchron mit hartem Timeout und beendet hängende
  asynchrone ADB-Kommandos über einen begrenzten Prozessbaum.
- **NACHWEIS:** Regression **1108/1108 PASS**, Android-Szenariotests **8/8
  PASS**, npm Audit **0 vulnerabilities**, Secret-Pattern-Scan **0
  Hochrisiko-Treffer**. Der jüngste isolierte Offline-Lauf erreicht Auswahl,
  Buchungssprung, Betrag und Beschreibung; die native Wertbestätigung des
  Beschreibungsfelds bleibt **NOT_RUN**. Kein vollständiger Offline-PASS.
- **SICHERHEIT:** Lokal synthetisch und loopback-only; kein Wipe, keine
  automatische Löschung, kein Secret-Transport und keine produktive
  Cloud-Aktivierung.

## Aktueller visueller Produktnachweis 08.12.2026

- **NACHWEIS:** Die echte Expo-PWA wurde am Commit `4df9be4` mit der
  synthetischen Fixture `synthetic-multimonth-household-v1` neu aufgenommen.
  Die aktuelle Galerie besteht aus **52/52 PASS**: 46 Desktop-Aufnahmen über
  23 Routen in Hell/Dunkel und sechs mobile Webansichten; 0 Dialoge und 0
  Browser-/JavaScriptfehler.
- **ACCESSIBILITY:** 23/23 Routen, **612 Controls**, 0 unbenannte Controls,
  0 Fokusfehler und 0 Browserfehler. Das PWA-Artefakt ist mit 10 Allowlist-
  Dateien und Build-Version `2d6a670dd444c482` an denselben Commit gebunden.
  iOS und manuelle Screenreader-Abnahme bleiben unter Windows `NOT_RUN`.
- **ABGRENZUNG:** Ausschließlich synthetische Browserdaten; keine produktive
  Veröffentlichung, Signierung, Cloud-Aktivierung oder echte Finanzdaten.

## Aktueller Native-Offline-Harness-Nachtrag 08.12.2026

- **FIX:** Der test-only Native-Runner trennt das Loopback-Backend erst vor
  dem Speichern der Offline-Buchung. Die einzelne ADB-Texteingabe ist synchron
  timeout-begrenzt; ein Timeout wird nur bei einem frisch bestaetigten neuen
  Feldwert recoverbar, sonst fail-closed.
- **NACHWEIS:** Regression **1108/1108 PASS**, fokussierte Android-
  Szenariotests **8/8 PASS**, Syntaxpruefung und Diff-Check PASS. Drei
  gezielte `offline-replay`-Versuche blieben an variablen AVD-/ADB-
  Accessibility-Stellen **NOT_RUN**; kein nativer Offline-PASS wird daraus
  abgeleitet.
- **SICHERHEIT:** Nur synthetisch, loopback-only und test-only; kein Wipe,
  keine automatische Loeschung, kein Secret-Transport und keine produktive
  Cloud-Aktivierung.

## Aktueller Backend-/Browser-Nachweis 08.12.2026

- **BACKEND:** Der isolierte Zwei-Nutzer-Vertrag besteht mit **11/11 PASS**
  auf einem frischen In-Memory-Backend. Rollen, Haushaltstrennung,
  Idempotenz, Konflikt, Löschung, Rechteentzug und Übertragung wurden
  synthetisch geprüft.
- **BROWSER:** Der praktische lokale Browserlauf besteht mit **2/2 PASS**
  über den isolierten Playwright-Runner. Er deckt Browserpreview/Persistenz
  sowie die Public-Demo ab; native iOS-, Screenreader- und Audioabnahmen sind
  davon nicht umfasst.
- **SICHERHEIT:** Keine produktive Cloud-Aktivierung, kein Deployment und
  keine echten Finanzdaten.

## Aktueller Offline-Outbox-Nachweis 08.12.2026

- **FIX:** Geschützte Offline-Aufträge werden vor Receipt-Abfrage und Replay
  typbezogen strukturell geprüft. Ungültige Änderungsziele, Versionen,
  Beträge, Datumswerte, Sichtbarkeiten und Textgrenzen bleiben erhalten und
  lösen keinen fehlerhaften Mutationsaufruf aus.
- **NACHWEIS:** Outbox-/Konflikttest **29/29 PASS**, fokussierte Tests
  **85/85 PASS**, Gesamtregression **1109/1109 PASS**; npm Audit **0
  vulnerabilities**, Diff-Check PASS und Secret-Pattern-Scan **0
  Hochrisiko-Treffer**.
- **GRENZE:** Der sichtbare native `offline-replay` bleibt **NOT_RUN** wegen
  variabler AVD-/ADB-Accessibility-Reaktion. iOS und manuelle
  Screenreader-Abnahme bleiben unter Windows **NOT_RUN**.

## Aktueller Native-UI-Abgleich 08.12.2026

- **GERÄTE:** Eine lesende ADB-Prüfung meldet `emulator-5554` und
  `emulator-5556` als `device`. Der isolierte Owner-Sitzungsfluss und der
  isolierte Mitglieds-Sitzungsfluss bestehen jeweils mit **1/1 PASS**.
- **HARNESS-FIX:** Der Runner wiederholt nach der Haushaltsauswahl keinen
  bereits erledigten vollständigen Accessibility-Scan mehr. Für das
  Kontofreigabeszenario kann der optionale Buchungs-Section-Jump gezielt
  übersprungen werden; beide Änderungen bleiben test-only und fail-closed.
- **AKTUELLER GRENZNACHWEIS:** Die komplette Orchestrierung meldete **0 PASS,
  0 FAIL, 2 BLOCKED, 6 NOT_RUN**. Der gezielte Kontofreigabelauf erreicht den
  Konto-Editor, bestätigt aber die anschließende ADB-Texteingabe nicht und
  bleibt deshalb **NOT_RUN**. Daraus wird kein nativer Voll-PASS abgeleitet.
- **SICHERHEIT:** Die Läufe verwenden pro Szenario ein frisches
  In-Memory-Backend, setzen keine App-/AVD-Daten zurück und transportieren
  keine Secrets. Strukturtests bestehen **8/8 PASS**, die Gesamtregression
  **1112/1112 PASS**; iOS und manuelle Screenreader-/Audioabnahme bleiben
  unter Windows **NOT_RUN**.

## Aktueller App-Integrations-Nachtrag 08.12.2026

- **FIX:** Wiederkehrende Einnahmen werden jetzt auch in `mobile/App.js` aus
  dem aktiven Finanzbereich geladen und an den echten Startseiten-
  `financeSummary` weitergereicht. Die Finanzverlaufs-Karte zeigt gebuchte
  Einnahmen, geplante Einnahmen (Forecast) und die Prognose inklusive
  Einnahmenplänen getrennt an.
- **SICHERHEIT/UX:** Einnahmenpläne bleiben forecast-only; es wird keine
  automatische Buchung erzeugt und Kontostand, Ist-Buchungen, Reserven sowie
  offene Zahlungen werden nicht vermischt. Owner-/Scope-Filter bleiben über
  denselben Datenbankpfad aktiv.
- **NACHWEIS:** Struktur- und Fachtests **53/53 PASS**, zentrale Regression
  **1112/1112 PASS** (Root CJS 676/676, Root ESM 12/12, Mobile CJS 37/37,
  Mobile ESM 301/301, Backend 86/86). PWA-Build `4b03bac2236ada78`,
  commitgebundene Galerie **52/52 PASS**, Accessibility **614 Controls**,
  0 unbenannte Controls, 0 Fokus- und 0 Browserfehler; PWA-Prüfungen **4/4
  PASS**. npm Audit: **0 vulnerabilities**; Diff-Check PASS und
  Hochrisiko-Secret-Scan: **0 Treffer**.
- **GRENZE:** Die Nachweise verwenden ausschließlich
  `synthetic-multimonth-household-v1`. iOS, echte Apple-Hardware, manuelle
  Screenreader-/Audioabnahme und vollständige native Zwei-AVD-Szenarien
  bleiben **NOT_RUN** bzw. wie zuvor dokumentiert offen.

## Aktueller Planungs-Nachtrag 08.12.2026 - Wiederkehrende Einnahmen

- **FIX:** Die mobile Planung speichert wiederkehrende Einnahmen getrennt von
  Kostenplaenen in `recurring_incomes`, mit Intervall, Faelligkeitsanker,
  Benutzer-/Haushaltsbereich und fail-closed CRUD-Validierung. Das Formular
  ist tastatur-/touchbedienbar und kennzeichnet die Werte ausdruecklich als
  Forecast ohne automatische Buchung.
- **FINANZLOGIK:** `financeContext` fuehrt geplante Einnahmen separat als
  `plannedIncomeCents`, `duePlannedIncomeCents` und
  `projectedWithPlannedIncomeCents`; Ist-Einnahmen, Kontostand, Ruecklagen und
  offene Zahlungen bleiben unvermischt.
- **BACKUP:** Lokaler Cloud-Snapshot und Restore nehmen die neue Tabelle mit
  auf; bestehende Daten bleiben durch `CREATE TABLE IF NOT EXISTS` kompatibel.
- **GALERIE:** Die echte Expo-PWA wurde mit Build `4b03bac2236ada78` und
  Commit `e3fa797` erneut aufgenommen: 52/52 PASS, 614 Controls,
  0 unbenannte Controls, 0 Fokusfehler und 0 Browserfehler. Der iOS-/echte
  Screenreader-Nachweis bleibt **NOT_RUN**.
- **NACHWEIS:** Fokussierte Tests **45/45 PASS**, zentrale Regression
  **1111/1111 PASS** (Mobile ESM 301/301), Syntax-/Diff-Pruefung PASS.
- **GRENZE:** Kein automatisches Buchen, keine Bankanbindung und keine
  produktive Cloud-Aktivierung. Native Vollszenarien, iOS und manuelle
  Screenreader-Abnahme bleiben entsprechend den vorherigen Nachtraegen
  **NOT_RUN**.

## Aktueller Native-Prozessgrenzen-Nachtrag 08.12.2026

- **FIX:** Native ADB-Texteingaben und asynchrone UI-Dumps laufen im
  test-only Runner über den begrenzten Prozessbaum-Timeout. Nicht bestätigte
  Eingaben bleiben fail-closed; ein synchron blockierendes Windows-ADB-Kind
  darf den Runner nicht unbegrenzt festhalten.
- **NACHWEIS:** Android-Strukturtests und Syntaxprüfung **8/8 PASS**. Der
  aktuelle isolierte `offline-replay` bleibt wegen variabler AVD-/ADB-
  Accessibility-Reaktion **NOT_RUN**; auch ein erneuter Owner-Flow erreichte
  im definierten 120-Sekunden-Fenster keinen belastbaren Abschluss. Kein
  nativer Offline- oder Zwei-AVD-PASS wird daraus abgeleitet.
- **SICHERHEIT:** Nur synthetisch, loopback-only und test-only; kein Wipe,
  keine automatische Löschung und kein Secret-Transport. iOS und manuelle
  Screenreader-Abnahme bleiben unter Windows **NOT_RUN**.

## Aktueller Fixture-/Forecast-Nachtrag 08.12.2026

- **FIX:** Der synthetische Mehrmonats-Haushalt enthaelt jetzt deterministische
  private Forecast-Plaene fuer Gehalt und Quartalsbonus. Bereits vorhandene
  synthetische Haushalte werden dabei nur um fehlende Fixture-Zeilen ergaenzt;
  vorhandene Daten bleiben unangetastet.
- **NACHWEIS:** Commit `a9238d1`; fokussierte Tests **59/59 PASS**, zentrale
  Regression **1113/1113 PASS** (Root CJS 677/677, Root ESM 12/12,
  Mobile CJS 37/37, Mobile ESM 301/301, Backend 86/86). PWA-Build
  `13a2000c3eaa4b12`, Galerie **52/52 PASS**, Accessibility **614 Controls**,
  0 unbenannte Controls, 0 Fokus- und 0 Browserfehler; PWA-Tests **4/4 PASS**.
- **SICHERHEIT:** npm Audit **0 vulnerabilities**. iOS, echte Apple-Hardware,
  manuelle Screenreader-/Audioabnahme und vollstaendige native Zwei-AVD-
  Szenarien bleiben wie zuvor **NOT_RUN**.

## Aktueller Native-Navigationsnachtrag 08.12.2026

- **FIX:** Der gemeinsame Section-Jump wiederholt begrenzt den Layout-Scroll,
  und der test-only Runner verwendet fuer den Kontenbereich gerichtete,
  begrenzte Viewport-Suchen. Keine Eingabe oder Bestatigung wird implizit
  akzeptiert.
- **NACHWEIS:** Strukturtests **8/8 PASS**, Gesamtregression **1113/1113 PASS**.
  Ein isolierter Lauf erreichte Login, Haushaltsauswahl, Kontoanlage, beide
  synthetischen Kontofelder und den ersten Freigabestatus; der abschliessende
  sichtbare Zwei-AVD-PASS bleibt wegen variabler ADB-/AVD-Timingzustande
  **NOT_RUN**. Der juengste 120-Sekunden-Retry blieb bereits beim Scroll-Reset
  **NOT_RUN**.
- **ABGRENZUNG:** Frisches In-Memory-Backend, kein Wipe, kein `pm clear`, keine
  Secrets und keine produktive Cloud-Aktivierung. iOS bleibt **NOT_RUN**.

## Aktueller PWA-Nachtrag 08.12.2026 - Section-Jump-Commit

- **PASS:** PWA-Build `be259d6e8f1572bf`; Galerie am Commit `4196cb3` mit
  `synthetic-multimonth-household-v1`: **52/52 PASS**, 0 Dialoge, 0 Fehler.
- **ACCESSIBILITY:** 23 Routen, **614 Controls**, 0 unbenannt, 0 Fokusfehler,
  0 Browserfehler. Gezielte Galerie-/PWA-Tests **4/4 PASS**.

## Aktueller Android-Debug-APK-Nachweis 08.12.2026

- **FIX:** Commit `c17d138` erzwingt beim Short-Path-Build die erneute
  Umschreibung der generierten CMake-Autolinking-Datei, auch wenn Gradle die
  Upstream-Aufgabe als aktuell bewertet. Der temporaere Node-Modules-Alias
  wird ohne doppelten Schraegstrich geschrieben.
- **BUILD:** `scripts/build-android-debug-short-path.ps1 -DriveLetter Y:
  -NativeDriveLetter R: -ResetCmakeCache` ist mit `BUILD SUCCESSFUL`
  durchgelaufen. Der optionale Reset verschiebt den generierten CMake-Zustand
  nur in ein Temp-Backup; App-/AVD-Daten wurden nicht geloescht.
- **ARTEFAKT:** `mobile/android/app/build/outputs/apk/debug/app-debug.apk`,
  205180636 Bytes, SHA-256
  `0C4EEB5A2A176230C6665698E6C4B46D9848FFAF9544A3AF3CB51D3D7E11A6C3`.
  Das Paket `app.haushalt.planer.test` wurde per `adb install -r` auf
  `emulator-5554` und `emulator-5556` installiert; beide meldeten `Success`.
- **NACHWEIS:** Die erzeugte CMake-Datei verwendet
  `R:/react-native-safe-area-context/...`; Konfigurations-/Syntax-/Diff-Check
  und die zentrale Regression bestehen mit **1113/1113 PASS**. Der APK ist ein
  lokaler Debug-Build; Release-Signierung, iOS und der vollstaendige sichtbare
  Zwei-AVD-Funktionslauf bleiben wie zuvor offen bzw. **NOT_RUN**.

## Aktueller PWA-/UX-Nachweis 08.12.2026 - Artefaktbindung

- **PASS:** Der echte Expo-Webexport wurde am Quellstand `c17d138` mit
  Build-Version `be259d6e8f1572bf` erzeugt. Galerie und Accessibility-Bericht
  sind an denselben Quellstand gebunden: **52/52** synthetische Aufnahmen,
  23 Routen in Hell/Dunkel, sechs mobile Webansichten, **614 Controls**, 0
  unbenannt, 0 Fokusfehler und 0 Browserfehler.
- **PASS:** Das PWA-Artefakt umfasst 10 gehashte Artefaktdateien, davon 9
  Allowlist-Assets. Der
  Installations-/Update-Smoke-Test besteht mit **3/3 PASS**, der isolierte
  Zwei-Tab-/Storage-Test mit **4/4 PASS**; beide Reports verwenden nur
  synthetische Browserdaten und sind an `c17d138` gebunden.
- **ABGRENZUNG:** Mobile Galerieaufnahmen sind keine iOS-Ausführung. iOS,
  echte Apple-Hardware und manuelle Screenreader-Abnahme bleiben unter
  Windows **NOT_RUN**; produktive Veröffentlichung und Cloud-Aktivierung
  bleiben ausgeschlossen.

## Aktueller Native-Harness-Nachtrag 09.12.2026

- **FIX:** Commit `f18fc80` entfernt die verschachtelte Doppelverarbeitung im
  echten gemeinsamen Kontenformular. Der test-only Native-Runner verwendet für
  Kontenanlage und Freigabestatus begrenzte, gerichtete Viewport-Suchen. ADB-
  Accessibility-Dumps haben mit `NATIVE_UI_DUMP_TIMEOUT_MS` einen begrenzten
  Default von 10 Sekunden statt eines harten 5-Sekunden-Abbruchs.
- **NACHWEIS:** Zentrale Regression **1114/1114 PASS** (Root-CJS 678/678,
  Root-ESM 12/12, Mobile-CJS 37/37, Mobile-ESM 301/301, Backend 86/86).
  Fokussierte Native-/Strukturtests und Syntaxprüfung bestehen **17/17 PASS**;
  Diff-Check und Hochrisiko-Secret-Scan sind PASS mit 0 Treffern.
- **TEILNACHWEIS:** Der isolierte synthetische Flow
  `shared-account-permission` wurde mit Kontoanlage, Freigabe und Rücknahme
  des Zugriffs als **1/1 PASS** beobachtet. Die anschließende Rebind-Prüfung
  genau des neuen Dump-Timeout-Defaults blieb wegen eines nicht startbaren
  lokalen ADB-Daemons **NOT_RUN**; daraus wird kein vollständiger Native-PASS
  abgeleitet.
- **ABGRENZUNG:** Kein Wipe, kein `pm clear`, keine App-/AVD-Datenlöschung,
  kein Secret-Transport. Der vollständige sichtbare Zwei-AVD-Lauf für Konflikt,
  Offline-Replay, Löschung, Rechteentzug und Haushaltstrennung sowie iOS und
  manuelle Screenreader-/Audioabnahmen bleiben offen bzw. **NOT_RUN**.

## Aktueller ADB-/AVD-Diagnose-Nachtrag 09.12.2026

- **PASS:** Der lokale ADB-Server lässt sich außerhalb der eingeschränkten
  Prozessumgebung starten; es wurden keine ADB-/App-/Emulator-Daten gelöscht.
- **BLOCKED:** Die bestehenden API-35-AVD-Prozesse starten unter der aktuellen
  Windows-Grafikumgebung nicht bis zu einem ADB-Transport auf Port 5554/5556.
  Der Verbose-Start bestätigt WHPX/CPU/Datenträger, meldet aber
  `Failed to load opengl32sw` und bleibt trotz `swiftshader_indirect` ohne
  ADB-Port. Die exakt gestarteten Diagnoseprozesse wurden beendet.
- **ABGRENZUNG:** Der native Zwei-AVD-Nachweis wird deshalb nicht als PASS
  gewertet. Es erfolgte kein Wipe, kein `pm clear`, keine automatische Löschung
  und keine produktive Aktivierung.

## Aktueller Qualitätsnachtrag 09.12.2026 - Layout, Galerieprüfung und Zeichencodierung

- **FIX:** Commit `f0a56e8` stärkt die zentrale Theme-/Panel-Layoutschicht gegen
  Überlauf bei langen Namen, großen Eurobeträgen, Warnungen und langen
  Aktionsbeschriftungen. Gemeinsame Zeilen verwenden `minWidth: 0` und
  `flexShrink`; Kennzahlwerte bleiben rechtsbündig und schrumpfbar.
- **FIX:** `phase4Planning.mjs` und `database.js` enthalten in den betroffenen
  Finanz- und Einnahmenplan-Fehlermeldungen wieder korrektes UTF-8-Deutsch.
  Ein produktiver Quelltextscan findet außerhalb der absichtlichen
  Reparaturtabellen keine Mojibake-Treffer.
- **TEST:** Die Mobile-UI-Strukturtests bestehen mit **39/39 PASS**; die
  zentrale Regression besteht mit **1117/1117 PASS** (Root CJS 681/681,
  Root ESM 12/12, Mobile CJS 37/37, Mobile ESM 301/301, Backend 86/86).
  Syntaxprüfung, Diff-Check und Secret-Scan bestehen; npm Audit meldet
  **0 vulnerabilities**.
- **VISUAL:** Der echte Galerie-Runner prüft nun vor jeder der 52 Aufnahmen
  horizontales Überlaufen, sichtbare Elemente außerhalb des Viewports und
  explizit abgeschnittenen Text für 23 Routen in Hell/Dunkel sowie sechs
  mobile Zustände. Der neue Runner-Vertragstest besteht **2/2 PASS**.
  Ein erneuter dynamischer Galerie-Lauf ist in dieser Umgebung **NOT_RUN**, da
  das dafür benötigte Playwright-Modul aktuell nicht verfügbar ist; die
  Prüfung bleibt damit fail-closed. Der vorherige 52/52-Nachweis wird nicht
  rückwirkend als Nachweis für den neuen Layout-Guard verwendet.
- **ABGRENZUNG:** Die Zwei-AVD-ANR-/Grafikgrenze, iOS/Apple, reale Geräte,
  manuelle Screenreader-/Audioabnahme und geschützte Release-Signierung
  bleiben offen. Es wurden keine App-/AVD-Daten gelöscht.
## Aktueller Sicherheits- und Smartphone-Nachtrag 09.12.2026

- **FIX:** Commit `0e71fe2` erzwingt konsistente lokale Dokumentmetadaten:
  OCR-Status und OCR-Text können nicht mehr widersprüchlich gespeichert
  werden; OCR-Vorschlagstext wird vor der Speicherung normalisiert. Eine
  Metadatenänderung außerhalb des sichtbaren privaten/gemeinsamen Bereichs
  wird vor jeder Inhaltsvalidierung als `Dokument nicht gefunden` abgewiesen.
- **FIX:** Die geschützte Android-Release-Signatur wird nicht mehr durch eine
  spätere Debug-Zuweisung überschrieben. Release-Aufgaben verlangen weiterhin
  prozessgebundene lokale Testsignaturvariablen; Nicht-Release-Aufgaben bleiben
  ohne diese Variablen debug-signierbar. Der Konfigurationsvertrag besteht
  mit **4/4 PASS**.
- **NACHWEIS:** Zentrale Regression **1117/1117 PASS**, SQLite-Integration,
  OCR-/Sprachbestätigung und Signaturkonfiguration PASS; `node --check`,
  Diff-Check und Hochrisiko-Secret-Scan PASS mit 0 Treffern. Der Stand ist als
  `0e71fe2` auf `integration/complete-haushaltsapp-consolidation` gepusht.
- **PWA:** Der aktuelle Expo-PWA-Export ist PASS, Build-Version
  `19a8f385f867c375`, 9 Allowlist-Assets/10 Artefaktdateien. Das gebundene
  Manifest ist `docs/ui-screenshots/current-pwa-artifact-2026-12-09.json` und
  referenziert den Quellcommit `0e71fe2`; Paket-/Safari-Shell- und PWA-
  Artefaktprüfungen bestehen. iPhone-PWA bleibt als Browser/PWA vorbereitet,
  ohne native Apple-Toolchain.
- **SIGNIERUNG:** Im Checkout, in der Git-Historie und in den geschützten
  Prozessvariablen wurde kein ursprünglicher Release-Key verfügbar gefunden;
  es wurden keine Schlüsselwerte gelesen, protokolliert oder erzeugt. Eine
  aktuelle signierte APK bleibt bis zur persönlichen Bereitstellung des
  geschützten Original-Key-Stores und seiner Passwörter **BLOCKED**. Eine
  Debug-APK wäre kein Ersatz für diesen Nachweis.
- **OFFEN:** Dynamische Galerieausführung mit dem neuen Layoutguard bleibt
  wegen fehlendem Playwright-Runner **NOT_RUN**; der strukturelle Guard ist
  implementiert. Zwei-AVD-Abnahme, iOS/Apple-Hardware, Screenreader-/Audio-
  Abnahme und geschützte Release-Signierung bleiben separat offen.
## Massgeblicher aktueller Nachtrag 09.12.2026 - Originalzertifikat, geschuetzter Updatepfad und dynamische Galerie

- **ORIGINAL-APK VERIFIZIERT:** Die beiden vorhandenen Kopien von
  `Haushaltsapp-test-0.1.0.apk` sind byte-identisch (SHA-256
  `4BC79C87A87A72B72C0BDADF3D710162FE92A7ACB2694314A59870652EC1C4DC`).
  `apksigner` bestaetigt genau einen v2-Signierer, RSA 3072 und das oeffentliche
  Zertifikat SHA-256 `52d984ebdd9958af7492bde3b7d58c5ef658fbe068f7d1ad2a80691c00002433`.
  Paket `app.haushalt.planer.test`, VersionCode 1, Version `0.1.0-test` stimmen
  mit der historischen Testinstallation ueberein.
- **ORIGINAL-KEY BLOCKIERT:** Checkout, Desktop-Testablagen, temporaere
  Buildablagen, Gradle-/Android-Speicher, Windows Credential Manager und die
  auffindbaren Sicherungsablaegen enthalten keinen wiederverwendbaren
  Original-Keystore oder Zugang. Es wurden keine Schluesselwerte oder
  Passwoerter gelesen, ausgegeben, erzeugt, protokolliert oder in Git abgelegt.
- **GESCHUETZTER UPDATEPFAD:** Commit `1c7efed` versioniert den
  Expo-Config-Plugin-Pfad fuer reproduzierbare Versions-/Paketparameter, den
  prozessgebundenen Release-Wrapper `scripts/build-android-protected-release.ps1`
  und den oeffentlichen APK-Verifizierer. Release-Builds verlangen den lokalen
  Keystore ausserhalb des Checkouts, pruefen RSA 3072, das historische
  Zertifikat, das Testpaket und einen monotonen VersionCode ab 2. Secrets werden
  weder als Argumente noch in Logs transportiert. Ohne Variablen bricht der
  Wrapper fail-closed ab.
- **ALTERNATIVE:** Eine separate Debug-Testinstallation wurde ohne Installation
  oder Aktivierung gebaut: Paket `app.haushalt.planer.alternative`, VersionCode 1,
  Version `0.1.0-alternative.1`. Sie ist nur eine freigabepflichtige neue
  Installation und kein Update der historischen Testinstallation.
- **PLAYWRIGHT/GALERIE:** Eine isolierte lokale Playwright-1.65.2-Umgebung ist
  eingerichtet; der Browser-Audit meldet 0 Schwachstellen. Die dynamische
  vollständige Galerie besteht mit 52/52 Aufnahmen, 23 Routen, 23 Hell-/Dunkel-
  Zustandsgruppen und sechs mobilen Zuständen. Der Layoutguard findet 0 Dialoge,
  0 Laufzeitfehler und keine reproduzierbaren Überläufe, Out-of-Viewport-
  Elemente oder explizit abgeschnittenen Texte. Die Accessibility-Prüfung
  erfasst 614 Controls, 0 unbenannte Controls, 0 Fokusfehler und 0 Fehler.
  Browser-Praxis 2/2, PWA-Update 3/3 und Storage 4/4 bleiben PASS.
- **GATE:** `node scripts/run-full-regression.cjs` besteht mit **1120/1120 PASS**
  (Root CJS 684, Root ESM 12, Mobile CJS 37, Mobile ESM 301, Backend 86).
  Mobile- und Playwright-npm-Audit melden jeweils 0 vulnerabilities; der
  Hochrisiko-Secret-Scan und `git diff --check` sind PASS. Die neue Galerie ist
  unter `docs/ui-screenshots/current-complete-product-gallery-2026-12-09.html`
  dokumentiert.
- **OFFEN/BLOCKIERT:** Der Original-Key bleibt die einzige persönliche
  Unterstützung für eine historische signierte Update-APK. Der vollständige
  sichtbare Zwei-AVD-Lauf, iOS/Apple, reale Geräte sowie manuelle
  Screenreader-/Audioabnahmen bleiben ohne geeignete externe Hardware bzw.
  Toolchain NOT_RUN. Emulatorprobleme wurden nicht erneut durch unveränderte
  Versuche belastet; keine App-/AVD-Daten, Testobjekte oder Secrets wurden
  geloescht bzw. aktiviert.

## Massgeblicher Nachtrag 09.12.2026 - Merge, Render-Gate und Folgekorrektur

- **GITHUB:** PR #43 wurde nach den lokalen Qualitaets- und Sicherheitsgates
  erfolgreich nach `main` gemergt. Merge-Commit ist
  `25de6738fb12e59914f9cba00e92dfc3b457eca1`. Der vorherige `main`-Stand ist
  dauerhaft als `backup/main-before-merge-2026-12-09` gesichert und zeigt auf
  `9879af238f99f9fac96539868bd289cad2564dc6`.
- **QUALITAET:** Der aktuelle Stand besteht mit **1128/1128 PASS**. Die
  vollstaendige dynamische Galerie besteht mit **52/52**, der Accessibility-
  Lauf erfasst **614 Controls, 0 unbenannte Controls, 0 Fokusfehler und 0
  Browser-/JavaScriptfehler**. Der Render-Build-Gate besteht lokal mit
  **323/323** isolierten Backup-/Recovery-Tests und **80/80** Backend-Tests;
  npm-Audit, Diff-Check und Secret-Scan bleiben PASS.
- **RENDER-BLOCKER:** Der automatische Deploy der bestehenden statischen
  Vorschau `haushaltsplaner-vorschau` zur URL
  `https://haushaltsplaner-vorschau.onrender.com` startete fuer den Merge-
  Commit `25de673...`, scheiterte aber reproduzierbar im Build mit
  `Cannot find module 'pg'`. Ursache war die service-seitige Installation nur
  am Repository-Root, obwohl `pg` ausschliesslich in `backend/package.json`
  liegt. Es erfolgte dadurch kein produktiver App- oder Datenbank-Deploy.
- **KORREKTUR:** `render.yaml` und `scripts/check-render-build.cjs` installieren
  die gepinnten Backend-Abhaengigkeiten nun vor dem unveraenderten vollstaendigen
  Render-Gate. Der lokale reparierte Gate-Lauf ist PASS. Die Korrektur wird
  ueber einen Folge-PR nach `main` gebracht; ein unveraenderter Deploy wurde
  nicht wiederholt.
- **ARTEFAKTE:** Die geschuetzte Test-APK bleibt VersionCode 3,
  Paket `app.haushalt.planer.test2`, SHA-256
  `50EEB92E995BC1ABDE2CA4621B745EF0A3F86860D8D7B2C850BFF203EEE33C5A`.
  Die iPhone-PWA ist als ZIP mit Build-Version `c1c2a33b062452d7` und SHA-256
  `325CE6F2D93AA92CCC530CA8D5280883549C709B076858C400CCA77A3F8C01BB`
  bereitgestellt.
- **ABGRENZUNG:** Der Render-Dienst ist nur eine statische `public-demo`
  Vorschau und kein nachgewiesener produktiver Backend-/Mobile-Deploy.
  Native Update-Installation auf einem persoenlichen Android-Geraet,
  iPhone-Safari/Home-Screen sowie iOS-Toolchain bleiben `NOT_RUN`; keine
  Benutzerdaten, Testobjekte oder Secrets wurden geloescht oder aktiviert.

## Massgeblicher Abschlussnachtrag 09.12.2026 - Vorschau live verifiziert

- **DEPLOYMENT:** Der Folge-PR #44 ist mit Merge-Commit
  `d960d6df82f09db1903ee782207784112c453a8c` in `main` enthalten. Der
  automatische Render-Deploy `dep-dcclpf60tbcc73fb7o7g` ist **live**.
- **LIVE-CHECK:** `https://haushaltsplaner-vorschau.onrender.com` antwortet mit
  HTTP **200**, liefert die erwartete PWA-Shell `Haushaltsplaner - iPhone-Test`
  und bleibt eine statische `public-demo`-Vorschau ohne Backend- oder
  Datenbankaktivierung.
- **SICHERHEITSHEADER:** Der bestehende Render-Service liefert jetzt am
  Live-Endpunkt HSTS, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: no-referrer` und `X-Frame-Options: DENY`. Die Header wurden
  im autorisierten Render-Dashboard gesetzt und per HTTPS erneut verifiziert.
- **ABGRENZUNG:** Dies ist kein produktiver Finanz-/Backend-Deploy. Native
  Android-Updateabnahme, echte iPhone-Safari-/Home-Screen-Pruefung und
  Apple-Toolchain bleiben `NOT_RUN`; es wurden keine Daten geloescht oder
  produktiv migriert.

## Aktueller Nachtrag 09.12.2026 - Expo-Test-PWA und Android v4

- **NAVIGATION:** `navigate('overview')` erhält nun den aktiven privaten oder
  gemeinsamen Finanzbereich. Gezielte Navigationstests bestehen 3/3; die
  Gesamtregression besteht **1131/1131 PASS**.
- **SEPARATE RENDER-PWA:** Der kostenlose Static-Site-Dienst
  `haushaltsapp-expo-pwa-test` (`srv-dccmt3vlot8c73df00kg`) veröffentlicht
  `mobile/dist` automatisch vom Integrationsbranch. Die dedizierte Blueprint-
  Konfiguration `render-pwa-test.yaml` setzt COOP `same-origin`, COEP
  `require-corp` und CORP `same-origin`; die bestehende `public-demo`-Site
  bleibt unverändert. Render meldet Blueprint `in_sync`.
- **LIVE-BROWSER:** HTTPS 200 und alle drei Header bestätigt.
  Chromium-Liveprüfung: `crossOriginIsolated=true`, Service Worker `activated`,
  SQLite-WASM 641254 Bytes geladen, keine Browserfehler. Eine synthetische
  Ausgabe blieb nach Reload und Offline-Neustart sichtbar.
- **ANDROID:** Signierte Test-APK VersionCode 4, VersionName `0.1.0-newtest.4`,
  Paket `app.haushalt.planer.test2`, Zertifikat SHA-256
  `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`,
  APK SHA-256 `5625015AE480B88C94C7CEC2E9BE16C055FCAD7808EF32649AB17EE47870EC39`.
- **INSTALLATION:** iPhone-Testlink
  `https://haushaltsapp-expo-pwa-test.onrender.com/`; QR-Datei
  `Haushaltsapp – Smartphone-Test/pwa-url-qr-expo-test.png`. Die WebKit-
  Laufzeit konnte in diesem Windows-Runner wegen eines transienten
  Datenbank-/Speicherfehlers nicht starten; echtes iOS-Safari bleibt `NOT_RUN`.
  Browser-OCR bleibt nicht verfügbar; Tesseract.js wurde als lokale WASM-Option
  untersucht, aber nicht integriert oder auf Safari verifiziert. Belegbilder
  werden weiterhin nicht extern übertragen.
- **GITHUB:** PR #46 wurde in `main` gemerged, Merge-Commit
  `f4472172a588ad650f54904367fbd9669c223619`. APK-Updateinstallation auf
  vorhandenem Android-Gerät bleibt mangels verbundenem Gerät `NOT_RUN`.

## Arbeitsnachtrag 09.12.2026 – Kategorien, OCR und Menügruppen

- **KATEGORIEN:** Haupt- und Unterkategorien lassen sich sortieren, umbenennen und reversibel archivieren. Archivierte Kategorien bleiben an historischen Buchungen erhalten und werden bei neuen Buchungen, Budgets und Vorschlägen ausgeschlossen. Unbenutzte Kategorie-Löschung räumt nur verwaiste Händler-Regeln auf.
- **VORSCHLÄGE:** Ein nach ausdrücklicher Einzelkategorie-Buchung bestätigter Händler kann eine editierbare Kategorie vorschlagen. Regeln sind nach Haushalt, Finanzbereich und Eigentümer getrennt und werden im lokalen Snapshot/Restore mitgeführt; private Vorschläge werden nicht im gemeinsamen Bereich sichtbar.
- **NAVIGATION:** „Mehr“ ist in vier anfangs geschlossene Gruppen gegliedert: Haushalt & Dokumente, Finanzen & Buchungen, Planung sowie App & Personalisierung. Die fünf Hauptbereiche und Einzelziele bleiben erhalten.
- **NACHWEISE:** Gesamtregression **1131/1131 PASS** (Root CJS 689, Root ESM 12, Mobile CJS 37, Mobile ESM 307, Backend 86); Mobile-UI-Struktur **40/40 PASS**; dynamische lokale Chromium-OCR-/Kategorienprüfung **PASS**, synthetischer Beleg in 1,87 s, editierbare Felder, keine externen Requests oder Browserfehler. Expo-PWA-Export `57f9a50b9c234c1a`, tatsächliche PWA-Prüfung und Shell-Prüfung PASS. iPhone-Safari und native Kamera **NOT_RUN**.
- **ANDROID:** Geschützter Build VersionCode 7 wurde nach den bestandenen Quellcodeprüfungen gestartet; APK-Verifikation und SHA-256 folgen nach Abschluss. Reale Geräteinstallation und Datenerhalt beim Update bleiben ohne verbundenes Gerät **NOT_RUN**.
- **BEREITSTELLUNG:** Der gepushte Integrationsbranch löst den automatischen Deploy der separaten kostenlosen Expo-Test-PWA aus. Live-Deploy und HTTP-Headerprüfung stehen nach Push noch aus; die bestehende public-demo bleibt unverändert.
## Abschließende Abnahme dieses Arbeitspakets – 09.12.2026

- **REGRESSION:** `node scripts/run-full-regression.cjs` = **1132/1132 PASS**: Root CJS 690, Root ESM 12, Mobile CJS 37, Mobile ESM 307, Backend 86. `git diff --check`, lokaler Diff-Secret-Scan (0 Treffer), Mobile-UI-Struktur (40/40), PWA-Paket/Shell, Expo-Export und dynamischer Chromium-Beleg-/Kategorieablauf bestehen.
- **ANDROID:** Signierte Test-APK VersionCode **7**, VersionName `0.1.0-newtest.7`, Paket `app.haushalt.planer.test2`, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `624F7846054435388B4A8D894EB41D8A8C0E0F34EB37C550F6321F59C1246961`. Datei: `Haushaltsapp-neuer-test-v7.apk` im zentralen Smartphone-Testordner. Signatur, Paket und Version sind verifiziert; Updateinstallation und Datenfortbestand auf einem persönlichen Android-Gerät **NOT_RUN**.
- **PWA:** Expo-Webexport-Build `57f9a50b9c234c1a`; ZIP-SHA-256 `E95FD27A18A39A7358773EE38258B905D233817840B996D90CD665B877899408`. Installations-URL `https://haushaltsapp-expo-pwa-test.onrender.com/`; vorhandener QR-Code `pwa-url-qr-expo-test.png` im Smartphone-Testordner.
- **LIVE-STATUS:** Noch nicht auf den aktualisierten Integrationscommit deployed. Der Push soll den bereits konfigurierten automatischen Deploy der separaten statischen Test-PWA auslösen. COOP/COEP/CORP sind in deren Blueprint konfiguriert; der neue Live-Commit muss nach Deploy erneut über HTTPS geprüft werden.
- **FUNKTIONSGRENZEN:** OCR mit synthetischen Fotos lokal im Chromium-Browser bestätigt (ca. 1,87 s, keine externen Requests). iOS/Safari/WebKit und native Kamera **NOT_RUN**. PDF-Dateien werden lokal archiviert; PDF-Bytes werden im Belegimport noch nicht automatisch textuell extrahiert, und gescannte PDFs werden dort nicht OCR-verarbeitet. Keine automatische Buchung; Buchungsvorschläge bleiben editierbar und bestätigungspflichtig.
- **GIT:** Commit, Push, PR und Merge stehen noch aus; die im Checkout vorhandenen untracked Android-Screenshots bleiben unangetastet.
## Finalstatus nach GitHub-/Render-Abschluss – 09.12.2026

- **GITHUB:** PR #48 wurde erfolgreich nach `main` gemerged. Merge-Commit `0af43a90834cfe9d15eff84576ee64c896745a92`; der geprüfte App-Commit ist `42a9e6c9b5c29306bafcec48ae9f8d7ecee1b222`.
- **RENDER:** Der automatische Deploy `dep-dccrk37f3r2c73a4pdo0` der separaten Expo-Test-PWA meldet `live` für `42a9e6c`. Die öffentliche URL ist weiterhin `https://haushaltsapp-expo-pwa-test.onrender.com/`. `public-demo` und seine Publish-Dateien wurden im PR nicht geändert. Die HTTP-Response der neuen Version konnte aus dieser Umgebung nicht erneut geöffnet werden (Sandbox `ERR_NETWORK_ACCESS_DENIED`; verbundener CUA-Browserhost nicht verfügbar; Web-/Node-Fetch ebenfalls blockiert). Daher sind aktuelle Live-Header und Laufzeit **NOT_VERIFIED**, nicht bestanden behauptet. Headerkonfiguration ist unverändert in `render-pwa-test.yaml`; lokale Host-/SQLite-WASM-/Offlinechecks bestehen.
- **GERÄTE:** `adb devices -l` meldete keine verbundenen Geräte. APK-Update und Datenerhalt auf einem bestehenden Gerät **NOT_RUN**. iOS/Safari/WebKit und native Kamera **NOT_RUN**.
- **OFFEN:** Automatisches lokales Auslesen eingebetteten PDF-Texts und OCR gescannter PDFs im Belegimport; persönliche Geräteabnahmen; Live-HTTP-Prüfung bei erreichbarer Netzwerkumgebung.
## Aktueller Arbeitsnachtrag 09.12.2026 – PDF-Belegtext und Budgethierarchie

- **BUDGETS/AUSWERTUNGEN:** Hauptkategorie-Budgets summieren direkte Buchungen und Unterkategorien. Unterkategorie-Budgets bleiben präzise; die Gesamt- und Kategorieauswertung zählt jede Allokation genau einmal und zeigt den Elternpfad an. Synthetische SQLite-Integration: PASS.
- **BELEG-PDF:** Durchsuchbare PDFs bis 20 MB und 10 Seiten werden in der Expo-PWA lokal mit PDF.js gelesen. Der Worker wird same-origin im PWA-Export ausgeliefert. Textvorschläge werden editierbar übernommen, ohne automatisch zu buchen. Synthetische Foto-/PDF-/Scan-PDF-Galerieprüfung in Chromium: PASS, keine externen Requests oder Browserfehler. Gescannte PDFs werden noch nicht direkt gerastert/OCR-verarbeitet; die Oberfläche verweist auf Bildimport oder manuelle Eingabe.
- **QUALITÄT:** Gesamtregression **1132/1132 PASS**; UI-Struktur **41/41 PASS**; PWA-Paketprüfung PASS; Expo-Webexport Build `58b872508a8ab48f`; PDF.js Worker und SQLite-WASM enthalten. `git diff --check` und Diff-Secret-Scan (**0 Hochrisikotreffer**) PASS.
- **OFFEN:** npm Audit ist wegen nicht erreichbarer npm-Registry **NOT_RUN**. Safari/WebKit, echtes iPhone, native Kamera, Android-Update und Datenerhalt auf einem persönlichen Gerät bleiben **NOT_RUN**. Render-Liveprüfung, Push, PR/Merge und APK v8 folgen nach Build und Freigabe-Gates; `public-demo` bleibt unangetastet.
## Artefakte 09.12.2026 – geprüfter Teststand v8

- Android: Releasebuild erfolgreich; VersionCode 8 / VersionName `0.1.0-newtest.8`, Paket `app.haushalt.planer.test2`. Wrapper verifizierte das bestehende Testzertifikat `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`. APK `Haushaltsapp-neuer-test-v8.apk`, SHA-256 `C65EC7A9C173C5AE2C10A5914CC7E2E7BF67F547925C4F802CEF5D9CD6858022`.
- iPhone-PWA: Expo-Build `58b872508a8ab48f`; ZIP `Haushaltsapp-iPhone-PWA-local-v8.zip`, SHA-256 `518B53CD4C56B20903956EB8700DE6AA1C53D53A6CC947768ACDCAFD584EDDD2`. Installations-URL bleibt `https://haushaltsapp-expo-pwa-test.onrender.com/`; der vorhandene QR-Code zeigt weiterhin auf dieselbe URL.
- Geräteinstallation/Datenerhalt, Safari/WebKit und native Kamera: **NOT_RUN**. Noch nicht gepusht; Render-Liveprüfung steht nach dem automatischen Deploy aus. Keine Produktivaktivierung, Datenmigration oder Veränderung der `public-demo`-Quelle.
## Live-Nachweis und Integrationsstatus 09.12.2026

- Render-Deploy `dep-dccsgl4ipgvc7387t6dg` für Commit `ef49981721d04c76ca21c71a0a1a509c7ed1bb43`: **live**. HTTPS antwortet 200; tatsächliche Header: COOP `same-origin`, COEP `require-corp`, CORP `same-origin`, HSTS aktiv.
- Live-Chromium-Smoke: `crossOriginIsolated=true`, Service Worker `activated`, SQLite-WASM HTTP 200 / 641254 Bytes. Synthetische Buchung blieb nach Reload und Offline-Neustart erhalten; keine Laufzeitfehler. Keine produktiven Daten verwendet.
- PR #50 ist offen. Drei GitHub-Actions-Läufe scheiterten zweimal unmittelbar ohne Runner/Steps/Logs (`runner_id=0`, erneut `steps=null`); die Workflowtests selbst wurden dort nicht ausgeführt. Lokale vollständige Regression bleibt 1132/1132 PASS. Merge wird bis zur wieder verfügbaren CI-Ausführung nicht ausgeführt.
- npm Audit bleibt wegen nicht erreichbarer Registry NOT_RUN; unabhängige aktuelle Advisory-Abfrage meldete für `pdfjs-dist@6.5.438` keine bekannten Advisories. Reale Geräte/Safari weiterhin NOT_RUN.

## Arbeitsnachtrag 10.12.2026 – OCR, Safari und Abhängigkeitssicherheit

- **OCR-PARSER:** Beim Kassenbon „Gesamt 30.11.2026 24,90 EUR“ konnte das Datum auf derselben starken Endbetragzeile als zusätzlicher Geldbetrag gewertet werden. Der Parser entfernt jetzt erkannte Datums-Token vor der Betragsuche. Ganze Eurobeträge werden nur auf eindeutig beschrifteten Endbetragzeilen übernommen; `1.234 EUR` wird als 1234 Euro interpretiert. Ein Datum ohne Betrag bleibt mehrdeutig.
- **NACHWEISE:** `node scripts/run-full-regression.cjs` **1139/1139 PASS** (Root CJS 691, Root ESM 12, Mobile CJS 37, Mobile ESM 313, Backend 86). Dynamischer Chromium-Test der lokalen PWA: synthetisches Foto, durchsuchbares PDF und gescanntes PDF, editierbarer Entwurf, Kategorien sowie keine externen Requests oder Browserfehler. Keine iPhone-/Safari-/Kameraabnahme.
- **SAFARI:** Isolierter Playwright-WebKit-Probehost bestätigt Secure Context, `crossOriginIsolated`, IndexedDB-Schreibtransaktion und OPFS-Verfügbarkeit. SQLite-Workerzugriff über `createSyncAccessHandle()` scheitert weiterhin mit WebKit-`UnknownError`. Keine flüchtige Ersatzdatenbank aktiviert. Nächster Schritt: dauerhaften IndexedDB-SQLite-VFS-Prototyp mit Migration sowie Transaktions-, Reload-, Update- und Offline-Nachweisen isoliert prüfen.
- **AUDIT:** Aktueller Registry-Audit meldet drei moderate transitive Befunde über `react-native-svg@15.16.0` → `css-select@5.2.2` → `css-what@6.2.2`. Upstream `react-native-svg@15.16.2` behält weiterhin `css-select@^5.1.0`; bereinigtes `css-select@7` ist ESM-only und zieht einen neuen Major-Stack nach sich. Kein erzwungenes inkompatibles Override. Der App-Code importiert nur statische `Svg`/`Path`/`Circle`/`Rect`-Icons, keine dynamischen `SvgCss`/`SvgXml`-Inhalte oder nutzerkontrollierten Selektoren. Befunde bleiben bis zu einem kompatiblen Upstream-Pfad dokumentiert.
- **ANDROID:** APK v10 bleibt offen. Der vorgesehene geschützte Buildpfad ist vorhanden; lokale Windows-PowerShell-Richtlinie `Restricted` blockiert dessen Start. Keine Umgehung. Android-Update und Datenerhalt auf einem persönlichen Gerät weiterhin `NOT_RUN`.
- **GIT/RENDER:** PR #50 ist bereits gemergt mit `c070ac6664818e973125f2ea58bb4fd3f4ba3025`. Lokaler Integrationsbranch wurde fast-forward synchronisiert. Der OCR-Fix `0af387e` ist gepusht; Render-Testdeploy `dep-dcddfvlg1s2s73dhtumg` dafür ist **live**. Keine erneuten Mergeversuche.

## Arbeitsnachtrag 10.12.2026 – Journalaktualisierung und WebKit-Nachweis

- **BELEGABLAUF:** Nach dem Speichern aktualisierte die Startübersicht, das Journal blieb aber veraltet, weil dessen Ladeeffekt nicht an das Öffnen der Journalansicht gebunden war. Der Effekt lädt jetzt beim Eintritt in die Journalansicht neu. Ein lokaler Beleg lässt sich aus einem Journaleintrag öffnen; `openLocalDocument` wechselt dafür zur Dokumentvorschau. Der Browser-Ende-zu-Ende-Lauf prüft Foto → lokale OCR → editierbaren Entwurf → bestätigte Ausgabe → Journal mit genau einem Beleg → Vorschau und zusätzlich, dass die private Buchung im gemeinsamen Journal fehlt.
- **NACHWEISE:** `node scripts/run-full-regression.cjs` = **1139/1139 PASS** (Root CJS 691, Root ESM 12, Mobile CJS 37, Mobile ESM 313, Backend 86). Der Chromium-Ende-zu-Ende-Lauf besteht: synthetisches Foto, durchsuchbares PDF und gescanntes PDF, Kategorien, private/gemeinsame Trennung, keine externen Requests oder Seitenfehler; OCR-Laufzeit ca. 1,35 s. Expo-PWA-Export `543c088b5653c0ce` ist erstellt.
- **WEBKIT:** Playwright-WebKit 27.2 startet. Der tatsächliche Testhost ist secure und `crossOriginIsolated`; IndexedDB und OPFS-API sind vorhanden. Die App bleibt dennoch bei „Start nicht möglich – lokale Datenbank antwortet nicht“; eine Blob-Workerressource schlägt fehl. Dies bestätigt keinen Safari-Gerätenachweis. Expo-SQLite-Web verwendet `AccessHandlePoolVFS`; der mitgelieferte Build enthält keinen IndexedDB-VFS. Ein persistenter IndexedDB-Ansatz benötigt einen kompatiblen SQLite-WASM/VFS-Build und geprüfte Migration der vorhandenen OPFS-Daten. Keine flüchtige Ersatzdatenbank aktiviert.
- **SICHERHEIT:** npm Audit konnte den Registry-Audit-Endpunkt diesmal nicht abrufen; ein aktueller vollständiger Audit ist daher NOT_RUN. Der zuvor bestätigte moderate Befund liegt im Pfad `react-native-svg` → `css-select` → `css-what`; Upstream `css-what` 8.1.0 behebt die neuen Rekursionsfehler, aber `css-select` 7 / `css-what` 8 ist ein Major-/ESM-Stack, den die aktuelle `react-native-svg`-Abhängigkeit nicht verwendet. Kein Override oder inkompatibles Upgrade vorgenommen.
- **ANDROID:** Die korrekte Testsignatur-Release-Pipeline ist `build-android-new-test-release.ps1` (Paket `app.haushalt.planer.test2`). Die effektive PowerShell-Ausführungsrichtlinie lautet `Restricted`; die geschützte Buildpipeline lässt sich daher in dieser Sitzung nicht ausführen. Keine Richtlinienumgehung. APK v10, APK-SHA-256 und Update-Datenerhalt bleiben offen. ADB ist in PATH nicht verfügbar.
- **OFFEN:** echte iPhone-Safari/Kamera, native Android-Updateprüfung, v10, ein voll erreichbarer npm-Audit-Endpunkt und kompatible sichere Behebung der CSS-Abhängigkeiten.

## Arbeitsnachtrag 10.12.2026 - mehrseitige Scan-PDF-OCR

- **FEHLERURSACHE:** Der PDF.js-Task wurde im `finally` beendet, bevor die asynchrone Scan-OCR abgeschlossen war. Die PDF-Seiten wurden zudem vor dem Bildrendern aufgeraeumt.
- **AENDERUNG:** Bis zu zehn Scan-Seiten werden nacheinander mit demselben lokalen Tesseract-Worker verarbeitet. Seite fuer Seite wird gerendert und aus dem Speicher freigegeben; der PDF.js-Task bleibt bis zum Ende der OCR offen. OCR-Gesamttext ist auf 12.000 Zeichen begrenzt. Vorschlaege bleiben editierbar und buchungspflichtig nach Nutzerbestaetigung. Der sichtbare OCR-Status nennt aktuelle PDF-Seite, Rendern und Erkennungsfortschritt.
- **NACHWEISE:** `node scripts/run-full-regression.cjs` **1143/1143 PASS**. Gezielte PDF-Seitenpipeline **3/3 PASS**. Expo-PWA-Export `8636ca931291ddbc`. Dynamischer Chromium-Ablauf mit synthetischem zweiseitigem Scan (Händler/Datum auf Seite 1, Gesamtbetrag auf Seite 2): **PASS**, OCR 1.877 ms, Heap 29,4 MB, 0 externe Requests, 0 Browserfehler. PWA-Update-Smoke-Test nach abgeschlossenem Export **2/2 PASS**.
- **GRENZEN:** Dieser Browsernachweis ist keine Safari-/iPhone- oder native Android-Kameraabnahme. WebKit-SQLite-Persistenz, echtes iPhone, Android-Update/Datenerhalt und die drei moderaten CSS-Abhaengigkeitsbefunde bleiben offen. `npm audit` ist wegen nicht erreichbarer Registry weiterhin NOT_RUN.
- **RELEASE/GIT:** Signierte Android-Test-APK v10 liegt im Smartphone-Testordner; Paket und Zertifikat wurden verifiziert. Sie stammt aus dem unveraenderten nativen Android-Quellpfad; die aktuelle Aenderung betrifft nur Web-PDF/OCR. PR #52 wurde mit `02c3b628fb1e5a833d9fc687f99e0db9d9582a48` regulaer gemergt. Der Render-Deploy des vorigen Integrationsstands ist live; der vorliegende OCR-Fix wartet auf Commit/Push und den automatischen neuen Testdeploy.

## Merge- und Render-Nachtrag 10.12.2026

- PR #53 wurde regulär nach `main` gemergt: `a63e61069cf2f666d9f93db53e7438be1b77609e`. Der Integrationsbranch enthält den geprüften Codecommit `3e420c2db487d8a9b4e4bbe521a3f031dbbf7335`.
- Render-Deploy `dep-dcdhg27b9u1s73b5a950` ist laut Render-API **live** für Commit `3e420c2db487d8a9b4e4bbe521a3f031dbbf7335`. Ein unabhängiger HTTPS-Abruf war aus der Sandbox nicht möglich (Verbindung zum externen Host blockiert); aktuelle Response-Header und Live-Browserlaufzeit sind deshalb **NOT_VERIFIED**.
## Arbeitsnachtrag 11.12.2026 - Minimalismus, Seitenstruktur und Bild-OCR

- **APP-STRUKTUR:** Die bestehende App ordnet Finanzjournal/-auswertungen unter Finanzen, Erfassung unter Erfassen und Planung unter Planung. Mehr ist auf Organisation, Archiv und Einstellungen begrenzt. Kategorien werden als eine hierarchische, aufklappbare Liste angezeigt; Aktionen liegen an der jeweiligen Kategorie. Der Finanzbereichs-Kopf wird in Kategorien, Dokumenten und Einstellungen nicht wiederholt. Semantische Seitenueberschriften tragen die Screenreader-Rolle `header`.
- **OCR-BILDER:** Der lokale Tesseract-WASM-Lauf verarbeitete 100 unterschiedliche synthetische PNG-Kassenbons der Haendler SPAR, BILLA, HOFER, Lidl, PENNY und dm mit zehn Beleuchtungs-/Druck-/Geometrievarianten direkt ueber den Bildimport der PWA. Treffer: Haendler 100/100, Datum 100/100, Endbetrag 97/100. Drei Endbetraege waren bei Schatten bzw. verblasster Schrift falsch; die Felder bleiben editierbar und vor jeder Buchung bestaetigungspflichtig. 100 Entwuerfe, 0 Buchungen, 0 externe Requests. Kamera bleibt NOT_RUN. Rohwerte und Beispiele: `docs/ui-screenshots/receipt-ocr-image-benchmark-2026-12-10.json`.
- **OCR-ABLAUF:** Dynamischer Chromium-Ablauf fuer Foto, durchsuchbares PDF und mehrseitigen Scan-PDF besteht. Lokale Erkennung ca. 1.338 ms, Browser-JS-Heap ca. 27,6 MB; Entwurf vor Speicherung editierbar, keine externen Requests oder Browserfehler. Das ist kein iPhone-/Safari-/Kamera-Nachweis.
- **DARSTELLUNG:** Vorher-Galerie: `docs/ui-screenshots/current-complete-product-gallery-2026-12-10-before-all.html`; Nachher-Galerie: `docs/ui-screenshots/current-complete-product-gallery-2026-12-11.html`. Die 23 realen App-Routen wurden in Desktop-Hell/Dunkel und 360x780 Smartphone-Hell/Dunkel aufgenommen (92 Bilder insgesamt). Layoutguard: kein sichtbarer Text-Clipping, kein Browserdialog und kein Seitenfehler. Geprueft wurde die echte Expo-PWA mit synthetischen Testdaten, kein separater Designprototyp.
- **PRUEFUNGEN:** `node scripts/run-full-regression.cjs` = 1146/1146 PASS (Root CJS 692, Root ESM 12, Mobile CJS 37, Mobile ESM 319, Backend 86). Browser-PWA/OCR-Ende-zu-Ende PASS. Signierter Android-Releasebuild v11 erfolgreich; kurzer physischer Buildpfad `C:\HA11`, CMake 3.31.6, NDK 27.1.12297006, Gradle 9.4.1.
- **ANDROID-APK:** `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v11.apk`, Paket `app.haushalt.planer.test2`, VersionCode 11, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `3FD7E927A744E38D8E814B0A90223E4D2E875F54E526C58742FD39FED7F02054`. Update-/Datenerhalt am Android-Geraet bleibt mangels angeschlossenem Geraet NOT_RUN.
- **GERAETE-GRENZE:** 360x780-Ansichten sind Browser-Simulationen der bestehenden PWA. Native Android-Ansichten und ein echtes iPhone waren in dieser Sitzung nicht verfuegbar und bleiben NOT_RUN.
- **OFFEN:** drei moderate transitive CSS-Abhaengigkeitsbefunde ohne kompatible Upstream-Korrektur; Safari-SQLite OPFS-Workerfehler und iOS-Realgeraet/Kamera bleiben offen bzw. NOT_RUN. Keine fluechtige DB-Alternative aktiviert. Android-Update-/Datenerhalt ist mangels angeschlossenem Geraet NOT_RUN.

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

## OCR-Sicherheitsnachtrag 11.12.2026

- Drei zuvor bekannte synthetische Bild-OCR-Fehler wurden erneut in der tatsaechlichen Expo-PWA reproduziert. Haendler und Datum stimmten, die Summen waren wegen einer falsch gelesenen fuehrenden Ziffer falsch. Tesseract.js liefert die Zeilen-Konfidenz nur, wenn `blocks` als Ausgabeformat angefordert wird; zuvor war diese Information nicht verfuegbar.
- Bei den drei Fehlbildern lagen die Konfidenzen der Summenzeilen bei 86-87 %, beim sauberen Kontrollbild bei 96 %. Browser-OCR-Entwuerfe unter 90 % lassen den Betrag nun leer, kennzeichnen ihn als unsicher und verlangen manuelle Eingabe. Haendler und Datum bleiben als Vorschlaege editierbar; es wird weiterhin nichts automatisch gebucht.
- Gezielter echter PWA-Bildimport: 4 synthetische Belege; Haendler 4/4, Datum 4/4; 3 unsichere Endbetraege wurden nicht vorausgefuellt, 1 sauberer Betrag blieb vorausgefuellt; 0 falsche Betraege vorausgefuellt. Bericht: `docs/ui-screenshots/receipt-ocr-image-diagnostic-2026-12-11.json`. Parser-/Schutztests: 14/14 PASS.
- Nachtrag nach Schutzregel: `node scripts/run-full-regression.cjs` = 1150/1150 PASS; `node scripts/actual-pwa.test.cjs` und dynamischer Chromium-Foto/Text-PDF/Scan-PDF-Test PASS. Lokaler PWA-Build `f725e84af893bf51`; dynamischer OCR-Lauf 1.357 ms, 24,5 MB Heap, 0 externe Requests und 0 Browserfehler. Secret-Pattern-Scan des Diffs 0 Treffer; `git diff --check` PASS.
- Der neue 100-Faelle-Lauf wurde wegen stark erhoehter Laufzeit mit angeforderten OCR-Zeilenbloecken unterbrochen. Er wurde nicht als PASS gewertet. Der vorherige Benchmark vom 10.12. bleibt der letzte vollstaendige 100-Bild-Nachweis (Haendler 100/100, Datum 100/100, Betrag 97/100); die neue 90-%-Schutzregel ist nur in den vier gezielten Bildern dynamisch nachgewiesen. Kamera und iPhone-Safari bleiben NOT_RUN.

## Android-Release-Nachtrag 11.12.2026

- Signierter Test-Release-Build v13 wurde aus der kurzen Arbeitskopie `C:\HA11` mit dem bestehenden geschuetzten Schluessel erfolgreich erstellt. Der lange Checkout scheiterte zuvor reproduzierbar an einem CMake/Ninja-Pfad; der Kurzpfad behob das, ohne globale Umgebungs- oder Ausfuehrungsrichtlinien dauerhaft zu aendern.
- Paket `app.haushalt.planer.test2`, VersionCode 13, VersionName `0.1.0-newtest.13`; Zertifikatsfingerabdruck stimmt mit dem erwarteten Testzertifikat ueberein. SHA-256 der APK: `B9658D59527ADA5696D3135D0A621BCE0930C911536A5DFD7EADBAB8ED9FF76D`.
- Artefakt: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v13.apk`. Der Release-Build lief 14 min 46 s; Gradle/CMake-Deprecation-Warnungen bleiben vorhanden. Installation/Update und Datenerhalt auf einem echten Smartphone bleiben NOT_RUN.
- Dieses Artefakt enthaelt den lokalen OCR-Schutzcommit `9963a12`; der Commit bleibt lokal. Es wurde in diesem Arbeitsschritt nicht gepusht oder deployed.

## Aktueller UX-/OCR-Nachtrag 11.12.2026

- **OCR-Bildbenchmark:** 100 unterschiedliche synthetisch gerenderte österreichische Bons (SPAR, BILLA, HOFER, Lidl, PENNY, dm; zehn Druck-/Bildstörungen) durch den echten Expo-PWA-Upload und lokales Tesseract-WASM verarbeitet. Händler 100/100, Datum 100/100, exakter Endbetrag 97/100. Drei niedrige Summenzeilen-Konfidenzen (86–87 %) wurden leer gelassen; kein falscher Betrag vorausgefüllt, 100/100 Entwürfe bearbeitbar, keine automatische Buchung und keine externen Requests. Bericht `docs/ui-screenshots/receipt-ocr-image-benchmark-2026-12-11.json`. Kamera bleibt NOT_RUN.
- **Direkter App-Feinschliff:** Sortieren, Archivieren und Entfernen einer Kategorie sind pro Zeile zunächst eingeklappt; „Aktionen“ öffnet ausschließlich die gewählte Kategorie. Im 360×780-Nachherbild sind neun Kategorienzeilen sichtbar; in der Vorheransicht drückten der wiederholte Haushalts-/Finanzbereichskopf und eine zweite Kategorienüberschrift die eigentliche Liste bis an den unteren Bildschirmrand.
- **Visuelle Abnahme:** 23 App-Routen, jeweils Desktop Hell/Dunkel und Smartphone 360×780 Hell/Dunkel: 92 frische Aufnahmen. Dynamischer Layoutguard bestand ohne abgeschnittenen Text, horizontalen Überlauf oder außerhalb liegende sichtbare Elemente; 0 Dialoge und 0 Browser-/JavaScriptfehler. Vorher: Galerie vom 10.12., Quellcommit `c231624`; Nachher: `docs/ui-screenshots/current-complete-product-gallery-2026-12-11-final-review.html`. Das sind Browser-Viewport- und keine nativen iOS-Abnahmen.
- **Praktischer Browserfluss:** Lokale Bild-, Text-PDF- und mehrseitige Scan-PDF-OCR, editierbarer Entwurf sowie Kategorie-Anlegen/Aufklappen/Archivieren/Reaktivieren PASS; 1.332 ms OCR, 24,5 MB Heap, keine externen Requests.
- **Aktive Freigabe:** AGENTS.md, UX-Anweisung und Matrix wurden aktualisiert: geprüfte Commits, Integrations-Push, regulärer PR-Merge nach `main`, automatische Render-Test-PWA-Bereitstellung und signierte Android-Test-APKs sind innerhalb der erteilten Grenzen erlaubt. Keine Produktivmigration oder -bereitstellung, keine Löschung, Kosten oder Sicherheitsumgehung.
- **Offen:** WebKit-SQLite/OPFS bleibt wegen `createSyncAccessHandle`-NotSupportedError ohne persistente Ersatzmigration ungelöst; echtes iPhone-Safari NOT_RUN. Drei moderate `css-what`-Advisories bleiben im installierten Pfad, da ein Fix 8.1.0 einen nicht kompatiblen Major-/ESM-Wechsel der derzeitigen `css-select`-Kette erfordert. Die App reicht keine Nutzereingaben an diese Selector-/SVG-XML-Funktionen weiter; Befund bleibt als Abhängigkeit offen.
- **APK v14:** Der geänderte native App-Code wurde signiert neu gebaut. Paket `app.haushalt.planer.test2`, VersionCode 14, VersionName `0.1.0-newtest.14`, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`. APK-SHA-256 `D2B6AE25837EA5F792B07564ECCC4E8689917514911426EF4EB5AB5E16B66768`; Artefakt `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v14.apk`. Build 6 min 21 s. Geräteinstallation und Datenerhalt bleiben NOT_RUN.
- **PWA:** Expo-Webexport nach UI-Änderung erfolgreich, Build-ID `81d91c1df89e2c34`; Browsergalerie mit dem exportierten Build 92/92 PASS.

## Fortsetzung am synchronisierten Stand 11.12.2026

- **AUSGANGSSTAND:** Arbeitskopie sauber auf `integration/complete-haushaltsapp-consolidation`, Commit `545bc924d617e2be770c22271d495bbcbfa95585`.
- **ANDROID-TESTSIGNATUR:** Vorgesehener geschützter Store `%LOCALAPPDATA%\Haushaltsapp\TestSigning\new-test-release`, Kurzcheckout `C:\HA11`, dokumentierter Smartphone-Testordner und Windows Credential Manager wurden nur auf Vorhandensein geprüft. Der bisherige Release-Keystore, DPAPI-Sicherungen und passende Credential-Einträge sind auf diesem Computer nicht vorhanden. Kein Keystore initialisiert oder ersetzt. APK v14 bleibt deshalb das letzte signierte Artefakt; es wurde keine neue APK gebaut.
- **SAFARI/SQLITE:** Expo SQLite 58.0.18 erzeugt für Web weiter `AccessHandlePoolVFS` als persistentes VFS und bietet keinen unterstützten IndexedDB-Schalter. Ein in dieser Umgebung gestarteter Playwright-WebKit-Probeversuch konnte nicht ausgeführt werden, da das passende WebKit-Browserbinary lokal fehlt. Damit liegt in dieser Runde kein neuer WebKit- oder iPhone-Nachweis vor. Kein VFS-Wechsel und keine Datenbank geöffnet oder migriert.
- **ABHÄNGIGKEITEN:** Installierter Pfad bleibt `react-native-svg@15.16.0 → css-select@5.2.2 → css-what@6.2.2`. Die drei moderaten GitHub-Advisories GHSA-2xp8-p559-r942, GHSA-9j36-46c5-8qff und GHSA-4x64-245j-54h4 sind für Version 6.2.2 relevant; upstream ist 8.1.0 als Fix markiert. `npm` läuft hier mit `offline=true`; lokales `npm audit` ohne Treffer ist daher kein vollständiger Registry-Audit. Kein Override oder Major-Upgrade vorgenommen.
- **NÄCHSTE SICHERE SCHRITTE:** Safari-Fix nur mit kompatiblem persistentem VFS plus Kopier-/Integritäts-/Crash-/Mehrtab-/Offline-Migrationsnachweisen aktivieren. Für CSS-Fixes ist ein erreichbarer Registry-Audit-Endpunkt und ein bundler-/native-geprüfter kompatibler Upstreampfad nötig. Signierte Updates wieder aufnehmen, sobald der bestehende geschützte Schlüssel samt lokalem Credential-Store verfügbar ist; keinen Ersatzschlüssel erzeugen.
- **GIT/RENDER:** PR #62 regulär nach `main` gemergt (`074ea072ba5bd87464c3e1d86c7a3524f3d661b0`); PR #63 aktualisiert die Statusnotiz. Render-Testdienst `haushaltsapp-expo-pwa-test` meldet Deploy `dep-dce1c50u01pc73bqplkg` für Integrationscommit `c7c3fb6e58562260c10c593742658c882c2498db` als **live**. Praktischer Edge-Live-Smoke im isolierten Browserprofil: HTTP 200, Datenbankstart und Navigation zu „Erfassen“ und „Finanzen“ PASS, `crossOriginIsolated=true`, 0 Browserfehler, 0 fehlgeschlagene Requests. Testprofil flüchtig; keine Nutzer-/Serverdaten verändert.

## Entwicklungsstand und Windows-Umgebung 11.12.2026

- **GITHUB-SYNC:** Verifiziertes Repository `cstaudy/Haushaltsapp`; `main` und der Integrationsbranch `integration/complete-haushaltsapp-consolidation` stehen auf `87a896c8b1d7c031237d7c75b2406298f3906d71` (PR #59 enthalten). Die lokale Arbeitskopie liegt unter `C:\Users\victo\Desktop\GitHub\Haushaltsapp`; der Integrationsbranch folgt `origin/integration/complete-haushaltsapp-consolidation`. VS Code wurde in diesem Ordner geöffnet.
- **LOKALE PRÜFUNGEN:** Abhängigkeiten aus den vorhandenen Locks installiert; Expo-Webexport und Android-Prebuild erfolgreich. Die erneute Gesamtregression besteht mit **1150/1150** (Root CJS 694, Root ESM 12, Mobile CJS 37, Mobile ESM 321, Backend 86).
- **WINDOWS-KORREKTUREN:** Der Android-Signierplugin-Test deckt jetzt die zusätzliche Expo-Debug-Signierzuweisung im Release-Block ab. Der Plugin entfernt die redundante Zuweisung, damit geschützte Test-Releases das vorgesehene Testzertifikat behalten. Der Noble-ESM-Integritätstest normalisiert nur Textzeilenenden vor dem Byte-/Hashvergleich und besteht damit auch bei Windows-CRLF-Checkout.
- **ANDROID-UMGEBUNG:** Benutzer-SDK unter `%LOCALAPPDATA%\Android\Sdk`, ADB Platform-Tools 37.0.3 vorhanden; Node 24.22.2, npm 11.19.1 und JDK 17.0.10.7. Android-Plattform 37.0, Build-Tools 37.0.0, NDK 27.1.12297006 und CMake 3.31.6 sind installiert. Gradle 9.4.1 Debug-Build über den dokumentierten Kurzpfad mit allen vier ABIs bestanden. Debug-APK `mobile/android/app/build/outputs/apk/debug/app-debug.apk`, SHA-256 `270AF38BABF778B73231AA6D4BE3B527E20BFE4D4E08CF9B804818CD0890B650`; 201.776.078 Byte, Paket `app.haushalt.planer.test`, VersionCode 1. Kein Gerät per ADB verbunden; Installation/Datenerhalt am Gerät bleibt NOT_RUN. Android Studio verlangt Adminrechte und wurde nicht installiert.
- **ARBEITSBAUM:** Diff-Check bestanden; Secret-Pattern-Scan des Diffs: 0 Treffer. Commit `555abb87` wurde auf den Integrationsbranch gepusht und PR #60 regulär mit Merge-Commit `e5eeee22ee733baf29f172de9fce40a272770c55` nach `main` gemergt. `main` und Integrationsbranch sind fast-forward-synchronisiert. Die bestehende Render-Test-PWA ist für Merge-Commit `e5eeee22` über Deploy `dep-dce11lbtqb8s739s6ji0` **live**. Drei moderate CSS-Advisories bleiben unverändert offen.
## Aktueller Arbeitsnachtrag 11.12.2026 – Restore-Synchronisierungssperre

- Restore setzt vor Queue-Import und Haushaltstabellen eine dauerhafte, kontogebundene SQLite-Sperre mit Backupkennung. Offline-Replay, Receipt-Abgleich, manuelle Queueänderungen und Backup-Export bleiben bis zum erfolgreichen Haushaltstabellen-/Datei-Commit angehalten. Abbruch lässt die Sperre bestehen; Wiederholung derselben Sicherung kann fortsetzen; eine andere Sicherung kann eine aktive Sperre nicht ersetzen.
- Verifikation: fokussierte Backup-/Controller-/Queue-Tests **48/48 PASS**; vollständige Regression **1166/1166 PASS**; PWA-Build `4ed52e8aa43913cf`; praktische Chromium-Prüfung PASS (Bild, Text-PDF, Scan-PDF, Reload-Persistenz, editierbare Erfassung und hierarchische Kategorien; 0 externe Requests, 0 Browserfehler).
- Echte iPhone-/Safari-Prüfung, Cross-Device-Cloud-Restore und die sichere Einführung eines alternativen Safari-VFS bleiben offen. Kein SQLite-Bestand wurde migriert, kein Schlüssel ersetzt und kein Produktivpfad aktiviert.
- PR #71 regulär gemergt: `1bb97f0a3d27c2d682bca4ef45389d9b6dc39f91`; `main` und Integration synchron. Bestehende Render-Test-PWA: Deploy `dep-dce3unirblcs73a7ieig` für diesen Merge-Commit **live**, HTTPS-Smoke HTTP 200.

## Safari-/SQLite-Fortsetzung 11.12.2026

- **Implementierung:** Der asynchrone Expo-SQLite-Webvertrag ist über `mobile/src/indexedDbExpoSqlite.mjs` an den persistenten sql.js/IndexedDB-Adapter angebunden. `database.js` und die getrennte ausstehende Sync-Queue verwenden ihn nur im ausdrücklichen synthetischen WebKit-Testmodus. Die normale Datenbankauswahl bleibt unverändert.
- **Dokumente:** WebKit serialisiert Dateiauswahl-`File`/`Blob`-Objekte nicht zuverlässig in IndexedDB. Neue Dokumente werden als geprüfte ArrayBuffer-Bytes geschrieben; `getWebDocument` liest weiterhin ältere `blob`-Einträge. Dokumentgröße, MIME-/Dateisignatur, SHA-256 und Datenbankmetadaten bleiben geprüft.
- **Datenerhalt:** `preserveExpoSqliteInSafariIndexedDb` exportiert eine bereits geöffnete Expo-SQLite-Verbindung, verweigert ein nichtleeres Ziel, prüft SHA-256, `integrity_check` und `foreign_key_check`, speichert das unveränderte Quellabbild als Rücksicherung und erkennt identische Wiederholungen. Die synthetische Haushaltskopie wurde in WebKit und Chromium geprüft; Quelle, Buchungen, Kategorien, Konto und Dokumentbytes blieben erhalten. Fehlerhafte Migration ließ das Ziel unverändert.
- **Nachweise:** Adapter-/Migrationslauf PASS in WebKit und Chromium: Rollback, parallele Tabs, Offlinezugriff, Integritäts-/Korruptionsprüfung, Migration/Backup/Wiederholung und Neustart; zusätzlich Buchungen, Haupt-/Unterkategorien, Konten und Belegdaten. Vollregression **1166/1166 PASS**. Expo-PWA-Build `ff3558ef1202aabb`. Vollständige App-Praxisläufe in WebKit (OCR 841 ms) und Chromium (OCR 1814 ms): bestehendes Beispielkonto nach Reload, Buchung mit Beleg, lokale Vorschau dekodiert, Bild-/Text-PDF-/Scan-PDF-Erkennung, bestätigungspflichtiger Händler-Kategorievorschlag und hierarchische Kategorien; 0 externe Requests, 0 Seitenfehler.
- **Abhängigkeitssicherheit:** Mobile `npm audit --json` und `--omit=dev` jeweils 0 Vulnerabilities; Registryzugriff gelang. `npm ls react-native-svg css-select css-what --all` enthält keine Treffer. Keine Overrides hinzugefügt.
- **Bewusste Integrationsgrenze:** Der Testadapter ist noch kein produktiver Safari-Wechsel. Der Safari-OPFS-Worker scheitert vor dem Öffnen/Serialisieren der vorhandenen Expo-Datenbank (`createSyncAccessHandle` wird vom WebKit-Testport nicht unterstützt). Der sichere Kopierpfad ist gegen ein separat serialisiertes synthetisches App-Abbild geprüft, aber der reale vorhandene OPFS-Bestand kann in diesem Browser nicht verlustfrei ausgelesen werden. Daher kein automatischer Wechsel und keine echte Safari-/iPhone-Abnahme; iPhone Safari bleibt **NOT_RUN**.
- **Git/Hosting:** Dieses geprüfte Arbeitspaket ist lokal dokumentiert; Commit, Push, PR-Merge und Aktualisierung der bestehenden Render-Test-PWA stehen für den Abschluss nach Diff-/Secret-Prüfung aus. Kein Produktionspfad, keine Datenlöschung oder Produktionsmigration.

## Promotion-Nachtrag 11.12.2026

- Commit `e8b48008a68996585305d7baa214771c12c0acfa` regulär auf den Integrationsbranch gepusht; PR #73 regulär mit Merge-Commit `f510049b2a80626130813b9c0648df91ecc7d9ac` nach `main` gemergt und Integration per Fast-Forward synchronisiert.
- Die automatische Render-Testbereitstellung ist noch zu verifizieren. Der Render-Connector meldet kein ausgewähltes Workspace; verfügbar ist „My Workspace“ (`tea-da5cvhgu01pc73eqrbe0`). Kein Produktionspfad, keine Datenlöschung oder Produktionsmigration.

## Arbeitsnachtrag 12.12.2026 – Safari-Adapter und native Exportkorrektur

- Aktueller Remote-Integrationsstand `0f0225d` enthält den persistenten, transaktionssicheren IndexedDB-SQLite-Testadapter. Er wurde lokal erneut in Playwright WebKit und Chromium geprüft: beide Browser bestehen Adapterinitialisierung, Rollback, serialisierte Mehrtab-Schreibzugriffe, Integritäts-/Prüfsummenprüfung, Korruptionserkennung, synthetische Migration mit unveränderter Quellkopie, Fehlerfall, Offline-Neustart und Dokumentbytes. Die vollständige synthetische Appbedienung in WebKit besteht ebenfalls: Belegbild, Text-/Scan-PDF, Buchungsentwurf, Bestätigung, Händler-Kategorievorschlag und hierarchische Kategorien; null externe Requests/Browserfehler.
- Dabei wurde ein echter iOS-Exportfehler behoben: Die Safari-Testbrücke importierte `sql.js` auch im nativen Bundle, wodurch `node:fs` nicht auflösbar war. Die Implementierung liegt jetzt in `.web.js`, Native erhält nur einen Test-Stub; beide Appmodule verwenden Metro-Plattformauflösung. Zwei Guard-Tests sichern das ab.
- Expo- und abhängige Pakete auf SDK-Patchstände aktualisiert: Expo 58.1.5, expo-file-system 58.0.18, expo-sharing 58.0.25, expo-sqlite 58.0.20. `expo install --check` PASS, Produktions-Audit 0 Befunde. PWA-, iOS- und Android-JavaScript-Exporte PASS. Regression nach Plattformguard **1168/1168 PASS**.
- PWA-Build-ID nach der Plattformtrennung `da43c20c801c898d`. Der Browserablauf läuft mit isoliertem synthetischem IndexedDB-Testbackend. Das ist keine echte iPhone-Safari-Geräteabnahme und keine Migration der bestehenden OPFS-Datenbank. Echter iPhone-Test/Bestandsdatenmigration bleibt NOT_RUN; kein automatischer Backendwechsel aktiviert.

## Android-Abschluss 12.12.2026 – Release v16

- Android-Release aus dem geprüften Quellstand `be97fd6` mit dem bestehenden geschützten Testsignaturschlüssel erfolgreich erstellt. Paket `app.haushalt.planer.test2`, VersionCode 16, VersionName `0.1.0-newtest.16`; Zertifikatsfingerabdruck `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`.
- APK-SHA-256 `489B3CE77D35BF41BDB8B5B36921418134B316B309E64E91BBCF6D5482265B0A`; Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v16.apk`. Paket, Version und Signatur durch das vorhandene Release-Prüfskript verifiziert.
- Der Build war im langen temporären Worktree wegen Ninja-Pfadlänge fehlgeschlagen; gleicher autorisierter Build auf `C:\HA16` lief erfolgreich. Nur erwartete Gradle-/CMake-Deprecation-Warnungen. Installation auf realem Gerät und Datenerhalt im Upgrade bleiben NOT_RUN.

## Safari-OPFS-Migrationsfortsetzung 27.12.2026

- **Implementiert, noch nicht aktiviert:** Der Web-Testadapter kann eine geschlossene Expo-SQLite-OPFS-Datei über den validierten OPFS-Header-/SQLite-Byte-Leser in das transaktionssichere IndexedDB-Ziel übernehmen. Er prüft `user_version`, SHA-256, SQLite-Integrität und Fremdschlüssel; Ziel und bytegenaue Quellsicherung werden gemeinsam persistiert. Eine identische Wiederholung ist idempotent, ein vorhandenes abweichendes Ziel wird abgewiesen. Die Expo-OPFS-Quelldatei wird nicht verändert oder entfernt.
- **Browsernachweis:** Synthetische Expo-OPFS-Dateihülle plus SQLite-WASM-Daten wurden in Playwright WebKit und Chromium geprüft. Beide bestehen Import, Schemaänderung, Datenprüfung, exakte Sicherung, Wiederholung und fail-closed-Abweisung bei nicht bestätigtem Quellverschluss. Gezielte Tests 5/5 PASS; `scripts/verify-indexeddb-sqlite-adapter.cjs` PASS. Das beweist keinen Zugriff auf eine reale iPhone-Safari-OPFS-Datei.
- **Sicherheitsgrenze:** `sourceClosed` ist eine Aufruferbestätigung und kein vom Browser erzwungener exklusiver OPFS-Lock. Der Baustein wird weiterhin nicht im normalen Appstart aufgerufen; kein existierender Datenbestand wurde geöffnet oder migriert. Vor Aktivierung sind reale Safari-/iPhone-Prüfung, belastbarer Quieszenznachweis und Abbruch-/Neustart-/Datenvergleich erforderlich. iPhone-Safari und reale Bestandsmigration bleiben **NOT_RUN**.
- **Abschlussgates dieses Pakets:** `node scripts/run-full-regression.cjs` **1190/1190 PASS**; `node --test mobile/src/indexedDbExpoSqlite.test.mjs scripts/native-sqlite-platform-resolution.test.cjs` **5/5 PASS**; `node scripts/verify-indexeddb-sqlite-adapter.cjs` PASS in WebKit und Chromium; `npm.cmd --prefix mobile run pwa:build` PASS (Build-ID `cffe1d4079da02ce`); `git diff --check` PASS. Android-/iPhone-Gerätetests wurden nicht ausgeführt.
- **Promotion:** PR #80 regulär gemergt als `53d6d3b31503f682432d9e119676c115b05bb7ef`; Integration und `main` synchronisiert. Render-Deploy `dep-dcol0aom7kps739jkr10` für Implementierungscommit `4eb29d58986f4432eb68ddc72f0c2565dc11108e` ist live. HTTPS-HEAD-Smoke: HTTP 200, COOP `same-origin`, COEP `require-corp`, CORP `same-origin`.
- **Abhängigkeiten:** aktuelle `npm audit --json`-Läufe für `mobile` und `backend` jeweils 0 Findings; `npm ls react-native-svg css-select css-what --all` im Mobile-Projekt leer. Die historischen Advisory-Berichte betreffen nicht den derzeit installierten Mobile-Abhängigkeitsbaum.
- **Android-Testartefakt:** signierte APK v27 aus dem synchronisierten Stand `ad06144afe4579983fecd8d2bdd488859c759eb3` erstellt und unabhängig geprüft. Paket `app.haushalt.planer.test2`, VersionCode 27, VersionName `0.1.0-newtest.27`, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `2E4A6B3E3514C80C4EF8ABB9627E9970ABC03C29C7A9FA9C4CC13F95A2172FD2`. Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v27.apk`. Echter Installations-/Update-/Datenerhaltstest mangels verbundenem Gerät **NOT_RUN**.

## Arbeitsnachtrag 27.12.2026 – verständlicher Start und stabile Finanzbereichswahl

- Die echte Expo-Startseite erklärt jetzt knapp den Zweck der App, den Ablauf „Beleg aufnehmen → Angaben prüfen → Buchung bestätigen“ und die private Grundeinstellung. Direkte Aktionen führen zu „Buchung erfassen“ und „Finanzen ansehen“.
- Die Auswahl „Privat/Gemeinsam“ ändert jetzt nur den Finanzkontext und lässt die aktuelle Seite geöffnet. Die Haushaltsverwaltung bleibt eine eigene, ausdrücklich beschriftete Funktion. Tests decken den Wechsel auf Start, Finanzen und Buchungsjournal ab.
- Vollständige lokale Regression: **1191/1191 PASS**. Expo-Webexport/PWA-Build: **PASS**. Galerie der echten Expo-PWA: **52 synthetische Screenshots**, 0 Dialoge, 0 Browserfehler; Start wurde zusätzlich bei 390×844 geprüft. Galerie: `docs/ui-screenshots/current-complete-product-gallery-2026-12-27.html`.
- QR-Einladung ist noch nicht implementiert. Der geschlossene Pilot erlaubt persönliche, kontogebundene E-Mail-Einladungen; QR-Code-Tokens sind dort ausdrücklich deaktiviert. Die Entwicklungs-API gibt für Code-Einladungen einen Bearer-Token zurück und ist keine sichere Grundlage für ein freigegebenes QR-Verfahren. Daher werden private Daten nicht durch einen ungebundenen QR-Link freigegeben.
- Android-OCR läuft lokal; die Web-OCR ist lokal vorgesehen. Eine tatsächliche Safari/iPhone-Abnahme und ein vollständiger OCR-Lauf auf einem iPhone sind **NOT_RUN**. Der erfolgreiche Edge-Galerielauf ist kein iPhone-Nachweis.
- Android-Testbuild aus demselben lokalen Quellstand: signierte APK **v28**, Paket `app.haushalt.planer.test2`, VersionCode **28**. Zertifikat und Release-Signatur wurden durch `verify-android-release-apk.cjs` geprüft. Datei: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v28.apk`; SHA-256 `71888ED138A06334C0FE0E257ADA494753D861E6DA806D0E183ADAF0FD1EDF1C`. Kein angeschlossenes Gerät für Update-/Datenerhaltstest.

## Arbeitsnachtrag 28.12.2026 – Finanznavigation weiter vereinfacht

- Start zeigt keine doppelte Haushalts- oder Finanzbereichsauswahl mehr. Der aktive Überblick ist mit „Privat“ oder „Gemeinsam“ beschriftet; der Bereich wird zentral unter „Finanzen“ gewechselt. Die Verwaltungskachel heißt „Haushalt verwalten“ und ist von der Bereichsauswahl getrennt.
- Regression nach der Änderung: **1191/1191 PASS**. Expo-PWA-Export: **PASS**, Build-ID `46281b04d61a80fb`. Tatsächliche Galerie erneut **52 Screenshots**, null Dialoge, null Browserfehler. Galerie-Skripte und ihre Strukturtests wurden auf die aktuelle Navigation angepasst.
- Aktuelle signierte Android-Test-APK: **v29**, Paket `app.haushalt.planer.test2`, VersionCode **29**, RSA-3072-Testzertifikat geprüft. Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v29.apk`; SHA-256 `9163DE1FCF15D568A7389F334AAF9885FE0DA937870667AC50310D649180F458`. Geräteeinbau/Update-Datenerhalt bleibt NOT_RUN.
- Noch offen: sichere QR-Einladung, echte iPhone-/Safari-Prüfung sowie tatsächliche iPhone-OCR. Die Änderungen sind lokal und noch nicht auf Render bereitgestellt.

## Bereitstellungsnachtrag 28.12.2026 – PR #83 und Live-PWA

- PR #83 wurde regulär nach `main` gemergt. Merge-Commit: `54766aada3645c222f510f307bd55bb9876889f8`.
- Render-Testdeployment `dep-dcp6fh29lscs73dp3jlg` für `d286e2cb20488d63063288a10a51f66a0168715d` ist **live**.
- Live-Expo-PWA-Prüfung: `crossOriginIsolated=true`, SQLite-WASM HTTP 200 / 641254 Bytes, Service Worker aktiv. Synthetische Buchung über Reload erhalten und Offline-Start bestanden; keine Browserfehler. Dieser Chromium-Nachweis bestätigt kein Safari-Verhalten.
- Die Merge-/Deploy-Information ersetzt die vorherige Notiz „lokal und noch nicht veröffentlicht“ für den Navigationsteil. QR-Einladungen und iPhone/Safari-OCR bleiben offen.

## Arbeitsnachtrag 28.12.2026 – Duplikate entfernt

- Start führt nicht mehr mit eigenen „Buchung erfassen“-/„Finanzen ansehen“-Knöpfen zu Funktionen, die bereits in der Hauptnavigation stehen. Die zusätzliche „Erfassen“-Taste aus dem Start-Dashboard wurde entfernt; Erfassen ist dort einmal über die Hauptnavigation erreichbar.
- Doppelte Demo-Aktion entfernt. Ein veralteter, nach dem neuen Start ohnehin unerreichbarer Monatsübersichtsblock wurde aus `App.js` entfernt.
- Die Kurzanleitung ist auf drei Schritte gekürzt: Erfassen, Prüfen, Bestätigen. Sie enthält keine doppelten Navigationslinks mehr.
- Regression **1192/1192 PASS**; Expo-Webexport **PASS**, Build-ID `837e72d6a66c07a3`; echte PWA-Galerie **52/52 Screenshots**, null Dialoge, null Browserfehler. Start-Screenshot bei 390×844: `docs/ui-screenshots/product-app-complete-2026-12-28-overview-light-390x844.png`.
- Signierte Android-Test-APK v30: Paket `app.haushalt.planer.test2`, VersionCode 30, RSA-3072-Testzertifikat geprüft. Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v30.apk`; SHA-256 `5BD47B57097A35DBA6C986DD5403E29CB983039AF606CD1DC3DDB716478B1E28`. Update-/Datenerhaltstest auf Gerät bleibt NOT_RUN.
- QR-Einladung und echte iPhone/Safari-Prüfung bleiben offen.

## Aktueller Arbeitsnachtrag 28.12.2026 – WebKit-Händlerfluss und KV-Quellenumfang

- WebKit fand, dass eine sichtbar ausgewählte Händlerbezeichnung beim bestätigten Speichern nicht in `entries.merchant_id` landete. `saveEntry` löst jetzt vor dem Commit den passenden lokalen Händler aus dem bestätigten Eingabefeld auf. Kontogebundene Ausgaben speichern die bestätigte Händler-/Kategorieempfehlung zusätzlich transaktional und getrennt nach owner und Finanzbereich.
- `node scripts/run-full-regression.cjs`: **1211/1211 PASS**. Vollständiger synthetischer Ablauf in Playwright WebKit und Chromium **PASS**: persistente SQLite-Daten nach Reload, Bild/Text-PDF/Scan-PDF, lokale OCR, bearbeitbarer Entwurf, wiederverwendeter Händlervorschlag, Kategorienhierarchie, LohnCheck-Vollbackup und bestätigungspflichtiger privater Nettoentwurf. WebKit OCR 792 ms; Chromium 1042 ms / ca. 37,3 MB gemeldeter Browserheap. Beide: 0 externe Requests, 0 Browserfehler.
- Expo-PWA neu exportiert: Build-ID `de7633229e29f1af`. Der Browserexport ist geprüft; dieser lokale Stand wurde noch nicht live bereitgestellt.
- WKO-Metallgewerbe-Arbeiter:innen 2027: Mindestlöhne T/1–7 und die enthaltenen Nacht-/Schichtwerte gegen die offizielle [WKO-Tabelle](https://www.wko.at/kollektivvertrag/lohnordnung-metallgewerbe-arbeiter-2027) geprüft. Das ist keine Prüfung einer individuellen Einstufung. Der Katalog deckt weiterhin nur drei Metall-Arbeiter:innen-Familien und deren hinterlegte Zeiträume ab; Metall-Angestellte, Handel und weitere KVs fehlen. Fachabnahme aller Referenzen bleibt offen.
- **NOT_RUN:** physischer Android-Installations-/Upgrade-/Datenerhaltstest (ADB meldet keine Geräte), iPhone/Safari-Gerätetest und sichere Migration eines echten Safari-OPFS-Bestands.
- Änderungen sind lokal auf `work/ocr-resilience-browser-persistence-2026-12-27`. Kein Commit, Push, Merge oder Render-Deploy; ein vorgeschriebener Secret-Scanner ist in dieser Umgebung nicht verfügbar.
- **Android v35:** Signierte Release-APK für `app.haushalt.planer.test2`, VersionCode 35 / `0.1.0-newtest.35`, RSA-3072/V2. Zertifikat SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`. APK SHA-256 `A6CF1667B1424B60F34C0FA92935629639DECC9442A9F70E2C858FD7DF4BECAB`; Ablage `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v35.apk`. Protected build and independent package/version/certificate verification **PASS**. Device install/update/data-retention test **NOT_RUN** (no ADB device connected).
- **Abhängigkeiten:** Backend `npm audit --omit=dev --audit-level=moderate`: **0 vulnerabilities**. Mobile: **0 moderate/high**, 1 **low** (`node-forge@1.4.5` transitiv über `expo` → `@expo/cli`), registry zeigt kompatiblen Fix `1.5.0`; Fix wurde in diesem Arbeitspaket nicht eingespielt. Keine Paket-/Lockfileänderung.

## Arbeitsnachtrag 28.12.2026 – Node-22-Gates und Expo-CLI-Audit

- `node scripts/run-full-regression.cjs` unter Node **22.24.0**: **1211/1211 PASS** (Root CJS 705, Root ESM 12, Mobile CJS 39, Desktop CJS 4, Mobile ESM 342, LohnCheck 23, Backend 86).
- Mobile-Workflow lokal nachgestellt: drei JavaScript-Syntaxprüfungen PASS, `node --test mobile/tests/*.test.cjs` **39/39 PASS**. Expo `install --check` PASS; iOS-, Android- und Web-JavaScript-Export PASS. `npm run pwa:build` PASS, Build-ID `d3ec32464b9dec69`.
- Backend-Workflow unter Node 22: Syntaxprüfungen PASS, **80/80 PASS**. Project-quality-PWA-Workflow: Render-Verzeichnisse/PWA-Shell PASS, **167/167 PASS**. Keine zusätzlichen GitHub-Retries.
- Transitives `node-forge` im Expo-CLI-Zweig von 1.4.5 auf semver-kompatibles 1.5.0 im Lockfile aktualisiert; frische `npm ci` bestätigt 1.5.0 und `npm audit --audit-level=low` meldet **0 vulnerabilities**. Keine Laufzeit-API-Änderung an der App. Android-Neubuild für reine CLI-Abhängigkeit nicht erforderlich.
- PR #93, Revision `c6d7d3f77f9cb0cf1b8fe727a2e16762fae6ae6d`: GitHub meldet vier relevante Jobs `failure`. Für abgeschlossene Jobs liefert die API `steps: null`, `logs_url: null`; der Logabruf gibt 404 zurück und Diagnostik enthält keine Jobannotation. Damit ist der Fehlergrund **nicht feststellbar**; lokaler Node-22-Gleichwertlauf besteht, doch der GitHub-Status ist nicht bestanden und wurde nicht umgangen.
- Render-Deployment für den bisher gepushten Commit `c6d7d3f7` war live und separat geprüft. Der neue Lockfile-Commit steht noch aus; bis zu Push/Deployment ist er nicht Bestandteil des Live-Standes. Reale iPhone/Safari- und Geräteinstallation bleiben **NOT_RUN**.

## Ergänzung 28.12.2026 – Secret-Scan-Gate erfüllt

- Gitleaks v8.30.1 aus dem offiziellen GitHub-Release heruntergeladen; veröffentlichte SHA-256-Prüfsumme verifiziert. Scan des gestagten Diffs: 0 Leaks (ca. 93,6 KB). Die früher im selben Nachtrag genannte fehlende Scanner-CLI ist damit erledigt.
- Veröffentlichung bleibt bis zur sicheren Synchronisierung mit dem Integrationsbranch und regulärer PR-Prüfung offen. Es wurde kein Force-Push ausgeführt.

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

## Arbeitsnachtrag 30.12.2026 – lokale Bankdokument-OCR und Livebereitstellung

- Commit `0c94d576b1a6ec8fa836c1cd3d816557d6272cc7` wurde auf `integration/complete-haushaltsapp-consolidation` gepusht. Render-Testdeployment `dep-dcqmv8s9v7es73e1ck10` ist **live**.
- Live-Smoke `node scripts/verify-live-expo-pwa.cjs`: HTTP/WASM **PASS**, cross-origin isolation **PASS**, Service Worker aktiviert, synthetische Buchung nach Reload erhalten, Offline-Start **PASS**, keine Browserfehler.
- LohnCheck-Webimport akzeptiert PDF/JPG/PNG. Text-PDF wird lokal gelesen; Bild- und Scan-PDF-OCR nutzen die lokal gebündelte deutsche Tesseract-WASM-Engine. Browser-E2E in Chromium und WebKit bestanden; externe Requests **0**. Der Entwurf bleibt editierbar und muss vor dem Vergleich bestätigt werden; es wird keine Finanzbuchung erzeugt.
- Gesamtregression **1229/1229 PASS**, Zieltests **8/8 PASS**, PWA-Export und iOS-/Android-JavaScript-Exports **PASS**, Gitleaks und `git diff --check` **PASS**.
- Signierte Android-Test-APK v55: Paket `app.haushalt.planer.test2`, VersionCode 55, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `17A2AD6E1A3E61C0B0DD6B140F089E62F971C83BEB35E5ECDF2C3987E4971FB9`; [haushaltsapp-test-v55.apk](C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v55.apk).
- Echte iPhone-Safari- und physische Android-Installation/Update-/Datenerhaltstests bleiben **NOT_RUN**. Die synthetische OCR-Prüfung ist kein Genauigkeitswert für echte Bankdokumente.

## Arbeitsnachtrag 31.12.2026 – CSV-Kontoauszug und Tresor-Retry

- LohnCheck nimmt lokal semikolon- oder tabulatorgetrennte CSV-Kontoauszüge bis 400 KB an. Erkannte Header umfassen Buchungsdatum/Buchungstag/Valutadatum/Wertstellung und Betrag oder Haben/Soll. Uneindeutige Zeilen werden als Hinweise ausgegeben; es wird nichts automatisch gebucht.
- Zufällige Dokument-ID-Kollisionen im privaten Tresor werden jetzt bis zu viermal sicher erneut versucht; Unit-Test deckt die Kollision ab. Gesamtregression **1234/1234 PASS**.
- WebKit-End-to-End mit IndexedDB-Testadapter: drei CSV-Importe hintereinander, verschlüsselte Originale und keine Buchung **PASS**; externe Requests 0, Browserfehler 0. Das ist kein Nachweis für das produktive Expo-SQLite-WASM-Backend.
- Chromium mit Expo-SQLite-WASM: CSV-Parsing gelingt, aber der verschlüsselte Originalimport endet bei wiederholter Archivierung mit `OperationError` (**BLOCKED**). Chromium mit IndexedDB-Testadapter besteht denselben Ablauf. Ursache im Expo-SQLite-WASM-/AES-Archivpfad noch offen; daher kein Push oder Render-Deploy dieses Änderungspakets.
- Expo-Webexport/PWA-Paketprüfung und iOS-/Android-JS-Exporte **PASS**. Signierte Android-APK v56 unabhängig geprüft: Paket `app.haushalt.planer.test2`, VersionCode 56, RSA-3072/V2, Zertifikat `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, SHA-256 `9B67C9C3CDC0E3856A0A5BED0153A71AF2A37B39F3B27AC8CF3964692E8E11B7`; Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v56.apk`.
- iPhone-Safari, physische Android-Installation/Update und Datenerhalt bleiben **NOT_RUN**. APK-Build-Warnungen zu CMake/Gradle-Deprecations bleiben offen.
