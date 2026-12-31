# UX-Nachweis: Planungsdetails bei Bedarf öffnen

## Änderung

- Die Planungsübersicht zeigt zuerst nur den verfügbaren Betrag nach Planungen.
- Einnahmen, Ausgaben, noch nicht gebuchte Rücklagen, abgeglichene Beträge und mögliche Doppelzuordnungen bleiben unter „Details anzeigen“ erreichbar.
- Der Schalter zeigt seinen Zustand barrierefrei an und lässt sich wieder schließen.

## Tatsächliche Ansichten

- [Vorher: Planung am Smartphone, Hellmodus](ui-screenshots/product-app-planning-mobile-before-2026-12-27.png).
- [Nachher: kompakte Planung, Hellmodus](ui-screenshots/product-app-current-2026-12-02-planning-mobile-light.png).
- [Aufgeklappte Planungsdetails](ui-screenshots/product-app-current-2026-12-02-planning-details-open-mobile-light.png).
- [Planung am Smartphone, Dunkelmodus](ui-screenshots/product-app-current-2026-12-02-planning-mobile-dark.png).
- Die Galerie umfasst **18 tatsächliche App-Ansichten**, einschließlich aller fünf Hauptbereiche auf einem kleinen Smartphone in Hell- und Dunkelmodus, ohne Dialoge und Browserfehler: [Galerie](ui-screenshots/current-product-gallery-2026-12-02.html), [JSON-Nachweis](ui-screenshots/current-product-gallery-2026-12-02.json).

## Prüfungen

- UI-Strukturtests: **45/45 PASS**.
- Vollständige lokale Regression: **1186/1186 PASS**.
- Expo-Abhängigkeitsprüfung: **PASS**.
- Webexport und PWA-Vorbereitung: **PASS**.
- Screenshots verwenden ausschließlich den synthetischen Mehrmonats-Haushalt. Physisches iPhone/Safari und nativer Gerätestart bleiben **NOT_RUN**.

## Live-Test-PWA

- Render-Deployment `dep-dcogute1egvs73bj0jjg` für Commit `fd7f1c39` ist **LIVE**.
- Root, `manifest.webmanifest` und `/service-worker.js` liefern HTTP 200; COOP `same-origin`, COEP `require-corp`, CORP `same-origin`.
- Die Live-App öffnete den Planungsbereich und den zugänglich beschrifteten Detail-Schalter bei 390×844 mit synthetischen Daten; keine Browserfehler.

## Android-Testbuild

- Datei: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\haushaltsapp-test-v24.apk`.
- Paket: `app.haushalt.planer.test2`; VersionCode **24**; VersionName `0.1.0-newtest.24`.
- Release-Signatur geprüft; Zertifikat-SHA-256: `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`.
- APK-SHA-256: `06f903798f341a9ff1316e30aecf04a901db60d5caaa12272bcb7c6be1edb86c`.
- Der erste Buildlauf lief in den Metaspace-Grenzwert von 512 MiB. Der isolierte Buildpfad wurde daraufhin auf 1024 MiB Metaspace und serielle Gradle-Ausführung festgelegt; der zweite Release-Build war erfolgreich. Keine systemweite Änderung.
- Eine Installation/Update auf einem Android-Gerät blieb mangels verbundenem Gerät **NOT_RUN**.
