# Phase 1 – Recovery-V2-Härtung und Abnahmeblocker (20.11.2026)

## Codeänderungen

- `public-demo/backup-v4-staged-recovery.js` (`50730806`): Nach `staging.stage()` erfolgt ein ausdrückliches `staging.load(id)`, bevor das Journal gespeichert oder produktive Daten geschrieben werden. Das Staging-Modul selbst prüft dabei die SHA-256-Prüfsummen erneut.
- `tests/backup-v4-staged-recovery.test.cjs` (`6b29aa0c`): drei zusätzliche synthetische Tests: defektes Staging vor jedem Schreibzugriff; erfolgreiche Wiederaufnahme nach fehlgeschlagenem Journal-Clear; fehlgeschlagenes Staging-Clear nach erfolgreichem Journal-Clear.

## Prüfstand

**12 Recovery-V2-Tests im Repository angelegt, aber in diesem Schritt nicht ausgeführt.** Für den neuen GitHub-Actions-Workflow wurde die kombinierte Commit-Status-API abgefragt; sie lieferte eine **leere Statusliste**, also **keinen nachgewiesenen erfolgreichen Testlauf**. Eine leere Liste ist weder ein Pass noch ein Fail. Auch echte Browser-/iPhone-Tests fehlen.

## Sicherheitsgrenzen und Reihenfolge

1. **Blocker: Staging-Orphans.** Wenn `journal.clear()` erfolgreich ist, aber `staging.clear()` fehlschlägt, bleiben Binärdaten zurück. Der Restore meldet einen Fehler, die eigentlichen neuen Daten sind aber schon geschrieben. `recover()` sieht dann kein Journal und kann den verwaisten Datensatz nicht zuordnen. Ein eigener, verifizierter Cleanup-Zustand mit eindeutiger Referenz fehlt.
2. **Blocker: echte Datenmodelle.** Dokument-Records enthalten `file` statt `blob`; der aktuelle Koordinator verweigert sie. Alle drei `localStorage`-Schlüssel müssen atomar wirkend und idempotent behandelt werden.
3. **Blocker: Journal-Persistenz.** Kein V2-Journal-Adapter; V1 kann das V2-Format nicht sicher speichern. Keine browserübergreifende Crash-Dauerhaftigkeit bewiesen.
4. **Blocker: Lock-Integration.** Der Koordinator erwartet `lock(fn)`, aber eine echte Integration mit Web Locks und den produktiven UI-Schreibwegen ist nicht erfolgt.
5. **Blocker: Datenschutz.** Keine Verschlüsselung oder Authentifizierung der lokal gesicherten Daten. SHA-256 ist keine Authentifizierung.
6. **Blocker: Abnahme.** CI-Lauf, echter Browser, iPhone, Mehrtab, Quota, Reload und Crash-Simulation nicht bestätigt.

## Beschleunigter Phase-1-Abschlussplan

- **Paket A – Nachweise:** Alle Node-Tests auf dem aktuellen GitHub-Stand ausführen; GitHub-Actions-Lauf mit Logs bestätigen. Fehler zuerst beheben.
- **Paket B – Persistenz:** V2-Journal mit `pending`/`committed`/`cleanup` und unverlierbarer Staging-Referenz; verwaiste Daten nach Crash sicher erkennen und löschen.
- **Paket C – Adapter:** vollständige Foto-/Dokument-Metadaten, `file`-/`blob`-Konvertierung, alle drei `localStorage`-Schlüssel.
- **Paket D – End-to-End:** echte Browser- und iPhone-Abnahme; sichere Export-/Import-Runde mit synthetischen Daten; Datenschutzentscheidung und dokumentierte Freigabe.

**Phase 1 ist NICHT abgeschlossen, Phase 2 ist NICHT gestartet.** Kein Deploy, kein Eingriff in `main` oder echte Finanzdaten.
