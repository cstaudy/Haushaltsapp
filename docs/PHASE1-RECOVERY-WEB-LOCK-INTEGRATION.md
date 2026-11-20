# Phase 1 – Optionale Web-Locks-Integration in Restore/Recovery (20.11.2026)

## Umsetzung

`public-demo/backup-v4-recovery.js` akzeptiert bei `restore({ ..., lock })` und `recover({ ..., lock })` jetzt optional ein Lock-Objekt mit `run(operation)`, etwa aus `BackupV4Lock.create({locks:navigator.locks})`. Der bestehende lokale `busy`-Schutz bleibt erhalten. Ist `lock` übergeben, wird die **gesamte** Operation – inklusive Journalprüfung, Backup-Inspektion, Snapshots, Journal-Save, Schreibzugriffen, Rollback und Journal-Clear – innerhalb von `lock.run()` ausgeführt.

Wird die externe Sperre verweigert, werden keine Snapshots, Journalzugriffe oder Restore-Schreibvorgänge gestartet. Ungültige Lock-Konfigurationen werden abgewiesen. Ohne `lock` bleibt das bisherige isolierte Verhalten erhalten, um bestehende Tests nicht zu brechen.

**Keine produktive App-Verkabelung:** Der neue Parameter allein erzwingt keinen Web Lock für Aufrufer, die ihn nicht übergeben. Für eine spätere Freigabe muss die tatsächliche Browser-Integration `lock` verbindlich übergeben und die Browser-Kompatibilität geprüft werden.

## Regressionstests

Vier neue Tests in `tests/backup-v4-recovery.test.cjs` prüfen:

1. Recovery hält den Lock während Journal-Read, Rollback-Schreibvorgängen und Journal-Clear.
2. Verweigerter externer Lock verhindert sämtliche Restore-Zugriffe.
3. Restore hält den Lock während Journal- und Adapteroperationen.
4. Ungültige Lock-Konfiguration wird vor dem Journalzugriff zurückgewiesen.

**20/20 Recovery-Tests** gegen die gespeicherte GitHub-Version in einem separaten JavaScript-/V8-Harness bestanden. **Kein offizieller Node-22-, echter Browser-/IndexedDB- oder CI-Testnachweis.**

## Offene Freigabe

Echte Zwei-Tab-Web-Locks-Abnahme, verbindliche Sperrübergabe in der späteren isolierten Browserintegration, vollständige Node-22-Suite, IndexedDB-/Crash-/iPhone-Safari-Tests und CI-Ursache offen. Phase 1 nicht freigegeben; kein Merge oder Deploy.
