# Phase 1 – Journal-Testlauf und Browser-Testseite (19.11.2026)

## Tatsächlich ausgeführt

Die aus GitHub gelesenen Dateien `public-demo/backup-v4-journal.js` und `tests/backup-v4-journal.test.cjs` wurden lokal als Kopien unter Node.js `v22.16.0` ausgeführt:

```sh
node --test tests/backup-v4-journal.test.cjs
```

**Ergebnis: 6 Tests bestanden, 0 fehlgeschlagen.** Die Kopien wurden manuell aus den GitHub-Inhalten übertragen; keine automatische Byteidentitätsprüfung und kein GitHub-CI-Test.

## Neu hinzugefügt

`public-demo/tests/recovery-journal-manual.html` (Commit `f21c641`): unabhängige manuelle Testseite, die den bestehenden Journal-Adapter lädt und eine **eigene Test-Datenbank** `haushaltsapp-recovery-manual-test-v1` verwendet. Sie schreibt nur synthetische Beispieldaten.

## So wird der echte Browsertest durchgeführt

1. Entwicklungsbranch lokal auf einem Testgerät auschecken und `public-demo` mit einem lokalen HTTP-Server bereitstellen. **Nicht** in der laufenden Render-App testen.
2. `/tests/recovery-journal-manual.html` öffnen, „Test-Journal speichern“ anklicken.
3. „Seite neu laden“ und „Journal lesen“: Erwartet wird ein `pending`-Journal mit den Testwerten `synthetic-photo`, `synthetic-csv` und `test:true`.
4. Browser-Tab schließen und erneut öffnen, wieder lesen. Browser-/Speichermodus dokumentieren.
5. „Journal löschen“, Seite neu laden, erneut lesen: Erwartet `null`.
6. Fehler, Browser-Version, Speicherberechtigungen und Ergebnisse im Testbericht festhalten.

**Noch nicht ausgeführt:** Der echte Browsertest und ein iPhone-/Safari-Test. Die HTML-Testseite wurde nur auf GitHub erstellt.

## Sicherheitsgrenzen

Kein persistentes Recovery mit realen App-Daten nachgewiesen, kein Prozessabbruch-/Stromausfalltest, kein tabübergreifender Lock, keine Verschlüsselung, keine UI-Anbindung und kein Deploy. Der manuelle Test beweist nur das Speichern und Wiederlesen eines isolierten Journals, nicht die korrekte Wiederherstellung aller Haushaltsdaten.
