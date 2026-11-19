# Phase 1 – Testlauf v4-Paket und Dokument-Codec (19.11.2026)

## Ergebnis

**20 von 20 Tests bestanden, 0 fehlgeschlagen**, Node.js `v22.16.0`, Kommando `node --test tests/*.test.cjs` in einer lokalen Nachbildung der vier GitHub-Dateien.

Ausgangspunkt: die vier Dateien `public-demo/backup-v4-package.js`, `public-demo/backup-v4-documents.js`, `tests/backup-v4-package.test.cjs` und `tests/backup-v4-documents.test.cjs` wurden über den verbundenen GitHub-Zugriff eingesehen und lokal als ausführbare Kopien rekonstruiert. Die vier zusätzlichen Pakettests wurden anschließend auch auf dem GitHub-Branch gespeichert (Commit `cff7a463`). **Kein GitHub-CI-Lauf; keine automatische Byte-für-Byte-Prüfung der lokalen Kopien gegen die committed GitHub-Blobs.**

### Getestet

- CSV/TXT-Dokument-Codec: 8 Fälle, darunter Roundtrip, fehlende Datei, doppelte ID, falsche Größe, ungültiges Base64, Pfad-/MIME-Ablehnung.
- v4-Paket: 12 Fälle, darunter gemeinsamer Roundtrip von Haushaltsobjekt, zugeordnetem und archiviertem Belegfoto sowie CSV-Datei; fehlende Bilder/Dokumente, ungültige IDs, Größen, Inhalte und Version.

### Wichtige verbleibende Risiken

1. **Keine echte Datenintegrität:** Gleich lange, gültig Base64-kodierte manipulierte Bytes können durchkommen; es fehlen kryptografische Hashes bzw. authentifizierte Verschlüsselung.
2. **Keine Verschlüsselung:** V4-JSON ist Klartext; keine echten Finanzdaten.
3. **Schema unvollständig:** Der Testvalidator prüft nur die vier Hauptarrays. Die Integration muss `validBackupData` der App nutzen und dessen Feld-/Archivprüfung erweitern.
4. **Dateitypen:** MIME-Labels werden geprüft, aber Dateisignaturen und schädliche Inhalte nicht vollständig.
5. **Noch keine Browser-Integration:** Kein Export aus den tatsächlichen localStorage-/IndexedDB-Speichern, kein Zurückschreiben/Transaktionsersatz.
6. **Kein iPhone-Test, kein GitHub-CI, kein zweites Gerät.**

### Nächster Schritt

Isolierten Restore-Plan für drei lokale Speicherorte erstellen: Vorprüfung **vor** Schreibzugriff, Snapshot aller betroffenen Datensätze, kontrollierte Schreibreihenfolge, Fehler-Injektion und überprüfbares Rollback. Danach echte Browser-Integration nur im Entwicklungszweig, ohne Deployment.
