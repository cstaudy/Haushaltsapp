# Finanzdiagnose und LohnCheck – Stand 31.12.2026

## Umgesetzte Finanzdiagnose

Die Auswertung liest die lokale SQLite-Datenbank für den ausgewählten Haushalt, Zeitraum und Finanzbereich. Der neue Finanzcheck zeigt:

- Zahl bestätigter Ausgaben im Zeitraum und wie viele davon vollständig auf Kategorien verteilt sind.
- Ausgaben ohne Kategorie und Ausgaben, deren Kategorieanteile nicht zum Buchungsbetrag passen.
- Ausgaben mit verknüpftem lokalem Beleg.
- Archivierte Kassenbons ohne Buchung. Diese bleiben nur archiviert, bis die Person sie ausdrücklich verbucht.

Die Abfragen filtern nach Haushalt, `finance_scope` und privatem `owner_user_key`. Ein fehlender Beleg wird als Hinweis und nicht als Buchungsfehler behandelt. Die vorhandenen Balken zeigen Kategorieanteile; die Diagnose ist eine Vollständigkeitsprüfung für Buchungen und Belegzuordnungen, keine Prüfung der gesamten Datenbankdatei oder Dateisystem-Backups.

## Was LohnCheck derzeit kann

- Lohnzettel lokal prüfen und Originale im passwortgeschützten privaten Tresor verschlüsselt archivieren.
- Erkannte Lohnwerte vor dem Vergleich prüfen und korrigieren; bestätigte Vergleiche monatsweise speichern.
- Netto als privaten Einnahmenentwurf vorbereiten. Die normale Buchungsbestätigung bleibt erforderlich.
- Kontoauszüge ohne Bankanmeldung lokal aus CSV, PDF-Text oder unterstützten Bildern/Scan-PDFs auswerten. Zahlungseingänge und mögliche Duplikate werden angezeigt; die Person wählt eine einzelne Zahlung und einen archivierten Lohnzettelmonat für den Vergleich.
- Einen ausdrücklich bestätigten Abgleich im passwortgeschützten privaten Tresor speichern und die letzten drei Abgleiche anzeigen. Es werden nur die ausgewählten Vergleichsdaten gespeichert. Die Tresormigration ergänzt dieses Feld für ältere Datenstände ohne deren übrige Inhalte anzutasten.
- OCR und Texterkennung im dokumentierten Browserablauf lokal ausführen; keine externen OCR-Requests im bestandenen Chromium-Ablauf.

## Noch fehlend oder begrenzt

- Es gibt noch keine automatische Zuordnung der letzten drei Kontoauszugseingänge zu drei Lohnzettelmonaten. Der Vergleich wird pro Zahlung einzeln ausgewählt, geprüft und gespeichert; die letzten drei gespeicherten Ergebnisse werden angezeigt.
- Kein Bankkonto wird verbunden oder automatisch synchronisiert. Kontoauszüge muss die Person selbst importieren.
- Die Haushaltsauswertung berechnet keine steuerliche Richtigkeit und ist keine Umsatzsteuerabrechnung. Die enthaltene Netto-Modellrechnung ist auf einen eingeschränkten Standardfall begrenzt; sie bestätigt weder individuellen Steuerbetrag noch arbeitsrechtlichen Anspruch.
- Der vorhandene Kategorienbalken ist eine Ausgabenverteilung, kein Kreisdiagramm. Die neue Prüftabelle ergänzt den Vergleich um Datenvollständigkeit und Verknüpfungen.
- Reale iPhone-Safari- und physische Android-Tests wurden in diesem Arbeitslauf nicht ausgeführt. Die Browserläufe mit Chromium oder WebKit sind kein Nachweis für ein echtes Gerät.

## Nachweis dieses Arbeitsstands

- Bankverlaufstests: **3/3 PASS** (Bestätigung, Richtung, Differenz, Duplikat, Integritätsprüfung, 36-Einträge-Grenze und Tresormigration). Finanzdiagnose-SQL-Integration **PASS**, einschließlich privater Besitzer- und gemeinsamer Bereichstrennung.
- Vollständige lokale Regression: **1239/1239 PASS**.
- Expo-PWA-Export: **PASS**, Build-ID `23c57830bbd8b9d5`.
- Chromium-Produktablauf mit Expo-SQLite-WASM, lokalem Beleg-/Scan-PDF-OCR, persistentem synthetischem Buchungseintrag und verschlüsseltem Gehaltsabgleich nach Tresor-Wiederöffnung, ohne externe Requests: **PASS**.
- WebKit-Lauf: **BLOCKED** beim LohnCheck-Tresor-Entsperren, bevor die Finanzdiagnose-Seite erreicht wurde. Kein Safari-Abnahmenachweis.
- Android-Test-APK: Paket `app.haushalt.planer.test2`, VersionCode `59`, VersionName `0.1.0-newtest.59`, RSA-3072/V2; Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`; APK-SHA-256 `8B162839609EFD35BD655B63A4286FE502A2720065E904B3536215F6DDD441D6`.
