# Phase 1 – Lokaler Testlauf mit 20 bestandenen Tests (20.11.2026)

## Ergebnis

Node.js 22.16.0; lokal rekonstruierte Kopien der Recovery-Komposition, des Journal-V2-Moduls und ihrer jeweiligen Tests.

```sh
node --test tests/*.test.cjs
```

TAP-Ergebnis: **20 Tests, 20 bestanden, 0 fehlgeschlagen, 0 übersprungen**.

- 7 Recovery-Kompositionstests: Abhängigkeiten, Startprüfung, Parallelität, Retry-Sperre.
- 13 Journal-V2-Schematests: gültige/ungültige Datensätze, Typen, Größen, Zyklen, Sparse Arrays, Getter, Zusatzfelder.

## Einschränkungen

Der Lauf verwendete lokal rekonstruierte Quellen; **kein verifizierter byteidentischer Git-Checkout und keine GitHub-Actions-Abnahme**. Die Journal-Transaktions-Tests mit IndexedDB-Testdouble sowie die weiteren Backup-/Recovery-/Adaptertests sind nicht Teil dieses Laufs. Ein Browser- und iPhone-Test fehlt.

SHA-256 der lokalen Journal-Testkopien:
- `public-demo/backup-v4-journal-v2.js`: `313b9215644597ce47c60669354edb023d6a877a37c231d552a7dee37737529e`
- `tests/backup-v4-journal-v2.test.cjs`: `806170574cefe58c35b7564669b1da75c515d70fbaa49b059f69489b72f7cb9f`

## Nächster Schritt

CI-Lauf und Job-Logs des Entwicklungszweigs prüfen; vollständige Testsuite ausführen; Browser-Startup-Gate und echte IndexedDB-Transaktions-/Rollback-/Quota-Tests ergänzen. `main` und Render unverändert. Phase 1 nicht abgenommen; Phase 2 nicht begonnen.
