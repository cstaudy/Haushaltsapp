# Phase 1 – Binärmanifest V2: erster isolierter Codec (20.11.2026)

## Umsetzung

`public-demo/backup-v4-binary-manifest.js` (Commit `16d00272`) implementiert einen **isolierten** Manifest-Codec, der ein `crypto.subtle`-Objekt explizit erhält. Die API ist `create({crypto}).build({photos,documents})` und `create({crypto}).verify(manifest,{photos,documents})`.

Das Manifest enthält `version:2`, `algorithm:'SHA-256'` und pro Datei `kind`, `id`, `type`, `size`, `sha256`. Die Prüfsumme wird über die tatsächlichen Binärbytes berechnet. `verify` erstellt das Manifest erneut und vergleicht alle relevanten Felder in Reihenfolge.

Grenzen: maximal 100 Fotos à 5 MiB und 12 MiB insgesamt; maximal 100 Dokumente à 1 MiB und 12 MiB insgesamt; insgesamt maximal 200 Dateien und 24 MiB Rohdaten. Foto-MIME-Allowlist: JPEG, PNG, WebP, GIF, BMP. Dokument-MIME-Allowlist: CSV, Text, Excel-CSV und leerer MIME-Typ. Die ID-Formate sind pro Domäne unterschiedlich.

## Tests

`tests/backup-v4-binary-manifest.test.cjs` (Commit `83da9c69`) enthält neun Node-Tests: leeres Manifest, bekannter SHA-256-Wert, manipulierte Bytes, unabhängige IDs, doppelte IDs, ungültige Typen/leere Datei, Dateigröße, falsche Version, fehlende Crypto-API.

**Ausführungsstatus: Noch nicht ausgeführt.** Keine Erfolgsquote, kein CI, kein Browsertest.

## Grenzen

Das Manifest speichert **keine** Binärdaten und ist kein Staging-Store. SHA-256 ist eine Integritätsprüfung, keine Authentifizierung oder Verschlüsselung. Ein Angreifer, der Datei und Manifest gemeinsam ändern kann, kann die Prüfsumme neu berechnen. Die Implementierung lädt jede Datei zum Hashen vollständig in den Speicher; das ist wegen der Größenlimits begrenzt, aber nicht streaming-basiert. Ein vollständiger Restore-Transaktionsvertrag, verifizierter Staging-Commit, Versionsmigration und Browser-/Crash-Tests fehlen.

**Kein Produktiveinsatz:** `index.html` unverändert, keine Live-Integration, kein Deploy, `main` unverändert, keine echten Haushaltsdaten.

## Nächste Schritte

1. Die neun Tests tatsächlich unter Node ausführen und Fehler beheben.
2. Manifest-Schema streng gegen zusätzliche/fehlende Felder und Dateireihenfolge absichern.
3. Staging-Store mit Transaktionskennung, verifizierter Wiederaufnahme und sicherer Löschung isoliert entwickeln.
4. Browser-/Mehrtab-/Quota-/Crash-Tests vor jeder Freigabe.
