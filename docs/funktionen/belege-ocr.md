# Belegfotos und OCR – aktueller Funktionsvertrag
Stand: 21.11.2026 · nur synthetische Tests; keine automatische Buchung

## Vorhanden
- `mobile/src/receiptFiles.js`: Dateinamen-/MIME-Allowlist PDF, JPG, PNG und Größenlimit 15 MiB. `mobile/tests/receiptFiles.test.cjs` prüft dies bereits.
- `mobile/App.js`: Beleg-/Dokumentfunktionen; native Kamera-/OCR-Ende-zu-Ende-Abnahme offen.
- `public-demo/ocr-test.html`: fiktiver Beleg im Browser und experimentelle `TextDetector`-Prüfung; kein zuverlässiger nativer OCR-Adapter.
- **Neu:** `mobile/src/receiptOcrDraft.mjs` wandelt **bereits erkannten Text** rein lokal und schreibfrei in einen prüfbaren Vorschlag um: Händler, gültiges Datum, **genau eine** eindeutig markierte Gesamtsumme in Cent und Haushalt. Bei Mehrdeutigkeit wird abgebrochen.
- **Neu:** `confirmReceiptOcrDraft` verlangt ausdrückliche Bestätigung und denselben aktiven Haushalt. Ergebnis ist weiterhin nur ein Vorschlag mit `writePerformed:false`, keine Buchung.
- `mobile/src/receiptOcrDraft.test.mjs`; `cd mobile && npm run test:ocr` bündelt den neuen Entwurfstest und die vorhandenen Belegdateitests.

## Schutzgrenzen
Keine Bilder oder Rohtexte ungefragt hochladen. Keine Speicherung oder automatische Buchung aus OCR. Der erkannte Betrag kann falsch sein; Nutzer muss Originalfoto, Händler, Datum und Betrag kontrollieren. Mehrere mögliche Gesamtbeträge, unklare Daten, ungültige Haushalte oder manipulierte Entwürfe werden abgelehnt. Dateiberechtigungen und private/gemeinsame Konten vor einem tatsächlichen Import erneut prüfen. Die 30-Tage-Regel betrifft nur bereits entfernte, nicht mehr referenzierte Belegdateien, **nicht** aktive Fotos.

## Tatsächlich ausgeführt
**10/10 isolierte V8-Funktionsprüfungen** des GitHub-Quellcodes bestanden: fiktiver Beleg, schreibfreie Vorschau, fehlende/doppelte Summe, unmögliches/mehrdeutiges Datum, ungültiger Haushalt, fehlende Bestätigung, Haushaltswechsel, weiterhin kein Schreibvorgang. **NOT_RUN:** vollständige `node --test`-Suite im Originalcheckout, native Fotoaufnahme, echte OCR, SQLite-Buchung und iOS-/Android-Abnahme.

## Noch offen
1. Kamera-/Galerie-Auswahl mit `expo-image-picker`, lokale sichere Kopie, MIME-/Signatur-/Größenprüfung und Dateihash.
2. Tatsächlicher OCR-Adapter mit dokumentierter Offline-/Datenschutzgarantie, Fehlerraten und Sprachunterstützung.
3. UI für Originalbild, editierbare Felder, Dublettenprüfung und eindeutige Bestätigung.
4. Verknüpfung mit Buchung und Belegdatei **erst nach** SQLite-Transaktion, Haushalts-/Kontenrechten, Backup-/Restore- und Absturztests.
5. Test auf iOS/Android mit synthetischen Belegen; keine echten Finanzbelege verwenden.

[Importfreigabe](../IMPORT-FREIGABE-CHECKLISTE.md) · [30-Tage-Aufbewahrung](aufbewahrung-30-tage.md) · [Private und gemeinsame Konten](konten.md)
