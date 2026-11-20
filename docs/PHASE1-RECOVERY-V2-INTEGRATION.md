# Phase 1 – Recovery V2: größerer Integrationsblock (20.11.2026)

## Neu implementiert

`public-demo/backup-v4-staged-recovery.js` (Commits `86b7da2e`, `40965fcb`) ist ein **isolierter** Koordinator. Die API `create({staging,journal,adapters,lock})` erhält sämtliche Abhängigkeiten von außen und stellt `restore({id,payload,inspect})` sowie `recover()` bereit.

- Restore validiert den Eingang, liest alle drei Adapter-Snapshots und legt Binär-Snapshots mit SHA-256-Manifest im Staging ab.
- Erst danach wird ein Journal mit `version:2`, `status:'pending'`, Staging-ID und Haushaltssnapshot gespeichert.
- Erst nach erfolgreichem Journal-Speichern erfolgen Schreibzugriffe auf die drei Zielbereiche.
- Bei Fehlern mit offenem Journal wird aus dem Staging und dem Haushaltssnapshot zurückgesetzt. Vor jeder Rücksetzung wird das Staging erneut validiert.
- Ein vorhandenes Journal blockiert neue Restore-Aufrufe. Der Lock wird als verpflichtende Abhängigkeit injiziert.
- Inkompatible native Dokument-Snapshots mit `file` statt `blob` werden **vor dem Staging** abgewiesen. Die Umwandlung ist noch nicht implementiert.

`tests/backup-v4-staged-recovery.test.cjs` (Commits `a18f238f`, `4b084164`) enthält neun synthetische Tests: Erfolg, ungültiger Eingang, Staging-Fehler, Journal-Fehler, fehlgeschlagene Rücksetzung, beschädigtes Staging, offenes Journal, leeres Journal und inkompatibler Dokument-Snapshot.

## Kritische Grenzen

**Neue Tests noch nicht ausgeführt; GitHub-CI-Ergebnis nicht bestätigt.** Der Koordinator ist ein Architekturprototyp und noch nicht für produktive Browseradapter geeignet.

1. Es gibt **noch keinen V2-Journal-IndexedDB-Adapter** mit validiertem Format, Quota- und Crash-Verhalten. Das bestehende V1-Journal akzeptiert kein V2-Journal.
2. Die `household`-Snapshot-Form muss alle drei relevanten `localStorage`-Schlüssel enthalten; ein echter Adapter fehlt.
3. Der `documents`-Snapshot muss verlustfrei zwischen `file` und `blob` samt Metadaten konvertieren; bisher ist der inkompatible Fall fail-closed.
4. Der Ablauf aus mehreren Datenbanken und `localStorage` ist **nicht atomar**. Eine Rücksetzung kann selbst fehlschlagen. Der Koordinator hält dann das Journal, aber vollständige Browser-Crash-Dauerhaftigkeit ist nicht bewiesen.
5. **Offener Fehlerpfad:** Nach erfolgreichem `journal.clear()` und fehlgeschlagenem `staging.clear()` verbleibt möglicherweise verwaistes Staging. Das darf nicht als vollständig bereinigter Restore gelten; eine sichere Aufräumstrategie fehlt.
6. Ein manipuliertes oder unvollständiges V2-Journal wird derzeit nur strukturell grob geprüft. Authentizität, Verschlüsselung und vollständige Integrität fehlen.
7. Die vorhandene GitHub-Actions-Datei wurde angelegt; ein erfolgreicher Lauf ist noch nicht nachgewiesen.

## Nächster großer Block

- Zuerst alle Node-Tests und GitHub-CI-Status tatsächlich prüfen und eventuelle Fehler beheben.
- V2-Journal mit eindeutigen Zustandsübergängen und wiederholbarer Aufräumphase implementieren.
- Konkrete synthetische Browseradapter für Haushalt, Fotos und Dokumente ergänzen.
- Echte IndexedDB-, Mehrtab-, Reload-, Quota- und Crash-Tests ausführen.
- Danach Phase-1-Abnahme und Entscheidung zum Start von Phase 2.

**Kein Deploy, keine Änderung an `main`, keine echten Finanzdaten, keine Produktivfreigabe.**
