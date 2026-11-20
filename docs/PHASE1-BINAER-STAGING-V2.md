# Phase 1 – Größerer Umsetzungsschritt: Binär-Staging V2 (20.11.2026)

## Ergebnis im isolierten Entwicklungszweig

- `public-demo/backup-v4-binary-staging.js` (`1ba282d6`, `d0edc815`): Koordinator mit `stage(id, groups)`, `load(id)`, `clear(id)`. Dateien werden in neue Blobs kopiert; ein SHA-256-Manifest wird berechnet. Nach dem Speichern liest `stage()` die Daten **erneut aus dem Store** und prüft alle Prüfsummen, bevor Erfolg zurückgemeldet wird.
- `public-demo/backup-v4-binary-staging-store.js` (`84f0cb13`): eigenständige IndexedDB-Datenbank `haushaltsapp-demo-binary-staging-v2` mit Store `staged`. `commit` verwendet `add` statt `put`, um vorhandene Transaktionskennungen nicht zu überschreiben. Der Promise wird erst nach `transaction.oncomplete` erfüllt; Fehler und blockiertes Öffnen führen zur Ablehnung.
- `tests/backup-v4-binary-staging.test.cjs` (`2b2fc5ec`): acht synthetische Tests für Foto-/Dokument-Roundtrip, doppelte ID, beschädigte gespeicherte Datei, fehlendes Staging, Speicherfehler, Aufräumen, ungültige Eingaben und Kopierisolation.

## Ablauf

1. Binärdateien aus den Eingabegruppen kopieren.
2. Das bereits vorhandene Manifest-V2-Modul berechnet Größen und SHA-256-Werte.
3. Ein einzelner IndexedDB-`add`-Aufruf speichert den gesamten Staging-Datensatz einschließlich Blobs und Manifest **in einer Transaktion**.
4. Der Koordinator liest den gespeicherten Datensatz erneut und prüft das Manifest. Erst danach gibt `stage()` Erfolg zurück.
5. `load()` verweigert fehlende oder beschädigte Datensätze. `clear()` löscht nur nach erfolgreicher Integritätsprüfung.

## Status und Grenzen

**Tests neu angelegt, noch nicht ausgeführt.** Der Store hat noch keine eigene echte IndexedDB-/Browser-Testabdeckung; die acht Koordinator-Tests verwenden einen synthetischen In-Memory-Store. Der separate IndexedDB-Store ist Code, aber **nicht** mit der App, dem V1-Journal oder dem Recovery-Koordinator verbunden. Es gibt noch keinen vollständigen Transaktionszustandsautomaten, keine Integration der drei Haushalts-`localStorage`-Schlüssel und keine belastbare Crash-/Mehrtab-Prüfung.

Der erste Prototyp speichert Dateien und Manifest in **einem IndexedDB-Datensatz** statt in einer dedizierten Dateiablage mit Referenzen. Das ermöglicht einen atomaren Staging-Schreibvorgang, kann bei größeren Datensätzen aber Speicher- und Browsergrenzen berühren. Eine spätere Änderung der Speicherung erfordert einen expliziten Migrations- und Testschritt. Der Hash schützt vor unbeabsichtigter Beschädigung, nicht vor Manipulation durch einen Angreifer mit Zugriff auf Manifest und Datei.

**Keine Freigabe für echte Haushaltsdaten.** Keine UI-Integration, kein Deploy, `main` unverändert.

## Größere nächste Arbeitspakete

1. **Testpaket:** Alle Manifest- und Staging-Node-Tests aus dem aktuellen GitHub-Stand ausführen; einen automatisierten Test mit echter IndexedDB (z. B. Browserprofil) ergänzen. Auch Quota-/Abort-/Blocked-/Reload-Pfade prüfen.
2. **Recoverypaket:** Journal V2 mit Zuständen und verifizierter Staging-Referenz implementieren; Recovery unter exklusivem Lock, mit idempotenter Rücksetzung.
3. **Adapterpaket:** Drei Haushalts-`localStorage`-Schlüssel, Fotos und Dokumente in synthetischen Testadaptern abdecken. Nach Crash und Neustart vollständigen Zustand verifizieren.
4. **Freigabepaket:** Echte Browser-/Mehrtab-/iPhone-Tests, Verschlüsselungsentscheidung und unabhängige Sicherungsprüfung. Erst danach über Phase-1-Abschluss und Phase-2-Start entscheiden.
