# Design- und UX-Konzept – Haushaltsapp

Die gerenderten und interaktiven Varianten sind in `docs/design-preview/index.html` und `docs/DESIGN-PROTOTYPEN-2026-11-29.md` verfügbar. Variante A bleibt die Basis, B ergänzt Desktop/Statistiken und C schnelle Alltagsaktionen. Die Entscheidung ist noch offen; die bestehende App wird bis dahin nicht umfassend umgestaltet.

Stand: 29.11.2026  
Status: Bestandsaufnahme und Entscheidungsgrundlage; keine umfassende optische Neugestaltung umgesetzt.

Dieses Dokument bündelt die praktische UI-Beobachtung aus der isolierten Browser-Instanz und zwei Android-AVDs. Es definiert die Richtung für die spätere Designphase, ohne die bestehende Funktions- oder Sicherheitsarchitektur vorzeitig umzubauen.

## Nachweisbasis

- Browser: 20 reale Aufnahmen in einer separaten Edge-/Playwright-Instanz mit synthetischen Daten.
- Android: sieben reale Smartphone-Aufnahmen (`android-overview-smartphone.png`, `android-accounts-smartphone.png`, `android-analysis-smartphone.png`, `android-fixed-smartphone.png`, `android-more-smartphone.png`, `android-planning-smartphone.png`, `android-shared-household-smartphone.png`).
- Gemeinsamer Haushalt: Einladung/Annahme, gemeinsame Sichtbarkeit, gemeinsame Buchung und bestätigte Löschsynchronisierung wurden auf zwei AVDs bedient. Ein erneuter Login als Owner und Member sowie die Auswahl desselben Testhaushalts wurden mit frischen Sitzungen bestätigt; die durchgängige UI-Sequenz für Konflikt, Rechteentzug und Trennung blieb wegen des instabilen langen Scroll-/Eingabestatus offen und ist als BLOCKED dokumentiert.
- Dunkelmodus: im aktuellen Browser-/Android-Stand nicht belastbar vorhanden; NOT_RUN.
- iOS: unter Windows ohne Xcode und Apple-Gerät nicht ausführbar; NOT_RUN.

## Informationsarchitektur

Finanzinformationen stehen vor Cloud- und Verwaltungseinstellungen. Die Plattformen verwenden dieselben fachlichen Gruppen und dieselben Begriffe:

| Ebene | Mobile Navigation | Browser-Navigation | Inhalt |
|---|---|---|---|
| 1 | Start | Start | Kontostände, Einnahmen, Ausgaben, frei verfügbar, nächste sinnvolle Aktion |
| 1 | Konten | Konten | private Konten, freigegebene Konten, gemeinsame Konten, Umbuchungen |
| 1 | Analyse | Analyse | Zeitraum, Plan/Ist, Kategorien, Budgets, Trends und Diagramme |
| 1 | Fixkosten | Fixkosten | Fixkosten, Abos, Kredite, Intervalle, tatsächliche Zuordnung |
| 1 | Mehr | Weitere Funktionen | Buchung, Planung, Sparziele, Haustiere, Zukunftsrechner, Dokumente, Haushalt, Profil |
| 2 | Einstellungen | Einstellungen | Cloud-Sicherung, Wiederherstellung, Sicherheit, Datenschutz, Sprache und Darstellung |

Grundregel: Cloud ist eine sichere Funktion unter Einstellungen/Mehr, nicht die Startseite. Private und gemeinsame Werte erhalten in jeder Liste ein sichtbares Kennzeichen (`Privat`, `Gemeinsam`, `Freigegeben`) und niemals eine technische Benutzer-ID.

## Einheitliches Designsystem – Zielzustand

Die folgenden Werte sind ein Vorschlag für die Designentscheidung, noch keine verbindliche Implementierung.

### Layout und Komponenten

- Raster: 4/8/12/16/24/32 dp; Kartenabstand mindestens 12 dp.
- Karten: Radius 12–16 dp, eine Informationsebene pro Karte; keine langen Sicherheits- oder Fachtexte im primären Wertbereich.
- Primäre Aktion: pro Ansicht höchstens eine visuell dominante Aktion; Speichern, Löschen und Wiederherstellen räumlich und farblich klar trennen.
- Touch-Ziele: mindestens 44 dp; wichtige Aktionen zusätzlich mit verständlichem Accessibility-Label.
- Formulare: Pflichtfelder zuerst, Beispiele direkt am Feld, Euro-Beträge in `de-AT`, keine stillen Default-Buchungen.
- Listen: Wert rechtsbündig, Kontext darunter, Privat-/Gemeinsam-Chip links; Filter und Suche oberhalb der Liste.
- Diagramme: immer mit Zeitraum, Datenbasis, Einheit und zugänglicher Textzusammenfassung; Farben allein dürfen keine Bedeutung tragen.

### Farben und Typografie

| Rolle | Helles Theme | Dunkles Theme (Vorschlag) | Verwendung |
|---|---|---|---|
| Primär | `#176B51` | `#7AD9B2` | Hauptaktion und positive Navigation |
| Fläche | `#F4F6F5` | `#1D2522` | Karten und ruhige Bereiche |
| Text | `#17343A` | `#F4F7F5` | Haupttext |
| Hinweis | `#8A4B08` | `#F5C06A` | Prüfung nötig, nicht automatisch falsch |
| Fehler | `#B42318` | `#FF8A80` | fehlgeschlagene Aktion |

Hauptwerte sollen groß und kurz sein; Erläuterungen stehen darunter in einem Satz. Überschriften verwenden eine konsistente Hierarchie. Zahlen werden immer mit `Intl.NumberFormat('de-AT', { style: 'currency', currency: 'EUR' })` bzw. `dd.mm.yyyy` dargestellt.

### Sprache und Verständlichkeit

- `Plan` = künftig vorgesehener Betrag; `Ist` = tatsächlich gespeicherte Buchung; `Verfügbar` = Ist-Einnahmen minus Ist-Ausgaben minus noch nicht gebuchte Planwerte.
- `Rücklage` wird nie als bereits vorhandenes Geld bezeichnet.
- `Zahler` und `Anteil` werden bei gemeinsamer Ausgabe zusammen mit dem Namen angezeigt.
- Lange technische Erklärungen wandern in „Warum sehe ich das?“ oder Hilfe; der primäre Ablauf bleibt handlungsorientiert.
- Deutsche Umlaute, österreichisches Euro- und Datumsformat und verständliche Alltagssprache sind ein Abnahmekriterium. Die neu aufgenommenen Android-Ansichten verwenden korrekte Umlaute; auf einem bereits verwendeten AVD bleibt zusätzlich eine ältere, falsch gespeicherte synthetische Demo-Bezeichnung sichtbar. Sie wurde nicht automatisch gelöscht und bleibt vor dem Design-Freeze als Altbestand zu prüfen.

## Gestaltungsvarianten für die spätere Auswahl

### Variante A – Ruhiger Finanzkompass

Finanzübersicht, frei verfügbar und nächste Aktion stehen auf Start; Details liegen in ausklappbaren Karten. Grün/neutral, hohe Lesbarkeit, wenige primäre Aktionen. Gute Orientierung für tägliche Nutzung, aber weniger Daten gleichzeitig sichtbar.

### Variante B – Kompaktes Finanzdashboard

Start zeigt mehrere kleine Kennzahlen, Trenddiagramm und Plan/Ist-Karte in einem Raster. Gut für Desktop und erfahrene Nutzer, auf kleinen Geräten aber dichter und erklärungsbedürftiger.

### Variante C – Aufgabenorientierter Haushalt

Start priorisiert „Buchung erfassen“, „Beleg prüfen“, „Sicherung erstellen“ und „Abweichung ansehen“. Sehr klar für konkrete Aufgaben, aber weniger geeignet als dauerhafte Finanzübersicht.

Die Auswahl bleibt offen. Empfehlung für einen ersten Prototyp: Variante A mit einzelnen Elementen aus B für Desktop und aus C für bestätigungspflichtige Aufgaben.

## UX-Bestandsaufnahme und nächste Designfragen

| Bereich | Aktueller Befund | Designfrage |
|---|---|---|
| Start | Finanzwerte sind sichtbar, aber Karten und erklärende Texte konkurrieren. | Welche zwei Werte müssen ohne Scrollen sichtbar sein? |
| Konten | Private, freigegebene und gemeinsame Konten sind fachlich vorhanden. | Wie wird Freigabe dauerhaft am Konto erklärt? |
| Analyse | Zeitraum, Kategorien und Balken sind verständlich, aber dicht. | Welche Kennzahl ist für den gewählten Zeitraum die wichtigste? |
| Fixkosten | Planwerte, Abos und wiederkehrende Kosten liegen in einer Ansicht. | Wie werden Soll, Ist und eindeutige Zuordnung in einer Zeile lesbar? |
| Planung | Sparen, Haustiere, Szenarien und Kostenausgleich sind fachlich getrennt. | Welche Planung gehört in den täglichen Überblick, welche in Mehr? |
| Dokumente | Suche, Metadaten, Datei und OCR-Bestätigung sind vorhanden. | Wie werden „erkannt“ und „bestätigt“ unmissverständlich getrennt? |
| Gemeinsamer Haushalt | Rollen, Einladungen, private/gemeinsame Buchungen und Rechte liegen nah beieinander. | Wie werden Sichtbarkeit und Gefahrenzone getrennt? |
| Cloud | Sicherung und Wiederherstellung sind sicherheitskritische Aktionen. | Wie werden Status, Fortschritt, Schlüssel und Restore-Vorschau ohne Überladung gezeigt? |
| Einstellungen | Sicherheits- und Testzustände sind funktional vorhanden. | Welche Optionen gehören in Sicherheit, welche in Darstellung? |

## Barrierefreiheit und Plattformkonsistenz

- Gleiche Fachbegriffe, Reihenfolge und bestätigungspflichtige Aktionen in Browser, Android und iOS.
- Screenreader-Labels für Beträge, Sichtbarkeit, Status und primäre Aktionen; Fokusreihenfolge folgt der visuellen Reihenfolge.
- Kontrast nach WCAG-AA-Ziel, nicht nur farbliche Statussignale; Fehler und Erfolg zusätzlich als Text.
- Große Schrift und dynamische Textgröße dürfen Karten nicht abschneiden; Formulare müssen vertikal nutzbar bleiben.
- Offline, abgelaufene Session, fehlende Berechtigung und fehlendes Offline-Sprachmodell werden als verständliche Zustände mit nächster Aktion angezeigt.
- Cloud- und Restore-Aktionen benötigen Vorschau, explizite Bestätigung und eine sichtbare Information, welche Daten privat bzw. gemeinsam sind.

## Abnahmekriterien für die Designphase

Die optische Überarbeitung beginnt erst nach der funktionalen Zwei-AVD-Abnahme. Dann werden pro Variante reale Screenshots mit denselben synthetischen Datensätzen in Hell- und Dunkelmodus sowie Desktop- und Smartphone-Größen erstellt. Jede Änderung wird gegen Informationshierarchie, Bedienaufwand, Barrierefreiheit, deutsche Lokalisierung und Sicherheitskommunikation geprüft.

Offen bleiben bis dahin: echte Audio-Transkription, iOS-Hardware, produktiver Betrieb und die vollständige UI-Sequenz für Konflikt, Rechteentzug und Haushaltstrennung.
