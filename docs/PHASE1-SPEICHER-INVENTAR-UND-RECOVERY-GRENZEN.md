# Phase 1 – Inventar der tatsächlichen Speicher und Recovery-Grenzen (20.11.2026)

## Verifizierte Quellen

Untersucht wurden die Dateien `public-demo/index.html`, `public-demo/statement-documents.js`, `public-demo/backup-v4-documents.js`, `public-demo/backup-v4-package.js` und `public-demo/backup-v4-recovery.js` auf dem Branch `docs/phase1-sicherung-uebergabe-2026-11-19`. Es wurden keine echten Browserdaten geöffnet.

| Bereich | Persistenz und Struktur | Konsequenz |
| --- | --- | --- |
| Haushaltsdaten | `localStorage['haushaltsapp-browser-preview-v1']`; JSON-Objekt mit `accounts`, `entries`, `fixed`, `categories` und optionalen weiteren Feldern | Synchroner Schreibvorgang, keine gemeinsame Transaktion mit IndexedDB |
| Vorheriger Haushaltsstand | `localStorage['haushaltsapp-browser-preview-v1-previous']` | Eigener Schlüssel; muss bei Restore/Recovery als Zustand mitberücksichtigt werden |
| Belegarchiv | `localStorage['haushaltsapp-browser-preview-v1-receipt-archive']`; Liste mit `id`, `label`, `date`, `importedAt` | Getrennt von Haushaltsdaten gespeichert |
| Belegfotos | IndexedDB `haushaltsapp-demo-receipts-v1`, Store `images`; Schlüssel ist numerische Beleg-/Buchungs-ID, Wert ist Bild-`Blob` | Binärdaten müssen vor Änderungen sicher gesichert werden; kein atomarer Commit über beide Speichertechnologien |
| Testdokumente | IndexedDB `haushaltsapp-demo-statement-docs-v1`, Store `documents`, Datensatz mit `id`, `name`, `size`, `month`, `createdAt`, `file` | `file` ist native Binärdatei; separates IndexedDB-Schema und andere Schlüssel |
| Isoliertes V1-Recovery-Journal | IndexedDB `haushaltsapp-demo-restore-journal-v1`, Store `journal`, Schlüssel `pending` | Gegenwärtig nur JSON-artige Snapshots, keine nativen Blobs |

## Codebefunde

- `receiptImage(id, mode, file)` öffnet je Operation eine eigene IndexedDB-Transaktion. Der Fotostore hat **keine** eingebauten Fremdschlüssel zur Buchung.
- `photoStored` in einer Buchung kennzeichnet eine erwartete Bildzuordnung, beweist aber nicht, dass das Bild tatsächlich vorhanden ist.
- `readReceiptArchive()` filtert ungültige Archivdatensätze beim Lesen aus; eine vollständige Backup-Validierung darf diesen Filter nicht als Beweis für Integrität verwenden.
- `save()` für Haushaltsdaten schreibt gegebenenfalls erst den alten Zustand in den `-previous`-Schlüssel und dann den neuen Zustand in `KEY`. Ein Fehler dazwischen kann zu einem Zwischenzustand führen.
- Der bestehende V4-Paketcodec unterstützt Fotos mit max. **5 MiB je Foto**, **100 Fotos**, **12 MiB Gesamtfoto-Rohdaten**. Er dekodiert sie in `{id, blob}`-Datensätze.
- Der Dokumentcodec unterstützt **1 MiB je Datei**, **100 Dokumente**, **12 MiB Gesamtdokument-Rohdaten**; beim Dekodieren entstehen `Blob`-Dateien.
- Der isolierte V1-Recovery-Koordinator arbeitet mit drei logischen Adaptern `photos`, `documents`, `household`. Die konkrete Zusammenfassung der drei `localStorage`-Schlüssel im `household`-Adapter ist **noch nicht implementiert**.

## Präzisierung für V2

1. Der Haushaltssnapshot muss ausdrücklich **alle drei** relevanten `localStorage`-Schlüssel erfassen: Hauptstand, vorheriger Stand und Archiv, einschließlich `null` für nicht vorhandene Schlüssel. Die bisherige abstrakte Form `{data, archive}` ist dafür allein nicht ausreichend.
2. Foto-Snapshots müssen sämtliche für das Wiederherstellen relevanten `images`-Einträge samt numerischem Schlüssel und vollständigem `Blob` enthalten; die Belegzuordnung muss gegen `entries` und Archiv geprüft werden.
3. Dokument-Snapshots müssen die IndexedDB-Datensätze inklusive `file` und deren Metadaten sichern, nicht nur eine Liste der IDs.
4. Keine Löschung/Überschreibung produktiver Stores vor verifiziertem Staging und durablem Journal-Commit. Separate Transaktionen erfordern einen expliziten Wiederanlauf.
5. Der Entwurf benötigt definierte Größenbudgets **pro Domäne und für das gesamte Staging**; die Summe der V4-Rohdateilimits allein berücksichtigt Kopien, Indizes, JSON-Metadaten und lokale Speicherquote nicht.

## Nicht geklärt

- Vollständige optionale Haushaltsfelder und deren Validator-/Migrationsregeln.
- Browserübergreifende Persistenz, Crash-Dauerhaftigkeit und Speicherplatzgrenzen.
- Ob eine gemeinsame Sperre sämtliche bestehenden UI-Schreibwege zuverlässig umfasst.
- Verschlüsselung, Datenschutz und unabhängige Export-/Restore-Verifikation.

**Status:** Quelleninventar und Designpräzisierung, **kein produktiver Code und kein Browser-Test**. Keine Integration in `index.html`, kein Deploy, keine Änderung an `main` und keine echten Finanzdaten.
