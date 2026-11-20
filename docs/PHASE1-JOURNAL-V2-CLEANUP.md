# Phase 1 – V2-Journal und idempotente Cleanup-Phase (20.11.2026)

## Implementierung

- `public-demo/backup-v4-journal-v2.js` (`4137d681`, `fe7a4887`): separate IndexedDB `haushaltsapp-demo-restore-journal-v2`; streng validierte `pending`-/`cleanup`-Einträge, maximal 2 MiB JSON-Schätzung, kein Blob/ArrayBuffer/TypedArray, keine Zyklen. `save` verwendet `add` statt Überschreiben; `transition(id,'cleanup')` prüft und aktualisiert innerhalb einer Readwrite-Transaktion.
- `public-demo/backup-v4-staged-recovery.js` (`a4496606`, `1f3c469d`): Nach erfolgreicher Wiederherstellung oder Rücksetzung wird zuerst das Journal auf `cleanup` gesetzt, dann das Staging entfernt, **zuletzt** das Journal gelöscht. `recover()` behandelt `cleanup` als ausschließliches Aufräumen, ohne produktive Daten erneut zu überschreiben.
- `public-demo/backup-v4-binary-staging.js` (`cbb61870`): `discard(id)` löscht Staging idempotent, ausschließlich für den bereits journalisierten Cleanup-Pfad vorgesehen. `clear(id)` bleibt als strenger, prüfender Löschweg erhalten.
- `tests/backup-v4-staged-recovery.test.cjs` (`919e5cb1`): bestehende Testattrappen an `transition`/`discard` angepasst; zusätzlicher Test für Wiederanlauf nach bereits erfolgter Staging-Löschung.
- `tests/backup-v4-journal-v2.test.cjs` (`89fd9e54`): neun neue Tests für Journal-Schema, Zustände, Binärdaten, Zyklen, Größenlimit und separate Datenbank.

## Sicherheitsinvariante

`pending` bedeutet: alter Zustand muss wiederherstellbar sein. `cleanup` bedeutet: der letzte Schreib-/Rollback-Vorgang wurde bereits abgeschlossen; es dürfen nur noch temporäre Dateien entfernt werden. **Das Journal wird zuletzt gelöscht.** Ein Crash während des Cleanup kann so erneut abgearbeitet werden.

## Offene Punkte

**Neue Tests sind auf GitHub angelegt, aber in diesem Schritt nicht ausgeführt.** Insbesondere `transition()` benötigt echte IndexedDB-Transaktionstests einschließlich Abort, Quota und Reload. Auch die Abhängigkeit vom Web-Lock und echte Adapter fehlen weiterhin. Eine erfolgreiche GitHub-CI-Ausführung ist nicht nachgewiesen.

Der Journal-Zustand allein garantiert keine dauerhafte Speicherung nach einem Geräteausfall (IndexedDB `oncomplete` ist kein `fsync`). SHA-256 ist keine Authentifizierung, und Backups sind noch unverschlüsselt. Vor Phase-1-Abnahme sind ein vollständiger Browser-Test und ein iPhone-Test mit synthetischen Daten erforderlich.

**Kein Deploy, kein Eingriff in `main`, keine Produktivfreigabe und kein Start von Phase 2.**
