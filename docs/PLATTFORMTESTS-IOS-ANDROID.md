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
| Kamera öffnen, Aufnahme bestätigen oder abbrechen | offen | offen | offen | offen |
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
