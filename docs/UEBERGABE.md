# Projektübergabe – immer aktuell halten
## Übergabeergänzung 31.12.2026 – geschützter Android-Build v63 und Diagnose-Redaktion

- PR #94 (`db38fef3`) behebt die Expo-Template-Überschreibung, die zuvor den geschützten Release-Signierer durch den Debug-Signierer ersetzt hatte. PR #95 (`491d8470`) erhält beim Entfernen dieser Vorlage die Zeilentrennung der folgenden Gradle-Release-Einstellungen. Der vollständige Regressionstest besteht mit **1245/1245 PASS**, der gezielte Android-Buildtest mit **7/7 PASS**.
- Signierte Android-Test-APK v63 ist erstellt und vom geschützten Prüfer bestätigt: Paket `app.haushalt.planer.test2`, VersionCode 63, RSA-3072/V2. SHA-256 `1FD592DC59882D1603D413D1EEF5A4496733E2F94C4CA2611ECD8D120FEE0FF9`; Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v63.apk`.
- In einer Gradle-Fehlerdiagnose wurden zuvor Signatur-Konfigurationswerte ausgegeben. Das Kennwort des bestehenden PKCS#12-Keystores wurde danach lokal rotiert; derselbe Schlüssel und das Zertifikat blieben erhalten. Windows Credential Manager und DPAPI-verschlüsselte Sicherungen wurden aktualisiert. Keine Werte wurden in Git übernommen.
- PR #96 (`5188cd3f`) redigiert jetzt Prozess-gebundene Signaturwerte aus Gradle-Ausgabe und abgefangenen Diagnosen. Synthetischer PowerShell-Redaktionstest **PASS**; Regression erneut **1245/1245 PASS**, Diff-Check **PASS**. `gitleaks` ist in dieser lokalen Umgebung nicht installiert; der staged Literal-Secret-Pattern-Scan fand **0 Treffer**.
- Render-Deploy `dep-dcr5krdckfvc73evg6kg` für den bestehenden Testdienst ist **live**. HTTPS-Live-Smoke **PASS**: `crossOriginIsolated`, Service Worker, SQLite-WASM (HTTP 200), synthetische persistierte Buchung, Offline-Start und **0** Browserfehler.
- Physischer Android-Installations-/Update-Test samt Datenerhalt und echtes iPhone/Safari bleiben **NOT_RUN**; `adb devices -l` meldet keine angeschlossenen Geräte. Der Browser-Smoke ersetzt diese Geräteabnahme nicht.

## Übergabeergänzung 31.12.2026 – Finanzdiagnose, LohnCheck-Verlauf und v59

- Echte Auswertungsseite ergänzt um lokale Datenprüfung für Kategorien und Belegzuordnungen. Household-, finance-scope- und owner-Filter sind im SQLite-Integrationstest abgedeckt.
- Bestätigte Bank-/Gehaltsabgleiche werden in Vault-Formatversion 8 verschlüsselt aufbewahrt. Tresorversionen 1–7 werden beim Öffnen auf den neuen Zustand migriert; LohnCheck zeigt die letzten drei bestätigten Abgleiche. Keine automatische Finanzbuchung.
- Neue Tests decken Zustimmung, Eingangserkennung, Differenz, Duplikat, tamper-resistente Validierung, Begrenzung auf 36 Einträge und Migration ab. Vollregression **1239/1239 PASS**, LohnCheck **43/43 PASS**; Chromium-E2E mit Expo-SQLite-WASM und Wiederöffnung des Tresors **PASS**, externe Requests **0**.
- PWA-Build `23c57830bbd8b9d5` **PASS**. Signierte APK v59: Paket `app.haushalt.planer.test2`, VersionCode 59, RSA-3072/V2, Zertifikat `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `8B162839609EFD35BD655B63A4286FE502A2720065E904B3536215F6DDD441D6`.
- WebKit-End-to-End ist in diesem Lauf vor dem geänderten Screen am Tresor-Unlock fehlgeschlagen; kein Safari-Nachweis. Echtes iPhone/Safari und physischer Android-Update-/Datenerhalt bleiben **NOT_RUN**.
- Offen: automatische Drei-Monats-Zuordnung (derzeit eine bestätigte Zahlung je Abgleich), vollständige Steuer-/Umsatzsteuerprüfung, Bank-Sync (nicht geplant) und reale Geräteabnahmen. Grenzen: `docs/FINANZDIAGNOSE-LOHNCHECK-2026-12-31.md`.

## Übergabeergänzung 31.12.2026 – SQLite-WASM-BLOB-Lebensdauer, Regression 1236 und APK v57

- Der LohnCheck-Tresor liest bestehende Dokument-IDs zuerst und ruft jeden AES-GCM-BLOB einzeln ab. BLOB-Bytes werden direkt kopiert, bevor asynchrone Krypto- oder weitere SQLite-Aufrufe stattfinden. So werden flüchtige Ansichten auf wiederverwendbaren WASM-Speicher nicht später als beschädigter Ciphertext entschlüsselt. Beschädigte Daten schlagen weiterhin geschlossen fehl; nichts wird gelöscht.
- Gezielter Regressionstest für wiederverwendete BLOB-Ansichten sowie Archiv-, Duplikat- und Besitzertrennung **PASS**. Vollregression **1236/1236 PASS**, LohnCheck-Integration **40/40 PASS**.
- Expo-Abhängigkeitsprüfung **PASS**; iOS-/Android-JS-Exporte **PASS**; aktueller Expo-PWA-Export **PASS**, Build-ID `8792f773f0008125`. Chromium mit produktivem Expo-SQLite-WASM: vollständiger OCR-/Bankimport- und Buchungsbestätigungsablauf **PASS**, 0 externe Requests/Browserfehler. WebKit voller Ablauf **PASS** mit IndexedDB-Testadapter; echtes Safari/SQLite-Gerät bleibt **NOT_RUN**.
- APK v57: Paket `app.haushalt.planer.test2`, VersionCode 57, `0.1.0-newtest.57`, RSA-3072/V2, Zertifikat `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; SHA-256 `9D0463621E91652D8D595527EB47F1096A4BE841C39AB7C65B3194730777B756`; Ablage `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v57.apk`.
- npm-Audit fand zwei hohe Befunde in Expo-/React-Native-CLI-Transitivabhängigkeiten. `npm audit fix` aktualisierte nur innerhalb bestehender SemVer-Bereiche: `js-yaml` 4.3.2 → 4.3.3 sowie `ws` 7.5.14 → 7.5.16 und 6.2.7 → 6.2.9. Danach **0 vulnerabilities**, Expo-Abhängigkeitsprüfung **PASS**, Regression erneut **1236/1236 PASS**.
- Gitleaks v8.30.1 aus offiziellem Release, SHA-256 verifiziert; staged Secret-Scan **0 Leaks**, Diff-Check **PASS**.
- Commit `abc68c3f` (mit `0a9bff80`) ist auf den Integrationsbranch gepusht. Der öffentliche Live-Smoke der bestehenden Render-PWA besteht mit synthetischer Buchung, Reload und Offline-Start. Der live referenzierte App-Bundle-Dateiname weicht vom lokalen Bundle ab, deshalb ist der neue Commit **nicht als bereitgestellt verifiziert**. Render-Deploystatus steht mangels bestätigtem Workspace noch aus.
- Für den Commit wurden keine GitHub-Actions-Läufe/Statuschecks gefunden. Die Branch-Protection-/Ruleset-API ist der verbundenen Integration mit HTTP 403 nicht zugänglich; PR #93 bleibt offen, kein Mergeversuch. Android-Installation/Update samt Datenerhalt und iPhone-Safari bleiben **NOT_RUN**. Der Releasebuild enthält bekannte CMake-/Gradle-Deprecations.

## Übergabeergänzung 30.12.2026 – lokale PWA-OCR für LohnCheck und APK v55

- Die LohnCheck-PWA akzeptiert jetzt lokale Kontoauszugs- und Lohnzetteldateien als TXT, PDF, JPG oder PNG. Bei PDF wird eine Seite ausgewählt; vorhandener PDF-Text wird extrahiert, eine Scan-Seite oder ein Bild wird lokal mit dem deutschen OCR-Worker gelesen. Dokumente bleiben nach dem Entsperren im privaten verschlüsselten Archiv.
- Synthetischer End-to-End-Test in Chromium (Expo-SQLite) und WebKit (IndexedDB-Testadapter): PDF-Text, Bankbild-OCR, Scan-PDF-OCR, editierbarer Text, bestätigter Gehaltsabgleich und keine Finanzbuchung. Je 0 externe Requests und 0 Browserfehler. Keine echte iPhone-Safari-Abnahme.
- Regression **1229/1229 PASS**, LohnCheck **33/33 PASS**; Android-/iOS-JS-Export und PWA-Build `1ca773e9b9e81168` **PASS**.
- APK v55: `app.haushalt.planer.test2`, VersionCode 55 / `0.1.0-newtest.55`, bestehendes RSA-3072/V2-Testzertifikat. SHA-256 `17A2AD6E1A3E61C0B0DD6B140F089E62F971C83BEB35E5ECDF2C3987E4971FB9`, Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v55.apk`.
- Native APK-Installation/Update samt Datenerhalt, Android-Foto-OCR am Gerät und echtes iPhone-Safari bleiben **NOT_RUN**. Noch kein Push oder Render-Deploy für diesen Arbeitsstand.

## Übergabeergänzung 30.12.2026 – LohnCheck-Kontoauszug und APK v54

- Neuer privater Bankbeleg-Ablauf: Dokument auswählen, privaten Tresor öffnen, lokal Text auswerten, Buchungszeilen kontrollieren und einen eindeutig erkannten Eingang mit einem archivierten Lohnzettel-Netto vergleichen. Das Dokument wird im bestehenden verschlüsselten Archiv gesichert. Kein Open-Banking, kein externer OCR-Dienst und keine automatische Finanzbuchung.
- Parser-Sicherheitsregeln: höchstens 200 KB/2000 Zeilen; echtes Datum am Zeilenanfang; genau ein Komma-Dezimalbetrag pro Zeile. Mehrfachbeträge, widersprüchliche/unbekannte Richtungen und mögliche Duplikate werden markiert, nicht stillschweigend entfernt. Importierte Ergebnisse sind Prüfhilfe, keine rechtliche oder arbeitsrechtliche Feststellung.
- Zentrale Regression **1228/1228 PASS**, LohnCheck-Untertests **32/32 PASS**; Chromium-Produkt-E2E mit synthetischem Beleg: lokaler Import, Tresorarchiv, exakter Vergleich, kein Buchungseintrag. Keine externen Requests oder Browserfehler.
- Android-/iOS-JS-Export und PWA-Export **PASS** (PWA-Build `3800d44cbae7934c`). Signierte APK v54 ist gebaut und geprüft: Paket `app.haushalt.planer.test2`, VersionCode 54, bestehendes RSA-3072/V2-Zertifikat; SHA-256 `F7A9D0051FBCECB23588806BD7D5BB56C2CFA43EB24CDE905FAC1D55A1A013D2`, Ablage `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v54.apk`.
- PWA-LohnCheck-Import unterstützt aktuell TXT. PDF und lokale Foto-OCR sind auf dem Android-Testpfad vorgesehen; ohne angeschlossenes Gerät nicht praktisch geprüft. Android-Update/Datenerhalt und echte iPhone-Safari bleiben **NOT_RUN**. App-Commit `49bc63e1` wurde gepusht; Render-Deploy `dep-dcqm3s6k1f9s7395j7lg` ist live. Live-Smoke **PASS** (HTTPS, WASM, Service Worker, Reload-Persistenz, Offline-Start, keine Browserfehler).

## Übergabeergänzung 30.12.2026 – WebKit-End-to-End

- Gesamter Expo-PWA-Ablauf in WebKit mit dem persistenten IndexedDB-Testadapter **PASS**: Belegbild-OCR, Text-/Scan-PDF, bearbeitbarer Entwurf, gespeicherter Beleg, Wiedererkennung eines Händlers, Kategorien mit Unterkategorie und Disclosure-/Scope-Zustände.
- OCR **937 ms**, **0** externe Requests und **0** Browserfehler. Dies bestätigt die WebKit-Browserstrecke, nicht iPhone-Safari oder Expo-SQLite auf Apple-Hardware; diese bleibt **NOT_RUN**.

## Übergabeergänzung 30.12.2026 – Safari-Migrationsbeweis nach App-Schreibvorgängen

- Safari-WebKit-Fallback prüft beim Wiederstart eine vorhandene IndexedDB-Migration anhand des aktuellen SQLite-Snapshot-Digests und des exakten, unveränderlichen OPFS-Quellbackups. Nur ein vollständiger Treffer überspringt den OPFS-Zugriff; frische oder nicht verifizierbare Datenbanken bleiben fail-closed.
- Die Migrationseigenschaft bleibt nach regulären SQLite-Schreibvorgängen erhalten. Gezielt **2/2**, WebKit-/Chromium-Adaptertests und Gesamtregression **1223/1223 PASS**; PWA-Export `6ee790b4dcba42f4` PASS.
- Commit `649d4cd6` auf den Integrationsbranch gepusht; Render-Deploy `dep-dcqkmbff3r2c73ckr6d0` **live**. Live-Smoke **PASS** für SQLite-WASM, Service Worker, synthetische Persistenz nach Reload und Offline-Start; keine Browserfehler. Reale iPhone-Safari-Prüfung weiterhin **NOT_RUN**.

## Übergabeergänzung 30.12.2026 – Start-Timeout-Race und APK v53

- SQLite-Start und Schema-Migration sind single-flight. Nach einem Timeout startet ein Retry keine zweite Initialisierung neben dem noch laufenden Vorgang; jeder Retry hat erneut 12 Sekunden bis zur verständlichen Meldung. Ein späterer Fehler setzt den Verbindungs- und Koordinatorstatus zurück.
- Tests **5/5**, Gesamtregression **1221/1221 PASS**. Chromium-Produkt-E2E mit Expo SQLite besteht; lokale OCR/PDF und Buchungsfluss ohne externe Requests oder Browserfehler.
- Expo-PWA-Build `bca1ce9a0cc5ba23` **PASS**. Signierte APK v53: `app.haushalt.planer.test2`, VersionCode 53 / `0.1.0-newtest.53`, RSA-3072/V2; SHA-256 `933E6678F71CA3D3C84AA5162FB2B194A47713BEB09FF6AACCCC54A0A5A9666D`. Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v53.apk`. Geräte-Update und Datenerhalt **NOT_RUN**.
- Commit `845f642d` und Render-Deploy `dep-dcqkgerncjis739igi6g` live; Live-Smoke für WASM, Service Worker, Reload-Persistenz und Offline-Start **PASS**.

## Übergabeergänzung 30.12.2026 – Startfehler und Android v51

- Die Datenbank-Startmeldung fängt jetzt auch den lokalen SQLite-Timeout ab und bietet verständliche Hinweise zu dauerhaftem Website-Speicher sowie Safari im normalen statt privaten Modus. Der technische Begriff „SQLite-Web-Header“ wird nicht mehr angezeigt.
- Zieltest **2/2 PASS**, Gesamtregression **1218/1218 PASS**, Expo-PWA-Build `ad615c3627ee036d` **PASS**.
- APK v51 wurde mit dem geschützten Testsignaturschlüssel gebaut und unabhängig geprüft: Paket `app.haushalt.planer.test2`, VersionCode 51, Version `0.1.0-newtest.51`, RSA-3072/V2. SHA-256 `CFB45461A4B9D76719FD768E951E083402D50641AC5DD2ABB7458480A1EA0B40`, Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v51.apk`. Geräteupdate und Datenerhalt bleiben **NOT_RUN**.
- Commit `bd2b396a` und Render-Deploy `dep-dcqk4v3ncjis739hqm8g` sind live. Live-Smoke-Test für SQLite-WASM, Service Worker, persistente synthetische Buchung und Offline-Start **PASS**, keine Browserfehler.

## Übergabeergänzung 30.12.2026 – OPFS-Testvertrag

- Der synthetische OPFS-Migrationslauf in `scripts/verify-indexeddb-sqlite-adapter.cjs` verwendete noch das entfernte `sourceClosed`-Kennzeichen. Er verwendet nun `sourceLockHeld` und prüft explizit, dass ungesperrtes Lesen fehlschlägt.
- Playwright WebKit und Chromium bestehen den vollständigen IndexedDB/SQLite-Adapterlauf samt Migration, Backup, Quellbyte-Erhalt, Offline- und Neustartpersistenz. Der separate Chromium-Test der realen OPFS-Access-Handle-Sperre besteht ebenfalls.
- Diese Browserläufe sind kein echter iPhone-Safari- oder Android-Gerätenachweis. Aktuell ist kein Android-Gerät/Emulator verbunden; native Update-/Datenerhalt- und iPhone-Prüfungen bleiben **NOT_RUN**.

## Arbeitsnachtrag 30.12.2026 – WebKit-OPFS-Diagnose und Testrelease v50

- **Safari/SQLite:** `database.js` fragt die OPFS-Sync-Handle-Funktion im Worker ab, passend zur Expo-SQLite-VFS. Der lokale Playwright-WebKit-Runner meldet die API im Worker, verweigert jedoch `navigator.storage.getDirectory()` im Fenster und Worker mit `UnknownError`. Das belegt keine iPhone-Safari-Fähigkeit. Die Migration erwirbt im Dedicated Worker exklusive Access-Handles für sämtliche OPFS-Dateien und hält sie bis zum Abschluss der IndexedDB-Transaktion. Sie liest, schreibt aber nicht an der OPFS-Quelle. Der Chromium-OPFS-Test weist nach, dass vorhandene und konkurrierende Writer blockiert werden und der Quellinhalt bytegenau gelesen wird. Safari-Gerätetest, iPhone-Upgrade/Neustart bleiben offen. WebKit nennt OPFS ab iOS 15.2, aber nicht in Private Browsing ([WebKit](https://webkit.org/blog/12257/the-file-system-access-api-with-origin-private-file-system/)).
- **Prüfstatus:** Gesamtregression 1218/1218 PASS; PWA-Build `a7491b1557f81a8a` PASS; Android-Release-Bundlebuild PASS; iOS-JavaScript-Export `dist-ios` PASS. `npx expo install --check` PASS, Mobile `npm audit --omit=dev --audit-level=moderate` 0 Findings. Chromium-End-to-End mit Expo SQLite PASS (lokaler Beleg, OCR, Text-/Scan-PDF, Buchung und Kategoriepflege) und zusätzlicher OPFS-Mehrtab-Locktest PASS. Der Worker verwendet die standardmäßige exklusive Access-Handle-Sperre und nur Leseaufrufe. WebKit-End-to-End PASS mit ausdrücklich markiertem IndexedDB-Testadapter. Kein Ergebnis ist ein echtes iPhone-/Safari-Ergebnis.
- **Release:** APK v50, Paket `app.haushalt.planer.test2`, VersionCode 50/Name `0.1.0-newtest.50`, RSA-3072/V2. Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `F37E040C46DF38A9A8BD7C26E3AFE942DD39BDC8F0F88C183753F416B97A7660`; Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v50.apk`. Native Installations-/Update-Datenerhalt bleibt NOT_RUN.
- **Veröffentlichung:** OPFS-Lock-Commit `bdff37d5` ist auf dem freigegebenen Integrationsbranch. Render-Deploy `dep-dcqjomgm7kps739jrirg` ist live; Live-Smoke-Test PASS. Frühere GitHub Actions `52799241115` endeten FAIL mit `steps: null`/`logs_url: null`; für bdff37d5 ist noch kein Run abrufbar. Kein Merge nach `main`. Safari-Gerätetest bleibt offen; dafür wird ein iPhone mit unterstützter iOS-Version, normalem Safari-Modus und Zugriff auf die Test-PWA benötigt. Mac/Xcode ist für diesen Web-/PWA-Speichertest nicht erforderlich.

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

## Arbeitsnachtrag 30.12.2026 – Auditkorrektur und Release v45

- Sichere transitive Overrides: `minimatch` 11.0.31 und `ua-parser-js` 1.0.42; vollständiges `npm audit --audit-level=moderate` **0 vulnerabilities**. Expo-Abhängigkeiten aktuell; iOS-/Android-JS-Exporte und Web-PWA-Export lokal erfolgreich.
- PWA-Build `d56866b492141a54`; Regression **1216/1216 PASS**. Chromium und WebKit bestehen synthetische OCR-/Beleg-/Buchungs-/LohnCheck-E2E; zuletzt 1038 ms Chromium-OCR / 752 ms WebKit-OCR, keine externen Requests oder Browserfehler. Der WebKit-Test wartet vor der Kategorieauswahl auf die abgeschlossene UI-Aktualisierung.
- Alle Ziele unter „Mehr“ sind im Chromium-/WebKit-E2E bedient: Kurzanleitung, LohnCheck, Belegarchiv, Kategorien, Startseite und Darstellung. Die Startseitenverwaltung blendet ein Modul aus und wieder ein; Ansicht und Rückkehrnavigation werden geprüft. Letzter OCR-Lauf 1038/752 ms, null externe Requests/Fehler.
- Signierte [Android-APK v45](<C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v45.apk>) verifiziert: Paket `app.haushalt.planer.test2`, VersionCode 45, RSA-3072/V2, APK-SHA-256 `78666F4B8B9524FBD8E9DB3C194659ACBB84F9DD5D9AB58425D9DA4481B5A808`; bestehendes Zertifikat beibehalten.
- Commit `0d57a709342af5fb55cb7eb83129d273e1081d4c` ist auf dem Integrationsbranch; Render-Deploy `dep-dcqb44uc6qcc73f8vca0` live. Smoke-Test PASS: COI, Service Worker, WASM 200, synthetische Buchung nach Reload, Offline-Start, null Browserfehler. GitHub-Lauf `52702929749` bleibt failure mit fehlenden Steps/Logs; kein Merge.
- Echte iPhone-Safari-, physische Android-Update-/Datenerhalt-Prüfung bleiben **NOT_RUN**. Native CMake-/Gradle-Deprecations sind sichtbar; sie verhinderten den erfolgreichen Build nicht.

## Arbeitsnachtrag 30.12.2026 – 320×640 px ergänzt

- Alle 24 PWA-Routen wurden zusätzlich bei **320×640 px** in Hell- und Dunkelmodus geprüft. Je Lauf 469 Controls, 0 kleine Touch-Ziele, abgeschnittene Controls, Seitenüberläufe, unbenannte Controls, Fokusfehler und Browserfehler. Reports: `docs/ui-screenshots/current-complete-pwa-accessibility-audit-320x640-2026-12-30.json` und `current-complete-pwa-accessibility-audit-320x640-dark-2026-12-30.json`.
- Der konfigurierbare Viewport-Audit und seine Reportprüfung bestehen **3/3**; vollständige Regression **1216/1216 PASS**. Es änderte sich kein App-Code; APK v44 bleibt aktuell. iPhone-Safari und native Android/TalkBack bleiben **NOT_RUN**.

## Arbeitsnachtrag 30.12.2026 – Touch-Flächen und APK v44

- Die vollständige PWA wurde auf 24 erreichbaren Ansichten in Hell und Dunkel bei 390×844 px geprüft. Je Lauf 469 Controls; 0 Ziele unter 44×44 px, abgeschnittene Controls, Seitenüberläufe, unbenannte Elemente, Fokus- oder Browserfehler. Die Berichte stehen in `docs/ui-screenshots/current-complete-pwa-accessibility-audit-2026-12-30.json` und `current-complete-pwa-accessibility-audit-dark-2026-12-30.json`.
- PWA-Build `d56866b492141a54`, Regression **1215/1215 PASS**, Accessibility-Berichtstest 2/2 PASS. Chromium- und WebKit-Ablauf prüfen synthetische Buchungen, Foto-/Scan-PDF-OCR, Kategorien und LohnCheck; keine externen Requests. Physisches iPhone/Safari bleibt NOT_RUN.
- Signierte [Android-APK v44](<C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v44.apk>) unabhängig geprüft: Paket `app.haushalt.planer.test2`, VersionCode 44, RSA-3072/V2; APK-SHA-256 `BD2D2084D183B96ED1A8D7EF5EA6AF341D464E37BCC3A1E88AAB59255B86C337`, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`.
- Native Android-Installation, TalkBack und Erhalt vorhandener Gerätedaten beim Update bleiben mangels angeschlossenem Gerät **NOT_RUN**.
- Quellcodecommit `3d1cd9a0` ist auf dem freigegebenen Integrationsbranch; Render-Deploy `dep-dcqagccs728c73a241a0` und Live-Smoke-Test PASS. GitHub-Läufe `52697028710` und `52697028949` FAIL ohne Jobschritte oder Logs; dadurch kein Merge. Lokaler Diff-Check und Changed-file-Secret-Pattern-Scan (9 Dateien, 0 Treffer) PASS.

## Arbeitsnachtrag 29.12.2026 – 24 Ansichten Hell/Dunkel und APK v43

- Playwright-Accessibility-Audit auf **24 real erreichbaren Routen** in Hell- und Dunkelmodus bei 390×844 px. Je Lauf 469 Controls, keine unbenannten Namen, Fokusfehler oder Browserfehler. Die JSON-Berichte liegen bei `docs/ui-screenshots/current-complete-pwa-accessibility-audit[-dark]-2026-12-29.json`.
- Alle **15** Expanded-Schalter in App, Startseite, Planung, Kategorien und LohnCheck geben ihren Webzustand explizit aus. Chromium- und WebKit-E2E PASS: OCR aus Foto/Scan-PDF, Buchungspersistenz, Händler-/Kategorie-Wiederverwendung und LohnCheck; keine externen Requests. Regression **1215/1215 PASS**, PWA-Build `79501032e6fd22f8`.
- Signierte [Android-APK v43](<C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v43.apk>) verifiziert; Paket `app.haushalt.planer.test2`, VersionCode 43, RSA-3072/V2, APK-SHA-256 `9C56ACEF317E5FEC2F905B51921B0BD851364BBC033F2A530C5ECD1F50EC915E`.
- Kein ADB-Gerät: nativer Screenreader-/Update-Datenerhalt-Test **NOT_RUN**; WebKit-Prüfung ist kein echter Safari-Gerätetest.

## Arbeitsnachtrag 29.12.2026 – alle erweiterten Schalter und APK v42

- Sämtliche Expanded-Steuerelemente in App, Kategorienverwaltung und LohnCheck veröffentlichen `aria-expanded` und behalten native Accessibility-Zustände. Die Browserprüfung zählt/prüft alle 10 Deklarationen und bedient Menügruppe, Kategorie und Aktionsgruppe.
- Gesamtregression **1215/1215 PASS**; vollständige WebKit- und Chromium-PWA-Abläufe PASS, einschließlich OCR von synthetischem Belegbild und gescannter PDF, Kategorien, LohnCheck, Persistenz und ohne externe Requests/Browserfehler. OCR 759 ms WebKit / 981 ms Chromium. PWA-Build `573345414b210825`.
- Signierte [Android-APK v42](<C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v42.apk>) unabhängig verifiziert: `app.haushalt.planer.test2`, VersionCode 42, RSA-3072/V2, APK-SHA-256 `365E2EE70C503EA875220FCDDC5B9F5B4012AC03E3B3DD8F886E9726F9DD61E9`; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`.
- Kein Android-Gerät angeschlossen; native Screenreader- und APK-Update-/Datenerhalt **NOT_RUN**. WebKit ist kein echtes iPhone-Safari-Gerät.
- Commit `80ff45ae` ist regulär gepusht und Render-Deploy `dep-dcq08f6c6qcc73epjfhg` live; Live-Smoke-Test für Worker, WASM, persistente synthetische Buchung und Offline-Start PASS. Neue GitHub-Läufe `52592359740` und `52592359707` sind FAIL; Jobs liefern keine Schritte und keine Logs. Merge bleibt aus.

## Arbeitsnachtrag 29.12.2026 – Disclosure-Zustand und APK v41

- Der LohnCheck-Disclosure-Button veröffentlicht `aria-expanded` im Web jetzt ausdrücklich und nennt den aktuellen Öffnen-/Schließen-Zweck dynamisch. Praktisch geprüft bei 320×640 px im Dunkelmodus: Gehaltsprognosen und Zusatzprüfungen sind zunächst geschlossen, öffnen korrekt und verursachen keinen horizontalen Überlauf.
- Gesamtregression **1215/1215 PASS**, Expo-Abhängigkeitsprüfung und Webexport PASS (Build-ID `d0a1b238acc4dea4`). Browser-E2E für Beleg-/Scan-PDF-OCR, Persistenz und Offlinepfad PASS; lokale Scan-PDF-OCR 1.114 ms; keine externen Requests oder Browserfehler. Vollständiges npm audit: 0 Schwachstellen.
- Signierte APK v41 liegt unter `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v41.apk`. Paket `app.haushalt.planer.test2`, VersionCode 41, RSA-3072/V2; APK-SHA-256 `2B0922F77B992F5277EF7A022CFA61D219E542BAF0C47A88E40F00A51BDE081B`, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`.
- Render-Deploy `dep-dcpvsbjncjis738ivgv0` für `9337d5e6` ist live; Live-Smoke-Test PASS (Service Worker, WASM 200, synthetische persistente Buchung, Offline-Start, null Seitenfehler).
- Vollständiger aktueller Playwright-WebKit-Appablauf **PASS**: persistente Buchung nach Reload, Bild-/Scan-PDF-OCR, korrigierbarer Vorschlag, wiederverwendeter Händler/Kategorie, hierarchische Kategorien sowie privater verschlüsselter LohnCheck-Tresor und bestätigte Einnahmenvorbereitung. OCR 773 ms; keine externen Requests oder Fehler. Der ältere WebKit-Fehler reproduziert sich nicht; echtes iPhone-Safari bleibt **NOT_RUN**.
- GitHub-Lauf `52587759688` und seine Jobs sind FAIL; es gibt keine Schrittdaten, und repräsentative Logabrufe liefern `BlobNotFound`. Native Android/TalkBack, iPhone/Safari/Kamera sowie APK-Update mit Inhaltsvergleich sind **NOT_RUN**. Der gültige 100-Bild-OCR-Bericht bleibt 100/100 Händler, 100/100 Datum, 95/100 exakter Betrag, fünf sichere Leerwerte, null falsche Vorschläge. Kein Merge behauptet.

## Arbeitsnachtrag 29.12.2026 – LohnCheck-Navigation kompakt

- Gehalt und KV sind direkt in der echten LohnCheck-App progressiv gruppiert; gespeicherte Prognosevergleiche erscheinen nur im Archiv. Barrierefreier Disclosure-Zustand wird über `accessibilityState.expanded` ausgegeben.
- Zieltests 2/2, Gesamtregression 1215/1215, Expo-Abhängigkeitsprüfung und Webexport bestanden. Webexport Build-ID `a8ec68c686dd8282`.
- Signierte APK v40 liegt unter `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v40.apk`; Paket `app.haushalt.planer.test2`; RSA-3072/V2; SHA-256 `24AC14AB0F31FEE284010B0E55248512DFB52F1AAEFC163CF3F46E01526BD60E`.
- Repo-weiter Gitleaks-Scan 8.30.1 **PASS**, keine Treffer; vollständiges npm audit **PASS**, 0 Schwachstellen. Der bestehende 100-Bild-PWA-OCR-Bericht bleibt gültig: Händler 100/100, Datum 100/100, Endbetrag 95/100, fünf unsichere Beträge leer, null falsche Vorausfüllungen. Native Android-/iPhone-Kamera, TalkBack, APK-Update-Datenerhalt bleiben **NOT_RUN**. Render für c8690cb2 ist live und der Smoke-Test besteht. PR #93 ist wegen fehlgeschlagener, nicht diagnostizierbarer GitHub-Actions-Gates nicht gemergt.

## Arbeitsnachtrag 28.12.2026 – LohnCheck vollständig sichern

- Navigation im LohnCheck auf Start, Zeit, Prüfen, Gehalt und Mehr reduziert. Die Liste unter Mehr führt zu Planung, KV-Prüfung, Archiv/Fristen und Datenschutz/Backup. Schnellzugriffe in den Kernseiten bleiben möglich.
- Verschlüsseltes Vollbackup v2 ergänzt Originaldateien zum bestehenden LohnCheck-Backup. AES-GCM mit 600.000 PBKDF2-SHA256-Iterationen; alte v1-Backups lesbar. Maximal 8 MB Originalbytes pro Datei-Backup.
- Restore nur in leerem Vault, mit Neuverschlüsselung unter dem neuen lokalen Vault-Key. Wiederholter Teilrestore dedupliziert bereits archivierte Originale.
- Gesamt **1208/1208 PASS**, LohnCheck **20/20 PASS**, Expo-PWA Build-ID `7785b2ef5c77adcc`. Chromium-PWA-E2E **PASS**: Tresor, Lohnzettelarchiv, lokale OCR/PDF, private Einnahmenvorbereitung; 0 externe Requests/Fehler. WebKit durchlief den LohnCheck-Teil, scheiterte danach reproduzierbar an einer wiederverwendeten Händler-/Kategoriesuggestion im Haushalts-Belegfluss; echtes iPhone **NOT_RUN**.
- Neue signierte Android-Test-APK v34 liegt im Smartphone-Testordner. Paket `app.haushalt.planer.test2`, VersionCode 34, RSA-3072/V2, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `8272370D10277ED3E9CC808AD8FA5F896DCD80B21F9035C503E573FC3B74B5E2`. Geräteinstallation und Datenerhalt **NOT_RUN**.
- Native Backup-Dateidialoge, iPhone/Safari, Android-Gerät und Vollständigkeit externer KV-/Bankdaten bleiben **NOT_RUN**. Es wurde keine APK-Version für dieses Arbeitspaket gebaut.

## Arbeitsnachtrag 28.12.2026 – privater Lohnzettelablauf

- LohnCheck archiviert importierte Originale in `lohncheck_private_documents` AES-GCM-verschlüsselt, je `financeOwnerKey`, mit intern verschlüsselten Namen/Typ/Größe/Hash. Gleichartige Byteinhalte werden pro Owner dedupliziert. Tresor-Lock wartet laufende Archivoperationen ab.
- Im bestehenden Archiv können Dateien auf Nutzeraktion geöffnet werden; die temporäre entschlüsselte Cachedatei wird nach Systemdialog-Rückkehr entfernt.
- Bestätigtes Netto kann als private Einnahme vorbereitet und in die normale Buchungsmaske geleitet werden. Buchung erfolgt erst nach Kontrolle und separater Bestätigung.
- Tests: Gesamtregression **1202/1202 PASS**; LohnCheck gezielt **14/14 PASS**; Chromium-PWA-E2E **PASS** ohne externe Requests/Browserfehler; Expo-Webexport/PWA **PASS**, Build-ID `e660deb194adbe12`.
- Signierte Android-APK v33 für `app.haushalt.planer.test2`: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v33.apk`; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `3BF964881E54FE20C55D031F88E2A215BA48D667B83A328DE12E00DC82148389`. Update v32→v33 per `adb install -r` und App-Start bestanden; Installationszeitpunkt erhalten.
- Dokumente sind noch nicht im LohnCheck-Textbackup enthalten. Reale iOS/Safari, native Dateiauswahl und inhaltlicher Vergleich bestehender Finanzdatensätze sind **NOT_RUN**. Kein Push/PR/Deployment in diesem Arbeitsstand.

## Arbeitsnachtrag 27.12.2026 – Navigation und Kurzanleitung

- **Mehr → Kurzanleitung** führt durch die fünf Hauptbereiche und erklärt den Ablauf Beleg aufnehmen → Vorschläge prüfen → Buchung bestätigen. Privat/Gemeinsam, „Nur archivieren“ und die private LohnCheck-Ablage werden kurz erklärt.
- Die Menütitel und Kurzbeschreibungen unter **Mehr** und **Planung** sind gekürzt. Funktionsziele und bestehende Bereiche bleiben erhalten.
- Regression **1187/1187 PASS**, Expo-Webexport/PWA-Vorbereitung **PASS**, Chromium-PWA-Ablauf mit Anleitung, LohnCheck, Belegimport und Kategoriepflege **PASS**; keine externen Requests oder Browserfehler.
- APK v26: Paket `app.haushalt.planer.test2`, VersionCode `26`, RSA-3072/V2, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `F67619D45AD0A3DD49CA69AEC39F7BFDE02FEECF210F79A20CDB66EC1F711ACC`. Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v26.apk`. ADB ohne Geräte; native Update-/Datenerhaltstest **NOT_RUN**.
- iOS-JavaScript-Export **PASS**; keine IPA oder Geräteabnahme. Node 22 und vollständiger Secret-Scanner fehlen; Node 24.19.0 und gezielter manueller Secret-Pattern-Scan ohne Treffer sind eingeschränkte Nachweise. Noch kein Push oder Deployment.

## Arbeitsnachtrag 27.12.2026 – OCR-Abschluss und APK v25

- 100 synthetische Belegbilder im echten Expo-PWA-Upload mit lokalem Tesseract-WASM: Händler 100/100, Datum 100/100, Endbetrag 95/100; null falsche Betragsvorschläge, 100 bearbeitbare Entwürfe, null automatische Buchungen und null externe Requests. Fünf unklare Beträge bleiben leer. Bericht: `docs/ui-screenshots/receipt-ocr-image-benchmark-adaptive-2026-12-27.json`.
- Gesamtregression 1187/1187 PASS und OCR-Tests 16/16 PASS unter Node 24.19.0. Node 22 nicht installiert, vollständiger Secret-Scanner nicht verfügbar; daher Node-22-Gate NOT_RUN und manueller Secret-Pattern-Scan als eingeschränkter Nachweis.
- APK v25: `app.haushalt.planer.test2`, VersionCode 25, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `EF1BAD13BC416C30A4F6DA000797553C8E80B1481C1C20540D570512C05A1067`. Ablage `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v25.apk`. Kein ADB-Gerät angeschlossen; Update und Datenerhalt NOT_RUN.
- Arbeitsstand lokal in `C:\HA21`; Änderungen nicht gepusht oder deployed. Echte iPhone/Safari- und native Kameraabnahme bleiben NOT_RUN.

## Arbeitsnachtrag 27.12.2026 – OCR-Bildprüfung

- `mobile/src/receiptOcrDraft.mjs` korrigiert die nachgewiesene Lidl-Erkennung `Lid!`; `mobile/src/receiptBrowserOcr.mjs` prüft nicht geparste Endbeträge mit zwei adaptiven lokalen Bildvarianten, ohne widersprüchliche Werte zu übernehmen.
- Der echte Expo-PWA-Upload mit lokalem Tesseract-WASM wurde an 100 synthetischen Bons geprüft: Händler 100/100, Datum 100/100, Endbetrag 95/100, 0 falsche Vorausfüllungen, 100 editierbare Entwürfe und 5 manuell zu ergänzende Beträge. Keine Buchung und kein externer Request. Vollbericht: `docs/ui-screenshots/receipt-ocr-image-benchmark-adaptive-2026-12-27.json`.
- Regression 1187/1187 PASS; Webexport/PWA-Vorbereitung PASS mit Node 24.19.0. Node 22, Kamera, echtes Android-Gerät und iPhone/Safari bleiben **NOT_RUN**. Noch kein Release-/Deploymentabschluss aus diesem Arbeitspaket.

## Arbeitsnachtrag 27.12.2026 – geprüfter Gesamtstand und Android v20

- Belegerfassung aus **Erfassen**: ein vorausgefüllter, bearbeitbarer Entwurf mit ausdrücklicher Wahl zwischen bestätigter Ausgabe und **„Nur archivieren – keine Ausgabe buchen“**; das Archiv dient zum Suchen, Öffnen und späteren Verbuchen. Weitere Dokumente bleiben eingeklappt.
- LohnCheck wurde aus dem aktuellen Integrationsbranch mit aufgenommen. Seine privaten Daten bleiben im AES-GCM-verschlüsselten separaten Vault; keine automatische Übertragung in gemeinsame Haushaltsbuchungen.
- Gegen den zusammengeführten Stand: vollständige Regression **1183/1183 PASS**, Expo-Abhängigkeitsprüfung PASS, Webexport/PWA-Aufbereitung PASS, Chromium-OCR-End-to-End PASS (0 externe Requests, 0 Browserfehler, 1,426 s), `npm ci` **0 Schwachstellen**, `git diff --check` PASS.
- APK v20: `app.haushalt.planer.test2`, VersionCode `20`, VersionName `0.1.0-newtest.20`, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `50619C898BA927396337C64140A8DEB59871407C7CA5E10C05E2DFFF2E631712`. Pfad `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v20.apk`. Der Release-Build bestand nach Erhöhung des Metaspace-Limits nur für den Buildlauf; die eingecheckte Gradle-Einstellung blieb unverändert. Android-Geräteupdate und Datenerhalt **NOT_RUN**.
- PR #76 wurde regulär nach `integration/complete-haushaltsapp-consolidation` gemergt: `73e92d5f34f1a4d8d290570e32a4976dc3eabf81`. Render-Deploy `dep-dco4oc7b9u1s73eku010` ist live auf `https://haushaltsapp-expo-pwa-test.onrender.com`.
- Live-Abgleich: HTTP 200 über HTTPS; COOP `same-origin`, COEP `require-corp`, CORP `same-origin`; `crossOriginIsolated=true`; Manifest, Service Worker, App-JS, Worker und SQLite-WASM laden mit 200. Im Chromium-Test erschien der synthetische Beispielhaushalt nach Reload erneut; keine JavaScript-Fehler. `navigator.storage.persisted()` war `false`, daher sind Browserneustartpersistenz und Safari/iPhone **NOT_RUN**.
- Echter iPhone-/Safari-Test, APK-Installation/Update mit vorhandenen Gerätedaten und vollständige native Geräteabnahme bleiben offen.

## Arbeitsnachtrag 26.12.2026 – Navigation und Belegerfassung

- Unterseiten werden über `mainTabForPage` den fünf Hauptreitern zugeordnet.
- Der Kassenbon wird in **Erfassen** fotografiert oder ausgewählt. Lokale OCR bereitet einen korrigierbaren Buchungsentwurf vor. Dort gibt es die klare Wahl zwischen bestätigter Ausgabe und **„Nur archivieren – keine Ausgabe buchen“**. Das Belegarchiv dient zum Durchsuchen, Öffnen und späteren Verbuchen. Weitere Dokumente sind eingeklappt.
- Praktischer Chromium-End-to-End-Lauf mit synthetischem Beleg: OCR und editierbare Felder, Archivierung ohne Ausgabe, späteres Verbuchen desselben Inhalts, Vorschau, Text-PDF, Scan-PDF, Kategoriehinweis und private/gemeinsame Trennung **PASS**. 0 externe Anfragen, 0 Browserfehler, OCR 2,484 s.
- Expo-Webexport, `expo install --check`, Gesamtregression **1179/1179 PASS**. Native Android-Kamera und iPhone/Safari sind **NOT_RUN**. Expo Go enthält kein natives ML-Kit-OCR-Modul.
- APK v19 ist mit dem bestehenden geschützten Schlüssel gebaut: Paket `app.haushalt.planer.test2`, VersionCode `19`, RSA-3072/v2, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `2C17E21CDF7FB4F63A1CD9A0619BC9767E71A8440CA3179084D3708C627BEFC8`. Datei: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v19.apk`. APK-Prüfung nach dem Kopieren: **PASS**. Installation/Update mit erhaltenen Gerätedaten: **NOT_RUN**.
- Gradle 9.4.1 meldete während des erfolgreichen Builds viele beschädigte/fehlende Transformationseinträge im vorhandenen `%TEMP%\g`. Keine Cacheinhalte gelöscht; den Cache bei Folgebuilds nicht weiterverwenden und ein neues isoliertes Gradle-User-Home wählen.

## Arbeitsnachtrag 26.12.2026 – LohnCheck in Haushaltsapp integriert

- LohnCheck ist als eingebetteter Bereich unter **Mehr → Lohnprüfung** in die mobile Haushaltsapp aufgenommen. Die bestehende LohnCheck-Oberfläche, Prüf-/OCR-Logik und das lokale Android-Scanner-Modul sind übernommen; Zurück führt wieder in die Haushaltsapp.
- Private LohnCheck-Daten liegen getrennt vom Haushaltsbestand in `lohncheck_private_vault`, AES-GCM-verschlüsselt mit PBKDF2-abgeleitetem Schlüssel und optimistischer Revisionsprüfung. Die Cloud-Snapshot-Allowlist nimmt diesen Vault nicht auf. Es gibt keine automatische Übernahme von Gehaltsbeträgen in gemeinsame Haushaltsbuchungen.
- **Nachweise:** gezielte Vault-Tests 4/4 PASS; vollständige Regression 1183/1183 PASS; Expo-Abhängigkeiten aktuell; Android `assembleDebug` PASS (alle vier ABI); Chromium-PWA-E2E PASS: Tresor erstellen, synthetische Schicht verschlüsselt speichern, sperren, erneut öffnen und Schicht wiederlesen. Keine externen Requests oder Browserfehler. Debug-Artefakt lokal `mobile/android/app/build/outputs/apk/debug/app-debug.apk` (203 MB, nicht ins Git aufnehmen); Webexport/PWA wurde ebenfalls erfolgreich gebaut.
- **Noch offen vor Freigabe als installierbares Haushaltsapp-Update:** Android-UI-Abnahme bleibt offen: `HaushaltsappCryptoApi35Fresh2` bootete, aber der Pixel Launcher meldete ANR und `MainActivity` lief beim Start in einen Timeout. Kein physisches Android-Gerät angeschlossen. Abschließende Screenshot-/UI-Abnahme fehlt. iOS-Geräteprüfung unter Windows bleibt NOT_RUN. Arbeitspaket liegt auf dem autorisierten Integrationsbranch; die Geräteabnahme bleibt vor einer Releasefreigabe offen.


## Arbeitsnachtrag 26.12.2026 – Expo-Go-Kompatibilität für iPhone-Tests

- Native OCR und Spracheingabe laden ihre kundenspezifischen nativen Pakete nun verzögert. `appOwnership === 'expo'` hält diese Aufrufe in Expo Go aus und zeigt deren Einschränkung klar an; die übrigen Funktionen bleiben testbar. Native Builds behalten lokale ML-Kit-OCR und Spracheingabe.
- `expo-constants` ist als direkte, SDK-kompatible Abhängigkeit eingetragen. Runtime-Capability-Tests **2/2 PASS**, native Integrationsprüfungen **12/12 PASS**, Expo SDK-Abhängigkeitsprüfung PASS, iOS-/Android-JS-Exporte PASS und Gesamtregression **1178/1178 PASS**.
- Kein iPhone angeschlossen und Expo Go nicht auf einem Gerät ausgeführt: iOS-Geräteverhalten **NOT_RUN**. Expo Go ist nur eine Testhülle, benötigt während der Sitzung einen laufenden Metro-Server auf dem Windows-PC und enthält nicht die lokale OCR-/Spracheingabe. Daraus entsteht keine unabhängig installierbare iPhone-App.
- **Android v17 PASS:** Der Build lief nach Expo-Prebuild und sauberem CMake-Zustand im isolierten Kurzpfad `C:\HA17`; alle vier ABI-CMake-Schritte, Release und Signaturprüfung bestanden. Paket `app.haushalt.planer.test2`, Code `17`, Name `0.1.0-newtest.17`, RSA-3072/V2, Zertifikat `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `AF0D6FFD0290274BDF0CAA0EAACDC65A8689F9BA19047B17627440E757B14C29`; Artefakt `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v17.apk`. Physischer Android-Update-/Datenerhaltstest **NOT_RUN**.
- Der ursprüngliche Buildfehler kam von absoluten React-Native-Autolinking-Quellpfaden. Das Kurzpfad-Plugin wurde erweitert, um den realen Autolinking-Node-Modul-Stamm in JSON und CMake zu normalisieren; gezielte Android-Buildkonfiguration **7/7 PASS**.
- Chromium-PWA-Praxislauf nach der Änderung: PASS, OCR 1887 ms, ca. 27,6 MB JS-Heap, keine externen Requests oder Laufzeitfehler.

## Arbeitsnachtrag 26.12.2026 – vorhandene Expo-App als Electron-Desktop

- `desktop/electron` ergänzt eine Windows-Portable-Hülle um denselben Expo-Webexport. Sie bindet lokal an `127.0.0.1:41739` und verwendet den festen Origin `http://localhost:41739`, damit der PWA-Service-Worker aktiviert wird. COOP/COEP/CORP und CSP sind aktiv, Node-Zugriff im Renderer ist aus und externe Requests, Fenster sowie Navigation sind gesperrt.
- **Desktoppaket v0.1.1** liegt unter `C:\Users\cstau\Desktop\Haushaltsplaner-Test-0.1.1-win-x64`. Die App wurde nicht gestartet. Headless Chromium gegen die echten Paketdateien besteht Start, SQLite-WASM, Service-Worker, synthetische Buchung, Reload, Offline-Neustart; 0 externe Requests, 0 Seitenfehler. Desktopdaten liegen separat im Electron-Profil; keine Datenmigration.
- Electron-Server-/Paketlayouttests **4/4 PASS**, vollständige Regression **1176/1176 PASS**, Electron-Runtime `npm audit`: **0 vulnerabilities**. Ein zunächst geprüfter `electron-builder` wurde wegen 8 Auditbefunden (1 high) verworfen.
- Expo-Abhängigkeitsprüfung und Web-/iOS-/Android-JS-Exporte **PASS**; native iOS-/Android-Ausführung bleibt davon getrennt. iOS unter Windows, echtes Android-Gerät und Electron-Laufzeittest bleiben **NOT_RUN**.

## Arbeitsnachtrag 25.12.2026 – Expo-OPFS-Reader als Migrationsbaustein

- Neuer read-only Baustein `mobile/src/expoSqliteOpfsReader.mjs`: enumeriert Expo-SQLite-OPFS-Dateien, prüft den dokumentierten 4096-Byte-VFS-Header inklusive Digest, exakten Datenbankpfad, Main-DB-Flag und SQLite-Signatur. Er verweigert fehlende/mehrdeutige, beschädigte oder falsche Dateien und jeden Export mit Journal-/WAL-Sidecar. Die Quelle wird nicht geschrieben oder gelöscht.
- **Nachweise:** 4/4 gezielte Tests; Regression 1172/1172 PASS. Laufzeit Node v24.19.0; kein Node-22-Nachweis in dieser Runde.
- **Ursachenabgrenzung:** Persistentes Playwright-WebKit kann OPFS-Verzeichnisse und `getFile()` verwenden. Expo-Worker-`createSyncAccessHandle()` ist dort nicht unterstützt; selbst ein `createWritable()`-Probeversuch scheitert mit `UnknownError`. Keine Aussage über iPhone-Safari.
- **Offen:** `sourceClosed` ist eine Aufrufer-Zusicherung und kein OPFS-Lock. Kein befüllter Expo-OPFS-Bestand zum Ende-zu-Ende-Export, keine Prüfung der echten App-Start-/Migrationsreihenfolge, kein Vergleich synthetischer App-Schemadaten in einem Gerät. Reader bleibt unverbunden, IndexedDB-Switch bleibt test-only, echtes iPhone **NOT_RUN**.

## Arbeitsnachtrag 28.12.2026 – Lohnzettel-Originale privat archiviert

- Der integrierte LohnCheck speichert importierte Originaldateien nun zusätzlich AES-GCM-verschlüsselt, pro Besitzer getrennt und mit bytegleicher Deduplizierung. Unter **Sicherheit** können sie auf Nutzeraktion geöffnet/gesichert werden; temporäre Klartextdateien werden nach dem Systemdialog entfernt.
- Gezielte Import-/Vaulttests **9/9 PASS**, Expo-Abhängigkeitsprüfung PASS, Expo-Webexport/PWA **PASS** (`3b6e48867698926f`). Gesamtregression **1165/1165 PASS**. Chromium-OCR-Ablauf mit Bild, Text-PDF, Scan-PDF und bestätigungsgebundenem Entwurf PASS; 828 ms, keine externen Requests/Browserfehler.
- Originaldateien fehlen noch im Textbackup. Native Dateiauswahl/Teilen, iPhone/Safari, reale Geräte und aktueller Android-Release-Build bleiben **NOT_RUN**. Kein Commit/Push/Deployment: `main` ist 57 Commits hinter `origin/main`, und die Arbeitskopie enthält weitere lokale Änderungen.

## Arbeitsnachtrag 27.12.2026 – geprüfter Gesamtstand und Android v20

- Belegerfassung aus **Erfassen**: ein vorausgefüllter, bearbeitbarer Entwurf mit ausdrücklicher Wahl zwischen bestätigter Ausgabe und **„Nur archivieren – keine Ausgabe buchen“**; das Archiv dient zum Suchen, Öffnen und späteren Verbuchen. Weitere Dokumente bleiben eingeklappt.
- LohnCheck wurde aus dem aktuellen Integrationsbranch mit aufgenommen. Seine privaten Daten bleiben im AES-GCM-verschlüsselten separaten Vault; keine automatische Übertragung in gemeinsame Haushaltsbuchungen.
- Gegen den zusammengeführten Stand: vollständige Regression **1183/1183 PASS**, Expo-Abhängigkeitsprüfung PASS, Webexport/PWA-Aufbereitung PASS, Chromium-OCR-End-to-End PASS (0 externe Requests, 0 Browserfehler, 1,426 s), `npm ci` **0 Schwachstellen**, `git diff --check` PASS.
- APK v20: `app.haushalt.planer.test2`, VersionCode `20`, VersionName `0.1.0-newtest.20`, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `50619C898BA927396337C64140A8DEB59871407C7CA5E10C05E2DFFF2E631712`. Pfad `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v20.apk`. Der Release-Build bestand nach Erhöhung des Metaspace-Limits nur für den Buildlauf; die eingecheckte Gradle-Einstellung blieb unverändert. Android-Geräteupdate und Datenerhalt **NOT_RUN**.
- PR #76 wurde regulär nach `integration/complete-haushaltsapp-consolidation` gemergt: `73e92d5f34f1a4d8d290570e32a4976dc3eabf81`. Render-Deploy `dep-dco4oc7b9u1s73eku010` ist live auf `https://haushaltsapp-expo-pwa-test.onrender.com`.
- Live-Abgleich: HTTP 200 über HTTPS; COOP `same-origin`, COEP `require-corp`, CORP `same-origin`; `crossOriginIsolated=true`; Manifest, Service Worker, App-JS, Worker und SQLite-WASM laden mit 200. Im Chromium-Test erschien der synthetische Beispielhaushalt nach Reload erneut; keine JavaScript-Fehler. `navigator.storage.persisted()` war `false`, daher sind Browserneustartpersistenz und Safari/iPhone **NOT_RUN**.
- Echter iPhone-/Safari-Test, APK-Installation/Update mit vorhandenen Gerätedaten und vollständige native Geräteabnahme bleiben offen.

## Arbeitsnachtrag 26.12.2026 – Navigation und Belegerfassung

- Unterseiten werden über `mainTabForPage` den fünf Hauptreitern zugeordnet.
- Der Kassenbon wird in **Erfassen** fotografiert oder ausgewählt. Lokale OCR bereitet einen korrigierbaren Buchungsentwurf vor. Dort gibt es die klare Wahl zwischen bestätigter Ausgabe und **„Nur archivieren – keine Ausgabe buchen“**. Das Belegarchiv dient zum Durchsuchen, Öffnen und späteren Verbuchen. Weitere Dokumente sind eingeklappt.
- Praktischer Chromium-End-to-End-Lauf mit synthetischem Beleg: OCR und editierbare Felder, Archivierung ohne Ausgabe, späteres Verbuchen desselben Inhalts, Vorschau, Text-PDF, Scan-PDF, Kategoriehinweis und private/gemeinsame Trennung **PASS**. 0 externe Anfragen, 0 Browserfehler, OCR 2,484 s.
- Expo-Webexport, `expo install --check`, Gesamtregression **1179/1179 PASS**. Native Android-Kamera und iPhone/Safari sind **NOT_RUN**. Expo Go enthält kein natives ML-Kit-OCR-Modul.
- APK v19 ist mit dem bestehenden geschützten Schlüssel gebaut: Paket `app.haushalt.planer.test2`, VersionCode `19`, RSA-3072/v2, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `2C17E21CDF7FB4F63A1CD9A0619BC9767E71A8440CA3179084D3708C627BEFC8`. Datei: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v19.apk`. APK-Prüfung nach dem Kopieren: **PASS**. Installation/Update mit erhaltenen Gerätedaten: **NOT_RUN**.
- Gradle 9.4.1 meldete während des erfolgreichen Builds viele beschädigte/fehlende Transformationseinträge im vorhandenen `%TEMP%\g`. Keine Cacheinhalte gelöscht; den Cache bei Folgebuilds nicht weiterverwenden und ein neues isoliertes Gradle-User-Home wählen.

## Arbeitsnachtrag 26.12.2026 – LohnCheck in Haushaltsapp integriert

- LohnCheck ist als eingebetteter Bereich unter **Mehr → Lohnprüfung** in die mobile Haushaltsapp aufgenommen. Die bestehende LohnCheck-Oberfläche, Prüf-/OCR-Logik und das lokale Android-Scanner-Modul sind übernommen; Zurück führt wieder in die Haushaltsapp.
- Private LohnCheck-Daten liegen getrennt vom Haushaltsbestand in `lohncheck_private_vault`, AES-GCM-verschlüsselt mit PBKDF2-abgeleitetem Schlüssel und optimistischer Revisionsprüfung. Die Cloud-Snapshot-Allowlist nimmt diesen Vault nicht auf. Es gibt keine automatische Übernahme von Gehaltsbeträgen in gemeinsame Haushaltsbuchungen.
- **Nachweise:** gezielte Vault-Tests 4/4 PASS; vollständige Regression 1183/1183 PASS; Expo-Abhängigkeiten aktuell; Android `assembleDebug` PASS (alle vier ABI); Chromium-PWA-E2E PASS: Tresor erstellen, synthetische Schicht verschlüsselt speichern, sperren, erneut öffnen und Schicht wiederlesen. Keine externen Requests oder Browserfehler. Debug-Artefakt lokal `mobile/android/app/build/outputs/apk/debug/app-debug.apk` (203 MB, nicht ins Git aufnehmen); Webexport/PWA wurde ebenfalls erfolgreich gebaut.
- **Noch offen vor Freigabe als installierbares Haushaltsapp-Update:** Android-UI-Abnahme bleibt offen: `HaushaltsappCryptoApi35Fresh2` bootete, aber der Pixel Launcher meldete ANR und `MainActivity` lief beim Start in einen Timeout. Kein physisches Android-Gerät angeschlossen. Abschließende Screenshot-/UI-Abnahme fehlt. iOS-Geräteprüfung unter Windows bleibt NOT_RUN. Arbeitspaket liegt auf dem autorisierten Integrationsbranch; die Geräteabnahme bleibt vor einer Releasefreigabe offen.


## Arbeitsnachtrag 26.12.2026 – Expo-Go-Kompatibilität für iPhone-Tests

- Native OCR und Spracheingabe laden ihre kundenspezifischen nativen Pakete nun verzögert. `appOwnership === 'expo'` hält diese Aufrufe in Expo Go aus und zeigt deren Einschränkung klar an; die übrigen Funktionen bleiben testbar. Native Builds behalten lokale ML-Kit-OCR und Spracheingabe.
- `expo-constants` ist als direkte, SDK-kompatible Abhängigkeit eingetragen. Runtime-Capability-Tests **2/2 PASS**, native Integrationsprüfungen **12/12 PASS**, Expo SDK-Abhängigkeitsprüfung PASS, iOS-/Android-JS-Exporte PASS und Gesamtregression **1178/1178 PASS**.
- Kein iPhone angeschlossen und Expo Go nicht auf einem Gerät ausgeführt: iOS-Geräteverhalten **NOT_RUN**. Expo Go ist nur eine Testhülle, benötigt während der Sitzung einen laufenden Metro-Server auf dem Windows-PC und enthält nicht die lokale OCR-/Spracheingabe. Daraus entsteht keine unabhängig installierbare iPhone-App.
- **Android v17 PASS:** Der Build lief nach Expo-Prebuild und sauberem CMake-Zustand im isolierten Kurzpfad `C:\HA17`; alle vier ABI-CMake-Schritte, Release und Signaturprüfung bestanden. Paket `app.haushalt.planer.test2`, Code `17`, Name `0.1.0-newtest.17`, RSA-3072/V2, Zertifikat `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `AF0D6FFD0290274BDF0CAA0EAACDC65A8689F9BA19047B17627440E757B14C29`; Artefakt `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v17.apk`. Physischer Android-Update-/Datenerhaltstest **NOT_RUN**.
- Der ursprüngliche Buildfehler kam von absoluten React-Native-Autolinking-Quellpfaden. Das Kurzpfad-Plugin wurde erweitert, um den realen Autolinking-Node-Modul-Stamm in JSON und CMake zu normalisieren; gezielte Android-Buildkonfiguration **7/7 PASS**.
- Chromium-PWA-Praxislauf nach der Änderung: PASS, OCR 1887 ms, ca. 27,6 MB JS-Heap, keine externen Requests oder Laufzeitfehler.

## Arbeitsnachtrag 26.12.2026 – vorhandene Expo-App als Electron-Desktop

- `desktop/electron` ergänzt eine Windows-Portable-Hülle um denselben Expo-Webexport. Sie bindet lokal an `127.0.0.1:41739` und verwendet den festen Origin `http://localhost:41739`, damit der PWA-Service-Worker aktiviert wird. COOP/COEP/CORP und CSP sind aktiv, Node-Zugriff im Renderer ist aus und externe Requests, Fenster sowie Navigation sind gesperrt.
- **Desktoppaket v0.1.1** liegt unter `C:\Users\cstau\Desktop\Haushaltsplaner-Test-0.1.1-win-x64`. Die App wurde nicht gestartet. Headless Chromium gegen die echten Paketdateien besteht Start, SQLite-WASM, Service-Worker, synthetische Buchung, Reload, Offline-Neustart; 0 externe Requests, 0 Seitenfehler. Desktopdaten liegen separat im Electron-Profil; keine Datenmigration.
- Electron-Server-/Paketlayouttests **4/4 PASS**, vollständige Regression **1176/1176 PASS**, Electron-Runtime `npm audit`: **0 vulnerabilities**. Ein zunächst geprüfter `electron-builder` wurde wegen 8 Auditbefunden (1 high) verworfen.
- Expo-Abhängigkeitsprüfung und Web-/iOS-/Android-JS-Exporte **PASS**; native iOS-/Android-Ausführung bleibt davon getrennt. iOS unter Windows, echtes Android-Gerät und Electron-Laufzeittest bleiben **NOT_RUN**.

## Arbeitsnachtrag 25.12.2026 – Expo-OPFS-Reader als Migrationsbaustein

- Neuer read-only Baustein `mobile/src/expoSqliteOpfsReader.mjs`: enumeriert Expo-SQLite-OPFS-Dateien, prüft den dokumentierten 4096-Byte-VFS-Header inklusive Digest, exakten Datenbankpfad, Main-DB-Flag und SQLite-Signatur. Er verweigert fehlende/mehrdeutige, beschädigte oder falsche Dateien und jeden Export mit Journal-/WAL-Sidecar. Die Quelle wird nicht geschrieben oder gelöscht.
- **Nachweise:** 4/4 gezielte Tests; Regression 1172/1172 PASS. Laufzeit Node v24.19.0; kein Node-22-Nachweis in dieser Runde.
- **Ursachenabgrenzung:** Persistentes Playwright-WebKit kann OPFS-Verzeichnisse und `getFile()` verwenden. Expo-Worker-`createSyncAccessHandle()` ist dort nicht unterstützt; selbst ein `createWritable()`-Probeversuch scheitert mit `UnknownError`. Keine Aussage über iPhone-Safari.
- **Offen:** `sourceClosed` ist eine Aufrufer-Zusicherung und kein OPFS-Lock. Kein befüllter Expo-OPFS-Bestand zum Ende-zu-Ende-Export, keine Prüfung der echten App-Start-/Migrationsreihenfolge, kein Vergleich synthetischer App-Schemadaten in einem Gerät. Reader bleibt unverbunden, IndexedDB-Switch bleibt test-only, echtes iPhone **NOT_RUN**.

## Fortsetzung 11.12.2026 – verschlüsselte Offline-Queue-Sicherung

- `pendingSync` wird jetzt separat von den serverseitigen `booking_operation_keys` im bestehenden verschlüsselten Snapshot übertragen. Der Backupinhalt enthält nur angemeldeten Owner, erlaubte Warteschlangenpayloads, request IDs und Konfliktmarker; credentialartige Felder werden abgewiesen.
- Restore prüft Owner und Integrität und führt die Queue additiv zusammen. Gleiche request ID plus gleicher Inhalt ist idempotent; abweichender Inhalt blockiert. SecureStore-Payloads werden über metadata-only SQLite-Staging wiederaufgenommen, wenn der Prozess während Restore abbricht. Die Household-Daten werden erst danach ersetzt.
- 49 gezielte Backup-/Queue-/Crypto-Tests PASS, darunter ein abgebrochener Haushaltrestore mit anschließendem idempotentem Retry; Gesamtregression **1164/1164 PASS**, Expo-Web/PWA-Build `db00c098b5bc7460` PASS. Es gab keinen Restore mit Echtdaten und keine Geräteabnahme; Cloud-Backup bleibt standardmäßig deaktiviert. Ein Scheitern nach dem Queue-Merge kann restaurierte Queue-Einträge stehen lassen; erneuter Merge ist gefahrlos wiederholbar.
- App-Commit `d511b9fa5590955853bb84766fe3668385ed4169` wurde mit PR #69 regulär gemergt. Main und beide Integrationsrefs stehen synchron auf `a1bb328e87ba520c030538bba8fbde1fe2e1f4e6`; Render-Test-PWA Deploy `dep-dce3hso32pbs739f1fhg` **live**. Keine Actions-Läufe für den PR. Ausgangsbasis war `dc0c3d802e6faeef7ef8df6d257550769167b583`; Safari-/OPFS-Integration bleibt separat offen.

## Aktuelle Fortsetzung 11.12.2026 – OCR-Händler/Kategorie

- Commit `3a00a14d33a8fa0ec48560a053b8c908b40d5d7a` wurde mit PR #67 regulär gemergt. Main und Integrationsbranch sind nun auf `8ce7da70ef236a16f121d8f49e0eda195f213143` synchronisiert; Render-Test-PWA ist mit Deploy `dep-dce31kk9v7es73bvo7mg` **live**. Für diesen PR wurden keine GitHub-Actions-Läufe angelegt.
- `mobile/src/merchantNameMatch.mjs` ergänzt jetzt konservativen OCR-Händlerabgleich: deutsche Umlaute/ß und Trennzeichen werden normalisiert; exakte Schreibweise zuerst; normalisierter Treffer nur dann, wenn er innerhalb des Landes eindeutig ist; kein Fuzzy-Matching. In der echten Buchungsmaske wird die frühere, scope-/owner-gebundene Kategorie weiterhin nur als Vorschlag mit Prüfhinweis übernommen.
- Gezielter Resolvertest **4/4 PASS**; drei SQLite-Integrationstestdateien **3/3 PASS**; Gesamtregression **1155/1155 PASS**. Praktischer PWA-Test `node scripts/verify-browser-ocr-runtime.cjs chromium` **PASS**: `TEST-MARKT` aus bestätigter Buchung wurde beim zweiten OCR-Text `TESTMARKT` eindeutig wiedergefunden; Kategorie vorgeschlagen; 0 externe Requests/Browserfehler. Bild, Text-PDF, Scan-PDF, lokale Persistenz und Scope-Trennung ebenfalls geprüft.
- Expo-Webexport/PWA-Aufbereitung **PASS**, Build-ID `71c5068f519d29f6`; Browsernachweis enthält `repeatMerchantCategorySuggestion: true`. Der Build ist nach regulärem Merge auf der bestehenden Render-Test-PWA live.
- Beim Source-Abgleich gefunden: `pendingSync.js` hält ausstehende sensible Payloads separat in SecureStore und Metadaten in `haushaltsapp_pending_dev.db`; der Cloud-Snapshotadapter nimmt diese Queue derzeit nicht auf und setzt Konflikte beim Snapshot auf `[]`. Für Restore muss dafür ein expliziter sicherer Block-/Reconcile-Vertrag folgen; keine Test- oder Nutzerdaten wurden verändert.
- Safari-DB bleibt unverändert und der OPFS-Bestand wurde nicht gelesen/exportiert. Kein Android-Schlüssel ersetzt.

## Aktuelle Fortsetzung 11.12.2026 – Implementierungen ab 151a795

- **Arbeitsbasis/Promotion:** Ausgangspunkt `151a795340bf25fcc02da31e96680f3e5847df4e`; App-Commit `4cc0dd415aa1c729a809e58680fcf1e46da53d1b` wurde regulär mit PR #65 nach `main` gemergt (Merge-Commit `bcab1e65ba75152320e46390570c3d60548bf42e`). Lokaler Integrationsbranch per Fast-Forward auf `origin/main` synchronisiert. Render-Testdienst `haushaltsapp-expo-pwa-test` hat den App-Commit als `dep-dce2a73bc2fs73f47e8g` automatisch erfolgreich auf **live** bereitgestellt. Separater HTTP-Smoke ist durch den lokalen Proxy `127.0.0.1:9` blockiert. Lokale Gesamtregression **1151/1151 PASS**, Expo-Webexport und PWA-Aufbereitung PASS.
- **Safari:** Neuer isolierter Prototyp unter scripts/indexeddb-sqlite-adapter.mjs mit Playwright-Test scripts/verify-indexeddb-sqlite-adapter.cjs. Je 11 Adapterprüfungen in WebKit und Chromium (22 insgesamt) bestehen: Transaktionen/Rollback, Integrität/Checksumme, Korruptionserkennung, Migration mit bytegleicher Quellkopie, fehlgeschlagene Migration, Parallelzugriff aus zwei Tabs, Offline und Neustart; zusätzlich kein externer Request. WebKit hat OPFS, aber createSyncAccessHandle fehlt. Die App wurde nicht umgeschaltet: SQL.js ist keine Expo-SQLite-Drop-in-Implementierung, und die vorhandene Expo-OPFS-Datenbank ist noch nicht sicher exportierbar. Keine App-Daten gelesen oder migriert. Der Safari-Appfehler bleibt offen.
- **Abhängigkeiten:** react-native-svg wurde aus mobile runtime und Lockfile entfernt, wodurch css-select und css-what mit den drei moderaten Befunden wegfallen. Webicons sind statische DOM-SVG-Formen, Android nutzt Textglyphen. Der generische Android-Shortpath-Build-Plugin wurde als mobile/plugins/withAndroidBuildCompatibility.js erhalten. npm ls zeigt keinen Treffer; Offline-Cache-Audit 0. Vollständiger aktueller Registry-Audit ist wegen verweigerter Verbindung zu 127.0.0.1:9 NOT_RUN.
- **OCR:** Neue fehlende/unsichere Beträge und Daten leeren die Eingabefelder jetzt ausdrücklich; widersprüchliche Ergebnisse aus erster und Kontrast-OCR lassen den Betrag leer. Basisbenchmark docs/ui-screenshots/receipt-ocr-image-benchmark-2026-12-11.json: Händler 100/100, Datum 100/100, Betrag 97/100; 0 falsche Vorausfüllungen. Drei Belege bleiben absichtlich ohne Betrag. Zusatz-Stresstest docs/ui-screenshots/receipt-ocr-image-challenges-2026-12-11.json: 30 Bilder, zehn je Glanz/ungleichmäßiges Licht/Niedrigauflösung; Gesamtsumme 19/30 exakt, Glanz 0/10 (alle Beträge leer), Licht 10/10, Niedrigauflösung 9/10; 0 falsche Vorausfüllungen. Vorschläge bleiben editierbar, keine Buchung wird automatisch gespeichert.
- **UI:** Webicons visuell im Screenshot docs/ui-screenshots/ui-static-icon-validation-2026-12-11.png kontrolliert. ADB meldet kein angeschlossenes Android-Gerät; native Darstellung NOT_RUN.
- **CI-Hinweis:** Drei GitHub-Actions-Workflows meldeten auch nach Retry `failure`, alle Jobs ohne ausgeführte Schritte; die Logs-API antwortete `404 BlobNotFound`. Kein erfolgreicher CI-Nachweis. Der normale PR-Merge wurde von GitHub ohne Sicherheitsumgehung akzeptiert; als Prüfbeleg gelten nur die lokal bestandenen Regressionen, nicht die Actions-Läufe.
- **Nächster Rechner/Blocker:** Kein geschützter bisheriger Android-Testschlüssel auf diesem Computer; keinen Ersatz erstellen. Keine ADB-Geräte. Kein Produktivdeploy, keine Migration, keine Datenlöschung oder Kosten.
- **Nächste Arbeit:** Safari-Datenübernahme-/Expo-Integration nur nach einem nachweislich verlustfreien Bridge-Test; Glanz/OCR weiter verbessern ohne Vorausfüllung von Kandidaten, die im zweiten lokalen Lauf abweichen; Live npm Audit sobald reguläre Registry erreichbar ist.

## Aktuelle Fortsetzung 11.12.2026 – Stand 545bc924

- Lokale Integration sauber auf `545bc924d617e2be770c22271d495bbcbfa95585`.
- Den geschützten bisherigen Testsignaturschlüssel auf diesem Computer nicht gefunden: Store unter `%LOCALAPPDATA%\Haushaltsapp\TestSigning\new-test-release`, `C:\HA11`, früherer Smartphone-Testordner und passender Credential-Manager-Eintrag fehlen. Kein Ersatzschlüssel erzeugt. APK v14 bleibt das letzte bekannte signierte Update-Artefakt.
- Safari-Fehler bleibt bei Expo SQLite 58.0.18 / OPFS `AccessHandlePoolVFS`; kein unterstützter IndexedDB-Schalter. Der lokale Playwright-WebKit-Probeversuch ist wegen fehlendem WebKit-Binary **NOT_RUN**. Kein Wechsel, keine Migration und kein Zugriff auf App-Daten.
- Drei moderate Advisories für `css-what@6.2.2`: GHSA-2xp8-p559-r942, GHSA-9j36-46c5-8qff und GHSA-4x64-245j-54h4. `npm config get offline` ist `true`; der lokale Audit mit null Findings ist nicht aussagekräftig. Upstream nennt 8.1.0 als Fix, aber die Änderung ist im Expo-/React-Native-Bundler nicht als kompatibel verifiziert.
- OCR-Benchmark vom 11.12. bleibt bei 97/100 exakten Beträgen; die drei unsicheren Endbeträge wurden leer gelassen, kein falscher Betrag vorausgefüllt. Die nächsten Geräte- und Bildverbesserungen sind noch offen.
- Dokumentations-PR #62 ist regulär nach `main` gemergt (`074ea072ba5bd87464c3e1d86c7a3524f3d661b0`); PR #63 hält den Merge-/Deploy-Status aktuell. Render-Testdeploy `dep-dce1c50u01pc73bqplkg` für Commit `c7c3fb6e58562260c10c593742658c882c2498db`: **live**. Praktischer isolierter Edge-Smoke: HTTP 200, Datenbankstart und Navigation „Erfassen“/„Finanzen“ PASS, `crossOriginIsolated=true`, 0 Browserfehler und fehlgeschlagene Requests. Keine Datenänderung.
- Lokaler Integrationsbranch per Fast-Forward auf `origin/main` synchronisiert.
- Keine Produktivmigration oder -bereitstellung, Datenlöschung, Force-Push, zusätzliche Kosten oder Sicherheitsumgehung.

## Aktueller Uebergabe-Nachtrag 10.12.2026 – signierter Android-Release v10

- APK v10 ist mit dem vorhandenen geschuetzten Testschluessel erstellt und verifiziert. Paket `app.haushalt.planer.test2`, VersionCode `10`, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `51C9B8FE9599057F6DDC3B4D7047F649E0FA00C729E96F4CD958F0821C8FB08E`. Pfad: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v10.apk`.
- Buildnachweis: Gradle 9.4.1, CMake 3.31.6/Ninja 1.12.1, NDK 27.1.12297006. ExecutionPolicy war auf allen Scopes `Undefined`; `RemoteSigned` galt nur fuer den autorisierten Buildprozess und wurde nicht dauerhaft gesetzt.
- Der Shortpath-Helper schreibt nun die beiden erforderlichen CMake-Einstellungen in das projektspezifische Gradle-User-Home und blockiert Konflikte. Alle vier ABI-CMake-Caches bestaetigen `CMAKE_OBJECT_PATH_MAX=2048`; Zieltests 4/4, PowerShell-Parser, Diff-Check und Gesamtregression 1139/1139 PASS.
- `npm audit` konnte den Registry-Endpunkt aktuell nicht erreichen. Die drei `css-what`-Advisories sind upstream bekannt und ab 8.1.0 behoben; das Projekt bleibt auf `css-what` 6.2.2 ueber `css-select` 5.x. Der Appcode uebergibt keine Nutzereingaben an SVG-XML-/CSS-Selector-Parser; der Audit ist trotzdem offen und wurde nicht als bestanden gewertet. Safari-SQLite/echtes iPhone bleiben NOT_RUN; kein fluechtiger Speicher-Fallback. OCR fuer gescannte PDFs laeuft lokal, aber mehrseitige Scan-PDFs erkennen bislang nur Seite 1. Native Update-/Datenerhaltpruefung der APK v10 bleibt NOT_RUN.
- Es wurden noch keine Codeaenderungen gepusht oder gemergt. Der Render-Integrationsdienst deployt automatisch; Buildhelper-/Dokumentationsaenderungen aendern den App-Webexport nicht.

## Aktueller Uebergabe-Nachtrag 10.12.2026

- PR #50 wurde als `c070ac6664818e973125f2ea58bb4fd3f4ba3025` nach `main` gemergt. Der lokale Integrationsbranch steht per Fast-Forward auf diesem Merge-Commit; es gibt keine Dateiabweichungen zum aktuellen `main`.
- Auf dem gemergten Code bestand die letzte Node-22-Gesamtregression mit **1136/1136 PASS**; der nachfolgende Commit war ausschliesslich Dokumentation. GitHub-Actions-Laeufe ohne gestartete Schritte bleiben `NOT_RUN`.
- Naechste Prioritaeten: OCR-/Belegfluss weiter absichern; Kategorien und Navigation schlank halten; Safari-SQLite dauerhaft und ohne fluechtige Ersatzdaten loesen; APK v10 mit geschuetztem Buildpfad erstellen; moderate Mobile-Auditbefunde kompatibel beheben oder begruendet offen halten.
- Reale iOS-/Safari-Pruefung, Android-Update/Datenerhalt und APK v10 sind nicht bestanden/nicht nachgewiesen. Keine produktive Aktivierung oder Datenmigration.
- Detaillierter Nachweis: `docs/FINALSTATUS-2026-12-10.md`.

## Aktueller Arbeitsnachtrag 09.12.2026 – Browser-OCR

- Tesseract.js 7, deutsches `best_int`-Sprachmodell, Worker und WASM-Core werden in der Expo-PWA same-origin gehostet. OCR-Dateien werden bei der PWA-Installation nicht vorab geladen; nach erster Verwendung kann der Service Worker sie offline ausliefern. Keine Belegbilder oder OCR-Texte werden an einen externen Dienst gesendet.
- Die PWA startet OCR unmittelbar nach Foto-/Bildauswahl und zeigt einen bestätigungspflichtigen Vorschlag. Händler, Betrag und Datum werden anschließend in editierbaren Formularfeldern angezeigt. Fehlende Felder bleiben leer. Native Android-OCR bleibt ML Kit; PDF-Texterkennung ist weiterhin offen.
- Synthetischer Chromium-End-to-End-Test: **PASS**, erkannte Werte TESTMARKT / 24,90 EUR / 12.11.2026, Formübernahme PASS, 0 externe Browseranfragen, 0 Laufzeitfehler, OCR 1,34 s. Safari/WebKit und echte Kamera bleiben **NOT_RUN**.
- Lokales Expo-PWA-Archiv: `Haushaltsapp-iPhone-PWA-local-v5.zip` im Smartphone-Testordner, SHA-256 `2B0687B1C67ADC0DE57C4678B441353B4762F25DB5CEAA3129BE760FC7D97E12`. Kein HTTPS-Installationslink, da Live-Deployment durch die Arbeitsregeln ausgeschlossen ist.
- Kategorien können in Buchung, Belegzuordnung und Budget hierarchisch Hauptkategorie → optionale Unterkategorie gewählt werden. Keine Migration und keine Umkategorisierung gespeicherter Buchungen.
- Expo-Webexport PASS; Gesamtregression **1131/1131 PASS**. Gezielte OCR-Parserregression **9/9 PASS**. npm-Audit ist wegen gesperrtem Registry-Zugriff offen; gitleaks fehlt, der lokale Secret-Pattern-Scan fand 0 Treffer.
- Signierter Android-Testrelease **VersionCode 5** wurde geprüft: `app.haushalt.planer.test2`, RSA-3072, v2-Signatur, Zertifikat SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`. Datei `Haushaltsapp-neuer-test-v5.apk`, SHA-256 `89D7ED3B211CA137A91D9234F6974FAEF5BBD27DD351F3902C76AFD5C542D233`. Native Installation, Upgrade mit erhaltenen Gerätedaten und Kameraabnahme sind mangels verbundenem Android-Gerät **NOT_RUN**. Render-Livebereitstellung bleibt nach Projektregeln ausgesetzt.

## Aktueller Uebergabestand 09.12.2026

- Quellstand: `ab21607` auf `integration/complete-haushaltsapp-consolidation`.
- Nach der Korrektur von Auswahlkontrasten, Belegbuchung, OCR-Uebernahme und
  Scope-/Doppelbuchungsschutz besteht die Gesamtregression mit **1128/1128
  PASS**. Expo Doctor: **20/20**; mobiles Audit: **0 vulnerabilities**.
- Die aktuelle dynamische PWA-Galerie besteht mit **52/52 PASS**; 23 Routen,
  614 Controls, 0 unbenannte Controls, 0 Fokusfehler und 0 Laufzeitfehler
  wurden mit der synthetischen Fixture geprueft.
- Neue geschuetzte Android-Test-APK: VersionCode 3, Paket
  `app.haushalt.planer.test2`. Aktuelle APK und PWA liegen im zentralen
  Smartphone-Testordner; Hashes und Signaturnachweise stehen in
  [ANDROID-TESTSIGNING-2026-12-09.md](ANDROID-TESTSIGNING-2026-12-09.md).
- Android-Update mit erhaltenen Daten und native Kamera-/Screenshotabnahme
  sind **NOT_RUN**, weil `adb devices` aktuell kein Geraet meldet. iOS-nativ
  bleibt unter Windows **NOT_RUN**. Es gab keine Deinstallation, kein
  `pm clear`, keine Datenloeschung und keine Secret-Ausgabe.

**Phase 1 – Render-Testlauf grün (20.11.2026):** Isolierte Testinstanz `haushaltsplaner-phase1-test` erfolgreich deployed (`dep-dc020gf40ujc73f6fnqg`, `live`). **222/222 Backup-/Recovery-Tests und 15/15 Backend-Tests bestanden**; alle Render-Build-Prüfungen grün, Node 26.13.1. Vorherige drei Fehler durch veralteten IndexedDB-Mock `put` statt `add` behoben. Echter Browser-/IndexedDB-/Safari-Restore noch nicht abgenommen; kein Merge nach `main`. [Render-Bericht](PHASE1-RENDER-BACKUP-TESTS.md).

## Aktueller autonomer Arbeitsstand 30.11.2026 – echte Startseite

- Die konkrete App enthält jetzt eine wiederverwendbare, SQLite-gestützte Modulsteuerung: Reihenfolge, Sichtbarkeit, Drag-and-drop, Auf-/Ab-Steuerung und Reset. Die Präferenzen bleiben vom fachlichen Finanzbestand getrennt.
- `HomeOverview` rendert echte Konten, Fixkosten, Budgets, Sparziele, Journal und Zeitraum-Auswertung. Der neue Browser-Screenshot ist im Screenshot-Manifest ergänzt.
- Vor dem abschließenden Gate bestanden die Layouttests mit 3/3, der Webexport und der Android-Debug-Build. Der vollständige Zwei-AVD-UI-Nachweis bleibt wegen des System-UI-Fehlers auf `emulator-5556` offen.

## Aktueller autonomer Arbeitsstand 30.11.2026 – Finanzlogik

- Die Startseite nutzt nun `buildFinanceSummary` mit bestehender Plan/Ist-Reconciliation. Private Konten und Buchungen werden getrennt von gemeinsamen Projektionen behandelt; bezahlte Fixkosten werden nicht erneut als offene Zahlung abgezogen.
- Persönliche Modulprofile werden über `household_id` plus `user_key` gespeichert. Legacy-Moduleinstellungen werden beim ersten lokalen Zugriff übernommen; Cloud-Snapshot und Restore enthalten beide Tabellen.
- Der synthetische Mehrmonats-Seeder wurde auf `emulator-5554` geöffnet und als echter Screenshot dokumentiert. `emulator-5556` ist nach „Wait“ und lokalem Metro-Neustart wieder fokussiert; die vollständigen Zwei-Nutzer-Szenarien bleiben ein separates Gate.

**Phase 1 – Render-Browserfixture-Vorprüfung (20.11.2026):** Vier isolierte Testseiten mit externen und Inline-Skripten werden jetzt über `scripts/check-phase1-browser-fixtures.cjs` im Render-Build vorgeprüft. **4/4 statische Seitenprüfungen** im JS-Harness bestanden; kein echter Browser-/Render-Test. Render-Vorschau auf `main` bleibt `live` (Deploy `dep-dbvd148qsg7c73efdc8g`); kein neuer Deploy. [Details](PHASE1-RENDER-BACKUP-TESTS.md).

**Phase 1 – Render als Testweg (20.11.2026):** Nutzer bestätigt iPhone-Backup-Export nach iCloud Drive. Render-Workspace `My Workspace` bestätigt; `haushaltsplaner-vorschau` veröffentlicht `main`. Isolierte Phase-1-Tests in `scripts/check-render-build.cjs` auf dem Entwicklungsbranch ergänzt, aber **noch kein Render-Testlauf/Deploy**. Vor Merge fehlen Restore-/IndexedDB-/Zwei-Tab-Abnahmen mit synthetischen Daten. GitHub Actions nicht maßgebliches Freigabekriterium. [Testplan](PHASE1-RENDER-BACKUP-TESTS.md).

**Phase 1 – echter lokaler Node-22-Testlauf (20.11.2026):** Die drei aktuellen Web-Locks-/Recovery-Integrationsdateien aus GitHub wurden in separater lokaler Umgebung mit Node v22.16.0 getestet: **7/7 bestanden**, einschließlich echtem `node:vm`. Dies ist weder GitHub Actions noch die vollständige Testsuite oder ein echter Chromium-/IndexedDB-Zwei-Tab-Test. [Nachweis und Grenzen](PHASE1-WEB-LOCK-RECOVERY-INTEGRATIONSTESTS.md). Phase 1 offen.

**Phase 1 – Kontextübergreifende Sperrprüfung (20.11.2026):** Neuer Integrationstest lädt zwei getrennte Recovery-Instanzen und prüft Lock-Verweigerung vor Journal-Read; **7/7 Integrationstests** im separaten JS-Harness bestanden, aber noch kein echter Node-22-/Browsernachweis. CI für `5b7f29c` weiterhin fehlgeschlagen, Diagnose-Artefakte leer, Ursache unbekannt. [Details](PHASE1-WEB-LOCK-RECOVERY-INTEGRATIONSTESTS.md). Kein Merge/Deploy.

**Phase-1-CI-Diagnose (20.11.2026):** Der isolierte Node-22-Workflow schreibt jetzt Commit/Versionen/Testdateiliste und vollständige Testausgabe in ein Diagnose-Artefakt (`phase1-isolated-test-diagnostics`, `if: always()`, 14 Tage). `pipefail` bewahrt den Test-Exitcode. **Noch kein erfolgreicher offizieller CI-Lauf; frühere Fehlerursache weiterhin unbekannt.** [Details](PHASE1-CI-DIAGNOSE-NODE22.md). Kein Merge/Deploy.

**Phase 1 – Testdaten-Sperre und CI-Status (20.11.2026):** Crash-Recovery-Browserseite schützt jetzt auch Vorbereitung und Bereinigung mit demselben Web Lock wie Recovery. **6/6 statische Tests** im separaten JS-Harness bestanden. GitHub Actions für `e4164ed` weiterhin fehlgeschlagen (isolierte Tests und Qualitätsprüfungen); Jobdaten ohne Schritte/Logs, Ursache unbekannt. Echter Browser-/IndexedDB-/Node-22-Nachweis weiterhin offen. [Details](PHASE1-CRASH-RECOVERY-WEB-LOCKS.md).

**Phase-1-Fortsetzung – Web-Locks-/Recovery-Integration (20.11.2026):** Bestehende Integrationstests auf den direkten `lock`-Parameter von `restore()`/`recover()` umgestellt. Zwei neue Fälle prüfen fehlende Journal-/Inspektionszugriffe bei gesperrtem zweiten Tab sowie Recovery nach Freigabe. **6/6 im separaten JavaScript-Harness bestanden** (simulierte Web Locks, kein echter Browser-/Node-22-/CI-Nachweis). [Bericht](PHASE1-WEB-LOCK-RECOVERY-INTEGRATIONSTESTS.md). Phase 1 offen, `main`/Render unverändert.

**Phase-1-Fortsetzung – Web Locks im Crash-Recovery-Browsertest (20.11.2026):** Die isolierte Browserseite lädt jetzt den Web-Locks-Adapter und übergibt eine eigene Testsperre sowohl an die erfolgreiche Recovery als auch an den Fehler-/Retry-Pfad. Fünf statische Prüfungen im separaten JavaScript-Harness bestanden (5/5). **Echte Browser-/IndexedDB-/Zwei-Tab-Abnahme und Node-22-/CI-Lauf offen.** [Bericht](PHASE1-CRASH-RECOVERY-WEB-LOCKS.md). Keine produktive Integration, Phase 1 offen.

**Phase-1-Fortsetzung – Web Locks im isolierten Recovery-Koordinator (20.11.2026):** `restore()` und `recover()` akzeptieren jetzt optional `lock.run()`; damit werden Journal, Snapshot und Schreibvorgänge unter einer exklusiven Sperre ausgeführt. Verweigerte Sperre verhindert jeden Zugriff. Vier neue Regressionstests, **20/20 Recovery-Tests im separaten JavaScript-Harness bestanden**. **Ohne übergebenen Lock bleibt der bisherige Modus aktiv; keine produktive Integration, kein echter Browser-/CI-Nachweis.** [Bericht](PHASE1-RECOVERY-WEB-LOCK-INTEGRATION.md). Phase 1 offen, `main`/Render unverändert.

**Phase-1-Fortsetzung – Zwei-Tab-Web-Locks-Test (20.11.2026):** Neue isolierte manuelle Browserseite `public-demo/tests/backup-v4-web-locks-two-tabs-manual.html` prüft exklusive Sperre, Ablehnung eines zweiten Tabs, Freigabe und erneuten Erwerb – ohne App-Daten. Drei statische Prüfungen im separaten JavaScript-Harness bestanden (3/3). **Echter Zwei-Tab-Browserlauf und produktive Web-Locks-Integration weiterhin offen.** [Anleitung](PHASE1-WEB-LOCKS-ZWEI-TAB-TEST.md). `main`/Render unverändert, Phase 1 offen.

**Phase-1-Fortsetzung – Journal-Clear und Recovery-Sperre (20.11.2026):** Zwei weitere Regressionstests decken Journal-Löschfehler nach Restore-Schreibzugriffen und gleichzeitig gestartete Restore-/Recovery-Vorgänge innerhalb derselben JS-Instanz ab. **16/16 Recovery-Tests im separaten JavaScript-Harness bestanden**, kein offizieller Node-/Browser-/CI-Nachweis. Tabübergreifende Sperre bleibt offen. [Bericht](PHASE1-RECOVERY-CLEAR-LOCK-TESTS.md). `main`/Render unverändert; Phase 1 offen.

**Phase-1-Fortsetzung – Journal-Save-Validierung (20.11.2026):** `backup-v4-journal.js` weist unvollständige oder typfalsche Recovery-Snapshots nun bereits vor IndexedDB-Öffnung zurück (Fotos/Dokumente als Arrays, Haushaltsdaten und Archiv vorhanden). Drei Regressionstests ergänzt; **20/20 Journal-Tests im separaten JavaScript-Harness bestanden**, kein offizieller Node-/Browser-/CI-Test. Zusätzliche CI-Diagnose: Job-Schritte leer, Logs `404 BlobNotFound`; Fehlerursache weiter offen. [Bericht](PHASE1-JOURNAL-SAVE-VALIDIERUNG.md). `main`/Render unverändert, Phase 1 offen.

**Phase-1-Fortsetzung – Recovery-Retry-Regressionen (20.11.2026):** Zwei zusätzliche Tests für einmalig fehlgeschlagene Rollbacks bzw. Recovery-Aufrufe prüfen, dass das offene Journal erhalten bleibt, ein neuer Restore blockiert wird und der Retry den Originalzustand wiederherstellt. **14/14 Recovery-Tests im separaten JavaScript-Harness bestanden**, kein offizieller Node-/Browser-Test. GitHub Actions für den vorigen PR-Head: Runs `44702223537` und `44702223399` beide `failure`, Job-`steps` nicht verfügbar; Ursache offen. [Bericht](PHASE1-RECOVERY-RETRY-REGRESSION.md). Phase 1 offen, kein Merge/Deploy.

**Phase-1-Fortsetzung – Recovery-Fehler/Retry (20.11.2026):** Der isolierte Crash-Recovery-Browsertest prüft nun zusätzlich einen einmalig fehlgeschlagenen Rollback: offenes Journal bleibt erhalten, Startup-Gate bleibt gesperrt, erfolgreicher Retry stellt drei Testbereiche wieder her und löscht das Journal. Vier statische Prüfungen gegen die gespeicherte GitHub-Testseite im separaten JavaScript-Harness bestanden (4/4), Inline-Syntax geprüft. **Noch keine echte IndexedDB-/Browser-/CI-Abnahme.** [Prüfbericht](PHASE1-CRASH-RECOVERY-BROWSERTEST.md). Keine Änderung an `main`/Render; Phase 1 offen.

**Phase-1-Fortsetzung – fail-closed Recovery-Journal-Validierung (20.11.2026):** `public-demo/backup-v4-recovery.js` prüft nun vor dem ersten Rücksetzungs-Schreibzugriff die Struktur aller drei Snapshots einschließlich Haushaltsdaten und Archiv. Zwei Regressionstests prüfen unvollständige bzw. falsche Snapshots ohne Schreibzugriff und mit erhaltenem Journal. **12/12 Tests aus `tests/backup-v4-recovery.test.cjs` im separaten JavaScript-Prüf-Harness bestanden** (kein offizieller Node-/Browser-/CI-Lauf). [Bericht](PHASE1-RECOVERY-JOURNAL-VALIDIERUNG.md). `main`/Render unverändert; Phase 1 offen.

**Phase-1-Fortsetzung – simulierte Unterbrechung/Start-Gate (20.11.2026):** Isolierte Testseite `public-demo/tests/backup-v4-crash-recovery-manual.html` und statische Node-Testdatei `tests/backup-v4-crash-recovery-browser-page.test.cjs` angelegt. Szenario: Journal mit synthetischen Snapshots speichern, Teiländerung in separater IndexedDB, Reload, Startup-Gate zunächst gesperrt, Recovery, vollständige Rücksetzung und Journal-Clear prüfen. [Prüfbericht](PHASE1-CRASH-RECOVERY-BROWSERTEST.md). Syntax und wesentliche Bedingungen vorab geprüft; **kein echter Browser-Test, kein harter Prozessabsturz und kein bestätigter vollständiger CI-Lauf**. Keine Änderung an `main`/Render. Phase 1 offen.

**Phase-1-Fortsetzung – Journal-Browsertest (20.11.2026):** Neue isolierte Testseite `public-demo/tests/backup-v4-journal-manual.html` und drei statische Prüfungen in `tests/backup-v4-journal-browser-page.test.cjs`. Echte IndexedDB soll über Speichern, Reload, Readback, doppeltes `save()` mit `ConstraintError`, Schutz des Originals und Löschen/Wiederverwendung geprüft werden. Die JavaScript-Syntax und die wesentlichen statischen Bedingungen wurden vorab kontrolliert. **Kein realer Browser- oder vollständiger CI-Testlauf bestätigt.** Siehe [PHASE1-JOURNAL-BROWSERTEST.md](PHASE1-JOURNAL-BROWSERTEST.md).

**Phase-1-Fortsetzung – Journal-Überschreibschutz (20.11.2026):** Im bestehenden isolierten Prüfzweig wurde ein konkretes Recovery-Risiko behoben: `public-demo/backup-v4-journal.js` speichert das offene `pending`-Journal jetzt mit IndexedDB `add()` statt `put()`. Dadurch kann ein zweiter Save den für die Rücksetzung benötigten Snapshot nicht mehr überschreiben. Das Journal-Testdouble wurde angepasst, zwei Regressionstests ergänzt. Siehe [PHASE1-JOURNAL-UEBERSCHREIBSCHUTZ.md](PHASE1-JOURNAL-UEBERSCHREIBSCHUTZ.md). **Die neuen Tests sind noch nicht in einem vollständigen Node-/Browserlauf bestätigt.** Keine Änderung an `main`/Render, Phase 1 offen.


**GitHub-CI-Nachtrag (20.11.2026):** Auf PR #37 meldeten **Phase 1 isolated backup tests** (Run `44696395203`) sowie **Project quality checks** (Run `44696395164`) jeweils `failure`. Die einzelnen Jobs liefern `steps: null`; die Log-Abrufe ergeben 404 `BlobNotFound`. Ein konkreter Test- oder Codefehler ist damit **nicht** nachgewiesen; ein grüner CI-Status ebenso wenig. Die reale Browser- und iPhone-Abnahme bleibt offen.


> **Phase 1 – isolierter Staging-Browsertest vorbereitet (20.11.2026):** [PHASE1-BINAER-STAGING-BROWSERTEST-VORBEREITET.md](PHASE1-BINAER-STAGING-BROWSERTEST-VORBEREITET.md). Neuer Test nur mit eigener IndexedDB und fiktiven Dateien: Schreiben, Reload, SHA-256-/Metadaten-Readback, Manipulations-/Löschschutz und Bereinigung. Drei statische Testfälle im V8-kompatiblen Prüf-Harness gegen den gespeicherten GitHub-Inhalt bestanden (3/3); isolierter Workflow für Phase-1-PRs ergänzt, aber **kein realer Browser-, vollständiger Node-/CI- oder iPhone-Test nachgewiesen**. `main`/Render unverändert; Phase 1 offen.


> **Staging-Store-Testlauf 20.11.2026:** [PHASE1-51-LOKALE-TESTS-STAGING-STORE.md](PHASE1-51-LOKALE-TESTS-STAGING-STORE.md): **51/51** lokale Node-Tests bestanden, darunter sieben bestehende Tests des Binär-Staging-IndexedDB-Stores (simulierte Transaktionen). Kein vollständiger verifizierter Checkout, keine Browser-/CI-Abnahme.

> **Testlauf 20.11.2026:** [PHASE1-44-LOKALE-TESTS-JOURNAL-TRANSAKTIONEN.md](PHASE1-44-LOKALE-TESTS-JOURNAL-TRANSAKTIONEN.md): **44/44** lokal ausgeführte Node-Tests bestanden, darunter vier neue Journal-Envelope-Sicherheitsfälle und vier Journal-Transaktionstests mit IndexedDB-Testdouble. Kein verifizierter vollständiger Checkout, keine echte Browser-IndexedDB oder CI-Abnahme.

> **Journal-Envelope 20.11.2026:** [PHASE1-JOURNAL-ENVELOPE-GETTER-SCHUTZ.md](PHASE1-JOURNAL-ENVELOPE-GETTER-SCHUTZ.md): Äußere Journal- und Snapshot-Felder werden ohne Getter-Aufruf geprüft (`1a451488`); vier neue Tests (`a79dd6e9`) **noch nicht ausgeführt**. Letzter bestätigter lokaler Stand 36/36, vollständige CI-/Browser-Abnahme offen.

> **Journal-V2-Schutz 20.11.2026:** [PHASE1-JOURNAL-VERSTECKTE-FELDER-36-TESTS.md](PHASE1-JOURNAL-VERSTECKTE-FELDER-36-TESTS.md): Nicht aufzählbare und symbolische Felder sowie Array-Getter werden abgewiesen (`dd9ffb6e`, Tests `319bdb62`). **36/36 lokale Node-Tests bestanden**; vollständiger Checkout/CI/Browser-Abnahme offen.

> **Recovery-Ergebnis-Gate 20.11.2026:** [PHASE1-RECOVERY-ERGEBNIS-GATE-32-TESTS.md](PHASE1-RECOVERY-ERGEBNIS-GATE-32-TESTS.md): Ungültige Recovery-Ergebnisse sperren den App-Start; bei Tests entdeckten Promise-Fehler behoben (`7736c105`). **32/32 lokale Node-Tests bestanden**; vollständige GitHub-CI-/Browser-/iPhone-Abnahme offen.

> **Startup-Gate Race-Fix 20.11.2026:** [PHASE1-STARTUP-GATE-RACE-29-TESTS.md](PHASE1-STARTUP-GATE-RACE-29-TESTS.md): Veraltete Recovery-Ergebnisse können eine nachträgliche Sperre nicht mehr aufheben (`170c8683`), drei Regressionstests (`7a40e227`). **29/29 lokale Node-Tests bestanden**, vollständiger Git-Checkout/CI/Browser-Abnahme offen.

> **Startup-Gate 20.11.2026:** [PHASE1-STARTUP-GATE-26-TESTS.md](PHASE1-STARTUP-GATE-26-TESTS.md): Isoliertes fail-closed Start-Gate (`b89337e4`), sechs Tests (`c835a83c`), lokal **26/26** Node-Tests bestanden. Noch keine Einbindung in `index.html`, kein vollständiger Git-Checkout-/CI-/Browser-/iPhone-Nachweis.

> **Lokaler Testlauf 20.11.2026:** [PHASE1-RECOVERY-20-TESTS-LOKAL.md](PHASE1-RECOVERY-20-TESTS-LOKAL.md): 20/20 Tests der Recovery-Komposition und Journal-V2-Schemaprüfung in lokal rekonstruierter Node-22-Kopie bestanden. Kein verifizierter Checkout/CI-Lauf; echte IndexedDB-/Browser-/iPhone-Abnahme und vollständige Suite weiterhin offen.

> **Erster ausgeführter Testlauf 20.11.2026:** [PHASE1-RECOVERY-KOMPOSITION-LOKALER-TESTLAUF.md](PHASE1-RECOVERY-KOMPOSITION-LOKALER-TESTLAUF.md): Sieben Kompositions-Tests mit Node.js 22.16.0 in lokal rekonstruierter Kopie **7/7 bestanden**. Kein byteidentischer Checkout/CI-Nachweis, keine echte IndexedDB-/Browser-Abnahme. Vollständige Suite offen.

> **Restore-Fehler-Sperre 20.11.2026:** [PHASE1-RESTORE-FEHLER-STARTPRUEFUNG.md](PHASE1-RESTORE-FEHLER-STARTPRUEFUNG.md): Jeder fehlgeschlagene V2-Restore sperrt weitere Restores bis zur erneut erfolgreichen Start-Recovery (`0bb83dc3`), Integrationstest angepasst (`4ab590d3`). **Nicht ausgeführt**, Browser-Startup-Gate und echte IndexedDB-Abnahme offen.

> **Strikte Dokumentmetadaten 20.11.2026:** [PHASE1-STRICT-DOKUMENTMETADATEN-V2.md](PHASE1-STRICT-DOKUMENTMETADATEN-V2.md): V2-Recovery verlangt nun verpflichtend gehashte Dokumentmetadaten (`5ff35745`, `022cc832`); drei Manifesttests ergänzt (`f8c0a8f5`) und Kompositionsprüfung erweitert (`49bd0a63`). **Tests noch nicht ausgeführt.** Browser-/CI-/iPhone-Abnahme offen.

> **Recovery-Parallelität/Journal-Validierung 20.11.2026:** [PHASE1-RECOVERY-PARALLELITAET-JOURNAL-VALIDIERUNG.md](PHASE1-RECOVERY-PARALLELITAET-JOURNAL-VALIDIERUNG.md): parallele Restore-/Recovery-Aufrufe innerhalb der V2-Komposition blockiert (`6aa4c94c`, `9bed8d73`), Journal weist Sparse Arrays, zusätzliche Array-Felder und Getter zurück (`1ff3527b`). Sieben Tests ergänzt (`702fe16a`, `770320d4`), **noch nicht ausgeführt**. Browserintegration und CI-Abnahme offen.

> **Recovery-V2-Komposition 20.11.2026:** [PHASE1-RECOVERY-V2-KOMPOSITION.md](PHASE1-RECOVERY-V2-KOMPOSITION.md): Alle isolierten Adapter/Journal/Staging/Locks über einen expliziten Einstiegspunkt verbunden (`bc8c94b0`), Restore bis nach erfolgreicher Start-Recovery gesperrt (`76d34d98`), vier neue Tests (`6bc03320`) angelegt, **nicht ausgeführt**. Noch kein `index.html`-Startup-Gate für alle bestehenden Schreiboperationen; CI-/Browser-/iPhone-Nachweise offen.

> **Kritischer Journal-V2-Bugfix 20.11.2026:** [PHASE1-JOURNAL-V2-TRANSITIONSFIX.md](PHASE1-JOURNAL-V2-TRANSITIONSFIX.md): Überschriebener `onsuccess`-Handler verhinderte den persistierten `pending`→`cleanup`-Übergang; Handler-Verkettung korrigiert (`1afa9673`), vier neue Transaktions-Regressionstests (`d19eb76c`) angelegt, **nicht ausgeführt**. Echte IndexedDB-/Browser-Tests zwingend.

> **Echte IndexedDB-Adapter 20.11.2026:** [PHASE1-INDEXEDDB-ADAPTER-IMPLEMENTIERUNG.md](PHASE1-INDEXEDDB-ADAPTER-IMPLEMENTIERUNG.md): Foto-Store `images` (`235dc3ab`) und nativer Dokument-Store `documents` (`74873588`) als isolierte Snapshot-/Replace-Adapter implementiert. Neun Foto- und vier Dokumentadapter-Tests (`317b00e0`, `050c18e6`) angelegt, **noch nicht ausgeführt**. Echte IDB-Transaktionsprüfungen, kontrollierte V2-Komposition, Browser-/iPhone-Abnahme offen.

> **Recovery-Dokumentenbrücke 20.11.2026:** [PHASE1-RECOVERY-DOKUMENTENBRUECKE.md](PHASE1-RECOVERY-DOKUMENTENBRUECKE.md): Native Dokument-Snapshots werden vor Staging konvertiert und beim Rollback mit Metadaten rekonstruiert (`f5af1075`, `6ebb2584`); drei Integrationstests angelegt (`565921c7`), **noch nicht ausgeführt**. Die Bridge muss für echte Browserintegration verpflichtend sein; IndexedDB-Adapter, CI-/Browser-/iPhone-Nachweise offen.

> **Metadatenintegrität 20.11.2026:** [PHASE1-DOKUMENT-METADATEN-INTEGRITAET.md](PHASE1-DOKUMENT-METADATEN-INTEGRITAET.md): SHA-256 der kanonischen Dokumentmetadaten im V2-Manifest (`00d8b4ac`, `22922590`), fünf neue Manipulationstests (`706fe760`), **nicht ausgeführt**. Für produktive Recovery fehlen Pflichtmetadaten, echte Adapter, CI-/Browsernachweis und Authentifizierung/Verschlüsselung.

> **Dokumentmetadaten V2 20.11.2026:** [PHASE1-DOKUMENT-METADATENBRUECKE-V2.md](PHASE1-DOKUMENT-METADATENBRUECKE-V2.md): native `{file}`-Dokumente zu `{blob,metadata}` konvertierbar (`5e2ce50a`), Metadaten im Staging erhalten (`4f7af5f6`), sechs neue Tests angelegt (`0cb8fc95`), **nicht ausgeführt**. **Abnahmeblocker:** Metadaten nicht im SHA-256-Manifest, noch keine Recovery-/Browserintegration.

> **Haushaltsadapter 20.11.2026:** [PHASE1-HAUSHALTSADAPTER-UND-INTEGRATIONSGRENZEN.md](PHASE1-HAUSHALTSADAPTER-UND-INTEGRATIONSGRENZEN.md): Drei echte `localStorage`-Schlüssel einschließlich fehlender Werte abgesichert (`b1f09d71`), sieben synthetische Tests angelegt (`5aa6231d`). **Tests nicht ausgeführt, CI-Status leer.** Kritisch: Dokumentmetadaten fehlen noch im V2-Binär-Staging; echte Foto-/Dokumentadapter, Browser-/iPhone-Abnahme und Verschlüsselung offen.

> **Journal V2 / Cleanup 20.11.2026:** [PHASE1-JOURNAL-V2-CLEANUP.md](PHASE1-JOURNAL-V2-CLEANUP.md): separate persistente V2-IndexedDB, Zustände `pending`/`cleanup`, idempotentes Staging-Aufräumen und Recovery-Anpassung (`4137d681`, `fe7a4887`, `a4496606`, `1f3c469d`, `cbb61870`). Neun neue Journal-Schematests und Recovery-Cleanup-Test angelegt, **noch nicht ausgeführt**. Echte IndexedDB-/Browser-/iPhone-Tests und Adapter weiterhin offen.

> **Recovery-V2-Härtung 20.11.2026:** [PHASE1-RECOVERY-V2-HAERTUNG-ABNAHME.md](PHASE1-RECOVERY-V2-HAERTUNG-ABNAHME.md): Staging-Readback vor produktiven Schreibzugriffen (`50730806`), drei zusätzliche Tests (`6b29aa0c`), nun 12 Recovery-V2-Tests **angelegt, nicht ausgeführt**. CI-Statusabfrage ergab keine Statusmeldungen; kein nachgewiesener CI-Erfolg. Blocker: Staging-Orphans, V2-Journal, echte Adapter, Browser-/iPhone-Abnahme.

> **Recovery V2 20.11.2026:** [PHASE1-RECOVERY-V2-INTEGRATION.md](PHASE1-RECOVERY-V2-INTEGRATION.md): isolierter Koordinator mit Staging, Journal und Rollback (`86b7da2e`, `40965fcb`), neun neue synthetische Tests (`a18f238f`, `4b084164`). **Tests nicht ausgeführt; kein V2-Journal-Adapter, keine echten Haushalts-/Dokumentenadapter, kein Browsernachweis und keine Freigabe.**

> **Testautomatisierung 20.11.2026:** [PHASE1-STAGING-TESTAUTOMATISIERUNG.md](PHASE1-STAGING-TESTAUTOMATISIERUNG.md): sieben neue IndexedDB-Mock-Tests (`05daf11d`) und GitHub-Actions-Workflow für Node-22-Tests (`d5625555`). **Neue Tests nicht ausgeführt, CI-Ergebnis nicht bestätigt; echte Browser-/Crash-Tests und Recovery-V2-Integration offen.**

> **Größerer Phase-1-Block 20.11.2026:** [PHASE1-BINAER-STAGING-V2.md](PHASE1-BINAER-STAGING-V2.md): Binär-Staging-Koordinator mit SHA-256-Leseprüfung, separater atomarer IndexedDB-Store und acht synthetische Tests implementiert. **Neue Tests noch nicht ausgeführt, kein Browser-/Crashnachweis, keine App-Integration oder Freigabe.** Nächste Pakete: Testlauf, Journal-V2-Recovery, vollständige Browseradapter, Freigabeprüfung.

> **Binärmanifest-Testlauf 20.11.2026:** [PHASE1-BINAER-MANIFEST-V2-IMPLEMENTIERUNG.md](PHASE1-BINAER-MANIFEST-V2-IMPLEMENTIERUNG.md): **11/11** Node.js-Tests lokal bestanden, einschließlich strenger Prüfung unbekannter Felder und SHA-256-Format (`65490b48`, `3509a54f`). Kein CI/Browsertest, kein Staging/Restore und keine Freigabe.

> **Binärmanifest V2 20.11.2026:** [PHASE1-BINAER-MANIFEST-V2-IMPLEMENTIERUNG.md](PHASE1-BINAER-MANIFEST-V2-IMPLEMENTIERUNG.md): isoliertes SHA-256-Manifestmodul (`16d00272`) und neun Node-Tests (`83da9c69`) angelegt. **Tests noch nicht ausgeführt; kein Staging, kein Restore, keine Freigabe.**

> **Speicherinventar 20.11.2026:** [PHASE1-SPEICHER-INVENTAR-UND-RECOVERY-GRENZEN.md](PHASE1-SPEICHER-INVENTAR-UND-RECOVERY-GRENZEN.md) (Commit `66918085`): Drei relevante `localStorage`-Schlüssel, Foto-IndexedDB mit numerischen IDs/Blobs, separate Dokument-IndexedDB mit `file`, Journal-IndexedDB inventarisiert. V2 muss alle Schlüssel einschließlich nicht vorhandener Werte und sämtliche Binärdatensätze absichern. **Nur Inventar/Design, keine Implementierung oder Browserfreigabe.**

> **Binär-Snapshot-Vertrag 20.11.2026:** [PHASE1-BINAER-SNAPSHOT-SPEICHERVERTRAG.md](PHASE1-BINAER-SNAPSHOT-SPEICHERVERTRAG.md) (Commit `fc54d863`): V2-Architekturentwurf mit Staging, Manifest, Prüfsummen, Wiederanlauf und Freigabekriterien. Befund: Dokument-Codec liefert `Blob`, V1-Journal lehnt `Blob` bewusst ab. **Nur Entwurf; kein Code/Browser-Test für V2, keine Freigabe.**

> **Journal-Testlauf 20.11.2026:** Alle **15/15** Journal-Mock-Tests lokal unter Node.js v22.16.0 bestanden (einschließlich Binärdaten-Ablehnung). [PHASE1-JOURNAL-BINAERDATEN-SCHUTZ.md](PHASE1-JOURNAL-BINAERDATEN-SCHUTZ.md). Browserpersistenz, echte Foto-/Dokument-Recovery und Live-Integration weiterhin offen.

> **Journal-Binärdaten 20.11.2026:** [PHASE1-JOURNAL-BINAERDATEN-SCHUTZ.md](PHASE1-JOURNAL-BINAERDATEN-SCHUTZ.md): `backup-v4-journal.js` lehnt `Blob`, `ArrayBuffer`, TypedArrays und nicht unterstützte Objekte vor JSON-Größenschätzung ab (`635f5867`). Vier neue Tests (`f52bbb39`) **noch nicht ausgeführt**. Echte Foto-/Dokument-Recovery weiterhin nicht freigegeben; kein Deploy.

> **Journal-Testlauf 20.11.2026:** Alle **11/11** Journal-Mock-Tests lokal unter Node.js bestanden, einschließlich fehlender Snapshot-Schlüssel, Größenüberschreitung und zyklischer Daten. Siehe [PHASE1-JOURNAL-VOLLSTAENDIGKEIT-GROESSE.md](PHASE1-JOURNAL-VOLLSTAENDIGKEIT-GROESSE.md). **Echte Blob-/ArrayBuffer-Größen, Browserpersistenz und Live-Integration offen.**

> **Journal-Vollständigkeit 2026-11-20:** [PHASE1-JOURNAL-VOLLSTAENDIGKEIT-GROESSE.md](PHASE1-JOURNAL-VOLLSTAENDIGKEIT-GROESSE.md): `save()` lehnt unvollständige Snapshot-Sätze ab (`b8b5995`), drei neue Tests für fehlende Schlüssel, Übergröße und Zyklen (`4c66636`). **Neue Tests noch nicht ausgeführt.** Blob-/Binärgrößen und echte Browserpersistenz weiterhin ungeprüft. Kein Deploy.

> **IndexedDB-Transaktionsfehler 2026-11-19:** [PHASE1-JOURNAL-TRANSAKTIONSFEHLER-TESTS.md](PHASE1-JOURNAL-TRANSAKTIONSFEHLER-TESTS.md): fünf zusätzliche Mock-Tests für `oncomplete`, `onabort`, `onerror`, synchronen Transaktionsfehler und `QuotaExceededError` (`040abc8`). **5/5 lokal bestanden**. Echter Browser-/Speichermangeltest weiter offen; keine Live-Integration.

> **IndexedDB-Fehlerpfad 2026-11-19:** [PHASE1-JOURNAL-BLOCKED-OPEN-FIX.md](PHASE1-JOURNAL-BLOCKED-OPEN-FIX.md): Journal-Adapter schließt nach `onblocked` verspätet erfolgreich geöffnete Datenbankverbindungen (Commit `0056bafb`). Zwei zusätzliche Tests (`90c67fb6`), insgesamt **8/8 Node-Mock-Tests lokal bestanden**. Echter Browsertest weiterhin durch Navigationssperre offen; keine Live-Integration.

> **Chromium-Browsertest 2026-11-19:** [PHASE1-CHROMIUM-BROWSERTEST-BLOCKIERT.md](PHASE1-CHROMIUM-BROWSERTEST-BLOCKIERT.md): Playwright/Chromium 144 gestartet, aber lokale HTTP- und Datei-Navigation durch `ERR_BLOCKED_BY_ADMINISTRATOR` verhindert. **Browser-Integrationstest NICHT bestanden / nicht ausführbar in dieser Umgebung**. Isolierte Testseiten bleiben für manuelle Prüfung verfügbar. Keine Live-Änderungen.

> **IndexedDB-Browserintegration 2026-11-19:** [PHASE1-INDEXEDDB-RECOVERY-BROWSER-INTEGRATION.md](PHASE1-INDEXEDDB-RECOVERY-BROWSER-INTEGRATION.md): neue isolierte Browser-Testseite `public-demo/tests/recovery-indexeddb-integration-manual.html` (`7e5d0b0`) verbindet Lock, Recovery-Koordinator und echte IndexedDB-Teststores mit synthetischen Daten. **Browsertest noch nicht ausgeführt**; keine echte App-Integration, keine Verschlüsselung, kein Deploy. Nächster Schritt: Browser-Reload-/Recovery-Test ausführen und protokollieren.

> **Lock/Recovery-Testlauf 2026-11-19:** [PHASE1-LOCK-RECOVERY-TESTLAUF-4-FAELLE.md](PHASE1-LOCK-RECOVERY-TESTLAUF-4-FAELLE.md): vier kombinierte Integrationstests unter Node.js 22.16.0 **4/4 lokal bestanden** (simulierte Stores und Web Locks). Echte Zwei-Tab-/IndexedDB-/iPhone-Tests weiterhin offen. Kein Deploy oder Eingriff in App-Daten.

> **Mehrtab-Integration 2026-11-19:** [PHASE1-MEHR-TABS-INTEGRATIONSTEST.md](PHASE1-MEHR-TABS-INTEGRATIONSTEST.md): isolierte Zwei-Tab-Browser-Testseite `public-demo/tests/recovery-lock-multitab-manual.html` und vier synthetische Lock/Recovery-Integrationstests `tests/backup-v4-lock-recovery-integration.test.cjs` committed. **Neue Tests und echter Browsertest noch nicht ausgeführt.** Kein Deploy, keine UI-Integration. Nächster Schritt: Integrationstests lokal ausführen, zwei echte Tabs testen und Browser-Journal/Recovery gemeinsam prüfen.

> **Mehrtab-Sperre 2026-11-19:** [PHASE1-WEB-LOCKS-TEST.md](PHASE1-WEB-LOCKS-TEST.md): `public-demo/backup-v4-lock.js` und 7 Node-Tests (**7/7 lokal bestanden**), Commits `b656c28c`/`c74b7dcd`. Web Locks verweigern parallele Restore-Aufrufe; bei fehlender API wird sicher abgebrochen. **Noch keine Browser-Mehrtab-Tests oder UI-Integration**, kein Deploy. Nächster Schritt: zwei echte Tabs und Zusammenspiel mit Journal/Recovery testen.

> **Journal-Tests 2026-11-19:** [PHASE1-JOURNAL-TESTLAUF-UND-BROWSERTEST.md](PHASE1-JOURNAL-TESTLAUF-UND-BROWSERTEST.md): **6/6 lokale Node-Tests bestanden** mit simuliertem IndexedDB. Isolierte manuelle Browser-Testseite `public-demo/tests/recovery-journal-manual.html` auf Branch committed (`f21c641`), Testdatenbank getrennt. **Echter Browser-Reload-/iPhone-Test noch offen**; keine Live-Integration oder Verschlüsselung. Nächster Schritt: manuellen Browsertest ausführen und Mehrtab-Sperre prüfen.

> **IndexedDB-Journal 2026-11-19:** [PHASE1-INDEXEDDB-JOURNAL-ADAPTER.md](PHASE1-INDEXEDDB-JOURNAL-ADAPTER.md): Isolierter persistenter Journal-Adapter `public-demo/backup-v4-journal.js` und 6 Tests mit IndexedDB-Attrappe committed (`8e46a6e4`, `1c3ad7f5`). **Neue Tests noch nicht ausgeführt**, kein echter Browser-/Reload-/iPhone-Test, keine UI-Integration, keine Verschlüsselung, kein Deploy. Nächster Schritt: Tests ausführen, echte IndexedDB im Testprofil prüfen, Mehrtab-Sperre entwickeln.

> **Recovery-Journal 2026-11-19:** [PHASE1-RECOVERY-JOURNAL.md](PHASE1-RECOVERY-JOURNAL.md): Isolierter Journal-Koordinator `public-demo/backup-v4-recovery.js` und 10 synthetische Tests (**10/10 lokal bestanden**), Commits `302525de` / `b893a5e4`. Journal wird vor Schreibzugriff verlangt; offenes Journal blockiert weitere Restores; `recover()` kann Snapshots erneut zurückspielen. **Kein persistenter Browser-Adapter**, kein echter Crash-/iPhone-Test, keine Verschlüsselung und kein Deploy. Nächster Schritt: IndexedDB-Journal-Adapter, echte Browserfehler und Mehrtab-Sperre.

> **Restore-Entwicklung 2026-11-19:** [PHASE1-RESTORE-KOORDINATOR.md](PHASE1-RESTORE-KOORDINATOR.md): isolierter Koordinator `public-demo/backup-v4-restore.js` plus 8 lokale synthetische Tests (**8/8 bestanden**), Commits `c0c3eb2f` und `ad7eb06`. Vollständige Vorprüfung, Snapshots vor Schreibzugriff, Rollback-Versuch mit expliziter Fehlermeldung bei unvollständiger Rücksetzung. **Keine** Browser-Adapter/UI-Integration; Crash-Recovery und Verschlüsselung fehlen. Kein Deploy. Nächster Schritt: persistentes Recovery-Konzept und isolierte Browser-Adaptertests.

> **v4-Testlauf 2026-11-19:** [PHASE1-V4-TESTLAUF-20-FAELLE.md](PHASE1-V4-TESTLAUF-20-FAELLE.md): 20/20 lokale Node-Tests mit rekonstruierten Kopien der GitHub-Dateien erfolgreich; 4 neue Pakettests im Branch committed (`cff7a463`). Kein GitHub-CI-/iPhone-Test und kein Bytevergleich. Sicherheitslücken: fehlende authentifizierte Integrität/Verschlüsselung, unvollständige Schema-Prüfung und noch keine sichere Schreib-Restore-Logik. **Nächster Schritt:** isolierter Restore-Plan und Fehler-/Rollback-Tests. Kein Deploy.

> **Implementierung 2026-11-19:** [PHASE1-BACKUP-V4-IMPLEMENTIERUNG.md](PHASE1-BACKUP-V4-IMPLEMENTIERUNG.md): Isoliertes v4-Paket für Haushaltsdaten, Belegfotos und CSV/TXT-Dokumente sowie 8 neue Testfälle committed (`7f3b3ffc`, `886e36eb`). **Neue Tests noch nicht ausgeführt**, keine UI-Anbindung, keine Restore-Schreiblogik, keine Verschlüsselung, kein Deploy. Als Nächstes: Tests ausführen, Validator härten, Restore sicher planen.

> **Testnachweis 2026-11-19:** [PHASE1-TESTNACHWEIS-DOKUMENT-CODEC.md](PHASE1-TESTNACHWEIS-DOKUMENT-CODEC.md): Die aus GitHub gelesenen Codec-/Testdateien wurden lokal unter Node.js 22.16.0 ausgeführt: **8 bestanden, 0 fehlgeschlagen**. Kein GitHub-CI-, Browser- oder Gerätetest; noch keine UI-Integration oder vollständige Sicherung. Nächster Schritt: isolierte v4-Paketlogik für Haushaltsdaten + Fotos + Dokumente, anschließend Roundtrip-Tests.

> **Implementierung 2026-11-19:** `public-demo/backup-v4-documents.js` (Commit `c74b5c0`) und `tests/backup-v4-documents.test.cjs` (Commit `a47c984`) auf Planungsbranch ergänzt. Isolierter CSV/TXT-Codec für Dokumentmetadaten und Base64-Dateiinhalt mit Größen-/Typ-/ID-Prüfungen; **noch nicht** in `index.html` eingebunden und **kein** vollständiges Backup. Eine lokal erstellte Vorversion bestand 8/8 Node-Tests; **der exakt committed Stand wurde noch nicht separat ausgeführt**. Nächster Schritt: committed Testdatei ausführen, Randfälle prüfen, anschließend Version-4-Export und sichere Restore-Integration entwerfen. Kein Deploy/Live-Datenzugriff.

> **Prüfung 2026-11-19 – dokumentierte Backup-Lücke:** [PHASE1-BACKUP-VOLLSTAENDIGKEITSMATRIX.md](PHASE1-BACKUP-VOLLSTAENDIGKEITSMATRIX.md) belegt separate IndexedDB `haushaltsapp-demo-statement-docs-v1` für CSV/TXT-Kontoauszüge; JSON-Backup v1/v3 exportiert diese **nicht**, Restore importiert sie nicht. Nächster technischer Schritt: versioniertes vollständiges Backup inklusive Dokumenten (v4), sichere Wiederherstellung, synthetische Tests. Nur Code gelesen, **kein Test/Deploy**, keine Live-Daten verändert.

> **Bestandsaufnahme 2026-11-19:** [PHASE1-BESTANDSAUFNAHME-2026-11-19.md](PHASE1-BESTANDSAUFNAHME-2026-11-19.md) dokumentiert Quellcode-Befunde: Haushaltsdaten in localStorage, Belegfotos in IndexedDB, JSON-v1-Export ohne Fotos, JSON-v3-Fotoexport mit Archiv, Restore mit Rückfrage und nicht-atomarem Rollback. **Offen:** Dokumentenmodul, vollständige Datenmatrix, Verschlüsselung, synthetischer Roundtrip und zweites Gerät. Keine Tests/Deploys in diesem Schritt.

> **Planungsupdate 2026-11-19:** Der phasenübergreifende [Masterplan und die übertragbare Projektübergabe](MASTERPLAN-UND-UEBERGABE-2026-11-19.md) sind auf Branch `docs/phase1-sicherung-uebergabe-2026-11-19` ergänzt. **Nächste Aufgabe:** Bestandsaufnahme `public-demo/` (Export, Import, IndexedDB, Belegfotos, Navigation), dann zentrale Backup-Bedienung mit vollständigem Backup als Standard. Keine Live-Änderung, keine bestätigte vollständige Wiederherstellung, keine echten Finanzdaten. Die bisherigen technischen Notizen unten bleiben erhalten.

**Stand:** 2026-11-19. **Branch:** `fix/finanzen-variable-budget-plan-2026-11-19` (Release-10-Kandidat, nicht gemergt). **Repository:** `cstaudy/Haushaltsapp`.

## Auftrag und unveränderliche Produktentscheidungen

Eine zuverlässige Haushalts-Finanzapp für den Projektinhaber und seine Freundin, **beide mit iPhone**. Zuerst **genau zwei private Testkonten**, danach auf ausdrücklichen Wunsch **ein gemeinsamer Haushalt**. Private Einträge dürfen nicht automatisch geteilt werden. Keine dritte Person, keine offene Registrierung, kein öffentlicher Test. **VKB / Volkskreditbank Österreich** muss auch ohne Bank-API als manuelles Konto anlegbar sein. Zuerst nur **erfundene Testdaten**. Qualität, Geldkorrektheit, Datenschutz und iPhone-Nutzbarkeit vor Funktionsumfang.

## Was tatsächlich existiert

- `mobile/`: Expo SDK 54, React Native, lokale SQLite-Finanzlogik (`mobile/src/database.js`), Oberfläche (`mobile/App.js`), Belege, Buchungsjournal, Storno, Umbuchungen, Budgets, manuelle Finanzkonten.
- `mobile/src/SharedHouseholds.js` und `mobile/src/householdApi.js`: gesonderter Entwicklungsbereich für private und gemeinsame API-Buchungen, Sitzungen und Synchronisierungswarteschlange. **Nicht mit der vollständigen lokalen Finanz-App gleichsetzen.**
- `backend/server.js`: Node 22, `node:sqlite`, Entwicklungs-API für Registrierung, Anmeldung, private und gemeinsame Buchungen, Haushalte, Einladungen, Rollen und Autorisierung.
- `backend/pilot.test.js`: Tests für geschlossene Pilotzugänge. `backend/test.js`: API-/Rechte-/Buchungstests.
- `mobile/tests/sqliteIntegration.test.cjs`: Integrationstests mit Node-SQLite-Adapter. `.github/workflows/mobile-unit-tests.yml`: Node-22-Testworkflow.
- Zwei-Personen-Allowlist über `PILOT_ALLOWED_EMAILS` (zwei verschiedene E-Mail-Adressen). Bei nichtlokaler Bindung (`DEV_HOST`) ohne Allowlist verweigert der Server den Start. Bereits angemeldete, nicht erlaubte Identitäten werden bei authentifizierten Anfragen blockiert.
- `EXPO_PUBLIC_REQUIRE_HTTPS=1` verlangt im API-Client eine HTTPS-Basisadresse (nur URL-Schema-Prüfung).

## Nicht nachgewiesen / nicht fertig

- **CI bestätigt (2026-11-17):** GitHub Actions „Project quality checks“ mit Backend-Integrationstests und statischen PWA-Prüfungen erfolgreich (Runs 43985322364, 43985335177). Keine E2E-/iPhone-Abnahme.
- Kein geprüfter, gehärteter und TLS-gesicherter Pilotserver; keine Bereitstellung mit den echten beiden erlaubten Adressen.
- Kein nachgewiesener TestFlight-Build oder Test auf zwei echten iPhones.
- Keine vollständig integrierte Synchronisierung aller Funktionen der lokalen Finanz-App mit dem Backend.
- Keine bestätigte VKB-Online-Bankanbindung; **manuelle Kontoanlage** ist das Ziel.
- Keine Freigabe für echte Bankdaten oder produktive Nutzung.

## Sicherheitskritische Hinweise

- Die Allowlist ist **optional** im lokalen Entwicklungsmodus. Sie muss bei Pilotbetrieb ausdrücklich konfiguriert sein; nicht aus dem Code auf tatsächliche Aktivierung schließen.
- Der Server gibt Einladungstokens im Entwicklungsmodus als `development_token` zurück. Vor öffentlicher Erreichbarkeit durch sicheres Einladungsverfahren ersetzen.
- Ein HTTPS-URL-Check ist **keine** TLS-/Hosting-Sicherheitsprüfung.
- Änderungen am Backend erfordern Berechtigungs-/Negativtests, besonders für fremde Konten, bestehende Sitzungen, private Details und widerrufene Mitgliedschaft.

## Sofortiger Wiedereinstieg in neuem Chat

> Wir entwickeln `cstaudy/Haushaltsapp` auf GitHub weiter. Lies zuerst `docs/UEBERGABE.md`, `docs/ENTWICKLUNGSPLAN.md` und `docs/geschlossener-zwei-personen-test.md`. Arbeite danach den nächsten offenen technischen Schritt ab, ändere den Code und Tests auf GitHub, überprüfe soweit möglich den Teststatus und aktualisiere **nach jeder Änderung** beide Dateien (Übergabe und Entwicklungsplan). Behaupte keine erfolgreichen Tests oder Builds ohne Beleg. Nur zwei private iPhone-Testkonten (ich und meine Freundin), später freiwillig gemeinsamer Haushalt; VKB muss manuell anlegbar sein; vorerst keine echten Finanzdaten.

## Regel für jede weitere Aktualisierung

1. Änderung implementieren, passende Tests ergänzen und tatsächlichen Prüfstatus benennen.
2. In dieser Datei festhalten: **Datum, geänderte Dateien, Ergebnis, Commit(s), offene Risiken, unmittelbar nächster Schritt**.
3. `docs/ENTWICKLUNGSPLAN.md` mit erledigten/offenen Punkten aktualisieren.
4. Dem Nutzer nach jedem Arbeitsschritt die Links zu **beiden** Dateien und eine knappe Zusammenfassung geben.

## Letzter dokumentierter Schritt (2026-11-16)

**Dateien:** `backend/server.js`, `backend/pilot.test.js`, `backend/package.json`, `mobile/src/householdApi.js`, `docs/geschlossener-zwei-personen-test.md`, `.github/workflows/backend-tests.yml`.

**Ergebnis:** Bestehender GitHub-Actions-Backendworkflow um explizite Syntaxprüfung von `backend/pilot.test.js` ergänzt (Commit `7d8e29c761f67b3ea53edfc959dcc026cf17ce05`). Zwei-Personen-Allowlist, Prüfung auch bestehender Sitzungen, Verbot von Code-Einladungen im Pilotmodus, Zwei-Mitglieder-Grenze, Startverweigerung bei Netzwerkbindung ohne Allowlist, optionaler HTTPS-Zwang im mobilen API-Client und Backend-Pilottests. **Tests und reale Bereitstellung noch nicht nachgewiesen.**

**Nächster Schritt:** Backend-Pilottests tatsächlich ausführen/verifizieren (bestehender Workflow `.github/workflows/backend-tests.yml` mit Push- und manuellem Auslöser); insbesondere sicherstellen, dass der geschlossene Modus keine offenen Wege zur Erstellung weiterer Haushalte/Benutzer zulässt. Danach iPhone-tauglichen, TLS-geschützten Testbetrieb und die Trennung privat/gemeinsam Ende-zu-Ende prüfen.

## Aktualisierung 2026-11-16 – Pilotzugänge, ein Haushalt, Datenschutztests

**Commits:** `fa0441c54ae503f1e1132aa2e540ba1bd85875f0`, `00e547244dff00f6f5a27339ca75c6eba8ee92e0`, `906ffcb7565442bd3435f35868939c9092a4570d`.

**Geänderte Dateien:** `backend/server.js`, `backend/pilot.test.js`.

**Ergebnis:** Fehlerhafte Escape-Sequenzen in der E-Mail-RegEx für `PILOT_ALLOWED_EMAILS` korrigiert (die vorherige RegEx hätte gültige Adressen nicht akzeptiert). Im Pilotmodus darf es nur **einen gemeinsamen Haushalt** geben; Prüfung erfolgt in der bestehenden `BEGIN IMMEDIATE`-Transaktion. Neue Tests prüfen, dass beide Nutzer keinen zweiten Haushalt erstellen, private Buchungen nur dem Autor erscheinen und ausdrücklich gemeinsame Buchungen beiden Mitgliedern angezeigt werden.

**Prüfstatus:** Code auf GitHub gespeichert; kein nachgewiesener erfolgreicher GitHub-Actions- oder lokaler Node-Testlauf. TestFlight, echte iPhones, TLS und produktive Freigabe stehen aus.

**Offene Risiken:** Einladungs-Token erscheint im Entwicklungs-API-Response; Pilotserver ist noch nicht sicher bereitgestellt. Backend und umfangreiche lokale SQLite-Finanzfunktionen sind noch nicht vollständig vereinheitlicht. Bei vorhandenen Entwicklungsdaten kann der Pilotmodus wegen bereits vorhandener Haushalte neue Haushalte blockieren; vor Pilotstart eine saubere Testdatenbank verwenden und Daten nicht unbesehen löschen.

**Unmittelbar nächster Schritt:** Backend-Workflow-Ergebnisse prüfen und Fehler beheben, insbesondere `backend/pilot.test.js` mit `PILOT_ALLOWED_EMAILS` und private/gemeinsame Sichtbarkeit. Danach sichere Einladung ohne Token im Response und geschützten iPhone-Testbetrieb vorbereiten.

## Aktualisierung 2026-11-16 – vertrauliche Buchungen und Mitgliedschaftsentzug

**Commits:** `254460a965a154436e6558996e8c9a195dffbf18`, `a9020547268bf36c69c331ee89d0c3db4092a2c7`, `33a0cea867e7056b4d076286a13cc1aa0c4d6380`.

**Geänderte Dateien:** `backend/pilot.test.js`, `backend/server.js`, `docs/geschlossener-zwei-personen-test.md`.

**Ergebnis:** API-Pilottests für `private_shared_funds`: Betrag bleibt im gemeinsamen Haushalt sichtbar, Händler, Kategorie, Notizen, Autor und Sichtbarkeitskennzeichnung werden für die andere Person nicht offengelegt. Nach Entfernung eines Mitglieds sollen Lese- und Schreibzugriffe auf den Haushalt mit HTTP 403 scheitern, während persönliche Daten weiter erreichbar sind. Serverstart auf einer nichtlokalen Adresse erfordert zusätzlich zu `PILOT_ALLOWED_EMAILS` die Bestätigung `PILOT_BEHIND_HTTPS_PROXY=1`.

**Prüfstatus:** GitHub-Codeänderungen erfolgreich gespeichert. **Keine bestätigte erfolgreiche Ausführung** der neuen Tests, kein bereitgestellter TLS-Reverse-Proxy, keine echte iPhone-Abnahme. Die Proxy-Bestätigung überprüft TLS **nicht** automatisch.

**Offene Risiken:** Entwicklungseinladungen geben Token weiterhin im API-Response zurück; bestehender Server ist nicht produktionsgehärtet. Testlauf, reale Verschlüsselung, Sitzungsentzug und Ende-zu-Ende-Synchronisation sind vor privatem Pilotbetrieb zu verifizieren.

**Nächster Schritt:** Backend-Pilot- und Rechteprüfungen ausführen/verifizieren, Fehler beheben, Einladungstokens aus produktionsähnlichen Antworten entfernen und einen sicheren Einladungszustellungsweg definieren.

## Aktualisierung 2026-11-16 – Vorbereitung der Registrierung auf zwei iPhones

**Commits:** `2d27a9ff15859c46c83285c54cb9fa9831225ce1`, `0f5512bb71f242ce469b1b604ba8f2db138d84d2`, `61974d4a40bc270ba6c08811882479c3943d1799`, `1d776320c5505adf4c595391218d0aed0e62bc63`, `a50e10b47eb8ea2b35ac6654677b30be811aaf3e`, `40ee101e4e3cd68e1fc0bbb2af7e451bbe51ce8c`.

**Geänderte Dateien:** `backend/server.js`, `backend/pilot.test.js`, `mobile/src/householdApi.js`, `mobile/src/SharedHouseholds.js`, `docs/geschlossener-zwei-personen-test.md`.

**Ergebnis:** Geschlossene Registrierung erfordert nun zusätzlich zur Zwei-E-Mail-Allowlist zwei individuelle, mindestens 24 Zeichen lange `PILOT_SETUP_CODES`, positionsgleich zu den E-Mails; fehlende/ungültige Konfiguration verhindert Backend-Start. Der Registrierungsendpunkt prüft den passenden persönlichen Code mit `timingSafeEqual`; die mobile Registrierungsoberfläche besitzt ein verdecktes Eingabefeld. Negativtests für fehlende/vertauschte Codes ergänzt. Fehlende `request_id`-Werte in Pilot-Buchungstests korrigiert.

**Prüfstatus:** Commits auf GitHub gespeichert. Kein bestätigter erfolgreicher Testlauf, kein gehosteter TLS-Server, kein iOS-TestFlight-Build. **Noch nicht für echte Anmeldung auf den iPhones freigegeben.**

**Nächster Schritt:** GitHub Actions für `backend-tests.yml` und `mobile-unit-tests.yml` tatsächlich auswerten; gegebenenfalls Fehler beheben. Danach sichere HTTPS-Hosting-Konfiguration und Zwei-Personen-Registrierung Ende-zu-Ende testen. Nicht nach echten E-Mail-Adressen oder Geheimnissen im Chat fragen, solange kein sicherer Bereitstellungsweg vorhanden ist.

## Aktualisierung 2026-11-16 – Startkonfigurationstests und iPhone-Abnahme

**Commits:** `31e902376b8bd1c4e9cc6af62dd4cb1c36333ef7`, `a5d1e9e32fa81a3979eaaf7123ec79a92afea37a`, `be1c750d24b2d81da9610db6f042bf78d3b613a0`, `47f00648ed5097638cd69df6358ba2a60f128713`.

**Geänderte Dateien:** `backend/pilot-config.test.js` (neu), `backend/package.json`, `.github/workflows/backend-tests.yml`, `docs/ERSTER-IPHONE-TEST.md` (neu).

**Ergebnis:** Neue eigenständige Node-Tests starten das Backend in isolierten Unterprozessen und prüfen das sichere Scheitern bei fehlenden/identischen Pilot-Setup-Codes, fehlender Netzwerk-Proxy-Bestätigung und fehlender E-Mail-Allowlist. Diese Tests laufen nun bei `npm test` mit und werden von GitHub Actions auf Syntax geprüft. Ausführliche iPhone-Abnahmecheckliste mit Registrierung, privaten/gemeinsamen Buchungen, vertraulichen Details, Entzug, Offline-Test und manuellem VKB-Konto erstellt.

**Prüfstatus:** Änderungen in GitHub committed; **kein bestätigter erfolgreicher CI-Testlauf**, keine sichere Bereitstellung, kein TestFlight-Build. Noch keine iPhone-Anmeldung freigegeben.

**Nächster Schritt:** Tatsächliche CI-Ergebnisse für Backend und Mobile prüfen; eventuelle Fehler beheben; sichere Einladungszustellung und HTTPS-Hosting implementieren; erst danach echte Geräteanmeldung anhand `docs/ERSTER-IPHONE-TEST.md`.

## Aktualisierung 2026-11-16 – Wiederholungs- und Testlaufprüfungen

**Commits:** `0819c5a1fdc6b16384541c2e2d5823f4de063519`, `f0656b204857e8a34ca8b9cc4021a3562b17068b`.

**Geänderte Dateien:** `backend/pilot.test.js`, `docs/ERSTER-IPHONE-TEST.md`.

**Ergebnis:** Integrationstests prüfen jetzt, dass Wiederholungen privater und gemeinsamer Buchungsanfragen mit identischer `request_id` dieselbe Buchung liefern (HTTP 200 statt zweitem INSERT) und dass ein anderer Betrag bei gleichem Schlüssel HTTP 409 ergibt. Die Geräte-Testanleitung enthält konkrete Schritte zur Überprüfung von GitHub Actions und `npm test` mit Node 22.

**Prüfstatus:** Commits auf GitHub gespeichert. Abfrage von Workflow-Läufen für den letzten Commit ergab **keine zugeordneten Pull-Request-Läufe**; das beweist weder Erfolg noch Fehlschlag der Push-Workflows. **Kein bestätigter erfolgreicher Testlauf** und noch keine iPhone-Freigabe.

**Nächster Schritt:** GitHub Actions unter `https://github.com/cstaudy/Haushaltsapp/actions` direkt prüfen oder `cd backend && npm test` mit Node 22 in vertrauenswürdiger Umgebung ausführen. Danach Fehler beheben, sichere Einladung und HTTPS-Bereitstellung fertigstellen, iPhone-Build erstellen und erst dann die beiden Pilotkonten anmelden.

## Aktualisierung 2026-11-16 – persönliche Einladungen im angemeldeten Konto

**Commits:** `2f420d218278f1353409d3ea90b9d99446748399`, `08ca65eda48356a286e74fae90f669fd08e71586`, `c55b27090b4da762426faf904468127a29cd09e2`, `a9d48a6561b2d68b196ea41103136dd516cb78e4`, `f6c53df3cecbb514681901d78e729dd6680471f8`.

**Geänderte Dateien:** `backend/server.js`, `backend/pilot.test.js`, `mobile/src/householdApi.js`, `mobile/src/SharedHouseholds.js`, `docs/ERSTER-IPHONE-TEST.md`.

**Ergebnis:** Im geschlossenen Zwei-Personen-Pilot gibt die Einladungserstellung keinen `development_token` mehr zurück. Neue authentifizierte Endpunkte `GET /invitations/inbox` und `POST /invitations/accept-by-id` liefern nur an die eingeladene E-Mail gebundene Einladungen bzw. erlauben nur deren Annahme. Mobile Oberfläche enthält **Meine Einladungen laden** und **Einladung annehmen**. Tests decken fehlende Token-Exposition, isolierte Posteingänge, unberechtigte Annahme und Einmaligkeit ab.

**Prüfstatus:** GitHub-Commits erfolgreich; **kein bestätigter erfolgreicher Node-/GitHub-Actions-Testlauf**, kein HTTPS-Testserver und kein installierter iPhone-Build. Code ist nicht gleich Gerätefreigabe.

**Offene Risiken:** Der alte Entwicklungs-Code-Einladungsweg bleibt für lokale Nicht-Pilot-Umgebungen vorhanden. Die mobile Oberfläche zeigt auch noch Entwicklungs-Code-Bedienelemente, die im geschlossenen Pilot 403 liefern; diese vor TestFlight ausblenden. Authentifizierung/Session-Sicherheit und tatsächliche Synchronisierung auf Geräten müssen noch verifiziert werden.

**Nächster Schritt:** CI-Teststatus real prüfen, mobile Einladungselemente für geschlossenen Pilot aufräumen, sichere HTTPS-Infrastruktur und TestFlight vorbereiten. Abnahme in `docs/ERSTER-IPHONE-TEST.md`.

## Aktualisierung 2026-11-16 – mobile Einladung geschlossen

**Commits:** `c471528890563a88bd8678232cebfec8c58b9f3b`, `8a59c0768869f823f8c96595cef507967e13bb0f`, `abad66774c2e197c3810c7687732f26704df545b`.

**Geänderte Dateien:** `mobile/src/SharedHouseholds.js`, `backend/pilot.test.js`, `docs/ERSTER-IPHONE-TEST.md`.

**Ergebnis:** Mobile Oberfläche bietet berechtigten Haushaltsmitgliedern jetzt **Persönlich einladen** per E-Mail an; eingeladenes Mitglied verwendet **Meine Einladungen laden** und **Einladung annehmen**. Veraltete mobile Entwicklungscode-Schaltflächen entfernt. Zusätzliche Integrationstests prüfen, dass Einladungs-Posteingang eine gültige Anmeldung voraussetzt und akzeptierte Einladungen verschwinden. Konkreter Ablauf in der Geräte-Abnahmeliste beschrieben.

**Prüfstatus:** GitHub-Commits gespeichert. GitHub-Repository ist in der lokalen Ausführungsumgebung nicht über Netzwerk erreichbar; **kein erfolgreicher Node-Testlauf oder iPhone-Build bestätigt**. Weiterhin keine Testfreigabe für echte Finanzdaten.

**Nächster Schritt:** GitHub-Actions-Ergebnisse verifizieren und Fehler beheben; sichere HTTPS-Bereitstellung mit Pilot-Secrets und geschlossene iOS-Verteilung vorbereiten; anschließend Zwei-iPhone-Abnahme nach Checkliste.

## Aktualisierung 2026-11-16 – lokale Banknamen für iPhone-Test

**Commits:** `97403c3a771b8cf96d429d66599ddfd4bf8bcc01`, `76d9ba5d88a358b1a2fbd371775a59e0a69498f9`.

**Dateien:** `mobile/src/database.js`, `mobile/App.js`.

**Ergebnis:** Finanzkonten erhalten optionales `bank_name`-Feld mit additiver SQLite-Migration. Bankname (z. B. VKB) kann beim Anlegen und Bearbeiten eingegeben und gespeichert werden. Bestehende Konten erhalten einen leeren Banknamen. Keine Bank-API und keine Onlinebanking-Anmeldedaten.

**Prüfstatus:** Änderungen in GitHub committed; weder Expo-Go-Gerätetest noch CI-Erfolg nachgewiesen. Die Datenbankänderung ist noch auf einem echten iPhone zu verifizieren. Echte Bankdaten erst nach bestätigter Speicherung, Backup und Sicherheitsprüfung verwenden.

**Nächster Schritt:** Darstellung des Banknamens in Kontenlisten und einfache Einrichtung prüfen, mobile Tests ausführen, dann Expo-Go-Test auf iPhone starten. Für Expo Go ist ein laufender Metro/Expo-Entwicklungsserver erforderlich (Windows oder Mac möglich); keine kostenpflichtige Apple-Developer-Mitgliedschaft nötig. Zwei-Geräte-Synchronisierung bleibt ohne erreichbaren Backend-Dienst offen.

## Aktualisierung 2026-11-16 – Windows/Expo-Go-Einstieg

**Commits:** `26e02b809add048d08d5ee66f4c2152c67d5c687`, `27a938a8c60de60acb7ba8b94628fdbbbcbce843`.

**Dateien:** `mobile/App.js`, `docs/WINDOWS-IPHONE-START.md`.

**Ergebnis:** Kontenübersicht zeigt nun gespeicherten Banknamen und kennzeichnet Kontostände als manuell erfasst. Windows-PowerShell-Anleitung für Node.js, ZIP-Download, `npm install`, `npx expo start --go`, QR-Code und lokalen iPhone-Test erstellt. Kein kostenpflichtiges Apple-Developer-Abo erforderlich.

**Teststatus:** Commits erstellt; tatsächlicher Expo-Start und iPhone-Test noch nicht durchgeführt. Keine bestätigten CI-Ergebnisse. Benutzer hat Windows-PC. **Erste Tests nur mit fiktiven Beträgen**, keine echten Bankdaten vor Sicherheits- und Backup-Prüfung. Expo Go ersetzt keinen sicheren Backend-Dienst für gemeinsame Live-Daten.

**Nächste Schritte:** Nutzer startet `docs/WINDOWS-IPHONE-START.md` auf Windows; Fehler-Screenshots aus Expo/PowerShell analysieren; SQLite-Migration und persistente Banknamen auf iPhone bestätigen; danach Sicherheits- und Synchronisationskonzept.

## Aktualisierung 2026-11-16 – Kategorien bearbeiten vor iPhone-Test

**Commits:** `6c122c99bc1dffd328467990a85c4e034b806334`, `dc6b73a8ed1591f2fc7b84af1b2f02dcacbe762c`.

**Dateien:** `mobile/src/database.js`, `mobile/App.js`.

**Umgesetzt:** Haupt- und Unterkategorien lassen sich in der lokalen iPhone-Oberfläche umbenennen. Die Änderung aktualisiert nur den Kategorienamen; referenzierende Buchungen behalten ihre Kategorie-ID. Doppelte Namen innerhalb derselben Ebene und der unklare Name `Sonstiges` werden bei Neuanlage/Umbenennung abgelehnt.

**Status:** GitHub-Commits erstellt; keine bestätigten CI- oder iPhone-Tests. Kategorien-Sortierung, Bearbeiten bestehender Buchungen und umfassende individuelle Privat/Gemeinsam-UX sind noch offen. Bestehende Privat-/Gemeinsam-Synchronisation ist eine separate Backend-Funktion und ohne laufenden Dienst nicht verfügbar.

**Nächste Schritte:** iPhone-UI und Kategorie-Umbenennung auf Windows/Expo Go prüfen; Bearbeitungsabläufe für Einnahmen/Ausgaben/Fixkosten/Abos vervollständigen; klare Eigentums-/Sichtbarkeitskennzeichnung im gesamten Produkt einheitlich machen; Datenschutz und Backup vor echten Kontodaten prüfen.

## Aktualisierung 2026-11-16 – Abonnements getrennt anzeigen

**Commit:** `56debf664e329bef6fcf12fb0f6e9c2d8e8ac5e1`.

**Datei:** `mobile/App.js`.

**Ergebnis:** Die lokale Fixkostenansicht zeigt Einträge der Kategorie `Abonnements` separat von weiteren regelmäßigen Zahlungen. Bestehende Bearbeitungsbuttons und Datenspeicherung bleiben unverändert. Die gemeinsame monatliche Fixkostensumme enthält weiterhin beide Gruppen; kein Datenbankschema geändert.

**Status:** Änderung auf GitHub committed, aber weder Syntax-/CI-Test noch iPhone-Lauf bestätigt. Die Einteilung erfolgt nur anhand der Hauptkategorie `Abonnements`; echte Vertragsverwaltung, Kündigungsfristen und automatische Bankbuchungen sind nicht implementiert.

**Nächste Schritte:** Expo-Go-Start auf Windows, Bildschirm und Gruppierung überprüfen; anschließend Abo-spezifische Felder (Intervall, Fälligkeit, Kündigung) sorgfältig planen und weitere Bearbeiten-Funktionen vervollständigen. Datenschutzprüfung vor echten Daten.

## Aktualisierung 2026-11-16 – Abo-Zusammenfassung und verständlicher Leerzustand

**Commit:** `a490d751b5e5c9ee3aaadee317b9e0216116a7b1`.

**Datei:** `mobile/App.js`.

**Ergebnis:** Fixkostenansicht zeigt Anzahl der Abonnements, separate monatliche Abo-Summe und monatliche Summe anderer Fixkosten. Wenn keine Abos vorhanden sind, erscheint eine konkrete Anleitung zum Erfassen. Beträge sind ausdrücklich als Planwerte gekennzeichnet. Keine Änderung am Datenschema oder an vorhandenen Einträgen.

**Prüfstatus:** GitHub-Commit vorhanden; Expo-/iPhone-Test und CI nicht bestätigt. Kategorien-basierte Zuordnung bleibt auf exakten Kategorienamen `Abonnements` begrenzt. Noch keine echte Abo-Vertragsverwaltung und keine synchronisierten gemeinsamen iPhone-Daten.

**Nächste Schritte:** Expo-Go-Test auf Windows durchführen; private/gemeinsame Ansichten und Bearbeitungsabläufe vereinheitlichen; Kategorienuntergruppen für Abos berücksichtigen; sichere Datensicherung vor realen Finanzdaten prüfen.

## Aktualisierung 2026-11-16 – JSX-Reparatur und Privatsphäre-Hinweis

**Commits:** `9ebe61fcf6e0a080b4c7ceab3222ef31dba81507`, `84f6a004e1cf4ee627c6044efc18489a72c3d319`.

**Datei:** `mobile/App.js`.

**Änderungen:** JSX-Syntaxfehler in der Abonnementliste korrigiert (vorher irrtümlich `map(...):null` statt gültigem `map(...)`). Das Buchungsjournal erklärt nun ausdrücklich, dass die angezeigten Buchungen nur lokal auf dem Gerät gespeichert sind und nicht automatisch mit der Partnerperson geteilt werden; gemeinsamer Haushalt ist ein separater Bereich.

**Tests:** Änderungen committed, jedoch keine nachgewiesene Metro-/Expo-Ausführung, kein iPhone-Test und keine bestätigte CI. Das war eine gezielte Codekorrektur, keine vollständige JSX- oder Sicherheitstestfreigabe.

**Nächste Schritte:** Windows-Expo-Go-Start nach `docs/WINDOWS-IPHONE-START.md` durchführen, Laufzeitfehler prüfen, vollständige Privat/Gemeinsam-Datenflüsse und Bearbeitung bestehender Buchungen umsetzen. Vor realen Bankdaten Backup und Datenschutz verifizieren.

## Aktualisierung 2026-11-16 – mobile Browser-Vorschau (ohne Hosting)

**Commits:** `54945414179e913557f10d66cd50fc5538318111`, `511d8b55c99e101a5cd63acbe057c81ecee3a425`.

**Datei:** `docs/browser-test/index.html`.

**Ergebnis:** Eigenständige mobilfreundliche HTML/JavaScript-Vorschau für Startseite, Konten (Bankname und manueller Stand), Einnahmen/Ausgaben, Fixkosten/Abos, konkrete Kategorien und Privat/Gemeinsam-Kennzeichnung. Beispieldaten, Bearbeiten/Anlegen, lokale Browser-Speicherung; keine echten Konten, keine Authentifizierung und keine Synchronisierung. Startseite ohne irreführenden Anlegen-Button.

**Sicherheits-/Hostingstatus:** Repository ist **privat**. Es wurde **keine öffentliche Website und kein Hosting** eingerichtet. Daher existiert noch **kein verifizierter direkt öffnender iPhone-Link**. GitHub-Dateiansicht ist keine laufende Web-App. Veröffentlichung einer Vorschau erst nach ausdrücklicher Zustimmung; keine echten Finanzdaten in dieser Demo. Browser-Prototyp ist technisch getrennt von der Expo-App und nicht automatisch mit ihr synchronisiert.

**Teststatus:** Dateien in GitHub committed, aber keine bestätigte Ausführung im Browser oder auf dem iPhone. Nächster Schritt: Nutzer entscheidet, ob ein öffentlich erreichbarer Link für eine **rein fiktive Demo** erlaubt ist oder eine private Bereitstellung bevorzugt wird. Danach Hosting einrichten und Link real prüfen.

## Aktualisierung 2026-11-16 – verbindliche Produktgrenze: Haushaltsplanung

**Commits:** `093ab98f9e6d5841c1f5fa5ad26552b4c0810154`, `ad8fd13aee4a4785ed024f1f637a5ed8278ae96f`.

**Dateien:** `docs/browser-test/index.html`, `README.md`.

**Verbindlicher Nutzerwunsch:** Die App dient **nur der Haushaltsplanung**. Zwei getrennte private Bereiche und genau ein gemeinsamer Haushalt. Gemeinsam sichtbar sind nur ausdrücklich als gemeinsam erfasste **Einnahmen und Ausgaben** (später auch gemeinsam geplante Budgets und Fixkosten). Keine Überweisungen, keine Zahlungsaufträge, kein Onlinebanking. Bankname und manuelle Kontostände sind optional, nicht der Fokus. Keine automatische Offenlegung privater Daten.

**Umgesetzt:** Browser-Vorschau sprachlich auf Planung ausgerichtet; Bankzugriff und Zahlungen ausdrücklich ausgeschlossen. README dokumentiert die Produktgrenze und kennzeichnet historische lokale Umbuchungslogik als keine echte Überweisung. Die technische Kontoumbuchungsfunktion wurde in diesem Schritt nicht entfernt.

**Status/Tests:** GitHub-Commits erstellt. Keine Browser- oder iPhone-Laufzeittests bestätigt. Browser-Vorschau ist noch nicht gehostet, Repository privat. Gemeinsame Synchronisierung nicht live; nicht behaupten, dass zwei iPhones schon gekoppelt sind. Keine echten Finanzdaten verwenden.

**Nächste Schritte:** sichere zwei-Personen-Einladung und Berechtigungen für gemeinsame Einnahmen/Ausgaben in Testumgebung implementieren und testen; Browser-Demo nur nach geklärter Hosting-/Privatsphäre-Freigabe bereitstellen; anschließend iPhone-UX mit Testdaten prüfen. Vorherige Implementierungen dürfen keine Überweisungsfunktion suggerieren.

## Aktualisierung 2026-11-16 – sinnvolle Standardkategorien

**Commits:** `b5704f013d3fc6cd00a22df69d41bb852c0348d4`, `ccb53d4d47fbd7ecf9648b4b0f14af9d4f15e167`.

**Dateien:** `mobile/src/database.js`, `docs/browser-test/index.html`.

**Neue Standardkategorien für Neuinstallationen:** Wohnen, Lebensmittel, Haushalt & Drogerie, Mobilität, Gesundheit, Versicherungen, Kommunikation & Internet, Abonnements, Freizeit, Kleidung, Familie & Kinder, Haustiere, Kredite & Raten, Sparen & Rücklagen, Bildung & Beruf, Geschenke & Spenden. Keine pauschale Kategorie `Sonstiges`; `Tabak & Zigaretten` nicht mehr als Standard.

**Datenbestand schützen:** Die native App legt neue Standardkategorien nur mit `INSERT OR IGNORE` an; ältere, bereits vorhandene Kategorien und ihre Buchungen bleiben unverändert. Bei bestehenden Installationen können deshalb alte und neue Kategorien nebeneinander erscheinen. Die Browser-Vorschau nutzt die neuen Standards nur bei frischem lokalen Browser-Datenstand; bestehende localStorage-Daten werden nicht überschrieben. Kategorien bleiben individuell umbenennbar/ergänzbar.

**Status:** Commits erstellt, keine bestätigten iPhone-/Browser- oder CI-Tests. Unterkategorien, Dublettenbereinigung, Unterscheidung von Einnahmen-/Ausgabenkategorien und getrennte Behandlung von Spartransfers sind offen. Sparen ist als Planungsbereich zu verstehen, nicht als automatische Ausgabe oder Zahlung. Keine Banktransfers.

**Nächste Schritte:** Vorhandene Kategorienbestände verlustfrei harmonisieren, konkrete Unterkategorien bedarfsgerecht anbieten, Einnahmen getrennt kategorisieren, Benutzeroberfläche und Datenmigration testen. Produkt bleibt ausschließlich Haushaltsplanung für zwei Personen.

## Aktualisierung 2026-11-16 – getrennte Einnahmenkategorien in der Browser-Vorschau

**Commit:** `e83a187ddbc56b20a51a973552336d8f4eb119e7`.

**Datei:** `docs/browser-test/index.html`.

**Ergebnis:** Die Browser-Vorschau bietet für Einnahmen eine eigene Auswahl: Gehalt & Lohn, Pension & Rente, Familienleistungen, Staatliche Leistungen, Nebenverdienst, Rückerstattungen, Geschenke & Zuwendungen, Zinsen & Erträge. Ausgaben nutzen weiterhin die 16 Haushaltskategorien. Wechsel zwischen Einnahme/Ausgabe aktualisiert die Kategorienauswahl. Bei Speichern wird geprüft, dass die gewählte Kategorie zur Buchungsart passt. Hinweis: interne Verschiebungen sind keine neuen Einnahmen.

**Grenzen:** Änderung betrifft **nur die Browser-Vorschau**, nicht das native SQLite-Datenmodell. Keine technische Erkennung von Doppelzählungen oder Überträgen; der Hinweis allein verhindert falsche Eingaben nicht. Bestehende Browserdaten werden nicht automatisch migriert. Die Demo ist nicht gehostet, nicht gekoppelt und nur für erfundene Werte gedacht.

**Tests:** GitHub-Commit erstellt; keine bestätigten Browser-, iPhone- oder automatisierten Tests. Nächste Schritte: native Einnahmenkategorien und sichere Migration entwerfen, Demo im Browser testen, gemeinsame/private Buchungen mit zwei Testkonten autorisieren und prüfen.

## Aktualisierung 2026-11-16 – Zwei-Testkonten-Pilot und iPhone-Freigabe vorbereitet

**Commits:** `30e012d57500686e155593392ffa51f82f8c3ba7`, `75dab2412faca5ec845cb530e80e0e668c80a3cf`.

**Dateien:** `mobile/eas.json` (neues `ios-simulator`-Buildprofil), `docs/ZWEI-TESTKONTEN-IPHONE-FREIGABE.md` (Testidentitäten, Berechtigungsmatrix, iPhone-Wege und Sicherheitsgrenzen).

**Stand:** Vorhandenes Node-22-Backend hat bereits Pilot-E-Mail-Allowlist, separate Setup-Codes, Einladungspostfach und API-Tests. Zwei reale Konten sind **nicht** erstellt; kein Backend bereitgestellt; keine echte Kopplung und kein TestFlight-Build. Platzhalter `person-a@example.test` und `person-b@example.test` sind keine echten Postfächer. Simulatorprofil ist nicht auf physischen iPhones installierbar. Expo SDK 54 ist laut Expo derzeit noch über Expo Go aus dem iOS App Store nutzbar, solange kompatibel. TestFlight benötigt bezahlte Apple-Developer-Mitgliedschaft. Nicht behaupten, dass ein Build oder eine Testfreigabe bereits erfolgt ist.

**Tests:** Keine neue Testausführung bestätigt; vorhandene Tests nicht als frisch erfolgreich ausgegeben. Keine öffentlichen URLs oder Finanzdaten freigegeben. Produkt bleibt Haushaltsplanung ohne Überweisungen.

**Nächste Schritte:** Backend- und Mobile-Verbindung in geschützter Testumgebung integrieren, Tests ausführen, echte zwei-Personen-Berechtigungen auf zwei Geräten prüfen, sichere Hosting-Entscheidung treffen, erst dann signierte TestFlight-Freigabe nach Vorliegen der Apple-Voraussetzungen. Quellen: https://docs.expo.dev/submit/testflight/ und https://docs.expo.dev/troubleshooting/expo-go-version-mismatch/.

## Aktualisierung 2026-11-16 – eigenständige iPhone-TestFlight-Version vorbereiten

**Commits:** `d2dab333ee7e12d3f21188a67801cef821f884c4`, `bfccd5f46364052ce91e5a72bfcc57554644c8bb`.

**Dateien:** `mobile/eas.json` (neues `iphone-test`-Profil mit `distribution: store`), `docs/IPHONE-TESTFLIGHT-START.md` (Windows-Anleitung für EAS-Build, Signierung, Einreichung, zwei TestFlight-Einladungen und Testfälle).

**Status:** TestFlight-Konfiguration vorbereitet, aber **kein EAS-Build, keine signierte IPA, keine App-Store-Connect-Veröffentlichung, keine TestFlight-Einladungen und keine realen Zwei-Personen-Testkonten**. iOS Bundle-ID und EAS-Projektzuordnung müssen beim Einrichten mit dem Apple-/Expo-Konto festgelegt werden. Apple-Developer-Mitgliedschaft erforderlich. Die native App ist noch nicht Ende-zu-Ende gekoppelt. Keine echten Finanzdaten verwenden.

**Nächste Schritte:** Nach Vorliegen der Apple-/Expo-Konten EAS konfigurieren, signierten Test-Build starten und TestFlight-Einladungen einrichten. Davor oder parallel sichere gemeinsame Backend-Synchronisierung und Datenschutztests abschließen. Nur Haushaltsplanung, keine Banküberweisungen.

## 2026-11-16 – kostenlose iPhone-PWA (erste technische Stufe)

**Commits:** `f86a47d2bfa6615c9cd9336fca56cd7354a2a737` (HTML), `ead9797ddd9bdab7235a1ee4d2dae13eeee3adb7` (Manifest), `a8a4bfb1a5b9c7cdd6663ae148ef56ab9b3f0103` (SVG-Icon), `37d27658128982424937311cd11772b1990bf4f2` (Service Worker).

**Dateien:** `docs/browser-test/index.html`, `docs/browser-test/manifest.webmanifest`, `docs/browser-test/icon.svg`, `docs/browser-test/service-worker.js`.

**Ergebnis:** Die bestehende lokale Browser-Demo wurde für die Installation als iPhone-Home-Screen-Web-App vorbereitet (Standalone-Metadaten, Icon, statischer Offline-Cache). Service Worker wird nur unter HTTPS registriert. Die Demodaten bleiben ausschließlich im jeweiligen Browser-LocalStorage; kein echter Login, keine Synchronisierung, keine Serververbindung, keine Bankanbindung.

**Offen:** Es gibt **noch keinen bereitgestellten HTTPS-Link**. GitHub-Repository bleibt privat. Keine Freigabe zur Veröffentlichung des Codes oder der Demo erhalten. Zwei echte private Konten und sichere serverseitige Rechte sind noch nicht mit der PWA verbunden. Es wurden keine automatisierten Tests oder iPhone-Installationen ausgeführt. SVG-Icon als Apple-Touch-Icon auf echten Geräten verifizieren; für bestmögliche Kompatibilität später PNG-Icons ergänzen.

**Nächste Schritte:** Hosting-Entscheidung für ausschließlich statische, datenschutzgeprüfte Demo (keine Veröffentlichung des privaten Repos ohne Zustimmung); HTTPS-Bereitstellung und Installation auf zwei iPhones testen; danach Login, Backend, sichere Synchronisierung und Zwei-Personen-Zugriffsrechte implementieren und testen. Bis dahin nur fiktive Werte.

## Aktualisierung 2026-11-16 – Projektfertigstellung und Qualitätsprüfungen

**Commits:** `66491ff2dd08cf07c70d3eec0ebf4f3f2baf912a` (`.github/workflows/project-quality.yml`), `860a67d154738a6b59d2831201f91accd112cd63` (`scripts/check-pwa.cjs`), `0583d176c1ec76e4f2f1996e50d040b2af01bb77` (`docs/PROJEKT-FERTIGSTELLUNG.md`).

**Ergebnis:** CI-Workflow für Node-22-Backend-Integrationstests und statische PWA-Shell-Prüfungen ergänzt; zentrales Architektur-/Meilenstein-/Abnahmedokument angelegt. Native Expo-App und Browser-PWA bleiben separate Oberflächen, sollen später dieselben geprüften API-Verträge nutzen. Verbindliche Regel: nach **jeder** Entwicklungsänderung beide Dateien `docs/UEBERGABE.md` und `docs/ENTWICKLUNGSPLAN.md` aktualisieren.

**Tests:** Workflow wurde hinzugefügt, aber **kein erfolgreicher CI-Lauf bestätigt**; keine iPhone-Installation und keine End-to-End-Tests durchgeführt.

**Risiken/offen:** PWA noch ohne gehosteten HTTPS-Link und Zwei-Personen-Synchronisierung; Backend nicht produktionssicher; keine realen Testkonten; keine öffentliche Freigabe. Nächster Schritt: CI-Ergebnis kontrollieren und Fehler beheben, danach API-Vertrag und sichere PWA-Authentifizierung entwickeln. Nur fiktive Daten.

## Aktualisierung 2026-11-16 – PWA-Demo-Datenexport

**Commits:** `d05efaa70bd4ee7586457b2008d89a09815fbe0c` (`docs/browser-test/index.html`), `186c336208585c88bd5bb42c660990b2d29bc0ea` (`scripts/check-pwa.cjs`).

**Ergebnis:** In der lokalen PWA-Demo gibt es nun einen explizit bestätigten Export als JSON-Datei (`haushaltsapp-demo-backup`, Version 1, Zeitstempel, lokale Demodaten). Hinweis: unverschlüsselte Datei, nur fiktive Werte; keine automatische Synchronisierung, kein Import und keine Produktions-Backupgarantie. Statische PWA-Checks um Export-Marker und Warnhinweis erweitert.

**Tests:** Neue Checks im Repository ergänzt, **nicht lokal ausgeführt und kein bestandener CI-Lauf verifiziert**. iPhone-Test und HTTPS-Hosting weiterhin offen.

**Nächste Schritte:** CI prüfen; Export/Dateidownload in Safari auf iPhone verifizieren; strukturierten sicheren Import erst nach Schema-/Datenschutzprüfung implementieren; danach API-Vertrag und Zwei-Personen-Synchronisierung. Keine echten Finanzdaten und keine Bankanbindung.

## 2026-11-17 – PWA-Demo-Reset und verbindlicher Zwei-Personen-API-Vertrag

**Commits:** `ac5e7f714e0096a62342e29ccf5f049eb46f2322` (`docs/API-VERTRAG-V1.md`), `d8e206be7570880db79fc483657ef9406f9e9001` (`docs/browser-test/README.md`), `4aeca8bdd12487210a0b489bb9dc5c6b1df6103a` (`docs/browser-test/index.html`), `cf096895c518edc2e4adcf7e1820c35b6539435f` (`scripts/check-pwa.cjs`).

**Ergebnis:** Geschlossenen Zwei-Personen-API-Vertrag dokumentiert (Login, Einladung, getrennte persönliche Buchungen, gemeinsame Buchungen, Idempotenz, Freigabekriterien). Eigenständige Anleitung für lokale PWA-Tests erstellt. Browser-Demo kann nach Bestätigung auf fiktive Standarddaten zurückgesetzt werden; statische Prüfung um Reset-Element und Logik erweitert.

**Tests:** Statische Prüfung ergänzt, **kein erfolgreicher CI-Lauf bestätigt**, keine echte iPhone-Installation, keine Backend-End-to-End-Anbindung. Der Reset löscht nur lokale Demo-Einträge durch Überschreiben des bekannten LocalStorage-Schlüssels; keine sichere Datenvernichtung und keine Serverlöschung.

**Sicherheitsgrenzen:** API-Vertrag ist Dokumentation, nicht implementierter PWA-Login. Keine echte Synchronisierung, keine realen Testkonten, kein HTTPS-Hosting, keine Produktionsfreigabe. Sondermodus `private_shared_funds` vor echtem Einsatz klären. Keine echten Finanzdaten.

**Nächste Schritte:** CI prüfen, API-Vertrag mit Server-Tests abgleichen, sicheren PWA-Login ohne dauerhafte Tokenablage planen und implementieren, zwei echte Testkonten mit HTTPS-Backend koppeln und auf zwei iPhones testen. Nach jeder Änderung beide Dokumente aktualisieren.

## 2026-11-17 – Browser-Origin-Schutz für spätere PWA-Backend-Verbindung

**Commits:** `4a1e33d9f3d48bc2662642847d0d98c40b161d07` (`backend/server.js`), `c4c9c5d595cdcec193e110cd5d6612f31c35dc77` (`backend/browser-origin.test.js`), `0da777109a9507e76d5ef73b41080c492213fe97` (`backend/package.json`), `9ea333cee23d991402b76f9f55b964f4e6772a03` (`backend/README.md`).

**Ergebnis:** Optionale `PILOT_WEB_ORIGIN`-Konfiguration: exakter HTTPS-Origin, HTTP nur auf localhost/127.0.0.1. Anfragen mit nicht freigegebenem Origin werden abgewiesen; Preflight lässt nur definierte Methoden/Header zu. `Access-Control-Allow-Origin` wird nur für freigegebene Ursprünge gesetzt. Testfälle für erlaubte/unerlaubte Origins und Preflights ergänzt und in `npm test` aufgenommen. Backend-Dokumentation erweitert.

**Tests:** Testcode erstellt, aber **nicht ausgeführt / kein bestandener CI-Lauf verifiziert**. Keine Browser-/iPhone-End-to-End-Verbindung getestet.

**Risiken:** CORS ist kein Authentifizierungsersatz und kein Schutz gegen direkte HTTP-Clients. Backend bleibt Entwicklungsstand; nicht öffentlich deployen. PWA nutzt API noch nicht; zwei echte Konten/HTTPS-Sync/Backups fehlen. Nur fiktive Testdaten.

**Nächste Schritte:** CI-Läufe verifizieren und etwaige Fehler korrigieren; Browser-API-Client mit sicheren Session-Regeln integrieren; Pilot-Login und Einladung auf zwei Geräten testen; Datenschutzmatrix prüfen; erst dann gehostete Demo freigeben. Bei jeder Codeänderung beide Übergabedateien fortschreiben.

## 2026-11-17 – Geschlossene PWA-Pilotanmeldung als getrennte Oberfläche

**Commits:** `409e28faaddfde60f440d5477515fa0e2c2f946a` (`docs/browser-test/pilot-login.html`), `a8784cde8bd27eb44188a61e122c2f2982194c6e` (`docs/browser-test/index.html`), `c0721da03d12e0784a01b7e7b273542f57b08896` (`scripts/check-pwa.cjs`), `67371a910962c58acc6eca644e29393dca84c0d4` (`docs/browser-test/service-worker.js`).

**Ergebnis:** Separate Browser-Pilotseite mit E-Mail/Passwort-Anmeldung an explizit eingetragener HTTPS-API, Haushaltsliste, persönlichem Einladungsposteingang, Einladungsannahme und Logout. Token nur im Arbeitsspeicher; nach Neuladen erneute Anmeldung. Kein automatischer Upload lokaler Demo-Daten. Link von der bestehenden Demo. Service Worker v2 cached nur explizite statische Shell-Dateien einschließlich Pilotseite und nicht beliebige API-Routen. PWA-Shell-Test um Pilot-UI und Token-Nichtpersistenz erweitert.

**Tests:** Statische Checks ergänzt, **nicht ausgeführt**; kein CI-Erfolg verifiziert, keine Browser-/iPhone-/Backend-End-to-End-Prüfung. Login ist nur mit separat eingerichteter geschlossener Pilot-API nutzbar.

**Sicherheit:** Entwicklungsfunktion, keine Produktionsfreigabe. Keine echten Finanzdaten, keine öffentlich bereitgestellte API, kein gehosteter Installationslink. Token im Arbeitsspeicher ist keine vollständige XSS-Abwehr. Logout kann bei Netzwerkfehler serverseitig fehlschlagen; die lokale Sitzung wird trotzdem beendet. Bestehende PWA-Demo bleibt unsynchronisiert.

**Nächste Schritte:** CI und Browser-Login gegen lokalen HTTPS-Testserver prüfen; Session-/Fehlerbehandlung härten; sichere Erstellung des Haushalts und Einladung im UI ergänzen; getrennte private/gemeinsame Buchungen serverseitig anbinden und auf zwei iPhones prüfen. Beide Dokumente bei jeder Änderung aktualisieren.

## 2026-11-17 – Pilot-Haushalt erstellen und zweite Person einladen

**Commits:** `c6c284e11edc121708f4c5c7dad8ee411c67e553` (`docs/browser-test/pilot-login.html`), `8461a93a16632dceeee14ad44f428a9f4a922808` (`scripts/check-pwa.cjs`).

**Ergebnis:** Angemeldete Pilotperson kann in der getrennten Testoberfläche einen Haushalt erstellen und als Owner/Admin die freigegebene zweite Testidentität per E-Mail-Adresse einladen. Haushalt-Auswahl zeigt nur verwaltbare Haushalte; Einladung wird im bereits vorhandenen persönlichen Posteingang des zweiten Kontos angezeigt und kann angenommen werden. Der Server erzwingt weiterhin Pilotbegrenzung und Rechte. Keine E-Mail-Zustellung. Statische Prüfungen für die neuen UI-Verknüpfungen ergänzt.

**Tests:** Prüfcode aktualisiert, aber **nicht ausgeführt**; keine bestätigten CI-Läufe, keine zwei iPhones und keine End-to-End-Verbindung. Browser-Oberfläche ist nicht produktionsreif.

**Offen/Risiken:** Login benötigt separat konfiguriertes geschlossenes HTTPS-Backend; keine öffentliche Bereitstellung; lokale Demo-Buchungen bleiben vollständig unsynchronisiert. Keine echten Finanzdaten, kein Banking. Nächster Schritt: Tests verifizieren, sichere private/gemeinsame Buchungsansichten aus der API ergänzen und Privatsphäre auf zwei Testkonten prüfen.

## 2026-11-17 – Servergestützte Leseansichten für private und gemeinsame Buchungen

**Commits:** `0f7842ef2cfa37ab3a9302c6d5e2bb779c250167` (`docs/browser-test/pilot-login.html`), `d6cc541b502f16f16880a185d6595a11f22ad8b4` (`scripts/check-pwa.cjs`).

**Ergebnis:** Getrennte Nur-Lesen-Ansichten im geschlossenen Browser-Pilot für `GET /personal-entries` und `GET /households/:id/entries`, mit Auswahl eines eigenen Haushalts. Anzeige als Datum, EUR-Betrag und nur serverseitig freigegebene Details. Für fremde `private_shared_funds`-Buchungen wird „Private Details verborgen“ angezeigt. Keine Speicherung der geladenen Serverdaten in LocalStorage, keine automatische Übernahme lokaler Demo-Einträge. Statische Prüfungen ergänzt.

**Tests:** Statische Checks ergänzt, aber **nicht ausgeführt**; CI-Lauf und Zwei-Konten-End-to-End-Test nicht bestätigt. Keine iPhone-Abnahme.

**Risiken:** Datenschutz hängt von Backend-Berechtigungsprüfungen ab, nicht von versteckten UI-Feldern. Pilotoberfläche erfordert separat eingerichtetes HTTPS-Backend; keine öffentliche Freigabe, kein Hosting und keine produktive Synchronisierung. Der Sondermodus `private_shared_funds` zeigt Betrag/Datum an andere Mitglieder und muss fachlich abgenommen werden. Nur fiktive Daten.

**Nächste Schritte:** CI und Backend-Berechtigungstests verifizieren; UI mit zwei Testkonten prüfen; Schreibformular für persönliche/gemeinsame Buchungen mit expliziter Sichtbarkeit und stabilen Request-IDs ergänzen; Fehler-/Offlinefälle absichern; erst danach iPhone-Testfreigabe.

## 2026-11-17 – Private und gemeinsame Pilotbuchungen erfassen

**Commits:** `fcf20cbdb34268537952aeac2faf298ebad982cb` (`docs/browser-test/pilot-login.html`), `8d4780a1b71b199a183a888fcb6275133dd5caa2` (`scripts/check-pwa.cjs`).

**Ergebnis:** Geschlossene Browser-Pilotseite bietet Formular für neue Testbuchungen: Privat als Voreinstellung (`POST /personal-entries`) oder ausdrücklich Gemeinsam (`POST /households/:id/entries`, `visibility: shared`). Betrag in Euro wird ganzzahlig in Cent umgerechnet, Datum geprüft, Textfelder begrenzt; Haushalt nur bei gemeinsamer Buchung nötig. Jede neue Schreibabsicht erhält eine UUID als `request_id`; bei unverändertem Formular und unklarer Netzwerkantwort bleibt derselbe Schlüssel für den Wiederholungsversuch erhalten. Nach bestätigter Speicherung werden die Leseansichten neu geladen. Statische PWA-Prüfungen ergänzt.

**Tests:** Checks ergänzt, **nicht ausgeführt**, CI-Status unbekannt, kein Browser-/iPhone-End-to-End-Test und keine Sicherheitsfreigabe.

**Grenzen:** Nur fiktive Testdaten. Backend muss separat sicher über HTTPS eingerichtet sein. Offline-Demo weiterhin nicht mit Backend verbunden. Es gibt noch keine produktive Synchronisierung, keinen öffentlichen Installationslink und keine echten Testkonten. Schreib- und Lese-Rechte müssen auf zwei Identitäten getestet werden. Der `private_shared_funds`-Modus ist im neuen Formular absichtlich nicht auswählbar.

**Nächste Schritte:** CI und Backend-Berechtigungstests ausführen; Login/Einladung/Buchung auf zwei Geräten prüfen; sichere Fehlerbehandlung, Bearbeiten/Löschen und Konfliktfälle ergänzen; Backup und HTTPS-Pilotbereitstellung vorbereiten. Bei jeder Änderung beide Dokumente aktualisieren.

## 2026-11-17 – Versionsgeprüftes Löschen eigener Pilotbuchungen

**Commits:** `561581e53cf5f41eab6e2c751315179588e70157` (`docs/browser-test/pilot-login.html`), `77adef1ca75e83b46a0ab8bcfeb5dee4ec771064` (`scripts/check-pwa.cjs`).

**Ergebnis:** In den getrennten servergestützten Buchungslisten erscheint für eigene Einträge ein Löschen-Knopf mit Bestätigungsdialog. Persönliche Einträge verwenden `POST /personal-entries/:id/delete`; gemeinsame selbst erstellte Einträge `POST /households/:hid/entries/:id/delete`. Beide übertragen `expected_version` und eine UUID-`request_id`, um konkurrierende Änderungen und Wiederholungen zu behandeln. Fremde gemeinsame Einträge erhalten im Browser keine Löschschaltfläche; der Server bleibt für Rechte verantwortlich. Statische Prüfungen ergänzt.

**Tests:** Statische Checks ergänzt, **nicht ausgeführt**; CI-Lauf und reale Server-/iPhone-End-to-End-Tests weiterhin nicht bestätigt. Kein Nachweis einer erfolgreichen Löschung in einer laufenden Instanz.

**Risiken:** UI-Sichtbarkeit ist keine Berechtigungsgrenze; Backend-Rechte müssen geprüft werden. Netzwerkfehler können eine unklare Löschbestätigung hinterlassen. Keine Produktionsfreigabe, keine echte Zwei-iPhone-Synchronisierung, keine realen Finanzdaten.

**Nächste Schritte:** CI prüfen, Tests für konkurrierendes Löschen/403/409 und Zwei-Personen-Rechte durchführen; Bearbeiten mit `expected_version` implementieren; Browser-Fehlerfälle und Session-Härtung abschließen, dann HTTPS-Pilot und zwei iPhones abnehmen. Beide Dokumente bei jeder Änderung fortschreiben.

## 2026-11-17 – Bearbeiten eigener Pilotbuchungen mit Versionsprüfung

**Commits:** `2e652aadba8e0e8a3401f13008a1ca5055053cf7` (`docs/browser-test/pilot-login.html`), `d4ef7873d42b050aa5315589448326a10926238c` (`scripts/check-pwa.cjs`).

**Ergebnis:** In den servergestützten Listen lassen sich eigene private und eigene gemeinsame Buchungen per eingeblendetem Formular bearbeiten (Betrag, Datum, Bezeichnung, Kategorie). `PATCH /personal-entries/:id` bzw. `PATCH /households/:hid/entries/:id` mit `expected_version` und stabiler UUID-`request_id` für unveränderte Wiederholungsversuche. Nach bestätigter Änderung werden Listen aktualisiert. Sichtbarkeit kann in diesem Formular nicht geändert werden; fremde gemeinsame Buchungen haben keinen Bearbeiten-Knopf. Statische Prüfungen ergänzt.

**Tests:** Checks ergänzt, aber **nicht ausgeführt**; CI-Status und reale Server-/iPhone-End-to-End-Tests weiterhin offen. Konfliktverhalten ist nur durch die vorhandene Backend-Logik vorgesehen, noch nicht geräteübergreifend nachgewiesen.

**Grenzen:** Keine Produktionsfreigabe, kein öffentliches Hosting, keine echten Finanzdaten. Backend ist separat über HTTPS einzurichten. UI ist kein Ersatz für serverseitige Rechte. Bestehende Offline-Demo bleibt getrennt. Nächste Schritte: CI und Zwei-Konten-Tests mit Konflikten, Fehlerfällen und Session-Ablauf; Datenschutzprüfung und sichere Bereitstellung.

## 2026-11-17 – Erweiterte Zwei-Personen- und Konflikttests im Backend

**Commit:** `8af1da8ea4ebc623aa41baf5ef4b897b7c4d2fb3` (`backend/pilot.test.js`).

**Ergebnis:** Bestehenden geschlossenen Integrationstest erweitert um verweigertes Bearbeiten/Löschen fremder privater Einträge, eigene private Änderung mit Versionssteigerung, 409 bei veralteter Version, idempotente Wiederholung von Änderung/Löschung, verweigertes Bearbeiten/Löschen fremder gemeinsamer Einträge durch gewöhnliche Mitglieder, gemeinsame Änderung mit 409 bei veralteter Version, Konflikt bei veraltetem Löschen, aktualisierte gemeinsame Sicht und idempotentes Löschen.

**Tests:** **Nur Testcode geschrieben und committed, nicht ausgeführt.** Keine behaupteten grünen Tests, kein CI-Nachweis und keine Geräteprüfung. Bestehender Workflow sollte `backend/pilot.test.js` über `npm test` ausführen; Push-Workflow-Status konnte hier nicht verifiziert werden.

**Nächste Schritte:** Node-22-Testlauf und CI-Ergebnisse prüfen, Fehler beheben, anschließend echte Browser- und Zwei-iPhone-Tests gegen geschlossenes HTTPS-Backend durchführen. Bis zur Sicherheitsabnahme nur fiktive Daten, keine produktive Nutzung. Beide Dokumente weiter aktuell halten.

## 2026-11-17 – Maskierung nach Buchungsänderungen und CI-Statusprüfung

**Commit:** `050360cc068180c0437d4da13cecde47f7c1279a` (`backend/pilot.test.js`).

**Ergebnis:** Geschlossenen Zwei-Konten-Integrationstest erweitert: Der Eigentümer ändert den Betrag einer `private_shared_funds`-Buchung; anschließend muss das zweite Mitglied den neuen Betrag sehen, aber weiterhin keine privaten Felder (`merchant`, `category`, `notes`, `author_id`, `visibility`, `request_id`). Ergänzt die bereits vorhandenen Datenschutz- und Konflikttests.

**CI-Abfrage:** Für den vorherigen Testcommit `8af1da8ea4ebc623aa41baf5ef4b897b7c4d2fb3` lieferte die GitHub-Abfrage **keine Statusmeldungen und keine Workflow-Runs**. Die verfügbare Workflow-Abfrage erfasst nur PR-bezogene Läufe; das ist **kein Nachweis**, dass nie ein Push-Workflow lief. Erfolgreicher CI-Lauf weiterhin **nicht bestätigt**. Testcode in diesem Schritt nicht lokal ausgeführt.

**Nächste Schritte:** GitHub-Actions-Push-Lauf und Node-22-Tests tatsächlich ausführen/verifizieren; bei Fehlschlägen reparieren. Danach Zwei-Konten-Browser-Tests und HTTPS-/Backup-/iPhone-Abnahme. Bis dahin nur fiktive Daten und keine produktive Freigabe.

## 2026-11-17 – CI-Auslöser repariert, Testdokumentation korrigiert

**Commits:** `73241ec55ac09ae33df0eed04c3e349781b46832` (`.github/workflows/project-quality.yml`), `f544325e9d06d01bd043bd2f09f48cfeab97c350` (`backend/README.md`).

**Ergebnis:** GitHub Actions reagiert bei Push und Pull Request jetzt auch auf Änderungen an `scripts/check-pwa.cjs`; zuvor fehlte dieser Pfad in beiden Filtern. Backend-README erklärt jetzt die vorhandene optimistische Versionskontrolle und idempotente Löschendpunkte korrekt und nennt Testkommandos.

**Ausführungsstand:** Lokale Umgebung verfügt zwar über Node 22, aber nicht über eine zugängliche vollständige Kopie des privaten GitHub-Repositories; Netzwerkzugriff auf GitHub aus der Laufzeitumgebung schlug fehl. Daher **keine lokalen Backend- oder PWA-Tests ausgeführt**. GitHub-Abfrage des vorherigen Commits ergab keine bestätigten Workflow-Runs; ein grüner CI-Lauf ist nicht belegt. Auch dieser Commit ist kein Testnachweis.

**Nächste Schritte:** In GitHub Actions den Push-Lauf für den Workflow `Project quality checks` kontrollieren, bei Fehlern Logs prüfen und beheben. Dann Browser-Zwei-Konten-Tests, HTTPS-/Backup-/iPhone-Abnahme. Keine echten Finanzdaten bis zur Abnahme.

## 2026-11-17 – Browser-Sitzungsende und Navigation abgesichert

**Commits:** `95583095f2efbb75c6269e2b0f16ad8c020900f1` (`docs/browser-test/pilot-login.html`), `cef2723e8528e75e7d9d5b41d2145e1adb1f5ead` (`scripts/check-pwa.cjs`).

**Ergebnis:** Bei HTTP 401 auf authentifizierte Pilot-Anfragen wird die Sitzung lokal geleert und die Anmeldung wieder eingeblendet. Bei `pagehide` wird der gesamte flüchtige Zustand geleert statt nur der Token; beim Wiederherstellen aus dem Back-Forward-Cache (`pageshow.persisted`) wird erneute Anmeldung verlangt. Auch die ausstehende neue Buchung (`pendingEntry`) wird beim Logout/Session-Ende zurückgesetzt. Statische Prüfungen für 401, Seitennavigation und Wiederherstellung ergänzt.

**Teststatus:** Nur Quellcode und statische Assertions ergänzt; **nicht lokal ausgeführt**. GitHub-Statusabfrage für `73241ec55ac09ae33df0eed04c3e349781b46832` ergab keine Statusmeldungen, daher weiterhin kein bestätigter grüner CI-Lauf. Kein Browser-/Zwei-iPhone-End-to-End-Nachweis.

**Offen:** Backend bleibt Entwicklungsstand ohne öffentliche Freigabe. Nur fiktive Daten. Nächste Schritte: tatsächliche CI-Läufe/Node-22-Tests nachweisen, Fehler beheben, Zwei-Konten-Browserfälle und HTTPS-/Backup-/iPhone-Abnahme durchführen.

## 2026-11-17 – Bestätigte Schreibvorgänge von Listenfehlern trennen

**Commits:** `1239cdd493e5c3fce276f780d75ce30ccfd74bc9` (`docs/browser-test/pilot-login.html`), `ea43478eca006d48dd7502d5dc835059b2dafad6` (`scripts/check-pwa.cjs`).

**Ergebnis:** Nach erfolgreichem POST/PATCH/Lösch-POST wird ein Fehler beim nachgelagerten Neuladen der Listen separat gemeldet („gespeichert/geändert/gelöscht, aber Liste nicht aktualisiert“). Eine bestätigte Serveraktion wird damit nicht mehr irreführend als unbestätigte Schreibaktion dargestellt. Bei Bearbeitung wird das Formular nach bestätigtem PATCH geschlossen; nach bestätigtem Löschen bleibt der Löschknopf bei fehlgeschlagenem Refresh deaktiviert. Statische Assertions für die drei Meldungen ergänzt.

**Tests:** Änderungen committed, **nicht lokal ausgeführt**. Kein bestätigter grüner CI-Lauf oder Zwei-Geräte-End-to-End-Test. Netzwerkfehler vor Empfang einer Serverbestätigung bleiben naturgemäß ungewiss; die UUID-Wiederholungslogik dient diesem Fall.

**Nächste Schritte:** CI-/Node-22-Tests tatsächlich ausführen, Browser-Fehlerfälle gezielt simulieren, zwei getrennte Konten und HTTPS-Backend abnehmen. Bis dahin nur fiktive Daten.

## 2026-11-17 – Wiederholungsversuche nach verlorener Serverantwort

**Commit:** `33a3e0aeadf654e0aeb01e3d835d1b4646a8acd6` (`backend/pilot.test.js`).

**Ergebnis:** Integrationstest ergänzt, der einen verlorenen Antwortempfang nach erfolgreicher Verarbeitung simuliert: identischer `request_id`-Wiederholungsversuch für `POST /personal-entries` muss dieselbe ID ohne Doppelbuchung liefern; veränderter Payload mit gleichem Schlüssel muss 409 ergeben. Zwei Konten dürfen gleiche Schlüssel unabhängig voneinander verwenden. Für `PATCH /personal-entries/:id` wird nach Retry die Version 2 statt 3 erwartet; veränderter Retry muss 409 liefern. Versioniertes Löschen wird zweimal mit gleichem Schlüssel aufgerufen und muss ohne wiederkehrende Buchung bestätigt werden.

**Tests:** Testcode committed, **nicht ausgeführt**. Kein bestätigter GitHub-Actions-/Node-22-Lauf, keine echte Netzunterbrechung oder Zwei-iPhone-Abnahme. Die Simulation wiederholt Requests, nicht den tatsächlichen Transportabbruch.

**Nächste Schritte:** Automatisierte Tests in Node 22 ausführen und CI nachweisen, dann Verbindungsabbrüche im Browser mit zwei Testkonten simulieren; HTTPS, Backup/Restore und Datenschutz vor echten Daten abnehmen.

## 2026-11-17 – Browser-Vorschau für Nutzer vorbereitet

**Commits:** `7610c34d056c11275c52a7e2e216859e8f25d903` (`docs/browser-test/README.md`); vorheriger Dokumentations-Commit `b0513ec8591deb2750c429a99e187d6337e99f2b` ohne Inhaltsänderung.

**Ergebnis:** Verständliche Schritt-für-Schritt-Anleitung ergänzt, um die bestehende eigenständige Offline-Demo aus dem privaten GitHub-Repository als ZIP zu laden und `docs/browser-test/index.html` am Computer im Browser zu öffnen. Lokaler HTTP-Server als robustere Alternative erklärt; getrennte Pilot-Login-Seite und lokale Speicherung klargestellt.

**Grenzen:** Keine öffentlich erreichbare HTTPS-Adresse, kein echtes iPhone-PWA-Hosting und keine Freigabe zur Veröffentlichung; privates Repository bleibt privat. Der Browser-Blick auf die Offline-Demo ist nicht mit Zwei-Konten-Synchronisierung gleichzusetzen. Tests und CI weiterhin nicht als erfolgreich nachgewiesen. Nur fiktive Daten.

**Nächste Schritte:** Erfolgreiche Tests/CI nachweisen; für iPhone-Vorschau ausdrücklich klären, ob eine **separate, rein statische Demo** auf einem HTTPS-Host veröffentlicht werden darf. Keine private API oder reale Daten ohne Sicherheitsabnahme bereitstellen.

## 2026-11-17 – Separates statisches Demo-Paket vorbereitet

**Commits:** `b0ad1c7eb8555558eea3478cccf83b3387033a43` (`public-demo/index.html`), `4522a1955b9ce954eb31e02d6b4bc6729dfa057e` (`public-demo/service-worker.js`), `b9872928275969607810acc1ac9f02c2a5f8d88a` (`public-demo/manifest.webmanifest`), `c7ea0a1a7bc58e1eb9c5cec1d01475524d71ff35` (`public-demo/icon.svg`), `9318a92c9b8145bb7b26439bf358799cfd2d60a9` (`scripts/check-pwa.cjs`).

**Ergebnis:** Separates Verzeichnis `public-demo/` mit bestehender Offline-Demo, eigenem PWA-Manifest, Icon und Service Worker angelegt. Verweis auf geschlossene `pilot-login.html` aus der öffentlichen Kopie entfernt; diese Datei wird nicht mitveröffentlicht. Statische Checks stellen u.a. sicher, dass der öffentliche HTML-/Worker-Satz keine Pilot-Login-Seite referenziert. Beide Personen sollen langfristig dieselbe Oberfläche verwenden; reale Datentrennung bleibt Backend-Aufgabe.

**Hosting:** Render-Static-Site-Erstellung versucht, aber **nicht durchgeführt**: Render verlangt zuerst die ausdrückliche Bestätigung des Arbeitsbereichs. Einziger angezeigter Arbeitsbereich: `My Workspace` (`tea-da5cvhgu01pc73eqrbe0`). Kein öffentlicher HTTPS-Link vorhanden. Privates GitHub-Repository bleibt privat. Keine echte Synchronisierung, keine Bankverbindung, nur fiktive Daten.

**Tests:** Statische Prüfungen ergänzt, nicht ausgeführt; keine bestätigten CI-/Gerätetests. **Nächste Schritte:** Nutzerbestätigung für Render-Arbeitsbereich einholen; anschließend Static Site aus privatem Repository mit Publish Path `public-demo` bereitstellen und echten HTTPS-Link verifizieren. Weiterhin keine echten Daten.

## 2026-11-17 – Öffentliche Demo auf Render angelegt

**Nutzerfreigabe:** Arbeitsbereich `My Workspace` ausdrücklich bestätigt. **Render-Static-Site** `haushaltsplaner-vorschau` im Arbeitsbereich `tea-da5cvhgu01pc73eqrbe0` erstellt, Service `srv-dbtpi98n74is73efudl0`, Deploy `dep-dbtpi9gn74is73efuedg`. URL: https://haushaltsplaner-vorschau.onrender.com ; Dashboard: https://dashboard.render.com/static/srv-dbtpi98n74is73efudl0 . Quelle: privates GitHub-Repo `cstaudy/Haushaltsapp`, Branch `main`, Publish Path ausschließlich `public-demo`, automatisches Deployment bei Commit aktiviert.

**Ehrlicher Deploy-Status:** Zum Zeitpunkt der letzten Abfrage `build_in_progress`, **noch kein bestätigter Live-/Browserabruf**. Es werden nur statische Demo-Dateien mit erfundenen Daten veröffentlicht, keine Pilot-Login-Seite, kein Backend, keine echten Konten. GitHub-Repo bleibt privat.

**Nächste Schritte:** Deploy bis `live` prüfen, HTTPS-Seite tatsächlich öffnen, iPhone-Safari und PWA-Installation testen; Fehler beheben. CI-/Backend-Tests bleiben gesondert unbestätigt. Keine echten Finanzdaten oder Bankverbindungen.

**Deploy-Nachprüfung:** Render meldete für `dep-dbtpi9gn74is73efuedg` anschließend `live` (Fertigstellung 2026-11-17T00:01:11Z). Ein separater Safari-/iPhone-Abruf ist noch nicht erfolgt.

## 2026-11-17 – Kritischen Browser-Demo-Syntaxfehler behoben

**Problem aus Nutzerfeedback:** Übersicht sichtbar, Navigation und Aktionen nicht nutzbar. **Ursache:** Ungültiges JavaScript im `entries`-Renderzweig: `</p>'<p` unterbrach die Skriptausführung schon beim Parsen. **Fix-Commits:** `e7653502bd4d4e0e5013c7e5e49c903e68b63092` (`public-demo/index.html`), `00a13cac407446a79b5da211ee1e252b23a6f9cf` (`docs/browser-test/index.html`). Frühere Zwischencommits `7bc9b6e7122cf32a35d0f89296cfa1f862a7c119`, `a53323e31de5a213004b8d152f659c8e09c94158` beheben diesen Fehler **noch nicht**. **Prävention:** `62be6df23c3d6523588e275f2eab00ff381590e8` ergänzt in `scripts/check-pwa.cjs` `vm.Script`-Syntaxprüfung für Inline-Skripte der öffentlichen Demo, lokalen Demo und Pilot-Seite sowie beide Service Worker.

**Deploy:** Render `dep-dbtpjgbj4o7c73fe1k6g` (Commit `00a13cac`) meldete `live`. Nachfolgendes automatisches Deployment `dep-dbtpjjuppd8s73d8hp50` für die neuen Tests war bei letzter Abfrage `build_in_progress`. URL: https://haushaltsplaner-vorschau.onrender.com . Kein realer Safari-Interaktionstest und noch kein bestätigter Node-Testlauf. Nutzer soll erneut öffnen und Navigation prüfen.

**Nächste Schritte:** PWA-Test unter Node 22 erfolgreich nachweisen, tatsächliche Bedienung auf iPhone verifizieren und weitere UI-Probleme anhand von Screenshots beheben. Nur fiktive Daten.

## 2026-11-17 – Fehlerhafte PWA-Syntaxprüfung repariert und CI erfolgreich nachgewiesen

**Geänderte Dateien:** `scripts/check-pwa.cjs`, `.github/workflows/project-quality.yml`, `README.md`, `docs/UEBERGABE.md`, `docs/ENTWICKLUNGSPLAN.md`.

**Commits:** `795a21afbf5d3cd7979719537d6d76ff24bfa29c` (Inline-Script-RegEx repariert), `454e9201f83c1ac5e72140978aa8887db49750df` (Workflow-Pfade um `public-demo/**` ergänzt), `24ac3ba9a0e805c403ac6b9a7999059125ce3837` (README auf öffentliche, ausschließlich lokale Demo korrigiert).

**Ergebnis:** Die am 17.11. neu eingeführte Inline-Script-Syntaxprüfung hatte durch doppelte Backslashes in ihrem eigenen regulären Ausdruck einen JavaScript-Syntaxfehler. Ein Node-22-Reproduktionstest zeigte `SyntaxError: Invalid regular expression flags`. Die Prüfung extrahiert jetzt Inline-Skripte korrekt und kompiliert sie mit `vm.Script`. Änderungen an `public-demo/**` lösen jetzt auch den Workflow „Project quality checks“ aus. Die README unterscheidet die auf Render veröffentlichte statische Offline-Demo ausdrücklich von der nicht fertiggestellten synchronisierten Pilot-App.

**Tatsächliche CI-Nachweise:** Vor Fix scheiterte [Run 43984474433](https://github.com/cstaudy/Haushaltsapp/actions/runs/43984474433) im PWA-Job, während der Backend-Job erfolgreich war. Die neuen Runs [43985322364](https://github.com/cstaudy/Haushaltsapp/actions/runs/43985322364) (Fix) und [43985335177](https://github.com/cstaudy/Haushaltsapp/actions/runs/43985335177) (Pfaderweiterung) sind jeweils mit **conclusion: success** abgeschlossen; damit sind Backend-Integrationstests und statische PWA-Prüfung für diese Commits erfolgreich. Das ist **keine** Browser-Interaktionsprüfung, kein iPhone-Test und keine Sicherheitsfreigabe.

**Offene Risiken und nächster Schritt:** Öffentliche Demo auf Safari/iPhone tatsächlich bedienen (Tabs, Buchungsformular, Reset und Export), insbesondere Service-Worker-Aktualisierungen prüfen. Zwei private Pilotkonten, sichere HTTPS-Backend-Bereitstellung, gemeinsame Synchronisierung, Backup/Restore und echte iPhone-Abnahme bleiben offen. Weiterhin ausschließlich erfundene Testdaten verwenden.

## 2026-11-17 – Navigation und Belegimport in öffentlicher Demo (erste Ausbaustufe)

**Commit:** `dc60e3c37af1a1688679e105b0bc94ff37edc1d6`. In `public-demo/index.html` wurden fünf untere Navigationspunkte auf Start / Finanzen / Mehr reduziert. Konten, Fixkosten und Kategorien bleiben über Unterbereiche unter Mehr zugänglich; Schnellaktionen für Buchungen und Belege ergänzt. Datei-Auswahl für Fotos und PDFs, optionale lokale TextDetector-Erkennung (nur falls Browser unterstützt), eingefügter Belegtext, heuristische Betrags-/Kategorie-Vorschläge und ausdrücklich bestätigte Übernahme in lokale Demobuchungen. Keine Übertragung von Bildern an einen Dienst. PDF-Textextraktion und zuverlässige plattformübergreifende OCR sind **noch nicht** implementiert; bei fehlender Browser-OCR muss Text eingefügt werden. Nur fiktive Daten. Statische Prüfungen ergänzt; iPhone-/Browser-Interaktion und OCR-Qualität noch offen.

## 2026-11-17 – Freiwillige Erfassungsmodi und Dublettenhinweis

**Commit:** `7fa4c7bfc8b6cf35e231128d7aca0ecacebd7754`. Öffentliche Demo bietet unter „Mehr“ drei jederzeit wechselbare lokale Erfassungsmodi (Manuell, Unterstützt, Automatisch vorbereiten); Standard ist Unterstützt. Diese Auswahl ist eine UX-Präferenz, keine echte vollautomatische OCR. Jede Übernahme eines Belegvorschlags erfordert weiterhin Bestätigung. Bei gleicher Bezeichnung, gleichem Betrag und gleichem Buchungstyp warnt die App vor möglicher Dublette; dies ist keine sichere Dublettenprüfung und kann legitime Wiederholungen treffen bzw. anders benannte Duplikate übersehen. Öffentliche Demo bleibt lokale fiktive Vorschau ohne Synchronisierung oder Freigabe für reale Finanzdaten. Statische Tests um UI-Merkmale ergänzt; iPhone-/End-to-End-Abnahme offen.

## 2026-11-17 – Belegvorschläge vor Übernahme editierbar

**Commit:** `e62e7b582b845cd6830c9ca3f350a5d43dfd704e`. In der öffentlichen Offline-Demo wird nach Texterkennung nun ein bearbeitbares Prüf-Formular statt eines sofortigen Übernahme-Buttons angezeigt. Händler/Beschreibung, Betrag, Datum, Kategorie und Sichtbarkeit können vor Speicherung angepasst werden; der Datumsvorschlag wird heuristisch aus DD.MM.YYYY/DD-MM-YYYY/DD/MM/YYYY gelesen. Dublettenwarnung berücksichtigt bei vorhandenem Datum zusätzlich das Datum. Weiterhin keine verlässliche iPhone-/PDF-OCR, kein automatisches Verbuchen, keine echte Synchronisierung. Nur fiktive Testdaten. Statische Tests ergänzt; echte Browser- und iPhone-Prüfung ausstehend.

## 2026-11-17 – PWA-Testregression und Datumskontrolle

Die CI-Läufe `44061150116` und `44061177351` waren fehlgeschlagen (PWA-Job; Backend erfolgreich). Der PWA-Check enthielt noch die alte Dublettenwarnung als Text-Assertion, obwohl die Meldung im bearbeitbaren Belegformular umbenannt worden war. Die Assertion wurde in Commit `ffcbbb4` aktualisiert. Außerdem wurde die Datumsheuristik in der öffentlichen Demo verbessert (`1833996`, `5f0ef36`): Nur tatsächlich gültige Kalendertage werden übernommen; ungültige Datumsangaben führen nicht mehr zum Abbruch der Erkennung. Die jüngsten CI-Läufe müssen noch überprüft werden. Browser- und iPhone-End-to-End-Tests stehen aus; nur fiktive Daten.

## 2026-11-17 – iPhone-Kamera-Einstieg und lokaler OCR-Vorschlag

**Commits:** `b2fa80e81ba58e25b2a1ce6d8539a03ae071dfbb`, `e9d568e3b860ee48a1cce071f0d7d39746542c85`. In der öffentlichen Demo ist ein separater Button „Kamera öffnen“ hinzugefügt, der für die Dateiauswahl `capture=environment` setzt. Die normale Dateiauswahl bleibt verfügbar. Falls der Browser die experimentelle `TextDetector`-API unterstützt, wird nach der lokalen Bilderkennung sofort ein überprüfbarer Buchungsvorschlag erstellt; andernfalls bleibt die manuelle Texteinfügung erforderlich. Die bisherige PDF-Dateiauswahl ist weiterhin keine PDF-Texterkennung. Kamera-Verhalten auf iPhone Safari, Texterkennung und UI müssen am Gerät überprüft werden. Vorherige CI-Läufe `44062686994` und `44062698768` waren erfolgreich; neue CI für diese Änderungen noch gesondert prüfen. Keine realen Finanzdaten.

## 2026-11-17 – Kamera-Button sichtbar und Dateiauswahl zurückgesetzt

Der CI-Lauf für `e9d568e` ist fehlgeschlagen: Der neue PWA-Test erwartete einen Kamera-Button, der im gerenderten `scanPanel` noch fehlte. Die Kamera-Aktion selbst war vorhanden. Mit `9b321a1` wurde der Button in die Belegerfassung aufgenommen. Mit `6bcc669` wird nach der Kamera-Dateiauswahl das `capture`-Attribut entfernt und die normale Datei-Auswahl (`image/*,application/pdf`) wiederhergestellt. Die nächste CI-Prüfung muss abgewartet werden. Keine echte plattformübergreifende OCR und kein iPhone-Gerätetest; weiterhin ausschließlich fiktive Daten.

## 2026-11-17 – Belegerfassung nur auf Wunsch anzeigen

**Commits:** `d70920af7ec9ad2c600044b485c261badde20e77`, `e5a303b10f923c133719c3b4d9bec2768810fbb0`. Das Belegformular ist in der öffentlichen Demo standardmäßig verborgen. Es wird nur durch „Beleg erfassen“ auf Start/Finanzen geöffnet und kann mit „Schließen“ verlassen werden. Bei Wechsel zu anderer Navigation bzw. manueller Bearbeitung wird das Formular ausgeblendet; ungespeicherter Belegtext wird beim expliziten Schließen verworfen. Statische PWA-Prüfungen für Öffnen/Schließen ergänzt. Vorheriger CI-Lauf `44062988375` war erfolgreich. Aktuelle CI und iPhone-Gerätetest noch prüfen; keine verlässliche Safari-/PDF-OCR und weiterhin nur fiktive Daten.

## 2026-11-17 – Belegbetrag plausibler priorisieren

**Commits:** `051ab7f87249f7eca19da5a748e1d555c3fb55ca`, `1a70e15054fb3240b36fdb4575d4886b5ec9352b`. Der lokale heuristische Parser der öffentlichen Demo priorisiert Zeilen mit „Gesamt“, „Endsumme“, „Total“, „Zu zahlen“, „Zahlbetrag“ und „Endbetrag“ gegenüber reinen Betragszeilen; Steuer-, Netto-, Rabatt-, Rückgeld- und Zahlungszeilen erhalten eine negative Gewichtung. Die Erkennung bleibt heuristisch, nicht OCR, und kann bei ungewöhnlichen Belegen falsche Beträge liefern. Der Nutzer muss den Vorschlag vor dem Speichern prüfen. PWA-Statischprüfung erweitert. Vorheriger CI-Lauf `44063117046` war erfolgreich; neuer CI-Lauf muss noch bestätigt werden. Keine echten Finanzdaten und kein iPhone-Gerätetest.

## 2026-11-17 – Verhaltenstests für echte Belegparser-Logik

**Commit:** `1c28ffed650678a867d62e4e96a3a3fc5d31da20`. `scripts/check-pwa.cjs` führt nun die tatsächlich in `public-demo/index.html` definierte Belegparser-Funktion in einer isolierten Node-VM mit ausschließlich erfundenen Textbelegen aus. Sieben Fälle prüfen Gesamtbetrag vor Kartenzahlung, Endsumme vor Rückgeld, Steuerzeilen, ungültige Kalenderdaten, Schaltjahr, nur negative Betragszeilen, fehlende Beträge sowie die private Voreinstellung. Diese Tests betreffen die Textextraktion aus bereits vorliegendem Text, nicht Foto-/PDF-OCR, Browserintegration, Sicherheit oder iPhone-Gerätetests. CI-Lauf für den Commit bei Erstellung noch nicht abgeschlossen.

## 2026-11-17 – Unsichere Belegbeträge kennzeichnen

**Commits:** `3c0781e3c687cdea529501c4eb381e14e3e92249`, `a20d8b63c41303acf0aa52d791c59dc6fd98eb16`. Die öffentliche Demo markiert den lokalen Belegparser-Vorschlag als unsicher, wenn keine eindeutig als Gesamtbetrag bezeichnete Zeile vorliegt oder mehrere gleichrangige, abweichende Summen gefunden werden. Im Prüf-Formular erscheint dann ein sichtbarer Hinweis, den Betrag mit dem Original zu vergleichen. Es erfolgt keine automatische Buchung. Die Verhaltenstests umfassen nun zusätzlich konkurrierende Summen, reine Einzelpreise und einen klaren Gesamtbetrag. Diese Heuristik ist keine statistische OCR-Konfidenz und garantiert keine Korrektheit. Nur fiktive Daten; echte Safari-/PDF-OCR und iPhone-Gerätetest offen.

## 2026-11-17 – Asynchrone Belegerkennung und Datum absichern

**Commits:** `d59ece309e6d64eab716da66e83c7cb4522407fc`, `67ad00a1b33e42f1b7768e6d312c6b88ca7a49ad`. Die öffentliche Demo verwendet eine fortlaufende Anfragekennung, um veraltete `TextDetector`-Ergebnisse nach Schließen, neuem Beleg oder manueller Extraktion zu ignorieren. Das ImageBitmap wird auch bei Erkennungsfehlern geschlossen. Nach Neurendern bleibt die OCR-Statusmeldung erhalten. Beim Speichern einer Belegbuchung wird ein optionales Datum kalendarisch geprüft; neue Tests decken Schaltjahre und unmögliche Daten ab. Die Browser- und Gerätefunktion muss noch praktisch getestet werden; weiterhin keine vollständige iPhone-/PDF-OCR und nur fiktive Daten.

## 2026-11-17 – Belegdateiwechsel und Größenlimits absichern

**Commits:** `a0edf7fb56914354300954b1c20432c1e44ed700`, `3bd4845726dcd53f44cb5d92f335e8adfa57c34f`. Beim Auswählen einer neuen Datei verwirft die öffentliche Demo den noch nicht gespeicherten vorherigen Belegentwurf und entfernt das alte Prüf-Formular. Leere Dateien und Dateien über 12 MiB werden vor dem Erkennungsversuch mit einer verständlichen Meldung abgewiesen. OCR-Rückgaben mit fehlendem `rawValue` werden toleriert. Die Oberfläche weist auf das Verwerfen des Entwurfs und die Größenbegrenzung hin. PWA-Assertions ergänzt. Keine neue PDF-/iPhone-OCR; Browser-/Gerätetests bleiben offen. Nur fiktive Daten.

## 2026-11-17 – Kamera und Dokumentauswahl entkoppelt

**Commits:** `370c4411cf940ba0c02a84c7f90fdcc5f8073225`, `b861319e771e7b1eadf45c39fc72367de03e00a5`. In der öffentlichen Demo sind die Kameraaufnahme (`scan-camera` mit `capture=environment`) und die reguläre Bild-/PDF-Dateiauswahl (`scan-file`) jetzt getrennte Eingaben. Dadurch bleibt die PDF-Auswahl auch nach Abbruch einer Kameraaufnahme unverändert. Beide Eingaben nutzen denselben lokalen Erkennungspfad und dessen Dateigrößen-/Abbruchprüfungen. Der erste CI-Lauf des HTML-Commits schlug fehl, weil der bestehende statische Test noch die alte dynamische `setAttribute('capture')`-Implementierung verlangte; der Test wurde im Folgecommit auf die neue Struktur angepasst. Aktuellen CI-Lauf prüfen. Noch keine zuverlässige iPhone-/PDF-OCR und kein Gerätetest, nur fiktive Daten.

## 2026-11-17 – Fiktiven Beispielbeleg direkt in der Demo testen

**Commits:** `77d2a905371b08c5fa7419fc5929f24aade9d8f1`, `b3ad74f96490280131e6263c38fcca6c240e2320`. Die öffentliche Demo bietet in der Belegerfassung „Mit Beispielbeleg testen“. Ein fest eingebauter erfundener Kassenbon (Beispielmarkt, 12.11.2026, Brot 2,90, Milch 3,50, Gesamt 6,40 EUR, Kartenzahlung 6,40) wird durch den vorhandenen lokalen Parser ausgewertet und im bearbeitbaren Prüf-Formular angezeigt. Der Beispieltext ist ausdrücklich als fiktiv gekennzeichnet; Speichern bleibt eine bewusste Nutzeraktion. Kein Foto/PDF wird dabei gelesen oder hochgeladen. Der Test ist eine UI-/Parser-Probe und ersetzt weder OCR noch iPhone-Gerätetests. PWA-Assertions ergänzt.

## 2026-11-17 – Tausenderbeträge und Datumszeilen im Belegparser

**Commits:** `7b61686d0ac5447cdb3ee4e2f54d33aa2f0f0fd1`, `3106a36879aede4efa15c6db5bcb62548142c016`. Der Parser in der öffentlichen Demo erkennt nun auch Gruppierungen wie `1.234,56 EUR` und `1 234,56 EUR` und ignoriert alleinstehende Datumszeilen im Format `DD.MM.YYYY` bei der Betragssuche. Drei weitere fiktive Verhaltenstests ergänzt. Das ist eine Verbesserung der Auswertung vorhandener Texte, keine neue Foto-/PDF-OCR. Automatische CI-Prüfung und iPhone-Gerätetest gesondert prüfen; nur fiktive Daten verwenden.

## 2026-11-17 – Zweizeilige Summen auf Belegen

**Commits:** `3e296d5cde2e36e31805086e717abe51d10157b0`, `f4bd9238dd9f58b9e137765e3403e17c55681eaf`. Die Textauswertung der öffentlichen Demo berücksichtigt jetzt eine alleinstehende Summenüberschrift (`Gesamt:`, `Summe`, `Zu zahlen` usw.) unmittelbar vor der Betragszeile. Analog werden alleinstehende negative Überschriften (`MwSt:`, `Gegeben:`, `Kartenzahlung` usw.) beim Ranking abgewertet. Drei fiktive Regressionstests ergänzen das Verhalten. Es handelt sich weiterhin um heuristische Textauswertung, nicht um neue Foto-/PDF-OCR; iPhone-Gerätetests ausstehend. Keine echten Finanzdaten in die öffentliche Demo eingeben.

## 2026-11-17 – OCR-Ergebnisse bei Navigation zuverlässig verwerfen

**Commits:** `c0695ce70d200f9f1eb4a7b421cab0fdab907832`, `57826904e829d09d22a9fa920427e26296f251b1`. Der öffentliche Belegimport erhöht seine Anfragekennung jetzt auch beim Wechsel von Haupttabs, Unterbereichen, Einstellungen sowie beim Wechsel in die manuelle Buchung/Bearbeitung. Nach asynchronem `createImageBitmap` wird die Anfrage erneut geprüft, bevor `TextDetector.detect` beginnt; veraltete Bitmaps werden geschlossen. Fehlt `createImageBitmap`, erscheint wie bei fehlendem `TextDetector` der Hinweis auf die manuelle Texteingabe. Statische Tests für die Abbruchpunkte ergänzt. Der vorherige CI-Lauf `7fe984c` für zweizeilige Summen war erfolgreich. Noch keine echte iPhone-/PDF-OCR oder Gerätetests; nur fiktive Daten.

## 2026-11-17 – Belegvorschlag nach Textänderung verwerfen

**Commits:** `3e00052b88a5fc8d3125ca5845a81bbaff4b0b2d`, `f46d75655861492c3543c6ef6100f5d7bad55115`. Bei einer Eingabeänderung im Belegtextfeld (`scan-text`) wird die laufende Erkennungsanfrage ungültig, der lokale Text aktualisiert und ein bisheriger, noch nicht gespeicherter Buchungsvorschlag samt Prüf-Formular entfernt. Eine Statusmeldung fordert zum erneuten Erkennen auf. Damit kann ein veralteter Vorschlag nach Änderung des Quelltexts nicht unbemerkt gespeichert werden. Statische PWA-Assertions ergänzt. Kein Upload und keine neue OCR-Funktion; nur fiktive Daten. Echte Browser-/iPhone-Tests offen.

## 2026-11-17 – Datumsangaben innerhalb von Belegzeilen

**Commits:** `5d85c42c78ca1dd8eafd540e13d237b3c833cdb7`, `153096f60b6b98c64b6347a6f85241b81d66065f`. Der Parser blendet Datumsangaben `DD.MM.YYYY`, `DD/MM/YYYY` oder `DD-MM-YYYY` innerhalb einer Zeile vor der Betragssuche aus, sodass `Datum 12.11.2026` nicht fälschlich einen Geldbetrag erzeugt und `Datum 12.11.2026 Gesamt 7,80` weiterhin 7,80 erkennt. Drei zusätzliche fiktive Regressionstests prüfen beide Fälle und einen Einzelpreis neben dem Datum. Das verbessert nur die lokale Textauswertung, nicht Foto-/PDF-OCR; iPhone-Gerätetest offen. Nur fiktive Daten.

## 2026-11-17 – Rechnungsbeträge erkennen

**Commits:** `f6a004f2cdbc7667e34407903251e3c619b22bdf`, `badfc3909a31760c86fcc0137332d4d62db2a51e`. Die lokale Textauswertung erkennt zusätzlich die Summenbezeichnungen `Rechnungsbetrag`, `Fälliger Betrag` und `Zu bezahlen`, auch wenn der Betrag in der folgenden Zeile steht. Drei fiktive Regressionstests prüfen Rechnungsbetrag vs. Netto/MwSt, mehrzeilige Rechnungsbeträge mit Tausendergruppierung und `Zu bezahlen`. Bestehende manuelle Prüfung und explizite Speicherbestätigung bleiben unverändert. Keine Foto-/PDF-OCR hinzugefügt; nur fiktive Daten und kein echter iPhone-Test.

## 2026-11-17 – Mehrdeutige Summenzeilen warnen

**Commits:** `f09390abb52fe653d1b60c85ba5593c036a147f1`, `37719f7826d238aa86decfcd8466f0d124ff68f9`. Enthält dieselbe Belegzeile wie der gewählte Gesamtbetrag noch einen anderen Geldbetrag, markiert der Parser den Vorschlag nun als unsicher (`uncertain=true`). Der bestehende Warnhinweis fordert dann zum Vergleich mit dem Originalbeleg auf; eine identische Betragswiederholung allein erzeugt keine zusätzliche Warnung. Zwei fiktive Verhaltenstests ergänzen dies. Weiterhin keine automatische Speicherung, keine neue OCR und kein echter iPhone-Test; ausschließlich fiktive Belege verwenden.

## 2026-11-17 – Abgeschnittene Zahlen nicht als Geldbeträge übernehmen

**Commits:** `a5c1f29d29d582a377d867d4c0ecaa0e8e64675d`, `d3a8eaf4063923efaad07a2da850ce744b252ef6`. Die Belegtext-Auswertung verwirft einen gefundenen Geldbetrags-Teilstring, wenn unmittelbar davor oder danach eine weitere Ziffer, ein Punkt oder Komma steht. Damit werden aus zu langen ungruppierten Zahlen oder Belegnummern keine verkürzten vermeintlichen Geldbeträge. Drei fiktive Regressionstests prüfen ungruppierte siebenstellige Beträge, lange Belegnummern und einen zu großen gruppierten Betrag. Die Demo bleibt auf Beträge unter 1 Mio. Euro begrenzt. Keine neue OCR, kein echter iPhone-Test, keine realen Finanzdaten.

## 2026-11-17 – Konkrete Begründung bei unsicheren Belegbeträgen

**Commits:** `7e20e3ec0bfb28202cbd419116c890d5c29627fd`, `11f69dfe42b2df188bc7d72853ce39ec3582d5c4`. Der lokale Belegparser liefert neben `uncertain` nun `uncertaintyReason`: mehrere verschiedene Summen, verschiedene Beträge auf derselben Zeile oder keine eindeutig bezeichnete Gesamtsumme. Die bestehende Warnung im editierbaren Prüf-Formular zeigt diesen Grund HTML-escaped an und fordert weiterhin zum Vergleich mit dem Originalbeleg auf. Die bestehenden 27 fiktiven Verhaltenstests prüfen jetzt auch die Anwesenheit und ausgewählte Inhalte dieser Gründe. Keine automatische Buchung, keine Foto-/PDF-OCR und kein echter iPhone-Test.

## Plattformübergreifende Produktanforderung (2026-11-17)

**Verbindlich:** Die Haushaltsapp wird gleichwertig für iOS/iPhone (Safari, installierte Web-App) und Android (Chrome, installierte Web-App) entwickelt. Eine gemeinsame Web-Codebasis ist die Ausgangsbasis; keine Funktion darf ausschließlich von `TextDetector`, `capture=environment` oder einer anderen plattformspezifischen API abhängen. Kamera-, Datei-, Beleg-, PDF-, Offline-, Speicher-, Berechtigungs-, Tastatur-, Datums- und Navigationsabläufe brauchen zugängliche Fallbacks und Tests auf beiden Systemen. CI- und Parser-Tests sind keine Gerätetests; Freigabe erst nach realen iOS- und Android-Tests. Sicherheits- und Datenschutzstandards gelten identisch. Die derzeitige lokale Demo bleibt fiktiv und darf nicht für echte Finanzdaten genutzt werden. Zusätzlich wurde die Reihenfolge der Beleg-Warnungsgründe für reine Einzelpreise korrigiert (`87c97a7`).

## 2026-11-17 – Plattformübergreifender Dateiimport

**Commits:** `3b2d7f2742b113dd2fe17cb7e4dc63899c6d8a8d`, `7c03e0433bbb2f7a502dd2231ed870dd00f94624`. Der Dateiimport leert nach dem Lesen der ausgewählten `File`-Referenz den Input-Wert, damit derselbe Beleg auf iOS und Android erneut ausgewählt werden kann. Bei leerem MIME-Typ wird die Dateiendung als Fallback für PDF bzw. gängige Bildformate (JPEG, PNG, WebP, HEIC, HEIF, GIF, BMP) verwendet; ein nicht passendes Dateiformat bleibt abgewiesen. Die bestehende 12-MB-Grenze, lokale Verarbeitung und manuelle PDF-Texteingabe bleiben bestehen. Dies garantiert weder Decodierung aller Bildformate noch OCR-Unterstützung auf iOS/Android; reale Gerätetests offen. Statische Regressionstests ergänzt. Nur fiktive Daten.

## 2026-11-17 – Bild-Decodierung ohne createImageBitmap

**Commits:** `c64190a1fd2cf330c89f753f2a77c9f1cb092c02`, `67e1c2fad2ef85052bbeec7c1e5b12b78e8c14fa`. Bei vorhandener nativer `TextDetector`-API, aber fehlendem `createImageBitmap`, wird das Bild alternativ lokal per `Image` und temporärer `URL.createObjectURL` geladen. Die Objekt-URL wird nach dem Laden oder Fehler per `finally` widerrufen; ImageBitmap wird bei Verwendung geschlossen. Laufende Erkennung wird nach dem Laden und nach `detect` gegen die Anfragenummer und den offenen Dialog geprüft. Statische PWA-Assertions prüfen beide Wege und Aufräumlogik. **Kein vollständiges OCR auf iOS:** fehlt `TextDetector`, bleibt die manuelle Texteingabe. Kein Bild-Upload; ausschließlich fiktive Belege. Reale iOS-/Android-Gerätetests stehen aus.

## 2026-11-17 – OCR-Fähigkeit im Browser transparent anzeigen

**Commits:** `9d1e1f0bda3f5b8a6fe887b6f8c2c3c0c0ccf11d`, `0c59896bf5812879481c1828973a17c4d26f392d`. Im Belegdialog zeigt ein `role=status`-Hinweis abhängig von der tatsächlichen `TextDetector`-Verfügbarkeit an, ob die experimentelle lokale Foto-Texterkennung angeboten wird. Ohne API verweist die Vorschau auf manuelle Texteingabe oder fiktiven Beispielbeleg; PDF-Text wird ausdrücklich als nicht automatisch erkannt gekennzeichnet. Keine plattformabhängige Erfolgsgarantie und keine neue OCR-Engine. Statische PWA-Prüfungen ergänzt. Kein Upload; nur fiktive Belege. Geräteprüfungen auf iOS/Android offen.

## 2026-11-17 – Plattformübergreifende Abnahmematrix

**Commits:** `8ca726e811678eebbc315a6a4d7657c9638ec83d`, `e021ac15635e1f3e2e6879264a49ae2e966df503`. Neue Datei [`docs/PLATTFORMTESTS-IOS-ANDROID.md`](PLATTFORMTESTS-IOS-ANDROID.md) mit 16 konkreten Testfällen in vier Umgebungen (iPhone Safari/PWA und Android Chrome/PWA), nachvollziehbaren Testschritten und Dokumentationsfeldern. Alle Gerätetests stehen explizit auf **offen**. Der PWA-CI-Check stellt die Anwesenheit der Matrix und zentraler Begriffe sicher, simuliert aber keine mobilen Geräte. Weiterhin nur fiktive Daten und keine Freigabe für reale Finanzdaten.

## 2026-11-17 – Lokale Belegbild-Vorschau als OCR-Fallback

**Commits:** `df46c5d2a953c162349b339bfefebdc136b7cad1`, `824db6e4e0b6b01dfe4622893e01ff6dde8b5281`. Ein ausgewähltes Bild bis 12 MB wird zusätzlich zur optionalen `TextDetector`-Erkennung als lokale Bildvorschau im Belegdialog angezeigt. Nutzer können den Betrag bei fehlender OCR direkt vom Foto ablesen und manuell eingeben. Temporäre Objekt-URLs werden bei Dateiaustausch und Schließen/Navigieren aus dem Dialog freigegeben; eine neue Render-Ausgabe während offener Erfassung behält die Vorschau. Statische CI-Checks ergänzen Ressourcenbereinigung und Vorschautexte. Dies garantiert keine HEIC-Decodierung auf jedem Gerät; echte iPhone-/Android-Tests offen. PDF bleibt manuell, kein Upload, nur fiktive Belege.

## 2026-11-17 – Keine veralteten Belegbild-Vorschauen

**Commits:** `85c693114111bf0170fcf4bdf937e7bcada31382`, `fbab13cd714720e7a44babdbb286a32891403f81`. Beim Wechsel der Belegdatei wird der bisherige Vorschau-DOM-Knoten (`scan-image-preview`) entfernt und die zugehörige lokale Objekt-URL widerrufen. Die neu angelegte Vorschau erhält dieselbe eindeutige ID; auch nach Wechsel auf PDF, ungültige oder zu große Datei bleibt kein altes Bild sichtbar. Statische Regressionstests ergänzen diese Invariante. Keine echte Geräteprüfung, keine OCR-Verbesserung, nur fiktive Daten.

## 2026-11-17 – Kameraabbruch und nicht darstellbare Bilder

**Commits:** `8e5b7b1712224bbf8b19a788be5db1f6a08236a7`, `28ecb23ec785e86a833afc9ebea4e7f4c07b73b0`. Beim Abbrechen des Datei-/Kamera-Dialogs ohne gewählte Datei wird die laufende OCR-Anfragenummer nicht mehr erhöht und der bisherige Belegvorschlag bzw. die Bildvorschau bleibt erhalten. Ein Bildladefehler in der lokalen Vorschau zeigt jetzt einen lesbaren Hinweis auf ein nicht unterstütztes Bildformat sowie JPEG/PNG oder manuelle Eingabe als Alternativen. Die Fehlermeldung berücksichtigt inzwischen ungültig gewordene Erkennungsanfragen. Statische Regressionstests ergänzt. Keine echte Geräteprüfung und keine plattformübergreifende OCR-Engine.

## 2026-11-17 – Belegbild unabhängig vom Text entfernen

**Commits:** `f61a4d2d8428d5f6a892ca33cf77287d7938fb01`, `4509bb48a0b2ca0eab5339af08973ca22290dddb`. Die lokale Belegbild-Vorschau besitzt in beiden Renderpfaden die Schaltfläche „Bildvorschau entfernen“. Der Klick invalidiert eine noch laufende OCR-Anfrage, entfernt die Bildvorschau und widerruft die temporäre Objekt-URL, ohne `scanText` oder den vorhandenen Prüfvorschlag zu löschen. Statische PWA-Assertions prüfen die beiden Buttons und den Abbruchpfad. Es wird kein Belegbild auf einen Server hochgeladen. Funktion noch nicht auf realem iPhone oder Android getestet; ausschließlich fiktive Belege.

## 2026-11-17 – Bildformat-Fehler auch nach Neuzeichnen sichtbar

**Commits:** `2b93eb16ea56a3f99b02da3a465d1e29e6499344`, `37a9fffd25af4044aa71be2359570add0aa95801`. Der Zustand `scanPreviewError` hält fest, wenn der Browser die lokale Belegbild-Vorschau nicht decodieren kann. Auch nach einem erneuten `render()` bleibt der verständliche JPEG/PNG- bzw. Texteingabe-Hinweis sichtbar. Der neu gerenderte Bildknoten erhält einen Fehler-Listener. Bei neuer Datei, Bildentfernung oder geschlossenem Dialog wird der Zustand zurückgesetzt. Statische Regressionstests ergänzt. Keine echte iPhone-/Android-Prüfung, keine neue OCR-Unterstützung; nur fiktive Belege.

## 2026-11-17 – Zugängliche Bildfehler und einheitliche Eventbehandlung

**Commits:** `44b3aa54821e3780de65ce34edd841b5b6b9a1cc`, `2e8c0717096bba563de0904329401e5fff8e50c3`. Der gerenderte Belegbild-Knoten verwendet statt eines Inline-`onerror` einen JavaScript-Eventlistener. Fehler setzen den alternativen Bildtext, den persistenten Bildformatfehlerzustand und den lesbaren JPEG/PNG-Fallback-Hinweis. In beiden Vorschaupfaden ist die Hinweiszeile als `role="status"` ausgezeichnet. Statische CI-Assertions schützen die Umsetzung. Eine echte Screenreader- und Smartphone-Prüfung steht aus; keine neue OCR-Engine, nur fiktive Belege.

## 2026-11-17 – Eingrenzung erlaubter Bilddateitypen

**Commits:** `420ad7403ac42e7a9966c853bb5ee1d25b589c63`, `aa50b3b44ad4d28ccb3fe301fbc596c8f56b801e`. Die Belegauswahl akzeptiert nicht mehr pauschal `image/*` als MIME-Typ, sondern explizit JPEG, PNG, WebP, HEIC, HEIF, GIF und BMP; bei leerem MIME-Typ gilt weiterhin die bekannte Dateiendungs-Fallbackliste. SVG wird abgelehnt und der Nutzer erhält eine konkrete Fehlermeldung. Statische PWA-Prüfungen sichern die MIME-Allowlist und SVG-Ablehnung. MIME-Angaben können falsch sein; dies ist keine vollständige Inhaltsvalidierung. Bild-Decodierung und OCR auf echten Geräten bleiben ungetestet, nur fiktive Belege.

## 2026-11-17 – Lokale Bildsignaturprüfung vor Vorschau/OCR

**Commits:** `30692480997a83afd29382c1b0eea7b8cd1dbf96`, `9dc8eb5c96181d0b71440de246921d9ac480e5d5`. Neue Funktion `receiptImageSignature(file)` liest die ersten 32 Bytes mit `file.slice(...).arrayBuffer()` und erkennt typische JPEG-, PNG-, WebP-, GIF-, BMP- und HEIF/HEIC-Signaturen. Dateien ohne erkennbare Signatur werden vor Erzeugung einer Objekt-URL und vor OCR abgewiesen; nach der asynchronen Prüfung wird die aktuelle Anfrage nochmals kontrolliert, um veraltete Ergebnisse zu vermeiden. Statische CI-Prüfungen ergänzt. Signaturprüfung ist nur eine Plausibilitätsprüfung, keine vollständige Bildvalidierung; HEIF-Marken nicht vollständig und Decoder-Unterstützung bleibt geräteabhängig. PDF bleibt manuell. Nur fiktive Belege; Gerätetests offen.

## 2026-11-17 – Verhaltenstests für Bildsignaturen

**Commit:** `c1adbb6be8f95c82dc996a5d5d4ce584bd5d9d29`. `scripts/check-pwa.cjs` extrahiert die echte asynchrone Funktion `receiptImageSignature` aus `public-demo/index.html` und führt sie im Node-VM-Kontext mit synthetischen Bytefolgen aus. 13 Fälle: JPEG, PNG, WebP, GIF87a, GIF89a, BMP, HEIC, HEIX, MIF1, SVG, Text, leer, abgeschnittene PNG-Signatur. Erwartete Formate und Ablehnungen werden tatsächlich verglichen. Test läuft asynchron mit Fehlercode bei Fehlschlag. Synthetische Signaturen prüfen weder vollständige Bilddateien noch reale iOS-/Android-Decoder oder Dateiauswahl. Nur fiktive Testdaten.

## 2026-11-17 – MIME-Typ gegen Bildsignatur abgleichen

**Commits:** `b00e88328a0796d4016bdc466f6214b65d561251`, `f73ce92bb68f5be65792623a1d3ede48a0246cb5`. Nach der asynchronen Signaturprüfung wird ein vorhandener Bild-MIME-Typ mit dem tatsächlich erkannten Format verglichen. JPEG, PNG, WebP, GIF und BMP müssen übereinstimmen; HEIC/HEIF werden als gemeinsame `heif`-Familie behandelt. Bei Widerspruch erscheint ein klarer Hinweis, und es wird keine Bild-URL erstellt oder OCR gestartet. Bei leerem MIME-Typ bleibt der bisherige Dateiendungs-Fallback mit Signaturprüfung aktiv. Statische Regressionstests ergänzt. Dies ist keine vollständige Inhaltsprüfung, und echte iPhone-/Android-Tests stehen aus.

## 2026-11-17 – Praktische OCR- und Bilderkennungstests vorbereitet

**Commits:** `ca22c2f5baf9f299404bf2c2234c5cb6daed7a9b`, `e9651eac7b8362e9f34dffc8c01d1d5491dc82f7`, `b72724dc8b570907b97f8633606b4017b95b9bfd`. Unter `public-demo/ocr-test.html` liegt ein browserseitiger Selbsttest mit einem per Canvas gezeichneten, fiktiven Beleg. Er prüft `TextDetector` gegen TESTMARKT, 12.11.2026 und 24,90 und unterscheidet Erfolg, Fehlversuch und fehlende API. CI prüft Vorhandensein und JavaScript-Syntax der Testseite, aber keine echte OCR. Die Plattformtestmatrix enthält konkrete Schritte für iPhone Safari/PWA und Android Chrome/PWA inklusive JPEG/PNG, HEIC/HEIF, Kamera, Dateiablehnung, Race Conditions und Datenschutz. Alle realen Geräteergebnisse sind weiterhin offen.

## 2026-11-17 – Erster realer iPhone-Safari-OCR-Test

Der Testende meldet für `public-demo/ocr-test.html`: **„Nicht unterstützt – TextDetector fehlt.“** In `docs/PLATTFORMTESTS-IOS-ANDROID.md` protokolliert (`327c1d34209ae4cd819bca7d90fb30ce5197b576`). Damit ist die bisherige experimentelle Browser-OCR auf dem getesteten iPhone/Safari nicht verfügbar. Manueller Fallback und Bildanzeige sind noch nicht praktisch verifiziert. iPhone-Modell, iOS-/Safari-Version fehlen. Kein Beleg für iPhone-PWA oder Android. Eine browserübergreifende, möglichst lokale OCR-Engine ist erforderlich, bevor automatische Texterkennung auf iOS freigegeben werden kann.

## 2026-11-17 – Reales iPhone-Safari-Ergebnis: PNG-Vorschau und manuelle Eingabe

Der Testende bestätigt mit dem künstlich erzeugten TESTMARKT-PNG-Beleg (5,77 EUR, 12.11.2026): **„Bild sichtbar, manuelle Eingabe funktioniert.“** In der Plattformmatrix protokolliert (`f3486a3a4a515ad512b83c359df1992ce02c15da`). Das bestätigt nur den konkreten PNG-Anzeige- und manuellen Eingabepfad in Safari auf dem getesteten iPhone. `TextDetector` ist dort weiterhin nicht verfügbar; keine automatische OCR bestätigt. JPEG, HEIC/HEIF, PWA und Android noch offen.

## 2026-11-17 – Foto-Vorschau auf iPhone anhand Screenshot bestätigt

Screenshot des Testenden zeigt ein Stuhlfoto sichtbar in der Belegbild-Vorschau sowie „Bildvorschau entfernen“. Als **erfolgreiche Bildanzeige** protokolliert (`3b4211aab4c13a8a413c639c8b4b510837c18589`). Originalformat (HEIC/JPEG), exakter Browser-/PWA-Modus und OCR sind daraus nicht abzuleiten. Der HEIC-Test bleibt offen. Keine echte Texterkennung bestätigt.

## 2026-11-17 – iPhone-Fotoimport: Aufnahme und Galerie getrennt

Der Testende hat das Stuhlfoto mit der iPhone-Kamera aufgenommen und anschließend über Medien/Galerie in der App ausgewählt. Damit ist der **Galerieimport eines zuvor aufgenommenen Fotos** bestätigt, nicht die app-interne Kamera-Schaltfläche. Die Testmatrix wurde entsprechend präzisiert (`8fa30f2533ebc6f05116ba5521b864149f312bba`). HEIC-Originalformat und OCR bleiben offen.

## 2026-11-17 – iPhone: Direkte Kameraaufnahme und Vorschau bestätigt

Der Testende hat über die Kamera-Funktion der App direkt ein Foto aufgenommen; Screenshot zeigt das neue Bild in der lokalen Vorschau. Damit ist neben PNG-Import und Galerieimport auch der **direkte Kamera-Aufnahmeweg mit Bestätigung** auf dem getesteten iPhone erfolgreich. Dokumentiert in der Plattformmatrix (`351c71e4b03a56f17684be128a325cfada281408`). Kameraabbruch, tatsächliches HEIC/HEIF-Format, PWA, Android und automatische OCR sind weiterhin offen. `TextDetector` fehlt auf dem getesteten iPhone in Safari.

## 2026-11-17 – Experimentelle Tesseract.js-OCR für iPhone Safari

**Commits:** `4b81444ffc5dba3490b9544800551638b7f14a15`, `d34e0cbcf9a106fd9f993e2a38be7dcc42b993ac`, `51470006fcf6f68f3a7745d89b86d3aabdf758ad`, `783feee54870bdcbcbb8d77ad22c4619ffc7e017`. In der Belegerfassung erscheint nach Auswahl eines gültigen Bildes „Lokale OCR ausprobieren“. Nach explizitem Tippen lädt die App Tesseract.js 5.1.1 über jsDelivr und startet einen deutschen OCR-Worker (`deu`), führt die Erkennung des lokal ausgewählten Bildes aus und reicht erkannten Text an die bestehende Belegauswertung weiter. Statusanzeige und manuelle Fallback-Eingabe bleiben erhalten. **Experiment, nicht auf Safari/Android verifiziert**: Browser-/Netzwerk-/CSP-/Worker-Kompatibilität und Sprachdaten-Download müssen praktisch getestet werden. Das Bild soll lokal bleiben, jedoch werden Bibliothek und Sprachdaten von einem Drittanbieter-CDN geladen; Datenschutz und Netzwerkanfragen vor Produktion prüfen. Keine produktive Freigabe, nur fiktive Testbelege. Vorübergehende CI-Regression wegen veralteter Assertion zur Bildzustandsbereinigung mit `783feee` korrigiert; CI-Endstatus erneut prüfen.

**Nachtrag:** Für den neuen OCR-Aktionspfad wurde der Click-Handler asynchron gemacht (`ae4f1434bc82087b8afda3e3db6524d4d9766801`), nachdem die CI einen JavaScript-Syntaxfehler durch `await` im bisherigen synchronen Handler aufgedeckt hatte. Freigabe erst nach erfolgreicher CI und echtem iPhone-Test.

## 2026-11-17 – Erste reale Tesseract.js-Texterkennung auf iPhone erfolgreich

Screenshot des Testenden zeigt, dass die neue opt-in Tesseract.js-OCR auf dem getesteten iPhone in Safari Text des fiktiven Belegs in das Eingabefeld geschrieben hat. Sichtbar: `Gesamt 5,77€`, `Datum: 12.11.2026`, `Äpfel 1 kg 2,49€`; OCR-Fehler bei Milch (`Milch 11 129` statt `Milch 1 l 1,29 €`). Als realer Teil-Erfolg in der Plattformmatrix protokolliert (`353cc6dca83296487437ed44d1f44fcc02c591b6`). **Nicht bestätigt:** Korrekte Betragsübernahme in Buchungsvorschlag, weitere Geräte, Offline-Betrieb oder Datenverkehr. Der frühere `TextDetector`-Test bleibt negativ, da es sich um eine andere OCR-Engine handelt.

## 2026-11-17 – iPhone OCR bis Buchung: ein fiktiver Beleg erfolgreich

Neuer Screenshot des Testenden zeigt in der Finanzen-Liste eine Buchung `Testmarkt`, `−€ 5,77`, `Lebensmittel`, `Nur für mich`. Zusammen mit dem vorherigen Tesseract-OCR-Screenshot ist die Kette **Belegbild → OCR-Text → Auswertung → erfasster Eintrag** für den fiktiven Testbeleg auf iPhone Safari bestätigt. Dokumentiert in der Plattformmatrix (`ad5ad9f72a6fbcf3552b59dc21fac8c9bf1fb315`). Das Buchungsdatum ist nicht sichtbar; Einzelpositionsfehler und Tests mit weiteren Belegen, PWA/Android, Offlinebetrieb und Datenverkehr bleiben offen. Keine echte Banktransaktion.

## 2026-11-17 – Buchungsdatum nach iPhone-OCR bestätigt

Der Testende hat den aus dem fiktiven TESTMARKT-Beleg entstandenen Eintrag unter „Bearbeiten“ geprüft und bestätigt: **Datum 12.11.2026**. Damit sind für diesen einen Safari-End-to-End-Test Geschäft, Gesamtbetrag 5,77 EUR, Datum, Kategorie und Zuordnung nach der OCR-Auswertung bestätigt. Testmatrix aktualisiert (`4f5a47f613fd4e31b7a3ff4f00623fabc450be61`). OCR-Einzelpositionsfehler, weitere Belege, PWA/Android, Persistenz und Offline-/Datenschutzprüfung bleiben offen.

## 2026-11-17 – Belegbuchung und berechneten Kontostand verknüpfen

**Commits:** `fb69c3ab7cb8c257b9585d61041fb978c38bff72`, `8c2a6e602be38e1fcdb178daa3a49bf7603656e4`, `dd92b23c7c33b2e6007bb0053d2bae0ef74ee4de`. Bei OCR-Belegprüfung und manuellen Einnahmen/Ausgaben ist die Kontozuordnung optional. Standard: **keine Zuordnung**, um vorhandene Startstände nicht versehentlich doppelt zu belasten. Explizit zugeordnete Ausgaben reduzieren den **berechneten** Kontostand, Einnahmen erhöhen ihn. Die Kontenübersicht zeigt Startstand, Bewegungen und berechneten Stand, die Finanzliste Datum und Konto. Die Baseline bleibt unverändert; Änderungen einer Buchung wirken über die Neuberechnung, nicht durch wiederholtes Abziehen. **Keine Live-Bankverbindung, keine echte Buchung, nur lokale Demo mit fiktiven Werten.** Noch nicht auf iPhone/Android praktisch geprüft. Bestehende Buchungen ohne Kontozuordnung verändern keinen Kontostand. Für echte Bankstände später Abstimmung, Status (vorgemerkt/gebucht) und Duplikatabgleich erforderlich.

## 2026-11-17 – Kategorien aus Belegtext vorschlagen

**Commits:** `875e860b22a62928d8008af279b942ec86e9d728`, `fceb4482d4d103dfc93a0422fc1871d142874eb4`, `8ebc1b640869c722a91b1994c7480fcee0d4f283`, `800aad445eda44c75eaf21974af1b15f276b10cc`. Die Belegauswertung nutzt nun transparente Schlüsselwörter für Haustiere (Tierarztpraxis/Tierklinik/Tierbedarf), Lebensmittel (SPAR/BILLA usw.), Gesundheit, Mobilität, Drogerie, Wohnen und Kleidung. Bei eindeutiger Regel wird eine Kategorie vorgeschlagen, bei Mehrfachtreffern/keinem Treffer die Standardkategorie mit Warnhinweis; der Nutzer muss vor Speichern prüfen und kann ändern. Insbesondere `Tierarztpraxis` darf nicht zugleich die allgemeine `Arztpraxis`-Regel auslösen. Verhaltenstests mit fiktiven Belegen ergänzt. **Nicht KI, keine Gewissheit**, keine automatische Speicherung. Die Kategorie dient der Ausgabenübersicht; der berechnete Kontostand wird unabhängig von der Kategorie nur durch bestätigte, einem Konto zugeordnete Buchungen verändert. Reale iPhone-Tests für neue Kategorien stehen aus.

## 2026-11-17 – Belegbuchungen in Finanzliste markieren und Doppelbelastungen warnen

**Commits:** `c8df8781476d728e9063dc8e0f26936b941434bc`, `9fbd86f2ac14a894d02c4ddaa95021eb5656b806`. Ein nach ausdrücklicher Bestätigung aus einem OCR-Beleg erzeugter Eintrag erhält `source:'receipt'` und wird in der Finanzliste als **„🧾 Beleg erfasst“** markiert. Die bestehende Warnung bei gleichem Händlernamen/Betrag bleibt erhalten; zusätzlich warnt die App bei gleichem **Konto, Datum und Betrag**, selbst wenn Händlertexte voneinander abweichen. Nutzer kann Warnung bestätigen, daher **keine garantierte Duplikatvermeidung**. Der berechnete Kontostand basiert weiterhin auf einmaliger Aggregation aller zugeordneten Einträge; keine direkte Bankbelastung. **Wichtig:** Die Vorschau speichert Buchungsdaten und Belegherkunft, aber nicht dauerhaft das Originalfoto. Eine künftige Bankanbindung benötigt vorgemerkte/gebuchte Status, eindeutige Banktransaktions-IDs, Matching und Abgleich mit dem Referenzsaldo, um doppelte Abzüge sicher zu verhindern. iPhone-/Android-Praxistest dieser Erweiterung noch offen.

## 2026-11-17 – Konzept für Bankabgleich festgelegt

Der Entwicklungsplan konkretisiert die Trennung von Belegnachweis, einmaliger Ausgabe und Banktransaktion (`6db6e5e29f4ea5d0d2a32e5411ab5e31c2d266b0`). Vorgesehene Zuordnung über eindeutige Banktransaktions-ID/Konto, heuristische Kandidatensuche und ausdrückliche Bestätigung bei Unsicherheit. Bank-Ist-Stand und prognostizierter Stand getrennt, damit vorgemerkte Ausgaben nach Bankbuchung nicht doppelt abgezogen werden. Belegfoto derzeit **nicht dauerhaft gespeichert**, keine Bankanbindung; ausschließlich Planung, noch nicht implementiert. Offene Aufgaben: Datenmodell, Migrations-/Startsaldo-Logik, Belegablage, Bankanbieter und Tests.

## 2026-11-17 – Abgleich-Prototyp in Demo umgesetzt

Commits `93a641d9aa6b74f779744d23c8521c18edccce72` und `5711e7ee9e3c8af059975de3e2a990dfcc9181ba`: neuer Tab **Abgleich** in `public-demo/index.html`. Drei fest hinterlegte fiktive Bankbewegungen (Tierarzt 86,40 EUR, SPAR 32,50 EUR, Miete 700 EUR), Anzeige mit Belegen aus gespeicherten OCR-Buchungen (`source:'receipt'`). Kandidatensuche prüft gleicher Betrag, passendes/noch nicht zugeordnetes Konto und Datumsabstand maximal sieben Tage; Zuordnung nur nach Nutzerbestätigung, Rücknahme möglich. Zuordnungen werden lokal im Demo-Datensatz gespeichert und wirken **nicht** auf Kontostände; Bankbewegungen sind ausschließlich fiktive UI-Testdaten und werden nicht als echte Ausgaben importiert. Händlernamen werden noch nicht verglichen; Matching ist unsicher und kein echter Bankabgleich. Originalfotos werden noch nicht dauerhaft gespeichert. iPhone-Praxistest ausstehend.

## 2026-11-17 – Priorität: klare Haushaltsbuch-Struktur und Duplikatschutz

Nutzerentscheidung: Fokus auf verständliche manuelle Erfassung, saubere Kategorien, getrennte Fixkostenplanung und tatsächliche Buchungen, nachvollziehbare Kontozuordnung, Belege und später ausschließlich **lesenden** Bankabgleich. Keine Zahlungs-/Überweisungsfunktionen und kein klassisches Onlinebanking. Implementiert (`3e4a739`): identische Ausgaben/Buchungen mit gleichem Namen, Datum, Betrag, Konto und Typ werden bei der Belegerfassung und im manuellen Buchungsformular blockiert; manuelle Buchungen haben jetzt ein editierbares Buchungsdatum. Die Startseiten-Summe ist ausdrücklich **alle erfassten Ausgaben, ohne geplante Fixkosten**, nicht fälschlich ausschließlich variable Ausgaben. Bestehende Beleg-/Bank-Testzuordnung bleibt ein Vorschau-Prototyp und ändert den Saldo nicht. Statische Tests (`f7f2121`). Einschränkungen: Unterschiedliche Händlerbezeichnungen, fehlende Daten, Teilzahlungen und Bankimport benötigen später robusten idempotenten Abgleich; keine Garantie gegen alle Duplikate. Fixkostenpläne und Ist-Zahlungen bleiben getrennte Datenbereiche, dürfen in einer späteren Gesamtauswertung nicht doppelt gezählt werden. iPhone-Praxistest dieser Änderungen offen.

## 2026-11-17 – Fixkostenplan mit tatsächlicher Zahlung verknüpfen

Umgesetzt in `public-demo/index.html` (`db92fe4c06d27066eba8ad51f21c82913798d448`): Manuelle Einnahmen-/Ausgabenbearbeitung bietet optional die Auswahl einer bestehenden Fixkostenposition (`fixedId`, bei Speichern validiert). Die Verknüpfung markiert eine bereits erfasste Buchung, **erstellt keine weitere Buchung und belastet den Kontostand nicht erneut**. In Mehr → Abos & Fixkosten gibt es eine kompakte Plan-/Ist-Ansicht je Position: Planbetrag und Summe der zugeordneten tatsächlichen Ausgaben mit Buchungsdatum im aktuellen Monat. Der Plan selbst ist kein Kontoumsatz. Die Buchungszeile zeigt bei Zuordnung den Fixkostenplan. Statische Tests ergänzt (`1064b386c2bb7fb878a14cd402f0a8285781c668`). Noch offen: iPhone-Praxistest, komfortable Verknüpfung beim Belegscan, Monatsnavigation und fachlicher Abgleich von Bankbuchungen/Belegbildern. Das Ist ist ausschließlich aus gespeicherten manuellen/Beleg-Buchungen berechnet, keine Bankdaten. Historische Buchungen ohne Datum können noch nicht monatlich zugeordnet werden.

## 2026-11-17 – Beleg direkt einem Fixkostenplan zuordnen

In der Belegprüfung gibt es jetzt die optionale Auswahl „Fixkostenplan“ (`a2106397`). Beim Speichern wird `fixedId` nur übernommen, wenn die referenzierte Planposition existiert. Die Zahlung bleibt **ein einziger** Ausgabeneintrag; die Plan-/Ist-Auswertung liest dieselbe Buchung. In der manuellen Bearbeitung ist eine Fixkostenzuordnung für Einnahmen ausdrücklich gesperrt. Die aktuelle Monatsanzeige nutzt das lokale Jahr/den lokalen Monat statt UTC. Ergänzte statische Tests (`3ac2a966`). Noch nicht auf iPhone Safari/PWA oder Android praktisch getestet. Offene Punkte: eine verlässliche eindeutige Buchungsidentität beim künftigen read-only Bankimport, Löschung/Umbenennung verknüpfter Pläne, Belegbildspeicherung und Zeitraumauswahl.

## 2026-11-18 – Erster lokaler Bank-CSV-Prüfschritt (Feature-Branch)

**Branch:** `feature/csv-local-preview-2026-11-18`. **Dateien:** `public-demo/csv-preview.js`, `public-demo/index.html`, `public-demo/service-worker.js`, `scripts/csv-preview.test.cjs`, `.github/workflows/project-quality.yml`, diese Übergabe und `docs/ENTWICKLUNGSPLAN.md`. **Commits (Code):** `e55845c`, `605b2c8`, `56503f5`, `38e82e2`, `a58f560`, `007d213`, `e8744c0`.

**Ergebnis:** In **Mehr → Konten** der öffentlichen lokalen Beispiel-Demo ist ein ausschließlich lesender CSV-Auszug-Prüfbereich integriert. CSV-Dateien bis 1 MB / 3000 Datenzeilen werden nur im Browser-Arbeitsspeicher verarbeitet, mit wählbarem Trennzeichen (Semikolon, Komma, Tabulator), expliziter Zuordnung von Datum, Verwendungszweck und Betrag oder Soll/Haben, manuell ausgewähltem Haushaltskonto und einem frei ausgewählten Dreimonatsfenster. Datums- und Cent-Betragsparser lehnen mehrdeutige Eingaben ab, auch beschädigte Anführungszeichen und überlange Felder. Jede Zeile erhält einen unverbindlichen Hinweis: Neu, Duplikatverdacht, Transferverdacht, Planvorschlag, Unklar oder Außerhalb Zeitraum. Bestehende Buchungen, Kontostände, Transfers und Planwerte werden **nicht** verändert: kein Übernehmen-Knopf, keine automatische Buchung, keine externe Anfrage, keine Bankanmeldung und keine echte Überweisung. Der Service Worker nimmt die neue statische Datei in die Offline-Hülle auf und wechselt die Cache-Version.

**Teststatus:** Automatisierte Node-Tests in `scripts/csv-preview.test.cjs` und die Ausführung im Workflow `Project quality checks` sind eingerichtet. **GitHub Actions bestätigt:** Push-Lauf [44255371529](https://github.com/cstaudy/Haushaltsapp/actions/runs/44255371529) und Pull-Request-Lauf [44255396439](https://github.com/cstaudy/Haushaltsapp/actions/runs/44255396439) erfolgreich: Backend-Tests, PWA-/JavaScript-Prüfung und neue CSV-Unit-Tests. Kein realer iPhone-/Android-Gerätetest. Nur fiktive CSV-Testdaten verwenden. Die öffentliche Demo ist weder verschlüsselte Finanzdatenablage noch echtes Bankinterface.

**Offene Risiken/Nächster Schritt:** CSV-Formate unterschiedlicher Banken (inkl. Kodierung, Vorzeichen, mehrzeiliger Verwendungszwecke, separater Wertstellungsdaten) praktisch mit künstlichen Belegen vergleichen; dann ausdrücklich bestätigten, idempotenten Import mit eindeutiger Quellkonto-/Bankumsatzkennung, Backup-/Rückgängig-Semantik und historischem **Startsaldo-Stichtag** entwerfen. Ohne diese Sperren **keine Übernahme** in `data.entries`. Weiterhin Safari/iPhone, Android, Offline und Datenschutz prüfen.

### 2026-11-18 – CSV-Härtung
Die Vorschau kann jetzt UTF-8, Windows-1252 und ISO-8859-1 ausdrücklich dekodieren (fehlerhafte UTF-8-Sequenzen werden nicht stillschweigend ersetzt). Wiederholte Datensätze innerhalb derselben CSV werden als Duplikatverdacht gekennzeichnet. Optionaler Startsaldo-Stichtag markiert alle Umsätze am oder vor diesem Datum als `Vor Startsaldo`; der Stichtag wird **nicht** in Haushaltsdaten gespeichert und ist keine automatische Buchungsfreigabe. Regressionstests ergänzt. Der echte bestätigte Import bleibt offen.

### 2026-11-18 – Schreibgeschützter Importplan
`buildImportPlan` trennt streng `Neu`-Kandidaten von allen anderen Vorschauzeilen, liefert Kontozuordnung, Datum, Vorzeichenart, Integer-Cent-Betrag und deterministischen Vergleichsschlüssel. `writable: false` ist ausdrücklich Teil des Ergebnisses. Der Vergleichsschlüssel ersetzt keine bankseitige eindeutige Umsatz-ID; insbesondere können zwei reale identische Zahlungen nicht sicher unterschieden werden. Die Oberfläche zeigt nur Kandidaten- und Sperrzahlen. Regressionstest ergänzt. Vor tatsächlichem Buchen weiterhin erforderlich: bankseitige ID/Importjournal oder überprüfbare Zuordnungsstrategie, dauerhafter Startsaldo-Stichtag, Backup/Undo und explizite Freigabe.

### 2026-11-18 – Datenschutzfreundliches CSV-Prüfprotokoll
`buildAuditSummary` liefert nur Schema-Version, Prüfmodus, Zeitraum, optionalen Startsaldo-Stichtag, Statuszählungen und ausdrückliche `writePerformed: false`/`importAuthorized: false`-Flags. Es enthält keine CSV-Zeilen, Beschreibungen, Beträge oder Kontodaten. Die Oberfläche zeigt die summarischen Werte; ein Regressionstest stellt sicher, dass ein privater Verwendungszweck nicht im Protokoll auftaucht. Weiterhin keine Persistenz und keine Buchungsfreigabe.

### 2026-11-18 – Lokaler Download des Prüfprotokolls
Die CSV-Vorschau bietet jetzt einen ausdrücklich ausgelösten JSON-Download des datensparsamen Prüfprotokolls (`csv-pruefprotokoll.json`). Die Datei enthält nur Zählwerte, Zeitraum, Modus und No-Write-Flags, keine CSV-Rohzeilen, Beschreibungen, Kontonummern oder Einzelbeträge. Der Download erfolgt lokal per Browser-Blob ohne Upload oder Buchung. Regressionstest auf deterministischen, gültigen JSON-Export und fehlende vertrauliche Felder ergänzt.

### 2026-11-18 – Mehrfachumsätze konservativ behandeln
Der Importplan sperrt nun **alle** Vorkommen identischer Konto-/Datum-/Richtung-/Betrag-/Beschreibung-Kombinationen innerhalb einer CSV, nicht nur die zweite und weitere Zeilen. Solche Umsätze können echte getrennte Zahlungen oder Duplikate sein; ohne bankseitige Umsatz-ID ist die Zuordnung nicht sicher. Vor-Startsaldo- und außerhalb-des-Zeitraums-Zeilen bleiben unabhängig davon gesperrt. Regressionstests entsprechend angepasst. Keine automatische Buchung.

### 2026-11-18 – Journalabgleich als schreibgeschützte Grundlage
`reviewAgainstJournal(plan, journal)` gleicht den nur lesbaren Importplan mit einem explizit übergebenen Array früherer Vergleichsschlüssel ab. Treffer werden als `Bereits im Journal` blockiert; ungültige Journaleinträge und nicht-schreibgeschützte Pläne werden abgewiesen. Die Funktion verändert weder Journal noch Plan noch Haushaltsdaten. **Noch keine Journalpersistenz und kein Schreibimport.** Ein Fingerprint ist keine bankseitige Umsatz-ID und ein Nichttreffer keine Importfreigabe. Regressionstest ergänzt.

### 2026-11-18 – Journaltests und Schutz vor manipulierten Importplänen
Fehlgeschlagenen CI-Test untersucht: Test-Regex war grammatisch falsch und wurde korrigiert. Der Journalabgleich validiert nun auch Kandidatenschlüssel und blockiert **alle** Kandidaten, wenn identische Schlüssel in einem übergebenen Importplan mehrfach vorkommen (auch wenn dieser Plan nicht aus dem regulären CSV-Prüfer stammt). Regressionstest ergänzt. Keine Persistenz und keine Buchungsfreigabe.

### 2026-11-18 – Keine stillschweigende Kürzung von Bankbeschreibungen
Beschreibungen mit mehr als 120 Zeichen werden jetzt als `Unklar` blockiert. Zuvor wurde der angezeigte/importplanfähige Text auf 120 Zeichen gekürzt, während die Duplikaterkennung noch den vollständigen Text verwendete; das konnte zu widersprüchlichen Vergleichsschlüsseln führen. Ein Regressionstest stellt sicher, dass zwei lange, nur am Ende verschiedene Texte keine Importkandidaten werden. Die letzte GitHub-CI vor dieser Änderung war erfolgreich.

### 2026-11-18 – Fehlerstatus bei ungültigen CSV-Zeilen bewahren
CI zeigte, dass die nachgelagerte Duplikaterkennung zwei überlange Beschreibungen wegen der gekürzten Anzeige als `Duplikatverdacht` umklassifizierte. Der Abgleich überspringt nun `Unklar`-Zeilen, sodass Validierungsfehler sichtbar bleiben und solche Zeilen niemals Kandidaten werden. Zusätzlicher Regressionstest für doppelte ungültige Datumszeilen.

### 2026-11-18 – Prüfprotokoll nur bei gültiger CSV-Zuordnung
Der JSON-Downloadknopf bleibt bei fehlender/ungültiger Konto- oder Spaltenzuordnung deaktiviert. Zusätzlich validiert der Klick-Handler mit `canExportAudit` nochmals den vollständigen Prüfplan, bevor ein Browser-Download erzeugt wird. Regressionstests für fehlende Datei, unbekanntes Konto und unvollständige Spaltenzuordnung ergänzt. Keine Buchung und kein Upload.

### 2026-11-18 – Journal-Wiederherstellung als reine Simulation
`previewJournalRestore(json, plan)` validiert ein zukünftiges `haushaltsapp.csv-journal.v1`-JSON mit `records` und berechnet die Sperrwirkung gegenüber einem schreibgeschützten Importplan. Die Funktion weist ungültiges JSON, fremde Schemas, zusätzliche Top-Level-Felder, doppelte und fehlerhafte Journal-Fingerprints zurück. Ergebnis enthält nur Zählwerte und `writePerformed:false` / `restorePerformed:false`. Es wird weder ein Journal eingelesen und dauerhaft gespeichert noch ein Haushaltseintrag verändert. Tests ergänzt; die vorherige CI war erfolgreich.

### 2026-11-18 – Journalprüfung in der CSV-Oberfläche
Die CSV-Vorschau hat jetzt ein lokales JSON-Dateifeld für das Importjournal (maximal 1 MB). Nach gültiger CSV-/Kontozuordnung zeigt `previewJournalRestore` ausschließlich die Zahl bekannter Schlüssel, verbleibender Kandidaten und gesperrter Zeilen. Bei Änderungen der Zuordnung wird das Simulationsergebnis neu berechnet; beim Verwerfen der CSV werden Journalinhalt und Ergebnis aus dem Arbeitsspeicher entfernt. Kein Journal-Upload, keine dauerhafte Speicherung, keine Buchung. UI-Verkabelung wird zusätzlich getestet.

### 2026-11-18 – Veraltete asynchrone Dateiladevorgänge ignorieren
CSV- und Journal-Dateileser erhalten eine gemeinsame Auswahlgeneration (`selectionEpoch`). Nach einer neuen Dateiauswahl, Änderung der Prüfparameter oder Verwerfen der Vorschau wird die Generation erhöht. Ein später fertiggestellter älterer Lesevorgang darf den Zustand nicht mehr überschreiben. Regressionstest prüft die Schutzstellen; weiterhin keine Persistenz und kein Upload.

### 2026-11-18 – Auch verspätete Lesefehler verwerfen
Der Generationenvergleich für asynchrone CSV-/Journal-Dateiauswahl gilt jetzt ebenfalls im Fehlerpfad (`catch`). Ein Fehler eines älteren, inzwischen überholten Dateilesers darf weder die neue Vorschau löschen noch eine veraltete Fehlermeldung anzeigen. Regressionstest ergänzt. Keine Persistenz.

### 2026-11-18 – Journalprüfung vereinheitlicht
`reviewAgainstJournal` verwendet jetzt dieselbe strikte `validateJournal`-Prüfung wie die JSON-Wiederherstellungssimulation und weist auch bei direktem Funktionsaufruf doppelte Journalschlüssel zurück. Regressionstest ergänzt. Außerdem wurde die CI-Testzählung für die vier Generationenprüfungen (je Erfolgs- und Fehlerpfad) korrigiert.

### 2026-11-18 – Ungültige CSV-Zeilen nicht in Duplikatfrequenzen aufnehmen
Eine überlange Beschreibung wird in der Vorschau auf 120 Zeichen begrenzt, ist aber für den Import `Unklar` und gesperrt. Zuvor konnte ihre gekürzte Anzeige bei der abschließenden Frequenzzählung einen tatsächlich gültigen Umsatz mit genau diesen 120 Zeichen fälschlich als Duplikat markieren. `Unklar`-Zeilen werden deshalb aus der Frequenzzählung ausgeschlossen; Regressionstest ergänzt. Keine automatische Buchung.

### 2026-11-18 – Dashboard als nächster Produktschwerpunkt
Die Startseite zeigt zusätzlich den Monatssaldo (Ist-Einnahmen minus Ist-Ausgaben) mit eindeutiger Abgrenzung zu Kontostand und Prognose. Prioritäten für die nächste UI-Ausbaustufe: (1) verständliche Kennzahlen und Monatsnavigation, (2) Buchungsliste mit Suche/Filter und Kontenzuordnung, (3) Fixkostenstatus und Budget je Kategorie. CSV bleibt vorerst reine lokale Vorschau. Die Demo darf weiterhin nur fiktive Daten enthalten.

### 2026-11-18 – Dashboard-Monatsnavigation
Die Startseite erhält ein Monatsfeld (`home-month`). Es verwendet dieselbe validierte Monatsauswahl (`selectedMonth`) wie die Finanz- und Fixkostenbereiche. Dadurch wechseln die Ist-/Plan-Kennzahlen und der Monatssaldo zusammen; berechnete Kontostände bleiben unabhängig vom Monatsfilter als aktuelle lokale Vorschau gekennzeichnet. Keine neuen Speicherfelder und keine Bankanbindung.

### 2026-11-18 – Fixkostenstatus direkt auf der Startseite
Dashboard listet pro Fixkostenposition geplanten Betrag, ausdrücklich zugeordnete Zahlungen im gewählten Monat und verbleibenden offenen Betrag. Summen basieren auf `fixedActual` und `monthSummary`; nicht zugeordnete Ausgaben werden nicht automatisch als bezahlt interpretiert. Ein Direktlink führt in `Mehr → Abos & Fixkosten`. Keine neuen Datenfelder oder Buchungsänderungen.

### 2026-11-18 – Wiederkehrende Abbuchungen als Fixkostenhinweise
`detectRecurringExpenses` untersucht ausschließlich lokal geprüfte CSV-Zeilen. Monatliche Kandidaten erfordern mindestens drei unterschiedliche Monate, gleiche normalisierte Beschreibung, gleichen Cent-Betrag, höchstens vier Kalendertage Streuung und genau einen passenden Umsatz je Monat. Ungültige, vor dem Startsaldo liegende, außerhalb des Zeitraums liegende und doppelte Zeilen werden ausgeschlossen. Die CSV-Vorschau zeigt die Hinweise mit Datum und Betrag; `createPerformed:false`, keine automatische Fixkostenanlage, keine Persistenz. Künftige Erweiterungen: Händler-Alias, variable Beträge, Monatsende/Feiertagsverschiebungen, Nutzerbestätigung und eindeutige Transaktions-IDs.

### 2026-11-18 – Vertragsende und verfügbares Planbudget
Manuelle Fixkostenpläne können einen optionalen letzten Vertragsmonat (`endMonth`, YYYY-MM) erhalten. `activeFixed(month)` berücksichtigt sie bis einschließlich dieses Monats; danach entfallen sie aus Fixkostenplan und offenen Fixkosten, ohne bestehende Zahlungen zu löschen. Die JSON-Backupvalidierung akzeptiert nur gültige Monatsangaben. Das Dashboard zeigt geplante Einnahmen abzüglich aktiver Fixkosten ausdrücklich **vor** variablen Ausgaben (Lebensmittel, Haustiere usw.); ohne gepflegten Einnahmenplan ist dieser Wert nicht aussagekräftig. CSV-Mustererkennung erstellt weiterhin **keine** Fixkosten automatisch. Eine bestätigte Übernahme und variable Kategorienbudgets sind noch umzusetzen.

### 2026-11-18 – Variable Budgets je Monat und Kategorie
`variableBudgets` speichert in der Offline-Demo optional Cent-Beträge pro `YYYY-MM` und Kategorie. Bearbeitung unter Mehr → Kategorien mit eigenem Monatswähler; 0/leer entfernt das Budget. Beim Umbenennen/Löschen einer Kategorie werden zugehörige Budgets angepasst. JSON-Backupvalidierung prüft Monatsschlüssel, Kategorien, Beträge und Größenlimits. Dashboard trennt „nach Fixkosten“ und „nach Fixkosten und variablen Budgets“ als **Planwerte**, niemals als Kontoguthaben. Noch offen: Ist-vs-Budget pro Kategorie und explizite Bestätigung erkannter Fixkosten-Vorschläge. Keine Bankbuchung oder Synchronisierung.

### 2026-11-18 – Monatsbudget gegen tatsächliche Ausgaben
Die Startseite zeigt pro gepflegtem variablem Kategorienbudget Plan, erfasste Ausgaben im gewählten Monat und verbleibenden Betrag bzw. Überschreitung. Buchungen mit expliziter Fixkostenzuordnung werden nicht zusätzlich als variable Ausgabe gerechnet. Nicht zugeordnete Fixkostenzahlungen können allerdings noch in der Kategorie auftauchen und werden ausdrücklich als Prüfhinweis genannt. Direktlink zur Budgetbearbeitung unter Mehr → Kategorien. Ein Fehler im HTML-String des Budget-Monatswählers wurde korrigiert. Die CI muss für den aktuellen Stand grün sein, bevor die Änderung als geprüft gilt.

### 2026-11-18 – CSV-Hinweise ausdrücklich als Fixkostenplan bestätigen
Erkannte monatliche CSV-Kandidaten haben jetzt eine Aktion „Als Fixkosten vorschlagen“. Bei Klick wird das Muster aus den aktuell zugeordneten CSV-Daten erneut berechnet, auf einen bestehenden gleichnamigen Plan mit gleichem Betrag geprüft und eine bestehende Kategorie abgefragt. Erst nach einer weiteren expliziten Bestätigung wird **nur** ein manueller Fixkostenplan (`data.fixed`) gespeichert. CSV-Zeilen, Buchungen und Kontostände werden **nicht** importiert oder verändert. Kein automatisches Zuordnen historischer Zahlungen; keine Bankverbindung. Diese erste Version setzt private Sichtbarkeit und erfordert bei geänderten Beträgen oder Bezeichnungen weiterhin manuelle Pflege. UI und CI prüfen.

### 2026-11-18 – Vertragslebenszyklus in Fixkostenplänen
Fixkosten haben jetzt optionale Felder `startMonth` (erster geplanter Monat), `cancelledAt` (Datum der Kündigung, rein informativ) und `endMonth` (letzter geplanter Monat). Nur Beginn und Ende beeinflussen die Monatsplanung; die Kündigung allein beendet keine Abbuchung. Alte Fixkosten ohne Felder bleiben unbegrenzt aktiv. Formular und Backupvalidierung prüfen Monatsformat, echtes Kündigungsdatum und Beginn ≤ Ende. In der Übersicht werden nicht aktive Verträge markiert; historische Zahlungen bleiben erhalten. Für bestätigte CSV-Hinweise bleiben Vertragsdaten zunächst leer und können nachträglich bearbeitet werden.

### 2026-11-18 – Vertragsstatus und frei werdende Monatsbeträge
Unter Mehr → Fixkosten zeigt die Demo im ausgewählten Monat Vertragsstatus (aktiv, gekündigt und noch laufend, beendet; künftiger Beginn wird separat als „Beginnt YYYY-MM“ markiert) sowie bekannte Vertragsenden. Für jedes künftig endende Abo wird der **ab dem Folgemonat geplante** monatliche Entlastungsbetrag angezeigt. Das ist keine tatsächliche Gutschrift und berücksichtigt keine möglichen neuen Verträge. Die bestehenden Fixkosten bleiben bearbeitbar, historische Zahlungen erhalten.

### 2026-11-18 – Sechs-Monats-Prognose
Unter Mehr → Fixkosten werden ab dem ausgewählten Monat sechs Monatszeilen mit geplanten Einnahmen, aktiven Fixkosten, variablen Kategorienbudgets und rechnerischem Rest angezeigt. Vertragsbeginn und -ende gelten monatsgenau. Es gibt bewusst **keine automatische Fortschreibung** von Einnahmen- oder variablen Budgets auf Folgemonate; fehlende Planwerte können den Restbetrag irreführend machen und werden im UI ausdrücklich gekennzeichnet. Keine Kontostandsprognose, keine automatische Bankbuchung.

### 2026-11-18 – Kategorienbudgets bewusst in den Folgemonat kopieren
Unter Mehr → Kategorien kann die Nutzerin/der Nutzer per Schaltfläche und zusätzlicher Bestätigung alle positiven Budgets des ausgewählten Monats einmalig in den nächsten Kalendermonat übernehmen. Nur Kategorien ohne vorhandenen Budgetwert im Zielmonat werden ergänzt; vorhandene Zielwerte werden niemals überschrieben. Nach dem Kopieren öffnet die Ansicht den Zielmonat. Es gibt keine automatische Fortschreibung und keine Änderung von Buchungen, Fixkosten oder Kontoständen. Die PWA-Shell-Prüfung kontrolliert die Schaltfläche und den Nicht-Überschreiben-Schutz.

### 2026-11-18 – Einnahmenplan bewusst in den Folgemonat kopieren
Unter Finanzen → Monatsplan kann ein positiver geplanter Einnahmenbetrag nach ausdrücklicher Bestätigung einmalig in den nächsten Kalendermonat kopiert werden. Ein bereits vorhandener Zielmonatswert wird niemals überschrieben (auch 0 zählt als vorhandene Planung). Die Ansicht springt danach zum Zielmonat. Keine automatische Fortschreibung, keine Einnahmenbuchung und keine Veränderung des Kontostands. PWA-Regressionsprüfungen decken Schaltfläche und Nicht-Überschreiben-Schutz ab.

### 2026-11-18 – Gesamte Monatsplanung übernehmen
Unter Mehr → Kategorien kann die kombinierte Aktion „Gesamte Monatsplanung übernehmen“ nach Bestätigung den positiven Einnahmenplan und alle positiven Kategorienbudgets des gewählten Monats in den Folgemonat kopieren. Bereits vorhandene Zielwerte werden einzeln ausgespart; die Aktion kann deshalb auch nur einen Teil übernehmen. Sie speichert beide Arten in einem Schritt und öffnet den Zielmonat. Fixkosten werden nicht kopiert, sondern weiterhin aus den Vertragslaufzeiten berechnet. Keine Buchungen, keine automatische Fortschreibung, keine Kontostandsänderung.

### 2026-11-18 – Vorschau vor kombinierter Monatsübernahme
Die kombinierte Monatsübernahme zeigt vor dem Speichern einen Bestätigungsdialog mit Quell- und Zielmonat, dem Status des Einnahmenplans sowie jeder im Quellmonat belegten Kategorie: zu übernehmender Betrag oder vorhandener unveränderter Zielwert. Es werden nur tatsächlich fehlende positive Planwerte kopiert. Ein Abbruch verändert keine Daten. Der Dialog ist eine native Browser-Bestätigung (noch keine eigene barrierearme Vorschau-Komponente). Die PWA-Shell-Prüfung kontrolliert die Vorschau und explizite Bestätigung.

### 2026-11-18 – Monatsübernahme als Vorschau in der App
Die kombinierte Monatsübernahme nutzt nun statt `window.confirm` eine Vorschaukarte unter Mehr → Kategorien. Die Karte trennt „Wird übernommen“ (fehlende positive Einnahmen-/Kategorienplanwerte) und „Bleibt unverändert“ (bereits im Zielmonat vorhandene Werte). Die Aktionen „Übernahme bestätigen“ und „Abbrechen“ sind getrennt. Ohne übernehmbare Werte ist die Bestätigung deaktiviert; beim Bestätigen werden Quell-/Zielwerte erneut gelesen und ausschließlich fehlende Werte gespeichert. Ein Monatswechsel verwirft die Vorschau. Die einzelnen bisherigen Kopieraktionen bleiben bestehen.

### 2026-11-18 – Monatsübernahme für 1 oder 3 Folgemonate
Unter Mehr → Kategorien ist vor der kombinierten Monatsübernahme ein Zeitraum von einem oder drei Folgemonaten wählbar. Die Vorschau trennt für **jeden** Zielmonat übernommene und erhaltene Werte. Alle Zielmonate beziehen sich unabhängig auf den ausgewählten Ausgangsmonat; bereits bestehende Zielmonatswerte werden nicht überschrieben. Erst die Bestätigung speichert die fehlenden positiven Einnahmen-/Kategorienplanwerte gesammelt. Nach dem Speichern wird der letzte Zielmonat geöffnet. Kein automatischer Dauerauftrag und keine Buchungen.

### 2026-11-18 – Planung für bis zu sechs Folgemonate
Die kombinierte Monatsübernahme bietet nun 1, 3 oder 6 Folgemonate. Die Vorschau und die Speicherung behandeln jeden Zielmonat unabhängig und lassen bestehende Einnahmen- und Kategorienplanwerte (einschließlich 0 €) unberührt. Zusätzliche Berechnungstests prüfen den Jahreswechsel, die sechs Zielmonate und die unveränderte Behandlung vorhandener Werte. Keine automatischen Buchungen.

### 2026-11-18 – Vorläufige CSV-Auswertung je Bankmonat
Die lokale, schreibgeschützte CSV-Vorschau zeigt für die drei Monate des ausgewählten Fensters getrennt Einnahmen, Ausgaben, Saldo sowie berücksichtigte/ausgeschlossene Zeilen. Nur als `Neu`, `Planvorschlag` oder `Transferverdacht` klassifizierte Zeilen gehen in diese vorläufigen Summen ein. Duplikate, unklare und außerhalb des Fensters liegende Zeilen werden nicht gezählt; Transferverdacht muss vor einer verbindlichen Haushaltsauswertung geklärt werden. Kein Schreibimport, keine automatischen Fixkosten.

### 2026-11-18 – Vorläufige Kategorienauswertung aus CSV
In der lokalen CSV-Vorschau werden variable Ausgaben je Bankmonat mit konservativen Händler-Schlüsselwörtern nur dann Kategorien zugeordnet, wenn die jeweilige Haushaltskategorie existiert. Unbekannte Ausgaben bleiben „Nicht zugeordnet“. Erkannte wiederkehrende Fixkosten-Kandidaten und Transferverdacht werden getrennt ausgewiesen, ebenso ausgeschlossene Ausgaben. Es gibt keine automatische Buchung oder Kategorienübernahme; sämtliche Summen bleiben prüfbedürftig. Die Erkennung ist bewusst nicht vollständig und sollte vor realen Daten um eine manuelle Zuordnungsansicht ergänzt werden.

### 2026-11-18 – Einzelne CSV-Ausgaben manuell kategorisieren
Die schreibgeschützte CSV-Vorschau bietet pro geeigneter Ausgabe ein Auswahlfeld für bestehende Haushaltskategorien oder „Nicht zugeordnet“. Eine Korrektur überschreibt nur den lokalen Vorschlagswert im Arbeitsspeicher; die vorläufige Monatsauswertung wird neu berechnet. Fixkosten-Kandidaten, Transferverdacht und blockierte Zeilen sind von dieser manuellen Kategorienzuordnung ausgeschlossen. Beim Laden einer anderen CSV, Ändern von Zuordnungs-/Zeitraum-Einstellungen oder Verwerfen der Vorschau werden alle Korrekturen gelöscht. Keine Buchung und kein Speichern der CSV-Inhalte.

### 2026-11-18 – Unregelmäßige wiederkehrende CSV-Ausgaben
Zusätzlich zu strengen Dreimonats-Fixkostenkandidaten zeigt die lokale CSV-Vorschau gesonderte Prüfhinweise für dieselbe Beschreibung in mindestens zwei unterschiedlichen Monaten, jeweils nur eine Zahlung pro Monat und ähnlichen Buchungstag (maximal vier Tage Abstand). Abweichende Beträge oder nur zwei Monate begründen ausdrücklich keine Fixkostenanlage. Verdächtige Transfers, gesperrte und unklare Buchungen werden dafür nicht berücksichtigt. Nur Anzeige, keine automatische Übernahme; zusätzliche Tests prüfen diese Trennung.

### 2026-11-18 – Monatsabstände bei CSV-Wiederholungen
Wiederkehrende CSV-Ausgaben werden nur bei lückenlos aufeinanderfolgenden Kalendermonaten als monatliches Muster berücksichtigt. Die strenge Fixkosten-Vorschau verlangt genau drei unterschiedliche, aufeinanderfolgende Monate; schwächere Prüfhinweise benötigen mindestens zwei aufeinanderfolgende Monate. Dadurch erzeugen z. B. Zahlungen im September und November ohne Oktober keine monatlichen Muster. Regressionstests decken die Lücke und den gültigen Dreimonatsfall ab.

### 2026-11-18 – Wochenendverschobene Monatsbuchungen
Die CSV-Mustererkennung toleriert einen Unterschied von höchstens einem Buchungstag oder eine explizit plausibilisierte Verschiebung eines nominellen Samstag-/Sonntag-Termins auf den folgenden Montag (innerhalb desselben Monats). Größere unbegründete Tagessprünge gelten nicht mehr als monatlicher Fixkostenkandidat. Feiertagsverschiebungen werden nicht automatisch angenommen. Zusätzliche Tests prüfen einen Samstag-Montag-Fall und einen unbegründeten Datumssprung. Alle Ergebnisse bleiben Vorschläge ohne automatischen Buchungsimport.

### 2026-11-18 – Variable Händler nicht als Fixkosten vorschlagen
Die schreibgeschützte CSV-Wiederholungserkennung ignoriert bei Fixkosten- und unregelmäßigen Wiederholungshinweisen typische variable Einkaufsstellen (u. a. Supermärkte, Drogerien, Tankstellen, Tierbedarf), selbst wenn drei Zahlungen denselben Betrag und ähnliche Buchungstage haben. Die Zahlungen bleiben in der normalen Monats- und Kategorienauswertung. Die Händlerliste ist eine konservative Heuristik und kein Nachweis; es wird nichts automatisch gebucht. Tests prüfen, dass wiederholte Supermarktausgaben als Lebensmittel sichtbar bleiben.

### 2026-11-18 – Umbuchungsverdacht getrennt von Haushaltsumsätzen
Die schreibgeschützte Dreimonats-CSV-Auswertung nimmt als `Transferverdacht` markierte Zeilen nicht mehr in Einnahmen, Ausgaben und Monatsdifferenz auf. Sie weist mögliche Überträge je Monat getrennt als Einnahme-/Ausgabebetrag und Anzahl aus. Damit verzerren mögliche interne Kontoüberträge die Haushaltsauswertung nicht; die Klassifikation bleibt vorläufig und muss geprüft werden. Duplikate/unklare Zeilen bleiben ausgeschlossen, keine Buchungen werden ausgeführt. Ein Regressionstest prüft diese Summen.

### 2026-11-18 – Kontrollabgleich für CSV-Monatsausgaben
Die lokale CSV-Vorschau zeigt je Bankmonat einen Kontrollabgleich: kategorisierte variable Ausgaben + nicht zugeordnete Ausgaben + mögliche Fixkosten müssen den vorläufigen Haushaltsausgaben aus der Monatsauswertung entsprechen. Transferverdacht und ausgeschlossene Zeilen bleiben außerhalb beider Seiten. Eine Differenz wird ausdrücklich angezeigt statt verdeckt; keine automatische Korrektur oder Buchung. Tests decken exakten Abgleich und absichtlich inkonsistente Werte ab.

### 2026-11-18 – Wiederkehrende interne Überträge nicht als Fixkosten
Die strenge CSV-Fixkostenmustererkennung berücksichtigt nur Zeilen mit Status `Neu` oder `Planvorschlag`. Insbesondere wiederkehrende Zeilen mit `Transferverdacht` dürfen auch bei drei aufeinanderfolgenden Monaten, identischem Betrag und identischem Buchungstag keinen Fixkostenvorschlag auslösen. Ein Regressionstest mit drei monatlichen Sparüberträgen schützt diese Trennung. Keine automatische Buchung oder Persistierung.

### 2026-11-18 – Datenqualität je CSV-Bankmonat
Die CSV-Vorschau weist je Monat gesondert aus, ob keine CSV-Umsätze vorliegen, ungeklärte/ausgeschlossene Zeilen oder mögliche Umbuchungen offen sind, oder keine offenen Prüfposten festgestellt wurden. Der Hinweis ist ausdrücklich keine Vollständigkeitsgarantie für einen Bankauszug; auch ein rechnerisch korrekter Kontrollabgleich beweist nicht, dass die Bankdatei vollständig ist. Tests prüfen leere, offene und ohne offene Prüfposten dargestellte Monate. Keine Buchung, keine Speicherung.

### 2026-11-18 – Paginierte manuelle CSV-Kategorienzuordnung
Bei mehr als 100 geeigneten Ausgaben zeigt die Vorschau die Anzahl und Seitenposition sowie Navigation für jeweils 100 Zeilen. Alle geeigneten CSV-Ausgaben können so nacheinander manuell einer bestehenden Kategorie oder „Nicht zugeordnet“ zugewiesen werden. Die Monatsauswertung berücksichtigt auch Zeilen auf anderen Seiten; Zuordnungen bleiben ausschließlich im Arbeitsspeicher. Bei neuer Datei oder veränderten CSV-Einstellungen werden Zuordnungen und Seitenauswahl zurückgesetzt. Keine automatische Buchung.

### 2026-11-18 – Dreimonatsvergleich variabler CSV-Kategorien
Die lokale Vorschau zeigt je variabler Kategorie die Beträge der drei ausgewählten Bankmonate und den arithmetischen Durchschnitt (in Cent gerundet). Manuelle Kategorienzuordnungen wirken sofort auf den Vergleich. Bei leeren Monaten oder offenen Prüfposten wird ausdrücklich vor der Verwendung des Durchschnitts als Budgetwert gewarnt. Auch ohne Warnung ist die Vollständigkeit der CSV-Datei nicht nachgewiesen. Der Vergleich ist rein lesend, ohne Budgetübernahme oder Buchung; Regressionstests prüfen die Berechnung und Warnung.

### 2026-11-18 – Abdeckung der Kategorie-Durchschnitte transparent machen
Der Dreimonatsvergleich weist jetzt zusätzlich die über alle betrachteten Monate nicht zugeordneten Ausgaben und die getrennt behandelten möglichen Fixkosten aus. So sind Kategorien-Durchschnitte nicht irrtümlich als vollständige Haushaltsausgaben interpretierbar. Eine leere Eingabe verursacht keine Division durch null. Tests prüfen die gesonderten Summen und den leeren Fall. Alle Werte bleiben vorläufig und rein lokal.

### 2026-11-18 – CSV-Zeilen ohne Monatszuordnung sichtbar
Die lokale Vorschau zeigt zusätzlich zu den Monatsqualitätsindikatoren, wie viele CSV-Zeilen unklar sind (auch fehlende/ungültige Datumsangaben), außerhalb des Dreimonatsfensters liegen oder vor beziehungsweise am Startsaldo-Stichtag ausgeschlossen wurden. Diese Zeilen dürfen nicht stillschweigend in Monatszahlen verschwinden. Bei unklaren Zeilen wird der Kategorie-Dreimonatsvergleich ausdrücklich als unvollständig markiert. Außerhalb des Fensters liegende Zeilen sind hingegen nicht automatisch ein Fehler. Regressionstests prüfen Zähler und leere Eingabe. Keine automatische Buchung oder Speicherung.

### 2026-11-18 – Unklare CSV-Zeilen nach Datumsqualität aufschlüsseln
Der Zähler für unklare CSV-Zeilen unterscheidet jetzt Zeilen ohne gültiges Datum und solche mit gültigem Datum, aber weiteren ungültigen Angaben. Dadurch lassen sich Fehler in der Datumsspalte gezielter von anderen CSV-Problemen unterscheiden. Der Kategorienvergleich bleibt bei jeglichen unklaren Zeilen als unsicher gekennzeichnet. Regressionstests decken beide Fälle ab. Keine automatische Buchung oder Speicherung.

### 2026-11-18 – Gründe unklarer CSV-Zeilen zählen
Zusätzlich zur Trennung nach gültigem/ungültigem Datum zeigt die lokale Vorschau jetzt gruppierte Begründungen aller `Unklar`-Zeilen mit Anzahl. Fehlende Gründe werden als solche ausgewiesen; angezeigte Texte werden HTML-escaped. Damit lassen sich problematische CSV-Spalten oder ungültige Werte gezielt identifizieren. Tests prüfen Gruppierung, Zählung und die bisherige Statusaufschlüsselung. Keine Buchung oder Speicherung.

### 2026-11-18 – Sichere Gruppierung beliebiger CSV-Fehlertexte
Die Gruppierung von `Unklar`-Begründungen verwendet eine `Map`, damit auch spezielle Eigenschaftsnamen wie `__proto__` oder `constructor` als normale Textwerte gezählt werden. Regressionstests prüfen die korrekte Anzahl und Reihenfolge. Keine Änderung an Buchungs- oder Speicherlogik.

### 2026-11-18 – Datenqualitätswarnung im Kategorienvergleich präzisiert
Der Kategorienvergleich nennt jetzt konkrete leere/ungeklärte Bankmonate, wenn die Monatsprüfung diese ermittelt. Unklare CSV-Zeilen, die keinem Monat sicher zugeordnet werden können, werden dagegen ausdrücklich separat ausgewiesen; die Warnung behauptet für sie keine bestimmte Monatszugehörigkeit. Tests prüfen die Liste betroffener Monate. Der rechnerische Durchschnitt bleibt ein unverbindlicher lokaler Hinweis, ohne Budgetübernahme.

### 2026-11-18 – Unklare Zeilen mit gültigem Datum nicht als undatiert behandeln
Die CSV-Qualitätsanzeige unterscheidet nun korrekt: Unklare Zeilen mit gültigem Datum sind bereits im betroffenen Bankmonat als offene Prüfposten enthalten; nur Zeilen ohne gültiges Datum können keinem Monat zugeordnet werden und lösen die zusätzliche globale Warnung im Kategorienvergleich aus. Überschrift und Hilfetext wurden entsprechend präzisiert, statische Regressionstests aktualisiert. Keine Änderung an Buchungs- oder Speicherlogik.

### 2026-11-18 – Offene CSV-Prüfposten je Bankmonat aufgeschlüsselt
Die Monatsdatenqualität zeigt bei offenen Prüfposten neben der Gesamtzahl nun gesondert Duplikatverdacht, unklare Zeilen und Umbuchungsverdacht sowie gegebenenfalls sonstige Ausschlüsse. Diese Beträge bleiben wie zuvor aus der vorläufigen Haushaltsauswertung ausgeschlossen. Regressionstests prüfen die Aufschlüsselung und den weiterhin konservativen Qualitätsstatus. Keine automatische Buchung.

### 2026-11-18 – Nicht zugeordnete Ausgaben je Bankmonat anzeigen
Im Dreimonats-Kategorienvergleich werden nicht zugeordnete variable Ausgaben nun sowohl insgesamt als auch für jeden betroffenen Bankmonat ausgewiesen. So wird sichtbar, welche Monate für eine aussagekräftige Kategorienplanung noch manuell bearbeitet werden sollten. Tests prüfen die Monatsaufteilung. Die Zuordnung bleibt flüchtig und die Vorschau rein lokal.

### 2026-11-18 – Spannweite im Kategorien-Dreimonatsvergleich
Der lokale Kategorienvergleich zeigt neben dem arithmetischen Durchschnitt den niedrigsten und höchsten vorläufig zugeordneten Monatsbetrag je Kategorie. Das macht Schwankungen sichtbar, ohne daraus eine Prognose oder Budgetempfehlung abzuleiten. Monate ohne Zahlungen in einer Kategorie gehen mit null in die Spannweite ein; unvollständige Bankmonate bleiben gesondert gekennzeichnet. Regressionstests prüfen Minimum, Maximum und Differenz.

### 2026-11-18 – Median im Dreimonatsvergleich
Der lokale Kategorienvergleich zeigt zusätzlich zum Durchschnitt und zur Spannweite den Median der vorläufig zugeordneten Monatsausgaben. Er ist bei einzelnen hohen Ausreißern aussagekräftiger als der Durchschnitt, bleibt aber wegen möglicher CSV-Lücken und ungeklärter Umsätze ein unverbindlicher Orientierungswert. Tests prüfen Ausreißer, Nullmonate und die Berechnung bei gerader Monatsanzahl. Keine automatische Budgetübernahme.

### 2026-11-18 – Anzahl nicht zugeordneter Ausgabenzeilen
Die Kategorienvorschau zählt nun pro Bankmonat nicht nur den Betrag, sondern auch die Zahl der noch nicht kategorisierten variablen Ausgabenzeilen. Die Dreimonatsübersicht zeigt diese Zahl neben dem jeweiligen Monatsbetrag, damit der Umfang der manuellen Nacharbeit sichtbar wird. Regressionstests prüfen die Monatswerte. CSV-Daten und manuelle Zuordnungen bleiben rein lokal und flüchtig.

### 2026-11-18 – Gesamtzahl offener Kategorienzuordnungen
Der Dreimonatsvergleich summiert nun auch die Anzahl nicht kategorisierter variabler Ausgabenzeilen über alle drei Bankmonate. Der Gesamtzähler ergänzt die bereits vorhandene Betrags- und Monatsübersicht und hilft, den manuellen Zuordnungsaufwand einzuschätzen. Tests prüfen die Summierung. Keine dauerhafte Speicherung oder automatische Buchung.

### 2026-11-18 – Filter für nicht kategorisierte CSV-Ausgaben
Die manuelle Kategorienzuordnung bietet jetzt einen umschaltbaren Filter „Nur nicht zugeordnete zeigen“. Er berücksichtigt vorhandene Händler-Vorschläge und flüchtige manuelle Änderungen, setzt die Seitenposition beim Umschalten zurück und paginiert die gefilterten Zeilen weiterhin in 100er-Schritten. Ein Status zeigt die Anzahl sichtbarer und insgesamt zuordenbarer Zeilen. Der Filter beeinflusst weder die Monatsberechnung noch die Buchungsdaten; bei CSV-/Einstellungswechsel und Zurücksetzen wird er zurückgesetzt.

### 2026-11-18 – Offenen Betrag direkt im Kategorienfilter anzeigen
Bei aktiviertem Filter „Nur nicht zugeordnete zeigen“ nennt der Status neben der Zahl sichtbarer Zeilen auch deren summierten Ausgabenbetrag. Die Summe berücksichtigt die gesamte gefilterte Menge, nicht nur die aktuelle 100er-Seite, und wird nach manuellen Zuordnungen neu berechnet. Ohne Filter bleibt die normale Zeilenzählung sichtbar. Keine Speicherung oder automatische Budgetübernahme.

### 2026-11-18 – Verständlicher Leerzustand des Kategorienfilters
Wenn „Nur nicht zugeordnete zeigen“ keine Ausgaben mehr findet, erklärt die Vorschau ausdrücklich, dass alle aktuell zuordenbaren Ausgaben eine Kategorie haben, die Händler-Vorschläge aber weiterhin geprüft werden sollten. Das ist keine Aussage über die Vollständigkeit der Bankdatei oder die Richtigkeit aller Zuordnungen. Statische Regressionstests prüfen den Leerzustand.

### 2026-11-18 – Manuelle Kategorien und ungeprüfte Händler-Vorschläge unterscheiden
Der Status der CSV-Kategorienbearbeitung zeigt nun getrennte Zähler für explizit manuell zugeordnete Ausgabenzeilen und Zeilen mit bloßem, ungeprüftem Händlervorschlag. Manuell auf „Nicht zugeordnet“ gesetzte Zeilen zählen zu keinem der beiden Zähler. Die Zahlen beziehen sich auf alle zuordenbaren Ausgaben, unabhängig von Filter und 100er-Seitennavigation. Die Zuordnungen bleiben flüchtig und werden nicht automatisch als bestätigte Budgetwerte übernommen.

### 2026-11-18 – Restliche Händler-Vorschläge im Leerzustand
Der Leerzustand des Filters „Nur nicht zugeordnete zeigen“ weist jetzt auf die genaue Zahl verbleibender ungeprüfter Händler-Vorschläge hin. Falls keine vorhanden sind, wird dies ausdrücklich gesagt. Zusätzlich wird klargestellt, dass die Vollständigkeit der Bankdatei damit nicht bestätigt ist. Der Filter und seine Meldung ändern keine Buchungs- oder Budgetdaten.

### 2026-11-18 – CSV-Beträge gegen stille Fehlinterpretation gehärtet

Code-Review der lokalen, nicht buchenden CSV-Vorschau: Die bisherige Betragsfunktion entfernte EUR/€ und Leerzeichen auch zwischen Ziffern. Dadurch konnten defekte Bankwerte (z. B. 12EUR34 oder 1 2,50) zu gültig scheinenden Cents werden. Die Prüfung akzeptiert Währungssymbole jetzt nur am Anfang oder Ende (auch nach einem Vorzeichen) und Leerzeichen als Tausendertrenner nur in vollständigen Dreiergruppen; mehrdeutige Eingaben bleiben Unklar. Positive und negative Eurobeträge mit regulärer Tausendertrennung bleiben unterstützt. Regressionstests schützen die Einlesegrenze und den schreibgeschützten Importplan. Keine Buchungen, Saldenänderung, Produktivfreigabe oder echte Finanzdaten. iPhone-/Android-Praxistests weiter offen.


## 2026-11-18 – Fremdwährungen in kopierten PDF-Tabellen strenger abweisen

- Der lokale PDF-**Text**adapter lehnt explizite Fremdwährungsüberschriften nun auch ohne Klammern ab (z. B. `Betrag USD`, `Betrag in USD`, `Umsatz CHF`, `Amount GBP`). Auch bei einer unklaren Datumsüberschrift wird die fremde Währung nicht als Euro verarbeitet.
- Regressionstests prüfen die Ablehnung einschließlich der nicht buchenden Monatsvorschau sowie weiterhin zulässige EUR-Beträge.
- Keine Binär-PDF-Extraktion, kein OCR, keine Änderung von Buchungen/Kontoständen und keine Freigabe für echte Finanzdaten.
- CI-Stand bei Umsetzung: Run `44409086955` meldet beide Jobs als `failure`, aber die Verbindung liefert keine Jobschritte, Logs oder Artefakte; Ursache und vollständiger Teststatus bleiben ungeklärt.

### 2026-11-18 – EUR-Tabellenköpfe in PDF-Textvorschau
Nach der Fremdwährungs-Härtung werden eindeutige Euro-Überschriften ohne Klammern (`Betrag EUR`, `Betrag in EUR`, `Umsatz EUR`, `Umsatz in €`) nun auch korrekt als Kopfzeile übersprungen, statt einen irreführenden Prüfhinweis zu erzeugen. Regressionstests prüfen null Prüfhinweise und unveränderte EUR-Beträge. Keine Speicherung oder Buchung; CI und Gerätetest noch offen.

### 2026-11-18 – Unbeschriebene Kontoauszugszeilen ausschließen
Die reine Monatsgruppierung nimmt keine Zeilen ohne gültigen, nichtleeren Buchungstext mehr in die Summen auf. Auch Texte über 200 Zeichen bleiben prüfpflichtig, statt eine zweifelhafte Duplikatidentität zu erzeugen. Zwei Regressionstests prüfen das Verhalten mit fiktiven CSV-/PDF-Zeilen. Keine Buchung, kein Import, keine Speicherung; CI und mobile Praxistests noch offen.

### 2026-11-18 – CSV-Währungskennzeichnungen angleichen
Die CSV-Vorschau akzeptiert eindeutige EUR-/€-Spaltenköpfe auch ohne Klammern (z. B. `Betrag in EUR`, `Umsatz €`) und sperrt explizite andere Währungen anhand der Währungsangabe statt einer unvollständigen Ländercode-Liste. Regressionstests für SEK, NOK, PLN, DKK, USD und EUR ergänzt. Keine Umrechnung oder Speicherung; CI weiterhin separat prüfen.

## 2026-11-19 – Release-10-Kandidat: variable Budgets im Finanz-Monatsplan

**Branch:** `fix/finanzen-variable-budget-plan-2026-11-19` (nicht gemergt, nicht live). **Code-Commits:** `9e320d4`, `43fa7e3`, `349e6ae`.

**Geänderte Dateien:** `public-demo/index.html`, `scripts/check-pwa.cjs`, `public-demo/service-worker.js`, diese Übergabe und `docs/ENTWICKLUNGSPLAN.md`.

**Ergebnis:** Der einklappbare Monatsplan unter **Finanzen** zeigt Fixkostenplan und variable Kategorienbudgets als getrennte Soll-Anteile sowie die Summe aller geplanten Ausgaben. Der geplante Überschuss zieht beide Soll-Anteile ab; die Sechsmonatsprognose verwendet dieselbe Hilfsfunktion `plannedExpenseTotal(summary)`. Ist-Einnahmen und -Ausgaben bleiben ausschließlich aus den datierten Buchungen berechnet, geplante Werte verändern weder Buchungen noch Kontostände. Hilfetext erklärt, wo variable Budgets gepflegt werden. Der statische PWA-Test enthält Rechenbeispiele mit fiktiven Centbeträgen. Offline-Shell-Cache auf `v11` erhöht.

**Prüfstatus:** Quelltext und ergänzte Testassertionen auf dem GitHub-Branch gespeichert und auf Übereinstimmung geprüft. **Kein bestätigter Node-/GitHub-Actions-Testlauf**, keine Safari-/iPhone-Abnahme und kein Render-Deployment. Der bekannte CI-Blocker ist in Issue #7 dokumentiert. Die zuvor bestätigte Live-Version wird damit nicht als geändert ausgegeben.

**Risiken/offen:** Variable Budgets sind ein separater Plananteil und keine tatsächlichen Buchungen; Kategorienzuordnungen und die Plan-/Ist-Anzeige müssen mit fiktiven Daten auf einem echten iPhone überprüft werden. Browser-Demo weiter nicht für echte Finanzdaten freigegeben. Ein Render-Zugriff setzt explizite Bestätigung des Workspaces durch den Nutzer voraus.

**Unmittelbar nächster Schritt:** PR reviewen, Node-Tests und CI nach Runner-Verfügbarkeit nachweislich ausführen, Plan mit/frei von variablen Budgets auf iPhone Safari prüfen. Erst danach Merge/Release und gegebenenfalls Render-Deployment nach Workspace-Auswahl.

## 2026-11-19 – Navigationsbereinigung und getrennte lokale Buchungsansichten

- **Render ist die Veröffentlichungsplattform**, GitHub speichert Quellcode. Service `haushaltsplaner-vorschau`, Auto-Deploy von `main`. Live-Status stets pro letztem Render-Deploy prüfen.
- CSV-Testdateien lesen, optional lokal unter Belege speichern und Bank-/Belegabgleich sind jetzt im Reiter **Belege** gebündelt; die CSV-Vorschau wurde aus **Mehr → Konten** entfernt. Belegspeicher bleibt IndexedDB nur auf diesem Gerät, nicht verschlüsselt, keine echten Bankdaten.
- Startseite zeigt **Meine Finanzen** und **Gemeinsamer Haushalt · Vorschau** separat anhand der `scope`-Kennzeichnung der Buchungen. Fehlende Kennzeichnung gilt für die Anzeige als privat. Keine tatsächliche Zwei-Personen-Synchronisation und keine Zugriffstrennung.
- Finanzen → Buchungsliste hat einen Filter Alle / Privat / Gemeinsam. **Wichtig:** Filter betrifft nur die Liste, nicht Plan, Kontostände, Prognose oder sonstige Summen; diese bleiben global, bis ein echtes Berechtigungs-/Haushaltsmodell implementiert ist.
- Bestehende Buchungs- und Kontodaten wurden nicht migriert oder gelöscht. Offline-Shell-Version `v14`.
- Neue Quelltextregressionen in `scripts/finance-navigation.test.cjs`. Render-Buildstatus nach jedem Commit kontrollieren; Live-Veröffentlichung nicht vor Bestätigung behaupten.

### Nächste Architekturphase – ausdrücklich noch nicht umgesetzt

1. Privates Benutzerprofil und getrennte Haushaltsmitgliedschaft mit `user_id`, `household_id` und rollenbasierter Berechtigung modellieren. Private Datensätze nur für Eigentümer lesbar, gemeinsame nur für bestätigte Mitglieder; serverseitig durchsetzen.
2. Identitätsbasierte, widerrufbare Einladung zweiter Person; keine Freigabe über bloßes `scope:'shared'`. Sichere Anmeldung, sichere Übertragung, Backups, Datenexport und Konfliktauflösung für zwei Geräte planen.
3. Für Konten, Fixkosten, Kategorienbudgets, Sparziele, Belege und Buchungen einheitliche Zuordnung und konsistente Summen definieren. Private Beträge niemals in gemeinsamen Summen oder Dokumentansichten offenlegen.
4. Echte Bankunterlagen erst nach Datenschutz-/Speicherprüfung und Tests zulassen. Bis dahin ausschließlich fiktive Testdaten.

## 2026-11-20 – Binär-Staging: isolierter Browsertest (neuer Prüfzweig)

**Branch:** `test/phase1-binary-staging-browser-check-2026-11-20` (von `docs/phase1-sicherung-uebergabe-2026-11-19`, nicht gemergt). **Code-Commits:** `da78689c`, `bd6bc0ac`, `598c936e`, Syntax-/Testdatei-Korrektur `4c1205c4`, CI-PR-Trigger `0e59c6a0`.

**Dateien:** `public-demo/tests/backup-v4-binary-staging-manual.html`, `tests/backup-v4-binary-staging-browser-page.test.cjs`, `.github/workflows/phase1-isolated-tests.yml`, Bericht `docs/PHASE1-BINAER-STAGING-BROWSERTEST-VORBEREITET.md`, diese beiden Projektstatusdateien.

**Ergebnis:** Manuelle Browser-Testseite verwendet die echten bestehenden Manifest-/Store-/Staging-Module, aber ausschließlich den neuen separaten Test-DB-Namen mit fiktiven Blobs. Testpfad: Schreiben, Reload, echte IndexedDB erneut lesen, Prüfsummen-/Metadatenkontrolle, vorsätzliche Blob-Veränderung, Ablehnung durch `load()` und `clear()`, isolierte Bereinigung. Drei statische Node-Tests für sichere Testgrenze/Syntax/Bedienelemente ergänzt. Die JavaScript-Syntax der Inline-Seite und der Testdatei wurde vorab geprüft; **keine echte Browserausführung oder verifizierter vollständiger Node-/CI-Testlauf**. Der allgemeine Qualitätsworkflow meldete Fehler (Run `44696164079`), aber seine Jobschritte/Logs waren nicht abrufbar; die Ursache bleibt unbestimmt.

**Risiken und Grenzen:** Die Testseite ist keine App-Integration; keine Aussage über Quota, Abbruch, Crash, Wiederanlauf nach Unterbrechung, Multi-Tab, Verschlüsselung oder iPhone-Safari. Der bisherige 51/51-Lauf beruhte auf simulierten IndexedDB-Transaktionen. Keine echten Finanzdaten, kein `main`-Merge oder Render-Deploy.

**Unmittelbar nächster Schritt:** `node --test tests/backup-v4-*.test.cjs` unter Node 22 auf vollständig verifiziertem Checkout ausführen; dann isolierte HTML-Seite im Browser-Testprofil via localhost bedienen, Screenshots/Fehler/Browser-Version dokumentieren und anschließend mit Recovery-V2-Journal und Start-Sperre gegen echte IndexedDB testen. Erst nach weiteren Gate-Prüfungen Phase 1 abschließen.
## 2026-11-23 - Phase 1.4h: isolierte Erprobung von @noble/hashes

Der isolierte Laborpfad `tests/backup-v4-hash-lab/` prueft exakt `@noble/hashes@2.4.0` mit Lockfile. Der bestehende Binary-Manifest-Pfad, der sichtbare v3-Export und Import wurden nicht veraendert. Die Paketpruefung ergab MIT-Lizenz, keine Laufzeitabhaengigkeiten, Node >=20.19.0 und 0 npm-Audit-Schwachstellen.

`node --test incremental-sha256.test.mjs` bestand mit 5/5 Tests (Exit 0). Die inkrementelle Berechnung wurde bytegenau gegen WebCrypto verglichen; abgedeckt sind leere und kleine Eingaben, wechselnde Slice-Grenzen, ein synthetischer >16-MiB-Blob, veraenderte Bytes, Lesefehler, Abbruch und ungueltige Chunks. Der grosse Blob verweigert absichtlich `arrayBuffer()` am Ursprung, sodass der getestete Lesepfad nur ueber Blob-Slices liest.

Status: **isoliert getestet**, nicht produktiv integriert. Es wurden kein Browser-Bundle, kein Expo-/Hermes-Lauf und kein echtes IndexedDB ausgefuehrt; diese Nachweise sind NOT_RUN. Der Pfad nutzt 64-KiB-Slices und einen begrenzten inkrementellen Hashzustand, aber die gesamte Backup-Pipeline ist wegen anderer Snapshot-Puffer noch nicht als vollstaendig streamingfaehig zu bewerten. Argon2id bleibt BLOCKED, PBKDF2 unaktiviert. Naechster Schritt ist eine separate Freigabe fuer die Manifestintegration nach Browser-/Expo-Kompatibilitaetspruefung.


## 2026-11-23 - Phase 1.4i: Browsernachweis blockiert

Die echte Browserpruefung fuer @noble/hashes 2.4.0 wurde versucht, konnte aber wegen fehlender Browser-Testlaufzeit nicht ausgefuehrt werden. In dieser Sitzung war kein Cloud-Desktop-/Browser-Tool verfuegbar; der bisherige lokale Checkout war ebenfalls nicht erreichbar. Daher wurde der vorhandene Binary-Manifest-Hashpfad sicher unveraendert gelassen.

**Status:** Manifestintegration **BLOCKED**, Browser-/IndexedDB-Test **NOT_RUN**, Expo-/Hermes-Test **NOT_RUN**. Keine Produktivdatei, kein Backupformat, kein v3-Export/Import und kein UI-/Restorepfad wurde veraendert. Neue Tests wurden in diesem Arbeitspaket nicht ausgefuehrt; der vorherige isolierte Laborlauf bleibt 5/5 PASS und ist kein Browsernachweis.

Die naechste Abnahme benoetigt einen vollstaendigen Checkout, eine verfuegbare Browserlaufzeit mit der bestehenden Projektumgebung und einen reproduzierbaren Test fuer Bibliotheksladung, Blob-Slices, bytegleiche SHA-256-Werte, Lesefehler und Abbruch. Speichergrenzen und Snapshot-Puffer bleiben unveraendert dokumentiert; production_ready: false, Argon2id BLOCKED, PBKDF2 unaktiviert.

## 2026-11-23 - Phase 1.4j: lokale Browserumgebung

Checkout: **BLOCKED**. Der angegebene Projektpfad war nicht erreichbar; die temporaere Arbeitskopie enthaelt kein `.git`. Git und Playwright wurden nicht gefunden. Node `v24.19.0` und npm `11.17.0` sind verfuegbar.

Browser: Microsoft Edge `158.0.4370.33` ist installiert. Der isolierte lokale HTTP-Testserver startete, aber Edge headless erreichte die Testseite nicht: erster Lauf mit `GPU process isn't usable` beendet; der gezielte softwarebasierte Lauf sowie ein separater Smoke-Test lieferten keinen DOM-Abschluss im Zeitlimit. Deshalb sind Browserhash, WebCrypto-Vergleich und isolierte IndexedDB **BLOCKED/NOT_RUN**.

Es wurden keine Browserpakete oder Systemkomponenten installiert. Der produktive Binary-Manifestpfad, das Backupformat, der v3-Export/Import und @noble/hashes im Produktionscode bleiben unveraendert. Fuer den naechsten Versuch benoetigt die Umgebung einen erreichbaren Checkout und eine funktionierende interaktive oder headless Chromium-/Edge-Laufzeit.

## 2026-11-23 - Phase 1.4t: fail-closed Konsistenz vor verschluesselter Rueckgabe

Die isolierte Korrektur in `public-demo/backup-v4-browser-export.js` verifiziert die serialisierten Payloadbytes vor der AES-Chunk-Erzeugung erneut mit dem vorhandenen Binary-Manifest. Mutable-Source-, Groessen-, Tausch-, Lesefehler- und Leerdateifaelle werden abgewiesen; ein inkonsistenter Container wird nicht zurueckgegeben. Die vorhandenen Snapshot-Referenzen bleiben erhalten.

Nachweis: 38/38 gezielte Tests PASS und 263/263 Backup-v4-/Security-/Recovery-Tests PASS, Exit-Code 0. Die erneute Verifikation erzeugt temporaere Byte-/Verifikationsobjekte und beseitigt keine bestehenden Vollpufferungen. Daher bleibt der Export nicht streamingfaehig und `production_ready: false`.

## 2026-11-23 - Phase 1.4w: lokaler SHA-256-ESM-Vendorpfad

Der isolierte Vendorpfad unter `public-demo/vendor/noble-hashes-2.4.0/` enthaelt ausschliesslich die fuer `sha2.js` benoetigten unveraenderten Originalmodule, die MIT-Lizenz und `INTEGRITY.json`. Die Dateien wurden bytegenau gegen das Lockfile-Testlabor `@noble/hashes@2.4.0` geprueft.

Node: Vendor-Integritaet 3/3 PASS; gesamter Backup-v4-/Security-/Recovery-Lauf 266/266 PASS. Der lokale Servertest liefert die Testseite und `sha2.js` mit 200 und verweigert Traversal mit 404. Der Nutzer bestaetigte manuell in Microsoft Edge 158 drei Browserfaelle als PASS: leere Daten/WebCrypto, Blob-Slices und manipulierte Bytes. Dieser Edge-Nachweis wurde nicht von Codex selbst ausgefuehrt.

Keine produktive Manifestintegration, kein Download und kein Restore. Expo-/Hermes-/native Tests bleiben NOT_RUN; Argon2id bleibt BLOCKED.

## 2026-11-23 - Phase 1.4y: inkrementelle Manifestintegration

Der UMD-Binary-Manifestcodec unterstuetzt einen explizit injizierten lokalen SHA-256-Provider mit `hashMode: 'incremental'` und begrenzten `Blob.slice()`-Lesungen. `exportBrowser()` und `exportEncryptedBrowser()` lehnen den Legacy-Puffermodus ab; bestehende Recovery-/Staging-Aufrufer bleiben ueber den explizit verfuegbaren Legacy-Modus kompatibel.

Die bestehende Fail-closed-Pruefung vor Chunk-Verschluesselung bleibt erhalten. Node-Gesamtlauf: **271/271 PASS**, Exit-Code 0. Der Nutzer bestaetigte manuell in Edge 158 den UMD-Manifest-/ESM-Providerlauf und die WebCrypto-Hashgleichheit mit **2/2 PASS**; Codex hat diesen Browserlauf nicht selbst ausgefuehrt.

Die Hashbildung ist inkrementell, aber `wirePayload()`, Base64-/JSON-Verarbeitung, Chunklisten und Verifikation puffern weiterhin vollstaendig. Expo, Hermes und native Geraete bleiben NOT_RUN; Argon2id bleibt BLOCKED.

## 2026-11-23 - Phase 1.5a: isolierter kanonischer Payload-Streaming-Serializer

Der neue isolierte Serializer `public-demo/backup-v4-payload-stream-serializer.js` ist nicht an den produktiven Export angeschlossen. Seine Schnittstelle ist `create({hashProvider, chunkSize, maxTotal}).serialize(snapshot, {signal})`; der SHA-256-Provider und das Binary-Manifest werden explizit injiziert.

Die erzeugten Bytes stimmen bytegenau mit der bisherigen `JSON.stringify()`-/UTF-8-Payload überein. Geprüft wurden Feldreihenfolge, Unicode, Base64url, mehrere Fotos und Dokumente, Dokumentmetadaten sowie leere Gruppen. Leere Binärdateien werden fail-closed abgewiesen, wie es die bestehende Manifest-Spezifikation verlangt.

Der Serializer liest Binärquellen nur über begrenzte `Blob.slice()`-Abschnitte und ruft keinen vollständigen Quell-`arrayBuffer()` auf. Negative synthetische Tests decken geänderte Bytes und Größen, fehlende/vertauschte Quellen, Lesefehler, Abbruch, Metadatenfehler und Größenlimits ab. Serializer: **9/9 PASS**. Vollständiger lokaler Backup-v4-/Security-/Recovery-Lauf: **280/280 PASS**, Exit-Code 0. `node --check` für Modul und Testdatei: PASS.

Der Testcollector baut den Gesamtoutput nur für den bytegenauen Referenzvergleich zusammen. Statische JSON-Teilbereiche werden im Serializer weiterhin jeweils mit `JSON.stringify()` erzeugt. Die produktive `wirePayload()`-/Chunk-/AES-Pipeline wurde nicht verändert und puffert weiterhin vollständige JSON-/Base64-Daten und Chunklisten. Der Serializer ist deshalb isoliert getestet, nicht produktionsreif und nicht in der sichtbaren App nutzbar. Native/Expo-/Hermes-Tests bleiben NOT_RUN; Argon2id bleibt BLOCKED.
## 2026-11-23 - Phase 1.5b: isolierter Async-Chunk-Adapter

Der neue Adapter `public-demo/backup-v4-async-chunk-adapter.js` besitzt die Schnittstelle `create({chunkCodec, chunkSize}).buildManifest(...)` und `encryptTwoPass(...)`. Er ist nicht mit dem produktiven Export verbunden.

Die Bytequelle muss pro Durchlauf eine frische Async-Quelle liefern. Ein wiederverwendeter Iterator wird vor der zweiten Verarbeitung erkannt und fail-closed abgewiesen. Der erste Durchlauf erstellt das Manifest; der zweite Durchlauf wird durch das unveränderte `backup-v4-chunks.js` vor AES-GCM gegen Größen und SHA-256 des ersten Manifests geprüft.

Synthetisch geprüft wurden leere und kleine Payloads, Chunkgrenzen, mehrere Chunks, gleiche Größe mit geänderten Bytes, Längenänderungen, fehlende/vertauschte Quellen, Abbruch, Lesefehler und Chunklimits. Adaptertests: **8/8 PASS**. Gesamter verfügbarer Backup-v4-/Security-/Recovery-Lauf: **288/288 PASS**, Exit-Code 0. `node --check` für Adapter und Tests: PASS.

Die bestehenden AES-GCM-Nonces und AAD-Bindungen bleiben unverändert. Der Adapter puffert nur den aktuellen Klartextchunk; `encrypted[]` hält weiterhin alle verschlüsselten Chunks. Deshalb ist die Gesamtpipeline weiterhin nicht vollständig streamingfähig. Expo-/Hermes-/native Tests bleiben NOT_RUN; Argon2id bleibt BLOCKED; PR #43 bleibt Draft.
## 2026-11-23 - Phase 1.5c: isolierter Streaming-End-to-End-Nachweis

Der neue Test `tests/backup-v4-streaming-e2e.test.cjs` verbindet Serializer und Async-Chunk-Adapter ausschließlich isoliert. Der Test initialisiert den inkrementellen SHA-256-Provider ausdrücklich und verwendet die bestehenden AES-GCM-, Chunk- und Browser-Verifikationsmodule.

Der große Positivfall erzeugt die Streamingbytes aus `serializer.serialize(snapshot)` in zwei Durchläufen. Der bisherige `exportEncryptedBrowser()`-Pfad wird nur über `fullPayloadBytes()` als Referenzoracle verwendet. Beide Payloads und Chunkmanifeste sind bytegleich; bestehende Verifikation bestätigt Binärdaten, Hashes und Dokumentmetadaten.

Die Negativtests erwarten spezifische Fehler für Manifestabweichungen, fehlende Payloaddateien, Abbruch, Lesefehler, wiederverwendete Async-Quellen, Chunkmanifestbindung, Ciphertextauthentifizierung und falsche Containerbindung. E2E: **4/4 PASS**. Gesamter Backup-v4-/Security-/Recovery-Lauf: **292/292 PASS**, Exit-Code 0. `node --check`: PASS.

Die Testreferenz und die Verifikation puffern absichtlich vollständige Daten. Im isolierten Streamingpfad halten `encrypted[]` und `assemble()` weiterhin alle verschlüsselten Chunks; auch die bestehende Verifikation bleibt vollpuffernd. Daher keine Produktionsfreigabe, keine UI-/Download-/Restore-Anbindung, Expo-/Hermes-/native Tests bleiben NOT_RUN und Argon2id BLOCKED.

## 2026-11-23 - Phase 1.5d: interner verschlüsselter Browser-v4-Streamingexport

`exportEncryptedBrowser()` ist lokal auf den vorhandenen Streaming-Serializer und den Async-Chunk-Adapter umgestellt. Der Export nimmt weiterhin genau einen Browser-Snapshot mit dem inkrementellen Binary-Manifest auf; es gibt keine erneute IndexedDB-Abfrage zwischen Manifestbildung und den beiden Serialisierungsdurchläufen. Serializer und Adapter sind Pflichtabhängigkeiten und brechen bei fehlender Initialisierung fail-closed ab.

Der erste Durchlauf bestimmt Chunkanzahl, Grenzen, Größen und SHA-256. Im zweiten Durchlauf werden die aus den Snapshot-Referenzen erzeugten Foto- und Dokumentbytes zuerst gegen das ursprüngliche Binary-Manifest und danach die fertigen Chunks gegen das erste Chunkmanifest geprüft. Erst dann erfolgt die bestehende AES-GCM-Verschlüsselung mit unveränderten AAD-/Containerbindungen und Nonce-Erzeugung. `wirePayload()` und der alte vollständige JSON-/Blob-Pufferpfad werden vom verschlüsselten Produktionsaufruf nicht mehr verwendet; die alte Bytefolge ist nur noch ein explizit gekennzeichnetes Testoracle.

Nachweise: gezielter Exportlauf **16/16 PASS**, isolierter Streaming-E2E-Lauf **4/4 PASS**, gesamter lokaler Backup-v4-/Security-/Recovery-Lauf **292/292 PASS**, jeweils Exit-Code 0. Getestet wurden unter anderem gleiche Größe mit geänderten Bytes, Größenänderung, vertauschte/fehlende Quellen, Lesefehler, Abbruch, wiederverwendete Async-Quellen, falsche Provider, manipulierte Ciphertexte und falsche Containerbindung. Bei allen negativen Fällen wird kein Container zurückgegeben. Payloadbytes und Chunkmanifest stimmen bytegenau mit der Referenz überein; `verifyEncryptedBrowser()` bestätigt Binärbytes, Hashes und Dokumentmetadaten.

Die Pipeline ist nicht vollständig streamingfähig: `encrypted[]`, `assemble()` und die bestehende Verifikation puffern weiterhin vollständige Daten; zusätzliche Snapshot-, JSON-, Base64- und Testoracle-Puffer bleiben dokumentiert. `production_ready: false`. Echte Browser-, Expo-, Hermes-, Android- und iOS-Gerätetests wurden in diesem Paket nicht ausgeführt (**NOT_RUN**); Argon2id bleibt **BLOCKED**. PR #43 bleibt Draft.

## 2026-11-23 - Phase 1.5e: manueller Edge-Nachweis des verschlüsselten Streamingexports

Der lokale Harness `public-demo/tests/backup-v4-encrypted-streaming-manual.html` wurde statisch, syntaktisch und über den lokalen HTTP-Server geprüft. Er lädt `backup-v4-browser-export.js`, Serializer, Async-Chunkadapter, Manifest, AES-GCM und den lokalen ESM-SHA-256-Provider ohne CDN oder neue Abhängigkeit. Der Harness greift weder auf IndexedDB/localStorage noch auf App-Daten zu, erzeugt keinen Download und führt keinen Restore aus.

Der Nutzer bestätigte den manuellen Browsertest per Screenshot in **Microsoft Edge 158 unter Windows** mit **10 PASS, 0 FAIL und 1 NOT_RUN**. Der PASS-Nachweis umfasst den erfolgreichen verschlüsselten Export und `verifyEncryptedBrowser()` sowie neun Negativfälle mit spezifisch erwarteten Fehlern: fehlender/falscher Provider, geänderte Bytes gleicher Größe, Größenänderung, fehlende Quelle, Lesefehler, Abbruch, manipulierter Ciphertext und falsche Containerbindung. Der einzige NOT_RUN-Fall ist der Android-/iOS-Gerätetest. Der Edge-Nachweis wurde nicht von Codex selbst ausgeführt und ist kein vollständiger Produktionsfreigabenachweis.

Node-/HTTP-Nachweise: Harness-Tests **3/3 PASS**, vollständiger verfügbarer Backup-v4-/Security-/Recovery-Lauf **295/295 PASS**, Exit-Code 0; lokale Testseite und Module 200 mit korrekten MIME-Typen, Traversal 404. Die bestehenden Speichergrenzen (`encrypted[]`, Containerassemblierung, vollpuffernde Verifikation sowie Snapshot-/JSON-/Base64-Puffer) bleiben bestehen; `production_ready: false`. Expo-/Hermes-/native Gerätetests bleiben **NOT_RUN**, Argon2id **BLOCKED**, PR #43 bleibt Draft.

## 2026-11-23 - Phase 1.5g: isolierter EncryptedChunkSink

Der neue In-Memory-Sink `public-demo/backup-v4-encrypted-chunk-sink.js` verlangt keinen `encrypted[]`-Puffer vom Aufrufer. `begin()` erzeugt eine eindeutige Staging-Sitzung; `accept()` validiert Struktur, AAD-/Manifestbindung, Index, Größe, Hash und Nonce einschließlich noch nicht gespeicherter Chunks; `store()` speichert erst danach. `complete()` ist atomar gegenüber dem sichtbaren Ergebnis: Erst bei vollständigen gespeicherten Chunks wird über `backup-v4-chunks.js` assembliert und `result()` freigegeben.

Die frühere beliebige `authenticateChunk`-Callback-Vertrauensgrenze wurde beseitigt. Der Sink erzwingt selbst `containerCrypto.decrypt()` mit einem nicht exportierbaren AES-256-GCM-Key und vergleicht die entschlüsselten Bytes mit Größe und SHA-256 des Manifests. Manipulierter Ciphertext wird dadurch bereits vor Speicherung von der bestehenden AES-GCM-Authentifizierung abgewiesen. AES-GCM, AAD, SHA-256, Nonces und das Backupformat bleiben unverändert.

Abgedeckt und bestanden: fehlende/doppelte/vertauschte Chunks, Größen-/Hash-/Container-ID-Abweichungen, Schreibfehler, `QuotaExceededError`, Abbruch vor und während des Speicherns, Abschlussfehler, wiederholtes Cleanup, Schreiben nach terminalen Zuständen und Staging-ID-Wiederverwendung. Sinktests **13/13 PASS**; vollständiger Lauf **308/308 PASS**, Exit-Code 0.

Der Sink ist ausschließlich In-Memory und weist keine Speicheroptimierung nach. Ein späterer persistenter Sink benötigt getrennte Transaktions-, Cleanup-, Quota-, Lock- und Recovery-Regeln. Es gibt keine IndexedDB-/OPFS-Anbindung und keine freigegebene Wiederaufnahme nach Reload. `production_ready: false`; PR #43 bleibt Draft.

## 2026-11-23 - Phase 1.5h: isolierte Zwei-Pass-Sink-Integration

Der neue isolierte Harness `public-demo/backup-v4-sink-two-pass-integration.js` verwendet den bestehenden Async-Chunkadapter und `backup-v4-chunks.js`. Der erste Durchlauf erzeugt ausschließlich das Chunkmanifest. Im zweiten Durchlauf prüft `encryptChunks()` jeden Klartextchunk gegen Index, Größe und SHA-256 des Manifests, verschlüsselt ihn einzeln über die bestehende AES-GCM-Kryptografie und übergibt ihn unmittelbar an `sink.write()`. Der Aufrufer erzeugt keine `encrypted[]`-Gesamtliste.

Der Sink bleibt die Authentifizierungsgrenze: AAD-/Containerbindung, AES-GCM-Tag, Plaintextgröße, SHA-256 und Nonce-Eindeutigkeit werden selbst geprüft. Fehlende, vertauschte oder manipulierte Chunks, Quellenänderungen, falsche Bindungen, Nonce-Kollisionen, Abbruch/Lesefehler im zweiten Durchlauf, Schreib-/Quota-/Abschlussfehler und Cleanup-Szenarien wurden synthetisch abgewiesen. Ein gültiger Container wurde anschließend mit `verifyEncryptedBrowser()` einschließlich künstlicher Foto-, Dokument- und Metadatenreferenzen verifiziert.

Die isolierten Integrationstests bestanden mit **6/6 PASS**; der vollständige verfügbare Backup-v4-/Security-/Recovery-/Hash-Lauf mit dem neuen Harness mit **314/314 PASS**, Exit-Code 0. Die Prüfung lief unter Node und ist kein neuer echter Browser-, Expo-, Hermes- oder Gerätetest.

Der In-Memory-Sink und `assemble()` puffern weiterhin die verschlüsselten Chunks; `verifyEncryptedBrowser()` puffert weiterhin entschlüsselte Nutzdaten. Eine produktive Speicheroptimierung ist nicht nachgewiesen. Es gibt keine produktive Sink-Anbindung, keine IndexedDB-/OPFS-/Dateisystemanbindung und keine freigegebene Wiederaufnahme nach Reload. `production_ready: false`, Argon2id **BLOCKED**, PR #43 bleibt Draft.

## 2026-11-25 – Neon Cloud Storage V1 Zwischenstand

`haushaltsapp-cloud-v1` wurde nach Prüfung vollständig inventarisiert. Die nicht kollidierenden Dateien wurden nach `backend/cloud-storage/` und `docs/NEON-CLOUD-STORAGE-V1.md` übernommen; `backend/package.json` registriert den neuen isolierten Adaptertest. Der ursprüngliche Paketordner bleibt unverändert im Checkout.

Die Cloud-Grenze ist absichtlich deaktiviert. Der Adapter liefert ausschließlich validierte Metadaten-Locators, nie Credentials oder öffentliche URLs. Identität kommt nur aus serverseitiger Authentifizierung; Request-Body-Identitäten werden ignoriert. SQL verwendet `NOLOGIN`/`NOBYPASSRLS`, erzwungenes RLS, parameterisierte Queries und transaktionslokale Actor-Konfiguration. `verified`/`complete`, S3-Uploads, Downloads und Restore sind noch nicht verfügbar.

Die Migration wurde nicht erneut ausgeführt. Die vorhandene Neon-Infrastruktur bleibt auf dem isolierten Testbranch; es wurden keine Objekte oder echten Finanzdaten übertragen. Vor jeder weiteren Aktivierung sind echte PostgreSQL-Treiber-/TLS-Tests, ein separater Testbranch-Login, serverseitige Byte-/SHA-256-Prüfung, atomare Part-Verifikation und negative Upload-/Recovery-Tests erforderlich. Kein Deployment, Push, Merge nach `main` oder Zugriff auf CFS-Zockt.

## 2026-11-25 – Übergabe nach Regression und Storage-Vorbereitung

Ausgang: `f4953589e959b414fe0d32bc8e6b26265790a3f0`, Branch `integration/complete-haushaltsapp-consolidation`. Vor der Bearbeitung wurde ein lokales Arbeitsstand-Backup unter `C:\Users\cstau\AppData\Local\Temp\haushaltsapp-dev-backup-20261125-185759` erstellt.

Testergebnisse:

- **PASS** `node --test` über die 69 Dateien in `scripts/` und `tests/`: **595/595**, 0 Fehler, 0 übersprungen, Exit 0.
- **PASS** Backend `npm test`: **53/53**, einschließlich PostgreSQL-Konfiguration, persistenter PostgreSQL-Grenze und lokaler verschlüsselter Storage-Grenze.
- **PASS** neue Cloud-Adaptertests: **22/22**; Boundary 10/10, PostgreSQL-Konfiguration 5/5, lokaler verschlüsselter Storage-Vertrag 7/7.
- **PASS** `npm ci --ignore-scripts` mit gelocktem `pg@8.16.3`.
- **BLOCKED** echte Neon-Verbindung und echter Object-Storage-Upload: keine geschützte `DATABASE_URL`/Storage-Testbranch-Umgebung im Checkout; kein Credential wurde erzeugt, ausgegeben oder protokolliert. Benötigt werden nur geschützte Variablen `DATABASE_URL`, optional `DATABASE_SSL_CA`, `DATABASE_SSL`, `DB_POOL_MAX`, `CLOUD_STORAGE_EXPERIMENTAL`, `CLOUD_STORAGE_BRANCH` sowie für den späteren S3-Test `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION`.
- **NOT_RUN** Migrationen `001`/`002`: auf dem isolierten Branch bereits angewandt bzw. als bereitgestellter Rollback-Nachweis dokumentiert; keine Wiederholung.
- **BLOCKED** die alten CFS-Prüfpfade `src/db.js`, `scripts/db-tls.test.js` und Root-`npm run check`: diese Dateien bzw. ein Root-`package.json` existieren in diesem Haushaltsapp-Checkout nicht und wurden nicht aus einem anderen Repository kopiert.

Die neun Regressionfehler waren bereits im unveränderten f495-Baseline-Checkout reproduzierbar. Behoben wurden nur der CRLF-abhängige Dashboard-Test und die fehlerhafte Doppel-Kodierung vorhandener deutscher Texte in Mobile/Savings; keine Testanforderung wurde entfernt oder gelockert. Die historische Zahl 771 bleibt als früheres Aggregat gekennzeichnet: 259 Mobile + 27 Backend + 485 Browser/Security/Recovery. Der aktuelle 69-Dateien-Collector liefert 595 Tests, das Backend separat 49; die Zählungen sind daher nicht direkt additiv oder identisch.

Sicherheitsstatus: Der echte Adapter bleibt standardmäßig deaktiviert, akzeptiert nur serverseitig aufgelöste Identität, erzwingt private Bucket-Namen, TLS-Zertifikatsprüfung, parametrisierte SQL-Abfragen, RLS-kompatible Benutzertrennung, AES-256-GCM vor Transfer, SHA-256-Prüfung der gespeicherten Bytes und atomare Vollständigkeitsfreigabe. Keine produktive Aktivierung, kein Deployment, kein Push, kein Merge und keine Änderung an CFS-Zockt.

## 2026-11-25 – Commit-Vorbereitung und echter Neon-Testablauf

- **PASS** IndexedDB-Sicherheitskorrektur vollständig: `public-demo/backup-v4-journal.js` und `public-demo/backup-v4-binary-staging-store.js` verwenden `add()` gegen Überschreiben; gezielte IndexedDB-/Recovery-Prüfung **109/109 PASS**.
- **PASS** fünf Duplicate-Hash-Gruppen inventarisiert. Vier gehören zur bewusst erhaltenen Paketkopie `haushaltsapp-cloud-v1/`; die fünfte ist die bereits bestehende `icon.svg`-Duplizierung. Nichts wurde ohne Freigabe entfernt.
- **PASS** `.env.example` mit Platzhaltern angelegt; `.env`, `.env.*`, `backend/.env` und `backend/.env.test` werden ignoriert. Keine Credential-Werte in Git.
- **PASS** `npm audit --omit=dev --audit-level=high`: 0 vulnerabilities. Die Warnung des ersten Auditversuchs war ausschließlich eingeschränkter Netzwerkzugriff.
- **PASS** finaler Regressionstand: 595/595, Backend 53/53, Cloud-Adapter 26/26.
- **NOT_RUN/BLOCKED** `scripts/neon-cloud-storage-backup-test.cjs`: vollständig vorbereitet, aber standardmäßig durch zwei Freigabevariablen gesperrt. Für die Ausführung werden `DATABASE_URL`, `DATABASE_SSL_CA` optional, `DATABASE_SSL`, `DB_POOL_MAX`, `CLOUD_STORAGE_EXPERIMENTAL=1`, `CLOUD_STORAGE_BRANCH=dev-cloud-storage`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION` sowie der separat freigegebene S3-Client benötigt. Die Testobjekte werden nicht automatisch gelöscht.
- **NOT_RUN** keine Migration, kein Neon-Upload, keine produktive Aktivierung, kein Deployment, Push oder Merge.

## 2026-11-25 – Freigegebene Neon-Testanbindung

- **PASS** `@aws-sdk/client-s3@3.1177.0` exakt installiert; npm meldet **0 vulnerabilities**.
- **PASS** realer schreibfreier TLS-Handschlag zum angegebenen Neon-Testbranch: `TLS_PASS_AUTH_REJECTED`. Zertifikats- und Hostnamenprüfung wurden bestanden; die Authentifizierung wurde erwartungsgemäß wegen des synthetischen Platzhalterpassworts abgewiesen.
- **PASS** Neon-Rolle `haushaltsapp_cloud_backend` read-only geprüft: kein Superuser, kein CREATEDB/CREATEROLE, kein BYPASSRLS, `NOINHERIT`, Mitglied ausschließlich von `haushaltsapp_cloud_runtime`.
- **PASS** persistenter Testadapter unter `backend/cloud-storage/persistent.cjs` ergänzt. Er verwendet ausschließlich den Backend-Pool, RLS, `SET LOCAL ROLE`, parametrische SQL-Abfragen und einen Capability-Preflight. Fehlende Verifikationsrechte werden als `BLOCKED` gemeldet; Owner-Zugriff wird nicht verwendet.
- **NOT_RUN/BLOCKED** echter S3-Upload, vollständige PostgreSQL-Metadatenfreigabe und Restart-Restore: geschützte Werte für `DATABASE_URL`, `AWS_ACCESS_KEY_ID` und `AWS_SECRET_ACCESS_KEY` fehlen lokal. Die Rolle hat nach der geprüften Berechtigungsstruktur voraussichtlich keine `UPDATE`-/Part-Insert-Rechte; der Preflight wird dies vor jedem Upload feststellen.

Sichere Einrichtung ohne Chat-Übertragung: Neon-Konsole bzw. Secret-Store verwenden, Passwort für `haushaltsapp_cloud_backend` dort setzen/rotieren, lokal nur pro Prozess injizieren, danach prüfen und wieder entfernen. Beispielvariablen stehen in [.env.example](C:\Users\cstau\Desktop\Haushaltsapp-git-checkout\.env.example); die Datei enthält keine Werte.

Für die vollständige Freigabe fehlen auf dem Testbranch aktuell drei minimal begrenzte Runtime-Rechte: `file_objects UPDATE(state,verified_at)`, `backup_parts INSERT` auf den vorgesehenen Metadatenfeldern und `backup_sets UPDATE(state,completed_at)`. Die Vorlage liegt unter `backend/cloud-storage/runtime-verification-grants.sql.example`; sie wurde nicht ausgeführt und gilt nicht für `main`.
## 2026-11-25 - Korrekturpruefung vor echtem synthetischem Neon-Test

- **PASS** `persistent.cjs` verwendet `has_column_privilege` auf den erforderlichen INSERT-Spalten und `has_function_privilege` fuer zwei atomare Statusfunktionen; kein Owner-Fallback und keine direkten Status-Updates.
- **PASS** `runtime-verification-functions.sql.example` ist eine nicht ausgefuehrte Vorlage mit festem `search_path`, Actor-Bindung und Vollstaendigkeitspruefung. Die bestehende Migration wurde nicht erneut ausgefuehrt.
- **PASS** `prepareBackup`, Backend-Aufloesung von `@aws-sdk/client-s3@3.1177.0`, exakte Neon-Zielpruefung, eindeutige Run-ID, vollstaendige synthetische Beleg-/Dokumentbytes und Restart-Restore sind gezielt getestet.
- **PASS** gezielte Korrekturtests **15/15**, Cloud-Adapter **29/29**, Backend **56/56**, Gesamtregression **598/598** in 70 Testdateien. Keine Tests entfernt oder abgeschwaecht.
- **PASS** Nach DB-Fehler nach Object-Upload bleibt das Objekt nachvollziehbar bestehen; automatische Loeschung wird nicht aufgerufen. Wiederholungen sind ueber owner-gebundene Request-IDs und `IfNoneMatch` idempotenzorientiert.
- **BLOCKED/NOT_RUN** echter Upload/Download gegen Neon: geschuetzte Zugangsdaten fehlen lokal; der read-only Preflight muss zusaetzlich die fuenf benoetigten INSERT-/EXECUTE-Faehigkeiten bestaetigen. Keine Werte oder Passwoerter im Repository oder Bericht.

## Abschlussprüfung Cloud-Backup-Vorbereitung - 26.11.2026

PASS: Der echte synthetische Neon-Lauf bleibt auf `green-rice-05247782` / `dev-cloud-storage` begrenzt und wurde mit direktem Host sowie vollständiger TLS-Prüfung erfolgreich beendet. Vier private Objekte und 581 Bytes wurden geprüft; keine Löschung erfolgte.

PASS: `cloud_storage.complete_backup` prüft nun zusätzlich SQL-seitig Manifest-Hash, Part-Lücken, Part-Zustände und Byte-Gesamtsumme. Das bestehende vollständige Backup wurde ohne Löschung konsistent verifiziert.

PASS: Der standardmäßig deaktivierte Backup-Kern und die geräteunabhängige Schlüsselwiederherstellung sind vorbereitet. Der Snapshot umfasst Finanzdaten, Konten, Buchungen, Kategorien, Sparziele, Haushalte, Belege, Dokumente, Einstellungen, Outbox und Konflikte. Restore erfordert frischen Download, Integritätsprüfung, Vorschau und explizite Bestätigung.

PASS: Windows Credential Manager wird nur für den lokalen Entwicklungsstart verwendet; mobile Wiederherstellung hängt nicht davon ab. Ein abgelaufenes Storage-Credential wird nicht automatisch durch weitere Schlüssel ersetzt.

PASS: Vollständige lokale Regression **877/877**, Exit-Code 0. BLOCKED/NOT_RUN: reale Android-/iOS-Geräteabnahme, produktive UI-Aktivierung, Deployment, Push und Merge.

## Folgephase Cloud-Backup-Benutzeroberfläche - 26.11.2026

PASS: Neon berechnet den Manifest-Hash jetzt unabhängig aus den registrierten Parts. Konkurrierende Abschlussversuche werden serialisiert; abgeschlossene Backup-Sätze, Parts und verifizierte Backup-Objekte sind unveränderlich.

PASS: Browser- und Mobile-Bereich enthalten die vorgesehenen Bedienpfade für Sofortsicherung, Zeitplan, WLAN-only, Fortschritt, Speicherverbrauch, Sicherungsliste, Wiederherstellungsschlüssel und Restore-Vorschau. Beide UI-Schichten bleiben standardmäßig deaktiviert.

PASS: Der Snapshot-Vertrag umfasst alle geforderten Wiederherstellungsbereiche einschließlich Budgets und wiederkehrender Buchungen. Die UI überschreibt keine Daten ohne ausdrückliche Bestätigung.

PASS: **886/886** lokale Regression und **20/20** gezielte Cloud-/UI-/Recovery-Prüfungen bestanden. NOT_RUN: native Android-/iOS-Geräteabnahme und tatsächlicher aktivierter UI-Transport.
## 2026-11-26 - Versionierte Neon-Kompatibilität und echter E2E-Nachweis

- **PASS:** Die zwei älteren vollständigen Backups sind als `manifest_version=1` markiert und stimmen mit der unveränderten Legacy-JSON-Hash-Berechnung überein. Neue Testläufe nutzen `manifest_version=2`; die SQL-Funktion akzeptiert keine unbekannte Version.
- **PASS:** Die zuvor im echten Lauf aufgetretene Triggerblockade wurde behoben: `prevent_finalized_backup_mutation` wertet Felder nur innerhalb des passenden Tabellenzweigs aus. Drei aktive Trigger bleiben erhalten.
- **PASS:** Neuer echter synthetischer Neon-Lauf: direkter Host, TLS-Zertifikats-/Hostnamenprüfung, Upload, gespeicherte Bytes und SHA-256, Download, Entschlüsselung, Restore nach Pool-/Prozess-Neuinitialisierung, Manipulations- und Fremdbenutzer-Negativfälle. Exit-Code 0; keine Löschung.
- **PASS:** Backend-Routen und Browser-/Mobile-Transport senden nur verschlüsselte Base64-Partbytes, Manifestmetadaten und Authentifizierungsheader. Snapshot-/Recoverylogik bleibt an Vorschau und ausdrückliche Bestätigung gebunden.
- **PASS:** Mobile-Abhängigkeiten aus `mobile/package.json` installiert, Metro-WASM-Konfiguration ergänzt, Expo Doctor 18/18 und Expo-Webexport bestanden. ADB 37.0.3 ist installiert, aber ohne Gerät.
- **PASS:** Gesamtsuite **917/917**, Backend **71/71**. Die frühere Zahl 886 ist damit nachvollziehbar erweitert.
- **NOT_RUN:** reale Android-Geräte-/Emulatorausführung mangels Zielgerät; reale iOS-Ausführung unter Windows mangels Xcode/iOS-Toolchain. Keine produktive Aktivierung, kein Deployment, kein Push und kein Merge nach `main`.
- **PASS:** Normale GitHub-Pushes auf `integration/complete-haushaltsapp-consolidation` sind dauerhaft freigegeben. Der Push von `2fdb7ab` wurde erfolgreich abgeschlossen; Force-Push und `main` bleiben verboten.
- **PASS:** Die 13 mobilen npm-Warnungen wurden vollständig analysiert. Zwei High-Warnungen betrafen transitive `image-size`-/`postcss`-Versionen, elf Moderate-Warnungen Expo-/glob-/minimatch-Ketten. Expo SDK 58.1.0 beseitigte die High-Warnungen; `minimatch@11.0.1` beseitigte die verbleibenden Moderates.
- **PASS:** `npm audit --omit=dev` meldet **0 vulnerabilities**. Expo Doctor und Webexport müssen nach dem SDK-Update erneut bestätigt werden.
- **NOT_RUN:** Emulator-/Geräte-E2E und iOS-Test, falls keine Instanz verfügbar ist.

## Verifikation 26.11.2026

## Übergabestand 26.11.2026 - Cloud-Controller

- **PASS:** Authentifizierter mobiler Cloud-Controller, portable AES-GCM-Verschlüsselung, Fortschrittsanzeige, Sicherungsliste, Usage, Recovery-Key-Prüfung, Vorschau und bestätigter Restore sind verbunden.
- **PASS:** Der lokale synthetische Android-Test hat 2.409 verschlüsselte Bytes und 17 synthetische Datensätze durch Upload, Integritätsprüfung, Vorschau und Restore geführt. Der Feature-Flag wurde nur für den lokalen Fixture-Prozess gesetzt.
- **PASS:** Frische Controller-Instanz mit leerem lokalem Store und persistierten verschlüsselten Transportbytes bestätigt den Schlüssel und stellt nach Vorschau wieder her.
- **PASS:** **927/927** Regression in drei Läufen, Controller-Zieltests **6/6**, npm Audit **0**, Expo Doctor **20/20**, Webexport **PASS**.
- **BLOCKED:** Zweite frische Emulatorinstanz konnte wegen instabiler UI-Eingabe nicht bis zum bestätigten Restore abgeschlossen werden.
- **NOT_RUN:** App-seitige Wiederherstellung realer Beleg-/Dokumentbytes wegen absichtlichem fail-closed bei fehlendem Expo-Symlink-Nachweis; reale iOS-Ausführung unter Windows.
- **Sicherheitsgrenze:** Keine Secrets in Git, Chat, Argumenten oder Logs; keine produktive Aktivierung, kein Deployment, kein Merge nach `main`.

- **PASS:** Expo SDK 58.1.0, Android Debug APK und installierte Emulator-Instanz `HaushaltsappCryptoApi35`.
- **PASS:** Android-App nach Metro-Verbindung gestartet; UI-Smoke-Test durch Navigation zu `Mehr` und `Darstellung` und PrÃ¼fung des Cloud-Bereichs durchgefÃ¼hrt.
- **PASS:** Cloud-Feature im Default-Build sichtbar, aber vollstÃ¤ndig deaktiviert; Upload-/Zeitplan-/SchlÃ¼ssel-/Restore-Aktionen sind deaktiviert und der NichtÃ¼bertragungshinweis ist sichtbar.
- **PASS:** Backend 71/71, Gesamtsuite 917/917 (zweiter Lauf nach einem einmaligen flake-artigen Erstlauf mit 916/917).
- **PASS:** VollstÃ¤ndiger npm-Audit 0 vulnerabilities; die ursprÃ¼nglichen 13 Warnungen sind mit SDK-Update und Minimatch-Override beseitigt.
- **NOT_RUN:** Aktivierter Cloud-UI-Lauf mit realer Authentifizierung und Restore-Adapter, iOS-Simulator/physisches iOS-GerÃ¤t. Unter Windows steht kein Xcode/iOS-Simulator zur VerfÃ¼gung.
- **PASS:** Expo-Webexport nach SDK-Update erfolgreich; Browser-Bundle und SQLite-WASM wurden erzeugt.

## Uebergabestand - Dateirestore und Android-Folgepruefung - 26.11.2026

- **PASS:** Die native Dokumentbruecke ist fail-closed gegen Traversal, fremde Haushalte, falsche Dateinamen und Symlink-Ziele. Snapshot/Restore pruefen Dateibytes, Groesse und SHA-256 vor und nach dem Schreiben.
- **PASS:** Zieltests **5/5**; ein simulierter Dateischreibfehler fuehrt zu keiner SQLite-Aenderung.
- **PASS:** Emulator 1 bestaetigt authentifizierten synthetischen Upload, Usage, Liste, Vorschau und explizit bestaetigten Restore: **2409 Bytes**, **17 Datensaetze**. Emulator 2 ist frisch installiert und bestaetigt Login, Navigation, Key-Setup, Upload, Liste und Usage: **4818 Bytes**.
- **BLOCKED:** Die Recovery-Pruefung ueber zwei Geraete benoetigt noch die geschuetzte Eingabe des Recovery-Schluessels in Emulator 2. Keine sichere automatische Eingabe ohne Kommandoargument, Log oder Klartextdatei war innerhalb der Sandbox verfuegbar. Die App verweigert fehlende/ungueltige Schluessel korrekt.
- **BLOCKED/NOT_RUN:** Neuer direkter Neon-Lauf gegen den aktuellen SQL-Stand. MCP-Rollenpasswort und bestehendes branchgebundenes Storage-Credential konnten erneuert werden; Credential-Manager-Schreiben wurde in der Sandbox mit `Access denied` verweigert. Der Windows-Start bleibt fuer ein normales Terminal vorbereitet; `-ValidateOnly` ist **PASS**.
- **NOT_RUN:** Reale iOS-Ausfuehrung unter Windows mangels Xcode/iOS-Simulator/Apple-Geraet. Kein Deployment, keine produktive Aktivierung, keine Migration und keine automatische Loeschung.

## Uebergabestand - verifizierter Cloud-UI-Geraetewechsel - 27.11.2026

## Aktueller Korrektur- und Abnahmestand - 28.11.2026

- **PASS:** Die direkte mobile Cloud-UI wurde im isolierten synthetischen Test mit dem authentifizierten Backend-Transport und dem Neon-Testbranch ausgeführt. Das ist kein produktiver App-Build.
- **PASS:** Upload, Download, Entschlüsselung, Vorschau, ausdrückliche Restore-Bestätigung, Benutzertrennung und der neue Gesamt-Ciphertext-Hash wurden geprüft.
- **PASS:** Der zweite AVD wurde vor dem Restore mit `pm clear` frisch gestartet. Nach einem zusätzlichen Prozessneustart waren beide synthetischen Dateien vorhanden; ihre Bytegrößen und SHA-256-Prüfsummen stimmten.
- **PASS:** Automatisierter Gesamtlauf **966/966**; keine neuen Fehler. `docs/ABNAHMEMATRIX-7-PHASEN.md` ist die aktuelle Anforderungsbewertung.
- **NOT_RUN:** manueller echter Browser, reale iOS-/Android-Geräte, vollständiger Zwei-Nutzer-Offline-Sync und produktiver Betrieb.
- **BLOCKED:** keine unabhängige Entwicklungsaufgabe. Die verbleibenden Gates erfordern externe Geräte/Apple-Toolchain oder eine separate Produktivfreigabe.
- **FAIL:** kein Fehler im verifizierten Lauf.

- **PASS:** Der lokale Neon-CLI-/Credential-Manager-Weg wurde ausserhalb der Sandbox ausgefuehrt. Das vorhandene Storage-Credential wurde wiederverwendet; keine neue Schluesselrotation und keine Secret-Ausgabe erfolgte.
- **PASS:** Echter Neon-Testbranch-Lauf mit direktem Host, TLS-Zertifikats-/Hostnamenpruefung, verschluesseltem Upload/Download, Integritaetspruefung, Entschluesselung, Restart-Restore und Benutzertrennung; Exit-Code 0, keine automatische Loeschung.
- **PASS:** Mobile UI im isolierten Loopback-Fixture: erster AVD `complete · 4797 Bytes`, Sicherungsliste und Usage; neuer test-only Recovery-Key-Import; Restore-Vorschau mit 21 Datensaetzen und ausdrueckliche Bestatigung.
- **PASS:** Zweiter AVD vor dem Restore mit `pm clear` frisch gestartet. SQLite-Vergleich nach Restore: 1 Haushalt, 16 Kategorien, 1 synthetischer Eintrag, 1 Allocation, 2 lokale Dokumente. Kein Zugriff auf den ersten Geraetespeicher waehrend des Restores.
- **PASS:** Dateibytes: `1_1700000000000_cloudtestreceipt.png` 68 Bytes, SHA-256 `431ced6916a2a21a156e38701afe55bbd7f88969fbbfc56d7fe099d47f265460`; `1_1700000000001_cloudtestdocpdf.pdf` 14 Bytes, SHA-256 `f246a0043abad99c6fe9964c6dbd54b20a506bdd2720b0bf7b14a21f9bc4aa61`. Beide Werte stimmen vor/nach Restore ueberein.
- **PASS:** Die Cloud-Panel-Navigation wurde korrigiert, indem der Panel-Inhalt wieder innerhalb der ScrollView liegt. Der lokale Fixture liefert den neuesten vollstaendigen Backup-Satz zuerst.
- **PASS:** 966/966 Gesamtregression, 73/73 Backend, PWA-/Render-Checks, Expo Doctor 20/20, Backend- und Mobile-Audit jeweils 0 vulnerabilities.
- **PASS:** Direkte Neon-UI-Ausfuehrung aus der mobilen App im isolierten synthetischen Testprozess; die mobile UI bleibt ausserhalb dieses Testprozesses deaktiviert.
- **NOT_RUN:** Reale iOS-Ausfuehrung unter Windows mangels Apple-Toolchain.
- **BLOCKED:** Keine unabhängige Entwicklungsaufgabe; produktive Aktivierung, Migration, Deployment und `main`-Merge bleiben Freigabegates.
- **FAIL:** Keine neuen Fehler im verifizierten Lauf.

## Aktueller siebenphasiger Fachstand - 28.11.2026

- **PASS:** Neue lokale Fachfunktionen fuer wiederkehrende Kosten (monatlich/quartalsweise/jaehrlich), Jahreszuschlaege, Haustiere, Zukunftsszenarien, Monatsruecklagen, Kostenausgleich und Trends sind implementiert und gezielt getestet. Die Planung ist in der Mobile-Navigation unter „Planung & Rechner“ erreichbar.
- **PASS:** Mobile Dokumentensuche und Typfilter sind read-only an den lokalen Dokumentbestand angebunden. Der sichere Dateirestore besitzt einen Rollback fuer bereits geschriebene Dateien, wenn die nachfolgende SQLite-Transaktion scheitert.
- **PASS:** Authentifizierte Profile koennen geladen und bearbeitet werden; Backend- und UI-Pfad geben nur die eigene Identitaet frei und nehmen keine Secrets entgegen.
- **PASS:** Aktuelle explizit ausgefuehrte Suiten: Root CJS 596/596, Root ESM 12/12, Mobile CJS 20/20, Mobile ESM 261/261, Backend 74/74, Cloud-UI-Gate 2/2. Expo-Webexport: PASS. Die historische 966-Zaehllogik ist nicht identisch mit dieser expliziten Aufschluesselung und wird nicht unbesehen als aktueller Zusaetzlichkeitsnachweis verwendet.
- **NOT_RUN:** Manuelle Browser-/Android-Abnahme der neuen Fachbereiche, native OCR/Spracheingabe und reale iOS-Ausfuehrung unter Windows. Keine produktive Aktivierung.
- **OFFEN:** Zwei-Nutzer-Offline-Sync, Rechteentzug im Praxistest, vollstaendige native Dokument-/OCR-/Speech-Abnahme sowie Phase-7-Betriebsfreigabe. Die Design-/UX-Folgephase ist verbindlich vorbereitet in `docs/DESIGN-UX-PHASE.md` und `docs/SYNTHETIC-UI-SCREENSHOT-MANIFEST.md`.
## Aktueller Uebergabestand 28.11.2026 - Zwei-Nutzer-UI und lokale Dateiintegritaet

- **PASS:** `node scripts/run-full-regression.cjs` beendet sich mit 975/975 PASS: Root CJS 602, Root ESM 12, Mobile CJS 20, Mobile ESM 264, Backend 77.
- **PASS:** Android-Debug-Build mit `@react-native-ml-kit/text-recognition` und `expo-speech-recognition` erfolgreich; zwei AVDs wurden frisch geleert, getrennt synthetisch angemeldet und bis zur gemeinsamen Haushalts-/Rollen-/Buchungsansicht bedient.
- **PASS:** Der Dokumentimport kann den SHA-256-Hash der tatsaechlich kopierten Bytes in den lokalen Metadaten speichern. Keine Datei- oder Secretwerte werden in Logs ausgegeben.
- **PASS:** Webexport erfolgreich. Die lokale Installation der neuen nativen Abhaengigkeiten meldete 0 vulnerabilities.
- **PASS:** Expo Doctor meldet nach der dokumentierten ML-Kit-Kompatibilitaetsausnahme 20/20 Checks ohne weitere Hinweise.
- **PARTIAL:** Die praktische UI-Eingabe einer gemeinsamen Buchung ist noch nicht als stabiler Ende-zu-Ende-Schreibnachweis abgeschlossen; Backend-/Idempotenztests und die UI-Sichtbarkeit einer synthetischen gemeinsamen Buchung bestehen.
- **NOT_RUN:** Bild-/PDF-Picker, echte native OCR, erfolgreiche deutsche Offline-Spracheingabe, Browser-Realbetrieb, iOS und reale Geraete. Das Test-AVD besitzt kein deutsches Offline-Sprachmodell.
- **BLOCKED:** Keine produktive oder externe Sicherheitsfreigabe ist erforderlich fuer die offenen lokalen Codeaufgaben. Nur Browser-Realbetrieb und iOS benoetigen derzeit fehlende externe Werkzeuge/Apple-Toolchain.

## Aktueller Übergabestand 29.11.2026 – Praxisprüfung und Sicherheitsstatus

- **PASS:** `node scripts/run-full-regression.cjs` meldet 976/976 PASS. Der neue isolierte Browserlauf `scripts/browser-practical-test.cjs` meldet 2/2 PASS mit eigenem Edge-Profil und ausschließlich synthetischen Dateien.
- **PASS:** Android-Picker, PDF-/PNG-Import, lokale Metadaten, tatsächliche gespeicherte Bytes und SHA-256 wurden auf `emulator-5554` geprüft. Native ML-Kit-OCR erkannte synthetische Angaben und übernahm sie erst nach ausdrücklicher Bestätigung.
- **PARTIAL/NOT_RUN:** Das deutsche Offline-Sprachmodell ist installiert und der On-Device-Recognizer startet. Eine echte Audioaufnahme war in der Emulatorumgebung nicht verfügbar; Transkription und Sprach-Buchungsbestätigung bleiben NOT_RUN.
- **PASS:** Backend-/Mobile-Audit 0 vulnerabilities, Expo Doctor 20/20, PowerShell-Startskript `-ValidateOnly`, Syntax- und Diff-Prüfungen bestanden. Der Secret-Scan fand ausschließlich synthetische Platzhalter in Testquellen.
- **PASS:** Neon-MCP bestätigte den freigegebenen Branch, die eingeschränkte Backend-Rolle, vier SQL-Verifikationsfunktionen, drei aktive Immutability-Trigger und die vorhandenen Backup-Zustände read-only. Keine Testobjekte wurden gelöscht.
- **PASS:** Der direkte aktuelle Neon-E2E lief nach gezieltem CLI-Refresh der bestehenden Credential und des Rollenpassworts mit Exit-Code 0; TLS, verschlüsselter Upload/Download, Entschlüsselung, Restore und Benutzertrennung bestanden. Es wurde kein Testobjekt automatisch gelöscht.
- **NOT_RUN:** Vollständiger Zwei-Nutzer-Offline-/Konflikt-/Lösch-/Rechteentzug-UI-Lauf, Kamerahardware, reale Geräte, iOS unter Windows und produktive Aktivierung. Diese Punkte bleiben in der Abnahmematrix offen.

Vollständige Nachweise: `docs/PRAKTISCHE-ABNAHME-2026-11-29.md`. Der nächste funktionale Schwerpunkt bleibt der Zwei-Nutzer-Sync; die umfassende Design-/UX-Phase startet erst nach Schließen der wesentlichen Produktgates.

## Aktueller Übergabestand 29.11.2026 – Zwei-Nutzer-Lauf und Screenshot-Galerie

- **PASS:** Zentrale Regression 976/976; Browser-Praxistest 2/2; frischer synthetischer Zwei-Nutzer-Lauf 11/11. Der Lauf verwendet nur einen temporären lokalen Datenbankprozess und gibt keine Tokens oder Secrets aus.
- **PASS:** Der tatsächliche Android-Teilfluss umfasst getrennte test-only Sitzungen, Einladungserstellung und Annahme auf dem zweiten AVD, gemeinsame Haushalts-/Finanzanzeige, Offline-Vormerkung bei unterbrochenem Loopback und genau einmalige Übertragung nach Wiederverbindung.
- **PASS:** Die lokale Logout-Fehlerreferenz wurde entfernt. Gemeinsame Finanzanzeigen verwenden Mitgliedslabels statt technischer IDs; automatische Buchungen oder automatische Löschungen wurden nicht aktiviert.
- **PASS:** `docs/ui-screenshots/index.html` und `docs/ui-screenshots/manifest.json` enthalten 22 reale Aufnahmen der bestehenden Oberfläche mit synthetischen Daten. Die UX-Bewertung steht in `docs/UI-UX-PRUEFBERICHT-2026-11-29.md`.
- **FAIL:** kein Fehler im aktuellen Regression- oder Zwei-Nutzer-Lauf.
- **BLOCKED:** keine lokale Codeaufgabe; iOS-Hardware/Xcode ist unter Windows nicht verfügbar.
- **NOT_RUN:** vollständige Zwei-AVD-UI-Sequenz für konkurrierende Änderungen, Löschsynchronisierung, Rechteentzug und Trennung; echte Audioaufnahme, Kamera, Dunkelmodus, reale Geräte, iOS und produktive Aktivierung.

## Übergabenachtrag 29.11.2026

- Geprüfter Arbeitsstand: 979/979 Gesamtregression, 8/8 neue Planungsfachtests und 11/11 isolierter Zwei-Nutzer-Backend-Lauf.
- Relevante neue Artefakte: `scripts/run-two-user-isolated-test.cjs`, `docs/DESIGN-UX-KONZEPT-2026-11-29.md` und die aktualisierte 27-Bilder-Galerie.
- Funktionale Änderung: eindeutige Wiederholungsplan-/Ist-Zuordnung verhindert doppelte Fixkosten; unklare Zuordnungen werden nicht automatisch verrechnet.
- Bekannte Grenzen: zwei AVDs sind verfügbar, aber die vollständige UI-Sequenz für Konflikt, Rechteentzug und Trennung ist noch nicht abgenommen. Die reale Audioaufnahme, Dunkelmodus, iOS und reale Geräte bleiben `NOT_RUN`.
- Sicherheitsgrenze: alle Tests nutzen synthetische Daten; keine produktive Cloud-Aktivierung, kein Deployment, kein Merge nach `main` und keine automatische Löschung.

## Aktueller Übergabestand – 29.11.2026

### Stabile UI-Szenarien und Prototypen

- **PASS:** Der einmalige Backend-Starttimeout wurde untersucht und behoben: `shared-finance-http.test.js` nutzt keinen festen Port mehr und wartet robust auf den lokalen Health-Endpunkt. Zwei Wiederholungsläufe und der Gesamtcollector bestehen.
- **PASS:** `node scripts/run-full-regression.cjs` meldet **985/985**. Der isolierte Zwei-Nutzer-Backend-Lauf bleibt **11/11 PASS**.
- **PASS:** Die mobile Oberfläche hat deterministische IDs für die relevanten Aktionen. Die acht kurzen Szenarien sind in `scripts/android-ui-scenarios.json` beschrieben und werden mit 3/3 statischen Tests geprüft.
- **PASS:** `docs/design-preview/index.html` ist eine bedienbare lokale Vorschau mit drei Varianten. `docs/design-preview/manifest.json` enthält sechs tatsächliche Aufnahmen; `docs/DESIGN-PROTOTYPEN-2026-11-29.md` enthält den Vergleich und die Abgrenzung.
- **FAIL:** Kein Fehler im aktuellen Gesamtregressions- oder Vorschau-Interaktionslauf.
- **BLOCKED:** Vollständiger Zwei-AVD-UI-Nachweis für konkurrierende Änderungen, Löschung, Rechteentzug und Haushaltstrennung fehlt weiterhin. Die stabile Szenariostruktur ist vorbereitet, aber noch nicht der Gerätebeweis.
- **NOT_RUN:** echte iOS-/Hardwaretests, echte deutsche Audioaufnahme, produktiver Dark Mode und produktive Cloud-Aktivierung. Keine umfassende Neugestaltung, kein Deployment, kein Merge nach `main`.

- **PASS:** `node scripts/run-full-regression.cjs` meldet **979/979**; der gezielte Planungsfachlauf besteht mit **8/8**, der isolierte Zwei-Nutzer-Lauf mit **11/11**.
- **PASS:** Der Plan-/Ist-Abgleich ordnet wiederkehrende Kosten nur bei eindeutiger Identität zu. Mehrdeutige gleiche Beträge bleiben als Prüfhinweis sichtbar; jährliche Zahlungen können nicht mehr als mehrere Monatsrücklagen abgezogen werden.
- **PASS:** Die Screenshot-Galerie enthält **27** synthetische Aufnahmen: 20 Browser- und 7 Android-Aufnahmen. Informationsarchitektur, Design-Tokens und drei Varianten sind in `docs/DESIGN-UX-KONZEPT-2026-11-29.md` dokumentiert; eine irreversible Neugestaltung wurde nicht begonnen.
- **PASS:** Browser 2/2, beide npm-Audits 0 vulnerabilities, Expo Doctor 20/20, Syntax-/Diff-Prüfungen und Secret-Prüfung ohne reale Geheimwerte.
- **FAIL (behoben):** Ein nicht isolierter Testlauf gegen den persistenten AVD-Server erzeugte vier Altbestandsfehler. Der direkte Runner ist nun ohne explizite Testbasis gesperrt; der In-Memory-Wrapper besteht 11/11.
- **BLOCKED:** Die vollständige konkurrierende Zwei-AVD-UI-Sequenz für Konflikt, Rechteentzug und Haushaltstrennung ist noch nicht reproduzierbar abgeschlossen.
- **NOT_RUN:** echte deutsche Audio-Transkription, Kamerahardware, Dunkelmodus, iOS/Apple-Hardware und reale Geräte. Produktive Aktivierung, Deployment, automatische Löschung und Merge nach `main` bleiben ausgeschlossen.
-
## Übergabenachtrag 30.11.2026 – Produkt-Shell begonnen

### Verifikation 30.11.2026 – echte App

- **PASS:** Cloud, Profil, Planung, Sprachaufnahme sowie gemeinsame Finanz-/Kontenpanels nutzen die zentrale Tokenquelle; Auswahlkontraste im Dunkelmodus wurden nach visueller Prüfung korrigiert.

- **PASS:** Browser-Produktlauf mit synthetischem SQLite-Haushalt, responsiver Desktop-Seitenleiste, Smartphone-Unterleiste, Hell/Dunkel und Akzentbedienung; aktuelle Aufnahmen stehen im UI-Screenshot-Manifest.
- **PASS:** Android-Debug-Build, Installation und sichtbare Accessibility-Hierarchie auf `emulator-5554`; ADB/WHPX sind außerhalb der eingeschränkten Prozessumgebung verfügbar.
- **PASS:** Gesamtregression **991/991**, Expo-Webexport, npm-Audit **0 vulnerabilities** und Secret-Scan ohne private Schlüssel-/Tokenmuster.
- **OFFEN:** Unterpanel-Tokenisierung, fachlicher durchgängiger Finanzkontext, vollständige Zwei-AVD-Sequenzen und iOS. Expo-HTML-Header bleiben für einen geeigneten statischen/Proxy-Host offen.

- **PASS:** `mobile/src/designSystem.mjs` und `mobile/App.js` implementieren die erste echte Produktübertragung der kombinierten A+B+C-Richtung: gemeinsame Token, Hell/Dunkel/System, vier Akzentfarben, lokale Präferenzspeicherung und `Start · Finanzen · Erfassen · Planung · Mehr`.
- **PASS:** Gesamtregression **988/988**, gezielte Design-/Szenariotests **6/6**, Expo-Webexport PASS, Mobile-Audit **0 vulnerabilities**.
- **BLOCKED/NOT_RUN:** Browser-Produktbedienung blieb beim Web-SQLite-Initialzustand; kein Ladebild wurde als Screenshot-Nachweis behalten. ADB/Android konnte in dieser Umgebung nicht gestartet werden, iOS bleibt ohne Apple-Toolchain NOT_RUN.
- **OFFEN:** vollständige Unterpanel-Tokenisierung, fachlich vollständige Kennzahlenkarte ohne Doppelzählung, echte Produkt-Screenshots und Zwei-AVD-UI-Abnahme für Konflikt/Offline-Replay/Löschung/Rechteentzug/Trennung.
-
### Nachtrag 30.11.2026 – Zwei AVDs verbunden

- **PASS:** Die vorhandenen AVDs `emulator-5554` und `emulator-5556` laufen ohne Datenlöschung; der lokale Debug-APK ist auf beiden installiert.
- **PASS:** Der isolierte synthetische Zwei-Nutzer-Backendlauf besteht mit **11/11**.
- **OFFEN:** Der sichtbare native UI-Nachweis aller Konflikt-, Offline-, Lösch-, Rechteentzugs- und Trennungssequenzen fehlt weiterhin.
### Übergabenachtrag 30.11.2026 - Finanzlogik und persönliche Startseitenprofile

- **PASS:** Gesamtregression **1000/1000**, Expo-Webexport, npm-Audit 0 vulnerabilities, Secret-Scan und Diff-Prüfung.
- **PASS:** Finanzzusammenfassung und Plan-/Ist-Abgleich verwenden echte SQLite-Daten; Monats-Istwerte werden nicht aus mehreren Monaten vermischt. Der synthetische Mehrmonats-Haushalt liefert den Android-Nachweis `docs/ui-screenshots/product-app-android-multimonth-finance.png`.
- **PASS:** Startseitenmodule werden in `household_module_preferences` mit Benutzerkennung gespeichert; Legacy-/Backup-Kompatibilität ist erhalten und durch SQLite-Tests belegt.
- **PASS:** Beide vorhandenen AVDs zeigen die echte App; der zweite AVD wurde ohne Datenreset wiederhergestellt.
- **OFFEN:** Vollständige gemeinsame UI-Finanzprojektion sowie der sichtbare Zwei-AVD-Nachweis für Konflikt, Offline-Replay, Löschsynchronisierung, Rechteentzug und Haushaltstrennung. iOS bleibt NOT_RUN.

### Übergabenachtrag 30.11.2026 – reale App-Abnahme

- Die Finanzlogik verwendet echte SQLite-Daten und tatsächliche Fälligkeitsanker. Unbekannte Scopes werden nicht versehentlich privaten oder gemeinsamen Summen zugerechnet.
- Die Android-App zeigt den synthetischen Mehrmonats-Haushalt mit getrenntem Kontostand, verfügbarem Kontogeld, offenen Zahlungen und Rücklagen. Die neuen Aufnahmen sind in `docs/ui-screenshots/actual-app-gallery-2026-11-30.html` verlinkt.
- Die lange Windows-CMake-Blockade des nativen SVG-Pakets ist durch den plattformgetrennten Iconpfad behoben; Android nutzt den sicheren nativen Fallback, Web SVG.
- Beide AVDs sind verbunden; sichtbare Testperson-/Haushaltsanmeldung und Synchronisationsdialog wurden ausgeführt. Der isolierte Vertrag ist 11/11 PASS, die vollständige UI-Sequenz bleibt ehrlich NOT_RUN.

### Übergabenachtrag 30.11.2026 – Finanzkorrektur und verifizierte Produktgalerie

- **PASS:** Gesamtregression **1002/1002**, gezielte Finanz-/Recovery-Tests **17/17**, Browser-Praxis **2/2**, Webexport und Mobile-Audit **0 vulnerabilities**.
- **PASS:** Die echte App zeigt auf beiden AVDs synthetische Mehrmonatsdaten. Kennzahlenkarten verwenden eine zentrale einzeilige Euro-Darstellung; die Galerie enthält geladene Hauptbereiche beider Geräte.
- **PASS:** Fehlende oder ungültige Fälligkeitsanker werden nicht unbemerkt als Standardmonat interpretiert. Bezahlt zugeordnete Fixkosten reduzieren keine späteren Rücklagen.
- **OFFEN:** SDK-/Expo-Deprecation-Warnungen bleiben abhängigkeitsbedingt; die eigene SafeArea-Warnung ist behoben. Der vollständige native UI-Nachweis der fünf offenen Zwei-AVD-Szenarien bleibt NOT_RUN.
## Uebergabenachtrag 30.11.2026 - lokaler PWA-Host tatsaechlich geprueft

Die bestehende Haushaltsapp wird jetzt ueber einen lokalen, nicht oeffentlichen HTTPS-Testhost angeboten:

- Adresse: `https://10.0.0.169:8443/`
- QR-Code: `C:\Users\cstau\Desktop\Haushaltsapp - iPhone PWA-Test\pwa-url-qr.png`
- Lokales Vertrauenszertifikat: `C:\Users\cstau\Desktop\Haushaltsapp - iPhone PWA-Test-v2\Haushaltsapp-Local-Server-Trust-8443.cer`
- Hostcode: `scripts/start-pwa-test-host.cjs`; Anleitung: `docs/IPHONE-PWA-LOKALTEST.md`

Der Host setzt COOP `same-origin`, COEP `credentialless`, CORP `same-origin`, `nosniff` und eine private Kamera-/Mikrofon-Policy. Der Service Worker nutzt eine buildabhaengige Version (`2cee95e4d1743f79`) und eine explizite rekursive Asset-Allowlist. Die SQLite-WASM-Datei wird aus dem Export erkannt und ueber eine absolute buildabhaengige URL konfiguriert.

Nachweis: Die echte PWA zeigte in Microsoft Edge auf dem lokalen HTTPS-Testhost die Startseite nach erfolgreicher SQLite-WASM-/Worker-Initialisierung. Die strikte Node-TLS-Pruefung des kanonischen 8443-Hosts bestand mit HTTP 200, COOP/COEP/CORP und `assetCount=10`. Eine Firewallfreigabe wurde wegen fehlender Administration nicht automatisch angelegt; der Host ist damit nicht automatisch von anderen LAN-Geraeten erreichbar.

Testergebnisse dieses Nachtrags:

- **PASS:** `node scripts/run-full-regression.cjs` **1008/1008**.
- **PASS:** Expo-Webexport/PWA-Build, `scripts/check-pwa.cjs`, gezielter PWA-Test **1/1**, Syntaxpruefungen, Secret-Scan und `git diff --check`.
- **NOT_RUN:** iPhone-Safari, manuelle Zertifikatsinstallation auf dem iPhone, Home-Screen-Installation, iOS-Offline-/Reload-/Persistenz-/Quota-/Crash-/Mehrtabtests, echte Browser-Quota-/Transaktionssimulation und Kamera-/Dokumentimport auf iOS.
- **NICHT NACHGEWIESEN:** verschluesselte Web-Finanzdatenbank, vollstaendig verschluesseltes PWA-Backup/Recovery, produktive Speicheroptimierung und Android<->iPhone-Sync.
- **BLOCKED:** Argon2id. Produktionsfreigabe: nein. Keine oeffentliche Bereitstellung, keine produktive Cloud-Aktivierung, kein Deployment und kein Merge nach `main`.

Naechste kleinste Stufe: Der Nutzer installiert das lokale Vertrauenszertifikat manuell auf dem iPhone, aktiviert das Vertrauen, oeffnet die Adresse in Safari, fuehrt den Home-Screen-/Offline-/Reload-/Dokumentimport-Smoke-Test mit synthetischen Daten durch und meldet das Ergebnis zur Dokumentation zurueck.

## Uebergabenachtrag 30.11.2026 - Firewall und iPhone-Testpaket aktualisiert

- Der Host `https://10.0.0.169:8443/` laeuft. Strikte TLS-Pruefung ohne `rejectUnauthorized`-Umgehung: **PASS**; `__healthz`, Startseite, Service Worker, Expo-Worker und der echte `expo-sqlite`-WASM-Pfad liefern HTTP 200.
- Header: COOP `same-origin`, COEP `credentialless`, CORP `same-origin`, `nosniff`; Zertifikat-Fingerprint `D4D9FD26DA22A63F6897F3D291DBDC02387F5ECE`, gueltig bis `30.11.2028 00:13:12`.
- Die Windows-Regel `Haushaltsapp iPhone PWA 8443 Private LAN` ist nach UAC aktiv: Inbound Allow, Profil `Private`, TCP 8443, lokale Adresse `10.0.0.169`, Remote `10.0.0.0/24`, Programm `C:\Program Files\nodejs\node.exe`. Kein Portforwarding, keine oeffentliche Freigabe.
- Das Smartphone-Testpaket liegt in `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test` und enthaelt `Haushaltsapp-test-0.1.0.apk`, `Haushaltsapp-Local-Server-Trust-8443-current.cer`, `pwa-url-qr-current.png`, `pwa-url.txt` und `Installationsanleitung-Smartphones.md`.
- Die acht praktischen iPhone-Schritte bleiben **NOT_RUN**, bis ein iPhone tatsaechlich bedient wurde: Safari, Home-Bildschirm, Standalone, Buchung, Persistenz, Offline, Dokumentimport und Hell-/Dunkelmodus.
- Keine Code-, Datenbank-, Export-, Crypto-, Dependency-, Cloud- oder Produktionsaenderung. Argon2id bleibt **BLOCKED**; der bestehende APK-Signier-/Updatepfad bleibt unveraendert.

## Uebergabenachtrag 30.11.2026 - Phase 1.5m IndexedDB-Sink abgeschlossen

Die fuenf fachlich geprueften Dateien sind bereits im Commit `f4953589e959b414fe0d32bc8e6b26265790a3f0` enthalten:

- `public-demo/backup-v4-indexeddb-encrypted-chunk-sink.js`
- `tests/backup-v4-indexeddb-encrypted-chunk-sink.test.cjs`
- `public-demo/tests/backup-v4-indexeddb-sink-manual.html`
- `public-demo/tests/backup-v4-indexeddb-sink-manual.mjs`
- `tests/backup-v4-indexeddb-sink-manual-page.test.cjs`

Die beiden Dokumentationsdateien wurden in diesem Arbeitspaket ergaenzt. Der Checkout stand vor der Dokumentation auf Branch `integration/complete-haushaltsapp-consolidation`, HEAD `f1b1c25f48f63a083d9b81b41a0b3dfdd9789ccb`; der genannte Ausgangs-HEAD `696a8a3bbae8e98e4bd6f25d1d70ea157eab0877` ist ein Vorfahr. Vorhandene ungetrackte Android-Screenshots ausserhalb des Arbeitspakets wurden weder geaendert noch geloescht.

Sicherheitsabnahme:

- **PASS:** Kein Zugriff auf produktive App-, Beleg-, Dokument- oder Recovery-Datenbanken. Der Sink nutzt nur seine eigene Datenbank mit `sessions`/`chunks`; der Harness bindet DB-Auswahl und Loeschung an sein synthetisches Testpraefix.
- **PASS:** Keine CryptoKeys oder Klartextdaten in IndexedDB. Persistiert werden Ciphertext, Nonce, AAD-/Manifestbindungen, Groessen und Hashes. AES-GCM, SHA-256, AAD, Nonces und Backupformat wurden nicht geaendert.
- **PASS:** Web-Locks, Unique-Nonce-Index, atomare IndexedDB-Transaktionen, Revisionen, Async-Reader, Reload und Cleanup sind im Code und Testvertrag abgedeckt. Vor vollstaendiger Verifikation wird keine Session als `complete` freigegeben.
- **PASS:** Syntaxpruefungen, gezielter Sink-/Harness-Lauf **18/18**, vollstaendiger `node scripts/run-full-regression.cjs`-Lauf **1007/1007** und Secret-Scan bestanden. Der historische Phase-1.5m-Wert **332/332 PASS** wurde erneut ausgefuehrt und ist durch den aktuellen groesseren Collector ersetzt.

Testergebnisse und Grenzen:

- **PASS (manueller Nutzer-Nachweis):** Microsoft Edge **13 PASS, 0 FAIL, 1 NOT_RUN**. Quota-/Transaktionssimulation im Browser: **NOT_RUN**.
- **NOT_RUN:** Echte Browserabsturz-, Quota- und Mehrtab-Tests sind nicht nachgewiesen. Expo-/Hermes-/Android-/iOS-Tests wurden nicht ausgefuehrt; iOS bleibt unter Windows ohne Apple-Toolchain `NOT_RUN`.
- **NICHT NACHGEWIESEN:** produktive Speicheroptimierung. Der Sink ist weiterhin keine produktive Exportintegration.
- **BLOCKED:** Argon2id. Produktionsfreigabe: **nein**. PR #43 bleibt offen und Draft; kein Merge, Deployment oder `main`-Push.

Die fuenf Code-/Testdateien bleiben unveraendert; der Abschlusscommit darf deshalb nur die zwei tatsaechlich geaenderten Dokumentationsdateien enthalten. Diese Aufteilung bewahrt die bestehende Implementierungshistorie, ohne fuer einen kuenstlichen Sieben-Dateien-Diff Code umzuschreiben.

## Übergabenachtrag 30.11.2026 – tatsächliche Expo-PWA für iPhone vorbereitet

Die bestehende Haushaltsapp kann jetzt als Web-/PWA-Artefakt gebaut werden:

- Befehl: `npm.cmd --prefix mobile run pwa:build`
- Artefakt: `mobile/dist/`
- Enthalten: reale Expo-App, `manifest.webmanifest`, versionierter `service-worker.js`, `pwa-bootstrap.js`, Safari-`apple-touch-icon.png`, SVG-Icon und `viewport-fit=cover`/Safe-Area-Metadaten.
- Die App bleibt lokal; Cloud-Default und produktive Synchronisierung sind deaktiviert. Der Service Worker cached nur die App-Shell, keine Finanz-, Session- oder Backup-Anfragen.
- Web-Dokumente werden für PDF/JPG/PNG über Safari-kompatible Dateiauswahl/Kameraauswahl in einer separaten IndexedDB-Dateidatenbank gespeichert. Die fachliche SQLite-Datenbank bleibt der bestehende App-Pfad. OCR ist auf iPhone-Web derzeit als manuelle, bestätigungspflichtige Alternative ausgewiesen; native ML-Kit-OCR bleibt native-only.

Sicherheits- und Plattformstatus:

- **PASS:** PWA-Packaging-/Manifest-/Service-Worker-/IndexedDB-/iOS-Konfigurationstest, Syntaxprüfung und Expo-Webexport.
- **PASS:** Finaler Gate-Lauf: Root CJS 613/613, Root ESM 12/12, Mobile CJS 20/20, Mobile ESM 286/286, Backend 77/77 — insgesamt **1008/1008 PASS**. `scripts/check-pwa.cjs` und der gezielte PWA-Test **1/1** bestehen; npm Audit meldet **0 vulnerabilities**, Secret-Pattern-Scan und `git diff --check` sind PASS.
- **PASS:** iOS-Konfiguration für späteren TestFlight-Schritt vorbereitet: `app.haushalt.planer.iphone.test`, Build `1`, App-Symbol, Kamera-/Fotomediathek-/Mikrofon-Hinweise. Kein Signieren, Upload oder Deployment.
- **NOT_RUN:** Echtes iPhone-Safari, Home-Screen-Installation, Safari-Offline-/Reload-/Quota-/Crash-/Mehrtabtest, COOP/COEP-Hostbetrieb, PWA-Kamera/PDF sowie iOS Build/TestFlight.
- **NICHT NACHGEWIESEN:** verschlüsselte Datenbankablage im Web, produktiver PWA-Backup-/Recovery-Export, produktive Speicheroptimierung und Android↔iPhone-Synchronisierung.
- **BLOCKED:** Argon2id. Produktionsfreigabe: **nein**.

WebKit/Safari-Risiken bleiben ausdrücklich dokumentiert: Web Locks sind vorhanden, aber der aktuelle Recovery-Sink bleibt bei fehlender Lock-API fail-closed; IndexedDB ist same-origin und transaktionsbasiert; Speicherquoten und Persistenz werden nur best effort angefragt. Der spätere Host muss HTTPS sowie COOP/COEP für SQLite-WASM liefern. Quellen: [Apple Safari Web Apps](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html), [WebKit Storage Policy](https://webkit.org/blog/14403/updates-to-storage-policy/), [WebKit Safari 15.4 Web Locks](https://webkit.org/blog/12445/new-webkit-features-in-safari-15-4/), [MDN IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB).

Nächste kleine Stufe: autorisierten HTTPS-Host mit den erforderlichen WASM-Headern bereitstellen und genau einen echten iPhone-Safari-Durchlauf mit ausschließlich synthetischen Daten dokumentieren. Keine öffentliche Freigabe, keine produktive Cloud-Aktivierung und kein Merge nach `main`.

## Übergabenachtrag 01.12.2026 – Qualitäts-, Ordnungs- und Verständlichkeitsprüfung

Die tatsächliche App wurde vor der persönlichen Smartphone-Abnahme gezielt auf Struktur, Sichtbarkeit und Alltagssprache geprüft. Die fünf Hauptbereiche `Start`, `Finanzen`, `Erfassen`, `Planung` und `Mehr` bleiben die einzige Hauptnavigation. Zusätzliche Werkzeuge und Einstellungen sind in `Mehr` gruppiert; der Finanzkontext wird dort und in `Darstellung` nicht mehr unnötig wiederholt.

Umgesetzt und geprüft:

- `mobile/App.js`: doppelte Kontextzeile in `Mehr`/`Darstellung` entfernt; die klare Trennung zwischen privaten und gemeinsamen Finanzbereichen bleibt in den fachlichen Ansichten erhalten; die Meldung zur noch nicht verfügbaren Bankanbindung wurde in verständliche deutsche Alltagssprache überführt.
- `mobile/src/ProfilePanel.js`: sichtbare Ersatzschreibweisen wie `Persoenliches`/`Fuer` durch natürliche deutsche Texte ersetzt.
- `mobile/src/database.js`: ein leerer, bereits angelegter synthetischer Haushalt wird sicher vervollständigt. Bestehende Daten werden nur gelesen und nicht gelöscht; eine befüllte oder nicht-synthetische Datenbasis wird nicht neu besät.
- `docs/ui-screenshots/qualitaetspruefung-2026-12-01.html`: aktuelle Galerie mit vorhandenen Android- und Browseraufnahmen sowie den geprüften Darstellungszuständen.

Testergebnisse:

- **PASS:** `node scripts/run-full-regression.cjs` — Root CJS **613/613**, Root ESM **12/12**, Mobile CJS **20/20**, Mobile ESM **286/286**, Backend **77/77**, gesamt **1008/1008 PASS**.
- **PASS:** `npm.cmd --prefix mobile run pwa:build` — aktuelle PWA in `mobile/dist`, Build-Version `ccf5f431b6a118dc`.
- **PASS:** `node scripts/actual-pwa.test.cjs`, `node scripts/check-pwa.cjs`, Syntaxprüfungen, `git diff --check`, Secret-Pattern-Scan und Android-Debug-Kompilierung.
- **PASS:** Live-PWA-Prüfung in lokalem Edge-Browser: Startseite, `Mehr`, `Darstellung`, natürliche Profiltexte, Hell-/Dunkel-/Systemauswahl und SQLite-WASM-Start. Dies ist kein iPhone- oder Safari-Nachweis.
- **PASS:** Der synthetische Android-/Browser-Testbestand und die bestehende Galerie enthalten Mehrmonats-, Finanz-, Erfassungs-, Planungs-, Dokument- und gemeinsame Haushaltsansichten. Die Testdaten sind ausschließlich synthetisch.
- **HISTORISCHER MANUELLER NACHWEIS:** Microsoft Edge **13 PASS, 0 FAIL, 1 NOT_RUN**; der NOT_RUN-Fall betrifft die Quota-/Transaktionssimulation im Browser. Echte Browserabsturz-, Quota- und Mehrtabtests sind weiterhin nicht nachgewiesen.
- **HISTORISCHE GRENZEN:** Expo-/Hermes-/Android-/iOS-Tests des IndexedDB-Sink-Arbeitspakets waren **NOT_RUN**; produktive Speicheroptimierung ist nicht nachgewiesen. Der historische Node-Lauf **332/332 PASS** bleibt als Verlauf dokumentiert.
- **NOT_RUN:** Echtes Android-Smartphone und echtes iPhone; Safari-Home-Screen, Offline-Neustart, persistente Buchung, Dokumentimport, Speicherquote, Browserabsturz und Mehrtab; produktive Web-Verschlüsselung, produktive Backup-/Recovery-Optimierung und plattformübergreifende Synchronisierung.
- **BLOCKED:** Argon2id. Produktionsfreigabe: **nein**.

APK-Hinweis: Die vorhandene signierte Test-APK bleibt unverändert, weil die geschützten Release-Keystore-Zugangsdaten in der aktuellen Prozessumgebung nicht vorliegen. Der Android-Debug-Build wurde nur zur Quell-/Kompilierungsprüfung mit dem Projekt-Debugschlüssel erzeugt und nicht als Update oder Auslieferungsartefakt verwendet. Dadurch bleibt die bestehende Signaturkette geschützt.

Sicherheitsgrenzen: keine produktive Exportintegration, keine Änderung an AES-GCM/SHA-256/AAD/Nonce/Backupformat, keine neuen Abhängigkeiten, keine echten Finanzdaten, kein Deployment und kein Merge nach `main`. PR #43 bleibt offen und Draft.

Nächste kleinste Stufe: geschützten Release-Keystore ausschließlich über den lokalen Secret-Store bereitstellen, daraus die aktuelle APK reproduzierbar signieren und auf einem echten Android-Gerät als Update prüfen; danach den bereits laufenden privaten HTTPS-PWA-Host auf einem echten iPhone abnehmen.

## Übergabenachtrag 03.12.2026 – maßgeblicher aktueller Qualitätsstand

Dieser Abschnitt ist der aktuelle Übergabestand; ältere Nachträge bleiben als
Entwicklungshistorie erhalten.

- **PASS:** `node scripts/run-full-regression.cjs` besteht mit **1072/1072**
  (Root CJS 657/657, Root ESM 12/12, Mobile CJS 21/21, Mobile ESM 296/296,
  Backend 86/86). PWA-Export, Artefakt- und Secret-Pattern-Prüfungen bestehen.
- **PASS:** Die echte PWA-Galerie enthält 52/52 synthetische Aufnahmen über 23
  Routen. Der Accessibility-Lauf prüft 573 Controls mit 0 unbenannten
  Controls, 0 Fokusfehlern und 0 Browser-/JavaScriptfehlern.
- **PASS:** Service-Worker-Update ist praktisch mit 3/3, der echte
  Zwei-Tab-Dokumentenspeicher mit 4/4 und der isolierte Native-Zwei-AVD-Lauf
  mit 8/8 PASS belegt.
- **FIX:** Der lokale, nicht synchronisierte Plan heißt in der Oberfläche
  jetzt ausdrücklich **„Lokaler Planungsentwurf“**. Die serverseitig
  versionsgebundene **„Gemeinsame Planung“** bleibt getrennt.
- **OFFEN/NOT_RUN:** iOS/Apple-Toolchain, echte Smartphones, manuelle
  Screenreader-Abnahme, Kamera-/Audio-Hardware und geschützte Android-
  Release-Signierung. Produktivbetrieb, Migration, Deployment und `main`
  bleiben ausgeschlossen.
- **SICHERHEIT:** Alle Nachweise verwenden synthetische Daten; vorhandene
  untracked Android-Screenshots wurden nicht staged oder gelöscht.

## Übergabenachtrag 04.12.2026 – Konflikt-UI und aktueller Prüfstatus

- Commit `ca2ca9a` ersetzt technische Konfliktrohwerte in der gemeinsamen UI
  durch lesbare Zusammenfassungen. Der Save-Schritt besitzt einen expliziten
  nativen Selector; der Runner prüft lokale Dezimalwerte locale-sicher.
- **PASS:** Zentrale Regression **1074/1074**, gezielte Android-/Mobile-
  Vertragstests **32/32**, PWA-Galerie **52/52**, Accessibility 573 Controls,
  0 unbenannt, 0 Fokusfehler, 0 Browser-/JS-Fehler. PWA-Version
  `2ac5daef60cea09c`; Android-Debug-Build PASS, APK-SHA-256
  `08CE593BB21137A5F70DD5902327EE85C2179BF650B3185ABBC4A8AC2293A90D`.
- **OFFEN/BLOCKED:** Der post-fix native Konflikt-Einzeltest startete mit
  beiden AVDs, wurde aber wegen Android-System-/Launcher-ANR auf beiden
  Geräten mit **1/1 BLOCKED, 0 UI-Schritten** beendet. Der letzte vollständige
  flag-korrekte Lauf vor dem finalen Harness-Fix war 7/8 PASS, 1 NOT_RUN. Kein
  8/8-Status wird behauptet; iOS und echte Geräte bleiben `NOT_RUN`.

## Uebergabenachtrag 04.12.2026 - Recovery und Harness-Nachweis

- Beide AVDs wurden ohne Wipe oder `pm clear` von den historischen ANR-Fenstern
  erholt und meldeten danach wieder `device` ohne sichtbaren System-UI-/Launcher-
  ANR.
- Der Native-Runner setzt vor dem Buchungsspeichern reproduzierbar die
  Scrollposition zurueck; der isolierte Orchestrator verarbeitet seine Ready-
  XML nun korrekt. Regression **1074/1074 PASS**, Android-/Mobile-Tests
  **32/32 PASS**, Audit **0 vulnerabilities**, Secret-Scan und Diff-Check PASS.
- Der erneute Konfliktversuch blieb **NOT_RUN**, weil der Speichern-Selector am
  zweiten AVD bzw. die frische synthetische Sitzung nach der Eingabe nicht
  stabil sichtbar war. Der native Zwei-AVD-Nachweis bleibt offen; kein 8/8 wird
  behauptet. Vorhandene untracked Android-Screenshots wurden nicht staged oder
  geloescht.

## Uebergabenachtrag 04.12.2026 - Native Konflikt-PASS

- Der isolierte Lauf fuer `concurrent-conflict` besteht mit **1/1 PASS**,
  **0 FAIL**, **0 NOT_RUN** auf beiden AVDs und mit frischem loopback-only
  In-Memory-Backend.
- Beide synthetischen Testpersonen, gemeinsame Buchung, konkurrierende Edits,
  Synchronisierung, Konfliktdialog und Serververgleich wurden sichtbar
  ausgefuehrt. Der vollstaendige 8-Szenarien-Lauf bleibt offen.

## Uebergabenachtrag 09.12.2026 - Merge und Render-Folgekorrektur

- PR #43 ist nach erfolgreichem Qualitaetsabschluss in `main` enthalten:
  Merge-Commit `25de6738fb12e59914f9cba00e92dfc3b457eca1`. Der vorherige
  `main`-Stand ist als `backup/main-before-merge-2026-12-09` erhalten.
- Der aktuelle lokale Nachweis umfasst **1128/1128 Regressionstests PASS**,
  dynamische Galerie **52/52 PASS**, Accessibility **614 Controls / 0
  unbenannt / 0 Fokusfehler / 0 Browserfehler**, PWA- und Mobile-Audit PASS
  sowie 0 Hochrisiko-Secret-Treffer.
- Der automatische Render-Deploy `dep-dcclil4s728c73eeg1hg` auf der
  bestehenden statischen Vorschau schlug mit `Cannot find module 'pg'` fehl.
  Die Vorschau installierte nur Root-Abhaengigkeiten; das Backend-Paket liegt
  separat. Es gab keinen produktiven Datenbank-, Backend- oder Mobile-Deploy.
- Die versionierte Korrektur in `render.yaml` und
  `scripts/check-render-build.cjs` installiert `backend`-Abhaengigkeiten
  reproduzierbar vor dem Gate. Der reparierte lokale Render-Gate-Lauf besteht
  mit **323/323** isolierten Recovery-Tests und **80/80** Backend-Tests. Der
  Folge-PR, Push und der danach automatisch ausgeloeste Render-Nachweis stehen
  noch aus.
- Die signierte Test-APK VersionCode 3 (`app.haushalt.planer.test2`) und die
  aktualisierte PWA liegen im zentralen Smartphone-Testordner. Die native
  Update-Abnahme auf dem persoenlichen Android-Geraet und echte iPhone-/Safari-
  Pruefungen bleiben `NOT_RUN`.

## Uebergabenachtrag 09.12.2026 - Render-Vorschau live verifiziert

- Folge-PR #44 ist mit Merge-Commit
  `d960d6df82f09db1903ee782207784112c453a8c` in `main` enthalten. Der
  automatische Render-Deploy `dep-dcclpf60tbcc73fb7o7g` ist live.
- Die statische Vorschau `https://haushaltsplaner-vorschau.onrender.com`
  antwortet per HTTPS mit HTTP 200 und liefert die erwartete
  `Haushaltsplaner - iPhone-Test`-Shell. Sie bleibt bewusst `public-demo` und
  ist kein produktiver Backend-, Cloud- oder Finanzdaten-Deploy.
- Der Live-Headercheck bestaetigt HSTS, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: no-referrer` und `X-Frame-Options: DENY`. Die beiden
  zuletzt fehlenden Header wurden im bestehenden Render-Service nachgezogen
  und ohne neuen Dienst verifiziert.
- Native Android-Updateinstallation sowie echte iPhone-/Safari-Abnahme bleiben
  `NOT_RUN`; die APK und PWA im Smartphone-Testordner bleiben unveraendert.

**Nachtrag 09.12.2026 – vollständige Expo-Test-PWA:** Separate kostenlose
Render-Site `https://haushaltsapp-expo-pwa-test.onrender.com/` (`srv-dccmt3vlot8c73df00kg`, Publish Path `mobile/dist`) ist per dediziertem Blueprint an den Integrationsbranch gebunden. COOP `same-origin`, COEP `require-corp`, CORP `same-origin`; HTTPS 200 und Chromium Live-Smoke PASS (`crossOriginIsolated`, SQLite-WASM, Service Worker, synthetische persistente Buchung, Offline-Neustart). Bestehende `public-demo`-Site blieb unverändert. PR #46 Merge-Commit `f4472172a588ad650f54904367fbd9669c223619`.

Der Navigationsrücksprung zur Startseite erhält jetzt `financeScope`; Gesamtregression 1131/1131. Signierte APK v4 für `app.haushalt.planer.test2` liegt im zentralen Smartphone-Testordner; SHA-256 `5625015AE480B88C94C7CEC2E9BE16C055FCAD7808EF32649AB17EE47870EC39`. iPhone-Installationslink und QR: `https://haushaltsapp-expo-pwa-test.onrender.com/` und `pwa-url-qr-expo-test.png`.

Einschränkungen: WebKit-Runner scheiterte beim SQLite-Start mit transientem Speicher-/Datenbankfehler; echtes iOS Safari und Android-Update auf einem Gerät bleiben `NOT_RUN`. Browser-OCR ist nicht integriert. Tesseract.js kann lokal mit gebündeltem Worker/Core/Sprachmodell betrieben werden, aber benötigt zusätzliche Modellbytes und Safari-Gerätenachweise; bis dahin bleibt OCR auf iPhone manuell. Keine Fotoübertragung an externe OCR-Dienste.

## Übergabe 09.12.2026 – Benutzerführung, Kategorien und lokale OCR

Die aktuelle Arbeit ergänzt reversibles Sortieren/Archivieren hierarchischer Kategorien und datenschutzgetrennte, bestätigungsbasierte Händler-Kategorievorschläge. Die „Mehr“-Seite verwendet vier geschlossene Funktionsgruppen; die Browser-Galerieprüfung öffnet sie im Test wie ein Nutzer. Dynamische Chromium-Prüfung der synthetischen Belegerkennung besteht ohne Netzwerkanfragen; erkanntes Datum, Händler und Betrag werden als bearbeitbarer Entwurf übernommen. Keine automatische Buchung.

Nachweis am Quellstand: **1131/1131 Gesamtregression**, **40/40 Mobile-Strukturtests**, Expo-PWA-Build `57f9a50b9c234c1a`, PWA-Shell PASS, Chromium-OCR/Kategorie-Praxis PASS. Android VersionCode 7 ist gerade im geschützten Build. Noch offen: finaler APK-Hash/Artefakt, Secret-Scan/Git-Push, automatischer Render-Deploy und Live-Prüfung. Safari/WebKit, native Kamera, echtes Android-Update und iOS-Home-Screen bleiben **NOT_RUN**.

Vorhandene untracked Android-Screenshots im Repository gehören zum bestehenden Arbeitsstand und wurden nicht gestaged. Nur die neun geänderten, geprüften Quell-/Dokumentationsdateien werden für den Commit ausgewählt.
## Finale Übergabe 09.12.2026 – signierter Stand und Testnachweise

Regression 1132/1132 PASS; Mobile-UI-Struktur 40/40 PASS; dynamische lokale Chromium-OCR/Kategorienprüfung PASS, keine externen OCR-Requests oder Browserfehler. PWA-Export `57f9a50b9c234c1a` und Shell-Checks PASS. Geschützte Android-Test-APK VersionCode 7 wurde erfolgreich gebaut und vom Wrapper für Paket und Signatur verifiziert. APK-SHA-256 `624F7846054435388B4A8D894EB41D8A8C0E0F34EB37C550F6321F59C1246961`; ZIP-SHA-256 der iPhone-PWA `E95FD27A18A39A7358773EE38258B905D233817840B996D90CD665B877899408`.

Die neue Codeversion ist noch nicht auf den Integrationsbranch gepusht; der automatische separate Render-Testdeploy, HTTPS-Liveprüfung, PR/Merge und Statusdokumentation nach Deploy folgen noch. iPhone-Safari/WebKit, native Kamera, echtes Android-Update und Datenerhalt am persönlichen Gerät bleiben NOT_RUN. PDF-Text wird im Belegimport nicht automatisch extrahiert; gescannte PDFs werden dort nicht OCR-verarbeitet.
## Abschlussnachtrag 09.12.2026 – PR #48 und Live-Deploystatus

PR #48 ist gemerged (`0af43a90834cfe9d15eff84576ee64c896745a92`). Render meldet die separate Expo-Test-PWA für App-Commit `42a9e6c` als live (`dep-dccrk37f3r2c73a4pdo0`); die `public-demo`-Quelldateien im PR sind unverändert. Eine neue HTTPS-Seiten-/Headerprüfung war wegen blockiertem externem Netzwerk und nicht verfügbarem CUA-Browserhost nicht möglich; aktueller Live-Response bleibt daher **NOT_VERIFIED**. `adb devices -l` war leer, reale APK-Update-/Datenerhaltsprüfung bleibt **NOT_RUN**. PDF-Text-Extraktion und OCR für gescannte PDFs im Belegimport sind weiterhin offen.
## Übergabe 09.12.2026 – PDF-Belegerkennung und Budgethierarchie

- Hauptkategorie-Budgets zählen Buchungen der direkten Kategorie plus Unterkategorien; Auswertungen zeigen Kategoriepfade und zählen Allokationen genau einmal. Synthetische SQLite-Integration besteht.
- Expo-PWA liest durchsuchbare PDFs lokal mit PDF.js (max. 20 MB/10 Seiten). Der gleichursprüngliche Worker ist im Export/Service-Worker-Allowlist. Lokale Chromium-Galerie für synthetisches Foto, Text-PDF und Scan-PDF besteht; erkannte Vorschläge sind editierbar, keine externen Requests, keine automatische Buchung. Scan-PDFs werden derzeit nicht gerastert/OCR-verarbeitet; Bildimport oder manuelle Erfassung ist die Alternative.
- Regression 1132/1132 PASS; Mobile-UI-Struktur 41/41 PASS; PWA-Paket PASS; Export `58b872508a8ab48f`; lokaler Diff-Secret-Scan 0 Hochrisikotreffer. npm Audit konnte die Registry nicht erreichen (NOT_RUN).
- APK VersionCode 8 wird mit dem vorhandenen geschützten Testschlüssel erstellt. APK-Hash/Artefakt folgen nach abgeschlossenem Build. Android-Update und Datenerhalt auf Gerät bleiben mangels Gerät NOT_RUN.
- iPhone/Safari/WebKit und native Kamera bleiben NOT_RUN. Separate Render-Test-PWA, iPhone-Link und QR bleiben erhalten; Push/Deploy/Liveprüfung des neuen Commits stehen noch aus. `public-demo` bleibt unangetastet.
- Untracked Android-Screenshots im Repository sind bestehende lokale Dateien und dürfen nicht gestaged oder gelöscht werden.
## Artefakte v8 – 09.12.2026

Der signierte Android-Testbuild wurde als VersionCode 8 / `0.1.0-newtest.8` für `app.haushalt.planer.test2` erstellt. Buildwrapper bestätigt das fortgeführte Zertifikat mit SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-Datei `Haushaltsapp-neuer-test-v8.apk`, SHA-256 `C65EC7A9C173C5AE2C10A5914CC7E2E7BF67F547925C4F802CEF5D9CD6858022`.

Die iPhone-PWA stammt aus Expo-Webexport `58b872508a8ab48f` und liegt als `Haushaltsapp-iPhone-PWA-local-v8.zip` vor; SHA-256 `518B53CD4C56B20903956EB8700DE6AA1C53D53A6CC947768ACDCAFD584EDDD2`. Der Installationslink und vorhandene QR-Code bleiben `https://haushaltsapp-expo-pwa-test.onrender.com/` bzw. `pwa-url-qr-expo-test.png`.

Quell- und PWA-Nachweise sind lokal bestanden; reale Android-Update-/Datenerhalt-, iPhone-/Safari-/WebKit- und native Kameratests bleiben NOT_RUN. Der neue Integrationscommit und Render-Livedeploy müssen noch dokumentiert werden.
## Live-/CI-Nachtrag 09.12.2026

Render-Deploy `dep-dccsgl4ipgvc7387t6dg` ist live für `ef49981721d04c76ca21c71a0a1a509c7ed1bb43`. HTTPS 200; Response-Header COOP `same-origin`, COEP `require-corp`, CORP `same-origin`, HSTS vorhanden. Live-Chromium: crossOriginIsolated, aktiver Service Worker, SQLite-WASM 641254 Bytes, synthetische Buchung nach Reload/Offline-Neustart vorhanden, 0 Seitenfehler.

PR #50 bleibt offen: drei Workflows brachen unmittelbar ohne Runner, Ausführungsschritte oder Logs ab; auch der eine Retry lieferte `steps=null`. Das ist kein fehlgeschlagener Testbefund zum Quellcode, sondern eine nicht ausgeführte CI-Prüfung. Lokale Regression 1132/1132 ist PASS; bis GitHub Actions wieder echte Läufe ausführt, erfolgt kein Merge. npm Audit konnte die Registry nicht erreichen (NOT_RUN). `public-demo`-Inhalt blieb unberührt.

## Aktueller Stand nach PR #50-Merge – 10.12.2026

PR #50 wurde vom Auftraggeber regulär gemergt (Merge-Commit `c070ac6664818e973125f2ea58bb4fd3f4ba3025`). Der Integrationsbranch ist lokal fast-forward synchronisiert und der Stand ohne Dateiunterschied zum bestätigten `main` geprüft. Es gab keine weiteren Mergeversuche. Der OCR-Fix `0af387e` wurde regulär auf den Integrationsbranch gepusht; Render-Deploy `dep-dcddfvlg1s2s73dhtumg` für diesen Commit steht auf `live`.

Neu behoben: OCR-Betragsauswertung verwechselt Datumszahlen nicht mehr mit Beträgen, auch wenn Datum und klar beschriftete Gesamtsumme auf derselben Zeile stehen. Ganze Euro und österreichische Tausendergruppierung sind gezielt abgedeckt. Gesamtregression 1139/1139 PASS; dynamische lokale Chromium-PWA-Prüfung mit synthetischem Foto, Text-PDF und Scan-PDF besteht ohne externe OCR-Requests oder Browserfehler. Keine Buchung erfolgt ohne Bestätigung.

Safari-Probe: WebKit kann IndexedDB schreiben, aber der OPFS-Sync-Access-Handle des Expo-SQLite-Workers scheitert mit `UnknownError`. Ein persistenter IndexedDB-SQLite-VFS ist noch nicht integriert; keine flüchtige Datenbank wird als Ersatz genutzt. Reales iPhone/Safari bleibt NOT_RUN.

Aktueller `npm audit --omit=dev --audit-level=moderate` meldet drei moderate transitive CSS-Befunde in `react-native-svg@15.16.0` → `css-select@5.2.2` → `css-what@6.2.2`. `react-native-svg@15.16.2` nutzt weiterhin css-select 5; css-select 7 ist ein ESM-only Majorwechsel. Kein sicher kompatibler Fix nachgewiesen. Die App rendert nur statische primitive SVG-Icons; `SvgCss`/`SvgXml` und nutzerkontrollierte Selektoren werden nicht verwendet. Befund bleibt offen und dokumentiert.

APK v10 bleibt durch die `Restricted`-PowerShell-Ausführungsrichtlinie blockiert; keine Umgehung vorgenommen. Lokaler Regressionserfolg ist keine GitHub-Actions-Abnahme. Android-Update-/Datenerhalt und echte iPhone-/Safari-/Kameraausführung bleiben NOT_RUN.

## Arbeitsnachtrag 10.12.2026 – Journalaktualisierung und WebKit-Nachweis

- **BELEGABLAUF:** Nach dem Speichern aktualisierte die Startübersicht, das Journal blieb aber veraltet, weil dessen Ladeeffekt nicht an das Öffnen der Journalansicht gebunden war. Der Effekt lädt jetzt beim Eintritt in die Journalansicht neu. Ein lokaler Beleg lässt sich aus einem Journaleintrag öffnen; `openLocalDocument` wechselt dafür zur Dokumentvorschau. Der Browser-Ende-zu-Ende-Lauf prüft Foto → lokale OCR → editierbaren Entwurf → bestätigte Ausgabe → Journal mit genau einem Beleg → Vorschau und zusätzlich, dass die private Buchung im gemeinsamen Journal fehlt.
- **NACHWEISE:** `node scripts/run-full-regression.cjs` = **1139/1139 PASS** (Root CJS 691, Root ESM 12, Mobile CJS 37, Mobile ESM 313, Backend 86). Der Chromium-Ende-zu-Ende-Lauf besteht: synthetisches Foto, durchsuchbares PDF und gescanntes PDF, Kategorien, private/gemeinsame Trennung, keine externen Requests oder Seitenfehler; OCR-Laufzeit ca. 1,35 s. Expo-PWA-Export `543c088b5653c0ce` ist erstellt.
- **WEBKIT:** Playwright-WebKit 27.2 startet. Der tatsächliche Testhost ist secure und `crossOriginIsolated`; IndexedDB und OPFS-API sind vorhanden. Die App bleibt dennoch bei „Start nicht möglich – lokale Datenbank antwortet nicht“; eine Blob-Workerressource schlägt fehl. Dies bestätigt keinen Safari-Gerätenachweis. Expo-SQLite-Web verwendet `AccessHandlePoolVFS`; der mitgelieferte Build enthält keinen IndexedDB-VFS. Ein persistenter IndexedDB-Ansatz benötigt einen kompatiblen SQLite-WASM/VFS-Build und geprüfte Migration der vorhandenen OPFS-Daten. Keine flüchtige Ersatzdatenbank aktiviert.
- **SICHERHEIT:** npm Audit konnte den Registry-Audit-Endpunkt diesmal nicht abrufen; ein aktueller vollständiger Audit ist daher NOT_RUN. Der zuvor bestätigte moderate Befund liegt im Pfad `react-native-svg` → `css-select` → `css-what`; Upstream `css-what` 8.1.0 behebt die neuen Rekursionsfehler, aber `css-select` 7 / `css-what` 8 ist ein Major-/ESM-Stack, den die aktuelle `react-native-svg`-Abhängigkeit nicht verwendet. Kein Override oder inkompatibles Upgrade vorgenommen.
- **ANDROID:** Die korrekte Testsignatur-Release-Pipeline ist `build-android-new-test-release.ps1` (Paket `app.haushalt.planer.test2`). Die effektive PowerShell-Ausführungsrichtlinie lautet `Restricted`; die geschützte Buildpipeline lässt sich daher in dieser Sitzung nicht ausführen. Keine Richtlinienumgehung. APK v10, APK-SHA-256 und Update-Datenerhalt bleiben offen. ADB ist in PATH nicht verfügbar.
- **OFFEN:** echte iPhone-Safari/Kamera, native Android-Updateprüfung, v10, ein voll erreichbarer npm-Audit-Endpunkt und kompatible sichere Behebung der CSS-Abhängigkeiten.

## Uebergabe 10.12.2026 - mehrseitige gescannte PDF-Belege

- Der Scan-PDF-Pfad hat jetzt einen lokalen Tesseract-Worker fuer alle bis zu zehn Seiten. Die PDF.js-Seitenproxies werden bis zum jeweiligen Render am Leben gehalten; asynchrone OCR wird abgewartet, bevor die PDF-Workerressource beendet wird. Renderbilder werden nach jeder Seite freigegeben; Eingaben ueber 12.000 Zeichen werden fail-closed abgelehnt.
- Der dynamische Chromium-Test verwendet einen synthetischen zweiseitigen Beleg, bei dem der Gesamtbetrag ausschliesslich auf Seite 2 steht. Ergebnis: **PASS**, Gesamtablauf ohne Browserfehler und ohne externe Requests; OCR 1,877 s, Browserheap 29,4 MB. Der zuvor beobachtete Fehler war PDF.js-Task-Lifetime, nicht fehlende OCR-Erkennung.
- Gesamtregression: **1143/1143 PASS**. Gezielte Scan-Pipeline: **4/4 PASS**. Da der PWA-Export nicht parallel zur Regression laufen darf (Race auf `mobile/dist/service-worker.js`), wurde der nach dem Export betroffene PWA-Update-Smoke-Test separat mit **2/2 PASS** wiederholt.
- Der aktuelle PWA-Export ist `8636ca931291ddbc`. iOS/Safari/WebKit und echte native Kamera bleiben **NOT_RUN**; WebKit-SQLite bleibt blockiert bei Expo `AccessHandlePoolVFS`/OPFS. Es wurde keine fluechtige Ersatzdatenbank aktiviert.
- Android APK v10 bleibt das aktuelle signierte Testartefakt: `app.haushalt.planer.test2`, VersionCode 10, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `51C9B8FE9599057F6DDC3B4D7047F649E0FA00C729E96F4CD958F0821C8FB08E`. Persoenlicher Update-/Datenerhaltstest **NOT_RUN**.
- Drei moderate transitive CSS-Befunde bleiben dokumentiert; keine inkompatible Ueberschreibung. Registry-Audit derzeit nicht abrufbar. Die neue Aenderung ist noch lokal und muss nach Diff-/Secret-Scan committed, auf den freigegebenen Integrationsbranch gepusht und danach im automatischen Render-Testdeploy geprueft werden.

## Merge-/Deploy-Status 10.12.2026

- PR #53 ist regulaer gemergt (`a63e61069cf2f666d9f93db53e7438be1b77609e`); Quellcommit `3e420c2db487d8a9b4e4bbe521a3f031dbbf7335`.
- Render meldet `dep-dcdhg27b9u1s73b5a950` fuer den Quellcommit **live**. Ein direkter HTTPS-Aufruf scheiterte an der Sandbox-Netzwerkgrenze; daher sind aktuelle HTTP-Header und ein Live-Browser-Smoke **NOT_VERIFIED**, nicht PASS.
## Uebergabe 11.12.2026 - OCR-Bildbenchmark und kompakter App-Aufbau

- Die tatsaechliche App-Navigation fuehrt Finanzfunktionen unter Finanzen, Eingabe/OCR unter Erfassen und Planungswerkzeuge unter Planung. Mehr enthaelt Organisation, Archiv und Einstellungen. Kategorien sind eine hierarchische, aufklappbare Liste mit Aktionen direkt am Element; es gibt keine zweite Kategorienverwaltung. Der wiederholte Scope-Kopf wurde auf nicht-finanziellen Seiten entfernt.
- 100 unterschiedliche synthetische Bonbilder wurden im echten lokalen PWA-Bildimport per Tesseract.js/WASM erkannt: Haendler 100%, Datum 100%, Gesamtbetrag 97%. Die drei falschen Gesamtbetraege traten bei Schatten/verblasster Schrift auf. Keine externe OCR-Uebermittlung und keine automatische Buchung. Jede Erkennung bleibt ein bearbeitbarer Entwurf. Siehe `docs/ui-screenshots/receipt-ocr-image-benchmark-2026-12-10.json`.
- Galerie vorher/nachher: 23 App-Routen, Desktop Hell/Dunkel sowie 360x780 Smartphone Hell/Dunkel = 92 Bilder je Stand. `current-complete-product-gallery-2026-12-10-before-all.html` und `current-complete-product-gallery-2026-12-11.html`. Keine abgeschnittenen sichtbaren Texte, Dialoge oder Browserfehler im Layoutguard.
- Vollregression: 1146/1146 PASS. Dynamischer Chromium-Foto/PDF/Scan-PDF-Ablauf PASS, lokale OCR ca. 1.338 ms und 27,6 MB Browserheap, keine externen Requests.
- Die 360x780-Aufnahmen sind echte PWA-Ansichten in einer mobilen Browser-Viewport-Simulation. Native Android-/iPhone-Screenshots und reale Geraeteabnahme sind mangels angeschlossener Geraete NOT_RUN.
- Android v11 wurde erfolgreich im geschuetzten Kurzpfad `C:\HA11` erstellt. APK: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v11.apk`; Paket `app.haushalt.planer.test2`, VersionCode 11; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `3FD7E927A744E38D8E814B0A90223E4D2E875F54E526C58742FD39FED7F02054`. Android Update/Datenerhalt mangels angeschlossenem Geraet NOT_RUN. iOS/Safari/Kamera NOT_RUN; WebKit SQLite OPFS bleibt offen. Drei moderate `css-what`-Transitivbefunde bleiben ohne kompatiblen Fix dokumentiert.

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

## Uebergabe 11.12.2026 - OCR-Sicherheitsregel

- Drei bekannte synthetische Schatten-/Schriftfehler wurden im echten PWA-Bildimport reproduziert: erkannte Summenzeilen-Konfidenz 86-87 %, aber falsche fuehrende Ziffern. Ein sauberes Kontrollbild hatte 96 %.
- Die Web-OCR fordert jetzt Tesseract-Zeilenbloecke an und setzt Summen unter 90 % Konfidenz im Entwurf auf leer. Der Nutzer bekommt eine klare manuelle Eingabeaufforderung; erkannte Haendler-/Datumswerte bleiben editierbar und es gibt keine automatische Buchung.
- Gezielter Nachweis: 4 synthetische Bildbelege, Haendler/Datum 4/4, 3 unsichere Summen leer, 1 sauberer Betrag vorausgefuellt, 0 falsche Betraege vorausgefuellt. `docs/ui-screenshots/receipt-ocr-image-diagnostic-2026-12-11.json`; Schutz-/Parser-Tests 14/14 PASS.
- Aktuelle Regression 1150/1150 PASS; tatsaechlicher PWA-Foto-/Text-PDF-/Scan-PDF-Ablauf in Chromium PASS (OCR 1.357 ms, 24,5 MB Heap, keine externen Requests/Browserfehler); PWA-Build `f725e84af893bf51`; Secret-Pattern-Scan 0 Treffer.
- Die aktualisierte 100er-Pruefung wurde wegen der Laufzeit des zusaetzlichen OCR-Blockexports unterbrochen und ist NOT_RUN. Der letzte vollstaendige Benchmark bleibt 100 Belege mit Haendler 100/100, Datum 100/100 und Betrag 97/100. Native Kamera und echtes iPhone bleiben NOT_RUN.

## Uebergabe 11.12.2026 - Android-Testrelease v13

- Der geschuetzte Release-Build wurde in `C:\HA11` erfolgreich abgeschlossen. CMake/Ninja meldete bei allen vier ABIs kurze Quellpfade; der zuvor beobachtete Fehler aus dem langen Benutzerprofilpfad trat nicht erneut auf.
- Paket `app.haushalt.planer.test2`, VersionCode 13, VersionName `0.1.0-newtest.13`. Der Buildskript-Nachweis bestaetigt das erwartete Zertifikat `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`. APK-SHA-256: `B9658D59527ADA5696D3135D0A621BCE0930C911536A5DFD7EADBAB8ED9FF76D`.
- Datei: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v13.apk`. Native Installations- und Datenerhaltpruefung bleibt mangels angeschlossenem Testgeraet NOT_RUN.
- Lokaler Quellstand ist Commit `9963a12`; kein Push und kein Render-Deploy in diesem Arbeitsschritt.

## Übergabe 11.12.2026 – aktuelle OCR- und UX-Prüfung

- Nach der ausdrücklich aktualisierten Freigabe sind reguläre Projektcommits, Integrations-Push, PR-Merge nach `main`, automatisches Deployment ausschließlich auf `haushaltsapp-expo-pwa-test` und signierte Android-Test-APKs erlaubt. Produktivdeployment/-migration, Force-Push, Datenlöschung, Kosten und Sicherheitsumgehungen bleiben verboten. Ältere gegenteilige Statuszeilen sind historische Momentaufnahmen.
- **100-Bon-Test PASS:** tatsächliche Bildimporte synthetischer PNGs durch die lokale Expo-PWA und Tesseract-WASM. Händler 100 %, Datum 100 %, Endbetrag exakt 97 %. Die drei fehleranfälligen Kandidaten (BILLA-Schatten zweimal, dm-verblasst einmal; Summenzeilen 86–87 %) wurden als unsicher leer gelassen. Falsch vorausgefüllte Beträge 0; bearbeitbare Entwürfe 100; automatische Buchungen 0. Bericht `docs/ui-screenshots/receipt-ocr-image-benchmark-2026-12-11.json`. Dieses Ergebnis misst Bild-OCR; native Kamera/iPhone bleibt NOT_RUN.
- **UI:** Kategorienliste in der echten Expo-App weiter verdichtet. Je Zeile sind Bearbeiten und ein Aktionsschalter sichtbar; Sortieren/Archivieren/Entfernen erscheinen nur für die gewählte Kategorie. Vorher-/Nachher-Galerien vergleichen den 10.12. mit der aktuellen App und enthalten insgesamt je 92 Ansichten über 23 Routen, Desktop sowie 360×780 Smartphone im Hell-/Dunkelmodus. Layoutguard, Dialog- und Browserfehler: 0. Nachhergalerie `docs/ui-screenshots/current-complete-product-gallery-2026-12-11-final-review.html`; Zusammenfassung `docs/ui-screenshots/quality-review-2026-12-11.md`.
- Der reale Chromium-Ablauf für Bild/Text-PDF/Scan-PDF, editierbare Buchung und hierarchische Kategoriepflege besteht. OCR 1.332 ms, Heap 24,5 MB, 0 externe Requests. Browserresultate ersetzen keine reale Geräteabnahme.
- **Safari/Sicherheit:** keine riskante SQLite-Ersatzdatenbank aktiviert. Playwright-WebKit meldete zuvor `NotSupportedError` beim persistierenden OPFS-Zugriff; echtes Safari bleibt NOT_RUN. Die drei moderaten CSS-Befunde bleiben im aktuellen `react-native-svg@15.16.0 → css-select@5.2.2 → css-what@6.2.2`-Baum offen: upstream 8.1.0 ist gepatcht, aber kein kompatibler Major-/ESM-Upgradepfad wurde bestätigt. Statische SVG-Nutzung verringert die aktuelle Erreichbarkeit, beseitigt die Advisory nicht.
- **APK v14:** signierter Releasebuild der aktualisierten App erfolgreich. Paket `app.haushalt.planer.test2`, VersionCode 14, VersionName `0.1.0-newtest.14`, RSA-3072, Signatur v2; Zertifikats-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `D2B6AE25837EA5F792B07564ECCC4E8689917514911426EF4EB5AB5E16B66768`. Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v14.apk`. Unabhängiger Metadaten-/Signaturprüfer PASS; Gerätetest/Datenerhalt NOT_RUN.
- **PWA-Export:** Build-ID `81d91c1df89e2c34`; neue 92er-Galerie nach dem Kategorie-UI-Fix PASS.

## Übergabe 11.12.2026 – bestätigter GitHub-Stand und lokale Windows-Prüfung

- Ausgangspunkt nach Nutzerkorrektur verifiziert: Remote `https://github.com/cstaudy/Haushaltsapp.git`, Branch `integration/complete-haushaltsapp-consolidation`, `main` und Integration auf `87a896c8b1d7c031237d7c75b2406298f3906d71`; PR #59 ist enthalten. Die Arbeitskopie ist `C:\Users\victo\Desktop\GitHub\Haushaltsapp`, VS Code wurde dort geöffnet. Vor der Synchronisierung war der veraltete lokale Branch sauber; daher war keine Änderungssicherung nötig.
- npm-Locks in Mobile, Backend, Browser-Tools und Backup-Labor installiert. Expo-PWA-Export und `expo prebuild --platform android --no-install` bestanden.
- Zentrale Regression erneut ausgeführt: **1150/1150 PASS** (694 Root CJS, 12 Root ESM, 37 Mobile CJS, 321 Mobile ESM, 86 Backend). `git diff --check` PASS; Diff-Secret-Pattern-Scan ohne Treffer.
- Zwei Windows-spezifische Korrekturen: redundante Expo-Debug-Signierung im geschützten Android-Releasepfad wird entfernt und als Regression geprüft; Textdatei-Zeilenenden werden vor dem Noble-Vendor-Hashvergleich kanonisiert. Keine Vendor-Quelldateien oder Lockfiles geändert.
- Android SDK im Benutzerprofil eingerichtet; ADB 37.0.3, Plattform 37.0, Build-Tools 37.0.0, NDK 27.1.12297006 und CMake 3.31.6 installiert. Gradle 9.4.1 Debug-Build über den dokumentierten Windows-Kurzpfad mit vier ABIs PASS. Lokales Debug-APK: `mobile/android/app/build/outputs/apk/debug/app-debug.apk` (Paket `app.haushalt.planer.test`, VersionCode 1, SHA-256 `270AF38BABF778B73231AA6D4BE3B527E20BFE4D4E08CF9B804818CD0890B650`). Kein ADB-Gerät verbunden; kein Installations-/Datenerhaltstest. Android Studio erfordert Adminrechte und wurde nicht installiert.
- Commit `555abb87` ist regulär auf den Integrationsbranch gepusht; PR #60 wurde regulär nach `main` gemergt (Merge-Commit `e5eeee22ee733baf29f172de9fce40a272770c55`). Integration wurde per Fast-Forward mit `main` synchronisiert. Die Render-Test-PWA ist für diesen Stand über Deploy `dep-dce11lbtqb8s739s6ji0` **live**. Kein Produktivdeploy.
## Aktuelle Übergabe 11.12.2026 – Restore-Gate für Offline-Aufträge

- **Umsetzung:** `mobile/src/pendingSync.js` hält jetzt eine persistente Restore-Sperre je Konto. Der Cloud-Restorecontroller bindet die Sperre an Sicherungs-ID und SHA-256-Prüfsumme. Der lokale Restore-Adapter prüft die Queue vorab, setzt die Sperre vor dem additiven Queue-Import und lässt sie bei Datei-/SQLite-Fehlern geschlossen. Erst nach erfolgreichem Haushalts- und Dateischritt wird sie freigegeben. Eine andere Sicherung darf die bestehende Sperre nicht überschreiben.
- **Verhalten bei Unterbrechung:** Die importierten Queue-IDs bleiben idempotent; Wiederholung derselben Sicherung kann fortfahren. Währenddessen liefern Sync/Receipt-Abgleich einen sichtbaren Restore-Blockstatus und senden/entfernen keine ausstehenden Aufträge. Der Laufzeitnachweis deckt die Queue-/Adapterlogik und einen synthetischen Browserfluss ab; echter Cloud-Transfer wurde nicht ausgeführt.
- **Qualitätsnachweis:** Zieltests **48/48 PASS**, Regression `node scripts/run-full-regression.cjs` **1166/1166 PASS**, `npm --prefix mobile run pwa:build` **PASS**, Build `4ed52e8aa43913cf`. `node scripts/verify-browser-ocr-runtime.cjs chromium` **PASS**: Bild-OCR, Text- und Scan-PDF, Reload-Persistenz und Kategoriehierarchie; OCR 1326 ms, Heap 23,1 MB, 0 externe Requests, 0 Browserfehler.
- **Unverändert offen:** Safari/iPhone-Persistenz braucht weiterhin einen getesteten kompatiblen VFS und einen datenerhaltenden Migrationspfad. iOS-Hardware, echter Cloud-Restore und Cross-Device-Abnahme bleiben **NOT_RUN**. Bestehende moderate SVG-CSS-Advisories bleiben separat offen. Die siebenphasige Matrix bewertet alle übrigen Anforderungen weiterhin einzeln.
- **Safari-Prototyp geprüft:** `node scripts/verify-indexeddb-sqlite-adapter.cjs` besteht **23/23** Prüfungen in WebKit und Chromium: je 11 Adapterprüfungen für Transaktionen/Rollback, Mehrtabzugriffe, Integrität, beschädigte Snapshots, Migration, Offline und Browserneustart sowie ein Request-Isolationstest. Dies prüft nur den unabhängigen Prototyp; kein App-Datenbestand wurde migriert.
- **Merge/Render:** Codepaket in [PR #71](https://github.com/cstaudy/Haushaltsapp/pull/71) regulär gemergt, Merge-Commit `1bb97f0a3d27c2d682bca4ef45389d9b6dc39f91`; Integration und `main` fast-forward-synchronisiert. Test-PWA-Deploy `dep-dce3unirblcs73a7ieig` für denselben SHA **live**; öffentlicher HTTPS-Smoke HTTP 200, Titel „Haushaltsplaner“.

## Safari-/SQLite-Adapter und Dokumentablage – 11.12.2026

- **Expo-Schnittstelle:** `mobile/src/indexedDbExpoSqlite.mjs` implementiert die in der Haushaltsapp verwendeten asynchronen Expo-Methoden über den bereits isoliert geprüften persistenten SQLite/IndexedDB-Adapter. `database.js` und `pendingSync.js` laden den Adapter nur bei explizitem synthetischem WebKit-Testflag; die normale Browserdatenbank wird nicht umgeschaltet.
- **Dateien:** `mobile/src/webDocumentStore.mjs` speichert neue Dokumentinhalte als ArrayBuffer statt Safari-Datei-/Blob-Objekten. Alte lokale Blob-Einträge bleiben lesbar. Dateisignatur, 15-MB-Grenze, Hash und Journalvorschau wurden durch tatsächlichen WebKit-Appablauf geprüft; gespeicherte PNG-Vorschau decodiert mit 900×520.
- **Migrationsbaustein:** `preserveExpoSqliteInSafariIndexedDb(sourceDatabase, databasePath)` verwendet `serializeAsync()` nur bei geöffneter/quieszenter Expo-DB. Er prüft SHA-256, SQLite-Integrität und Fremdschlüssel, importiert nur in ein leeres Ziel, sichert das exakte Quellabbild atomar und erlaubt idempotente Wiederholung bei identischer Quelle. Eine andere oder bestehende Ziel-DB wird abgewiesen. Die Quell-DB wird nicht verändert oder gelöscht.
- **Synthetische Migration:** Der echte App-Facade-Datenbestand (Haushalt, Haupt-/Unterkategorie, Konto, Buchung und Dokumentbytes) wurde in beiden Browsern kopiert. Zielzeilen stimmen mit der Quelle überein; Sicherungsbytes und -Hash stimmen; ein zweiter Lauf wird als bereits importiert erkannt. Zusätzlich bestanden abgebrochene Migration, Rollback, Fremdschlüssel-, Integritäts-, Parallelzugriff-, Offline- und Neustartprüfungen. `node scripts/verify-indexeddb-sqlite-adapter.cjs` PASS für WebKit und Chromium; keine externen Requests.
- **Echte App:** `node scripts/verify-browser-ocr-runtime.cjs webkit` und `chromium` PASS. Praktisch geprüft: Konto nach Reload, Belegbuchung und Vorschau, Bild-OCR, Text-PDF und mehrseitiger Scan-PDF, editierbare Vorschläge, Händlervorschlag aus früher bestätigter Kategorie sowie Haupt-/Unterkategoriepflege. 0 externe Requests, 0 Seiten-/JavaScriptfehler.
- **Grenze:** Der aktuelle Expo-SQLite-Webstart benötigt im installierten WebKit-OPFS-Worker `createSyncAccessHandle`; dieser Aufruf scheitert im Playwright-WebKit-Port, bevor eine alte Expo-Verbindung ihre Bytes serialisieren kann. Der Migrationsbaustein kann deshalb den echten bestehenden Safari-OPFS-Bestand noch nicht übernehmen. Es wurde kein automatischer Wechsel, keine Bestandsöffnung, keine Datenbankmigration und keine echte iPhone-Safari-Abnahme durchgeführt. Produktiver Safari-Wechsel und iPhone bleiben **OFFEN/NOT_RUN**.
- **Qualität und Sicherheit:** Gesamtregression **1166/1166 PASS**. Expo-PWA-Build `ff3558ef1202aabb`. `npm audit --json` und `npm audit --omit=dev --json`: jeweils 0 Findings; `npm ls react-native-svg css-select css-what --all`: keine mobile Treffer. Keine Dependency-Overrides.
- **Promotion:** Der Stand ist lokal geprüft und dokumentiert. Diff-/Secret-Gates sowie regulärer Commit/Push/PR-Merge/Render-Testdeploy sind noch abzuschließen; Produktivdeployment/-migration ist ausgeschlossen.

## Promotion-Nachtrag 11.12.2026

- Commit `e8b48008a68996585305d7baa214771c12c0acfa` wurde gepusht; PR #73 wurde regulär mit Merge-Commit `f510049b2a80626130813b9c0648df91ecc7d9ac` gemergt. Integration steht per Fast-Forward auf demselben Commit.
- Die automatische Render-Testbereitstellung muss noch verifiziert werden. Render meldet, dass kein Workspace ausgewählt ist; verfügbar ist „My Workspace“ (`tea-da5cvhgu01pc73eqrbe0`). Produktivdeployment/-migration ist ausgeschlossen.

## Arbeitsnachtrag 12.12.2026 – Safari-Adapter und native Exportkorrektur

- Aktueller Remote-Integrationsstand `0f0225d` enthält den persistenten, transaktionssicheren IndexedDB-SQLite-Testadapter. Er wurde lokal erneut in Playwright WebKit und Chromium geprüft: beide Browser bestehen Adapterinitialisierung, Rollback, serialisierte Mehrtab-Schreibzugriffe, Integritäts-/Prüfsummenprüfung, Korruptionserkennung, synthetische Migration mit unveränderter Quellkopie, Fehlerfall, Offline-Neustart und Dokumentbytes. Die vollständige synthetische Appbedienung in WebKit besteht ebenfalls: Belegbild, Text-/Scan-PDF, Buchungsentwurf, Bestätigung, Händler-Kategorievorschlag und hierarchische Kategorien; null externe Requests/Browserfehler.
- Dabei wurde ein echter iOS-Exportfehler behoben: Die Safari-Testbrücke importierte `sql.js` auch im nativen Bundle, wodurch `node:fs` nicht auflösbar war. Die Implementierung liegt jetzt in `.web.js`, Native erhält nur einen Test-Stub; beide Appmodule verwenden Metro-Plattformauflösung. Zwei Guard-Tests sichern das ab.
- Expo- und abhängige Pakete auf SDK-Patchstände aktualisiert: Expo 58.1.5, expo-file-system 58.0.18, expo-sharing 58.0.25, expo-sqlite 58.0.20. `expo install --check` PASS, Produktions-Audit 0 Befunde. PWA-, iOS- und Android-JavaScript-Exporte PASS. Regression nach Plattformguard **1168/1168 PASS**.
- PWA-Build-ID nach der Plattformtrennung `da43c20c801c898d`. Der Browserablauf läuft mit isoliertem synthetischem IndexedDB-Testbackend. Das ist keine echte iPhone-Safari-Geräteabnahme und keine Migration der bestehenden OPFS-Datenbank. Echter iPhone-Test/Bestandsdatenmigration bleibt NOT_RUN; kein automatischer Backendwechsel aktiviert.

## Android-Abschluss 12.12.2026 – Release v16

- Android-Release aus dem geprüften Quellstand `be97fd6` mit dem bestehenden geschützten Testsignaturschlüssel erfolgreich erstellt. Paket `app.haushalt.planer.test2`, VersionCode 16, VersionName `0.1.0-newtest.16`; Zertifikatsfingerabdruck `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`.
- APK-SHA-256 `489B3CE77D35BF41BDB8B5B36921418134B316B309E64E91BBCF6D5482265B0A`; Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v16.apk`. Paket, Version und Signatur durch das vorhandene Release-Prüfskript verifiziert.
- Der Build war im langen temporären Worktree wegen Ninja-Pfadlänge fehlgeschlagen; gleicher autorisierter Build auf `C:\HA16` lief erfolgreich. Nur erwartete Gradle-/CMake-Deprecation-Warnungen. Installation auf realem Gerät und Datenerhalt im Upgrade bleiben NOT_RUN.

## Fortsetzung 27.12.2026 – sichere OPFS-Bytesicherung

- `mobile/src/indexedDbExpoSqlite.mjs` enthält `migrateExpoSqliteOpfsToIndexedDb` und die bytebasierte Importprimitive. Der OPFS-Leser validiert Expo-Dateikopf, Pfad, Flags und Prüfsumme und stoppt bei Journal-/WAL-Sidecars. Vor dem atomaren Zielimport wird die SQLite-`user_version` gelesen. Zielvalidierung umfasst Integrität und Fremdschlüssel; Quellbytes werden unverändert als atomare IndexedDB-Migrationssicherung abgelegt.
- `mobile/src/safariIndexedDbSqlite.web.js` stellt den Baustein als Web-only API bereit; Native exportiert einen nicht verfügbaren Stub. **Normaler Expo-Webstart und Backendauswahl bleiben unverändert.**
- Der synthetische Wrapper-/SQLite-Test besteht in Playwright WebKit und Chromium, einschließlich idempotenter Wiederholung und Abweisung, wenn der Aufrufer den Quellverschluss nicht bestätigt. Gezielte Node-/Plattformtests 5/5 PASS; vollständige Regression 1190/1190 PASS; Expo-PWA-Build `cffe1d4079da02ce` PASS.
- Es fehlt weiterhin der Nachweis, dass eine echte Safari-App die alte Expo-OPFS-Datenbank sicher exklusiv schließen und auslesen kann. `sourceClosed` allein ist kein Browserlock. Keine iPhone-Prüfung, Nutzerbestandsmigration oder Aktivierung; diese bleiben **NOT_RUN**. Für die praktische Geräteabnahme werden ein echtes iPhone, Safari und synthetische Testdaten mit Reload-/Offline-/Updateablauf benötigt.
- **Promotion und Audit:** PR #80 wurde regulär gemergt (`53d6d3b31503f682432d9e119676c115b05bb7ef`); `main` und der Integrationsbranch sind synchron. Render-Deploy `dep-dcol0aom7kps739jkr10` ist live; HTTP-HEAD 200 und COOP/COEP/CORP stimmen. Aktueller `npm audit` für Mobile und Backend: jeweils 0 Findings; `npm ls react-native-svg css-select css-what --all` zeigt keinen installierten Mobile-Pfad. Ältere Advisory-Berichte sind historisch, nicht der aktuelle Lockfile-Status.
- **Android v27:** Release-APK für `app.haushalt.planer.test2`, VersionCode 27, `0.1.0-newtest.27`, mit bestehendem RSA-3072-Testzertifikat/V2 erstellt. Zertifikat `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `2E4A6B3E3514C80C4EF8ABB9627E9970ABC03C29C7A9FA9C4CC13F95A2172FD2`; Ablage `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v27.apk`. Signatur, Paket und Version unabhängig verifiziert; Geräteinstallation und Datenerhalt bleiben **NOT_RUN**.

## Übergabe 27.12.2026 – Startseite und Finanzbereich

- Start erklärt kurz App-Zweck und Buchungsablauf und bietet direkte Aktionen zu Erfassen und Finanzen.
- Privat/Gemeinsam wechselt innerhalb der aktuellen Ansicht. Die Haushaltsverwaltung öffnet weiterhin nur über ihren eigenen Menüpunkt.
- Nachweis: `node scripts/run-full-regression.cjs` 1191/1191 PASS; `npm.cmd --prefix mobile run pwa:build` PASS; echte Expo-PWA-Galerie 52 Screenshots, 0 Browserfehler.
- Offene Produktanforderung: QR-Einladung. Der Pilot unterstützt nur persönlich kontogebundene Einladungen; Code-Tokens sind deaktiviert. Keine Freigabe über QR implementiert.
- iPhone/Safari-OCR- und native iOS-Abnahme bleiben NOT_RUN.
- Android v28 wurde signiert und geprüft: `app.haushalt.planer.test2`, VersionCode 28. APK im Desktop-Testordner, SHA-256 `71888ED138A06334C0FE0E257ADA494753D861E6DA806D0E183ADAF0FD1EDF1C`. Installations- und Datenerhaltstest auf einem Gerät: NOT_RUN.

## Übergabe 28.12.2026 – kompakter Finanzbereich

- Start zeigt den aktiven Privat-/Gemeinsam-Überblick an. Die Auswahl ist nur noch zentral unter Finanzen; Haushaltsverwaltung ist separat beschriftet.
- Nachweise: Regression 1191/1191 PASS, Expo-Webexport PASS (Build-ID `46281b04d61a80fb`), echte PWA-Galerie 52 Screenshots / 0 Fehler.
- Signierte APK v29: `app.haushalt.planer.test2`, VersionCode 29. SHA-256 `9163DE1FCF15D568A7389F334AAF9885FE0DA937870667AC50310D649180F458`. Installations- und Update-Datenerhalt auf Gerät NOT_RUN.
- QR-Einladung und echte iPhone/Safari/OCR-Abnahme sind weiterhin offen; lokaler Stand ist noch nicht auf Render veröffentlicht.

## Bereitstellung 28.12.2026

- PR #83 regulär gemergt, Merge-Commit `54766aada3645c222f510f307bd55bb9876889f8`.
- Render-Testdeployment `dep-dcp6fh29lscs73dp3jlg` ist live. Chromium-Livecheck: COI true, WASM HTTP 200, Service Worker aktiv, synthetische Buchung nach Reload erhalten, Offline-Start PASS, 0 Seitenfehler.
- Safari, QR-Einladung und iPhone-OCR sind weiterhin offen.

## Übergabe 28.12.2026 – Duplikate entfernt

- Start enthält keine doppelten Aktionen zu den Haupttabs. Die separate Erfassen-Taste aus dem Dashboard, doppelte Demo-Aktion und unerreichbarer Alt-Übersichtsblock sind entfernt.
- Anleitung auf Erfassen → Prüfen → Bestätigen gekürzt; keine zusätzlichen Navigationslinks.
- Prüfnachweis: Regression 1192/1192 PASS, Expo-Webexport PASS (837e72d6a66c07a3), tatsächliche Expo-PWA-Galerie 52 Screenshots / 0 Fehler.
- APK v30 signiert und geprüft, `app.haushalt.planer.test2`, VersionCode 30. SHA-256 `5BD47B57097A35DBA6C986DD5403E29CB983039AF606CD1DC3DDB716478B1E28`. Installation/Update auf Gerät NOT_RUN.
- QR-Einladung und Safari/iPhone bleiben offene technische Arbeit.

## Übergabe 28.12.2026 – WebKit und LohnCheck

- Händlerkennung blieb in WebKit beim ersten Beleg trotz sichtbarer Auswahl ungespeichert. Commit-Pfad löst jetzt den lokalen Händler passend zur bestätigten Eingabe auf; kontogebundene Ausgaben lernen bestätigte Kategorien transaktional mit owner-/scope-Trennung.
- Nachweis: Gesamtregression **1211/1211 PASS**; vollständiger synthetischer Playwright-Ablauf in WebKit und Chromium **PASS**, mit Persistenz nach Reload, lokaler OCR von Bild/Text-PDF/Scan-PDF, Händlerkategorie-Wiederverwendung, Kategorienhierarchie, verschlüsseltem LohnCheck-Vollbackup und manuell zu bestätigendem Nettoentwurf. 0 externe Requests, 0 Browserfehler.
- PWA-Build-ID `de7633229e29f1af`. APK v34 stammt vom vorherigen Quellstand; eine nächste signierte APK für diese Änderungen steht noch aus.
- WKO-Metallgewerbe-Arbeiter:innen 2027 wurde mit den enthaltenen Werten abgeglichen. Der KV-Katalog deckt nur drei Metall-Arbeiter:innen-Familien ab; weitere KVs und fachliche Abnahme bleiben offen.
- Android-Gerät nicht angeschlossen; physischer Installations-/Upgrade-/Datenerhalt **NOT_RUN**. iPhone/Safari und reale Safari-OPFS-Migration **NOT_RUN**.
- Nicht veröffentlicht: lokaler Arbeitsbranch, kein Commit/Push/Merge/Deploy. Secret-Scan-Programm fehlt, daher Push-Gate offen.
- **APK:** v35 signiert und geprüft; Paket `app.haushalt.planer.test2`, VersionCode 35, bestehendes RSA-3072-Zertifikat. SHA-256 `A6CF1667B1424B60F34C0FA92935629639DECC9442A9F70E2C858FD7DF4BECAB`, Datei `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v35.apk`. Keine Geräte verbunden; Installation/Update/Datenerhalt NOT_RUN.
- Sicherheitsprüfung heute: Backend `npm audit --omit=dev --audit-level=moderate` 0 Findings. Mobile 0 moderate/high, 1 low `node-forge@1.4.5` nur transitiv unter Expo CLI; kompatible Version 1.5.0 verfügbar, in diesem Stand nicht geändert.

## Übergabe 28.12.2026 – Node 22 und Expo-CLI-Audit

- Alle lokal verfügbaren Workflow-Gates mit Node 22.24.0 nachgestellt: Gesamtregression **1211/1211**, Mobile **39/39**, Backend **80/80**, Projekt-PWA **167/167**. Expo `install --check` und iOS/Android/Web-Export bestanden; PWA-Build `d3ec32464b9dec69`.
- Lockfile aktualisiert `node-forge` im Expo-CLI-Zweig auf 1.5.0. Frische `npm ci`, `npm ls` und `npm audit --audit-level=low`: **0 Findings**.
- PR #93s bisherige GitHub-Jobs stehen auf `failure`; GitHub-API liefert keine Steps oder Log-URL (Logabruf 404). Ursache damit offen. Lokale gleichwertige Gates sind bestanden; kein Workflow-Retry und keine Umgehung.
- Aktuell gepushter Commit `c6d7d3f7` und sein Render-Testdeploy wurden geprüft. Der Lockfile-Fix muss noch als normaler Folgeschritt auf den Integrationsbranch gelangen; echte Safari-/iPhone- und Geräteprüfungen bleiben NOT_RUN.

- Ergänzung: Offizieller Gitleaks v8.30.1, Archivprüfsumme verifiziert, staged Diff 0 Leaks. Das frühere „Scanner fehlt“ ist ersetzt. Push/PR/Deployment stehen nach dem sicheren Integrationsabgleich noch aus.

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

## Arbeitsnachtrag 30.12.2026 – Bankdokumente in LohnCheck

- LohnCheck unterstützt im Web lokale PDF-Textauslesung und lokale OCR für Bilder sowie gescannte PDFs; keine Dokumentbilder werden an externe Dienste gesendet. Händler-/Betrags-/Datumswerte bleiben im Vergleichsentwurf korrigierbar, und der Vergleich wird ausdrücklich ausgelöst.
- Commit `0c94d576b1a6ec8fa836c1cd3d816557d6272cc7` ist auf dem Integrationsbranch; Render-Deployment `dep-dcqmv8s9v7es73e1ck10` live. Live-Smoke für Isolation, SQLite-WASM, Service Worker, synthetische Persistenz/Reload und Offline-Start **PASS**.
- Gesamtregression **1229/1229 PASS**, lokale Scanner-Tests **8/8 PASS**, Chromium-/WebKit-Szenarien **PASS**, externe Requests **0**. iOS-/Android-JS-Exports und PWA-Export **PASS**.
- APK v55 ist signiert und geprüft; Paket `app.haushalt.planer.test2`, VersionCode 55, SHA-256 `17A2AD6E1A3E61C0B0DD6B140F089E62F971C83BEB35E5ECDF2C3987E4971FB9`, abgelegt im Smartphone-Testordner.
- Physisches iPhone/Safari, physisches Android, reale Dokumentenerkennungsquote und Update-Datenerhalt bleiben **NOT_RUN**. Die APK ist kein iPhone-Paket; iPhone-Nutzung erfolgt über die installierbare HTTPS-PWA.

## Arbeitsnachtrag 31.12.2026 – CSV-Auszüge und offene SQLite-Prüfung

- LohnCheck kann lokale UTF-8-CSV-Auszüge (Semikolon/Tabulator, maximal 400 KB) mit expliziten Bankspalten lesen und in den bestehenden bestätigungspflichtigen Vergleich geben. Keine Bankverbindung, keine automatische Buchung. Parser- und Tresortests bestehen; Gesamtregression **1234/1234 PASS**.
- WebKit-Test mit IndexedDB-Testadapter: drei aufeinanderfolgende CSV-Originale verschlüsselt archiviert **PASS**. Chromium mit Expo-SQLite-WASM meldet bei der verschlüsselten Archivierung `OperationError`; dieser produktionsnahe Pfad bleibt **BLOCKED**. Das Änderungspaket ist deshalb lokal gespeichert, aber nicht gepusht oder deployed.
- APK v56 liegt unter `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v56.apk`; SHA-256 `9B67C9C3CDC0E3856A0A5BED0153A71AF2A37B39F3B27AC8CF3964692E8E11B7`. Paket/Version/Signatur unabhängig geprüft.
- Nächster Arbeitsschritt: Chromium-Expo-SQLite-Lesepfad des verschlüsselten Dokumentarchivs isoliert prüfen, ohne Testdatenbank zu löschen. Erst bei bestandenem produktionsnahem Import-/Archivtest weiter pushen/deployen.
