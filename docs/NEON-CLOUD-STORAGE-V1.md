# Neon Cloud Storage V1 – isolierter Entwicklungsstand

Stand 25.11.2026. Ausgangscommit: `f4953589e959b414fe0d32bc8e6b26265790a3f0` auf `integration/complete-haushaltsapp-consolidation`.

## Übernommener Paketumfang

Das Paket `haushaltsapp-cloud-v1` wurde als Prüfkopie erhalten und ohne Überschreiben bestehender Dateien in die Projektstruktur übernommen:

- `backend/cloud-storage/001-metadata.sql` – DDL für das bereits auf dem Neon-Testbranch angewandte Schema.
- `backend/cloud-storage/002-security-test.sql` – synthetischer SQL-Sicherheitsnachweis mit Rollback.
- `backend/cloud-storage/boundary.cjs` – deaktivierter, isolierter Metadatenadapter.
- `backend/cloud-storage/boundary.test.cjs` – 10 Tests mit simuliertem Pool.
- `docs/NEON-CLOUD-STORAGE-V1.md` – diese Projektkopie der Paketdokumentation.

Die unveränderte Prüfkopie liegt weiterhin unter `haushaltsapp-cloud-v1/`. Die Migration wurde nicht erneut ausgeführt.

## Isolierte Infrastruktur

- Neon-Projekt: `haushaltsapp` (`green-rice-05247782`), Region Frankfurt.
- Testbranch: `dev-cloud-storage` (`br-quiet-base-bgggo9zw`), Schema `cloud_storage`.
- Private Buckets: `haushaltsapp-backups`, `haushaltsapp-receipts`, `haushaltsapp-documents`.
- Es wurden keine Dateien, Finanzdaten oder Zugangsdaten übertragen.
- `main`, CFS-Zockt, Deployments, GitHub Actions und kostenpflichtige Dienste blieben unberührt.

## Sicherheitsgrenze und Adapterprüfung

Der bestehende Backend-Server bleibt SQLite-basiert und unverändert. Der Adapter:

- ist standardmäßig deaktiviert und hat keine HTTP-Routen, Uploads, S3-Signer, Downloads oder Restore-Funktionen;
- akzeptiert die Identität nur aus einer injizierten serverseitigen `authenticate(request)`-Funktion, niemals aus dem Request-Body;
- setzt die geprüfte Identität transaktionslokal per parameterisiertem `set_config` und verwendet `SET LOCAL ROLE`;
- nutzt ausschließlich parametrisierte PostgreSQL-Abfragen und gibt keine Storage-Credentials zurück;
- bindet alle Metadatenabfragen an `owner_id`, Status, Bucket, Objektpfad und SHA-256-Format;
- behandelt Backup-Anlage idempotent und weist abweichende Wiederverwendung eines Request-Schlüssels zurück;
- verwirft eine DB-Verbindung, wenn ein Rollback fehlschlägt.

Die SQL-Rolle ist `NOLOGIN`, `NOINHERIT`, `NOBYPASSRLS`; die drei Tabellen verwenden aktiviertes und erzwungenes RLS. Der Runtime-Dienst benötigt später eine separate minimal berechtigte Login-Rolle, nicht den Datenbank-Owner. Die Tabellen erlauben in V1 nur die Registrierung von `pending`-Metadaten. Das Setzen von `verified`/`complete`, Backup-Part-Schreiben, tatsächliche S3-Operationen und Byteverifikation sind bewusst noch nicht implementiert.

## Verschlüsselte Backups, Belege und Dokumente

V1 speichert nur Verweise und Integritätsmetadaten in PostgreSQL. Uploads müssen später ausschließlich vom Backend gegen private, branchgebundene Buckets erfolgen. Vor einer Freigabe sind zusätzlich erforderlich:

1. TLS mit Zertifikatsprüfung und getrennte Testbranch-Secrets ausschließlich in der Backend-Umgebung.
2. Nicht wiederverwendbare Staging-Objekte mit serverseitiger Bytezahl- und SHA-256-Prüfung über die tatsächlich gespeicherten verschlüsselten Bytes.
3. Atomare, separat privilegierte Verifikation von Parts, Manifest, Nonce/AAD-Bindung und `verified`/`complete`.
4. Keine öffentlichen URLs; Abruf nur nach erneuter Eigentümer-, Status-, Größen- und Hashprüfung über kurzlebige serverseitige Berechtigungen.
5. Tests für Abbruch, Wiederholung, Konkurrenz, fremde Identität, Objektwechsel, Quota, fehlende Parts, Neustart und Rechteentzug.

Automatische Cloud-Backups, produktive Downloads, Restore und gemeinsame Haushaltsfreigaben sind nicht aktiviert.

## Nachweise und offene Punkte

- Adaptertests: 10/10 PASS, synthetischer Pool, Exit 0.
- SQL-Sicherheitsnachweis: laut bereitgestelltem Paket auf `dev-cloud-storage` ausgeführt, Testdaten zurückgerollt; nicht erneut ausgeführt.
- Backend-Regressionssuite: separat erneut ausgeführt; siehe Übergabebericht für Ergebnis und bestehende Fehler.
- Echte PostgreSQL-Treiber-, S3-, Upload-, Restore-, Geräte- und Produktivtests: BLOCKED/NOT RUN, da das Paket diese Integration absichtlich noch nicht enthält.

Nächster sicherer Schritt ist ein isolierter PostgreSQL-Treiber- und S3-Testadapter mit ausschließlich Testbranch-Konfiguration. Erst nach dessen Prüfung darf die bestehende Authentifizierung angebunden werden; keine Aktivierung im Default und keine Produktivmigration.

## Zwischenstand nach Regression – 25.11.2026

`pg@8.16.3` ist als exakte Backend-Abhängigkeit gelockt. `backend/cloud-storage/postgres.cjs` erzwingt für entfernte Ziele TLS mit Zertifikatsprüfung und ignoriert URL-seitige SSL-Deaktivierungsparameter. Die Konstruktion ist nur mit `CLOUD_STORAGE_EXPERIMENTAL=1`, `CLOUD_STORAGE_BRANCH=dev-cloud-storage` und einer geschützten `DATABASE_URL` möglich; Produktionsumgebungen werden abgewiesen.

Der lokale Adapter `encrypted-storage.cjs` und seine Tests sind bewusst vom Neon-Netzwerk getrennt. Er prüft AES-256-GCM, authentifizierte Identität, eindeutige Objektpfade, Größen-/SHA-256-Gleichheit der tatsächlich gespeicherten Bytes, Duplikate, Unterbrechungen, vollständige Backup-Manifeste, autorisierte Downloads und Restore-Vorbereitung. Er löscht keine Objekte und erzeugt keine öffentlichen URLs.

Nachweis: **22/22 PASS** Cloud-Adaptertests, **49/49 PASS** gesamtes Backend, **595/595 PASS** vollständiger 69-Dateien-Regressionstest. Ein echter Neon-PostgreSQL-Handshake und Object-Storage-Upload bleiben **BLOCKED/NOT_RUN**, weil keine geschützten Zugangsdaten/Umgebungsvariablen im Checkout vorliegen und die Upload-Ausführung separat freigegeben werden muss. Für die spätere Ausführung dürfen keine Werte in Git oder Protokolle gelangen; nur die Variablennamen sind in der Übergabe dokumentiert.

## Commit- und Testvorbereitung – 25.11.2026

`.env.example` enthält nur Platzhalter; echte `.env`-Dateien werden durch `.gitignore` ausgeschlossen. `runtime-role.sql.example` beschreibt eine separate Backend-Login-Rolle ohne Owner-/Superuser-Rechte und ohne Passwortwert. Die bestehende `haushaltsapp_cloud_runtime`-Rolle bleibt `NOLOGIN` und RLS-gebunden.

Der vollständige Testablauf liegt unter `scripts/neon-cloud-storage-backup-test.cjs`. Er ist standardmäßig `NOT_RUN` und verlangt zusätzlich zu den geschützten Neon-Variablen zwei explizite Freigabeschalter. Er erzeugt ausschließlich synthetische Finanzdaten, Belege und Dokumente, verschlüsselt vor Übertragung mit AES-GCM, nutzt private Buckets und `IfNoneMatch`, liest die gespeicherten Bytes zurück, prüft SHA-256, verifiziert Vollständigkeit, lädt autorisiert herunter, entschlüsselt bytegenau und prüft negative Fälle für Manipulation, unvollständige Backups, falsche Schlüssel und fremde Identitäten. Es gibt keine automatische Löschung.

Die aktuelle Checkout-Prüfung bestätigt **109/109 PASS** für die IndexedDB-Sicherheitskorrektur, **595/595 PASS** Gesamtregression, **53/53 PASS** Backend und **0 npm-Audit-Schwachstellen**. Der echte Neon-Lauf bleibt bis zur geschützten Variablenversorgung blockiert; die vorhandene Migration wird nicht erneut ausgeführt.

## Freigegebene Testbranch-Anbindung – 25.11.2026

Der offizielle S3-Client `@aws-sdk/client-s3@3.1177.0` ist exakt gepinnt; Installation und Audit meldeten **0 vulnerabilities**. Der reale schreibfreie PostgreSQL-TLS-Handschlag gegen `ep-bitter-tooth-bgyfmw8z.c-9.eu-central-1.aws.neon.tech` endete mit `TLS_PASS_AUTH_REJECTED`: Zertifikats- und Hostnamenprüfung wurden nicht beanstandet, nur das absichtlich verwendete Platzhalterpasswort wurde abgewiesen.

Die Neon-Rolle `haushaltsapp_cloud_backend` wurde read-only geprüft: `LOGIN=true`, `SUPERUSER=false`, `CREATEDB=false`, `CREATEROLE=false`, `INHERIT=false`, `BYPASSRLS=false`, Mitglied ausschließlich von `haushaltsapp_cloud_runtime`. Es wurde kein Passwort abgerufen oder ausgegeben.

`persistent.cjs` ersetzt im freigegebenen Testpfad die flüchtige Metadatenverwaltung durch branchgebundene PostgreSQL-Transaktionen mit `SET LOCAL ROLE`, transaktionslokaler Actor-ID, RLS und parametrisierten Abfragen. Ein Capability-Preflight erkennt fehlende `UPDATE`-/`backup_parts INSERT`-Rechte und blockiert ohne Owner-Fallback. Der vollständige Test liegt unter `scripts/neon-cloud-storage-backup-test.cjs`.

Status des echten Uploads: **BLOCKED/NOT_RUN**, da `DATABASE_URL`, Storage-Key-ID und Storage-Secret nicht geschützt lokal vorliegen. Sicher einzurichten sind `DATABASE_URL`, optional `DATABASE_SSL_CA`, `DATABASE_SSL=true`, `DB_POOL_MAX`, `CLOUD_STORAGE_EXPERIMENTAL=1`, `CLOUD_STORAGE_BRANCH=dev-cloud-storage`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3` und `AWS_REGION`. Werte gehören ausschließlich in den Prozess-/Secret-Store, nicht in Git oder Chat.

Der echte Testbranch meldet aktuell für `haushaltsapp_cloud_runtime`: `file_update=false`, `backup_update=false`, `parts_insert=false`. Die minimalen testbranchgebundenen GRANTs sind ausschließlich als nicht ausgeführte Vorlage in `backend/cloud-storage/runtime-verification-grants.sql.example` dokumentiert. Ohne diese explizite Freigabe endet der Ablauf vor jedem Upload mit `BLOCKED`.
## Korrekturpruefung - 25.11.2026

- `persistent.cjs` prueft jetzt INSERT-Spalten mit `has_column_privilege` und atomare Statusfunktionen mit `has_function_privilege`; direkte Status-UPDATE-Rechte werden nicht verlangt.
- Die kontrollierte `SECURITY DEFINER`-Vorlage `runtime-verification-functions.sql.example` ist nicht ausgefuehrt und begrenzt die Statusuebergaenge auf Actor, Pending-Zustand, Manifest und Vollstaendigkeit.
- Der Test verwendet `prepareBackup`, loest den S3-Client aus `backend/node_modules` auf, bindet alle Neon-Ziele exakt und verwendet eindeutige Run-IDs. Die verschluesselte Nutzlast enthaelt vollstaendige synthetische Finanz-, Beleg- und Dokumentbytes.
- Nach Pool-Schluss und Adapter-Neuinitialisierung wird der Restore mit verschluesseltem Schluesselenvelope und bytegenauem Vergleich geprueft. Manipulation, falscher Schluessel und fremde Identitaet bleiben Negativfaelle.
- Aktueller Nachweis: **598/598 PASS** Gesamtregression (70 Dateien), **56/56 PASS** Backend, **29/29 PASS** Cloud-Adapter und **15/15 PASS** gezielte Korrekturtests. Echter Upload: **BLOCKED/NOT_RUN**, solange geschuetzte Zugangsdaten und Runtime-Verifikationsrechte fehlen. Keine Migration erneut ausgefuehrt.

## Abschluss mit Neon CLI – 26.11.2026

Die offizielle Neon CLI 9.10.0 wurde per Browser-OAuth authentifiziert und im Windows-Keyring gespeichert. Das lokale Provisionierungsskript setzt das Passwort der bestehenden `haushaltsapp_cloud_backend`-Rolle zurück und verwendet ein vorhandenes gültiges Storage-Credential. Für S3 wird korrekt `token_id` als Access Key ID verwendet; `api_token` wird nicht als S3-Schlüssel eingesetzt.

Der echte synthetische Cloud-Lauf ist **PASS**: direkter Neon-Host, TLS mit Zertifikats- und Hostnamenprüfung, vier private Objekte, verschlüsselte Uploads, Download, SHA-256-/Byteprüfung, Entschlüsselung, Restore sowie Negativfälle für Manipulation, falschen Schlüssel und fremde Identität. Exit-Code `0`; keine automatische Löschung.

Die vollständige Regression beträgt **598/598 PASS** in 70 Testdateien. Die frühere Zahl **586/586** umfasste nur 67 CommonJS-Testdateien; drei zusätzliche ESM-Dateien liefern 12 weitere PASS-Tests.

## Abschluss der Cloud-Testintegration und Vorbereitung der App-Funktionen - 26.11.2026

- Die gehärtete SQL-Funktion `cloud_storage.complete_backup` prüft jetzt Actor, Pending-Zustand, Manifest-Hash, erwartete Part-Anzahl, Part-Lücken, Part-Status und die SQL-seitige Byte-Gesamtsumme. Erfolgreiche Parts werden atomar auf `verified` gesetzt, bevor das Backup auf `complete` wechselt.
- Das zuvor inkonsistente synthetische Backup wurde ohne Löschung repariert: `complete`, zwei Parts, `pending_parts=0`, `verified_parts=2` und die gespeicherte Byte-Summe stimmen überein. Unvollständige Negativtest-Objekte bleiben erhalten.
- Der erste echte verschlüsselte Test ist unabhängig bestätigt: vier private Objekte, 581 Bytes insgesamt, Upload, Download, SHA-256, Entschlüsselung, Integrität, Restore und Benutzertrennung PASS; keine automatische Löschung.
- `backend/cloud-storage/cloud-backup-feature.cjs` bereitet hinter `CLOUD_BACKUP_FEATURE_ENABLED=0` den Snapshot-Vertrag für Finanzdaten, Konten, Buchungen, Kategorien, Sparziele, Haushalte, Belege, Dokumente, Einstellungen, Outbox und Konflikte vor. Enthalten sind Fortschritt, Unterbrechungsstatus, Intervall-/WLAN-Gate, Speicherverbrauch, Download sowie Restore-Vorschau mit erneuter Integritätsprüfung und ausdrücklicher Bestätigung.
- `public-demo/backup-v4-key-recovery.js` definiert eine geräteunabhängige PBKDF2-SHA-256/AES-256-GCM-Wiederherstellungshülle. Windows Credential Manager bleibt Entwicklungswerkzeug und ist für die mobile Wiederherstellung nicht erforderlich.
- Mobile Builds bleiben mit `EXPO_PUBLIC_CLOUD_BACKUP_FEATURE_ENABLED=0` deaktiviert. Reale Android-/iOS-Geräteabnahme und produktive UI-Aktivierung sind NOT_RUN.
- Das vorhandene branchgebundene Storage-Credential wird durch das Startskript nur verwendet, wenn es noch gültig ist; bei fehlendem gültigem Credential wird sicher abgebrochen, statt automatisch weitere Schlüssel anzulegen. Erneuerung bleibt ein bewusster CLI-Schritt.
- Lokale Regression: **877/877 PASS**, Exit-Code 0. Keine produktive Aktivierung, Migration, Löschung, Deployment, Push oder Merge.

## Folgephase: plattformübergreifende Cloud-Backup-Integration - 26.11.2026

- Die SQL-Seite berechnet den Manifest-Hash jetzt unabhängig aus den registrierten Parts (`part_index`, gespeicherte Bytegröße und gespeicherter SHA-256) mit PostgreSQL-18-`sha256(bytea)`. Der Abschluss sperrt die Backup-Zeile gegen konkurrierende Abschlüsse.
- Immutability-Trigger verhindern Änderungen an vollständigen Backups, zugehörigen Parts und verifizierten Backup-Objekten.
- Der Snapshot-Vertrag umfasst nun Finanzdaten, Konten, Buchungen, Kategorien, Budgets, Sparziele, wiederkehrende Buchungen, Haushalte, Belege, Dokumente, Einstellungen, Outbox und Konflikte.
- Browser und Mobile besitzen einen nutzerfreundlichen Cloud-Sicherungsbereich mit Status, Fortschritt, Intervallen, WLAN-Gate, Speicheranzeige, Sicherungsliste, Schlüsselprüfung und Restore-Vorschau. Die UI bleibt mit den Flags `CLOUD_BACKUP_FEATURE_ENABLED=0` und `EXPO_PUBLIC_CLOUD_BACKUP_FEATURE_ENABLED=0` deaktiviert.
- Die UI verwendet keine feste Identität; Authentifizierung und Transport werden ausschließlich über injizierte Controller bereitgestellt. Unverschlüsselte Finanz-/Dokumentdaten werden vom Cloud-Kern nicht übertragen.
- Gezielte neue Prüfungen: **20/20 PASS**. Vollständige Regression: **886/886 PASS** (877 Bestand + 9 neue Tests), Exit-Code 0. Reale Android-/iOS-Gerätetests bleiben NOT_RUN, da Mobile-Abhängigkeiten/Simulatoren im Checkout nicht installiert sind.
## Folgeprüfung 26.11.2026

- **PASS:** `manifest_version` ist auf dem Testbranch eingeführt. Bestehende vollständige Backups bleiben Version 1 und werden mit `backup_manifest_sha256_legacy` geprüft; neue Backups werden mit Version 2 und kanonischem Hash angelegt. Die beiden vorhandenen Legacy-Backups bestehen die SQL-seitige Hash-Gleichheitsprüfung.
- **PASS:** `complete_backup` verwendet weiterhin `FOR UPDATE`, unabhängige Part-/Byte-Prüfung und atomare Statusübergänge. Die tabellenspezifische Triggerlogik blockiert Mutationen an `complete`/`verified`, ohne ungültige Record-Felder anzusprechen.
- **PASS:** Der neue echte Neon-Test mit aktueller SQL-Version wurde nach der Triggerkorrektur mit Exit-Code 0 abgeschlossen. Im Testbranch sind die absichtlich erzeugten vollständigen, pending und Negativfall-Objekte erhalten; keine automatische Löschung.
- **PASS:** Aktueller lokaler Nachweis: Gesamtsuite **917/917**, Backend **71/71**, Expo Doctor **18/18**, Webexport PASS. Direkter Storage-HTTP-Transport ist implementiert; Flags bleiben aus.
- **NOT_RUN:** physischer Android-Test mangels verbundenem Gerät/Emulator; iOS-Ausführung unter Windows mangels Xcode/Apple-Gerät. Kein Deployment und keine Produktivfreigabe.
