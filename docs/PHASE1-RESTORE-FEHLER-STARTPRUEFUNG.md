# Phase 1 – Erneute Startprüfung nach Restore-Fehler (20.11.2026)

## Änderung

`public-demo/backup-v4-recovery-composition.js` (Commit `0bb83dc3`) setzt die Freigabe `ready` bei **jedem** synchronen oder asynchronen Restore-Fehler zurück. Ein erneuter Restore ist erst nach erfolgreich abgeschlossenem `recover()` zulässig. Die bestehende Sperre für gleichzeitig laufende Vorgänge bleibt erhalten.

Der Test `tests/backup-v4-recovery-composition.test.cjs` (Commit `4ab590d3`) verlangt jetzt nach einem fehlgeschlagenen Restore einen neuen Recovery-Durchlauf, bevor der nächste Restore akzeptiert wird.

## Warum

Bei einem Restore-Fehler kann die Rollback-/Cleanup-Situation unklar sein. Selbst wenn der Koordinator eine Rücksetzung versucht hat, darf die Kompositionsinstanz den vorigen erfolgreichen Startcheck nicht als neue Freigabe verwenden. Die Start-Recovery liest das persistierte Journal erneut.

## Einschränkungen

**Tests noch nicht ausgeführt.** Die Prüfung betrifft den neuen V2-Restore, nicht die bestehenden Schreibpfade in `index.html`. Die Komposition ist weiterhin nicht in die Demo eingebunden. Ein fehlgeschlagener Browser-Restore benötigt echte IndexedDB-/Quota-/Tab-Abnahmetests.

`main` und Render bleiben unverändert; Phase 1 ist nicht freigegeben, Phase 2 nicht begonnen.
