# Phase 1 – Journal-V2-Transaktionsfehler korrigiert (20.11.2026)

## Fehler und Korrektur

Bei der Prüfung von `public-demo/backup-v4-journal-v2.js` wurde ein kritischer Fehler gefunden: `transition()` registrierte eine `req.onsuccess`-Funktion, die im selben `readwrite`-Vorgang den Status `pending` auf `cleanup` ändern und `put()` aufrufen sollte. Die allgemeine `tx()`-Funktion überschrieb diesen Handler jedoch danach. Dadurch wurde der Übergang nicht zuverlässig persistiert, obwohl die Transaktion erfolgreich enden konnte.

Commit `1afa9673` erhält den bereits vorhandenen Erfolgs-Handler und liest danach das Request-Ergebnis aus. Der Übergang kann damit innerhalb derselben `readwrite`-Transaktion erfolgen.

## Regressionstests

`tests/backup-v4-journal-v2-transactions.test.cjs` (Commit `d19eb76c`) enthält vier neue Tests mit einem vereinfachten asynchronen IndexedDB-Testdouble:
- `pending` wird nach `transition()` als `cleanup` zurückgelesen.
- Eine falsche Restore-ID führt zum Abbruch, ohne das Journal zu verändern.
- Ein zweites `save()` überschreibt keinen bestehenden Eintrag.
- `clear()` entfernt den Eintrag nach `cleanup`.

**Die vier Tests wurden noch nicht ausgeführt.** Das Testdouble ersetzt keine echte Browser-IndexedDB-Prüfung. Es müssen insbesondere Abort- und Commit-Semantik in einem echten Browser getestet werden.

## Status

Dies ist ein sicherheitsrelevanter Bugfix auf dem isolierten Entwicklungszweig, **keine Produktivfreigabe**. Es fehlen weiterhin die bestätigte Ausführung aller Tests, die kontrollierte Integration, die Browser-/iPhone-Abnahme und eine Entscheidung über Verschlüsselung. `main` und Render sind unverändert.
