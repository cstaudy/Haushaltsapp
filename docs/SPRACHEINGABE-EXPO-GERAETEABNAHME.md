# Spracheingabe-Vorschau – Expo-/Geräteabnahme
Stand: 21.11.2026 · **Status: NOT_RUN – kein Expo-Build und kein Gerätetest durchgeführt**

## Sicherheitsgrenzen
Nur auf dem Entwicklungsbranch `plan/phase2-zentrale-speicherung-2026-11-20` und mit **fiktiven Testdaten** prüfen. Keine realen Konten, Belege oder Finanzdaten eingeben. Die Vorschau nimmt kein Mikrofon auf, liest keine Monatsumsätze und speichert keine Buchungen. Ein erfolgreicher Node.js-Test ersetzt keinen Gerätetest.

## Vorbereitung und Ausführung
1. Den Entwicklungsbranch auf einem Rechner mit Node.js, npm und Internetzugriff vollständig auschecken. Commit-SHA notieren; `main` nicht verändern.
2. Im Ordner `mobile` zuerst `npm run test:voice` ausführen: Die vier Voice-Testsuiten verwenden Node.js-Bordmittel und können im vollständigen Originalcheckout **auch ohne installierte Expo-Pakete** laufen. Ergebnis und Versionen dokumentieren. Für Expo-Start/Build danach `npm ci` ausführen. **Derzeit fehlt `mobile/package-lock.json`: Expo-Start/Build daher BLOCKED**, bis eine geprüfte Lockdatei erstellt wurde. Einen erfolgreichen Voice-Testlauf nicht als erfolgreiche Expo-Abnahme werten; keine stillschweigenden Abhängigkeitsupdates.
3. `npx expo start --clear` starten und auf einem kompatiblen Testgerät in Expo Go oder einer freigegebenen lokalen Entwicklungsumgebung öffnen. Keine kostenpflichtigen Cloud-Builds oder Deployments auslösen.
4. Bei Bundle-Fehlern Stacktrace und Commit-SHA dokumentieren, **FAIL/BLOCKED** statt Freigabe.
5. Testhaushalt mit fiktiven Daten verwenden; Journal/Kontostände vor und nach jeder Vorschau vergleichen.

## Prüffälle – jeden einzeln auf iOS und Android protokollieren

| ID | Aktion | Erwartetes Ergebnis | Status |
|---|---|---|---|
| V01 | **Mehr → Spracheingabe ausprobieren** öffnen und zurückgehen | Vorschau erreichbar, Zurück zu Mehr funktioniert, kein Absturz | NOT_RUN |
| V02 | `Gestern 23 Euro 50 beim Spar ausgegeben` eingeben, **Text auswerten** | Ausgabe 23,50 €, Datum gestern, Kategorie Lebensmittel, **keine Buchung** | NOT_RUN |
| V03 | Betrag auf `12,3` ändern, **Vorschlag prüfen (ohne Speichern)** drücken | Prüfung erfolgreich, Betrag intern 12,30 €, **keine Buchung** | NOT_RUN |
| V04 | `12,345 Euro ausgegeben` eingeben | Kein Buchungsvorschlag, verständliche Rückmeldung | NOT_RUN |
| V05 | `-12 Euro ausgegeben` eingeben | Kein Buchungsvorschlag | NOT_RUN |
| V06 | `12 Euro und 34 Euro ausgegeben` eingeben | Kein willkürlich ausgewählter Betrag | NOT_RUN |
| V07 | `Zeig mir meine Ausgaben vom November` eingeben | Monatsvorschau Ausgaben; keine echten Finanzdaten angezeigt | NOT_RUN |
| V08 | `Zeig mir wie viel ich im November eingenommen habe` eingeben | Monatsvorschau Einnahmen; keine echten Finanzdaten angezeigt | NOT_RUN |
| V09 | `Zeig mir Einnahmen und Ausgaben vom November` eingeben | Unklare Anfrage, keine willkürlich ausgewählte Metrik | NOT_RUN |
| V10 | Einen Vorschlag erzeugen, dann den Originaltext ändern | Alter Vorschlag verschwindet, neue Auswertung erforderlich | NOT_RUN |
| V11 | Datum auf `2026-02-30` oder Betrag auf `0` ändern und prüfen | Eingabe zurückgewiesen, nichts gespeichert | NOT_RUN |
| V12 | Vorschau mehrfach öffnen, prüfen und App neu starten | Journal, Kontostände und Haushaltsdaten unverändert | NOT_RUN |
| V13 | Mit Screenreader und großer Schrift navigieren | Textfelder und Buttons erkennbar, keine unbedienbaren Bedienelemente | NOT_RUN |
| V14 | Ohne Netzwerkverbindung Vorschau öffnen und Text prüfen | Lokale Vorschau ohne Netzwerkanfrage nutzbar, sofern Expo-Bundle lokal geladen | NOT_RUN |

## Zusätzliche Prüfungen nach der Vorschau-Verbesserung

| ID | Aktion | Erwartetes Ergebnis | Status |
|---|---|---|---|
| V15 | Mehr als 500 Zeichen in das Transkriptfeld einfügen | Textfeld begrenzt die Eingabe auf 500 Zeichen, kein Absturz | NOT_RUN |
| V16 | Ungültigen Betrag prüfen, anschließend Betrag korrigieren | Alte Fehlermeldung verschwindet beim Bearbeiten; neue Prüfung erforderlich | NOT_RUN |
| V17 | Gültigen Vorschlag prüfen, danach Datum oder Kategorie ändern | Alte Erfolgsmeldung verschwindet sofort; weiterhin keine Buchung | NOT_RUN |

## Dokumentation pro Gerät
- Branch/Commit-SHA: ______
- Gerät/OS/Expo-Version: ______
- Node/npm-Version: ______
- `npm run test:voice`: ______
- Expo-Bundle: ______
- Prüffälle PASS/FAIL/BLOCKED: ______
- Journal/Kontostände vor/nachher: ______
- Fehlerbelege (ohne persönliche Daten): ______

**Freigaberegel:** Alle V01–V17 auf den vorgesehenen Zielplattformen geprüft, keine ungewollten Datenänderungen, keine offenen schwerwiegenden Fehler. Bis dahin **keine Produktivfreigabe**. Mikrofon, echte Monatsdaten und persistente Sprachbuchungen sind eigene spätere Entwicklungs- und Abnahmeschritte.

## Parser-Sicherheitskorrektur: widersprüchliche Cent-Angaben (21.11.2026)
- Textvorschau verwirft nun widersprüchliche Betragsangaben wie `12,34 Euro und 56 Cent ausgegeben` oder `12.50 € 20 Cent erhalten` mit `ambiguous_amount`, statt zusätzliche Cent-Angaben zu ignorieren. `12 Euro und 34 Cent` bleibt erlaubt.
- **Tatsächlich ausgeführt**: `node --test /mnt/data/haushalts-voice-current/src/voiceIntent.test.mjs` in einer aus GitHub-Quelldateien lokal rekonstruierten Teststruktur, Node v22.16.0 → **17/17 PASS, 0 FAIL**. Kein vollständiger Originalcheckout, kein Mikrofon-/Gerätetest; V01–V17 bleiben NOT_RUN.
- Keine Speicherung, keine automatische Buchung, keine Freigabe für echte Nutzerdaten.

## Mehrdeutige Jahreszahlen in Auswertungsanfragen (21.11.2026)
- Eine Abfrage mit verschiedenen expliziten Jahreszahlen (z. B. `Ausgaben November 2025 und 2026 anzeigen`) wird nun als `unknown / ambiguous_year` abgewiesen, statt das erste Jahr zu übernehmen. Eindeutige Abfragen bleiben unverändert.
- Ein Regressionstest ergänzt; **18 Parser-Tests definiert**, der neue Test ist **NOT_RUN**. Letzter tatsächlich bestätigter Stand: **17/17 PASS** in lokal rekonstruierter Teststruktur.
- Geräte- und Mikrofonabnahme V01–V17 weiterhin NOT_RUN; keine automatische Buchung.

## Vollständiger lokaler Node-Testlauf der Sprachvorschau (21.11.2026)
- **Tatsächlich ausgeführt**, Node v22.16.0, lokal aus den GitHub-Quelldateien rekonstruierte Teststruktur: `node --test src/voiceIntent.test.mjs src/voiceBookingConfirmation.test.mjs src/voicePreviewWiring.test.mjs src/voicePreviewMessages.test.mjs` → **30/30 PASS, 0 FAIL, Exit-Code 0**. Der zuletzt ergänzte Test für widersprüchliche Jahreszahlen ist darin enthalten.
- Zusätzlich **tatsächlich ausgeführt**: `node --check` für Parser und Parser-Testdatei → Syntax OK. Der separate Build-Vorcheck wurde erneut ausgeführt: **13/13 PASS, Exit-Code 0**.
- Dies sind Node-Unit-Tests aus **lokal rekonstruierten Dateien**, nicht aus einem vollständigen Originalcheckout; kein Expo-App-Start, keine Mikrofon-/Geräteabnahme. Die Gerätefälle V01–V17 bleiben **NOT_RUN**. Keine Buchung oder Speicherung.

## Wiederholte Cent-Angaben blockieren (21.11.2026)
- Mehrere ausdrücklich genannte Cent-Beträge in einer Buchungsäußerung, etwa `12 Euro 34 Cent und 20 Cent ausgegeben`, ergeben nun `unknown / ambiguous_amount` statt eines möglicherweise falschen Entwurfs. Einzelne Cent-Angaben bleiben erlaubt.
- Ein zusätzlicher Regressionstest ergänzt: **31 Sprachvorschau-Tests definiert**, der neue Test ist **NOT_RUN**. Letzter tatsächlich ausgeführter Stand: **30/30 PASS** in lokal rekonstruierter GitHub-Teststruktur.
- Keine automatische Speicherung, keine Geräte- oder Mikrofonabnahme; V01–V17 weiterhin NOT_RUN.

## Konflikt zwischen Monatsname und „diesen Monat“ (21.11.2026)
- Auswertungsanfragen mit benanntem Monat und `diesen Monat` werden als `unknown / ambiguous_month` abgewiesen, wenn die beiden Monate voneinander abweichen. Bei Übereinstimmung bleibt die Anfrage gültig.
- Ein Regressionstest ergänzt: **32 Sprachvorschau-Tests definiert**, die beiden neuen Tests seit dem bestätigten 30/30-Lauf sind **NOT_RUN**. Letzter tatsächlich bestätigter Stand: **30/30 PASS** in lokal rekonstruierter Teststruktur.
- Kein Originalcheckout, keine Mikrofon-/Geräteabnahme; V01–V17 bleiben NOT_RUN.

## Erneuter vollständiger Node-Testlauf: 32/32 PASS (21.11.2026)
- **Tatsächlich ausgeführt** mit Node v22.16.0, vier Sprachvorschau-Testdateien gemeinsam: `node --test src/voiceIntent.test.mjs src/voiceBookingConfirmation.test.mjs src/voicePreviewWiring.test.mjs src/voicePreviewMessages.test.mjs` → **32 Tests, 32 PASS, 0 FAIL, Exit-Code 0**.
- Der Testlauf umfasste die beiden zuletzt ergänzten Regressionstests für doppelte Cent-Angaben und widersprüchliche relative/benannte Monate.
- **Einschränkung:** lokale Rekonstruktion der GitHub-Quelldateien, kein vollständiger Originalcheckout, keine Expo-Installation, kein Mikrofon-/Gerätetest. V01–V17 bleiben NOT_RUN; keine automatische Buchung.

## Widersprüchliche relative Buchungstage abweisen (21.11.2026)
- `mobile/src/voiceIntent.mjs`: gleichzeitig `gestern` und `vorgestern` in einer Buchungsäußerung ergibt `unknown / ambiguous_date`, kein stillschweigend gewähltes Datum (Commit `84cb94d`). Regressionstest ergänzt (Commit `34086ce`).
- `mobile/src/voicePreviewMessages.mjs`: verständliche deutsche Hinweise für `ambiguous_date` und `ambiguous_year` (Commit `fe329fa`).
- **Tatsächlich ausgeführt:** vier Node-Sprachvorschau-Testdateien gemeinsam in lokal rekonstruierter GitHub-Teststruktur, Node v22.16.0 → **33/33 PASS, 0 FAIL, Exit-Code 0**. Keine Expo-/Geräte-/Mikrofonprüfung; V01–V17 weiterhin NOT_RUN.
