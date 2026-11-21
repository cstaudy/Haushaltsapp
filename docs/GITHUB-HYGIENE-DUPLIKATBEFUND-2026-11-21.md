# GitHub-Hygiene: nachgewiesene Dokumentationsüberschneidung
Stand: 21.11.2026 · Analyse auf Branch `plan/phase2-zentrale-speicherung-2026-11-20`

## Messung
- `docs/UEBERGABE.md`: 186.114 Zeichen, 1.169 Zeilen; Blob-SHA `1ef026d649404d86d8f33914c1d40d7bf7008d85`.
- `docs/ENTWICKLUNGSPLAN.md`: 129.479 Zeichen, 1.166 Zeilen; Blob-SHA `11469969c5f45a95e54c131ec3e04a3fd9d01fe5`.
- Vergleich: Zeilen nach `trim()` exakt verglichen, nur Zeilen mit mindestens 80 Zeichen berücksichtigt.
- **86 unterschiedliche lange Zeilen** kommen **wortgleich in beiden Dateien** vor, davon **79 mit mehr als 300 Zeichen**; zusammen **39.998 Zeichen** einmalig gezählter, dateiübergreifend duplizierter Inhalt.
- Keine doppelte lange Zeile innerhalb einer der beiden Dateien nachgewiesen.
- Diese Messung ist **kein** Nachweis, dass die Zeilen ohne Referenz-/Kontextverlust gelöscht werden dürfen. Es wurden keine Dateien oder Zeilen entfernt.

## Entscheidungsvorlage
1. Die beiden großen Dokumente **vorerst als historische Referenz behalten**. Besonders Backup-, Restore-, Test-, Commit- und Sicherheitsnachweise nicht blind entfernen.
2. `docs/GESAMTENTWICKLUNGSPLAN-UND-CHAT-UEBERGABE.md` ist der einzige aktuelle Status- und Chat-Einstieg. Neue identische Fortschrittsabsätze **nicht parallel** in beide alten Dateien schreiben.
3. Bei vollständigem Checkout eine zeilen-/abschnittsbasierte, reproduzierbare Deduplizierungsvorschau erzeugen. Die 86 Zeilen nach Abschnitt, Verweisen und chronologischer Abhängigkeit prüfen.
4. Erst nach Sicherung des Originalinhalts, Linkprüfung und bestandenem Testlauf einen **kleinen** separaten Dokumentations-Bereinigungscommit erwägen. Vorher/Nachher-Diff und Rückfall-SHA aufzeichnen.
5. Speichererwartung: Eine Löschung aus dem aktuellen Arbeitsbaum verkleinert **nicht automatisch** die bestehende Git-Historie. Kein History-Rewrite.

## Weitere Befunde und Blockaden
- Branchsuche: 40 Branches; vollständige Pagination ergab keine weitere Seite. Nur PR #38 offen (Draft).
- Direkter Git-Checkout in der aktuellen Testumgebung: `Could not resolve host: github.com`; Node v22.16.0 ist verfügbar. Die Originalsuite und der neue SHA-256-Dateiprüfer konnten deshalb noch nicht auf einem vollständigen Checkout ausgeführt werden.
- `main` enthält neuere Sicherheits-/Belegkorrekturen. Kein pauschaler Merge oder Branch-Delete.
- **Nächster konkreter Schritt:** vollständigen Checkout/Testzugang herstellen; `node scripts/audit-repository-hygiene.cjs`, `cd backend && npm test` auf `main` und `node backend/phase2-check.cjs` auf Entwicklungsbranch ausführen. Danach geprüfte Dateikandidatenliste und E2E-Szenarien.

## Abnahme
Ein Dokumentationsabschnitt gilt erst als bereinigt, wenn sein Inhalt im Archiv auffindbar bleibt, interne Verweise funktionieren und ein Git-Diff die gezielte Entfernung zeigt. Eine App-Funktion gilt erst nach Originaltests und echten Geräte-/Browser-E2E-Tests als abgenommen.
