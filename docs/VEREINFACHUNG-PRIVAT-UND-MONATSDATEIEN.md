# Privat zuerst und Monatsdateien – aktueller Produktvertrag
Stand 21.11.2026 · Entwicklungsprototyp, keine Freigabe für echte Kontoauszüge

## Produktentscheidungen
- Jede Person beginnt in einem privaten Bereich mit eigenen Konten; gemeinsame Daten nur nach ausdrücklicher Freigabe. Keine automatisch gemeinsamen Daten und keine Platzhalter-Personen.
- Neue Benutzer sehen einen leeren Startzustand. **Bestehende lokale Daten niemals automatisch löschen, zurücksetzen oder zusammenführen.** Demo-Haushalt getrennt.
- Importvorschau für maximal drei Kontoauszugsdateien. Buchungsdatum bestimmt Monat; Überschneidungen und mögliche Duplikate markieren.
- CSV über lokalen Parser; PDF nur nach tatsächlich geprüfter lokaler Textextraktion. Gescannte PDFs erfordern separat zu bewertende OCR. Keine irreführende Aussage, PDF sei bereits ausgelesen.
- Vorschau ist **keine Buchung**: keine automatischen Saldoänderungen, keine stillen Importe, keine Originalauszüge auf fremde Server hochladen.
- Verbindliche Importfreigabe erst mit Benutzerbestätigung, Idempotenz/Fingerprint, Backup/Undo, Berechtigungsprüfung und Gerätetests.

## Vorhandene technische Bausteine
`public-demo/statement-periods.js`, `public-demo/three-month-preview.js`, CSV-Parser und die zugehörigen `scripts/*statement*.test.cjs`-Tests. Die Browser-Demo ist **nicht** die native Expo-App und nicht mit Backend- oder Mobile-Daten synchronisiert. Frühere lokale Testzahlen aus der Historie sind keine aktuelle Gesamtabnahme.

## Noch offen
Vollständiger sicherer CSV-Import, echte PDF-Extraktion/OCR, Dubletten- und Rollback-Integration, private Kontozuordnung über alle Datenwelten, mobile Geräte- und Rechteprüfungen. Teststatus im `E2E-ABNAHME-TESTPROTOKOLL.md`.
