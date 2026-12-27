# UX-Nachweis: Planung kompakter darstellen

## Änderung

- Den Absatz entfernt, der die bereits eingeklappten Bearbeitungsformulare nochmals erklärt hat.
- Den Hinweis bei wiederkehrenden Einnahmen auf „Vorschau, keine Buchung.“ verkürzt. Die Vorschau erzeugt weiterhin keine Finanzbuchung.
- Berechnungen, Planungsdaten und Speichervorgänge bleiben unverändert.

## Tatsächlicher Screenshotvergleich

- Vorher: [Planung auf dem Smartphone, 390 × 844, Hellmodus](ui-screenshots/product-app-planning-mobile-before-2026-12-27.png), vorheriger Stand `1c7b57e9`.
- Nachher: [Planung auf dem Smartphone, 390 × 844, Hellmodus](ui-screenshots/product-app-current-2026-12-02-planning-mobile-light.png), Stand `59f5b4ac`.
- Die vollständige Galerie der echten Expo-PWA enthält zehn Ansichten. Der Lauf endete mit null Browserfehlern und null Dialogen: [Galerie](ui-screenshots/current-product-gallery-2026-12-02.html), [Maschinenbericht](ui-screenshots/current-product-gallery-2026-12-02.json).
- Die Galerie umfasst Start, Finanzen, Erfassen, Planung und Mehr am Desktop sowie die Start- und Planungsansicht am Smartphone. Dunkelmodus ist für Einstellungen und Start erfasst. iOS/Safari wurde auf diesem Windows-System nicht ausgeführt.

## Qualitätsnachweise

- UI-Strukturtests: **44/44 PASS**.
- Vollständige lokale Regression nach PWA-Vorbereitung: **1185/1185 PASS**.
- Expo-Webexport: **PASS**, 540 Module; SQLite-WASM und das Safari-IndexedDB-Modul sind im Export enthalten.
- Android Releasebuild: **PASS**, VersionCode 22, VersionName `0.1.0-newtest.22`, Paket `app.haushalt.planer.test2`.
- Das APK-Prüfskript bestätigte das bestehende Testzertifikat mit SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`.
- APK-Datei: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v22.apk`.
- APK-SHA-256: `EB95E28A3C0EFE4D336A3AFA0D62EA070311DA39622AFDAFABD8D4CF6F124ABA`.
- Render-Test-PWA: Deploy `dep-dcofuqh42hec73d9943g` für `3e8bf145` ist **LIVE**. Die Hauptseite liefert HTTP 200 mit COOP `same-origin`, COEP `require-corp` und CORP `same-origin`.
- Isolierter Edge-Lauf auf der Live-PWA: `crossOriginIsolated=true`, Service Worker `activated`, Expo-SQLite-Worker und WASM geladen, synthetischer Beispielhaushalt nach Reload weiter ausgewählt, OPFS-Dateien vor/nach Reload gleich, **0 Browserfehler**. Der Test nutzte einen temporären frischen Browserkontext und synthetische Daten.

## Noch nicht nachgewiesen

- Physisches iPhone/Safari und nativer Android-Update-Erhalt wurden in diesem Arbeitspaket nicht ausgeführt.
