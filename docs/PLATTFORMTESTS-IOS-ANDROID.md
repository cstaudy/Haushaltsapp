# Plattformtests: iPhone und Android

**Status: Testplan, keine bestandenen Gerätetests.** Die öffentliche Vorschau verwendet ausschließlich fiktive Daten. Keine echten Belege, Konten oder persönlichen Finanzdaten eingeben.

## Gleichwertige Freigabekriterien

Eine Funktion gilt erst als plattformübergreifend geprüft, wenn alle zugehörigen Schritte sowohl auf **iPhone mit Safari** (Browser und installierte Web-App) als auch auf **Android mit Chrome** (Browser und installierte Web-App) bestanden wurden. Abweichungen dokumentieren und vor Freigabe beheben oder einen gleichwertigen, verständlichen Alternativweg anbieten. Die GitHub-CI prüft Quellcode und simulierte Belegtexte, **keine echten Smartphones**.

| Testfall | iPhone Safari | iPhone PWA | Android Chrome | Android PWA |
| --- | --- | --- | --- | --- |
| Start, Finanzen, Mehr öffnen und zurück navigieren | offen | offen | offen | offen |
| Tastatur, Dezimalbetrag, Datum und Formularfehler | offen | offen | offen | offen |
| Fiktive Buchung bearbeiten, speichern und löschen | offen | offen | offen | offen |
| Private/gemeinsame Kennzeichnung nur als lokale Demo erkennbar | offen | offen | offen | offen |
| Datei JPEG/PNG aus Galerie auswählen | offen | offen | offen | offen |
| Kamera öffnen, Aufnahme bestätigen oder abbrechen | Aufnahme bestätigt, Vorschau sichtbar; Abbruch offen | offen | offen | offen |
| HEIC/HEIF: tatsächliche Decodierung bzw. klarer Fehlerhinweis | offen | offen | offen | offen |
| PDF wählen: manuelle Texteingabe statt erfundener OCR | offen | offen | offen | offen |
| Gleiche Datei erneut auswählen | offen | offen | offen | offen |
| Leere, zu große und nicht unterstützte Datei | offen | offen | offen | offen |
| TextDetector vorhanden/nicht vorhanden: korrekter Hinweis | offen | offen | offen | offen |
| Beispielbeleg, unsichere Beträge und manuelle Korrektur | offen | offen | offen | offen |
| Dialog während Erkennung schließen/Tab wechseln: kein alter Vorschlag | offen | offen | offen | offen |
| Offline neu öffnen, Datenbestand und Speichergrenzen | offen | offen | offen | offen |
| Screenreader, Zoom, große Schrift, Kontrast und Touch-Ziele | offen | offen | offen | offen |

## Ablauf pro Plattform

1. Vorschau unter https://haushaltsplaner-vorschau.onrender.com öffnen, Version des Betriebssystems und Browsers notieren.
2. Nur fiktive Buchungen und fiktive Belege verwenden; keine realen Finanzdaten.
3. Alle Tabellenzeilen in Browser und installierter PWA durchführen; Ergebnis mit **bestanden**, **fehlgeschlagen**, **nicht unterstützt (Fallback geprüft)** oder **nicht getestet** eintragen.
4. Bei Problemen reproduzierbare Schritte, erwartetes/tatsächliches Ergebnis, OS-/Browser-Version und anonymisierten Screenshot erfassen.
5. Nach Fehlerbehebung auf beiden Plattformen erneut testen. Eine funktionierende Browser-API allein reicht nicht als OCR-Freigabe.

## Bekannte Grenzen

- Die experimentelle lokale Fotoerkennung setzt aktuell `TextDetector` voraus. Der Bild-Ladepfad hat einen Fallback, **die OCR-Engine selbst nicht**.
- PDF-Text wird nicht automatisch ausgelesen; Text muss eingefügt werden.
- `capture="environment"` ist ein Hinweis an den Browser und keine Garantie, welche Kamera oder Auswahloberfläche erscheint.
- Die Auswahl eines HEIC-Bildes garantiert nicht, dass der Browser es decodieren oder erkennen kann.
- Die Demo bietet weder sichere Synchronisation noch echte gemeinsame Konten. Die Freigabe für reale Finanzdaten ist ausdrücklich ausstehend.

## Nachweis pro Testlauf

Datum: _offen_ · Tester: _offen_ · Gerät/OS: _offen_ · Browser/Version: _offen_ · App-Modus: _offen_ · Ergebnisse: _offen_ · offene Fehler: _offen_.

## OCR- und Bilderkennung: erster praktischer Testdurchlauf (2026-11-17)

**Noch kein Smartphone-Ergebnis erfasst.** Den Test auf allen vier Zielumgebungen durchführen: iPhone Safari, iPhone als installierte PWA, Android Chrome, Android als installierte PWA.

1. **OCR-Selbsttest:** `https://haushaltsplaner-vorschau.onrender.com/ocr-test.html` öffnen. Den sichtbaren fiktiven Beleg prüfen und „Texterkennung testen“ antippen. Erwartete OCR-Wörter: `TESTMARKT`, `12.11.2026`, `24,90`. „Nicht unterstützt“ ist **kein bestandener OCR-Test**, aber ein erwartbarer Browser-Fallback. Ausgabe und Browser-/OS-Version notieren.
2. **Bilderkennung in der App:** `https://haushaltsplaner-vorschau.onrender.com/` öffnen, „Beleg erfassen“ wählen. Ein eigens erstelltes **fiktives** JPEG- und PNG-Belegbild auswählen; prüfen, ob Bildvorschau, Betrag und Datum erkennbar sind und die manuelle Eingabe funktioniert. Falls `TextDetector` vorhanden ist, erkannte Felder gegen das Bild prüfen; nie ungeprüft speichern.
3. **Kamera und Formate:** Kameraaufnahme mit einem fiktiven Testbeleg probieren. HEIC/HEIF separat prüfen: entweder sichtbare Vorschau oder klarer Fallback-Hinweis. PDF darf keine automatische OCR vortäuschen.
4. **Fehlerfälle:** Textdatei mit Endung `.jpg`, SVG, leere Datei und Datei über 12 MB müssen abgewiesen werden. Bei zwei unmittelbar nacheinander ausgewählten Bildern darf ein altes OCR-Ergebnis den neuen Beleg nicht überschreiben.
5. **Datenschutz:** Nur fiktive Belege verwenden. Kein Upload; im Browser-Netzwerkprotokoll bei Bedarf prüfen, dass Belegbilder nicht übertragen werden. Das lokale OCR-Testbild ist synthetisch und bleibt im Browser.

| Prüfpunkt | iPhone Safari | iPhone PWA | Android Chrome | Android PWA |
| --- | --- | --- | --- | --- |
| OCR-Selbsttest: TESTMARKT / Datum / 24,90 | nicht unterstützt – TextDetector fehlt (Fallback noch zu prüfen) | offen | offen | offen |
| JPEG/PNG-Vorschau aus echten fiktiven Testbildern | bestanden: bereitgestelltes PNG sichtbar; manuelle Eingabe funktioniert | offen | offen | offen |
| OCR-Ergebnis in Belegerfassung gegen Bild prüfen | offen | offen | offen | offen |
| HEIC/HEIF: Vorschau oder verständlicher Fallback | offen | offen | offen | offen |
| Dateifehler und Abbruch/Wechsel | offen | offen | offen | offen |

**Ergebnisprotokoll pro Lauf:** Datum/Uhrzeit, Gerät, OS-Version, Browser-Version, Browser oder PWA, Prüfpunkt, Ergebnis (`bestanden`, `fehlgeschlagen`, `nicht unterstützt – Fallback geprüft`, `nicht getestet`), erkannter Text ohne persönliche Daten, erwartetes Ergebnis, tatsächliches Ergebnis, reproduzierbare Schritte. Erst nach echten Läufen „offen“ ändern. Der synthetische OCR-Test ersetzt keine vollständigen Foto-/Kamera-/Bilddecoder-Tests.

### Echtes Testergebnis: iPhone Safari – 2026-11-17

Vom Testenden zurückgemeldet: **„iPhone Safari OCR-Test: Nicht unterstützt – TextDetector fehlt.“** Die synthetische OCR-Diagnose konnte mangels Browser-API nicht ausgeführt werden. **Status: nicht unterstützt; manueller Fallback in der Belegerfassung noch nicht auf diesem Gerät bestätigt.** iPhone-Modell, iOS-Version und Safari-Version noch unbekannt. Keine Aussage über JPEG-/HEIC-Bildanzeige, Kamera, iPhone-PWA oder Android möglich. Kein OCR-Erfolg behauptet. Nächster Schritt: fiktives JPEG/HEIC in Safari auswählen, Bildvorschau und manuelle Eingabe testen; danach plattformübergreifende lokale OCR evaluieren.

### Echtes Testergebnis: iPhone Safari – Bildvorschau und manuelle Eingabe (2026-11-17)

Rückmeldung: **„iPhone Safari Bildtest: Bild sichtbar, manuelle Eingabe funktioniert.“** Testbild: eigens generierter fiktiver TESTMARKT-Beleg (PNG; Gesamt 5,77 EUR; Datum 12.11.2026). **Bestanden:** Anzeige dieses PNG-Belegbilds und manuelle Eingabe in der Belegerfassung auf dem getesteten iPhone in Safari. **Nicht getestet:** JPEG, HEIC/HEIF, Kamera, PWA, Android, korrekte automatische Extraktion oder Speicherung des Belegs. Das zuvor dokumentierte OCR-Ergebnis bleibt **nicht unterstützt (`TextDetector` fehlt)**. iPhone-Modell und OS-/Safari-Version sind nicht bekannt.

### Echtes Testergebnis: iPhone – Foto eines Stuhls in der Vorschau (2026-11-17)

Vom Testenden wurde ein Screenshot der laufenden Haushaltsapp mit sichtbar geladenem Stuhlfoto und Schaltfläche „Bildvorschau entfernen“ bereitgestellt. **Bestätigt:** Ein ausgewähltes Foto wird in der mobilen Bildvorschau dargestellt. **Nicht bestätigt:** Ursprünglicher Datei-MIME-Typ bzw. HEIC/HEIF-Decodierung, OCR, Kameraaufnahmeweg, Bildinhalt-Signatur, iPhone-Safari-gegen-PWA-Modus und Android. Der Screenshot zeigt ein Browser-Interface, aber die genaue Umgebung/Version ist nicht verifiziert. Diesen Test **nicht** als HEIC bestanden markieren. Weitere Prüfung: Foto-Dateityp auf dem iPhone feststellen oder getrennten HEIC-Test mit nachweisbarem Format durchführen.

### Präzisierung zum iPhone-Fototest (2026-11-17)

Der Testende erläutert: Das Stuhlfoto wurde **zuerst mit der iPhone-Kamera aufgenommen** und **danach über Medien/Galerie in der Haushaltsapp ausgewählt**. Bestätigter Pfad: vorhandenes Kamerafoto aus der Galerie importieren und als Vorschau anzeigen. **Nicht** getestet: der app-interne Knopf „Kamera öffnen“ mit direkter Aufnahme. Originalformat HEIC/HEIF weiterhin unbekannt, da die Galerie-/Browserauswahl umwandeln kann. Keine OCR-Prüfung anhand dieses textfreien Stuhlfotos.

### Echtes Testergebnis: iPhone Safari – direkte Kameraaufnahme (2026-11-17)

Der Testende bestätigt ausdrücklich, das neue Foto **direkt über die Kamera aus der App** aufgenommen und anschließend unmittelbar in der Vorschau angezeigt zu haben. Ein bereitgestellter Screenshot zeigt die Bildvorschau des neu aufgenommenen Fotos und „Bildvorschau entfernen“. **Bestanden:** App-interner Kamera-Aufruf mit bestätigter Aufnahme und sichtbarer Bildvorschau auf dem getesteten iPhone. **Noch offen:** Kameraabbruch, HEIC/HEIF-Originaldateityp, automatische OCR, iPhone-PWA und Android. Das Motiv enthält keinen Testbelegtext; daher keine Aussage zur OCR-Qualität.

### Echtes Testergebnis: iPhone Safari – Tesseract.js OCR (2026-11-17)

Screenshot des Testenden zeigt den fiktiven TESTMARKT-Beleg und **automatisch eingefügten OCR-Text** nach Nutzung der neuen Tesseract.js-Schaltfläche. Sichtbar erkannt: `Gesamt 5,77€`, `Datum: 12.11.2026`, `Äpfel 1 kg 2,49€`; fehlerhaft: `Milch 11 129` statt `Milch 1 l 1,29 €`. **Bestätigt:** Experimentelle OCR liefert Text im Belegtextfeld auf dem getesteten iPhone in Safari trotz fehlendem `TextDetector`. **Noch nicht bestätigt:** Korrekte Übernahme des Gesamtbetrags in den Buchungsvorschlag, Vollständigkeit des OCR-Textes, Offline-Funktion, Datenschutz-Netzwerkprüfung, iPhone-PWA und Android. Automatische Buchung ohne Bestätigung bleibt verboten. Die frühere Zeile zur TextDetector-Diagnose bleibt „nicht unterstützt“, denn Tesseract.js ist ein separater Pfad.

### Echtes Testergebnis: iPhone Safari – OCR bis zur erfassten Buchung (2026-11-17)

Screenshot des Testenden zeigt in **Finanzen** einen Eintrag **„Testmarkt“**, Kategorie **„Lebensmittel“**, Sichtbarkeit **„Nur für mich“**, Betrag **„−€ 5,77“**. In Verbindung mit dem vorherigen Screenshot (Tesseract.js OCR erkennt auf fiktivem Beleg „Gesamt 5,77€“ und „Datum: 12.11.2026“) ist die **End-to-End-Strecke Bild → OCR-Text → Belegauswertung → angezeigte Buchung** für diesen einzelnen Testbeleg auf dem getesteten iPhone Safari bestätigt. Nicht aus dem Screenshot ersichtlich: Buchungsdatum, vollständige Felder vor Bestätigung, Korrektheit bei anderen Belegen, dauerhafte Speicherung nach Neustart oder Offline-Funktion. Es handelt sich um fiktive Vorschau-Daten, keine echte Bankbuchung.

### Echtes Testergebnis: iPhone Safari – Buchungsdatum bestätigt (2026-11-17)

Der Testende hat die zuvor per Tesseract.js aus dem fiktiven TESTMARKT-Beleg erzeugte Buchung über **„Bearbeiten“** geöffnet und bestätigt, dass dort das Datum **12.11.2026** steht. Damit sind bei diesem einen End-to-End-Test **Geschäft Testmarkt, Gesamtbetrag 5,77 EUR, Kategorie Lebensmittel, Sichtbarkeit Nur für mich und Datum 12.11.2026** in der erfassten Buchung bestätigt. Die OCR hatte weiterhin einen erkennbaren Einzelpositionsfehler („Milch 11 129“); das Ergebnis beweist keine allgemeine OCR-Zuverlässigkeit. Weitere Geräte, Belege, Persistenz, Offline-Betrieb und Datenschutz-Netzwerkprüfung bleiben offen.
