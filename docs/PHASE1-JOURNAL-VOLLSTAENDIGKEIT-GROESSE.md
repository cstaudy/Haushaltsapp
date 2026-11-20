# Phase 1 – Journal-Vollständigkeit und Größenprüfung (20.11.2026)

## Codeänderung

In `public-demo/backup-v4-journal.js` verweigert `save()` jetzt ein `pending`-Journal, dessen `snapshots` nicht alle drei erforderlichen Schlüssel `photos`, `documents` und `household` enthält. Damit wird ein offensichtlich unvollständiges Journal **vor** dem IndexedDB-Schreibvorgang abgelehnt. Commit: `b8b5995`.

## Neue Testfälle

Drei Tests wurden an `tests/backup-v4-journal.test.cjs` angehängt (Commit `4c66636`):
1. Fehlender Snapshot-Schlüssel `documents` → `Ungültiges Journal`.
2. Übergroßer JSON-String (17 MiB Zeichen; Schätzung >32 MiB) → `Journal zu groß`.
3. Zyklische Objektstruktur → `Journal nicht serialisierbar`.

Alle drei Fälle müssen vor dem Öffnen der IndexedDB abbrechen.

**Ausführungsstatus: Die drei neuen Tests wurden noch nicht ausgeführt.** Die bisher nachgewiesenen 8 Journal-Mock-Tests und 5 gesonderten Transaktionsfehler-Tests bleiben davon getrennt. Kein CI- oder Browsertest durchgeführt.

## Bekannte Grenzen

Die Größenprüfung basiert weiterhin auf `JSON.stringify(record).length * 2`. Dies ist eine grobe Schätzung für JSON-Daten und **keine verlässliche Größen- oder Vollständigkeitsprüfung für Blob, ArrayBuffer, TypedArrays oder andere per Structured Clone gespeicherte Binärdaten**. Auch die inneren Datentypen der drei Snapshots werden noch nicht validiert. Deshalb ist das Journal noch nicht für reale Dokumente/Fotos oder echte Haushaltsdaten freigegeben.

## Nächster Schritt

Tests tatsächlich ausführen, danach einen passenden Snapshot-Vertrag für Blob/Binärdaten und eine robuste Größenprüfung festlegen. Browser-Reload- und Mehrtab-Test bleiben offen; kein Deploy, keine Änderung an `main` oder der laufenden App.
