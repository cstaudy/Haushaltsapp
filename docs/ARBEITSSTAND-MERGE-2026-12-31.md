# Arbeitsstand und Merge-Prüfung – 31.12.2026

## Zusammengeführte Änderungen

- Lokale Haushaltsapp- und LohnCheck-Änderungen wurden mit dem aktuellen Integrationsstand `d185ad1d089f435f06855dec9d5a9af028efcf2e` abgeglichen. In Konflikten blieben die neueren Integrationsfassungen für Safari, Offline-Synchronisierung und Dokumentablage erhalten.
- Testfeedback ist in der App unter **Mehr → Testen & Feedback** erreichbar. Der Bericht wird lokal vorbereitet und nur nach Betätigung der Teilen-Schaltfläche weitergegeben.
- PDF- und LohnCheck-Scanner verwenden Expo-Plattformauflösung, damit Web-PDF-Code nicht in Android-/iOS-Bundles gezogen wird.
- Lokale Windows-/Electron-Paket-Ausgaben, Android-APKs, PWA-Testordner sowie lokale Zertifikate und Schlüsselmaterial wurden nicht versioniert.

## Lokale Prüfungen

- `node scripts/run-full-regression.cjs`: **1245/1245 PASS**.
- Expo JavaScript-Export: Android **PASS**, iOS **PASS**, Web **PASS**. Der Webexport enthält SQLite-WASM und den Safari-Worker.
- `npm audit --omit=dev --audit-level=moderate`: Mobile **0 Befunde**, Backend **0 Befunde**.
- Secret-Musterprüfung der vorgemerkten Dateien: **keine Befunde**.
- Android-Gerät, echtes iPhone/Safari, reale Kamera-OCR und Update-Datenerhalt: **NOT_RUN**.

## Veröffentlichungsgrenzen

Diese Prüfung bestätigt den lokalen Entwicklungsstand. GitHub-PR-Prüfungen und Render-Livebereitstellung werden erst nach dem regulären Push/PR-Update bewertet. Es erfolgte keine Produktivmigration oder Produktivbereitstellung.
