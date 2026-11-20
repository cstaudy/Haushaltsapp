# Phase 1 – Erste lokale Ausführung der Recovery-Kompositionstests (20.11.2026)

## Nachweis

In einer lokalen Node.js-22.16.0-Umgebung wurden die aktuelle Recovery-V2-Komposition und die sieben zugehörigen Tests aus dem GitHub-Quelltext in einer **lokal rekonstruierten Testkopie** ausgeführt.

Befehl:

```sh
node --test tests/backup-v4-recovery-composition.test.cjs
```

Ergebnis (TAP): **7 Tests bestanden, 0 fehlgeschlagen, 0 übersprungen**.

Geprüfte Fälle:
1. Fehlende Abhängigkeiten werden abgewiesen.
2. Die benötigten Module und der strikte Metadatenmodus werden injiziert.
3. Restore ist vor erfolgreicher Start-Recovery gesperrt.
4. Fehlgeschlagene Start-Recovery gibt Restore nicht frei.
5. Parallele Start-Recovery wird abgewiesen.
6. Paralleler Restore/Recovery wird serialisiert.
7. Nach Restore-Fehler ist eine neue Start-Recovery erforderlich.

## Reproduzierbarkeit und Einschränkung

Die Testkopie wurde aus den über den GitHub-Connector gelesenen Quelldateien **manuell rekonstruiert**; sie ist nicht als byteidentischer Git-Checkout verifiziert. SHA-256 der lokal geprüften Kopien:
- Komposition: `b4308b960601c149be2684ff2fbafbfdeb80e774e78449529262a160954339a3`
- Tests: `f4eb5996a3cd267c081fb0e8f3a9841a790b3d40895a4d10edd4f8c24d255e5d`

Der Lauf testet die isolierte Kompositionslogik mit Testdoubles, **nicht** reale IndexedDB-Transaktionen, Browser-Web-Locks, UI-Startreihenfolge, Rollback mit Blob-Daten, CI oder iPhone. Die vollständige Testsuite wurde nicht ausgeführt.

## Nächster Abnahmeschritt

GitHub Actions auf dem Entwicklungszweig mit dem tatsächlichen Repository-Checkout ausführen und Job-Logs prüfen. Danach echte Browser-IndexedDB-/Rollback-/Quota-Tests und die globale Startup-Sperre vor bestehenden Schreiboperationen.

`main` und Render bleiben unverändert. Phase 1 nicht freigegeben; Phase 2 nicht begonnen.
