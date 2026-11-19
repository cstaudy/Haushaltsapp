# Phase 1 – IndexedDB-Transaktionsfehler: fünf zusätzliche Tests (19.11.2026)

## Ergebnis

Neue Datei `tests/backup-v4-journal-errors.test.cjs` (Commit `040abc8`). Die fünf Tests wurden mit Node.js v22.16.0 lokal ausgeführt:

```sh
node --test tests/backup-v4-journal-errors.test.cjs
```

**5 bestanden, 0 fehlgeschlagen** (ca. 81 ms). Der verwendete Journal-Adapter wurde lokal aus den GitHub-Quellen nachgebildet. Kein automatischer Bytevergleich mit GitHub und kein GitHub-CI-Lauf.

## Prüffälle

1. `save()` bleibt nach erfolgreichem Einzel-Request noch offen und wird erst bei `transaction.oncomplete` erfolgreich.
2. `transaction.onabort` mit simuliertem `QuotaExceededError` lehnt ab und schließt die Verbindung.
3. `transaction.onerror` lehnt ab und schließt die Verbindung.
4. Synchroner Fehler beim Start einer Transaktion lehnt ab und schließt die Verbindung.
5. Request-Fehler wird über das Transaktionsfehlerereignis weitergereicht; die Verbindung wird geschlossen.

## Bewertung

Diese Tests prüfen gezielt den Fehlervertrag des Journal-Adapters mit einem kontrollierten **Mock**, nicht das Verhalten eines realen Browsers unter tatsächlichem Speichermangel. Die bestehende Implementierung bestand alle fünf Fälle ohne Änderung des Produktionscodes.

Noch offen: echter Browser-Test mit IndexedDB, Tab-Sperre, Safari/iPhone, Browser-Absturz, realer Speicherplatzmangel sowie Integration in die App. Die zuvor beobachtete Navigationssperre der Browser-Testumgebung bleibt bestehen. Keine Live-Änderungen, kein Deploy, keine echten Finanzdaten.
