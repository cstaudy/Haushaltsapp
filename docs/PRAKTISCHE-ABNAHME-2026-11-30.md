# Praktische Abnahme – 30.11.2026

## Echte Expo-/React-Native-App

## Nachtrag: echte anpassbare Startseite

- **Implementiert:** Die echte Startseite rendert Kontostände, fällige Zahlungen, Budgets, Sparziele/Rücklagen, letzte Buchungen und Finanzverlauf aus lokalen SQLite-Daten. Haustierplanung ist als echtes Planungsmodul zuschaltbar; Vorschauwerte wurden nicht eingebettet.
- **Implementiert:** Modulreihenfolge, Aus-/Einblenden, Standardansicht und Reset werden je Haushalt in `household_modules` gespeichert. Die Migration ergänzt `position`, ohne Finanzdaten zu verändern. Browser-Drag-and-drop und barrierearme Auf-/Ab-Schaltflächen benutzen dieselbe persistente Reihenfolge.
- **PASS:** Reale Browser-App auf `http://127.0.0.1:8082`: Modul ausblenden, Reihenfolge über Auf-/Ab-Steuerung ändern, Seite neu laden und Reihenfolge wiederfinden, danach Standardansicht wiederherstellen; keine Browserfehler. Screenshot: `product-app-home-modules-configured.png`.
- **PASS:** `emulator-5554` zeigt in der echten Android-App die Startseite, fünf beschriftete Hauptbereiche, `Startseite anpassen` und die realen Modulkennzahlen in der Accessibility-Hierarchie. `emulator-5556` bleibt wegen des sichtbaren Android-Dialogs `System UI isn't responding` blockiert; es wurden weder App- noch Emulator-Daten gelöscht.
- **OFFEN:** Der vollständige Zwei-AVD-UI-Nachweis für Konflikt, Offline-Replay, Löschsynchronisierung, Rechteentzug und Haushaltstrennung ist weiterhin nicht abgeschlossen. Der isolierte Backend-Lauf bleibt davon getrennt.
- **PASS:** Der abschließende Lauf `node scripts/run-full-regression.cjs` meldet **994/994 PASS**; `npm audit` meldet 0 Schwachstellen und der Secret-Scan findet keine Hochrisiko-Schlüsselmuster.

Die Nachweise in docs/ui-screenshots/ stammen aus der laufenden echten App, nicht aus docs/design-preview/:

- product-app-overview-light.png: Browser, Desktop, synthetischer Haushalt
- product-app-mobile-overview-light.png: Browser, Smartphone-Breite, synthetischer Haushalt
- product-app-settings-dark-coral.png: Browser, Desktop, Dunkelmodus und Koralle
- product-app-android-overview.png: Android-AVD, synthetischer Startzustand

Der Browserlauf hat die App über http://127.0.0.1:8082 geöffnet, auf Meine Finanzen gewartet, die fünf Hauptbereiche gefunden und Darstellung/Akzentfarbe bedient. Keine JavaScript- oder Konsolenfehler wurden festgestellt. Desktop verwendet die linke Navigation, Smartphone die beschriftete untere Navigation.

Der Android-Debug-Build wurde mit npx expo run:android --device emulator-5554 erstellt, installiert und auf app.haushalt.planer/.MainActivity geöffnet. sys.boot_completed=1; die Accessibility-Hierarchie enthält die Finanzbereichsschalter und alle fünf Hauptnavigationen.

## Web-SQLite und Speicher

- Expo exportiert SQLite-WASM und den Worker erfolgreich.
- mobile/metro.config.js setzt COOP/COEP für Metro-Bundle-Anfragen.
- Die echte App initialisiert im Browser erfolgreich und persistiert die Darstellungseinstellungen über localStorage; SecureStore wird im Browser nicht angefordert.
- Der Expo-HTML-Einstieg der verwendeten SDK-58-Entwicklungsserverversion liefert die Header bei der Root-HTML-Antwort nicht weiter, obwohl Bundle-Antworten sie enthalten. Das ist für einen geeigneten statischen/Proxy-Host vor produktionsnaher Web-Abnahme weiter zu verifizieren.

## Android-Tooling

- SDK, Build Tools, Emulator und WHPX sind vorhanden.
- Der ADB-Daemon startet außerhalb der eingeschränkten Prozessumgebung auf Port 5037.
- emulator-5554 ist als device verbunden.
- Es wurden keine AVD-Dateien, App-Datenbanken oder Emulator-Daten gelöscht.

## Nachtrag nach Unterpanel-Übertragung

- Cloud, Profil, Planung, Sprachaufnahme sowie gemeinsame Konten und Buchungen verwenden nun den zentralen Theme-Kontext statt fester Farbwerte.
- Der gemeinsame Finanzbereich hat einen eigenen Kontexttitel und weist ausdrücklich darauf hin, dass gemeinsame Kontostände nicht automatisch persönlich verfügbares Geld sind.
- Die Dunkelmodus-Sichtprüfung fand einen Kontrastfehler bei ausgewählten hellen Flächen; Auswahltext und Bereichsschalter wurden korrigiert. Die neuen Nachweise sind product-app-settings-dark-coral.png, product-app-settings-dark-violet.png und product-app-shared-context-desktop.png.

## Tests

- node scripts/run-full-regression.cjs: **991/991 PASS**
- npx expo export --platform web: **PASS**
- lokaler Android-Debug-Build und Installation: **PASS**
- iOS unter Windows: **NOT_RUN**, keine Apple-Toolchain
- vollständiger Zwei-AVD-UI-Lauf: weiterhin **NOT_RUN/BLOCKED**, da nur ein AVD verbunden war

Historische Ergebnisse in docs/ABNAHMEMATRIX-7-PHASEN.md und früheren Abnahmeberichten bleiben unverändert; dieser Nachweis beschreibt ausschließlich den Stand dieses Arbeitspakets.
-
## Nachtrag: Zwei verbundene AVDs

- `emulator-5554` und `emulator-5556` sind als `device` verbunden. Der geprüfte lokale Debug-APK wurde auf dem zweiten AVD ohne Zurücksetzen vorhandener Daten installiert.
- `node scripts/run-two-user-isolated-test.cjs`: **11/11 PASS** mit In-Memory-Datenbank und ausschließlich synthetischen Testidentitäten.
- Die vollständige native UI-Abnahme der fünf offenen Sequenzen bleibt **NOT_RUN**; Geräteverbindung und API-Nachweis ersetzen keinen sichtbaren UI-Gerätenachweis.
