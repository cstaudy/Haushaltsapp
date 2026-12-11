# UX- und OCR-Abnahme – 11.12.2026

## Vorher und Nachher

- [Vorher-Galerie (10.12., Stand c231624)](current-complete-product-gallery-2026-12-10-before-all.html)
- [Nachher-Galerie der echten Expo-PWA (92 Screenshots)](current-complete-product-gallery-2026-12-11-final-review.html)
- [Vorher Kategorien, Smartphone Hell](product-app-complete-2026-12-10-before-all-categories-light-360x780.png) · [Nachher](product-app-complete-2026-12-11-final-review-categories-light-360x780.png)
- [Vorher Buchung, Smartphone Hell](product-app-complete-2026-12-10-before-all-entry-light-360x780.png) · [Nachher](product-app-complete-2026-12-11-final-review-entry-light-360x780.png)
- [Nachher Belegarchiv, Smartphone Hell](product-app-complete-2026-12-11-final-review-documents-light-360x780.png)

Die Vorher-Aufnahmen zeigen beim Einstieg in die Kategoriepflege erneut Haushalts- und Finanzbereichsauswahl sowie eine zweite Überschrift. Die aktuelle Route hält die Verwaltung in einer hierarchischen Liste. Hauptkategorien bleiben zugeklappt; Sortieren, Archivieren und Entfernen werden erst über „Aktionen“ an der jeweiligen Kategorie eingeblendet. Im 360×780-Bild sind dadurch neun Kategorienzeilen sichtbar. Editieren bleibt direkt erreichbar.

## Umfang und Ergebnis der visuellen Prüfung

- 23 tatsächliche Expo-PWA-Routen: Desktop in Hell und Dunkel plus Smartphone 360×780 in Hell und Dunkel, insgesamt 92 Screenshots.
- Synthetische Fixture: `synthetic-multimonth-household-v1`; Browser: Microsoft Edge/Chromium.
- Dynamische Prüfung je Ansicht auf horizontalen Überlauf, sichtbare Elemente außerhalb des Viewports und explizit abgeschnittene Texte.
- Ergebnis: 92/92 Aufnahmen; 0 Dialoge; 0 Browser-/JavaScript-/HTTP-Fehler; keine Layoutguard-Verletzung. Die Ansichten sind Browser-Viewport-Simulationen und ersetzen keine native iPhone-/Android-Abnahme.
- iOS/Safari und native Kamera: **NOT_RUN**.

## 100 synthetische Bildbelege

Der Lauf `scripts/verify-receipt-ocr-100.cjs` hat 100 verschiedene, synthetisch gezeichnete PNG-Kassenbons über den tatsächlichen PWA-Bildimport und lokales Tesseract-WASM verarbeitet. Sechs Händler (SPAR, BILLA, HOFER, Lidl, PENNY und dm), fünf Schriftfamilien, drei Datumsformate und zehn Klassen mit kleinem Druck, Rotation, Schatten, Unschärfe, Knick, verblasster Schrift, wenig Licht oder Kombinationen wurden abgedeckt.

| Feld | Korrekt erkannt | Quote | Falsche vorausgefüllte Vorschläge | Unsicher/nicht vorausgefüllt |
|---|---:|---:|---:|---:|
| Händler | 100/100 | 100 % | 0 | 0 |
| Datum | 100/100 | 100 % | 0 | 0 |
| Exakter Endbetrag | 97/100 | 97 % | 0 | 3 |

Die drei unsicheren Endbeträge waren zwei BILLA-Schattenbilder und ein verblasster dm-Beleg; ihre Summenzeilen hatten 86–87 % Konfidenz. Der Parser hätte daraus falsche führende Ziffern übernommen. Der Konfidenzschutz lässt diese Beträge jetzt leer und fordert manuelle Eingabe. Alle 100 Buchungsentwürfe blieben bearbeitbar; automatische Buchungen: 0; externe Requests: 0. Das Ergebnis bewertet die digitale Bildverarbeitung, nicht die Qualität realer Kameraaufnahmen.

Der vollständige maschinenlesbare Einzelnachweis ist [receipt-ocr-image-benchmark-2026-12-11.json](receipt-ocr-image-benchmark-2026-12-11.json).

Die UI-Änderung wurde als Expo-Webexport `81d91c1df89e2c34` sowie als signierte Android-Test-APK VersionCode 14 gebaut. Paket- und Signaturprüfung bestanden; APK-SHA-256 `D2B6AE25837EA5F792B07564ECCC4E8689917514911426EF4EB5AB5E16B66768`. Echte Installation und Datenerhalt sind mangels Testtelefon NOT_RUN.

## Praktischer Ablauf

`node scripts/verify-browser-ocr-runtime.cjs` bestand mit synthetischem Belegbild, durchsuchbarem PDF, mehrseitigem Scan-PDF, editierbarem Buchungsentwurf und Kategorie-Haupt-/Unterkategorie anlegen, aufklappen, archivieren und reaktivieren. OCR-Laufzeit 1.332 ms, Heap 24,5 MB, 0 externe Requests und 0 Browserfehler. Keine Buchung erfolgt vor Nutzerbestätigung.

## Verbleibende Grenzen

- WebKit kann den aktuellen persistenten SQLite-OPFS-Zugriff über `createSyncAccessHandle` in der lokalen Playwright-Umgebung nicht initialisieren (`NotSupportedError`). Keine flüchtige Datenbank wurde aktiviert; bestehende SQLite-Inhalte wurden nicht migriert. Echtes iPhone-Safari bleibt **NOT_RUN**.
- Drei moderate Advisories liegen weiterhin in `react-native-svg@15.16.0 → css-select@5.2.2 → css-what@6.2.2`. Upstream behebt `css-what` 8.1.0 die betroffenen Parser-/Stringifier-Probleme; der erforderliche `css-select`-Major-/ESM-Wechsel ist für den installierten Stack nicht als kompatibel verifiziert. Die App verwendet nur statische SVG-Primitive ohne nutzerkontrollierte Selektoren. Keine erzwungenen Overrides gesetzt.
- Android v13 ist signiert und geprüft; die reale Updateinstallation mit vorhandenen Gerätedaten ist ohne angeschlossenes Testtelefon **NOT_RUN**.
