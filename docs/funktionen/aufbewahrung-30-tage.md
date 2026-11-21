# 30-Tage-Aufbewahrung – verbindliche Regel und sichere Umsetzung
Stand: 21.11.2026 · **Regel vom Auftraggeber festgelegt; automatische Löschung weiterhin deaktiviert**

## Verbindlicher Umfang
**Nur bereits entfernte, nicht mehr referenzierte lokale Belegdateien** können frühestens 30 × 24 Stunden nach dem dokumentierten UTC-Entfernungszeitpunkt bereinigt werden. Keine Löschung aktiver Finanzdaten: **niemals** aktive Belege, Buchungen, Konten, Haushalte, Benutzer, Backups oder gemeinsame Daten allein wegen ihres Alters löschen. Ein Dateiname ist kein Altersnachweis.

## Bereits implementiert – ohne Seiteneffekte
1. `mobile/src/phase3LocalFileRetention.mjs`: `RETENTION_DAYS=30`; vollständige Inventare, UTC-Zeitstempel, Referenzen aus allen Haushalten, Pfadsicherheit, Dubletten und Wartezeit werden rein lesend bewertet.
2. `phase3CleanupAuthorization.mjs`: prüft ausgewählte Retention-Metadaten gegen aktuellen Snapshot; keine Dateioperation.
3. **Neu:** `phase3CleanupExecutionGate.mjs`: verweigert Bereinigung bei anderem/unklarem Haushalt, aktiven/unklaren Schreibern, Backup/Restore, unvollständigem Inventar, fehlender Quarantäne oder fehlendem dauerhaftem Journal. Nur bei erneutem Erfolg der Autorisierungsprüfung ist das Ergebnis `eligible_for_quarantine_only`. Die Funktion löscht oder verschiebt **nichts**.
4. `phase3CleanupRecovery.mjs`, `phase3CleanupJournalPolicy.mjs` und weitere `phase3Cleanup*`-Module beschreiben absturzsichere Zustandsübergänge; physische Löschung ist nicht freigegeben.

## Vor einer späteren Automatik noch zwingend
- Eine einzige serialisierte Schreib-/Cleanup-Sperre für SQLite, Dateiablage, Haushaltswechsel, Import, Backup und Restore. Vor **jedem** Schritt Inventar, Rechte, Zeit und unveränderte Retention-Daten erneut lesen; keine vertrauenswürdigen Flags aus der UI übernehmen.
- Dauerhaftes SQLite-Journal und atomarer, geprüfter Umzug in eine private Quarantäne; Prüfsumme/Dateiidentität verifizieren. Neustart-/Absturz-Recovery und Wiederherstellung bei wiederauftauchender Referenz; bei unklarem Zustand manuelle Prüfung.
- Endgültiges Entfernen nur nach separater erneuter Autorisierung, überprüfbarer Wiederherstellungssicherheit und dokumentierter Geräteabnahme. Der neue Gate-Status ist **keine Löschfreigabe**.
- Synthetische Testfälle: exakt 30 Tage ± 1 ms, Uhrzeit/UTC, aktive und fremde Referenzen, doppelte Dateien, beschädigte Metadaten, gleichzeitiger Import, Haushaltswechsel, Backup/Restore, Absturz nach Quarantäne und Rechteentzug.

## Testbefehle und ehrlicher Status
```sh
cd mobile
npm run test:retention-gate
npm run test:cleanup
```
- **Tatsächlich ausgeführt:** 13/13 isolierte JavaScript-Prüfungen der vier originalen GitHub-Quellfunktionen (V8-Ausführung ohne Node-Test-Harness), alle bestanden: gültiger Kandidat, aktive Referenz, Haushaltswechsel, Schreibvorgang, Backup, Inventar, Quarantäne, Journal, fehlende Datei, Duplikat, jüngeres Datum, zukünftige Uhrzeit, unsicherer Pfad.
- **NOT_RUN:** neue `node --test`-Datei im vollständigen Originalcheckout; komplette `test:cleanup`-Suite; SQLite-/Dateisystem-Integration; iOS-/Android-Gerätetest.
- Keine GitHub Actions gestartet, keine echte Datei gelöscht. Nach Originalcheckout TAP-Ergebnis und Commit-SHA dokumentieren.
