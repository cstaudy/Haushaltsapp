# Phase 1 – 44 lokale Node-Tests inkl. Journal-Transaktionen (20.11.2026)

## Ausgeführter Lauf

Node.js 22.16.0, Verzeichnis `/mnt/data/phase1-check`:

```sh
node --test tests/*.test.cjs
```

**44 Tests bestanden, 0 fehlgeschlagen, 0 übersprungen.** TAP: `/mnt/data/phase1-check/test-results-44.tap`.

Die 44 Tests umfassen:
- 7 Recovery-Kompositionstests
- 21 Journal-V2-Schematests (einschließlich der vier Envelope-Getter-/Symbol-Regressionstests)
- 4 Journal-V2-Transaktionstests mit einem IndexedDB-Testdouble (pending→cleanup, falsche ID/Abort, doppelter Save, Clear)
- 12 Startup-Gate-Tests

Die vier zuletzt hinzugefügten Journal-Envelope-Tests wurden damit tatsächlich ausgeführt und bestanden.

## Grenzen

Die Tests liefen mit **lokal rekonstruierten** Modul-/Testkopien, nicht mit einem verifizierten vollständigen Git-Checkout. Die Transaktionstests verwenden ein **simuliertes IndexedDB-Testdouble**, nicht eine echte Browser-IndexedDB. GitHub-Actions, Browser-/iPhone-Tests, Staging-Quota und Crash-Recovery mit realen Daten sind nicht abgenommen.

SHA-256 der lokal ausgeführten Journal-V2-Kopien:
- Modul: `33d72d291c89b568f01f1a090ac5bb8771580f9e6fc21df2df375722653358ef`
- Schematests: `2f07ec4b90a6d37de2ebcccfe7f7563bf91a05f8857352b4107e6c7a1e4b8abc`

`main` und Render unverändert. Phase 1 offen, Phase 2 nicht begonnen.
