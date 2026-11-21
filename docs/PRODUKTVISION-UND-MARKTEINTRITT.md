# Produktvision und Weg zur vermarktbaren Haushalts-App

Stand: 21.11.2026 · **Strategie, keine Behauptung einer fertigen oder sicheren Produktions-App**

## Ziel
Eine alltagstaugliche, verständliche und vertrauenswürdige Finanz-App für Einzelpersonen und gemeinsame Haushalte: Buchungen, Budgets, Sparziele, Belege, Spracheingabe, Gerätewechsel und Datensicherung. Langfristig ein wirtschaftlich tragfähiges Produkt. „Besser als alle anderen“ ist eine Ambition, keine nachgewiesene Eigenschaft.

## Leitprinzipien
1. Datenintegrität vor Funktionsmenge: keine verlorenen, duplizierten oder unbemerkt überschriebenen Buchungen.
2. Sicherheit und Datenschutz als Grundfunktion: Zugriffstrennung, Export und verständliche Wiederherstellung nicht nur gegen Bezahlung.
3. Offline-first, nachvollziehbare Synchronisierung, explizite Konflikte.
4. Keine automatisch gespeicherten Sprach-/KI-Buchungen ohne Bestätigung.
5. Keine echten Finanzdaten oder kommerzielle Vermarktung vor Sicherheits- und Restore-Abnahme.
6. Kleine, nachweislich getestete Releases statt ungeprüfter Großumbauten.

## Reihenfolge und Freigabekriterien
| Phase | Lieferumfang | Nachweis / Freigabe |
|---|---|---|
| 0 – Bestand stabilisieren | Architektur, Abhängigkeiten, Quellcode- und Testinventar, Duplikatbefund | Originaltests reproduzierbar; offene Defekte erfasst |
| 1 – Kernnutzen | Einnahmen/Ausgaben, Konten, Haushalte, Budgets, Fixkosten, Suche | Rechenfälle, Centgenauigkeit, Persistenz und Negativtests auf echten Geräten |
| 2 – Vertrauen | Verschlüsselungs-/Schlüsselkonzept, Zugriffstrennung, Backup/Restore, Export, Fehlerbehandlung | Restore auf zweitem Gerät, beschädigte Backups, Offline-/Konfliktfälle, dokumentierter Threat Model Review |
| 3 – Komfort | Sprache-zu-Text, bestätigte Buchungsentwürfe, einfache lesende Finanzfragen, Belege | Dialekt-/Betrags-/Datums-Tests, Berechtigungen, Datenschutz, keine stillen Buchungen |
| 4 – Beta | iOS/Android-Tests, Onboarding, Support-/Fehlerkanal, verständliche Datenschutzhinweise | Freiwillige Testpersonen, dokumentierte Fehler, messbare Nutzung, kein kritischer Datenverlust |
| 5 – Markteintritt | Pricing-Test, App-Store-Compliance, Zahlungs-/Steuer-/Rechtsprüfung, Betriebsmonitoring | Erst nach Nutzerfeedback, Sicherheitsprüfung und expliziter Freigabe |
| 6 – Wachstum | Mehrgeräte-Sync, intelligente Auswertungen, optionale Automatisierung | Nachgewiesene Nachfrage, belastbare Betriebskosten und Regressionstests |

## Mögliche Differenzierung
- Schnellste Erfassung im Alltag: Tippen, Diktieren, Beleg und wiederkehrende Buchungen.
- Einzel- und Paarhaushalte mit klarer Privatsphäre.
- Verständliche Salden, Monatsvergleiche, Sparziele und Erklärungen.
- Verlässliche Wiederherstellung beim Gerätewechsel.
- Transparenz darüber, welche Daten lokal bleiben und welche optional synchronisiert werden.

## Geschäftsmodell (Hypothese, keine Preisentscheidung)
- Kostenlose Kernversion mit Buchungen, Kategorien, Grundbudgets und lokalem Export/Restore.
- Optionale kostenpflichtige Komfortfunktionen: fortgeschrittene Auswertungen, Automatisierungen, erweiterte Mehrgeräte-Dienste.
- Beispielpreis **3,99 EUR/Monat**, nur als Testhypothese; Preisbereitschaft, Wettbewerber und Plattformgebühren vor Entscheidung prüfen.
- Umsatz ist nicht Gewinn. Vor Vermarktung: Umsatzsteuer, Store-Gebühren, Hosting, KI-API, Support, Rückerstattungen, Datenschutz-/Rechtsberatung und Ausfallkosten kalkulieren.
- Kein Werbe- oder Datenverkaufsgeschäft als Default; keine Monetarisierung sensibler Finanzdaten.

## Sicherheits- und Betriebscheckliste
- Datenflussdiagramm, Bedrohungsmodell, minimal nötige Berechtigungen, Secret-Handling und Abhängigkeitsprüfung.
- Passwort-/Session-Sicherheit, sichere Schlüsselablage, Transportverschlüsselung, Zugriffskontrolle pro Haushalt, Schutz vor Datenlecks.
- Backup-Versionierung, Integritätsprüfung, Wiederherstellung mit falschen/defekten Dateien, unabhängige Wiederherstellungsprobe.
- Synchronisierung mit Idempotenz, Konfliktauflösung und nachvollziehbaren Löschungen.
- Datenschutz-/Aufbewahrungs-/Löschkonzept, Datenexport, klare Einwilligungen für externe Spracherkennung.
- Geräte-E2E, Last-/Fehler-/Offline-Tests, Release-/Rollback-Plan, Support-Prozess.
- Sicherheitsprüfung und juristische Prüfung vor öffentlichem Verkauf; keine absolute Sicherheitsgarantie.

## Nächste konkrete Schritte
1. Die vorhandenen Originaltests und das E2E-Abnahmeprotokoll ausführen; keine Produktfreigabe vor belastbaren Ergebnissen.
2. Den neuen Sprachparser mit synthetischen Fällen testen; Mikrofon und Bestätigung erst danach integrieren.
3. Eine kleine Beta-Zielgruppe und drei konkrete Probleme definieren; Feedback zu Nutzen und Zahlungsbereitschaft erheben.
4. Nach Freigabe Kosten-/Preis- und Datenschutzkonzept konkretisieren.

## Grenzen / aktuelle Lage
Das Repo umfasst mobile Expo-App, Browser-Demo und Entwicklungsbackend mit getrennten Datenwelten. Keine bestätigte produktionsreife End-to-End-Synchronisierung, keine vollständige native E2E-Abnahme, kein geprüfter kommerzieller Release. Kein GitHub Actions, kein Render-Deploy ohne Erlaubnis, kein Merge in main, keine Löschung von Altbeständen ohne Prüfung.
