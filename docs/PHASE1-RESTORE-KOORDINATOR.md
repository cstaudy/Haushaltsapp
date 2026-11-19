# Phase 1 – Restore-Koordinator und Fehlertests (19.11.2026)

## Implementiert

- `public-demo/backup-v4-restore.js` – isolierter, adapterbasierter Restore-Koordinator. Keine Speicheradapter, keine UI-Anbindung.
- `tests/backup-v4-restore.test.cjs` – acht synthetische Node-Tests mit drei In-Memory-Stores.
- GitHub-Commits: `c0c3eb2f` (Code), `ad7eb06` (Tests).

## Ablauf

1. Externe `inspect(payload)`-Funktion vollständig ausführen, bevor irgendein Store gelesen oder geschrieben wird.
2. Alle drei Store-Snapshots aufnehmen: `photos`, `documents`, `household`.
3. Die drei Stores nacheinander ersetzen.
4. Bei Fehler alle begonnenen Stores in umgekehrter Reihenfolge zurücksetzen.
5. Wenn die Rücksetzung selbst scheitert, ausdrücklich `rollbackErrors` melden.

## Testnachweis

`node --test /mnt/data/haushaltsapp_restore/tests/*.test.cjs`: **8 bestanden, 0 fehlgeschlagen**. Lokal erstellte Dateien vor GitHub-Commit getestet; der nach GitHub hochgeladene Byte-Stand wurde nicht separat ausgeführt.

Geprüft: Erfolg, Validierungsfehler vor Schreibzugriff, Snapshotfehler vor Schreibzugriff, Schreibfehler am ersten/letzten Store, fehlgeschlagener Rollback, fehlerhafte Adapter, unvollständige vorbereitete Daten.

## Offene Risiken / keine Freigabe

- Kein atomarer Commit über getrennte IndexedDBs und localStorage; ein Prozessabbruch, Tab-Schließen oder Stromausfall zwischen den Schritten wird nicht abgefangen.
- Rollback kann fehlschlagen, und Snapshot selbst ist nicht persistent/journalisiert.
- Noch keine realen Browser-Speicheradapter; kein Integrationstest mit vorhandenen lokalen Daten.
- `inspect` muss aus dem v4-Paket plus vollständigem App-Validator stammen; synthetische Tests ersetzen keine Schemaabnahme.
- Kein iPhone-/Safari-Test, keine Verschlüsselung, keine echte Datennutzung, kein Deploy.
- Vor UI-Integration: persistentes Recovery-Journal bzw. sichere Wiederanlaufstrategie, Quoten-/Speicherfehler, Crash-Recovery und manuelle Datenrettung konzipieren.

## Nächster Schritt

Echte Adapter für Test-Browser-Speicher **separat** entwickeln und gegen einen isolierten Testkontext prüfen; Recovery-Journal entwerfen. Erst nach vollständiger Prüfung und Freigabe in die Oberfläche integrieren.
