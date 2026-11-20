# Phase 2 – Zentrale Speicherung und Synchronisierung: Startplan

Stand: 20.11.2026. **Planung, keine produktive Implementierung.**

## Ausgangslage und Freigabegrenzen

- Phase-1-PR #37 nach `main` gemergt (Commit `fada3da70591b34dc1f3d5cf236e721a606d3ff1`); Render-Deploy `dep-dc02gdh5efls738g02qg` ist `live`.
- Isolierter Render-Testlauf: 222/222 Backup-/Recovery-Tests, 15/15 Backend-Tests bestanden.
- Nutzer meldet iPhone-Safari-Testfolge 1→2→3 und 1→4 jeweils PASS sowie Zwei-Tab-Test überall PASS. Dies sind isolierte Browserprüfungen mit synthetischen Daten.
- Der echte Import einer vollständigen iCloud-Backupdatei auf einem zweiten Gerät einschließlich Belegzuordnungen ist **noch nicht abgenommen**.
- `public-demo/` speichert Daten lokal im Browser; `mobile/` verwendet lokale SQLite-Funktionen; `backend/` ist eine Entwicklungs-API, **nicht** produktiv sicher freigegeben.
- Keine Änderungen an der CFS-Zockt-Postgres-Instanz, keine neuen kostenpflichtigen Ressourcen, keine echten privaten Daten, keine Live-Datenmigration ohne ausdrückliche Freigabe.

## Verbindliches Ziel aus dem Masterplan

Eine eindeutige Datenwahrheit zwischen Browser-Demo, SQLite-App und Render-Backend schaffen. Private Haushaltsdaten isolieren und autorisieren. Synchronisierung offline-fähig, konfliktbewusst und idempotent machen. Zentrale Sicherungen inklusive Wiederherstellungsprobe, Monitoring und Aufbewahrung vorsehen.

## Reihenfolge für Phase 2

1. **Ist-Inventur:** Datenmodelle, Speicherzugriffe, Identifikatoren, Authentifizierung, API-Endpunkte und vorhandene Migrationen in `public-demo/`, `mobile/`, `backend/` erfassen. Bestehende Schnittstellen nicht als produktiv freigegeben interpretieren.
2. **Zielarchitektur als Entscheidungsvorlage:** Zentraler Server als autoritative Datenquelle; lokale Browser-/SQLite-Speicher als Offline-Cache mit expliziter Sync-Queue. Entscheidung über Datenbank, Hosting, Mandantentrennung und Dateispeicher erst nach Risiko-/Kostenvergleich.
3. **Datenvertrag:** stabile UUIDs, Haushalt-/Benutzer-Zuordnung, Integer-Centbeträge, Versions-/Änderungszähler, Tombstones, idempotente Mutation-IDs, schema-versionierte Migrationen.
4. **Sicherheitsgrenzen:** serverseitige Zugriffskontrolle pro Haushalt, private vs. gemeinsame Daten, Sitzungs- und Schlüsselverwaltung, sichere Secrets; negative Tests für Cross-Household-Zugriffe.
5. **Synchronisationsprotokoll:** Pull-Cursor, Push mit Idempotenzschlüssel, Konflikterkennung, offline-fähige Queue, deterministische Fehler-/Retry-Regeln; kein stilles Überschreiben.
6. **Backup/Recovery:** separate automatische zentrale Sicherungen, Aufbewahrungs-/Restore-Probe, Fehleralarmierung; iPhone-Export bleibt zusätzlich verfügbar.
7. **Isolierter Prototyp:** nur synthetische Daten und eigene Testressourcen; vor Live-Integration Review und explizite Freigabe.

## Erste konkrete Arbeitspakete

- Bestandsaufnahme des Backends: Datenbankverbindung, bestehende Authentifizierung, Migrationen, API-Routen.
- Bestandsaufnahme der mobilen SQLite-Tabellen und Browser-IndexedDB/localStorage-Schemata.
- Datenflussdiagramm und tabellarische Mapping-Matrix für Haushalt, Konto, Buchung, Beleg, Einstellungen.
- Architekturentscheidungen (ADR) zu Datenhoheit, Konfliktstrategie, Datenschutz, Dateispeicher und Kosten.
- Isolierte Contract-Tests für Haushaltsisolation und idempotente Wiederholung, **ohne** produktive Verbindungen.

## Definition of Done für Phase 2

Ein verifizierter Zwei-Geräte-Sync mit synthetischen Daten; Offline-Änderungen werden nach Reconnect genau einmal übernommen; Konflikte werden nachvollziehbar behandelt; private Daten bleiben zwischen Haushalten getrennt; sichere Wiederherstellung aus zentralem Backup ist getestet; Kosten, Monitoring und Betriebsfreigabe sind dokumentiert.

## Nächster Schritt

Quellcode-Inventur durchführen und den Zielarchitekturvorschlag mit konkreten vorhandenen Schnittstellen belegen. Dieser Branch bleibt bis zur Abnahme getrennt von `main`.
