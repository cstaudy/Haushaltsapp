# Phase 1 – Isolierter Startup-Gate-Baustein und 26 lokale Tests (20.11.2026)

## Implementierung

`public-demo/backup-v4-startup-gate.js` (Commit `b89337e4`) stellt `create({recover})` mit `start()`, `assertReady()`, `guard(operation)`, `block()` und `status()` bereit.

- Vor der Start-Recovery sind durch `guard` geschützte Schreibfunktionen gesperrt.
- Gleichzeitige `start()`-Aufrufe verwenden dasselbe laufende Promise.
- Ein Recovery-Fehler lässt das Gate gesperrt; ein expliziter erneuter `start()`-Aufruf kann es nach erfolgreicher Prüfung freigeben.
- `guard` bewahrt Aufrufkontext (`this`) und Argumente.
- `block()` kann den Zugriff erneut sperren.

**Wichtig:** Nur explizit durch `guard` geschützte Operationen werden blockiert. Das Modul allein verhindert keine Schreibzugriffe durch bestehende App-Funktionen. Eine vollständige Integration erfordert das Erfassen und Absichern aller mutierenden Einstiegspunkte vor dem ersten Rendern und vor Eventhandler-Freigabe.

## Tatsächlicher lokaler Testlauf

`tests/backup-v4-startup-gate.test.cjs` (Commit `c835a83c`) enthält sechs neue Tests.

Mit Node.js 22.16.0 wurde in `/mnt/data/phase1-check` ausgeführt:

```sh
node --test tests/*.test.cjs
```

Ergebnis: **26 Tests bestanden, 0 fehlgeschlagen, 0 übersprungen**. Enthalten sind 7 Recovery-Kompositionstests, 13 Journal-V2-Schematests und 6 Startup-Gate-Tests. Das lokale TAP-Protokoll liegt unter `/mnt/data/phase1-check/test-results-26.tap`.

## Grenzen

Die Testdateien und Module wurden für die lokale Ausführung rekonstruiert; der Testlauf ist kein verifizierter vollständiger Git-Checkout und keine GitHub-Actions-Abnahme. Nicht getestet wurden echte IndexedDB-Transaktionen, Multi-Tab-Szenarien, iPhone, Quota-/Crash-Situationen und die bisherigen Schreibpfade der UI.

`main` und Render wurden nicht verändert. Phase 1 bleibt offen, Phase 2 nicht begonnen.
