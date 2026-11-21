# Mein Speicher – aktueller technischer Vertrag
Stand 21.11.2026 · **Konzept/isolierte Bausteine, keine Produktfreigabe**

## Zweck
Unter Mehr → Mein Speicher sollen eigene Belege, Dokumente, Backups und Exporte auffindbar sein. Kein Cloud-Laufwerk und keine Garantie, dass Dateien nach Deinstallation erhalten bleiben. iOS und Android müssen dieselben Produktregeln einhalten.

## Vorhandene Bausteine
- `mobile/src/phase3LocalStorageCatalog.mjs`: reiner Katalog aus gelieferten Metadaten, Filter nach Konto/Haushalt, ohne tatsächlichen Dateizugriff oder Hashprüfung.
- `filterCatalogByAuthorizedEntries`: verknüpfte Dateien nur anzeigen, wenn die zugehörige Buchung aktuell lesbar ist; die aufrufende Schicht muss Berechtigungen prüfen.
- Weitere `mobile/src/phase3*`-Module und ihre `.test.mjs`-Tests sind der ausführbare Vertragsstand. Historische Testzahlen aus früheren Entwicklungsphasen gelten **nicht** als aktuelle Integrations- oder Geräteabnahme.

## Verbindliche Sicherheitsregeln
- Dateibytes im privaten App-Dateisystem; SQLite speichert nur Referenzen/Metadaten. Pfade intern erzeugen; keine Traversal-Eingaben akzeptieren.
- PDF/JPEG/PNG, Größen-, MIME-/Signatur-, Integritäts- und Haushaltszuordnungsprüfung vor dem Anzeigen oder Importieren; vorhandene Beleggrenze von 15 MiB beachten.
- Sichtbarkeit nach Benutzer, Haushalt **und** Berechtigung zur verknüpften Buchung. Rechteentzug muss sofort neu geprüft werden.
- Keine automatische Dateilöschung aufgrund unvollständiger Metadaten, fehlender Referenzen oder bloßer Katalogfilterung. Bei Unklarheit fail-closed.
- Keine Test-/Entwicklerdateien in echten Haushalten oder Backups. Keine Migration ohne Backup, Restore-Plan und Freigabe.

## Noch offen
Native Dateisystemadapter, echte Hash- und Existenzprüfungen, sicherer Restore mit Belegen, Fehlerszenarien, Rechteentzug, Geräte-UI und vollständige Integration. Tests mit synthetischen Dateien auf iPhone und Android; Ergebnisse in `E2E-ABNAHME-TESTPROTOKOLL.md`. Kein Render-Deploy oder Release.
