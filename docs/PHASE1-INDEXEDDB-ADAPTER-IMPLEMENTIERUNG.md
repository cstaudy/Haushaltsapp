# Phase 1 – Echte IndexedDB-Speicheradapter (20.11.2026)

## Neue Module

- `public-demo/backup-v4-photo-adapter.js` (`235dc3ab`): Nutzt den aus `index.html` bestätigten DB-Namen `haushaltsapp-demo-receipts-v1` und Store `images` (ohne keyPath). `snapshot()` liest Schlüssel und Blobs in derselben readonly-Transaktion; `replace()` führt `clear` und alle `put(blob,id)` innerhalb einer einzigen readwrite-Transaktion aus. Begrenzungen: maximal 100 Fotos, 5 MiB pro Datei, 12 MiB gesamt, gültige positive numerische IDs und erlaubte Bild-MIME-Typen.
- `public-demo/backup-v4-statement-adapter.js` (`74873588`): Nutzt den aus `statement-documents.js` bestätigten DB-Namen `haushaltsapp-demo-statement-docs-v1` und Store `documents` mit `keyPath:'id'`. `snapshot()` liest alle nativen Datensätze und validiert sie mit dem vorhandenen Dokument-Codec; `replace()` validiert vor dem Schreibzugriff und ersetzt alle Datensätze in einer einzigen readwrite-Transaktion.
- `tests/backup-v4-photo-adapter.test.cjs` (`317b00e0`): neun Tests zu Speichervertrag, Grenzen, IDs, MIME-Typen und Vorabvalidierung.
- `tests/backup-v4-statement-adapter.test.cjs` (`050c18e6`): vier Tests zu Speichervertrag, Konfiguration, ungültigem Monat und doppelten IDs.

## Nächste Prüfungen

**Tests wurden erstellt, aber nicht ausgeführt.** Insbesondere fehlen echte IndexedDB-Transaktionstests für Commit, Abort, Quota, Versionswechsel und Wiederanlauf. Die Adapter sind noch nicht in `index.html` eingebunden und werden nicht durch die Demo aufgerufen.

Die Recovery-V2-Komposition muss die Foto-, Dokument-, Haushalts-, Journal-, Staging-, Manifest-, Dokumentenbrücken- und Web-Lock-Module unter einem kontrollierten Einstiegspunkt zusammenführen. Vor Browserintegration muss sie sicherstellen, dass die Dokumentenbrücke verpflichtend und das Recovery-Journal vor jeder Schreiboperation geprüft wird.

**Keine Produktivfreigabe. Keine Änderung an `main` oder Render. Phase 1 offen, Phase 2 nicht begonnen.**
