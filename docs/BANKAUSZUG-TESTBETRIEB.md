# Kontoauszüge sicher testen – Haushaltsplaner

## Stand
Die öffentliche Render-Vorschau ist **kein geschütztes Bankportal**. Eine persönliche Anmeldung und serverseitige Zugriffsregeln sind noch nicht implementiert. Deshalb keine unveränderten echten Bankdokumente verwenden, solange die Datenschutzprüfung offen ist.

## Was schon funktioniert
1. Haushaltsplaner → Start oder Mehr → Kontoauszüge-Vorschau öffnen.
2. Bis zu drei anonymisierte CSV-Dateien (je höchstens 1 MB) auswählen. Die Datei wird im Browser gelesen, nicht an Render hochgeladen.
3. Monatsübersicht, Einnahmen/Ausgaben, Datenqualität und Ausschlüsse prüfen. Mehrdeutige oder doppelte Buchungen werden nicht blind zusammengezählt.
4. Eventuelle wiederkehrende Zahlungen nur manuell prüfen. **Keine automatische Übernahme von Bankbuchungen, Kontoständen oder Haushaltsfreigaben.**

## Was noch fehlt
- Automatisches Auslesen von PDF-Kontoauszügen und gescannten PDFs (OCR). Die PDF-Dateiauswahl meldet aktuell nur, dass die Datei erkannt wurde.
- Ein überprüfter Import mit ausdrücklicher Bestätigung, Dublettenabgleich gegen bestehende Buchungen und Rückgängig-Funktion.
- Sichere Benutzeranmeldung, Geräte-/Datenschutzkonzept, Browser-/iPhone-Tests mit verschiedenen Bankformaten.
- Echte Bankdokumente nur nach Prüfung der Datenflüsse und mit ausdrücklicher Zustimmung testen.

## Testdateien
Zum Testen CSV-Dateien mit **erfundenen** Buchungen verwenden. Keine IBAN, Kontonummern, Adressen oder realen Buchungstexte in GitHub-Issues, Screenshots oder Testlogs einfügen. Vorhandene Browserdaten werden bei Updates nicht automatisch gelöscht.
