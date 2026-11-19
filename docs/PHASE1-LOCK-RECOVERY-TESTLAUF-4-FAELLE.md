# Phase 1 – Lock/Recovery-Integrationstests ausgeführt (19.11.2026)

## Ergebnis

Die vier Tests aus `tests/backup-v4-lock-recovery-integration.test.cjs` wurden lokal mit Node.js v22.16.0 ausgeführt:

```sh
node --test tests/backup-v4-lock-recovery-integration.test.cjs
```

**4 bestanden, 0 fehlgeschlagen.** Dauer ca. 84 ms.

## Getestet

1. Erfolgreicher Restore unter exklusiver Sperre, Journal anschließend leer.
2. Simulierter Schreibfehler mit Rücksetzung des vorherigen Zustands.
3. `recover()` unter Sperre nach simuliertem Abbruch.
4. Ein zweiter konkurrierender Restore wird durch die simulierte Web-Locks-API abgewiesen.

## Genauigkeit des Nachweises

Die drei Dateien wurden anhand der aus GitHub gelesenen Inhalte lokal nachgebildet und in einer isolierten Node-Teststruktur ausgeführt. Keine automatische Byteidentitätsprüfung mit GitHub und kein CI-Lauf. Es handelt sich um **simulierte In-Memory-Stores und einen Web-Locks-Testprovider**, nicht um einen echten Browser-Test.

Die manuelle Browser-Testseite `public-demo/tests/recovery-lock-multitab-manual.html` ist weiterhin **nicht in zwei echten Tabs ausgeführt** worden. Ebenso fehlen echte IndexedDB-/Safari-/iPhone-/Crash-Tests und tabübergreifende Tests mit tatsächlichen App-Speicheradaptern.

## Nächster Schritt

Browser-Testseite lokal auf einer HTTP-Origin in zwei echten Tabs ausführen, danach ein isoliertes Testprofil mit echter IndexedDB und Lock/Recovery-Koordinator verbinden. Quotenfehler, Neustart und Wiederanlauf dokumentieren. Keine Live-Integration ohne ausdrückliche Freigabe.
