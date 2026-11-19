# Verbindlicher Entwicklungsfahrplan – Haushaltsplaner für iPhone

**Stand:** 19.11.2026 · **Status:** angenommen als Arbeitsgrundlage im Entwicklungszweig, keine Produktivfreigabe.
**Ziel:** Eine übersichtliche, verständliche und detaillierte Haushalts-App für zunächst zwei getrennte private iPhone-Zugänge, später einen ausdrücklich freigegebenen gemeinsamen Haushalt. Keine Bankanbindung, Überweisungen oder automatische Buchungen.

## Feste Produktregeln

1. **Korrekte Finanzen:** Integer-Cent, keine erfundenen echten Beträge, klare Trennung von Kontostand, Ist-Buchung, Planung und Prognose. Umbuchungen sind keine Ausgaben.
2. **Import nur mit Zustimmung:** Datei lokal lesen, Zeilen mit Quelle und Konto anzeigen, Konflikte markieren, erst nach ausdrücklicher Bestätigung buchen. Niemals stillschweigend speichern.
3. **Privat bleibt privat:** Persönliche Konten und Belege werden nicht automatisch geteilt. Gemeinsame Daten nur nach ausdrücklicher Freigabe; Rechte müssen serverseitig durchgesetzt werden.
4. **Sicherheit vor Echtdaten:** Öffentliche Render-PWA ist eine ungeschützte Vorschau. Nur synthetische/anonymisierte Daten bis Zugriffsschutz, Backup und iPhone-Abnahme nachgewiesen sind.
5. **iPhone zuerst:** Klare Sprache, große Bedienelemente, nachvollziehbare Fehler, zugängliche Ansichten, Offline-Verhalten und sichere Wiederherstellung.
6. **Nachweis statt Behauptung:** Ein Arbeitspaket ist erst abgeschlossen, wenn konkrete automatisierte Tests und nötige manuelle iPhone-Tests dokumentiert sind.

## Phasen, Aufgaben und Abnahmekriterien

### Phase 0 – Verlässliche Entwicklungsbasis · P0
- [x] Render-Produktionszweig `main` wieder erfolgreich gebaut und als `live` bestätigt (Deploy `dep-dbv3bibm8hqs73aju7d0`, 18.11.2026 UTC).
- [ ] Entwicklungszweig mit allen PDF-Abhängigkeiten reproduzierbar bauen und vollständige Tests grün nachweisen.
- [ ] Render-Vorschau und Entwicklungszweig getrennt halten; keine unfertigen Funktionen ungeprüft mergen.
- [ ] Bestehende lokale Nutzerdaten, Migration und Offline-Cache bei jedem Release schützen.

**Abnahme:** Reproduzierbarer Build, Tests grün, keine Datenverluste beim Upgrade.

### Phase 1 – Kontoauszüge importieren · P0
- [x] Lokale CSV-Vorschau und strenger PDF-Textadapter vorhanden.
- [x] Experimentelle mehrseitige PDF.js-Textextraktion im Entwicklungszweig angelegt (bis 3 Dateien, PDF je 8 MB/60 Seiten).
- [ ] Synthetische mehrseitige PDFs tatsächlich mit PDF.js im Browser/iPhone testen; Build-Integration und Offline-Worker verifizieren.
- [ ] Realistische österreichische Banklayouts getrennt und sicher erkennen; unklare Beträge/Zeilen sichtbar lassen.
- [ ] Scans ohne Text mittels lokaler OCR als gesonderten, getesteten Pfad ergänzen.
- [ ] Doppelte/überlappende Buchungen und Buchungsidentität prüfen; unklare Fälle nicht zählen oder übernehmen.
- [ ] Buchungsvorschau je Konto/Monat mit nachvollziehbarer Auswahl und ausdrücklicher Einzel-/Sammelfreigabe ergänzen.
- [ ] Rückgängig-/Storno-/Fehlerfälle und Nachvollziehbarkeit prüfen.

**Abnahme:** Mehrseitige Testauszüge werden korrekt gelesen; keine Doppelbuchung, keine unbemerkte Kontostandsänderung, keine Speicherung ohne Zustimmung.

### Phase 2 – Belege fotografieren, hochladen und auslesen · P0
- [x] Kameraeingabe, Bildauswahl, OCR-Auslösefunktion und Belegzuordnung in der PWA vorhanden.
- [ ] iPhone-Kamera, Fotomediathek, Dateien, HEIC/JPEG/PNG und Fehlerfälle real testen.
- [ ] OCR-Bibliothek, Sprachdaten, Offline-/Netzwerkverhalten und Datenschutz kontrollieren; externe Ladeabhängigkeiten reduzieren.
- [ ] Händler, Datum, Gesamtbetrag und Steuerinformationen als **prüfbare Vorschläge** extrahieren; mehrdeutige Summen nicht raten.
- [ ] Beleg-PDFs und mehrseitige Dokumente gesondert unterstützen.
- [ ] Originalbild sicher speichern, anzeigen, exportieren und gezielt löschen; Speichergrenzen und Backup prüfen.
- [ ] Optional Beleg und Kontoauszugsbuchung abgleichen, ohne doppelte Ausgabe zu erzeugen.

**Abnahme:** Foto oder Datei auf echtem iPhone auswählen, lesbaren Vorschlag prüfen, bewusst übernehmen und später wiederfinden; Fehler verursachen keine Buchung.

### Phase 3 – Verständliches Dashboard und Navigation · P1
- [ ] Startseite mit Konten, bestätigtem Saldo, Einnahmen, Ausgaben, offenen Fixkosten und Budgetresten gestalten.
- [ ] Tatsächlich verfügbare Beträge, manuelle Startstände und Prognosen eindeutig kennzeichnen.
- [ ] Einheitliche Navigation: Übersicht, Buchungen, Belege, Auszüge, Fixkosten/Abos, Budgets, Mehr.
- [ ] Suche, Filter, Monatswechsel, leere Zustände und verständliche Warnungen integrieren.
- [ ] Barrierefreiheit, Textgrößen, Kontrast und Einhandbedienung auf iPhone prüfen.

**Abnahme:** Die wichtigsten Fragen sind ohne Fachwissen in wenigen Schritten beantwortbar.

### Phase 4 – Fixkosten, Abos und Budgetplanung · P1
- [ ] Verträge, Intervalle, Fälligkeiten, Änderungen und Kündigungsfristen konsistent verwalten.
- [ ] Vorschläge aus Auszügen nur nach Bestätigung in Fixkostenpläne übernehmen.
- [ ] Erwartete und tatsächliche Zahlungen sauber abgleichen; Fehlzuordnungen sichtbar machen.
- [ ] Variable Budgets, Kategorien, Monatsüberträge und Sparziele verständlich darstellen.

**Abnahme:** Planwerte und echte Buchungen werden nicht doppelt gerechnet.

### Phase 5 – Sicherheit, zwei Zugänge und gemeinsamer Haushalt · P0 vor Echtdaten
- [ ] Geschützte Anmeldung und sichere Sitzungen auf zwei iPhones Ende-zu-Ende nachweisen.
- [ ] Private Konten, Buchungen, Belege und persönliche Angaben serverseitig isolieren.
- [ ] Gemeinsame Daten nur nach ausdrücklicher Freigabe synchronisieren; Widerruf prüfen.
- [ ] Verschlüsselte Übertragung, Secrets, Datensicherung, Wiederherstellung und Löschkonzept testen.
- [ ] Offline-Konflikte und doppelte Synchronisierungsanfragen sicher behandeln.

**Abnahme:** Berechtigungstests, Backup-/Restore-Probe und Zwei-Geräte-Test bestanden. Erst dann über Echtdatenfreigabe entscheiden.

### Phase 6 – Abschluss und iPhone-Freigabe · P1
- [ ] Komplette Testmatrix auf iPhone Safari/PWA; bei nativer App zusätzlich Expo/TestFlight.
- [ ] Leistungsfähigkeit, lange Listen, große Dateien, Speicherknappheit und Verbindungsabbrüche prüfen.
- [ ] Verständliche Hilfe und kurze Anleitung für die tägliche Nutzung erstellen.
- [ ] Versionierung, Fehlerbehebung und Rückfallmöglichkeit bei Updates nachweisen.

**Abnahme:** Alle P0-Kriterien erfüllt, dokumentierte Abnahme, keine kritischen offenen Fehler.

## Arbeitsablauf für jede Änderung

1. Nächstes offenes P0-Paket auswählen und klein umsetzen.
2. Automatische Tests für Erfolg, Fehler und Datenschutz ergänzen.
3. Testlauf/Build tatsächlich verifizieren; Status exakt dokumentieren.
4. `docs/ENTWICKLUNGSPLAN.md`, `docs/UEBERGABE.md` und diesen Fahrplan fortschreiben.
5. Nur geprüfte Änderungen nach `main` übernehmen; keine Echtdaten in GitHub, Logs oder öffentliche Vorschau.

## Unmittelbar nächste Arbeit

**PDF-Test-Build des Entwicklungszweigs** mit lokalem PDF.js, synthetischen mehrseitigen Dateien, Dublettenfällen und Safari-Praxistest. Parallel sicherstellen, dass Kamera, Bild-Upload und OCR nicht regressieren. Danach einheitliche, nicht buchende Importvorschau fertigstellen.

**Bekannte Risiken:** PDF.js auf iPhone noch nicht real geprüft; OCR für gescannte Kontoauszüge fehlt; Beleg-OCR lädt Bibliothek derzeit von CDN; reale Banklayouts und Zwei-Personen-Synchronisierung nicht freigegeben; öffentliche PWA ohne geschützten Login.

## Ergänzung 19.11.2026 – Produktvergleich und Qualitätsstrategie

Die verbindlichen Anregungen aus YNAB, Actual Budget, Wallet, Goodbudget und Money Manager, die P0/P1/P2-Prioritäten, der iPhone-Belegablauf, das Dashboard „Was bleibt übrig?“, Test- und Null-Euro-Kostenregeln sind in [PRODUKTSTRATEGIE-UND-QUALITAET.md](PRODUKTSTRATEGIE-UND-QUALITAET.md) dokumentiert. Dieser Fahrplan bleibt die phasenbezogene Umsetzungsliste; der neue Strategieplan ergänzt ihn und ersetzt keine offenen Sicherheits- oder Testnachweise.


## 2026-11-19 – Unsichere Kassenbonbeträge explizit prüfen

Im `public-demo/index.html` verlangt die Beleg-Bestätigungsansicht bei mehrdeutiger Summenerkennung nun eine separate Pflichtbestätigung, dass der Betrag mit dem Originalbeleg verglichen wurde. Zusätzlich prüft der Submit-Handler dieses Feld unabhängig von der Browser-Formvalidierung; ohne Bestätigung wird keine Buchung angelegt. Statischer Regressionstest in `scripts/pdf-render-integration.test.cjs` ergänzt. **Noch nicht durch einen ausgeführten Testlauf verifiziert**, Live-App unverändert.


## 2026-11-19 – Dynamische Beleg-Beispieltests ergänzt

`scripts/pdf-render-integration.test.cjs` enthält nun einen ausführbaren Test der tatsächlich in `public-demo/index.html` definierten Beleg-Summenerkennung über isolierte VM-Auswertung. Künstliche Fälle: eindeutige Supermarktsumme, Kartenzahlung, konkurrierende Summen, fehlende Gesamtkennzeichnung, Wechselgeld und fehlender Betrag. Diese Fälle dienen als Regressionstest für die ausdrückliche Freigabe unsicherer OCR-Ergebnisse. **Noch nicht im Projekt-Testlauf ausgeführt**; bei Fehlern Heuristik korrigieren statt Testannahmen zu ignorieren. Kein Render-Deploy.


## 2026-11-19 – Dashboard: Rest nach offenen Fixkosten

`public-demo/index.html` zeigt nun „Was bleibt übrig?“ als **erfasste Einnahmen minus erfasste Ausgaben minus noch offene geplante Fixkosten** (`monthSummary.fixedOpen`). Der Ist-Monatssaldo bleibt separat sichtbar; Hinweis: kein Kontostand, keine Garantie über verfügbares Geld, fehlende Buchungen/Planungen nicht berücksichtigt. Bereits bezahlte und zugeordnete Fixkosten werden nicht nochmals als offene Planung abgezogen. Statischer Regressionstest ergänzt. **Testausführung und iPhone-Abnahme offen**, keine Live-Änderung.


## 2026-11-19 – Ausführbare Rechenfälle für den Monatsrest

`scripts/pdf-render-integration.test.cjs` enthält sechs neue synthetische VM-Tests der **originalen** `monthSummary`-Funktion aus der PWA: teilweise/vollständig bezahlte Fixkosten, Überzahlung, Monat ohne Einnahmen, als Einnahme erfasste Rückerstattung und Abgrenzung anderer Monate. Die Tests prüfen den Rest nach offenen Fixkosten in Integer-Cent und ersetzen keine vollständigen Browser-/iPhone-Tests. **Testlauf noch nicht nachgewiesen**, Live-App unverändert. Achtung: Eine Rückerstattung wird nur dann als Einnahme berücksichtigt, wenn sie tatsächlich als solche erfasst ist; automatische Rückerstattungszuordnung ist nicht implementiert.


## 2026-11-19 – Unabhängige isolierte Ausführung der Berechnungsfunktionen

**Tatsächlich ausgeführt:** Die aktuellen Funktionen `extractReceipt` und `monthSummary` wurden direkt aus `public-demo/index.html` des Entwicklungszweigs geladen und in einer isolierten JavaScript-Ausführungsumgebung mit künstlichen Daten aufgerufen (nicht über GitHub Actions). Ergebnisse: **6/6 Belegfälle** (Supermarktsumme, Kartenzahlung, konkurrierende Summen, unbeschriftete Beträge, Wechselgeld, fehlender Betrag) und **6/6 Monatsfälle** (teilweise/vollständig bezahlte Fixkosten, Überzahlung, keine Einnahmen, Rückerstattung als Einnahme, anderer Monat) lieferten die erwarteten Ergebnisse. Bei der Monatsprüfung wurden dieselben erwarteten Centbeträge wie im Repository-Test verwendet. **Einschränkung:** kein `node --test` des gesamten Repository-Testfiles, kein Browser-/PWA-/iPhone-Test, kein Render-Build, keine CI-Freigabe; keine Produktivfreigabe. Nächster Schritt: vollständigen Node-Testlauf und anschließend Safari/iPhone-Tests ermöglichen.


## 2026-11-19 – Monatsrest in der Dashboard-Reihenfolge nach oben gerückt

Die bereits implementierte Karte „Was bleibt übrig?“ wird nun **vor** den detaillierten Fixkosten-/Variabel-Karten ausgegeben, damit die entscheidende Zahl auf dem iPhone nicht erst nach der Ausgabenverteilung erscheint. Ein statischer Test sichert die Reihenfolge. Weiterhin keine Live-Veröffentlichung; vollständiger Browser-/iPhone-Test offen.
