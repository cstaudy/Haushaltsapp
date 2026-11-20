# Phase 1 – Speichervertrag für Dokumente und Recovery (Entwurf, 20.11.2026)

## Quellenbefund im Entwicklungszweig

- `public-demo/statement-documents.js` speichert Dokumentdatensätze in IndexedDB, einschließlich eines nativen `file`-Objekts; einzelne CSV-/TXT-Testdateien sind auf **1 MiB** begrenzt.
- `public-demo/backup-v4-documents.js` kodiert Dokumente für das Backup als **Base64-Text** und dekodiert sie wieder zu **`Blob`**. Grenzen: **1 MiB je Datei**, **100 Dokumente**, **12 MiB Rohdaten insgesamt**.
- `public-demo/backup-v4-recovery.js` nimmt vor einem Restore Snapshots der drei Bereiche `photos`, `documents`, `household` und übergibt sie an `journal.save()`; nach einem Abbruch werden diese Snapshots rückwärts zurückgespielt.
- `public-demo/backup-v4-journal.js` akzeptiert derzeit nur JSON-artige Werte und **verweigert `Blob`, `ArrayBuffer` und TypedArrays**. Sein Größenlimit ist eine Schätzung von **32 MiB** für die JSON-Darstellung.

**Konsequenz:** Sobald der Dokument-Snapshot native `Blob`-Objekte enthält, kann der aktuelle Journal-Adapter keinen vollständigen Restore absichern. Der Fehler ist bewusst fail-closed; es gibt **keine Freigabe für echte Dokumentdaten**. Die vollständige Struktur des Foto-Speichers und dessen Maximalgrößen sind hier noch nicht abschließend geprüft.

## Vorgeschlagener Vertrag (noch nicht implementiert)

### A. Einheitliche Snapshot-Repräsentation

Ein Recovery-Journal der Version 2 soll einen ausdrücklich typisierten, vollständig validierten Snapshot enthalten. Die Domänen `photos`, `documents`, `household` bleiben getrennt. Für jede Datei sind mindestens eine stabile ID, eine definierte Bytezahl, ein MIME-Typ aus einer Allowlist und ein Integritätswert erforderlich. Das Format darf nicht implizit zwischen JSON und Structured Clone wechseln.

**Empfohlene Richtung:** Dateien in einer dedizierten IndexedDB-Objektablage speichern, Journal und Dateiinhalte mit einer gemeinsamen Restore-Transaktionskennung verbinden. Im Journal stehen nur Manifest, Referenzen, Größen und Prüfsummen. Die bisherige Version 1 bleibt separat und wird nicht stillschweigend umgedeutet.

### B. Vorbedingungen vor dem ersten Schreibvorgang

1. Gesamten Restore-Eingang validieren; Dateizahl, erlaubte Typen und Byte-Grenzen prüfen.
2. Speicherbedarf für **neue Dateien plus unveränderte alte Snapshots** konservativ budgetieren. `navigator.storage.estimate()` ist nur ein Hinweis, keine Garantie.
3. Alle Snapshots und erforderlichen Binärdaten in einem **Staging-Bereich** speichern und danach vollständig lesen und anhand der Prüfsummen verifizieren.
4. Erst wenn Staging und Journal-Commit abgeschlossen sind, dürfen produktive Datensätze verändert werden. Keine UI-Erfolgsmeldung vor erfolgreichem Commit.

### C. Wiederanlauf und Aufräumen

- Journalzustände explizit modellieren, etwa `staging`, `pending`, `committed` und `cleanup`; erlaubte Übergänge und Idempotenz festlegen.
- Bei `pending` nach Neustart: aus unverändertem Staging wiederherstellen, Prüfsummen erneut prüfen, danach Journal und Staging aufräumen.
- Bei fehlenden oder beschädigten Staging-Dateien: **nichts weiter überschreiben**, Journal behalten, Fehler melden und manuellen sicheren Export/Diagnose anbieten.
- Alte Daten erst entfernen, wenn Wiederherstellung/Commit und Nachprüfung abgeschlossen sind.
- Restore und Recovery unter demselben exklusiven Web Lock ausführen; mehrere Tabs und Browserabstürze gesondert testen.

### D. Nichtziele und Freigabekriterien

Keine Verschlüsselung oder Synchronisation durch dieses Design; der Schutz vor Einsicht in lokal gespeicherte Finanzdaten bleibt ungelöst. Auch ein `transaction.oncomplete` ist keine garantierte physische `fsync`-Bestätigung.

Vor einer Integration erforderlich: tatsächliche Foto- und Haushalts-Datenmodelle prüfen; Versionierung und Migrationspfad festlegen; synthetische Binärdateien mit Grenzwerten testen; QuotaExceeded, Stromausfall/Tab-Abbruch, beschädigte Daten, parallele Tabs und Reload im echten Browser testen; unabhängige Sicherung und Wiederherstellung verifizieren. Ohne diese Nachweise **keine Verwendung für echte Haushaltsdaten**.

## Umsetzungsreihenfolge

1. Bestehende Foto- und Haushalts-Adapter vollständig inventarisieren.
2. Versioniertes Manifest und Prüfsummen-Codec isoliert implementieren.
3. Staging-Store mit Commit-/Rollback- und Löschregeln entwickeln.
4. Deterministische Unit-/Integrationstests mit synthetischen Binärdaten.
5. Echte Browserprüfung und erst danach explizite Integrationsentscheidung.

**Status:** Architekturentwurf, kein Code, keine Tests für Version 2 und keine Produktivfreigabe. Der bisherige V1-Adapter bleibt unverändert. Kein Deploy, keine Änderung an `main`.
