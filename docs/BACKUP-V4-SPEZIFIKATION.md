# Backup-v4 – Technische Spezifikation

**Status:** Entwurf/Spezifikation, noch nicht implementiert  
**Gültigkeit:** Phase 1.2 des verbindlichen 7-Phasen-Masterplans  
**Branch:** `integration/complete-haushaltsapp-consolidation`

## 1. Ziel und Datenquellen

Backup-v4 ist ein versionierter, fail-closed Container für lokale Haushaltsdaten. Es ersetzt den bestehenden v3-Export nicht sofort, sondern muss v3 lesen und in eine geprüfte v4-Vorschau überführen können.

Die Datenquellen bleiben getrennt:

- **Browserquelle:** localStorage und die beiden fachlichen IndexedDB-Datenbanken. Sie ist maßgeblich für den lokalen Browserbestand.
- **Mobile-Quelle:** `haushaltsplaner.db`, `haushaltsapp_pending_dev.db` und die zugehörigen SecureStore-Payloads. Sie ist maßgeblich für den lokalen mobilen Bestand.
- **Backendquelle:** serverseitige SQLite-Datenbank mit Benutzern, Mitgliedschaften, privaten/gemeinsamen Buchungen, Freigaben, Versionen und Idempotenzdaten. Sie wird separat gesichert und nicht stillschweigend mit lokalen Datensätzen vermischt.

Ein Backup enthält pro Quelle einen eigenen Bereich mit eigener Inventarsumme. Eine Wiederherstellung darf nur in dieselbe Quellklasse erfolgen. Eine spätere Cloudmigration ist ein separater, ausdrücklich freizugebender Vorgang.

## 2. Containerstruktur

Pflichtfelder des äußeren Containers:

```json
{
  "format": "haushaltsapp-backup",
  "backup_version": 4,
  "created_at": "ISO-8601 UTC",
  "source": "browser|mobile|backend",
  "export_id": "opaque identifier",
  "schema": { "contract": "backup-v4", "revision": 1 },
  "ownership": {
    "user_ref": "non-secret stable reference",
    "household_refs": ["non-secret stable references"]
  },
  "inventory": {
    "stores": [],
    "files": [],
    "record_counts": {},
    "complete": true
  },
  "payload": {},
  "recovery": {
    "journal_policy": "metadata-only",
    "staging_policy": "not-primary-data"
  },
  "integrity": {
    "algorithm": "SHA-256",
    "manifest_hash": "64 lowercase hex characters"
  },
  "encryption": {
    "mode": "none|envelope-aead",
    "key_reference": "non-secret reference"
  }
}
```

Unbekannte Pflichtfelder, unbekannte Versionen, zusätzliche sicherheitsrelevante Felder oder widersprüchliche Quellangaben führen zur Ablehnung. Erweiterungen benötigen eine neue Contract-Revision.

## 3. Fachliche Datenbereiche

### Browser

`payload.browser.local_storage` enthält die erlaubten Schlüssel:

- `haushaltsapp-browser-preview-v1`
- `haushaltsapp-browser-preview-v1-previous`
- `haushaltsapp-browser-preview-v1-receipt-archive`

`payload.browser.indexed_db` enthält:

- `haushaltsapp-demo-receipts-v1/images`
- `haushaltsapp-demo-statement-docs-v1/documents`

Originalbytes werden nicht als unprüfbare freie Objekte referenziert. Jede Datei erhält einen Manifestdatensatz mit logischer ID, Store, MIME-Typ, Größe, SHA-256, Herkunft und sicherem relativen Pfad bzw. Blob-Referenz.

### Mobile

`payload.mobile.sqlite` enthält:

- Datenbankname und SQLite-Schemafingerprint
- `PRAGMA table_info`-Inventar für jede vorhandene Tabelle
- Tabellenzeilen in kanonischer, deterministischer Reihenfolge
- Datenbank-/Schema-Revision und erkannte Lazy-Migrationen

Dauerhafte Tabellen umfassen mindestens Haushalte, Kategorien, Händler, Buchungen, Aufteilungen, Budgets, Konten, Fixkosten, Kredite, Einstellungen, Sparziele, Einzahlungen, Dokumentmetadaten, Idempotenzschlüssel, Kontoverknüpfungen, Transfers, Saldojournale, aktivierte Module und gemeinsame Planungen.

`payload.mobile.outbox` enthält die Metadaten aus `pending`, `pending_conflicts`, Stagingmarker, Owner-/Haushaltsbezug und eine verschlüsselte Payload-Referenz. Der entschlüsselte Payload darf nur innerhalb des verschlüsselten Abschnitts liegen; eine Outbox-Zeile ohne zugehörige Payload ist unvollständig.

### Backend

`payload.backend` ist ein separater Quellenbereich mit:

- Benutzerreferenzen und Profilmetadaten, aber keinen Passwort-Hashes
- Haushalten, Mitgliedschaften, Rollen und Einladungsstatus ohne aktive Tokenwerte
- privaten und gemeinsamen Buchungen
- Freigaben und Buchungsversionen
- Idempotenz-/Request-Referenzen und Payload-Hashes
- Belegmetadaten und geschützten Dateireferenzen

Sitzungstokens, Passwort-Hashes, Invite-Token, private Schlüssel und laufende Secrets sind ausgeschlossen. Backenddaten dürfen nicht in einen lokalen Browser-/Mobile-Snapshot kopiert werden.

## 4. Temporäre Recoverydaten

Nicht als fachlicher Primärbestand exportiert werden:

- Recovery-Journalinhalte nach erfolgreichem Commit
- Binary-Stagingdaten nach erfolgreichem Commit
- Locks und Prozessstatus
- abgelaufene temporäre Tokens

Bei einem offenen oder unterbrochenen Restore müssen Journal- und Stagingmetadaten jedoch separat für die Wiederaufnahme oder den Rollback erhalten bleiben. Ein neuer Restore ist bei offenem Journal gesperrt.

## 5. Manifest

Jeder Store- und Dateieintrag enthält mindestens:

- `source`
- `store`
- logische ID
- Haushalts-/Eigentümerreferenz, falls fachlich zutreffend
- Format-/Schema-Version
- Datensatzanzahl oder Bytegröße
- MIME-Typ bei Dateien
- SHA-256
- Herkunftsreferenz
- Exportzeitpunkt
- Abhängigkeiten bzw. Fremdschlüsselgruppe

Manifestregeln:

- IDs innerhalb eines Stores sind eindeutig.
- Referenzen auf Haushalte, Buchungen, Konten und Dokumente müssen auflösbar sein.
- Keine Traversalpfade, absoluten Pfade oder Symlinks.
- Größen müssen positive sichere Ganzzahlen und mit den Bytes identisch sein.
- SHA-256 muss exakt 64 Kleinbuchstaben-Hexzeichen enthalten.
- Manifest- und Payload-Hash werden vor dem Exportabschluss berechnet.
- `complete=true` ist nur zulässig, wenn alle erwarteten Stores und Dateien erfolgreich gelesen und geprüft wurden.

## 6. Validierung vor Exportabschluss

Der Export darf erst als vollständig bezeichnet werden, wenn:

1. Quelle und Eigentümerkontext eindeutig sind.
2. Alle erwarteten Stores vorhanden oder ausdrücklich als leer inventarisiert sind.
3. Alle SQLite-Tabellen und Spalten im Schemafingerprint enthalten sind.
4. Alle Outboxzeilen eine passende verschlüsselte Payload besitzen.
5. Alle Konflikte, Versionen und Idempotenzreferenzen enthalten sind.
6. Alle Dokument- und Fotoreferenzen auf vorhandene Bytes zeigen.
7. Größen, MIME-Typen, Pfade und Hashes stimmen.
8. Haushaltsgrenzen und private Datenbereiche eingehalten werden.
9. Keine Sitzungstokens, Passwörter oder Secrets enthalten sind.
10. Ein fehlerhafter Teilbereich den gesamten Export als unvollständig markiert.

## 7. Kompatibilität mit Backup v3

- v3 wird nur lesend erkannt und validiert.
- v3 `data`, `archive` und optional `photos` werden in eine v4-Vorschau überführt.
- Ein v3-Backup mit Fotoverweisen ohne Originalfotos ist unvollständig und darf nicht als v4 vollständig markiert werden.
- Die separate Dokument-IndexedDB, Outbox und Konflikte können aus v3 nicht rekonstruiert werden; die v4-Vorschau muss diese Bereiche als fehlend ausweisen.
- Keine automatische Überschreibung eines v4-Bestands durch v3.

## 8. Wiederherstellungsregeln

1. Quelle, Eigentümer und Haushaltszuordnung müssen zum Ziel passen.
2. Vollständige Vorschau und Manifestprüfung erfolgen vor jedem Schreiben.
3. Alle Zielstores werden vor dem ersten Schreiben gesichert.
4. Reihenfolge: Validierung → Snapshot → Recovery-Journal → Staging → atomare Storewrites → Verifikation → Journalabschluss.
5. Jeder Fehler führt zum Rollback der bereits geänderten Stores.
6. Bei nicht vollständigem Rollback bleibt das Journal offen und blockiert weitere Restores.
7. Ein leerer oder unvollständiger Cloud-/Backendbestand darf lokale Daten niemals ersetzen.
8. Konflikte werden angehalten und zur manuellen Entscheidung vorgelegt; kein stillschweigendes Last-Write-Wins.
9. Wiederherstellung ist nur innerhalb derselben Quellklasse zulässig.

## 9. Verschlüsselung und Schlüssel

- Unverschlüsselte Exporte sind nur für künstliche Testdaten zulässig.
- Für echte Daten ist ein verschlüsselter Envelope mit AEAD-Verfahren und authentifizierten Metadaten erforderlich.
- Der Wiederherstellungsschlüssel wird niemals im Backup selbst gespeichert.
- Schlüsselreferenzen dürfen keine Schlüsselmaterialien oder Tokens enthalten.
- Schlüsselverlust muss als nicht wiederherstellbar behandelt werden; kein Schlüssel-Bypass.
- Backend-/Cloudschlüssel und lokale Backup-Schlüssel bleiben getrennte Vertrauensbereiche.

## 10. Abnahmekriterien

Die Spezifikation gilt erst als technisch abgenommen, wenn:

- Browser-, Mobile- und Backendbereiche getrennt inventarisiert werden können.
- v3 sicher erkannt und als eventuell unvollständig markiert wird.
- vollständige v4-Manifeste mit Hash-/Größen-/Herkunftsdaten erzeugt werden.
- fehlende Dateien, Outbox-Payloads, Tabellen oder Konflikte fail-closed abgewiesen werden.
- Restore-Vorschau, Snapshot, Rollback und Journalzustand nachgewiesen sind.
- keine Geheimnisse exportiert werden.
- Browser-, Mobile- und Backend-Backup nicht unkontrolliert vermischt werden.
- echte Browser-/Geräteabnahmen separat durchgeführt und dokumentiert wurden.

Diese Datei ist eine Spezifikation. Sie implementiert keinen Export, Import, Restore, keine Migration und keine Verschlüsselung.
