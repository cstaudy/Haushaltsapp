# 30-Tage-Aufbewahrung – Löschgrenzen

**Vorhanden:** `mobile/src/phase3LocalFileRetention.mjs` definiert `RETENTION_DAYS=30` und bewertet Kandidaten **nur lesend**. `phase3CleanupAuthorization.mjs` prüft eine ausgewählte Datei nochmals, führt aber **keine Löschung** durch. Weitere `phase3Cleanup*`-Module und Tests modellieren Audits/Recovery.

**Wichtig:** 30 Tage beziehen sich in diesen Bausteinen auf zuvor entfernte, nicht mehr referenzierte lokale **Belegdateien**. **Nicht** automatisch nach 30 Tagen Konten, Buchungen, Originalbelege, Backups, gemeinsame Haushaltsdaten oder Nutzerkonten löschen. Unklare Referenzen, andere Haushalte, veränderte Inventare oder fehlerhafte Zeitstempel blockieren die Freigabe. Kein Dateiname beweist ein Löschdatum.

**Vor echter Automatik erforderlich:** klare Nutzerentscheidung und Aufbewahrungsregel; transaktionale Quarantäne, Schutz vor parallelen Schreibvorgängen, wiederholte Berechtigungsprüfung, absturzsichere Wiederherstellung, Tests für Zeitzonen, Neustart, Haushaltswechsel, Backup und Geräte. **Kein automatischer Löschlauf wurde aktiviert.**
