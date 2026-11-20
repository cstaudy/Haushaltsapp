# Phase 1 – Dokumentenbrücke in Recovery V2 integriert (20.11.2026)

## Änderungen

`public-demo/backup-v4-staged-recovery.js` (`f5af1075`, `6ebb2584`) akzeptiert optional `documentBridge`. Wenn die Bridge injiziert ist, werden native Dokument-Snapshots `{id,name,size,month,createdAt,file}` vor dem Staging in `{id,blob,metadata}` umgewandelt. Nach dem Staging-Readback werden die Metadaten erneut durch `fromStage()` geprüft. Ein Rollback rekonstruiert die nativen Dokumente aus dem verifizierten Staging und schreibt sie mit Metadaten zurück.

`tests/backup-v4-recovery-document-bridge.test.cjs` (`565921c7`) enthält drei neue isolierte Integrationstests für normalen Restore, Rücksetzung nach fehlgeschlagenem Haushaltsschreiben und beschädigtes Staging.

## Sicherheits- und Freigabegrenzen

**Neue Tests sind angelegt, aber noch nicht ausgeführt.** Die Bridge ist im Koordinator optional, um alte isolierte Tests weiter ausführen zu können. Für eine reale V2-Browserintegration muss sie zwingend injiziert werden; ohne Bridge sind nur die synthetischen `{id,blob}`-Dokumentadapter unterstützt.

Die echte Dokument-IndexedDB-Anbindung fehlt weiterhin; auch Foto-IndexedDB, Journal-V2-Transaktionsintegration, Web Locks, Browser-/iPhone-Test und ein bestätigter CI-Lauf fehlen. Das Manifest verwendet SHA-256 zur Erkennung von Metadatenänderungen, jedoch keine Authentifizierung. Backups sind noch nicht verschlüsselt.

**Phase 1 nicht abgenommen; Phase 2 nicht gestartet. Kein Deploy, keine Änderung an `main`.**
