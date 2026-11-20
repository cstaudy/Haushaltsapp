# Phase 1 – Vollständigkeitsmatrix für Browser-Backups (19.11.2026)

**Basis:** Quellcode `public-demo/index.html` und `public-demo/statement-documents.js`, gelesen am 19.11.2026. Statische Prüfung, **kein** ausgeführter Test.

## Speicherinventar

| Inhalt | Speicherort | JSON v1 | JSON v3 inkl. Fotos | Restore | Befund |
| --- | --- | --- | --- | --- | --- |
| Konten, Buchungen, Fixkosten, Kategorien | `localStorage: haushaltsapp-browser-preview-v1` | Ja, als `data` | Ja, als `data` | Ja, mit Validierung | Codepfad vorhanden, Roundtrip offen |
| Weitere Datenfelder im `data`-Objekt (z. B. Transfers, variableBudgets, mode, reconciliation, changeHistory) | derselbe Key | Als Teil von `data` | Als Teil von `data` | Als Teil von `data`; Prüfung nicht für jedes Feld gleich vollständig | Feldweise Schema-/Migrationstests fehlen |
| Vorheriger Datenstand | `localStorage: haushaltsapp-browser-preview-v1-previous` | Nein | Nein | Bei Import überschrieben/neu gesetzt | Kein vollständiges Historienbackup |
| Belegarchiv-Metadaten | `localStorage: haushaltsapp-browser-preview-v1-receipt-archive` | Nein | Ja, `archive` | Bei v3 ja | Versionsabhängig |
| Zugeordnete Belegbilder | IndexedDB `haushaltsapp-demo-receipts-v1`, Store `images` | Nein | Ja, für Einträge mit `photoStored` | Bei v2/v3 ja | Bildgrenzen und Roundtrip prüfen |
| Separat archivierte Belegbilder | derselbe IndexedDB-Store | Nein | Ja, über `archive` | Bei v3 ja | Roundtrip offen |
| Nicht zugeordnete Bilder | derselbe IndexedDB-Store | Nein | Nein | Nein | Bewusstes Ausschluss-/Bereinigungskonzept erforderlich |
| Lokale CSV-/TXT-Kontoauszüge | IndexedDB `haushaltsapp-demo-statement-docs-v1`, Store `documents` | **Nein** | **Nein** | **Nein** | **Nachgewiesene Vollständigkeitslücke** |
| Statische Offline-App-Dateien | Service-Worker-Cache `haushaltsplaner-public-demo-v15` | Nein | Nein | Nicht nötig für Finanzdaten | Keine persönlichen Daten laut Code |

## Dokumentenmodul – technische Details

`statement-documents.js` speichert Datensätze mit `id`, `name`, `size`, `month`, `createdAt`, `file` (Blob/File). Zugelassene Dateinamen `.csv`/`.txt`, maximal 1 MiB pro Datei. API `StatementDocuments.save/list/get/remove/view`. Der aktuelle Backup-Export in `index.html` greift auf `StatementDocuments` beim Export **nicht** zu; der Import schreibt diese Datenbank ebenfalls **nicht**. Damit ist das aktuelle „Backup mit Fotos“ **kein vollständiges Backup aller lokal verwahrten Dokumente**.

## Konkreter nächster Implementierungsschritt

1. Backup v4 entwerfen, das `data`, Belegarchiv, Bilder **und** Dokumentdatensätze samt Dateiinhalt einschließt. Versionen 1–3 beim Import weiterhin kontrolliert behandeln.
2. Vor Export alle Referenzen/Dateien prüfen, Dateigrößen und Gesamtvolumen mit iPhone-Grenzen abstimmen; fehlende Dateien klar melden, keine „vollständig“-Erfolgsmeldung bei Teilmenge.
3. Vor Import **isolierte Vorprüfung**: Version, Datentypen, eindeutige IDs, Größen, Datei-MIME/Signaturen, Referenzen, Integrität; keine Veränderung der bestehenden Daten bei Ablehnung.
4. Wiederherstellung mit Sicherungs-/Rollback-Konzept über **beide IndexedDB-Datenbanken und localStorage**. Eine atomare Transaktion über getrennte Datenbanken ist nicht möglich; Ausfall-/Teilerfolgsfälle ausdrücklich testen.
5. Zentrale Navigation `Mehr → Datensicherung`: Standard vollständiges Backup, Zusatzoptionen eingeklappt, klare Warnung „nur Demodaten / unverschlüsselt“, bis verschlüsseltes Verfahren abgenommen.
6. Verschlüsselung und Dateiformat als eigenständigen sicherheitskritischen Schritt entwickeln; keinen Produktivschutz behaupten, bevor Ende-zu-Ende getestet.
7. Automatisierte synthetische Tests für Export/Import mit Bildern **und** CSV-Datei, danach reale iPhone-/Zweitgeräte-Abnahme.

## Stop-Kriterien

Kein Live-Deploy und keine echte Finanzdatennutzung, solange nicht alle Datenklassen erfasst, Restore und Fehlerszenarien getestet, Verschlüsselung geprüft und Nutzerfreigabe erteilt sind. Keine Änderung an CFS-Zockt-Datenbank.

## Arbeitsstand

- [x] Separate Dokumenten-IndexedDB identifiziert.
- [x] Fehlende Einbindung in aktuelle Backup-Versionen nachgewiesen.
- [x] Nächste Implementierung und Testkriterien dokumentiert.
- [ ] Backup v4 implementieren.
- [ ] Synthetische Tests erfolgreich ausführen.
- [ ] Auf zweitem Gerät erfolgreich wiederherstellen.
