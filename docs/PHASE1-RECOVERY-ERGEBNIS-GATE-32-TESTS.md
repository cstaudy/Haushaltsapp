# Phase 1 – Fail-closed Recovery-Ergebnisse und 32 lokale Tests (20.11.2026)

## Änderung

Das Startup-Gate `public-demo/backup-v4-startup-gate.js` prüft vor dem Freigeben jetzt das Ergebnis von `recover()`: ein einfaches Objekt mit booleschem `recovered` und optional `cleaned:true`. `undefined`, falsche Typen oder zusätzliche unbekannte Felder führen zur Sperre. Die bestehenden Recovery-V2-Ergebnisse `{recovered:false}`, `{recovered:true}` und `{recovered:false,cleaned:true}` sind kompatibel.

Erster Implementierungscommit: `af15af3c`. Der neue Testlauf deckte einen echten Fehler auf: eine im Erfolgszweig ausgelöste Validierungs-Exception erreichte den parallelen Ablehnungszweig des Promise nicht. Dadurch blieb der Gate-Status `running` statt `blocked`. Die Korrektur `7736c105` verwendet einen nachgeschalteten `.catch()`-Handler, der auch solche Fehler verarbeitet, ohne alte Generationen auf die aktuelle Sperre wirken zu lassen.

`tests/backup-v4-startup-gate.test.cjs` (Commit `e3ddde53`) enthält drei neue Fälle für fehlende Ergebnisse, falsche Ergebnistypen und gültige Cleanup-Ergebnisse.

## Tatsächlich ausgeführte Tests

Node.js 22.16.0, lokale Testkopie in `/mnt/data/phase1-check`:

```sh
node --test tests/*.test.cjs
```

- Vor Korrektur: **30 bestanden, 2 fehlgeschlagen** (Status blieb `running`).
- Nach Korrektur: **32 bestanden, 0 fehlgeschlagen, 0 übersprungen**.
- TAP-Protokoll: `/mnt/data/phase1-check/test-results-32.tap`.

SHA-256 der geprüften lokalen Startup-Gate-Kopien:
- Modul: `39aad946ce7940e5fd9495d3c0f41cc60fe7253a8f44ca4f45fc94acc82c5d44`
- Tests: `427462fc5ecbc2db16114644d728b6e0102ec27ae6af6e1d3506c227172572d5`

## Grenzen

Die Tests wurden auf lokal rekonstruierten Dateien durchgeführt, nicht auf einem verifizierten Git-Checkout. Kein vollständiger CI-Lauf, keine realen IndexedDB-Transaktionen und keine Browser-/iPhone-Abnahme. Die Startup-Sperre ist noch nicht an sämtliche Schreibpfade in `index.html` angeschlossen.

`main` und Render unverändert. Phase 1 offen, Phase 2 nicht gestartet.
