# UX-Nachweis: Erfassung auf dem Smartphone

## Änderung

- Auf Buchungs-Unterseiten steht sichtbar nur noch „‹ Zurück“. Die Screenreader-Beschriftung behält das Ziel, zum Beispiel „Zurück zu Erfassen“.
- Die echte Expo-PWA-Galerie nimmt die Erfassungsmaske nun zusätzlich bei 390 × 844 Pixeln auf.

## Sichtprüfung

- [Erfassungsmaske auf dem Smartphone im Hellmodus](ui-screenshots/product-app-current-2026-12-02-capture-mobile-light.png)
- Aktuelle Galerie: **11 Ansichten**, **0 Browserfehler**, **0 Dialoge**: [HTML](ui-screenshots/current-product-gallery-2026-12-02.html), [JSON](ui-screenshots/current-product-gallery-2026-12-02.json).
- Die sichtbare Zurück-Beschriftung ist kurz; die wichtige private/gemeinsame Auswahl und der lokale OCR-Hinweis bleiben erhalten.

## Prüfungen und Artefakt

- UI-Strukturtests: **45/45 PASS**.
- Vollständige lokale Regression: **1186/1186 PASS**.
- Expo-Webexport und PWA-Vorbereitung: **PASS**.
- Signierte Android-Test-APK: VersionCode **23**, VersionName `0.1.0-newtest.23`, Paket `app.haushalt.planer.test2`.
- Signaturzertifikat SHA-256: `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`.
- APK: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v23.apk`.
- APK-SHA-256: `0B7CA7D3736BEE5AFAB9E8DAB8BECFED4CDC89CA61673BF1AE6AC06D09694120`.

## Grenzen

- Die Aufnahme ist eine Edge-Prüfung der echten Expo-Web-App mit synthetischen Testdaten. iOS/Safari und physische Geräte wurden dafür nicht ausgeführt.
- Render aktualisiert sich nach dem Push des geprüften Stands; die Live-Prüfung wird separat dokumentiert.
