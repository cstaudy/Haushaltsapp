# Neon Cloud Storage – isolierter Entwicklungsstand V1

Stand 25.11.2026. Ausgangscommit `f4953589e959b414fe0d32bc8e6b26265790a3f0`, GitHub-Branch `integration/complete-haushaltsapp-consolidation`, PR #43 (Draft). Diese neuen Dateien sind **noch nicht** in GitHub oder im lokalen Checkout integriert. Keine vorhandene Datei muss ersetzt werden.

## Infrastruktur

- Neon-Projekt: `haushaltsapp` (`green-rice-05247782`), Frankfurt, PostgreSQL 18, Datenbank `haushaltsapp`.
- Testbranch: `dev-cloud-storage` (`br-quiet-base-bgggo9zw`). S3-kompatibler Endpoint: `https://br-quiet-base-bgggo9zw.storage.c-9.eu-central-1.aws.neon.tech`, Region `eu-central-1`, path-style.
- Drei private Buckets: `haushaltsapp-backups`, `haushaltsapp-receipts`, `haushaltsapp-documents` (auf dem Testbranch sichtbar). Keine Dateien übertragen.
- Neon-Branch `main` bleibt ohne Anwendungstabellen. CFS-Zockt-Projekte nicht geändert. Kein Upgrade.
- `001-metadata.sql` bildet den eingerichteten Endzustand ab, einschließlich der verschärften Berechtigungen. **Bereits auf dem Testbranch angewandt; nicht nochmals blind ausführen.** SQL für einen späteren reproduzierbaren Migrationslauf auf einem frischen Testbranch prüfen. Kein produktiver Migrationslauf ohne Freigabe.

## Sicherheitsgrenze

Der vorhandene Backend-Server verwendet SQLite und serverseitig validierte Bearer-Sitzungen. Er bleibt unverändert. `boundary.cjs` ist ein deaktivierter, isolierter PostgreSQL-Metadatenadapter mit injiziertem Pool und injizierter serverseitiger Authentifizierung. Kein HTTP-Endpunkt, kein S3-Signer, keine Verbindung zu Neon im Modul, keine Zugangsdaten. Die Methode `findVerifiedLocator` ist ausschließlich für intern autorisierte Backend-Aufrufe gedacht, niemals für direkte Client-Anbindung. Sie liefert nur einen Metadaten-Locator, keinen Download und keinen Integritätsnachweis für tatsächliche Bytes.

Die Rolle `haushaltsapp_cloud_runtime` ist NOLOGIN und NOBYPASSRLS. Sie kann nur eigene Metadaten lesen und pending-Dateien bzw. pending-Backup-Sets registrieren. Kein UPDATE, DELETE, kein Schreiben von Backup-Parts, kein Setzen von verified/complete. PostgreSQL RLS ist für die drei Datentabellen aktiviert und erzwungen. Identität wird transaktionslokal mit einem parameterisierten Aufruf gesetzt. Ein Client darf weder Datenbankzugang noch freie SQL-Ausführung noch Kontrolle über diese Identität erhalten. Der Owner kann die Rolle für isolierte Tests annehmen; für den echten Dienst ist eine separate minimal berechtigte Login-Rolle erforderlich, **nicht** der Owner. TLS mit Zertifikatsprüfung und Secrets ausschließlich in der Backend-Umgebung vorsehen.

V1 ist absichtlich **benutzerprivat**, nicht gemeinschaftlich. Kein Haushalt-Mitgliedschaftsmodell wird dupliziert; keine Übernahme von SQLite-Identitäten oder Finanzdaten. Haushaltsfreigaben, Rechteentzug, Sync-Versionierung, Konflikte und Konten/Buchungen/Budgets müssen gegen die existierenden Verträge separat implementiert und getestet werden. Ein privates Backup darf keine fremden privaten Daten enthalten.

## Testnachweise

- Live Neon: DDL erfolgreich; RLS/Force-RLS aktiv. Synthetischer SQL-Test mit zwei Benutzer-IDs: eigener Eintrag lesbar, falscher Besitzer nicht les-/schreibbar, fremde Referenzen abgewiesen, Request-ID eindeutig, ohne Identität keine Sichtbarkeit. Testdaten durch Subtransaktionsrollback verworfen.
- Nach Berechtigungsverschärfung: Live SQL-Test `002-security-test.sql` inhaltlich ausgeführt: pending-Anlage erlaubt, verified beim Insert/Update verweigert, fremde Daten verweigert; PASS, Testdaten zurückgerollt. Keine Login-, Lösch- oder Uploadberechtigung eingerichtet.
- Node 22.16.0: `node --test backend/cloud-storage/boundary.test.cjs` – 10/10 PASS, Exit 0; Pool ist simuliert. Keine echten PostgreSQL-Treiberintegrationstests für das JS-Modul, keine echten Storage-/Restore-Tests, keine App-Gesamtsuite ausgeführt.

## Nächste Schritte (nicht aktiviert)

1. In vorhandenen Checkout übernehmen, Änderungen von Codex zuerst erhalten. Tests lokal wiederholen. Kein automatischer Push, kein main-Merge, keine Actions, kein Deploy.
2. Geprüften PostgreSQL-Treiber und separate Backend-Login-Rolle im Testbranch konfigurieren; TLS prüfen. `CLOUD_STORAGE_EXPERIMENTAL` nur in isoliertem Test aktivieren. Konfigurations- und Authentifizierungsadapter an bestehenden `auth(req)` anbinden; produktiver Default aus. Keine Secrets in Git, Logs, App oder Chat.
3. S3-Zugriff ausschließlich vom Backend, eng begrenzte Bucket-Berechtigungen und Testbranch-Endpunkt. Upload in neue, nicht wiederverwendbare Staging-Objekte; keine öffentlich lesbaren URLs. Serverseitig Bytezahl und SHA-256 über gespeicherte verschlüsselte Bytes prüfen. Keine bloße Übernahme clientseitiger Hash-Angaben oder ETags als Integritätsnachweis. Verifizierte Objekte müssen gegen späteres Überschreiben geschützt sein. Keine finalen Download-Links, solange diese Bedingungen fehlen.
4. Backup-Part-Protokoll: Eigentümer/Backup-Bindung, Indexbereich und eindeutige Indizes, erwartete Anzahl und Gesamtlänge, Manifest, Version, sichere Verschlüsselung und Authentifizierung. Nur ein separat eingeschränkter Verifikationsdienst darf atomar `verified`/`complete` setzen. Datenbankstatus allein beweist keine Integrität. Unvollständige Uploads und fehlende Teile dürfen nicht freigegeben werden. Keine Löschautomatik. Retention/Quota separat entscheiden; 4-GiB-Validierungsgrenze ist keine bestätigte Tarifkapazität.
5. Tests mit synthetischen Daten und isolierten Speicherobjekten: Upload, Byte-/Hash-Fehler, Wiederholung, konkurrierende Requests, fremde Identität, URL-Ablauf, Objektwechsel, Quota, Netzabbruch, Neustart, fehlende Teile, Rechteentzug. Vollständiger Geräte-Restore mit SQLite plus Belegbytes, zunächst Android dann iOS. Native Schlüsselverwaltung/Passwort-KDF und Restore-Authentifizierung gesondert abnehmen.
6. Erst danach gemeinsame Haushalte und Finanz-Sync nach bestehendem Masterplan, Produktivmigration und Release getrennt freigeben. Automatische Cloud-Backups sind nicht aktiv. Neon-PITR ist keine vollständige App-Sicherung.
