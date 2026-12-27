# UX-Nachweis: kompaktere Startseite

## Änderungen

- Die Startseite zeigt standardmäßig Konten, fällige Zahlungen und letzte Buchungen.
- Zusatzkennzahlen und weitere gespeicherte Startseitenbereiche sind einklappbar.
- Die drei separaten Schnellwege für Buchung, Beleg und Sprache sind zu einem Einstieg „Erfassen“ zusammengefasst. Beleg und Sprache bleiben im Erfassungsbereich verfügbar.
- Bereichsauswahl zeigt kurze Beschriftungen „Privat“ und „Gemeinsam“; barrierefreie Langbeschriftungen bleiben erhalten.
- Wiederholte Erklärungstexte auf Start und Finanzen wurden entfernt. Die Rechenaufschlüsselung öffnet sich erst auf Wunsch.
- Gespeicherte persönliche Modulauswahl wird nicht gelöscht. Vorhandene Zusatzmodule werden gruppiert.

## Visuelle Prüfung

Die echte Expo-PWA wurde mit synthetischen Daten in Microsoft Edge geprüft. Die Galerie enthält zehn Zustände, darunter Smartphone 390 × 844, Hell- und Dunkelmodus. Der Lauf endete mit 10 Screenshots, 0 Dialogen und 0 Browserfehlern. Dies ist ein Browsernachweis, keine native iOS- oder Android-Abnahme.

- Vorher: [Startseite, Smartphone, Hellmodus](ui-screenshots/ux-simplicity-before-home-light-2026-12-26.png)
- Nachher: [Startseite, Smartphone, Hellmodus](ui-screenshots/ux-simplicity-after-home-light-2026-12-26.png)
- Nachher: [Startseite, Smartphone, Dunkelmodus](ui-screenshots/ux-simplicity-after-home-dark-2026-12-26.png)
- Vollständige Galerie: [aktuelle Produktgalerie](ui-screenshots/current-product-gallery-2026-12-02.html)

## Prüfergebnisse

- Expo-Webexport: PASS
- Expo-Abhängigkeitsprüfung (`expo install --check`): PASS
- gezielte UI- und Startseitenmodule: 48/48 PASS
- dynamische Produktgalerie: 10 Screenshots, 0 Browserfehler
- Gesamtregression unter Node 22: 1185/1185 PASS
- Android-Release-Build: PASS, Paket `app.haushalt.planer.test2`, VersionCode 21, RSA-3072/v2-Signatur geprüft.
- Android-/iOS-Geräteabnahme: NOT_RUN in diesem Schritt. Der APK-Build und die Browsergalerie ersetzen keinen nativen Gerätetest.
- APK-Datei: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v21.apk`
- APK-SHA-256: `505E8C5D26B7A6C543A5FB5940484634D15A9BA3F7CCF62CBC17FD18D44CFE37`
- Expo-PWA-Buildkennung: `e19e6312f816819e`
