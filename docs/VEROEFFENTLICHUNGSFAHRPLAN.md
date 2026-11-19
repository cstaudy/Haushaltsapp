# Veröffentlichungsfahrplan – Haushaltsapp

Stand: 19. November 2026. **Planungsdokument, keine Freigabebestätigung.** Die öffentliche Browser-Demo bleibt eine Vorschau für erfundene Testdaten.

## Verbindliche Bearbeitungsreihenfolge

| Phase | GitHub-Issue | Ziel | Freigabekriterium |
| --- | --- | --- | --- |
| 1. Zuverlässigkeit | [#28](https://github.com/cstaudy/Haushaltsapp/issues/28) | Datenintegrität, Speichern, Ändern, Entfernen, Backup | Kein stiller Datenverlust, automatisierte und manuelle Prüfungen bestanden |
| 2. Bedienung | [#29](https://github.com/cstaudy/Haushaltsapp/issues/29) | Verständliche, barrierearme Abläufe | CRUD- und mobile Bedienungsfälle nachvollziehbar abgenommen |
| 3. Zukunftsplanung | [#30](https://github.com/cstaudy/Haushaltsapp/issues/30) | Kredite, Verträge, Fristen, Prognosen | Rechen- und Fristentests bestanden; Annahmen nachvollziehbar |
| 4. Veröffentlichung | [#31](https://github.com/cstaudy/Haushaltsapp/issues/31) | Sicherheit, reale Geräte, Beta, Freigabe | Dokumentierte Go/No-Go-Entscheidung nach Sicherheits- und Gerätetests |

## Arbeitsregel
1. Immer das erste noch offene Issue in dieser Reihenfolge bearbeiten.
2. Für jeden abgeschlossenen Checklisteneintrag Code/Tests/Prüfnachweis im Issue verlinken.
3. Nach einer Änderung automatisierte Tests und – falls relevant – die Render-Bereitstellung prüfen; **Live-Status ersetzt keinen echten Gerätetest**.
4. Kritische Fehler in Phase 1 blockieren alle späteren Phasen.
5. Keine echten Finanzdaten in der öffentlichen Vorschau oder in Testprotokollen verwenden.
6. Release erst nach ausdrücklich dokumentierter Freigabeentscheidung aus Phase 4.

## Aktuelle bekannte Blockade
- [#7](https://github.com/cstaudy/Haushaltsapp/issues/7): GitHub Actions Jobs ohne Runner/Schritte; vor Release nachweisbar beheben oder gleichwertige Pipeline belegen.

## Fachliche Quellen
- [Finanzmodell und Produktarchitektur](finanzmodell-und-produktarchitektur.md)
- [Produktprinzipien und Qualitätskriterien](produktprinzipien-und-qualitaetskriterien.md)
- [Testfreigabe und Demo](testfreigabe-und-demo.md)

## Status
**Phase 1 ist der nächste Arbeitsschritt.** Keine Phase gilt allein durch Erstellung des Issues als abgeschlossen.
