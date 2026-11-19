# Phase 1 – Testnachweis Dokument-Codec (19.11.2026)

## Testgegenstand

- `public-demo/backup-v4-documents.js`
- `tests/backup-v4-documents.test.cjs`

Beide Dateien wurden aus dem GitHub-Branch `docs/phase1-sicherung-uebergabe-2026-11-19` erneut gelesen und wortgleich in einer lokalen Teststruktur unter Node.js 22.16.0 ausgeführt.

## Ergebnis

**8 bestanden, 0 fehlgeschlagen.** Kommando: `node --test tests/backup-v4-documents.test.cjs`.

Abgedeckt:
1. CSV-Export/Import mit Dateiinhalt und Metadaten.
2. Leere Dokumentenliste.
3. Fehlende Datei.
4. Doppelte Dokument-ID (Export und Import).
5. Manipulierte Dateigröße.
6. Ungültige Base64-Daten.
7. Ungültiger relativer Dateiname.
8. Unzulässiger MIME-Typ.

## Grenzen des Nachweises

- Lokale Node-Ausführung der aus GitHub gelesenen Inhalte; **kein** GitHub-CI-Lauf, kein Browser-/iPhone-Test.
- Der Codec wird in `index.html` noch nicht geladen. Keine Verbindung zu den bestehenden Sicherungsbuttons.
- Keine Sicherung von Belegbildern, Haushaltsdaten oder IndexedDB im Zusammenspiel geprüft.
- Keine Verschlüsselung, kein Absturz-/Rollback-Test, keine zweite Gerätewiederherstellung.
- Kein Render-Deploy und keine Änderung an Nutzerdaten.

## Nächster Schritt

1. Eine isolierte v4-Paketlogik erstellen: Datenobjekt, Archivmetadaten, Bilder, Kontoauszüge, Formatversion und Integritätsmetadaten.
2. Vor dem Speichern und Wiederherstellen alle Teile vollständig validieren; nur synthetische Testdaten.
3. Den Paket-Roundtrip mit Belegfoto und CSV-Dokument automatisch testen.
4. Erst danach an die bestehende UI anbinden; Sicherheitsprüfung und Verschlüsselung gesondert abnehmen.

**Phase 1 ist nicht abgeschlossen.**
