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

## Installierbare App und freiwillige Store-Bewertungen (Zielbild, noch nicht umgesetzt)

**Produktentscheidung:** Android- und iPhone-App sind die Hauptprodukte. Die Browser-Demo ist ergänzend und kein Ersatz für die native Geräteabnahme. Expo ist das Entwicklungswerkzeug; ein späterer Store-Build soll ohne Expo Go nutzbar sein. Zuerst interner Android-Testbuild, dann iOS-Testbuild; Veröffentlichung jeweils erst nach Freigabe.

### Release-Gates vor öffentlicher Veröffentlichung
1. **Technik:** reproduzierbarer Originalcheckout, `npm ci`, vollständige Tests, installierbarer Android-/iOS-Build und dokumentierte Tests auf echten Geräten.
2. **Finanzdaten:** Centgenauigkeit, keine Duplikate/Verluste, sichere Wiederherstellung und Gerätewechsel; Zwei-Geräte-Synchronisierung samt Offline-/Konfliktfällen nachgewiesen.
3. **Privatsphäre:** Datenerfassung und -übertragung dokumentiert, verständliche Datenschutzhinweise, Datenlöschung/Export, Berechtigungen und externe Dienste geprüft.
4. **Betrieb:** Crash-/Fehlerkanal mit datensparsamer Diagnose, Supportkontakt, Release-/Rollback-Prozess, Store-Metadaten, Altersfreigabe und Plattformanforderungen geprüft.
5. **Freigabe:** ausdrückliche Entscheidung für Beta bzw. öffentlichen Store-Release; keine automatische Veröffentlichung und keine bezahlten Dienste ohne Zustimmung.

### Feedback und Bewertung – fair und freiwillig
- **Während interner Tests:** in der App einen freiwilligen, datensparsamen Weg für Problemberichte und Verbesserungsvorschläge vorsehen. Keine Finanzbuchungen oder sensiblen Inhalte automatisch an Support senden.
- **Erst nach stabilem öffentlichem Release:** optional die offiziellen systemeigenen In-App-Review-Mechanismen von Apple bzw. Google verwenden; ihre Verfügbarkeit und aktuellen Regeln vor Implementierung prüfen.
- **Keine Manipulation:** nicht nur zufriedene Personen ansprechen, keine Gegenleistung für Bewertungen, keine vorgegebene Sternezahl, keine wiederholten Pop-ups oder Blockade des Arbeitsablaufs.
- **Auslöser:** höchstens nach einer freiwillig abgeschlossenen, störungsfreien Nutzungssituation; nie beim Onboarding, bei Fehlern, nach Datenverlust, während einer Buchung oder direkt nach einer sensiblen Finanzaktion.
- **Messung:** freiwillige Rückmeldungen kategorisieren (Fehler, Verständlichkeit, Wunsch), priorisieren und mit Versionen/behobenen Problemen verknüpfen. Keine Erfolgsmeldung oder „Bewertung abgegeben“ annehmen, wenn die Store-API keine Bestätigung liefert.

**Nicht implementiert:** Store-Review-Prompt, Telemetrie, Support-Upload, öffentlicher Release. Die Entscheidung ist eine Roadmap und ausdrücklich kein Sicherheits- oder Marktreife-Nachweis.

## Nächste konkrete Schritte
1. Die vorhandenen Originaltests und das E2E-Abnahmeprotokoll ausführen; keine Produktfreigabe vor belastbaren Ergebnissen.
2. Den neuen Sprachparser mit synthetischen Fällen testen; Mikrofon und Bestätigung erst danach integrieren.
3. Eine kleine Beta-Zielgruppe und drei konkrete Probleme definieren; Feedback zu Nutzen und Zahlungsbereitschaft erheben.
4. Nach Freigabe Kosten-/Preis- und Datenschutzkonzept konkretisieren.

## Grenzen / aktuelle Lage
Das Repo umfasst mobile Expo-App, Browser-Demo und Entwicklungsbackend mit getrennten Datenwelten. Keine bestätigte produktionsreife End-to-End-Synchronisierung, keine vollständige native E2E-Abnahme, kein geprüfter kommerzieller Release. Kein GitHub Actions, kein Render-Deploy ohne Erlaubnis, kein Merge in main, keine Löschung von Altbeständen ohne Prüfung.
