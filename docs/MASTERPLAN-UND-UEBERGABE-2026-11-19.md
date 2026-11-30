# Haushaltsapp – Masterplan und Übergabe (19.11.2026)

## Aktualisierte dauerhafte Arbeitsfreigabe 27.11.2026

Die frühere Formulierung, nach jedem Arbeitspaket auf eine weitere Freigabe zu warten, ist für den aktuellen Generalauftrag aufgehoben. Alle sieben Phasen dürfen innerhalb der bestehenden Sicherheitsgrenzen selbstständig bearbeitet, getestet, dokumentiert, committed und auf den freigegebenen Entwicklungsbranch gepusht werden. Produktionsaktivierung, Migration, Deployment, Force-Push, `main`, echte Finanzdaten, kostenpflichtige Dienste und automatische Löschung bleiben ausgeschlossen. Die aktuelle Matrix befindet sich in `docs/ABNAHMEMATRIX-7-PHASEN.md`.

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
# Übergabe – Neon-Cloud-Storage-Test 26.11.2026

## Ergebnis

PASS: Neon-MCP ist autorisiert und greift ausschließlich auf `green-rice-05247782` / `br-quiet-base-bgggo9zw` zu. Rollenattribute und private Buckets wurden geprüft. Die zuvor fehlenden testbranchgebundenen Runtime-Rechte und atomaren Verifikationsfunktionen wurden gemäß Vorlagen eingerichtet. Lokale Backend-Suite: 56/56 PASS.

FAIL: Kein fachlicher TLS-/Rollenfehler festgestellt. Ein erster Testlauf wurde korrekt wegen gepooltem Host blockiert; der direkte Host wurde danach korrekt akzeptiert. Der nächste Lauf scheiterte lokal mit `EACCES` beim Netzwerkzugriff.

BLOCKED: Der echte synthetische Upload-/Restore-Test darf nicht mit Secrets in Kommandoargumenten außerhalb der Sandbox wiederholt werden. Es fehlt ein sicher nutzbarer lokaler Secret-Store oder eine interaktive geschützte Eingabe in der erlaubten Ausführungsumgebung.

NOT_RUN: tatsächlicher S3-Upload/Download, Byteintegrität, Entschlüsselung und Wiederherstellung gegen Neon; produktive Aktivierung, Deployment, Push und Merge.

Die kurzlebigen Test-Credentials wurden nur transient erzeugt/verwendet; es wurden keine Passwörter, Schlüssel oder URLs mit Secretwerten in Git, Chat oder Projektdateien geschrieben.

## Nachprüfung 26.11.2026

PASS: Neon-MCP-Rollenprüfung, Storage-Verfügbarkeit, private Buckets, RLS/Forced-RLS, Security-Definer-Funktionen, Runtime-EXECUTE-Rechte sowie column-level INSERT-Rechte wurden erneut geprüft. Backend-Login über Neon-MCP als `haushaltsapp_cloud_backend` ist erfolgreich.

PASS: Lokale Regression 586/586; Backend 56/56; PowerShell-Parser und `-ValidateOnly` PASS.

Historischer Zwischenstatus: Der echte S3-/PostgreSQL-Prozesslauf war bis zur CLI-Alternative blockiert, weil Neon-MCP Einmal-Secrets nicht sicher an einen lokalen Secret-Store übergeben konnte. Dieser Status ist durch die nachfolgende CLI-Provisionierung aufgehoben.

## Abschluss der CLI-Alternative – 26.11.2026

PASS: Neon CLI 9.10.0 wurde per Browser-OAuth authentifiziert und im Windows-Keyring gespeichert. Die lokale CLI hat das Passwort der bestehenden Testrolle zurückgesetzt und ein bereits vorhandenes, nicht abgelaufenes Storage-Credential verwendet. Die Werte wurden direkt in den Windows Credential Manager geschrieben; keine Klartextdatei und kein Kommandoargument enthielt Secrets.

PASS: Der echte Lauf gegen den direkten Neon-Host mit aktivierter TLS-Zertifikats- und Hostnamenprüfung meldete `PASS: synthetic encrypted backup flow completed; objects=4` und Exit-Code 0. Die synthetischen Daten wurden verschlüsselt übertragen, heruntergeladen, bytegenau und per SHA-256 geprüft, entschlüsselt und wiederhergestellt. Manipulation, falscher Schlüssel und fremde Identität wurden abgewiesen. Es erfolgte keine automatische Löschung.

PASS: Storage-Nachprüfung zeigt zwei Backup-Objekte, ein Receipt-Objekt und ein Document-Objekt. PostgreSQL enthält zwei verifizierte synthetische Dateien und ein vollständiges synthetisches Backup; das unvollständige Negativtest-Backup blieb erhalten.

PASS: Die Abweichung `598` versus `586` ist aufgeklärt: 586 Tests stammen aus 67 `*.test.cjs`-Dateien; 598 Tests aus allen 70 Testdateien einschließlich drei `*.test.mjs`-Dateien mit zusammen 12 zusätzlichen Tests.

## Abschluss der Folgearbeiten - 26.11.2026

PASS: Die SQL-Verifikation wurde gehärtet und der vorherige `complete`/`pending`-Widerspruch ohne Löschung bestehender Testobjekte behoben. Manifest-Hash und Byte-Gesamtsumme werden zusätzlich SQL-seitig geprüft.

PASS: Der erste echte verschlüsselte Neon-Test ist bestätigt: vier private Objekte, 581 Bytes, vollständiger Backup-Satz, Download, Entschlüsselung, Integrität, Restore und Benutzertrennung. Die Negativtest-Objekte bleiben erhalten.

PASS: Der Cloud-Backup-Kern bleibt hinter `CLOUD_BACKUP_FEATURE_ENABLED=0` und `EXPO_PUBLIC_CLOUD_BACKUP_FEATURE_ENABLED=0`. Er deckt Snapshot, Fortschritt, Unterbrechungen, Intervalle, WLAN-Gate, Speicherverbrauch, Restore-Vorschau und ausdrückliche Bestätigung ab.

PASS: Die geräteunabhängige Schlüsselwiederherstellung ist als PBKDF2-SHA-256/AES-256-GCM-Hülle vorbereitet. Windows Credential Manager ist nur lokales Entwicklungswerkzeug.

PASS: **877/877** Regressionstests bestanden. NOT_RUN bleiben reale Android-/iOS-Geräteabnahme, produktive Aktivierung und Deployment.

## Folgephase UI und SQL-Integrität - 26.11.2026

PASS: Der Manifest-Hash wird in Neon unabhängig aus den registrierten Parts neu berechnet. `complete_backup` sperrt die Backup-Zeile gegen konkurrierende Abschlüsse; nach Abschluss verhindern Trigger Änderungen an Backup-Satz, Parts und verifizierten Backup-Objekten.

PASS: Browser- und Mobile-UI sind hinter deaktivierten Flags vorbereitet. Die Identität kommt nicht aus der UI, sondern muss über einen injizierten authentifizierten Controller geliefert werden. Der Kern überträgt ausschließlich verschlüsselte Bytes.

PASS: Snapshot und Restore-Vorschau umfassen Finanzdaten, Konten, Buchungen, Kategorien, Budgets, Sparziele, wiederkehrende Buchungen, Haushalte, Belege, Dokumente und Einstellungen sowie Outbox/Konflikte.

PASS: **20/20** gezielte neue Tests und **886/886** Gesamtregression bestanden. NOT_RUN: reale Android-/iOS-Geräteabnahme mangels installierter Mobile-Toolchain.
## Fortschreibung 26.11.2026

- **PASS:** Legacy-Version 1 für die beiden vorhandenen vollständigen Backups bleibt lesbar; neue Backups schreiben Manifest-Version 2. Die SQL-Prüfung wählt den Hashalgorithmus ausschließlich über die gespeicherte Version.
- **PASS:** Tabellenspezifische Immutability-Trigger, `FOR UPDATE`, Runtime-Rechte, Benutzertrennung und unabhängige Manifest-/Byte-Prüfung sind auf `green-rice-05247782` / `br-quiet-base-bgggo9zw` aktiv.
- **PASS:** Aktueller synthetischer Neon-E2E-Lauf mit Exit-Code 0 nach Triggerkorrektur; keine automatische Löschung. Der Branch enthält absichtlich auch negative/pending Testobjekte.
- **PASS:** Backend-HTTP-Transport und Browser-/Mobile-Clienttransport sind implementiert und gezielt getestet; Cloud bleibt hinter den Flags deaktiviert.
- **PASS:** Expo Doctor 18/18 und Webexport bestehen; ADB ist verfügbar.
- **NOT_RUN:** physischer Android-Lauf und iOS-Lauf unter Windows. Keine Produktivmigration oder Aktivierung.
- Normale Pushes auf `integration/complete-haushaltsapp-consolidation` sind ausdrücklich freigegeben und werden nach bestandenen Tests selbstständig ausgeführt.
- Force-Push, Push/Merge nach `main`, Deployment und Produktivmigration bleiben ausgeschlossen.
- Expo SDK 58.1.0 und alle passenden Expo-Module sind installiert; `npm audit --omit=dev`: **0 vulnerabilities**.
-
## Fortschreibung 30.11.2026 – Beginn der Produktübertragung

Die kombinierte Designrichtung A+B+C ist durch die Auftraggeberfreigabe verbindliche Grundlage. Die echte App-Shell verwendet nun `Start · Finanzen · Erfassen · Planung · Mehr`; vorhandene fachliche Panels werden weiterverwendet. `mobile/src/designSystem.mjs` deckt Hell/Dunkel/System, vier Akzentfarben, gemeinsame Rollenfarben und de-AT-Euroformatierung ab. Der Darstellungsmodus wird geschützt lokal gespeichert.

Nachweis: 988/988 Gesamtregression, Expo-Webexport PASS, Mobile-Audit 0 vulnerabilities. Die Produktbedienung im Browser blieb im Web-SQLite-Initialzustand, Android/ADB war nicht startfähig und iOS ist unter Windows nicht ausführbar; diese Punkte bleiben NOT_RUN/BLOCKED. Die vollständige Unterpanel-Übertragung, Produkt-Screenshots und der vollständige Zwei-AVD-UI-Lauf sind die nächsten Gates.
