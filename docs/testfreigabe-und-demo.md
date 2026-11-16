# Funktionsprüfung und lokaler iPhone-Demotest

Stand: 16. November 2026. Dies ist eine **Codeprüfung**, keine bestätigte iPhone- oder End-to-End-Abnahme.

## So kann die App ausprobiert werden
1. Auf dem Entwicklungsrechner das Repository `cstaudy/Haushaltsapp` klonen und Node.js installieren.
2. Im Ordner `mobile` `npm install` und `npx expo start` ausführen.
3. Auf dem iPhone **Expo Go** installieren und den angezeigten QR-Code öffnen (Rechner und iPhone müssen sich erreichen können). Die Kompatibilität der verwendeten Expo-SDK-Version mit der aktuell verfügbaren Expo-Go-Version ist vor Ort zu prüfen.
4. In der App **Mehr → Demo-Haushalt öffnen** wählen. Der getrennte Beispielhaushalt wird lokal mit fiktiven Konten, Buchungen, Budget und Fixkosten erstellt. Kein Benutzerkonto oder Bankzugang nötig.
5. Oben im Haushaltswähler zum eigenen Haushalt zurückkehren. Demoänderungen sind echte lokale Teständerungen im Demohaushalt, aber keine Banktransaktionen.

**Kein öffentlich bereitgestellter Testserver, kein TestFlight-Link, keine fertige IPA und keine Zugangsdaten vorhanden.** Für eine verteilbare iPhone-Testversion wäre ein EAS-/TestFlight-Build samt Apple-Entwicklerkonto, Signierung und Testgerätprüfung erforderlich. Keine echten Finanzdaten in den Prototyp eingeben.

## Abgleich gegen unsere Produktziele

| Thema | Code-Stand | Freigabe |
| --- | --- | --- |
| Bankneutrale manuelle Konten | Vorhanden, inklusive negativer Salden | iPhone-Test offen |
| Kontogebundene Einnahmen/Ausgaben | Vorhanden, atomare DB-Transaktion | Integrationstest offen |
| Umbuchungen ohne künstliche Einnahme/Ausgabe | Vorhanden, mit Storno | Integrationstest offen |
| Buchungsjournal und Storno | Vorhanden | Wechselwirkungen prüfen |
| Dokumente/Fotos/PDFs | Lokale Verknüpfung und Import | Dateiberechtigungen auf iPhone prüfen |
| Budgets, Kategorien, Fixkosten | Grundfunktionen vorhanden | Planung vs. Zahlung noch nicht vollständig getrennt |
| Sparziele und Einzahlungen | Grundfunktionen vorhanden | Mit Kontojournal abgleichen |
| Anpassbare Module | Grundfunktionen vorhanden | Ausblenden darf keine Daten verändern |
| Privater und gemeinsamer Haushalt | Getrennte lokale/Online-Ansätze | Synchronisation nicht fertig |
| Persistente Idempotenz | Nur kontogebundene Buchungen ohne Beleg und Umbuchungen mit gleicher Vorgangskennung | Nicht vollständig |
| Reale Bankanbindung | Nicht vorhanden und nicht zwingend erforderlich | Kein automatischer Bankimport |
| Login/Testkonto | Kein zentrales App-Testkonto; lokale Demo vorhanden | TestFlight-/Login-Flow offen |
| Vollständige Kontoabstimmung | Nicht vorhanden | Offen |
| Sicheres Backup/Wiederherstellen | Nicht nachgewiesen | Offen |

## Manuelle Testfälle
- Demo öffnen und Konten, Auswertungen, Budget und Fixkosten ansehen.
- Im Demohaushalt 10 € vom Giro- auf das Sparkonto umbuchen; beide Salden ändern sich um entgegengesetzte 1.000 Cent, die Gesamtsumme nicht.
- Umbuchung stornieren; beide Salden kehren zurück.
- 5 € Ausgabe auf dem Girokonto buchen, im Journal stornieren; Saldo kehrt zurück.
- 10 € Einnahme auf einem negativen Testkonto buchen; der negative Saldo wird weniger negativ.
- Eine Buchung mit PDF-Beleg erfassen; im Journal genau eine Ausgabe prüfen.
- Kontostand manuell korrigieren; Audit-Verlauf prüfen, keine zusätzliche Einnahme/Ausgabe.
- Mehrfach auf Speichern tippen und Netzwerk-/App-Abbruch simulieren; vor Freigabe muss derselbe Vorgang höchstens einmal gebucht werden.
- Haushalte wechseln; private und Demo-Daten dürfen sich nicht vermischen.
- Module ausblenden und wieder einschalten; Beträge und Daten müssen erhalten bleiben.

## Vor echtem Testbetrieb
1. Expo-/React-Native-Build und alle JS-Imports/JSX kompilieren; CI-Status prüfen.
2. SQLite-Integrationstests mit Wiederholung, Transaktionsabbruch, Storno und Migration auf vorhandenen Daten.
3. Belegbuchungen und nicht kontogebundene Buchungen ebenfalls idempotent machen.
4. Neustart-sichere ausstehende Vorgänge und sichere Backups.
5. Echte TestFlight-Verteilung und Testfeedback auf zwei iPhones.

**Freigabeentscheidung: nur lokaler Prototyp mit erfundenen Daten; noch keine produktive Finanz-App.**
