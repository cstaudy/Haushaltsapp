# Haushaltsapp – Masterplan und Übergabe (19.11.2026)

> **Status:** Planung und Bestandsaufnahme. Keine Freigabe für echte Finanzdaten. Dieser Branch ändert weder die Render-Demo noch produktive Daten.

## 1. Ziel und Produktgrenzen

Eine einfache, barrierearme und zuverlässige Haushaltsapp für iPhone/Android, später PC/Tablet. Einfache Standardansicht, optionale erweiterte Funktionen. Zwei private Pilotzugänge, später freiwillig ein gemeinsamer Haushalt; private Daten werden nicht automatisch geteilt. Manuelle Kontoführung, keine Banking-App, keine Bankzugänge und keine Überweisungen.

**Leitlinien:** Integer-Centbeträge, nachvollziehbare Buchungen und Korrekturen, sichere Datenmigrationen, Datenschutz und Zugriffsschutz, verständliche Sprache und gute Bedienbarkeit.

## 2. Tatsächlicher Bestand

- `public-demo/`: statische Render-Demo unter https://haushaltsplaner-vorschau.onrender.com; Daten lokal im jeweiligen Browser, keine bestätigte Synchronisierung.
- `mobile/`: Expo/React Native, lokale SQLite-Finanzfunktionen, Belege, Buchungsjournal, Budgets.
- `backend/`: Entwicklungs-API für private/gemeinsame Daten und geschlossenen Zwei-Personen-Pilot; **nicht** als produktiv sicher freigegeben.
- `docs/UEBERGABE.md`, `docs/ENTWICKLUNGSPLAN.md`: bestehende technische Historie, bei jedem Schritt aktualisieren.
- Auf dem iPhone ist die Browser-Demo nutzbar; ein JSON-Export ließ sich über iOS „Teilen → In Dateien sichern“ ablegen. **Nicht nachgewiesen:** vollständiger Inhalt inkl. Fotos, Verschlüsselung, Wiederherstellung auf einem zweiten Gerät.
- Separate lokale Prototypen V1–V10 und Menüentwurf sind **keine** integrierte Live-Funktion. Keine produktive Backup-Abnahme behaupten.

## 3. Verbindliche Reihenfolge

### Phase 1 – Bestand, Sicherung, Wiederherstellung (JETZT)

- [ ] Aktuelle Render-Demo und Quellcode `public-demo/` systematisch inventarisieren: Speicherorte, Datenfelder, Belege, Import/Export und Navigation.
- [ ] Risiken und Datenschutzgrenzen dokumentieren, nur erfundene Testdaten verwenden.
- [ ] Ein zentraler Bereich **Mehr → Datensicherung** statt Backup-Aktionen auf mehreren Seiten.
- [ ] **Vollständiges Backup inklusive Belegfotos** als Standard; Datenexport ohne Fotos und Restore unter „Weitere Optionen“.
- [ ] Exportformat versionieren; sämtliche Konten, Buchungen, Fixkosten, Kategorien, Einstellungen, Historie, Vertragsprüfungen, Belegdateien **und Belegzuordnungen** erfassen.
- [ ] Konsistente Momentaufnahme, Integritätsprüfung, Dateigrößen- und Fehlerbehandlung, klare Statusmeldungen.
- [ ] Verschlüsseltes Backup-Konzept mit überprüfter Entschlüsselung und dokumentiertem Passwortverlust-Risiko.
- [ ] iPhone-Speicherweg erklären („Teilen → In Dateien sichern“), tatsächliches Vorhandensein der Datei prüfen; iCloud ist keine unabhängige zweite Sicherung.
- [ ] Restore zunächst **isoliert**, danach auf zweitem Gerät; niemals ungefragt überschreiben.
- [ ] Testfälle: leerer Haushalt, mehrere Konten, Centgenauigkeit, viele Buchungen, Foto-/PDF-Belege, beschädigte Datei, falsches Passwort, doppelte Imports, Gerätewechsel.
- [ ] **Abnahme:** Vollständiger Export vom iPhone und erfolgreiche Wiederherstellung aller Daten inkl. Belegzuordnungen auf zweitem Gerät, mit dokumentiertem Soll-Ist-Vergleich.

### Phase 2 – Zentrale Speicherung und Synchronisierung

- [ ] Zielarchitektur zwischen SQLite, Browser-Demo und Render-Backend abstimmen; keine parallelen widersprüchlichen Wahrheiten.
- [ ] Getrennte Haushaltsdatenbank und Berechtigungen, Schema-/Migrationsstrategie, Verschlüsselung/Secrets.
- [ ] Synchronisierung, Offline-Warteschlange, Konflikte, Idempotenz, sichere Sitzungen, private/gemeinsame Daten.
- [ ] Automatische Backups **plus** getestete Wiederherstellung; Monitoring und Aufbewahrung.
- [ ] Kosten und Änderungen an der vorhandenen CFS-Zockt-Postgres-Instanz **vorher ausdrücklich freigeben lassen**.

### Phase 3 – Finanzfunktionen

- [ ] Konten, Einnahmen, Ausgaben, Umbuchungen, Fixkosten, Abos, Budgets, Sparziele, Auswertungen.
- [ ] Storno/Korrektur mit Historie, Abgleich, Wiederholungen, Intervalle und Fälligkeiten.
- [ ] Tests: Centgenauigkeit, keine Doppelbuchungen, korrekte Salden und Monatsgrenzen.

### Phase 4 – Belege

- [ ] Foto/PDF aufnehmen, zuordnen, suchen, anzeigen, korrigieren, exportieren, löschen.
- [ ] Speicherverbrauch, Dateitypen, Berechtigungen, Datenschutz und Wiederherstellung testen.

### Phase 5 – Bedienbarkeit

- [ ] Mobile-first, klare Navigation, einfache Standardansicht und optionaler Expertenbereich.
- [ ] Hilfetexte, verständliche Fehlermeldungen, gute Touch-Bedienung und Barrierefreiheit.

### Phase 6 – Sicherheit und Datenschutz (parallel zu allen Phasen)

- [ ] Authentifizierung, Autorisierung, Least Privilege, Transportverschlüsselung, sichere Geheimnisse.
- [ ] Datensparsamkeit, Auskunft/Export/Löschung, Aufbewahrung, Dokumentation, Prüfung von DSGVO-Pflichten und Auftragsverarbeitung.
- [ ] Sicherheits- und Negativtests; keine pauschale DSGVO-Konformität behaupten.

### Phase 7 – Gerätetests

- [ ] iPhone, Android, Desktop/Tablet, Offline-Verhalten, Browserwechsel, Update und Geräteverlust.
- [ ] Zwei-Personen-Pilot erst nach Sicherheitsfreigabe; keine echten Finanzdaten vorher.

### Phase 8 – Veröffentlichung und Wartung

- [ ] Releaseprozess, Monitoring, Fehlerbehebung, Support, Dokumentation, regelmäßige Restore-Proben.

## 4. Arbeitsregel für jeden Entwicklungsschritt

1. Ausgangsstand und offene Risiken lesen.
2. Eine kleine Änderung auf separatem Branch durchführen.
3. Passende automatisierte Tests und, wo erforderlich, echte Gerätetests ausführen.
4. Nur belegte Testergebnisse als erfolgreich markieren.
5. `docs/UEBERGABE.md` und `docs/ENTWICKLUNGSPLAN.md` fortschreiben; Commit/Branch und nächsten Schritt dokumentieren.
6. Kein Live-Deploy, keine Datenmigration, kein Löschen und keine Kosten ohne klare Freigabe.

## 5. Unmittelbar nächster technischer Schritt

**`public-demo/` untersuchen**, insbesondere den aktuellen Code der Export- und Importfunktionen, lokale Speicherung/IndexedDB, Belegformat und Navigation. Daraus eine konkrete Dateninventur und einen minimalen sicheren Integrationsplan erstellen. Erst danach den zentralen Backup-Bereich implementieren.

## 6. Übergabetext für einen neuen Chat

> Arbeite am privaten GitHub-Repository `cstaudy/Haushaltsapp`. Lies zuerst `docs/MASTERPLAN-UND-UEBERGABE-2026-11-19.md`, `docs/UEBERGABE.md`, `docs/ENTWICKLUNGSPLAN.md` und `README.md`. Aktueller Planungsbranch: `docs/phase1-sicherung-uebergabe-2026-11-19`. Beginne mit der Inventur von `public-demo/` und den Export-/Import-/Belegfunktionen. Ändere keine Live-Daten, keine CFS-Zockt-Datenbank und deploye nichts ohne Freigabe. Nur synthetische Testdaten. Arbeite kleinschrittig, teste, dokumentiere jede Änderung in den beiden bestehenden Übergabedateien und nenne nach jedem Schritt Branch, Commit und offene Risiken.
