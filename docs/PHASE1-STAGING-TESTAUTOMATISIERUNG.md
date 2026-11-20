# Phase 1 – Testautomatisierung für Binär-Staging (20.11.2026)

## In diesem Block umgesetzt

- Sieben zusätzliche synthetische IndexedDB-Adaptertests in `tests/backup-v4-binary-staging-store.test.cjs` (Commit `05daf11d`): Schreiben/Lesen/Löschen, doppelte ID, QuotaExceeded, Transaktionsabbruch, blockiertes Öffnen mit verspätetem Erfolg, fehlende IndexedDB, synchroner Open-Fehler.
- Neuer GitHub-Actions-Workflow `.github/workflows/phase1-isolated-tests.yml` (Commit `d5625555`): Node 22, `node --test tests/backup-v4-*.test.cjs`, nur Entwicklungszweig und manuell auslösbar.
- Bereits vorhandene acht Staging-Koordinator-Tests bleiben Teil des Testpakets. Die elf Manifest-Tests sind zuvor als lokal bestanden dokumentiert.

## Ehrlicher Teststatus

**Die sieben neuen IndexedDB-Tests und die acht Staging-Tests wurden in diesem Arbeitsschritt nicht ausgeführt.** Der Workflow wurde committed; ein GitHub-Actions-Ergebnis wurde noch nicht bestätigt. Ein lokaler direkter Abruf des privaten GitHub-Repositorys über `raw.githubusercontent.com` war in der Containerumgebung nicht möglich (DNS-/Netzwerkfehler). Keine Erfolgsquote für die neuen Tests behaupten.

Die Mock-Tests sind keine echte IndexedDB. Für den Phase-1-Abschluss fehlen echte Browserläufe mit Reload, Quota, Abbruch, Mehrtab-Konkurrenz und Prüfsummenvergleich.

## Wichtige Restaufgaben vor Phase 2

1. GitHub-Actions-Laufstatus und vollständige Testausgabe prüfen; Fehler beheben.
2. Staging- und Journal-V2-Zustandsautomat verbinden, inklusive exklusiver Sperre und idempotenter Wiederherstellung.
3. Haushalts-`localStorage`-Schlüssel, Foto- und Dokument-IndexedDB als konkrete Testadapter implementieren.
4. Echte Browser-/iPhone-Abnahme, Export-/Restore-Prüfung und Entscheidung zur Verschlüsselung dokumentieren.
5. Erst nach bestandener Abnahme Phase 1 schließen und Phase 2 starten.

**Unverändert:** Kein Deploy, keine Änderung an `main`, keine echte Finanzdatennutzung.
