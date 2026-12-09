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


## 11. Verbindliche technische Sicherheits- und Formatentscheidungen – Phase 1.3

### 11.1 Verschlüsselung

Für echte Backups wird **AES-256-GCM** als AEAD-Verfahren festgelegt. AES-GCM authentifiziert sowohl Klartext als auch Additional Authenticated Data (AAD); ein SHA-256-Manifest bleibt zusätzlich ein Integritäts-/Vollständigkeitsnachweis, ersetzt aber niemals die Authentifizierung durch AEAD.

Passwortbasierte Schlüssel werden mit **Argon2id** abgeleitet, sofern die geprüfte Laufzeit eine etablierte, gewartete Implementierung bereitstellt. Ohne eine solche geprüfte Implementierung ist die Funktion BLOCKED; es wird nicht auf selbst entwickelte Kryptografie oder eine schwache Ersatzableitung ausgewichen. PBKDF2-HMAC-SHA-256 ist ausschließlich als dokumentierter Kompatibilitätsfallback zulässig, mit zufälligem Salt, hoher konfigurierter Iterationszahl und versioniertem Parameterprofil.

Der verschlüsselte Container enthält:

- KDF-Algorithmus und Parameterprofil
- zufälliges Salt, mindestens 16 Byte
- zufällige GCM-Nonce, 12 Byte pro Verschlüsselungsvorgang
- Schlüssel-/Formatversion
- AAD mit Formatversion, Quellklasse, Export-ID und Manifest-Hash
- Ciphertext und GCM-Tag

Salt, Nonce, Algorithmus und Parameter sind nicht geheim, müssen aber authentifiziert werden. Nonces dürfen mit demselben Schlüssel niemals wiederverwendet werden. Ein falsches Passwort, manipulierte AAD, falscher Tag oder beschädigter Ciphertext führt zu einer vollständigen Ablehnung vor jedem Restore-Schreibvorgang.

Passwortverlust ist nicht umgehbar: Ohne Wiederherstellungsschlüssel gibt es keinen Restore. Es werden keine Hintertüren, Klartextschlüssel oder serverseitig ungeschützten Schlüsselkopien vorgesehen. Ein optionaler Recovery-Key muss separat erzeugt, einmalig angezeigt und außerhalb des Backups sicher verwahrt werden.

### 11.2 Schlüsselablage

- Browser: Kein Klartextschlüssel und kein Passwort in localStorage, IndexedDB oder dem Export. Ein geöffneter Backupdialog hält den Schlüssel nur flüchtig im Speicher; WebCrypto-Schlüssel werden möglichst nicht exportierbar erzeugt. Die Browser-Sicherheitsgrenze und XSS-Risiken bleiben ausdrücklich zu dokumentieren.
- Expo: Geräteschlüssel und lokale Authentifizierungsdaten gehören in expo-secure-store, nicht in SQLite-Payloads oder ungeschützte Preferences. requireAuthentication darf nur nach einem separaten UX-/Gerätetest aktiviert werden.
- SecureStore ist geräte- und plattformabhängig: Android-KeyStore-Daten sind nach Deinstallation nicht automatisch wiederherstellbar; iOS-Keychain-Daten können bei gleicher Bundle-ID über eine Neuinstallation hinweg bestehen. Daher wird ein SecureStore-Schlüssel niemals als portabler Backup-Schlüssel behandelt.
- Ein auf einem zweiten Gerät wiederherzustellendes Backup wird mit einem explizit übertragenen Passwort/Recovery-Key entschlüsselt und danach mit einem neu erzeugten Geräteschlüssel lokal geschützt.

### 11.3 Kanonische SQLite-Serialisierung

Jede SQLite-Tabelle wird als Objekt mit Tabellenname, Spaltenliste, Spaltentypen, Constraints, Reihenfolge und Zeilenliste gespeichert. Zeilen werden nach Primärschlüsselspalten lexikografisch in ihrer numerischen bzw. bytegenauen kanonischen Darstellung sortiert.

Werte werden typisiert serialisiert:

- NULL: JSON-null
- INTEGER: dezimale Ganzzahl als JSON-Zahl nur innerhalb sicherer Grenzen, sonst kanonischer Dezimalstring
- REAL: kanonischer IEEE-754-Text; nicht endliche Werte sind verboten
- TEXT: unverändert als UTF-8-String, keine Normalisierung ohne Vertrag
- BLOB: Base64url ohne Padding mit expliziter Byteanzahl und SHA-256

Objektschlüssel werden lexikografisch sortiert, UTF-8 ist verpflichtend, Zeilenenden sind nicht semantisch. Keine lokalen Zeit-/Gebietsschemaformate. Jede Tabelle erhält einen Datensatz-Hash über diese kanonische Form.

### 11.4 Schemafingerprint

Der Fingerprint wird aus einer kanonischen UTF-8-Darstellung gebildet:

1. vorhandene Tabellen alphabetisch sortieren;
2. pro Tabelle PRAGMA table_info, Primärschlüsselpositionen und NOT-NULL-/Defaultwerte erfassen;
3. relevante Foreign Keys, UNIQUE-/CHECK-Constraints und vorhandene Indizes erfassen;
4. Spalten und Constraints kanonisch sortieren;
5. versionsrelevante Schema-/Migrationsmarker und erkannte Lazy-Migrationen aufnehmen;
6. SHA-256 über die kanonische Darstellung bilden.

Der Fingerprint enthält keine Datenwerte. Eine nicht lesbare oder widersprüchliche Schemaauskunft macht den Export unvollständig. Änderungen an der Kanonisierung erfordern eine neue Fingerprint-Revision.

### 11.5 Outbox und SecureStore-Payloads

Outbox-Metadaten und verschlüsselte Payloads bilden eine untrennbare Konsistenzgruppe. Für jede Zeile müssen Request-ID, Owner, Haushalt, Typ, Erstellzeit, Payload-Schlüsselreferenz, Payload-Größe, Payload-Hash und Verschlüsselungsparameter vorhanden sein. Die gerätegebundene SecureStore-Kopie wird nicht exportiert; exportiert wird ausschließlich eine mit dem Backup-Schlüssel verschlüsselte portable Payload.

Fehlt eine Payload, stimmt ihr Hash nicht oder passt sie nicht zu Request-ID/Owner/Haushalt, ist der gesamte Outboxbereich unvollständig. Nach Wiederherstellung werden neue lokale Geräteschlüssel erzeugt; alte Geräte-Secrets werden nicht importiert. Die wiederhergestellten Request-IDs bleiben für Idempotenz erhalten.

### 11.6 Backend-Daten und Geheimnisse

Gesichert werden dürfen fachliche Daten, Haushaltszuordnungen, Rollen, Buchungsversionen, Freigaben, Konfliktstatus, Idempotenzschlüssel und nicht geheime Provenienzreferenzen. Ausgeschlossen bleiben Passwort-Hashes, Session-Token, Invite-Token, private Schlüssel, KDF-Geheimnisse, laufende Access-/Refresh-Token und Infrastruktur-Secrets.

Backend- und lokale Backups bleiben getrennte Quellenklassen. Eine lokale Wiederherstellung erzeugt keine neue Backend-Sitzung und reaktiviert keine alten Tokens.

### 11.7 Historische v3-Backups

v3 wird read-only erkannt. Enthält es nur data, archive und optional photos, wird die Vorschau als v3-partial markiert, wenn Dokumente, Outbox, Konflikte oder erwartete Quelleninventare fehlen. Ein v3-Backup darf nur nach vollständiger Vorschau in einen neuen v4-Container überführt werden. Es darf keinen lokalen Zielbestand automatisch überschreiben.

### 11.8 Negative Sicherheits- und Abnahmetests

Die spätere Implementierung muss mindestens abweisen und unverändert lassen:

- falsches Passwort, falscher Recovery-Key und falscher GCM-Tag;
- manipulierte AAD, Manifest- oder Schemafingerprints;
- unbekannte Format-/KDF-/Cipher-Version;
- fehlende, doppelte, zu große oder falsch gehashte Dateien;
- Traversalpfade, absolute Pfade und Symlink-/Root-Verletzungen;
- beschädigte SQLite-Serialisierung, unbekannte Spalten und ungültige NULL-/BLOB-Darstellung;
- fehlende SecureStore-Payload, Payload-Hashabweichung oder falsche Outbox-Zuordnung;
- fehlende Konflikt-/Idempotenzdaten;
- fremde User-/Haushaltsreferenzen;
- leeren oder unvollständigen Cloudbestand als Restoreziel;
- Unterbrechung nach jedem einzelnen Store-Schreibschritt und nicht mögliches Rollback.

Alle Negativtests müssen nachweisen, dass vor dem ersten produktiven Schreiben kein Zielstore verändert wurde. Recovery nach einer Unterbrechung darf nur mit offenem Journal und vollständigen Snapshots fortgesetzt oder zurückgesetzt werden.

### 11.9 Offene Risiken

- Konkrete geprüfte Argon2id-Bibliothek für Browser und Expo ist noch nicht ausgewählt.
- Browser-Schlüsselablage bleibt von der Web-Sicherheitsumgebung abhängig; XSS-Schutz ist Voraussetzung.
- Native SecureStore-Limits und Biometrie-/Neuinstallationsverhalten benötigen echte Geräteabnahme.
- Kanonische SQLite-Serialisierung und Fingerprint müssen vor Implementierung gegen reale synthetische Daten mit BLOBs und NULLs testweise spezifiziert werden.
- Verschlüsselung, Export und Import sind weiterhin **nicht implementiert**.


## 12. Phase 1.4c – Schlüsselableitung und Größenkonzept 2026-11-23

### 12.1 Bibliotheksprüfung

Geprüfte Kandidaten:

1. **argon2id (openpgpjs / npm)**: Browser-/Node-WASM, bundlerabhängig; die Paketveröffentlichung ist nicht als Expo-/Hermes-/iOS-/Android-Lösung verifiziert. Für den aktuellen Expo-SDK-54-Stand daher nicht freigegeben.
2. **argon2-rn / mayavolt/argon2-rn**: native iOS-/Android-Wrapper, dokumentiert für React Native 0.71.8. Die bestehende App verwendet Expo SDK 54 und React Native 0.81.5; direkte Kompatibilität, Wartung und Expo-Prebuild sind nicht nachgewiesen.
3. **@sonnetstationsolutions/expo-argon2**: dokumentierte Unterstützung ab Expo SDK 56 / React Native 0.85. Die App ist auf Expo SDK 54; kein Upgrade und keine Installation sind für dieses Arbeitspaket zulässig.
4. **react-native-quick-crypto**: native Crypto-Polyfill mit zusätzlicher Prebuild-/Native-Konfiguration; keine bereits geprüfte Argon2id-Integration im Projekt.

Ergebnis: **Argon2id bleibt BLOCKED**. Es wird keine Eigenimplementierung, kein WASM-Bundle und kein Paketwechsel ohne separate Freigabe, Dependency-Prüfung und reale iOS-/Android-Abnahme vorgenommen. Die RFC- und OWASP-Empfehlungen bestätigen Argon2id als Zielverfahren; sie ersetzen jedoch keine geprüfte Laufzeitintegration.

### 12.2 PBKDF2-Kompatibilitätsprofil

PBKDF2-HMAC-SHA-256 wird nur als expliziter, versionierter Fallback für Plattformen zugelassen, auf denen Argon2id nachweislich nicht verfügbar ist. Es ist keine stillschweigende Herabstufung.

Verbindliches Profil:

- `kdf_id: pbkdf2-hmac-sha256-v1`
- zufälliges Salt: mindestens 16 Byte, empfohlen 32 Byte
- 600.000 Iterationen als Mindestwert des Profils
- Ausgabe: 32 Byte für AES-256
- Parameter im verschlüsselten Container und in AAD authentifizieren
- harte Grenzen: Iterationen mindestens 600.000 und höchstens 2.000.000; Salt 16–64 Byte; Passwort-Eingabe maximal 1 MiB UTF-8
- untrusted Parameter außerhalb dieser Grenzen werden vor KDF-Ausführung abgewiesen
- Implementierung ausschließlich über etablierte WebCrypto-/native APIs; keine eigene PBKDF2-Schleife
- Profilwechsel erzeugt `pbkdf2-hmac-sha256-v2`; alte Profile werden nicht still verändert

Die 600.000-Iterationsempfehlung folgt der aktuellen OWASP-Leitlinie für PBKDF2-HMAC-SHA-256. [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) Der WebCrypto-Vertrag verlangt einen zufälligen Salt und eine bewusst kostenintensive Iterationszahl. [MDN PBKDF2](https://developer.mozilla.org/en-US/docs/Web/API/Pbkdf2Params)

Der Fallback darf erst implementiert werden, wenn pro Zielplattform ein Laufzeit-Benchmark, ein Abbruch-/Timeoutkonzept und eine Review der Gerätespeichergrenzen vorliegen.

### 12.3 Entschlüsselung auf einem neuen Gerät

1. Das Backup enthält keine SecureStore-Geräteschlüssel.
2. Der Nutzer übergibt Passwort oder separat verwahrten Recovery-Key über einen flüchtigen Eingabepfad.
3. KDF-Profil, Salt und Parameter werden gelesen, gegen die harten Grenzen geprüft und daraus ein temporärer AES-Schlüssel abgeleitet.
4. GCM-AAD und Tag werden vor jeder Datenverarbeitung geprüft.
5. Erst nach erfolgreicher vollständiger Authentifizierung wird der Inhalt in einen isolierten Stagingbereich entschlüsselt.
6. Nach manueller/technischer Abnahme erzeugt das neue Gerät einen eigenen Geräteschlüssel in SecureStore und verwirft den temporären Entschlüsselungsschlüssel.
7. Passwort, Recovery-Key, temporärer Schlüssel und Klartextpuffer werden nicht persistiert oder protokolliert.

Passwortverlust bleibt endgültig: Ohne Passwort oder Recovery-Key kein Restore. SecureStore-Schlüssel des alten Geräts werden weder exportiert noch importiert.

### 12.4 Chunk-Konzept für große Backups

Das bestehende 64-MiB-Limit bleibt für den Einzelcontainer erhalten. Größere Backups werden später als **manifestgebundene, unabhängig authentifizierte Chunks** verarbeitet:

- maximal 8 MiB Klartext pro Chunk;
- maximal 512 Chunks und maximal 4 GiB Gesamt-Klartext pro Backupprofil;
- jeder Chunk erhält eine eigene zufällige 96-Bit-GCM-Nonce;
- keine Nonce darf innerhalb eines Backupschlüssels wiederverwendet werden;
- Chunk-AAD enthält Container-ID, Quellenklasse, Manifest-Hash, Chunk-Index, Gesamtanzahl, Klartextgröße und Chunk-Hash;
- das äußere Manifest enthält die geordnete Chunkliste, Größen, Hashes und Gesamtgröße;
- der Manifest-Hash wird in der äußeren AAD gebunden;
- Chunk-Reihenfolge wird nicht aus Dateinamen vertraut, sondern aus dem authentifizierten Index bestimmt;
- fehlende, doppelte, vertauschte oder zusätzliche Chunks machen das gesamte Backup ungültig;
- Größen- und Zählergrenzen werden vor Speicherallokation geprüft;
- unvollständige oder nicht authentifizierte Chunks werden verworfen und niemals in lokale Zielstores übernommen.

Das bestehende AAD-/Manifestmodell reicht dafür nur nach Erweiterung: Die aktuelle Bindung von Quellenklasse, Export-ID und Manifest-Hash erkennt zwar nachträgliche Manipulation des äußeren Manifests, aber noch nicht allein die Vollständigkeit einer Chunkmenge. Deshalb müssen Chunkindex, Gesamtanzahl, Gesamtgröße und geordnete Chunk-Hashes in die authentifizierte Manifeststruktur aufgenommen werden.

### 12.5 Negativtests und Abnahmekriterien

Vor einer Implementierungsfreigabe müssen synthetische Tests abweisen:

- Argon2id-/PBKDF2-KDF-IDs, die nicht freigegeben sind;
- Iterationen unter 600.000, über 2.000.000 oder nicht-ganzzahlig;
- Salt unter 16 oder über 64 Byte;
- überlange Passwörter und übergroße Klartext-/Chunkgrößen;
- falsche KDF-Parameter, falsches Passwort und falscher Recovery-Key;
- manipulierte AAD, Container-ID, Quellenklasse oder Manifest-Hash;
- falsche, doppelte, fehlende, vertauschte oder zusätzliche Chunkindizes;
- Chunk-Hash-/Größenabweichungen und Nonce-Wiederverwendung;
- Gesamtgrößen- und Chunkanzahlüberschreitungen;
- Abbruch vor, während und nach jedem Chunk;
- fehlenden Speicherplatz im Staging;
- jeden Fehler ohne Änderung bestehender Zielstores.

Abnahme setzt zusätzlich voraus:

- geprüfte Argon2id-Lösung oder ausdrücklich freigegebener PBKDF2-Fallback;
- Browser-, Expo-, iOS- und Android-Benchmarks;
- Prüfung der Schlüssel-/Pufferbereinigung;
- echte Geräteprüfung für SecureStore und Wiederherstellung auf einem zweiten Gerät;
- vollständige Chunk-Recovery mit offenem Journal.

### 12.6 Offene Risiken

- Argon2id bleibt wegen fehlender verifizierter Expo-SDK-54-Integration blockiert.
- PBKDF2 ist speicherärmer und damit gegenüber Argon2id ein schwächerer Fallback.
- Browser- und Expo-Speicherlimits für große entschlüsselte Puffer sind noch nicht auf echten Geräten gemessen.
- Chunking erhöht Journal-, Speicher- und Rollbackkomplexität.
- Diese Änderung ist ausschließlich Spezifikation: keine neue KDF-, Chunk- oder Exportimplementierung.


## Phase 1.4g – Inkrementelle SHA-256-Prüfung 2026-11-23

### Befund im bestehenden Code

`public-demo/backup-v4-binary-manifest.js` verwendet derzeit `crypto.subtle.digest('SHA-256', buffer)`. Dafür wird je Foto oder Dokument der vollständige `arrayBuffer()` geladen. Die Blob-Slice-Lesepfade aus Phase 1.4f werden vom Binary-Manifest noch nicht verwendet. Auch der Browser-Exportkern hält für die JSON-Nutzlast vollständige Daten im Speicher.

### Bibliotheksprüfung

- **WebCrypto `subtle.digest()`**: bereits vorhanden, etabliert und browserkompatibel, aber keine inkrementelle Update-API.
- **`@noble/hashes` 2.4.0**: geeigneter Kandidat für `sha256.create().update(chunk).digest()`; MIT-Lizenz, laut Projektdokumentation auditiert, geringe Abhängigkeiten und Browser-/React-Native-Unterstützung. React-Native kann eine `getRandomValues`-Polyfill-Anforderung haben. Die Dependency ist nicht installiert und ihre Expo-SDK-54-Kompatibilität ist im Projekt nicht verifiziert.
- **`hash-wasm` 4.13.0**: bietet `createSHA256()`, Browser-WASM und MIT-Lizenz. Die zusätzliche WASM-/Bundler-/Hermes-Komplexität und die fehlende Expo-SDK-54-Abnahme sprechen gegen eine ungeprüfte Aufnahme.

### Entscheidung

Die Implementierung wird an dieser Stelle **BLOCKED**. Es wird keine eigene SHA-256-Implementierung und keine ungeprüfte Dependency hinzugefügt. Empfohlener nächster Schritt nach separater Freigabe:

1. `@noble/hashes` 2.4.0 isoliert in einer Testumgebung installieren;
2. Lizenz, Lockfile, Provenienz und Paketdiff prüfen;
3. Browser-/Expo-Bundle- und Hermes-Kompatibilität testen;
4. gegen bestehende WebCrypto-SHA-256-Testvektoren bytegenau vergleichen;
5. erst danach den Binary-Manifest-Pfad auf inkrementelle Updates umstellen.

### Speicherbefund

Ohne diese Dependency bleibt die bestehende Datei-Hashbildung vollständig puffert. Der Blob-Slice-Adapter selbst benötigt nur den aktuellen Slice und temporäre Readerdaten; die gesamte Exportpipeline ist dadurch jedoch nicht streamingfähig. Es wird kein konstanter Gesamtspeicherbedarf behauptet.

### Abnahmekriterien für die spätere Umsetzung

- identische SHA-256-Werte für kleine, große und Chunkgrenzdateien;
- keine vollständige Datei-ArrayBuffer-Allokation nur zur Hashbildung;
- Abbruch, Lesefehler und Byteänderung fail-closed;
- Hashbildung aus derselben konsistenten Dateiquelle wie die spätere Verschlüsselung;
- keine Änderung der bestehenden Hashsemantik oder des Backupformats;
- Browser-/Expo-/Hermes-Testnachweise und Dependency-Provenienz;
- vollständige Regression ohne v3-Änderung.

In diesem Arbeitspaket wurden keine Codeänderungen, Dependency-Installationen oder Tests vorgenommen. Argon2id bleibt BLOCKED.
