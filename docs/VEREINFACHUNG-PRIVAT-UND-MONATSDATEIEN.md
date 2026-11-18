# Vereinfachung: Privat zuerst, Monatsauszüge danach (2026-11-18)

## Verbindliche Produktentscheidung
- Jede Person startet mit **ihrem eigenen privaten Bereich** und ihren eigenen Konten; keine sichtbaren Platzhalter „Person A/B“.
- Gemeinsame Ansichten entstehen **nur nach ausdrücklicher Freigabe** einzelner Konten/Buchungen. Kein implizites Teilen, keine gemeinsame Standard-Datenbank.
- **Leere Startübersicht**: neue Benutzer sehen 0,00 € und eine klare Einladung zum ersten Import. Bereits vorhandene lokale Daten **niemals automatisch löschen oder zurücksetzen**. Der bestehende Demo-Haushalt bleibt isoliert.
- Bis zu **drei Kontoauszugsdateien** pro Importvorschau; Monatszuordnung anhand **gültiger Buchungsdaten**, auch wenn eine Datei mehrere Monate umfasst. Bei Überschneidungen Duplikate markieren; keine automatische Buchung.
- CSV zunächst mit bestehendem lokalen Parser. PDF **erst nach geprüfter lokaler Textextraktion**; gescannte PDFs benötigen OCR und eine gesonderte Datenschutz- und Genauigkeitsprüfung. PDF-Dateien dürfen nicht als bereits ausgelesen dargestellt werden.
- Kein Hochladen von Originalauszügen an einen Server; keine stillen Buchungen, keine Kontostandsänderungen.

## Technischer Zwischenstand
`public-demo/statement-periods.js` enthält einen unabhängigen, schreibgeschützten Gruppierungsbaustein für 1–3 bereits extrahierte Dateien (CSV/PDF-Zeilen), Datumssortierung, Monatsgrenzen, Einnahmen/Ausgaben und Warnungen für unklare Zeilen und mögliche Duplikate. `scripts/statement-periods.test.cjs` prüft Kernfälle. **Die neue Startansicht ist an die Browser-Demo angeschlossen.** Für PDF existiert **noch kein Extraktor**; `type: 'pdf'` bedeutet lediglich, dass zuvor anderweitig sicher extrahierte Zeilen akzeptiert werden.

## Nächste Umsetzungsschritte
1. Persönliche Kontoauswahl und leeren Erststart ohne Datenlöschung in der PWA integrieren; Altbestände unverändert lassen.
2. CSV-Mehrfachauswahl an den bestehenden Parser anbinden; 1–3 Dateien, Zeiträume, Dubletten, Fehlermeldungen und Vorschau im UI anzeigen.
3. PDF-Textextraktion lokal implementieren und gegen echte Bankformatvarianten mit **synthetischen** Testdateien prüfen; OCR gesondert behandeln.
4. Sichere Kontoinhaberschaft und ausdrückliche Freigaben über Backend und mobile Datenbank konsistent modellieren; Migration und Berechtigungstests.
5. Bestätigten, idempotenten Import erst nach Backup/Undo, Fingerprint, Stichtag und Gerätetests erlauben.

**Nicht freigegeben:** Echtdaten, automatischer Import, PDF-OCR, produktive Synchronisation.

## Startansicht umgesetzt (2026-11-18)
- Neu angelegte Browser-Demodaten beginnen mit leeren Konten, Buchungen und Fixkosten; Kategorien bleiben verfügbar. Bereits vorhandene lokale Browserdaten werden unverändert weiterverwendet.
- Die Startansicht zeigt 0,00 € und eine Dateiauswahl für maximal drei CSV/PDF-Dateien.
- CSV-Dateien erhalten ausschließlich vorläufige, ungeprüfte Monatshinweise aus erkannten Datumsstrings; noch keine Spalten-/Betragsprüfung oder Buchung. PDF wird anhand der Dateisignatur erkannt und explizit als **noch nicht auslesbar** gekennzeichnet.
- Dateigröße maximal 1 MB je Datei; die Dateiauswahl wird nicht gespeichert oder übertragen. Es werden keine bestehenden Einträge geändert.
- Bestehende Nutzer mit lokalen Daten sehen weiterhin ihre bisherige Übersicht. Die vollständige private Kontomigration und der Import-Workflow sind weiterhin offen.

## Schritt 2: drei CSV-Dateien als Monatsvorschau (2026-11-18)
- `public-demo/three-month-preview.js` nutzt den bestehenden geprüften CSV-Parser und Betrag-/Datumsparser; gängige Datum/Text/Betrag- oder Soll/Haben-Spalten werden erkannt. Nicht zuordenbare CSV-Dateien werden mit Fehlerhinweis abgewiesen, nicht geraten.
- Die Startansicht zeigt nach Auswahl von bis zu drei Dateien je Buchungsmonat den tatsächlich beobachteten Zeitraum, die Anzahl und die Einnahmen/Ausgaben in Euro. PDF bleibt bis zur lokalen Extraktion ausdrücklich nicht lesbar.
- Die Ausgabe ist ausschließlich eine flüchtige Vorschau; es werden keine Daten in LocalStorage/IndexedDB geschrieben und keine Buchungen erstellt. Unklare Zeilen und mögliche Duplikate werden als Prüfhinweise gezählt.
- Neue automatisierte Tests: `scripts/three-month-preview.test.cjs`. Offene Punkte: Kontoauswahl, Formatvielfalt, Dubletten über Bank-Umsatz-ID, vollständige PDF-Textextraktion/OCR, private Nutzer-Migration.

## Schritt 3: Lesbarkeit und Dublettensicherheit
- Je Monat eigene Karte mit erkannten Datumsgrenzen, Einnahmen, Ausgaben und Anzahl eindeutiger Buchungen.
- Ohne bankseitige eindeutige Umsatz-ID werden **alle** identischen Kandidaten als mehrdeutig aus der Vorschau-Summe ausgeschlossen, statt einen Kandidaten willkürlich zu übernehmen. Die Rohdateien werden nicht verändert.
- PDF-Erkennung bleibt vorhanden, **keine PDF-Textextraktion/OCR implementiert**. Dafür ist ein lokal bereitgestellter, überprüfter PDF-Parser mit Tests für Text-PDFs und gescannte PDFs erforderlich.

## Schritt 4: Kontoauswahl und bestehende Nutzer
- Die CSV/PDF-Dateiauswahl wird jetzt auch bei vorhandenen Demo-Konten/Buchungen angezeigt; bestehende Daten bleiben unverändert.
- Eine explizite Kontoauswahl ordnet die **flüchtige Vorschau** einem vorhandenen Konto zu. Die Auswahl speichert weder Dateien noch Umsätze.
- Die Dublettenprüfung verwendet die Konto-ID, damit gleiche Buchungsdaten auf verschiedenen Konten getrennt betrachtet werden. Ohne Kontoauswahl bleiben gleichlautende Buchungen mehrdeutig.
- Die Browser-Demo besitzt weiterhin **keine Benutzeranmeldung und keine verlässliche Privatheit bei gemeinsamem Gerät**. Eine sichere echte Kontoinhaberschaft benötigt Backend-/Mobile-Migration.
- PDF-Dateien werden noch nicht ausgelesen; lokale PDF-Extraktion/OCR und Tests stehen aus.

## Schritt 5: Fehlertolerante Drei-Dateien-Vorschau
- Eine unlesbare CSV-Datei verhindert nicht mehr die Auswertung der anderen gültigen Dateien; jede abgewiesene Datei erhält einen eigenen Grund.
- Prüfhinweise enthalten Dateinamen und soweit vorhanden Zeilenangaben. Die Oberfläche begrenzt die angezeigten Einzelhinweise auf 15, zeigt aber die Gesamtzahl.
- Keine Änderungen an bestehenden Konten/Buchungen, kein Upload an einen Server, keine PDF-Auswertung. Die Vorschau bleibt ausdrücklich ungeprüft und für fiktive Testdaten.

## Schritt 6: Offline-Funktion der Monatsvorschau
- Der Service Worker speichert nun auch `statement-periods.js` und `three-month-preview.js` als Teil der installierbaren Demo. Der Cache wurde versioniert, sodass bestehende Installationen die neuen Module erhalten können.
- Ein neuer automatisierter Test prüft, dass alle benötigten Importskripte sowohl im HTML eingebunden als auch im Offline-Cache aufgeführt sind.
- **Keine PDF-Inhaltsanalyse implementiert**. Ein PDF-Parser darf nicht durch eine unsichere Dateiendungs-/Textsuche ersetzt werden. Bis eine lokale PDF-Engine geprüft und eingebunden ist, bleibt PDF nur als nicht auswertbares Dateiformat erkennbar.

## Schritt 7: PDF-Textadapter (Vorbereitung, noch kein PDF-Upload-Import)
- `public-demo/pdf-statement-text.js` verarbeitet **bereits von einem separaten lokalen PDF-Parser extrahierten** Klartext in einem streng begrenzten, eindeutig strukturierten `Datum | Buchungstext | Betrag`-Format. Unklare Zeilen werden verworfen und mit Grund gemeldet; Kontostände aus Fließtext werden nicht als Umsätze interpretiert.
- `ThreeMonthPreview.summarizeExtracted` kann diese PDF-Textzeilen und CSV-Zeilen in einer schreibgeschützten Monatsübersicht zusammenführen. Tests decken Mischformate und ungültige PDF-Textzeilen ab.
- **Die Browser-Oberfläche verwendet diesen Adapter noch nicht.** Weder Binär-PDF-Extraktion noch OCR ist eingebaut. PDF-Dateien bleiben im Upload-Bereich weiterhin als nicht auswertbar gekennzeichnet. Es dürfen keine realen Kontoauszüge verwendet werden.

## Schritt 8: Datenqualität transparent anzeigen
- Die Browser-Startansicht zeigt die Anzahl erkannter Buchungszeilen, konkrete Prüfhinweise und nicht auswertbare Dateien zusätzlich zu den Monatskarten.
- Eine konfliktfreie Vorschau ist **kein Nachweis**, dass die Kontoauszüge vollständig sind. Der Hinweis „Dateivollständigkeit nicht bestätigt“ bleibt deshalb sichtbar.
- Weiterhin keine PDF-Binärtext-Extraktion, keine automatische Buchung und keine Änderung vorhandener Daten.

## Schritt 9: Dateityp und fehlende Buchungen absichern
- Eine `.csv`-Dateiendung allein genügt nicht: Dateien mit PDF-Signatur oder NUL-Bytes werden vom CSV-Parser abgewiesen.
- CSV-Dateien ohne eine einzige eindeutig lesbare Buchung gelten als nicht auswertbar und dürfen keine scheinbar gültige Null-Monatsauswertung erzeugen.
- Die tatsächliche PDF-Extraktion aus PDF-Binärdaten ist weiterhin offen; das Erkennen einer PDF-Signatur ersetzt keinen Parser.

## Schritt 10: Korrekte Zählung und Schutz vor überholten Vorschauen
- Die Datenqualitätsanzeige trennt jetzt gelesene CSV-Buchungszeilen von tatsächlich in die Monatsauswertung aufgenommenen Buchungen und ausgeschlossenen mehrdeutigen Dubletten.
- Eine ältere, noch laufende Dateiauswahl darf nach einer neueren Auswahl oder nach dem Wechsel der Ansicht keine Ergebnisse mehr in die Oberfläche schreiben.
- Die Zahlen sind weiterhin keine bestätigte Vollständigkeits- oder Saldenprüfung; PDF-Binärextraktion bleibt ausstehend.

## Schritt 11: Bank-CSV-Spalten und lesbare Prüfhinweise
- Die CSV-Vorschau erkennt zusätzlich `Buchungstag`, `Buchung` und weitere eindeutige Varianten. Für die Monatszuordnung bleibt das **Buchungsdatum** entscheidend; `Valutadatum` allein wird bewusst nicht als Buchungsdatum angenommen.
- Einzelne Prüfhinweise behalten in der Startansicht ihre Zeilenumbrüche und sind als Status für Hilfstechnologien gekennzeichnet.
- Keine Übernahme in echte Konten; keine PDF-Binäranalyse und keine Änderungen an vorhandenen Daten.

## Schritt 12: Mehrdeutige CSV-Spalten verhindern
- Wenn ein Export mehrere passende Datums-, Text- oder Betragsspalten enthält, wird keine Spalte mehr willkürlich gewählt. Die Datei bleibt zur manuellen Klärung abgewiesen.
- Gleichzeitige Summen- und Soll/Haben-Spalten gelten ebenfalls als mehrdeutig, um doppelte oder falsch signierte Umsätze zu vermeiden.
- Automatisierte Tests decken diese Konstellationen ab. Die Vorschau schreibt weiterhin keine Finanzdaten.

## Schritt 13: Betragsformat und Soll/Haben-Vorzeichen
- Das Muster für Bankspalten wie `Betrag (EUR)` wurde korrigiert; damit kann die automatische Zuordnung wieder regulär geprüft werden.
- Negative Zahlen in getrennten Soll-/Haben-Spalten werden nicht mehr mit `Math.abs` stillschweigend umgedeutet. Diese Zeilen bleiben als Prüfhinweise außerhalb der Monatsbeträge.
- Zusätzliche Tests prüfen positive Soll-/Haben-Beträge und mehrdeutige negative Werte. Weiterhin ausschließlich schreibgeschützte Testvorschau.

## Schritt 14: Überlaufschutz bei Monatsbeträgen
- Monatliche Einnahmen und Ausgaben werden nur addiert, solange die Cent-Summen sichere Ganzzahlen bleiben. Eine überlaufende Buchung wird mit Prüfhinweis ausgeschlossen, statt eine ungenaue Summe auszugeben.
- Der angezeigte Datumsbereich eines Monats wird nur aus tatsächlich gezählten Buchungen gebildet.
- Ein zusätzlicher Test prüft diese Randfälle. Die Grenzen der lokalen CSV-Vorschau und die ausstehende PDF-Textextraktion gelten unverändert.

## Schritt 15: Manuelle PDF-Textvorschau ohne Datei-Upload
- In der Startansicht kann man bereits selbst kopierte, eindeutig formatierte Textzeilen aus einem PDF unter „PDF-Text manuell als Vorschau prüfen“ eingeben (`Datum | Buchungstext | Betrag`). Das ist eine experimentelle, rein lokale und schreibgeschützte Vorschau; der Text wird nicht gebucht.
- Der PDF-Textadapter ist im Offline-App-Shell enthalten. Er akzeptiert ausschließlich eindeutig erkennbare Textzeilen und lehnt Texte ohne gültige Buchung ab.
- **Keine automatische PDF-Datei-Extraktion, kein OCR und keine Zusicherung vollständiger Kontoauszüge.** Bitte bis zur abgeschlossenen Sicherheitsprüfung nur fiktive Daten verwenden.

## Schritt 16: PDF-Textvorschau in beiden Startzuständen
- Der experimentelle Bereich zum manuellen Prüfen bereits kopierter PDF-Textzeilen ist jetzt sowohl beim leeren Start als auch bei vorhandenen Demodaten zugänglich.
- Ein UI-Strukturtest verhindert, dass die Funktion künftig nur in einem der beiden Startzustände erscheint.
- Der Bereich bleibt schreibgeschützt und ist **kein automatischer PDF-Import**. Das Auslesen von PDF-Dateien, OCR, sichere Benutzerkonten und die Nutzung echter Finanzdaten sind weiterhin nicht freigegeben.

## Schritt 17: Manuelle PDF-Textvorschau leeren
- In beiden Startzuständen gibt es jetzt die Aktion „Eingabe und Vorschau löschen“. Sie leert das Textfeld und entfernt die aktuell angezeigte Monatsvorschau aus der Seite.
- Noch laufende asynchrone CSV-Vorschauläufe werden bei der Löschaktion durch den Anfragezähler ungültig gemacht.
- Das ist keine sichere Datenlöschung aus Gerätespeicher, Browserhistorie oder Zwischenablage. Es werden keine neuen Finanzdaten persistiert; weiterhin nur fiktive Testdaten verwenden.

## Schritt 18: PDF-Texteingabe nach jeder Prüfung leeren
- Der manuell eingefügte PDF-Text wird nach jedem Prüfdurchlauf automatisch aus dem Eingabefeld entfernt – auch wenn der Parser einen Fehler meldet. Das reduziert die Verweildauer von eingefügtem Text in der Ansicht.
- Die Vorschau zeigt bis zu 15 konkrete Prüfhinweise mit Zeilennummer (soweit verfügbar) und nennt die Anzahl weiterer Hinweise.
- Die berechnete Vorschau bleibt bis zur expliziten Löschung oder Navigation sichtbar. Die automatische Feldleerung ist keine sichere Speicherbereinigung und betrifft nicht die Zwischenablage.

## Schritt 19: Kopierte Tabellenüberschriften erkennen
- Eindeutig beschriftete Spaltenüberschriften wie `Buchungsdatum | Buchungstext | Betrag (EUR)` oder `Datum<TAB>Beschreibung<TAB>Betrag` werden bei der manuellen PDF-Textvorschau nicht als fehlerhafte Buchungszeilen gezählt.
- Mehrdeutige Überschriften, insbesondere `Valutadatum`, werden weiterhin als Prüfhinweise gemeldet; nur Buchungsdaten dürfen für die Monatszuordnung verwendet werden.
- Der PDF-Dateiimport selbst ist unverändert nicht implementiert.

## Schritt 20: Gemischte PDF-Text-Spaltentrenner ablehnen
- Der Parser erlaubt pro Buchungszeile entweder exakt zwei `|`-Trenner oder exakt zwei Tabulatoren, jeweils mit optionalen Leerzeichen. Versteckte Tabulatoren neben Pipe-Trennern werden nicht mehr durch allgemeine Whitespace-Muster verschluckt.
- Mehrdeutige Mischzeilen werden als Prüfhinweise gemeldet und nicht in Monatssummen übernommen. Automatische PDF-Binärextraktion bleibt offen.

## Schritt 21: Zeiträume in der manuellen PDF-Textvorschau
- Die schreibgeschützte PDF-Textvorschau zeigt nun für jeden Monat das erste und letzte gezählte Buchungsdatum (`von` bis `bis`), nicht bloß die Monatskennung.
- Nicht auswertbare Texte werden in der Qualitätszeile ausdrücklich gezählt. Ein auswertbarer Zeitraum bestätigt nicht, dass alle Zeilen des ursprünglichen PDFs vollständig übernommen wurden.

## Schritt 22: Tabellenüberschriften genauso streng prüfen wie Buchungen
- Auch Spaltenüberschriften werden nur noch übersprungen, wenn sie genau zwei gleiche Trennzeichen verwenden: entweder `|` oder Tabulatoren.
- Überschriften mit gemischten Trennzeichen werden als Prüfhinweis mit Zeilennummer sichtbar statt stillschweigend ignoriert. Das verhindert eine falsche Entwarnung bei inkonsistent kopierten Tabellen.

## Schritt 23: Weitere eindeutige Umsatz-Tabellenköpfe
- Die manuelle PDF-Textvorschau erkennt neben `Betrag` auch `Umsatz`, `Umsatz (EUR)` und `Umsatz (€)` als klar bezeichnete Betragsspalte, sofern Buchungsdatum und Buchungstext eindeutig benannt sind.
- `Valutadatum` wird weiterhin nicht als Buchungsdatum akzeptiert; die zusätzliche Erkennung betrifft nur Tabellenüberschriften und ändert nichts an der fehlenden PDF-Binärextraktion.

## Schritt 24: Weitere klare Textspalten in PDF-Kopien
- In manuell kopierten PDF-Tabellen werden jetzt auch `Buchung`, `Empfänger`/`Empfaenger` und `Begünstigter`/`Beguenstigter` als eindeutig bezeichnete Beschreibungsspalten akzeptiert.
- Eine Überschrift `Kontostand` wird weiterhin nicht als Buchungstext erkannt. Die Anpassung betrifft nur Kopfzeilen und ist kein PDF-Dateiimport.

## Schritt 25: Währungszusatz in CSV-Umsatzspalten
- Die CSV-Monatsvorschau erkennt nun `Umsatz (EUR)` und `Umsatz (€)` zusätzlich zu `Umsatz` als Betragsüberschrift. Die Zuordnung bleibt auf das Buchungsdatum begrenzt.
- Wenn zugleich `Betrag` und `Umsatz (EUR)` vorkommen, wird die Datei als mehrdeutig abgelehnt, statt eine Spalte stillschweigend auszuwählen.

## Schritt 26: Fremdwährungen nicht stillschweigend als Euro zählen
- CSV-Betragsspalten mit eindeutigem Zusatz `(EUR)` oder `(€)` werden akzeptiert. Explizite Fremdwährungskennzeichnungen wie `Betrag (USD)`, `Umsatz (CHF)` oder `Amount (GBP)` führen zur Ablehnung der Datei, da keine Währungsumrechnung implementiert ist.
- Auch eine zusätzliche explizite Fremdwährungsspalte neben `Betrag` blockiert die automatische Zuordnung. Währungslose Spalten bleiben weiterhin eine unbestätigte Annahme und erfordern Nutzerprüfung.

## Schritt 27: Weitere Buchungstextspalten für Bank-CSV
- Die CSV-Vorschau erkennt jetzt auch `Auftraggeber`, `Auftraggeber/in`, `Zahlungspartner` und `Zahlungspartner/in` als mögliche Buchungsbeschreibung, einschließlich Umlaut-Normalisierung.
- Bei mehreren gleichzeitig passenden Textspalten wird die Datei weiterhin zur manuellen Prüfung zurückgewiesen; eine automatische Wahl könnte Zahlungen falsch beschriften.

## Schritt 28: Mehrdeutige CSV-Trennzeichen nicht erraten
- Die Vorschau prüft Semikolon, Komma und Tabulator. Falls mehrere Varianten eine gültige Spaltenzuordnung ergeben, wird die Datei zur manuellen Prüfung zurückgewiesen, statt die Variante mit den meisten Spalten zu wählen.
- Eindeutige Standarddateien mit allen drei Trennzeichen bleiben unterstützt. Die Vorschau speichert weiterhin keine Buchungen.

## Schritt 29: Unsichtbare Steuerzeichen in CSV-Dateien
- CSV-Kontoauszüge mit nicht erlaubten Steuerzeichen (beispielsweise ESC, DEL oder SOH) werden vor der Spaltenauswertung abgelehnt. Diese Zeichen könnten Buchungstexte verfälschen.
- Reguläre Zeilenenden (LF/CRLF) und Tabulatoren als Trennzeichen bleiben zulässig. Dateien werden weiterhin nur lokal und schreibgeschützt als Vorschau ausgewertet.

## Schritt 30: Verständliche Ablehnung vollständig fehlerhafter CSV-Dateien
- Falls eine CSV-Datei zwar eindeutig zugeordnete Spalten hat, aber keine einzige gültige Buchung, zeigt die Vorschau jetzt die Anzahl fehlerhafter Zeilen und den ersten Zeilenhinweis an.
- Buchungstexte und Beträge werden nicht in diese Fehlermeldung kopiert. Bei teilweise gültigen Dateien werden lesbare Buchungen weiterhin angezeigt und unlesbare Zeilen als Prüfhinweise markiert.

## Schritt 31: PDF-Textfehler mit Zeilenangabe erklären
- Wenn manuell kopierter PDF-Text keine einzige eindeutig lesbare Buchung enthält, zeigt die Vorschau die Zahl der Prüfhinweise und – soweit vorhanden – die erste betroffene Zeile mit einer allgemeinen Fehlerbeschreibung.
- Vertrauliche Buchungstexte werden nicht in die Ablehnungsmeldung kopiert. Es handelt sich weiterhin ausschließlich um die lokale Prüfung manuell kopierten Textes, nicht um PDF-Dateiextraktion.

## Schritt 32: Fremdwährungen auch im manuell kopierten PDF-Text abweisen
- Überschriften wie `Betrag (USD)`, `Umsatz (CHF)` oder `Amount (GBP)` führen in der manuellen PDF-Textprüfung zur Ablehnung, damit Beträge nicht stillschweigend als Euro summiert werden.
- Euro-Überschriften `(EUR)` und `(€)` bleiben unterstützt. Ein automatischer PDF-Dateiimport oder eine Währungsumrechnung ist weiterhin nicht vorhanden.
- CI-Hinweis: Mehrere GitHub-Actions-Läufe zeigen seit Schritt 30 sowohl für Backend als auch PWA `failure`, aber keine abrufbaren Jobschritte; eine technische Ursache ist damit noch nicht bestätigt.

## Schritt 33: Fremdwährung ohne Klammern in CSV-Überschriften
- Neben `Betrag (USD)` werden nun auch klare Schreibweisen wie `Betrag USD`, `Betrag in USD`, `Umsatz CHF` und `Amount GBP` zurückgewiesen.
- Wenn eine solche Spalte neben einer Euro-Spalte steht, wird die gesamte automatische Spaltenzuordnung gestoppt. Die Vorschau nimmt keine Wechselkurse an und schreibt keine Buchungen.

## Schritt 34: CSV-Rohbytes nach Vorschau bereinigen
- Nach der lokalen CSV-Monatsvorschau überschreibt die Browseroberfläche ihre eingelesenen `Uint8Array`-Dateipuffer mit Nullen. Auch wenn eine neuere Auswahl eine laufende Vorschau ablöst, werden bereits vorbereitete Puffer bereinigt.
- Das ist eine zusätzliche Datensparmaßnahme, aber **keine Garantie**, dass Browser, JavaScript-Engine oder Betriebssystem keine weiteren Kopien im Arbeitsspeicher behalten. Die Vorschau speichert weiterhin keine Buchungen.

## Schritt 35: Auch abgewiesene Dateipuffer sofort bereinigen
- Bei hochgeladenen PDF-Dateien ohne Extraktor und unbekannten Dateiformaten werden die gelesenen Rohbytes unmittelbar nach der Dateitypprüfung überschrieben.
- Wird eine laufende Dateiauswahl durch eine neuere ersetzt, wird auch der gerade eingelesene Puffer vor dem Abbruch überschrieben. Das ergänzt die bisherige Bereinigung gültiger CSV-Puffer, ist aber keine Garantie für vollständige Speicherlöschung im Browser oder Betriebssystem.

## Verbindliche Produktentscheidung: Privat Max, Privat Laura, Gemeinsam (Designvorlagen 2026-11-18)
- **Drei getrennte Bereiche:** Max und Laura besitzen jeweils ihren privaten Finanzbereich; dazu gibt es einen gemeinsamen Haushalt. Keine private Buchung wird allein durch eine Kontoverbindung sichtbar.
- **Design:** Die bereitgestellte mobile Kontoübersicht ist die visuelle Richtung für Privat; die bereitgestellte breite Budgetübersicht ist die Richtung für Gemeinsam. Beide erhalten ein einheitliches Designsystem und einen einfachen Bereichswechsel. Die Beispielbeträge und Personenbilder aus den Vorlagen sind **keine App-Daten**.
- **Vertragsänderungen:** Ein privat angelegter oder geänderter Vertrag kann bei expliziter Kennzeichnung als Haushaltsausgabe mit seinem freigegebenen Haushaltsanteil in Gemeinsam erscheinen. Bei Änderungen wird dieselbe Quelle neu projiziert, nicht ein zweiter unabhängiger Vertrag erzeugt.
- **Kostenlogik:** Der private Bereich zeigt die zahlende Person; Gemeinsam zeigt ausschließlich den freigegebenen Haushaltsanteil. Diese Ansichten dürfen nicht doppelt in einer Gesamtbilanz summiert werden. Geteilte Anteile (z. B. 60/40) sind fachlich vorgesehen, aber noch nicht vollständig implementiert.
- **Berechtigung:** Ohne ausdrückliche Freigabe keine Übertragung. Private IBAN, private Buchungstexte und nicht freigegebene Verträge bleiben privat. Verknüpfungen und Änderungsverlauf brauchen später echte Identitäts- und Berechtigungsprüfungen.
- **Noch offen:** Ob größere Vertragsänderungen vor der gemeinsamen Übernahme eine Bestätigung der anderen Person brauchen. Bis zur Entscheidung keine automatische Änderung an gespeicherten gemeinsamen Finanzdaten vornehmen.
- **Technischer erster Schritt:** `public-demo/household-sharing.js` bietet eine reine, schreibgeschützte Projektion ausdrücklich freigegebener Monatsanteile. Es gibt noch **keine** verlässliche Kontenverbindung, serverseitige Rechteprüfung, automatische Synchronisierung zwischen Geräten oder Buchungsübernahme.

## Verbindliche Produktentscheidung: Verbindung jederzeit auflösbar (2026-11-18)
- Jeder private Finanzbereich ist dauerhaft eigenständig und darf **nicht** von der Existenz einer Partnerschaft oder eines gemeinsamen Haushalts abhängen.
- Ein gemeinsamer Haushalt ist eine **widerrufbare Verknüpfung**, keine Verschmelzung der privaten Datenbestände. Verträge bleiben beim privaten Eigentümer; gemeinsame Ansichten enthalten nur freigegebene Anteile.
- Bei Trennung: Freigaben und künftige Synchronisierung beenden; persönliche Konten, Verträge, Kategorien, Buchungen und Einstellungen unverändert behalten. **Keine automatische Löschung, kein Zurücksetzen und kein Neuaufbau erforderlich.**
- Bereits angefallene gemeinsame Kosten und ihre Zuordnung brauchen einen nachvollziehbaren Abschlussstand. Persönliche Transaktionen und vertrauliche Vertragsdetails dürfen nicht nachträglich an die andere Person offengelegt werden. Zugriffsrechte auf historische gemeinsame Daten sind vor Produktivbetrieb ausdrücklich zu definieren.
- Ein späterer neuer gemeinsamer Haushalt darf nur nach erneuter ausdrücklicher Zustimmung entstehen. Alte Freigaben werden nicht stillschweigend reaktiviert.
- Vertragskosten sind flexibel aufteilbar (50/50, 100/0 oder individuelle Prozente). Bei Preisänderungen werden freigegebene Anteile neu berechnet, ohne die zugrunde liegenden privaten Vertragsdaten zu kopieren. Wer Vertragspartner ist, wer tatsächlich zahlt und wer wirtschaftlich trägt, sind getrennte Angaben.
- Größere Änderungen der Kostenaufteilung sollen eine ausdrückliche Zustimmung beider Beteiligten verlangen. Preisänderungen bei unveränderter Aufteilung dürfen die Planung aktualisieren, aber reale Abbuchungen müssen unabhängig von Zustimmung korrekt erfasst werden.
- **Noch nicht umgesetzt:** sichere Identitäten, echte gegenseitige Berechtigungen, Trennungs-Workflow, Abschluss-/Historienrechte, geräteübergreifende Synchronisierung. Der bestehende `household-sharing.js`-Baustein ist nur eine schreibgeschützte lokale Projektion.

## Verbindliche Produktentscheidung: Kategorien, Budgets und Sparziele (2026-11-18)
- Jeder private Bereich besitzt eigenständige **Fixkosten, variable Ausgaben, Budgets und Sparziele**. Gemeinsame Inhalte werden einzeln und ausdrücklich freigegeben; eine Partnerschaft ersetzt keine privaten Einstellungen.
- Eine Haushaltsverbindung ermöglicht gemeinsam gestaltete Kategorien, Budgets, Sparziele und Vertragskosten. Aufteilungen: 50/50, 100/0 oder individuelle Anteile; Vertragsinhaber, tatsächlicher Zahler und wirtschaftliche Kostenanteile bleiben getrennte Merkmale.
- **Vorgeschlagene Startkategorien** (kein Pflichtkatalog):
  - Wohnen: Miete, Kreditrate, Strom, Heizung, Wasser, Nebenkosten
  - Kommunikation: Internet, Mobilfunk, Streaming, Abonnements
  - Lebensmittel & Alltag: Lebensmittel, Drogerie, Haushaltsbedarf, Haustiere
  - Mobilität: Auto, Tanken/Laden, ÖPNV, Reparaturen
  - Gesundheit: Medikamente, Arztkosten, Versicherungen
  - Familie: Kinder, Betreuung, Schule, Anschaffungen
  - Freizeit: Restaurants, Ausflüge, Hobbys, Urlaub
  - Finanzen: Versicherungen, Kredite, Gebühren, Rücklagen
  - Sparziele: Notgroschen, Urlaub, Möbel, Auto, Eigenheim
  - Sonstiges: benutzerdefinierte Kategorien
- Kategorien müssen später **anlegbar, umbenennbar, ausblendbar und individuell zuordenbar** sein. Keine automatische Freigabe privater Kategorien oder Buchungen.
- **Budget** bedeutet geplante Ausgabenobergrenze pro Zeitraum (z. B. Lebensmittel 500 €/Monat). **Sparziel** bedeutet Zielbetrag und Fortschritt (z. B. Urlaub 2.000 €). Fixkosten sind wiederkehrende Verpflichtungen; variable Ausgaben sind tatsächliche Buchungen. Diese Größen nicht als identische Geldbewegungen mehrfach summieren.
- Bei Trennung bleiben alle privaten Kategorien, Budgets und Sparziele erhalten. Gemeinsame Ziele werden nachvollziehbar abgeschlossen oder nach ausdrücklicher Vereinbarung neu zugeordnet; keine automatische Eigentumsübertragung oder Löschung.
- Die Kategorien sind zunächst **fachlich spezifiziert**, noch nicht als fertige Mehrbenutzer-Kategorienverwaltung implementiert.

## Präzisierung: Fixkosten vs. variable Ausgaben (2026-11-18)
- Die **Fixkosten-Navigation** konzentriert sich auf drei Hauptbereiche: **Wohnen**, **Abos & Verträge** und **Finanzen**. Beispiele: Miete, Abschläge und Nebenkosten; Mobilfunk, Internet, Streaming, Software und Mitgliedschaften; Versicherungen, Kreditraten, Kontogebühren und Finanzierungen.
- **Variable Ausgaben** bleiben getrennt: Lebensmittel, Drogerie, Tanken, Restaurants, Shopping, Freizeit usw. Dafür sind optional Budgets vorgesehen; ein Budget ist keine tatsächliche Abbuchung.
- Fachliche Definition: Eine Ausgabe ist eine Fixkostenposition, wenn eine **regelmäßige Zahlungsverpflichtung** besteht, nicht bloß aufgrund ihrer Kategorie. Nutzer können wiederkehrende Positionen entsprechend kennzeichnen oder umklassifizieren.
- Zahlungsrhythmus: monatlich, vierteljährlich, jährlich (später ggf. weitere Intervalle); Monatsplanungen zeigen einen rechnerischen Monatsanteil, tatsächliche Abbuchungen werden nur am realen Zahlungstermin erfasst. **Keine doppelte Buchung** durch Monatsanteile.
- Private Fixkosten bleiben privat, bis ihr Haushaltsanteil ausdrücklich freigegeben wird. Für gemeinsame Fixkosten gelten die vereinbarten Aufteilungen (50/50, 100/0 oder individuell); bei Vertragsänderungen werden Anteile neu berechnet.
- Diese Präzisierung ersetzt den früheren Eindruck, sämtliche Kategorien seien automatisch Fixkosten. Andere Kategorien bleiben für variable Ausgaben und Sparziele verfügbar.

## Verbindliche Anforderung: Importgestützte Fixkostenerkennung mit Freigabe (2026-11-18)
- Nach dem lokalen Import von bis zu drei Kontoauszügen soll die App **wiederkehrende Abbuchungen als Vorschläge** erkennen, nicht automatisch als Fixkosten oder Verträge speichern. Mögliche Merkmale: ähnlicher Empfänger/Verwendungszweck, wiederkehrender Betrag, wiederkehrendes Buchungsfenster und Anzahl beobachteter Monate. Aus nur drei Monaten ist keine sichere Vertragsdiagnose möglich.
- Vorschläge müssen **prüfbar und korrigierbar** sein: als Fixkosten bestätigen, als variable Ausgabe ablehnen, Kategorie ändern, Betrag korrigieren, Zahlungsrhythmus und voraussichtlichen Termin festlegen. Ablehnung nicht als automatische erneute Fixkostenerfassung behandeln.
- Vertragsdaten dürfen **manuell ergänzt** werden: Vertragspartner, Startdatum, Fälligkeit, Zahlungsrhythmus, Betrag und gegebenenfalls Dokument. Eine hochgeladene Vertragsdatei wird nur dann automatisch ausgewertet, wenn ein tatsächlich implementierter und überprüfter lokaler Parser existiert.
- **Vertragliche Fälligkeit ist nicht gleich tatsächlichem Buchungsdatum**. Feiertage, Wochenenden und Bankenlaufzeiten können die Abbuchung verschieben; Terminprognosen sind als Erwartungen zu kennzeichnen.
- **Fixkosten** umfassen vorrangig Wohnen, Abos & Verträge und Finanzen. Wiederkehrende variable Ausgaben sind nicht automatisch Fixkosten. Vierteljährliche/jährliche Verträge benötigen Vertragsdaten oder einen längeren Beobachtungszeitraum.
- Erst nach ausdrücklicher Bestätigung wird eine Fixkostenposition im privaten Bereich angelegt; eine zusätzliche Haushaltsfreigabe ist separat erforderlich. Buchungen, Vertragsplanung und Monatsanteile dürfen nicht doppelt gezählt werden.
- **Implementierungsstand:** Die vorhandene Browser-Vorschau gruppiert Buchungen nach Monaten, erkennt aber noch **keine** wiederkehrenden Verträge. Echte PDF-Binärextraktion und Vertragsdokument-Parsing fehlen weiterhin. Der Erkennungs-/Bestätigungsworkflow ist ein nächster Entwicklungsschritt.

## Implementierungsschritt: Wiederkehrende CSV-Abbuchungen als Vorschläge (2026-11-18)
- `public-demo/recurring-suggestions.js`: lokale, schreibgeschützte Analyse bereits extrahierter Buchungszeilen. Negative Beträge, gleiches Privatkonto und normalisierter Buchungstext werden nach aufeinanderfolgenden Buchungsmonaten gruppiert; mehrere Abbuchungen innerhalb eines Monats führen zu einem Prüfhinweis statt einem sicheren Vorschlag.
- Vorschläge enthalten beobachtete Monate und Daten, letzten Betrag, Betragsschwankung und Buchungstagfenster; `status: pending`, `requiresConfirmation: true`. Ein Vorschlag ist **kein Vertrag**, keine Buchung und keine Freigabe.
- `public-demo/index.html` zeigt die Hinweise nur bei ausgewähltem Konto und konfliktfreier CSV-Vorschau; `public-demo/service-worker.js` hält das Modul im Offline-Cache.
- `scripts/recurring-suggestions.test.cjs` und `scripts/offline-import-shell.test.cjs` sichern Erkennung, Kontentrennung, Mehrfachabbuchungen und Offline-Einbindung ab.
- **Offen:** echte interaktive Bestätigung/Ablehnung mit kontrollierter Speicherung, Abgleich gegen bestehende Fixkosten, variable Betragsmuster, quartals-/jahresweise Verträge, Zahlungsfenster über Monatswechsel, PDF-Binärextraktion. Die heuristische Erkennung ist bewusst konservativ und kann falsche Vorschläge liefern; echte Vertragsdaten sind maßgeblich.

## Implementierungsschritt: Fixkostenvorschlag manuell übernehmen oder ablehnen (2026-11-18)
- Die CSV-Monatsvorschau bietet für erkannte regelmäßige Abbuchungen nun **Prüfen** und **Ablehnen**. Ablehnen entfernt den Vorschlag nur aus der aktuellen Vorschau, nicht dauerhaft aus zukünftigen Importen.
- **Prüfen** fragt Bezeichnung, monatlichen Euro-Betrag und eine vorhandene Fixkosten-Kategorie ab und verlangt anschließend eine ausdrückliche Bestätigung. Erst danach wird ein `scope: 'private'`-Fixkostenplan mit `sourceAccountId` in den bestehenden lokalen Demo-Daten gespeichert. **Keine Kontoabbuchung, keine gemeinsame Freigabe und keine echte Vertragserkennung.**
- Bei einem Speicherfehler wird die neu angelegte Position wieder aus dem lokalen Datenmodell entfernt. Gleiche Bezeichnung und gleicher Betrag werden vor dem Speichern gegen bestehende Fixkosten geprüft. Neue Dateiauswahl verwirft alte Vorschläge.
- **Einschränkungen:** Dialogbasierte erste Bedienoberfläche; keine vollständige Vertragsmaske für Fälligkeit, jährliche Intervalle oder nachträgliche Bearbeitung; keine dauerhaft gespeicherten Ablehnungen; keine sichere Mehrbenutzer-Trennung in der Browser-Demo. CSV-Buchungen werden nicht als echte Transaktionen übernommen. Die automatischen GitHub-Checks sind gesondert zu prüfen.

## Implementierungsschritt: Prüfmaske statt Browser-Prompts (2026-11-18)
- Die schreibgeschützten monatlichen Fixkostenvorschläge erhalten eine Formularmaske mit Bezeichnung, Monatsbetrag, Kategorie und **vermutetem Abbuchungstag (1–31)**. Vor dem lokalen Speichern ist weiterhin eine ausdrückliche Bestätigung nötig.
- Gespeichert werden `dueDay` und `paymentFrequency: 'monthly'` zusammen mit dem **privaten** Fixkostenplan. Die Angaben sind manuell überprüfbar; der beobachtete Tag ist **kein nachgewiesener Vertragstermin**.
- Die Browser-JavaScript-Syntax der beiden Inline-Skripte wurde separat geprüft. Ein erfolgreicher vollständiger CI-Testlauf ist dadurch **nicht** belegt.
- Weiter offen: eigene Vertragsbearbeitungsmaske, Fälligkeitsprognosen mit Monatsenden und Wochenenden, quartals-/jahresweise Intervalle, Ablehnungsmerkliste, echte Rechte-/Partnerverknüpfung.

## Implementierungsschritt: Vertragsrhythmus und erwartete Fälligkeit (2026-11-18)
- Die vorhandene Fixkosten-Bearbeitungsmaske bietet jetzt monatliche, vierteljährliche und jährliche Zahlung, optionalen Fälligkeitstag (1–31) und Vertragsbeginn. Bei vierteljährlichen/jährlichen Verträgen ist der erste Zahlungsmonat erforderlich.
- `public-demo/fixed-schedule.js` berechnet aus dem Zahlungsbetrag einen **rechnerischen Monatsanteil** und aus Beginn, Intervall und Fälligkeitstag den nächsten **erwarteten** Zahlungstermin; bei Monaten mit weniger Tagen wird auf den letzten Kalendertag begrenzt. Wochenend-/Feiertagsverschiebungen werden noch nicht prognostiziert.
- Die Monatsplanung verwendet den Monatsanteil für die Vorschau, die tatsächlichen Buchungen bleiben unverändert und werden nicht künstlich erzeugt. Bestehende Fixkosten ohne Rhythmus werden weiterhin als monatlich interpretiert (Rückwärtskompatibilität).
- `scripts/fixed-schedule.test.cjs` enthält Fälle für Monatsanteile, Jahreswechsel, Monatsenden und abgelaufene Verträge. Offline-Shell und CI-Konfiguration wurden erweitert.
- **Einschränkung:** Monatsanteile sind vereinfachte Rücklagen, keine periodengenaue Buchführung. Bei tatsächlichen Jahres-/Quartalsabbuchungen können Plananteil und Ist-Zahlung im Abbuchungsmonat voneinander abweichen. Die bestehende Anzeige „Plan und Ist“ muss dafür langfristig um eine getrennte Zahlungsprognose ergänzt werden.

## Implementierungsschritt: Rücklage, Fälligkeit und Ist getrennt anzeigen (2026-11-18)
- Die Fixkostenübersicht trennt **monatlichen rechnerischen Planungsanteil**, **voraussichtlich in diesem Monat fällige Vertragszahlungen** und **bereits zugeordnete tatsächliche Zahlungen**. Die Prognose löst keine Buchungen aus.
- `FixedSchedule.expectedInMonth(plan,month)` prüft Vertragsbeginn/-ende und Rhythmus. Eine Jahreszahlung erscheint nur im entsprechenden Fälligkeitsmonat als erwartete Abbuchung, während der Monatsanteil weiterhin in der Planung sichtbar bleibt.
- Fehlt der Fälligkeitstag, wird die Prognose als **unvollständig** gekennzeichnet, statt eine erfundene Null-Fälligkeit zu behaupten.
- Neue Tests prüfen Jahres- und Quartalsverträge sowie fehlende Termine. Die Syntax der Inline-Skripte und des neuen Berechnungsmoduls wurde geprüft; vollständige CI-Läufe sind nicht als erfolgreich bestätigt.
- Noch offen: Bankarbeitstage/Feiertage, genaue Rücklagenführung mit Rundungsresten, historisierte Vertragsänderungen, Soll-Ist-Abgleich pro tatsächlichem Fälligkeitstermin und sichere private Mehrbenutzerrechte.

## Implementierungsschritt: importierte Abbuchungen gegen Vertragsprognosen prüfen (2026-11-18)
- `public-demo/statement-reconciliation.js` vergleicht nach erfolgreicher CSV-Vorschau ausschließlich **private**, dem ausgewählten Konto explizit zugeordnete Fixkostenpläne mit den lokal gelesenen negativen Buchungszeilen.
- Der Abgleich berücksichtigt normalisierte Bezeichnungen, den erwarteten Fälligkeitstermin mit ±7 Kalendertagen und den erwarteten Zahlungsbetrag. Ergebnisse: `matched`, `amount-differs`, `not-found`, `ambiguous`, `unknown-date`. Mehrdeutige Zahlungen werden **nicht** automatisch zugeordnet.
- Die Vorschau zeigt pro geprüftem Monat die Ergebnisse als **Hinweise**. Es werden weder Buchungen importiert noch Verträge oder Kontostände geändert. „Nicht gefunden“ ist **kein Nachweis** einer ausgebliebenen Zahlung.
- Das Modul ist im Offline-Cache enthalten, die Tests für private Kontentrennung, Betragsabweichung, Mehrdeutigkeit und fehlende Fälligkeit sind in die CI-Konfiguration aufgenommen.
- **Grenzen:** einfacher Textabgleich statt verlässlicher Gläubiger-ID, starres ±7-Tage-Fenster, keine automatische Bestätigung, keine Monatswechselzuordnung außerhalb des importierten Monats, keine sichere Authentifizierung und kein echter PDF-Binärimport. Browser- und Modulscripte wurden auf JavaScript-Syntax geprüft; vollständiger CI-Erfolg nicht bestätigt.

## Implementierungsschritt: Abweichungen bewusst bearbeiten (2026-11-18)
- Die CSV-Vertragsabgleichsvorschau bietet nun eine **manuelle Prüfmaske** für gefundene Preisabweichungen, passende Zahlungen, nicht gefundene Zahlungen und Verträge ohne Fälligkeit.
- Entscheidungen: **einmalige Abweichung** (nur im aktuellen Vorschaufenster markiert, keine Speicherung), **Vertragsbetrag korrigieren** (nur bei eindeutig gefundener Zahlung), **Fälligkeitstag korrigieren** (1–31).
- Änderungen an privaten Vertragsplänen verlangen eine zusätzliche Bestätigung. Vor der Änderung werden Kontokontext, privater Geltungsbereich und bestehender Vertrag erneut geprüft. Bei lokalem Speicherfehler werden Betrag und Termin zurückgesetzt.
- Die importierten CSV-Zeilen, tatsächlichen Buchungen und Kontostände bleiben unverändert; keine automatische Freigabe an den Haushalt. Browser-Syntax wurde geprüft, neue statische Regressionstests ergänzt.
- **Offen:** Änderungsverlauf/Versionierung, dauerhafte Kennzeichnung einmaliger Ausnahmen, nachvollziehbare Gültigkeit von Preisänderungen ab einem bestimmten Monat, echte Mehrbenutzer-Authentifizierung, vollständige automatisierte Tests und verlässlicher Vertragsbelegabgleich.

## Implementierungsschritt: Preisverlauf ab Gültigkeitsmonat (2026-11-18)
- Bestätigte Preisänderungen aus der CSV-Abweichungsprüfung fragen nach dem **Gültigkeitsmonat**. Das Modul `public-demo/contract-history.js` hält den ursprünglichen Betrag als `baseAmount` und dokumentiert Änderungen als `amountHistory: [{fromMonth,amount}]`.
- Die Monatsplanung, die erwartete Vertragsabbuchung und der CSV-Vertragsabgleich verwenden jeweils den für den ausgewählten Monat gültigen Betrag. Ältere Monate behalten ihren ursprünglichen Planbetrag; tatsächliche Buchungen werden nicht verändert.
- Die Fixkostenübersicht zeigt die Preisänderungsmonate und Beträge. Die allgemeine Bearbeitungsmaske verhindert bei vorhandener Historie eine direkte Betragsüberschreibung; für neue Änderungen ist weiterhin die bestätigungspflichtige Abweichungsprüfung vorgesehen.
- Offline-Cache, CI-Testkonfiguration und Tests für mehrere Preisstufen, unveränderte Altmonate und ungültige Eingaben sind ergänzt. JavaScript-Syntax der Browserdatei und des Historienmoduls geprüft.
- **Grenzen:** Preisverlauf ist eine lokale Demo-Funktion, kein manipulationssicheres Auditprotokoll. Es gibt noch keine Bearbeitungs-/Stornierungsmaske für Historieneinträge und keine tatsächliche private Benutzeranmeldung.

## Implementierungsschritt: Vertragsdetailansicht (2026-11-18)
- Über **Fixkosten → Details** öffnet sich innerhalb der Fixkostenansicht eine auf einen Vertrag begrenzte Detailkarte mit Kategorie, Status, gültigem Vertragsbetrag für den ausgewählten Monat, rechnerischem Monatsanteil, Zahlungsrhythmus, vertraglichem Fälligkeitstag, nächstem erwarteten Termin sowie Beginn/Ende.
- Die Detailkarte zeigt die dokumentierten Preisstufen und bis zu 30 tatsächlich vorhandene, über `fixedId` zugeordnete Ausgabenbuchungen (neueste zuerst). Es werden keine zusätzlichen Zahlungen erzeugt.
- Von der Detailkarte aus kann die bestehende Bearbeitungsmaske geöffnet werden; die Karte lässt sich wieder schließen. Regressionstest der Browseroberfläche ergänzt; Inline-JavaScript-Syntax geprüft.
- Noch offen: eigene navigierbare Vertragsroute, echte private Benutzerrechte, Änderungs-Audit und eine vollständige Ende-zu-Ende-Prüfung im Browser.

## Implementierungsschritt: Vertragshistorie mit monatlichem Soll-Ist-Abgleich (2026-11-18)
- Die Vertragsdetailkarte zeigt wahlweise **6 oder 12 Monate** rückwärts ab dem ausgewählten Monat. Pro Monat werden Soll-Abbuchung gemäß Rhythmus und gültiger Preisstufe, Summe bereits zugeordneter tatsächlicher Ausgaben und ein Prüfstatus angezeigt.
- `public-demo/contract-payments.js` unterscheidet `matched`, `amount-differs`, `unconfirmed`, `unknown-date`, `no-payment-due` und `unexpected-payment`. Ohne zugeordnete Buchung heißt der Status bewusst **ungeklärt**, nicht unbezahlt.
- Es werden ausschließlich bestehende Ausgaben mit passender `fixedId` berücksichtigt. Die Auswertung ist schreibgeschützt und verändert weder Verträge noch Kontostände. Der Offline-Cache und die CI-Testkonfiguration wurden ergänzt.
- Tests decken bestätigte Zahlungen, abweichende Beträge, fehlende Zuordnungen, Jahresrhythmen, Preisstufen und den Monatswechsel ab. JavaScript-Syntax geprüft; ein erfolgreicher vollständiger CI- oder Browsertest ist noch nicht bestätigt.
- **Offen:** separate Behandlung von Zahlungen, die wegen Bankarbeitstagen in einen anderen Kalendermonat fallen; dauerhafte Import-Zuordnung; echte private Mehrbenutzerrechte.

## Implementierungsschritt: Monatswechsel bei Vertragszahlungen (2026-11-18)
- Der Soll-Ist-Verlauf kann eine **bereits explizit dem Vertrag zugeordnete** Zahlung aus dem Nachbarmonat dem erwarteten Fälligkeitsmonat zuordnen, wenn Betrag exakt stimmt, die Datumsabweichung höchstens 7 Kalendertage beträgt und genau ein passender Kandidat vorliegt.
- Zugeordnete Zahlungen werden innerhalb der angezeigten Historie nur **einmal** gezählt. Eine vorhandene passende Buchung im Soll-Monat hat Vorrang. Die Oberfläche kennzeichnet verschobene Zuordnungen ausdrücklich.
- Bei mehreren passenden Kandidaten lautet der Status **mehrdeutig**; es erfolgt keine automatische Zuordnung. Bei Betragsabweichungen wird nicht über die Monatsgrenze hinweg zugeordnet.
- **Keine Feiertags- oder Bankarbeitstagsberechnung:** Die Datumsnähe ist lediglich ein vorsichtiger Hinweis, kein Nachweis des Zahlungsgrundes. Keine Buchung, kein Vertrag und kein Kontostand wird verändert.
- Regressionstests für eindeutige, mehrdeutige und abweichende Monatswechsel ergänzt; vollständige CI-/Browsertests bleiben gesondert zu prüfen.

## Implementierungsschritt: Mehrdeutige Zahlungen manuell klären (2026-11-18)
- Bei `ambiguous` im monatlichen Vertrags-Soll-Ist-Abgleich zeigt die Vertragsdetailkarte bereits vorhandene, diesem Vertrag explizit zugeordnete Buchungen als Auswahl an. Voraussetzungen: Betrag exakt gleich, Buchung im Nachbarmonat, höchstens 7 Tage Abstand zum Fälligkeitstermin.
- Die bestätigte Entscheidung wird lokal als `data.contractPaymentAssignments[entryId]={fixedId,month}` gespeichert. Sie ist im Soll-Ist-Verlauf als **Manuell bestätigt** sichtbar und kann wieder aufgehoben werden. Bankbuchung, Datum, Kontostand und Vertrag bleiben unverändert.
- Der Abgleich prüft weiterhin die bestehende `fixedId`-Verknüpfung; fremde Buchungen können nicht als Kandidaten gewählt werden. Manuelle Entscheidungen haben bei der Zuordnung Vorrang, und eine Buchung wird in der betrachteten Historie höchstens einmal gezählt.
- Tests für zwei gleich hohe Monatswechselbuchungen, eindeutige Zuordnung und fremde Kandidaten ergänzt; gezielter Laufzeit-Smoketest und JavaScript-Syntaxprüfung erfolgreich. Vollständige CI-/Browserprüfungen stehen aus.
- **Offen:** echte Mehrbenutzer-Zugriffskontrolle, Revisionsprotokoll, dauerhaftes UI zur Prüfung veralteter Zuordnungen nach Buchungsänderungen.

## Implementierungsschritt: zentrale Prüfliste für Vertragsabweichungen (2026-11-18)
- Die Fixkostenübersicht zeigt unter **Offene Vertragsprüfungen** für den ausgewählten Monat alle Verträge mit Status `unconfirmed`, `amount-differs`, `ambiguous`, `unknown-date` oder `unexpected-payment`.
- Pro Hinweis werden Vertragsname, Prüfgrund, erwarteter Betrag und Summe bereits zugeordneter Zahlungen angezeigt. **Prüfen** öffnet die bestehende Vertragsdetailkarte; es werden keine Zahlungen oder Verträge automatisch verändert.
- Die Liste nutzt den bestehenden `ContractPayments.summary`-Abgleich einschließlich bestätigter Monatswechselzuordnungen und Preisverlauf. Fehlende Zuordnungen werden ausdrücklich als **ungeklärt**, nicht als unbezahlt bezeichnet.
- Ein statischer Oberflächentest wurde ergänzt; JavaScript-Syntax der Browserdatei geprüft. Vollständiger CI- und Browserdurchlauf noch nicht bestätigt.
- **Offen:** nutzerbezogene Zugriffsrechte und Trennung der persönlichen Daten, dauerhafte Prüfung von ungültig gewordenen Zuordnungen, Filter nach Prüfgrund und explizite Erledigt-Markierungen.

## Implementierungsschritt: Filter und „Später prüfen“ (2026-11-18)
- Die zentrale Vertragsprüfliste kann nach Prüfstatus sowie nach **Später prüfen** gefiltert werden. Ein Zähler zeigt sichtbare und insgesamt offene Hinweise.
- Eine Zurückstellung wird lokal als `data.deferredContractReviews[contractId+'|'+month]=status` gespeichert und kann über **Wieder aktivieren** aufgehoben werden. Sie verändert weder Buchungen noch Verträge noch den Soll-Ist-Abgleich.
- Die Zurückstellung ist an den konkreten Prüfstatus gebunden: Nach einer Statusänderung wird der neue Hinweis nicht automatisch als zurückgestellt markiert. Die Liste bleibt auch ohne Filter verfügbar.
- Statischer Oberflächentest ergänzt und Inline-JavaScript-Syntax geprüft. Vollständige CI-/Browsertests sind noch nicht bestätigt.

## Implementierungsschritt: veraltete Vertragszuordnungen prüfen (2026-11-18)
- `ContractPayments.assignmentIssues` erkennt gespeicherte manuelle Monatszuordnungen, deren Vertrag oder Buchung nicht mehr vorhanden ist, deren `fixedId`-Verknüpfung nicht mehr passt oder deren Betrag, Datum beziehungsweise Fälligkeit nicht mehr mit der ursprünglichen Monatszuordnung vereinbar ist.
- Ungültige Zuordnungen werden beim Soll-Ist-Abgleich **nicht als manuell bestätigt** berücksichtigt. Die Fixkostenübersicht zeigt sie gesondert mit Begründung; über **Alte Zuordnung entfernen** kann nur die Zuordnungsentscheidung gelöscht werden, nicht die Buchung.
- Laufzeit-Smoketests für gültige, gelöschte und geänderte Buchungen sowie JavaScript-Syntaxprüfung erfolgreich; Regressionstests ergänzt. Vollständiger CI-/Browsertest nicht bestätigt.
- Die Erkennung läuft bei Darstellung der Fixkostenübersicht, nicht als Hintergrundbenachrichtigung. Keine automatische Reparatur und kein revisionssicheres Audit-Protokoll.

## Gesamtprüfung: CI und rückwirkende Preisänderungen (2026-11-18)
- Der GitHub-Actions-Lauf `44346937377` für den Entwicklungszweig wurde als **fehlgeschlagen** gemeldet; Backend- und PWA-Job waren betroffen. Die vollständigen Job-Logs waren über die verfügbare GitHub-Verbindung nicht abrufbar. Ursachen daher noch nicht abschließend geklärt.
- `ContractHistory.addAmountChange` erlaubt jetzt nachgetragene ältere Preisänderungen und hält `plan.amount` auf dem **chronologisch neuesten** dokumentierten Betrag, statt ihn auf einen nachträglich eingefügten älteren Wert zu setzen. Monatsgenaue `amountAt`-Werte bleiben erhalten.
- Regressionstest für rückwirkend eingefügte Preisänderungen ergänzt und bisherige Erwartung für ältere Änderungen angepasst. Gezielte Laufzeitprüfung mit Januar- und März-Änderungen erfolgreich.
- Veraltete statische Test-Erwartung für `ContractPayments.timeline` an den tatsächlichen Aufruf mit manuellen Zuordnungen angepasst.
- **Offen:** vollständige GitHub-CI-Ergebnisse der neuen Commits abwarten und weitere Fehlermeldungen anhand abrufbarer Logs beheben; keine Aussage über vollständig bestandene Tests.

## CI-Nachprüfung: veraltete PWA-Assertions (2026-11-18)
- Der Pull-Request-Workflow zum Commit `c02105629791df4aee7b293b0368357fff36e8e8` (Run `44348307193`) meldete erneut **failure** für Backend und PWA. GitHub-Job-Logs waren über die Verbindung nicht abrufbar; der konkrete Fehlertext ist nicht belegt.
- In `scripts/offline-import-shell.test.cjs` wurden sechs veraltete Assertions korrigiert: Service-Worker-Cache v9, Zurücksetzen der Reconciliation-Vorschau, monatsbezogener Fixkostenanteil, Preisverlauf in Fälligkeitsprognosen, Preisverlauf im CSV-Abgleich und vollständiger Rollback bei Speicherversagen.
- Alle `assert.match(html|sw,...)`-Muster dieser Testdatei wurden anschließend gegen die aktuelle Browserdatei und den Service Worker geprüft; **kein Mismatch** mehr. Dies ersetzt weder `node --test` noch einen erfolgreichen CI-Lauf.
- Backend-Fehlerursache weiterhin offen; neue Workflow-Ergebnisse nach dem Commit abwarten.

## CI-Diagnostik verbessert (2026-11-18)
- Der Pull-Request-Workflow zu `da649179146ad674a020f090c3ca50677edbf17e` (Run `44353929495`) war weiterhin in Backend und PWA fehlgeschlagen; GitHub-Job-Logs waren nicht abrufbar.
- Zwei weitere veraltete Assertions in `scripts/check-pwa.cjs` korrigiert (aktuelle Fixkostenüberschrift und Service-Worker-Cache v9). Alle direkten `assert.match/doesNotMatch`-Muster für die Browser-/PWA-Dateien wurden danach erfolgreich gegen den aktuellen Inhalt abgeglichen.
- Der Workflow schreibt nun Backend-Testergebnisse nach `backend-test.log` und PWA-Shell-/Testausgaben nach `pwa-shell.log` beziehungsweise `pwa-test.log`. Die Dateien werden mit `actions/upload-artifact@v4` auch bei Fehlschlägen als **backend-test-diagnostics** und **pwa-test-diagnostics** hochgeladen. `pipefail` bewahrt den eigentlichen Test-Exitcode.
- Diagnoseartefakte enthalten Testausgaben und sollten nicht mit echten Geheimnissen oder produktiven Finanzdaten befüllt werden. Die Backend-Ursache ist weiterhin unbekannt; noch kein vollständig erfolgreicher CI-Lauf bestätigt.

## Korrektur: fehlender Startmonat bei nichtmonatlichen Verträgen (2026-11-18)
- Bei vierteljährlichen und jährlichen Fixkostenplänen ohne `startMonth` ist der Fälligkeitszyklus nicht bestimmbar. `FixedSchedule.nextDue` liefert dafür jetzt `null`, `expectedInMonth` meldet `known:false` statt für jeden ausgewählten Monat eine Abbuchung anzunehmen.
- Die monatliche Rücklage wird weiterhin aus dem Zahlungsrhythmus berechnet. Monatliche Verträge mit `dueDay` bleiben ohne `startMonth` prognostizierbar.
- Regressionstest und gezielte Laufzeitprüfung für monatlich/vierteljährlich/jährlich ergänzt; vollständige CI-Bestätigung weiterhin offen.
- Workflow `44355425281` meldete Backend und PWA als fehlgeschlagen; obwohl Diagnoseartefakte konfiguriert wurden, waren für diesen Lauf keine Artefakte abrufbar. Die tatsächliche Job-Ursache ist damit weiterhin nicht belegt.

## Vertragsabgleich: strenge Datumsprüfung und beschädigte Zuordnungen (2026-11-18)
- `ContractPayments.validDate` akzeptiert nur echte ISO-Kalendertage; beispielsweise werden `2026-02-30` und `2026-04-31` nicht mehr als gültige Buchungstage verarbeitet. Gültige Schalttage bleiben erlaubt.
- `assignmentIssues` toleriert nun fehlende beziehungsweise beschädigte manuelle Zuordnungsobjekte und meldet sie als ungültig, statt beim Zugriff auf den Monat abzustürzen.
- Regressionstests ergänzt und gezielte Laufzeitprüfungen durchgeführt. Der CI-Lauf `44355882401` meldete weiterhin Backend- und PWA-Fehler; keine Diagnoseartefakte abrufbar. Vollständiger Testlauf weiterhin unbestätigt.

## Veraltete manuelle Entscheidungen blockieren keine erneute Prüfung (2026-11-18)
- `ContractPayments.candidates` ignoriert bei der Kandidatenauswahl eine frühere manuelle Monatszuordnung, wenn `assignmentIssues` sie als ungültig bewertet. Damit kann dieselbe vorhandene Buchung nach einer Änderung wieder korrekt geprüft und bewusst neu zugeordnet werden.
- Gültige Zuordnungen zu einem anderen Monat bleiben weiterhin ausgeschlossen. Bankbuchungen und Kontostände werden nicht verändert; die gesonderte Bereinigungsanzeige für veraltete Entscheidungen bleibt erhalten.
- Regressionstest und gezielte Laufzeitprüfung für alte Oktober-Zuordnung, November-Kandidaten und gültige manuelle Zuordnung erfolgreich.
- Workflow zu `ed3e707e0a75ec3e45e7e5d26ef7d84b42076c4c` (Run `44356741270`) weiterhin als fehlgeschlagen gemeldet. Keine vollständige CI-Bestätigung.

## Manuelle Monatszuordnung in Einzelmonatsansichten (2026-11-18)
- `ContractPayments.timeline` reserviert jetzt auch solche Buchungen, die gültig einem anderen Vertragsmonat zugeordnet sind, der außerhalb des angezeigten Zeitfensters liegt.
- Damit wird eine manuell dem November zugewiesene Dezember-Buchung bei der isolierten Dezember-Auswertung nicht ein zweites Mal als Zahlung gezählt. Der November bleibt bei der isolierten Auswertung korrekt als manuell bestätigt markiert.
- Regressionstest ergänzt und gezielte Laufzeitprüfung für November, Dezember und kombinierte Zweimonatsansicht erfolgreich. Keine Veränderung der Originalbuchungen oder Kontostände.
- Der GitHub-Workflow zu `24832cf3d183f4a439f6f3ca0daa2b1d19d4aca3` (Run `44357768969`) meldete weiterhin `failure`; vollständige CI-Bestätigung steht aus.

## Datumsprüfung: Jahrhundert-Schaltjahre (2026-11-18)
- Die Kalendervalidierung in `ContractPayments` berechnet Monatslängen und gregorianische Schaltjahre jetzt direkt statt über `Date.UTC`, das Jahre 0–99 speziell behandelt. Jahr 0000 wird nicht als gültiges Buchungsjahr angenommen.
- Regressionstests: 1900-02-29 ungültig, 2000-02-29 gültig, 0000-02-29 ungültig. Gezielte Ausführung der drei Fälle erfolgreich; vollständige CI weiterhin unbestätigt.
- Der letzte geprüfte GitHub-Workflow `44357768969` war weiterhin fehlgeschlagen. Der genaue CI-Fehler ist mangels abrufbarer Diagnostik nicht geklärt.

## Monatswechsel: echte Sollmonatszahlung hat Vorrang (2026-11-18)
- `ContractPayments.timeline` prüft jetzt vor der Kandidatenverschiebung, ob eine noch nicht anderweitig verwendete, betragsgleiche Buchung im tatsächlichen Fälligkeitsmonat existiert.
- Ist sie vorhanden, erzeugen zusätzliche Zahlungen im Nachbarmonat keinen fälschlichen Status `ambiguous`. Fehlt die Sollmonatszahlung, bleiben mehrere gleich plausible Kandidaten weiterhin `ambiguous` und werden nicht automatisch ausgewählt.
- Regressionstest und gezielte Laufzeitprüfung für beide Fälle ergänzt; es werden keine Kontobewegungen verändert.
- GitHub-Workflow `44375781157` zum vorherigen Commit meldete weiterhin `failure`. Der vollständige CI-Test ist nicht bestätigt.

## Designabgleich mit den zwei Referenzscreenshots (2026-11-18)
- Referenz A: gemeinsames Desktop-/Tablet-Dashboard mit grünem Einkommensbereich, Monatsübersicht, getrennten Fixkosten für Gemeinsam/Max/Laura, variablen Budgets, Sparpotenzial, Ringdiagramm und Sparzielen.
- Referenz B: mobile Kontoübersicht mit großem grün-türkisem Guthabenblock, Einnahmen/Ausgaben, zwei Kostenkarten, Verteilungsdiagramm und fünfteiliger Navigation mit mittigem Plus.
- Erste tatsächliche UI-Anpassung: grün-weiße Farbwelt, weichere Karten, größere Guthaben-Typografie, mobil optimierte fünfteilige Navigation und zentraler Plus-Button. Dieser öffnet derzeit den vorhandenen Finanzbereich, nicht unmittelbar ein neues Buchungsformular. Der PWA-Shell-Check wurde an die neue Navigation angepasst.
- Noch offen: echtes zweispaltiges mobiles Kostenlayout, gemeinsame Dashboard-Ansicht, Budget-Ringdiagramm, Sparziele und Sparpotenzial-Karten sowie Screenshot-Vergleich in einem echten Browser. Keine Screenshot-Beträge als echte Daten übernehmen; die bisherige lokale Demo bleibt ohne sichere Anmeldung/Synchronisierung.
- Die visuelle Änderung wurde noch nicht im Browser und nicht durch einen vollständigen erfolgreichen CI-Lauf bestätigt.

## Dashboard-Design: Karten und Ringdiagramm (2026-11-18)
- Startseite ergänzt um eine responsive Übersicht nach den zwei Referenzbildern: Einnahmen und Monatssaldo (Ist), Fixkosten-Rücklagen, variable Ist-Ausgaben nach Kategorie und Ausgabenring (Fixkostenbuchungen versus variable Buchungen).
- Alle Werte werden aus den vorhandenen lokalen Daten für den ausgewählten Monat berechnet; keine Referenzbild-Beträge und keine zusätzlichen Bankbuchungen. Rücklagen sind ausdrücklich keine Ist-Zahlungen. Ohne Buchungen zeigt der Ring einen neutralen Hintergrund.
- Die ursprüngliche detaillierte Startübersicht bleibt vorerst darunter erhalten, damit bestehende Funktionen nicht verloren gehen. Der mobile Zwei-Spalten-Entwurf muss noch auf echten Geräten auf Lesbarkeit geprüft werden.
- PWA-Shell-Prüfungen um die neuen Dashboard-Elemente ergänzt. Vollständiger Browser- und CI-Test weiterhin offen; sichere Mehrbenutzertrennung, Synchronisierung und automatische PDF-Erkennung sind nicht Teil dieser Demo.

## Sparpotenzial-Karte nach Designvorlage (2026-11-18)
- Die Startseite zeigt nun für maximal fünf Kategorien mit angelegtem variablem Monatsbudget den Ist-Betrag und den verbleibenden Spielraum beziehungsweise die Budgetüberschreitung. Rot kennzeichnet Überschreitungen, grün verbleibende Budgets.
- Ohne variable Monatsbudgets wird die Karte nicht angezeigt; keine fiktiven Werte oder automatische Sparversprechen. Nur Buchungen ohne Fixkostenzuordnung fließen in den Vergleich ein.
- JavaScript-Syntax des aktuellen Inline-Skripts geprüft und PWA-Shell-Assertions ergänzt. Ein vollständiger Browser- und CI-Lauf steht weiterhin aus.

## Einnahmen nach Kontoinhaber in der Demo (2026-11-18)
- Die Startseite zeigt erfasste Einnahmen des ausgewählten Monats nach Inhaber des zugeordneten Kontos: Person A, Person B, Gemeinsam oder Nicht zugeordnet. Unbekannte Konten werden nicht willkürlich einer Person zugewiesen.
- Die Zahlen sind reine lokale Ist-Buchungen; es wird weder ein gemeinsamer Haushaltsanspruch noch eine Freigabe daraus abgeleitet. Person A/B bleiben Demo-Platzhalter, nicht Max/Laura-Logins. Private Daten sind in dieser Browser-Demo nicht durch Anmeldung getrennt.
- PWA-Shell-Assertion ergänzt und Inline-JavaScript auf Syntax geprüft. Vollständige CI und visueller Browsertest stehen aus.

## Manuelle Sparziele in der Browser-Demo (2026-11-18)
- Die Startseite bietet nun Sparziele mit Name, Zielbetrag, manuell eingetragenem bereits zurückgelegtem Betrag und Fortschrittsbalken. Ziele können angelegt und nach Bestätigung entfernt werden.
- Speicherung im bisherigen lokalen Demodatensatz unter `savingsGoals`; keine Bankbuchung, keine automatische Abbuchung, keine Kontostandsänderung und keine behauptete sichere Trennung der Nutzer. Bei fehlgeschlagener Speicherung wird die Änderung zurückgenommen.
- Fehlerhafte Sparziel-Datensätze werden bei der Anzeige übersprungen, neue IDs vermeiden vorhandene numerische IDs. PWA-Shell-Assertions ergänzt; Inline-JavaScript-Syntax geprüft, aber noch kein vollständiger Browser-/CI-Test.

## Qualitätstest: PWA-Assertions und GitHub Actions (2026-11-18)
- Bei einer direkten Gegenprüfung aller `assert.match`-/`assert.doesNotMatch`-Ausdrücke für `publicHtml` in `scripts/check-pwa.cjs` wurde eine falsche Erwartung entdeckt: `Variable Ausgaben · Ist` statt der tatsächlich gerenderten Überschrift `Variable Ausgaben`. Die Assertion wurde korrigiert; danach stimmten alle 234 auf `publicHtml` bezogenen regulären Ausdrücke mit dem HTML-Quelltext überein.
- Dies ist eine statische Gegenprüfung, **kein** vollständiger `node scripts/check-pwa.cjs`-Lauf und kein Browsertest.
- GitHub-Actions-Run `44405486362` zum vorherigen Stand meldete `failure` für `backend` und `pwa`. Die Job-Step-Abfragen lieferten keine Schritte und die Artefaktliste war leer; eine belastbare Ursache für beide Jobfehler ist deshalb noch nicht belegt. Ein grüner CI-Lauf nach der Korrektur wurde nicht nachgewiesen.

## Sparziel-Fortschritt nachträglich ändern (2026-11-18)
- Pro Sparziel kann der manuell angegebene bereits zurückgelegte Betrag über ein eigenes Formular aktualisiert werden. Negative/ungültige Beträge werden abgelehnt; das bestehende Sparziel wird nur lokal geändert und bei Speicherfehler zurückgesetzt.
- Die Aktualisierung verändert weder Konten noch Buchungen und überweist kein Geld. Fortschritt kann auch oberhalb des Zielbetrags liegen; die visuelle Fortschrittsleiste bleibt bei 100 % begrenzt, die Euro-Werte bleiben sichtbar.
- Inline-JavaScript und die Syntax von `scripts/check-pwa.cjs` geprüft; alle 237 statisch ausgewerteten `publicHtml`-Regex-Assertions entsprechen dem aktuellen HTML. Ein kompletter Node-Testlauf und ein echter mobiler Browsertest sind damit nicht ersetzt.

## Startseite ohne Konten und Monatsauswahl (2026-11-18)
- Im leeren Demo-Zustand ohne Konten, Buchungen und Fixkosten ist das manuelle Sparziel-Formular jetzt direkt erreichbar; bisher wurde es nur im gefüllten Dashboard gerendert.
- Bei vorhandenen Finanzdaten steht die Monatsauswahl jetzt vor den Monatskarten statt darunter. Die detaillierte Bestandsübersicht bleibt erhalten.
- Inline-JavaScript-Syntax geprüft und zwei PWA-Shell-Assertions ergänzt; alle 239 statisch geprüften `publicHtml`-Assertions stimmen überein. Dies ersetzt weder einen vollständigen Node-Testlauf noch eine Browser-/Mobilprüfung.

## Schmale iPhone-Ansicht und Offline-Cache (2026-11-18)
- Bei Viewport-Breiten bis 390 CSS-Pixel werden Fixkosten- und variable Kostenkarte einspaltig statt zweispaltig angezeigt; bei höchstens 340 Pixeln stapeln sich zusätzlich die oberen Kennzahlen und die Ringdiagramm-Legende.
- Der Cache-Name des öffentlichen PWA-Service-Workers wurde von `haushaltsplaner-public-demo-v9` auf `haushaltsplaner-public-demo-v10` erhöht. Der bestehende Aktivierungsmechanismus entfernt ältere öffentliche Shell-Caches; lokale Finanzdaten werden dabei nicht angefasst.
- Zwei CSS-Assertions und eine Cache-Assertion ergänzt. Inline-JavaScript und Testdatei sind syntaktisch gültig; alle 241 statisch ausgewerteten `publicHtml`-Regex-Assertions passen. Ein tatsächlicher Safari-/Chrome-Layouttest und vollständiger CI-Lauf sind weiterhin erforderlich.

## Sparziele vollständig manuell bearbeiten (2026-11-18)
- Im bestehenden Sparziel-Formular können nun Name, Zielbetrag und bereits zurückgelegter Betrag gemeinsam aktualisiert werden. Zielbetrag muss positiv, Sparbetrag nicht negativ und der Name nicht leer sein (max. 80 Zeichen).
- Bei einem lokalen Speicherfehler wird der vorherige Zustand wiederhergestellt. Die Änderung erzeugt weder Buchungen noch automatische Überweisungen.
- PWA-Shell-Assertions angepasst; 244 statisch ausgewertete `publicHtml`-Regex-Assertions passen zum aktuellen HTML. Syntaxprüfung erfolgreich; vollständiger Node-/Browser-/CI-Test bleibt ausstehend.


## 2026-11-18 – Fremdwährungen in kopierten PDF-Tabellen strenger abweisen

- Der lokale PDF-**Text**adapter lehnt explizite Fremdwährungsüberschriften nun auch ohne Klammern ab (z. B. `Betrag USD`, `Betrag in USD`, `Umsatz CHF`, `Amount GBP`). Auch bei einer unklaren Datumsüberschrift wird die fremde Währung nicht als Euro verarbeitet.
- Regressionstests prüfen die Ablehnung einschließlich der nicht buchenden Monatsvorschau sowie weiterhin zulässige EUR-Beträge.
- Keine Binär-PDF-Extraktion, kein OCR, keine Änderung von Buchungen/Kontoständen und keine Freigabe für echte Finanzdaten.
- CI-Stand bei Umsetzung: Run `44409086955` meldet beide Jobs als `failure`, aber die Verbindung liefert keine Jobschritte, Logs oder Artefakte; Ursache und vollständiger Teststatus bleiben ungeklärt.
