# Haushaltsapp - Smartphone-Test

## Aktueller Artefakt- und Signaturstand 02.12.2026

- Der aktuelle Artefaktstand enthält die versionierte Release-Signaturhärtung
  aus `mobile/plugins/withProtectedAndroidSigning.js`; die APK-Provenienz ist
  der zuvor dokumentierte synthetische App-Quellstand.
- Der reproduzierbare lokale x86_64-Debug-Build wurde mit
  `gradlew.bat assembleDebug -PnewArchEnabled=false -PreactNativeArchitectures=x86_64`
  erstellt. Paket `app.haushalt.planer.test`, Version `0.1.0-test`,
  VersionCode `1`, SHA-256
  `51AFA7EB320353F66EC9D4F65DA605EF2B7A636FF3C09E0F43A4B19EDF4E9CEF`.
- Dieser APK ist ausschließlich ein lokales Test-/AVD-Artefakt. Eine
  geschützte Produktions- oder Release-Signatur wurde nicht verwendet und
  kein Ersatzschlüssel erzeugt.
- Der Negativtest `gradlew.bat :app:build` ohne geschützte
  Signaturvariablen bricht bereits bei der Gradle-Konfiguration mit
  `Protected local test signing variables are required for a release task`
  ab. Auch Pfade wie `:app:build` und `:app:assemble` sind damit fail-closed.
- Die aktuelle PWA-Verpackung besteht über `scripts/actual-pwa.test.cjs`;
  die aktuelle synthetische Browser-Galerie ist in
  `docs/ui-screenshots/current-product-gallery-2026-12-02.html` dokumentiert.

## Teststand

- Gemeinsame Codebasis: Commit `b8e0f8d8dd865d93f625f2c808481b031d83123b`.
- Android-Paket: `app.haushalt.planer.test`, Version `0.1.0-test`, VersionCode `1`.
- Android-SHA-256: `4BC79C87A87A72B72C0BDADF3D710162FE92A7ACB2694314A59870652EC1C4DC`.
- Android-Signatur: APK Signature Scheme v2, RSA 3072, Zertifikat-Digest `52d984ebdd9958af7492bde3b7d58c5ef658fbe068f7d1ad2a80691c00002433`.
- PWA-Adresse: `https://10.0.0.169:8443/`.
- PWA-Zertifikat-Fingerprint: `D4D9FD26DA22A63F6897F3D291DBDC02387F5ECE`; gueltig bis `30.11.2028 00:13:12`.
- Nur synthetische Finanzdaten verwenden. Cloud und produktives Backend bleiben deaktiviert.

## Android

1. `Haushaltsapp-test-0.1.0.apk` auf das Android-Smartphone kopieren.
2. Fuer den verwendeten Dateimanager einmalig die Installation aus dieser Quelle erlauben.
3. APK oeffnen und installieren. Die bestehende Produktions- oder Entwicklungsinstallation bleibt wegen des separaten Test-Paketnamens erhalten.
4. `Haushaltsplaner Test` starten.
5. Unter **Mehr -> Mit realistischen Testdaten ausprobieren** den synthetischen Mehrmonats-Haushalt erzeugen.
6. Start, Finanzen, Erfassen, Planung, Mehr, Konten, gemeinsame Bereiche, Neustart und Offline-Bedienung pruefen.

Fuer spaetere Updates muss dieselbe geschuetzte Testsignatur verwendet werden. Keine APK mit einem anderen Schluessel ueber diese Installation legen.

## iPhone-PWA

1. `Haushaltsapp-Local-Server-Trust-8443-current.cer` auf das iPhone uebertragen und installieren.
2. Unter **Einstellungen -> Allgemein -> Info -> Zertifikatsvertrauenseinstellungen** das Zertifikat ausdruecklich aktivieren.
3. iPhone und Windows-PC in dasselbe private WLAN bringen.
4. QR-Code scannen oder `https://10.0.0.169:8443/` in Safari oeffnen.
5. Nur fortfahren, wenn Safari ohne Sicherheitswarnung verbindet.
6. Warten, bis die echte Haushaltsapp nach SQLite-WASM-Initialisierung erscheint.
7. **Teilen -> Zum Home-Bildschirm** waehlen und die PWA starten.
8. Synthetische Daten erzeugen und Start, Finanzen, Erfassen, Planung, Mehr, Dokumentimport, Reload, Offline-Start und Hell-/Dunkelmodus pruefen.

Der Testhost ist nur im privaten LAN erreichbar. Kein Portforwarding, keine oeffentliche Freigabe und keine deaktivierte Zertifikatspruefung verwenden.

## Statusgrenzen

- Ein echtes Android-Smartphone war beim Erstellen dieses Pakets noch nicht per ADB verbunden; der Emulatornachweis ersetzt keine persoenliche Installation.
- Ein echtes iPhone wurde noch nicht bedient. Safari, Home-Bildschirm, Standalone, Offline, Dokumentimport und iOS-Persistenz sind daher noch `NOT_RUN`.
- Browserabsturz-, Quota- und Mehrtabtests sowie produktive Cloud-/Synchronisationspfade sind nicht Teil dieses lokalen Smoke-Tests.
- Diese Testversion ist keine Produktionsfreigabe.
