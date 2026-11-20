# Phase 1 – Bestandsaufnahme der Browser-Demo (2026-11-19)

**Quelle:** `public-demo/index.html` auf Branch `docs/phase1-sicherung-uebergabe-2026-11-19`; Code-Lesung, **kein** Laufzeit-/iPhone-Test. Zusätzliche Modulimplementierungen noch nicht vollständig geprüft.

## Nachgewiesene Speicherorte und Funktionen

| Bereich | Quelle | Beobachtung |
| --- | --- | --- |
| Haushaltsdaten | `localStorage['haushaltsapp-browser-preview-v1']` | Hauptobjekt `data`, mindestens `accounts`, `entries`, `fixed`, `categories`; weitere Felder je Funktion |
| Vorheriger Stand | `localStorage[KEY+'-previous']` | Letzten Zustand für begrenztes Rückgängigmachen |
| Belegarchiv-Metadaten | `localStorage[KEY+'-receipt-archive']` | Separat verwahrte Belege ohne Buchung |
| Belegbilder | IndexedDB `haushaltsapp-demo-receipts-v1`, Store `images` | Blob nach numerischer ID |
| Andere Dokumente | `statement-documents.js` und `StatementDocuments.list/get` | Separate Dokumentverwaltung; Speicherung und Backup-Einbindung noch im Modul prüfen |
| Standardexport | `#export-demo` | JSON, Format `haushaltsapp-demo-backup`, Version 1, `data`, **keine** Fotos |
| Fotoexport | `#export-with-photos` | JSON Version 3, `data`, `archive`, `photos` als Data-URLs; bis 12 MB Bilder gesamt; Abbruch bei fehlendem referenziertem Foto |
| Import | `#import-demo` | JSON Version 1–3; max. 25 MB, Feld-/ID-/Zuordnungsprüfungen, Rückfrage vor Ersetzen; versuchte Rückabwicklung bei Fehler |
| Navigation | `tab='more'` und weitere Ansichten | „Mehr“ existiert; zentrale Datensicherung noch nicht nachgewiesen |

## Sicherheits- und Vollständigkeitsrisiken

1. **Unverschlüsselt:** Beide Exportwege erzeugen JSON ohne Passwortschutz. Ausschließlich fiktive Daten.
2. **Mehrere Datenspeicher:** Ein Export des `data`-Objekts erfasst nicht automatisch alle IndexedDB-Daten und Dokumentenmodule.
3. **Fotoexport selektiv:** Exportiert Bilder der `photoStored`-Buchungen und des Belegarchivs; nicht zugeordnete IndexedDB-Bilder werden nicht aufgenommen. Das ist bei Lösch-/Archivierungsentscheidungen relevant.
4. **Dokumente offen:** Kontoauszüge/weitere Dokumente sind noch nicht als Bestandteil von Version 3 belegt. Modul `statement-documents.js` untersuchen.
5. **Import ersetzt Daten:** Rückfrage vorhanden, Rollback versucht; Transaktion über localStorage + IndexedDB nicht atomar. Gerätewechsel und Fehlerfälle testen.
6. **Grenzen:** Bilder je Datei bis 5 MB; Summe 12 MB; maximal 100 Fotos beim Import. Produktanforderungen und verständliche Fehlermeldungen abstimmen.
7. **Datenmodell:** `validBackupData` validiert zahlreiche Felder, aber noch kein belegter vollständiger Roundtrip sämtlicher optionaler Daten und Dateianhänge.
8. **Keine zweite Geräteabnahme:** Kein dokumentierter Soll-Ist-Vergleich von Konten, Buchungen, Belegen und Dokumenten.

## Nächste Arbeitspakete

- [ ] `public-demo/statement-documents.js` vollständig lesen: Datenbankname, Stores, Dokumenttypen, Export-/Restore-Pfade.
- [ ] Alle `localStorage`-/IndexedDB-Zugriffe und `data`-Felder katalogisieren.
- [ ] Backup-Vollständigkeitsmatrix erstellen (Feld/Quelle/Export/Restore/Test).
- [ ] Sicheren Migrations- und Verschlüsselungsentwurf erstellen, ohne die bisherigen Backups unlesbar zu machen.
- [ ] Zentralen Bereich „Mehr → Datensicherung“ in einem separaten Code-Commit integrieren, ohne Daten zu löschen.
- [ ] Synthetische Roundtrip-Tests mit Bildern und Dokumenten; anschließend iPhone/zweites Gerät.

## Status

**Code gelesen und Inventur begonnen.** Keine Tests ausgeführt, kein Deploy, keine Live-Daten verändert. Phase 1 nicht abgeschlossen.
