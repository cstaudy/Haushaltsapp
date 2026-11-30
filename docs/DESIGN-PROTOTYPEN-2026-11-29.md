# Gerenderte Designprototypen – 29.11.2026

## Zweck und Abgrenzung

Diese Vorschau ist eine isolierte, lokale Design- und UX-Grundlage. Sie ersetzt die bestehende App nicht und aktiviert keine Cloud-Funktion. Alle Werte sind fest eingebettete synthetische Beispieldaten. Es gibt keine Netzwerkverbindung, keine Zugangsdaten und keine direkte Datenbank- oder Storage-Anbindung.

Die zentrale Vorschau liegt unter [docs/design-preview/index.html](design-preview/index.html). Die gerenderten Aufnahmen und die Maschinenbeschreibung liegen in [docs/design-preview/gallery.html](design-preview/gallery.html) und [docs/design-preview/manifest.json](design-preview/manifest.json).

## Reproduzierbarer Nachweis

- `node scripts/capture-design-preview.cjs` erstellt mit einem temporären Edge-Profil sechs Aufnahmen: drei Varianten, Desktop/hell sowie Smartphone/dunkel.
- `node scripts/design-preview-interaction.cjs` bedient Variante C im Dunkelmodus, erfasst eine synthetische Buchung erst nach Bestätigung und blendet ein Startseitenmodul aus.
- `node --test scripts/design-preview.test.cjs scripts/android-ui-scenarios.test.cjs` prüft Vorschau, Manifest, fehlende Secrets und die mobilen UI-Szenarien.
- Die aktuelle Gesamtregression ist `985/985 PASS`; der Interaktionslauf meldet zusätzlich `PASS design-preview-interaction`.

## Vergleich der Varianten

| Variante | Grundidee | Geeignet für | Nachweis |
|---|---|---|---|
| A | Ruhige Finanzzentrale mit Kontostand, frei verfügbarem Betrag, Plan/Ist und klaren Karten | bevorzugte Basis für den Alltag | `variant-a-desktop-light.png`, `variant-a-smartphone-dark.png` |
| B | Dichtes Analyse-Dashboard mit stärkerer Informations- und Diagrammhierarchie | Desktop, Trends und Monatsauswertungen | `variant-b-desktop-light.png`, `variant-b-smartphone-dark.png` |
| C | Schnellaktionen, kurze Wege und sichtbare Buchungserfassung | Smartphone und tägliche Eingaben | `variant-c-desktop-light.png`, `variant-c-smartphone-dark.png` |

Die vorgeschlagene Richtung bleibt daher: A als Basis, B für Desktop/Statistiken und C für schnelle Aktionen. Die Auswahl ist noch nicht endgültig beschlossen.

## Gemeinsame Informationsarchitektur

Alle Varianten verwenden dieselbe alternative Hauptnavigation:

`Start · Finanzen · Erfassen · Planung · Mehr`

Finanzinformationen stehen vor technischen Einstellungen. Cloud-Sicherung, Profil und Gefahrenzone erscheinen ausschließlich unter `Mehr`. Private und gemeinsame Informationen sind jeweils mit `Privat` beziehungsweise `Gemeinsam` gekennzeichnet. `Plan` und `Ist` werden getrennt dargestellt; Hinweise auf mögliche Doppelzählungen bleiben sichtbar.

## Designsystem im Prototyp

- de-AT-Lokalisierung mit Euro- und Datumsformatierung
- ruhige Grün-/Neutralfarben, hoher Kontrast und sichtbarer Fokuszustand
- responsive Karten, Tabellen- und Diagrammflächen für Desktop und Smartphone
- Hell-/Dunkelmodus
- zugängliche Beschriftungen, `aria-current`, `aria-pressed`, Formularlabels und Bestätigung vor dem Speichern
- einblendbare Startseitenmodule im lokalen Vorschauzustand
- keine automatische Buchung, keine automatische Löschung und keine produktive Cloud-Aktion

## Bestehende Oberfläche gegenüber Vorschlag

| Kriterium | Bestehende App / bisheriger Demo-Stand | Prototypen | Konsequenz für die spätere Designphase |
|---|---|---|---|
| Informationshierarchie | Finanz- und technische Bereiche liegen teilweise näher beieinander | Finanzzentrale zuerst, technische Funktionen in `Mehr` | A als Ausgangspunkt prüfen |
| Alltagssprache | Funktional verständlich, einzelne lange Hinweise und technische Begriffe | kurze Handlungslabels und erklärende Zusatzzeilen | Texte kürzen, Sicherheitsdialoge behalten |
| Buchungserfassung | mehrere Formulare und Bereiche | ein kurzer, bestätigungspflichtiger Schnellfluss | C-Muster für tägliche Eingaben bewerten |
| Plan/Ist | fachlich vorhanden, in einzelnen Ansichten verteilt | gemeinsamer sichtbarer Vergleich ohne Vermischung | A/B-Muster in die echte App übertragen |
| Statistiken | fachlich vorhanden, teilweise nachgelagert | Diagramm- und Vergleichsschwerpunkt in B | B nur für Analysebereiche verwenden |
| Private/gemeinsame Daten | vorhanden, aber erklärungsbedürftig | Kennzeichnung direkt an Karte und Buchung | Begriffe und Sichtbarkeit vereinheitlichen |
| Cloud und Einstellungen | technisch erreichbar, dürfen die Finanzübersicht nicht dominieren | ausschließlich unter `Mehr` | keine Cloud-Karte als primäre Aktion |
| Dark Mode | im aktuellen Produkt-/Demo-Stand nicht vollständig abgenommen | in der isolierten Vorschau gerendert und bedient | noch kein Produktnachweis |

## Abnahmeübersicht

- **PASS:** isolierte HTML-Vorschau, sechs tatsächliche Screenshots, drei Varianten, Dark-/Light-Rendering, responsive Darstellung und ein interaktiver Browserlauf.
- **FAIL:** kein Fehler im abschließenden Vorschau- oder Gesamtregressionslauf.
- **BLOCKED:** endgültige Designauswahl und Übertragung in die bestehende App warten auf die gemeinsame Designentscheidung; die vollständige Zwei-AVD-UI-Abnahme bleibt ein separates funktionales Gate.
- **NOT_RUN:** echte iOS-/Hardwareausführung, produktiver Dark Mode der bestehenden App und produktive Cloud-Aktivierung.

Eine umfassende optische Neugestaltung wurde nicht begonnen. Die Vorschau ist bewusst reversibel und lokal.

## Aktueller Nachtrag – Designrevision und responsive Capture – 29.11.2026

Die erste Vorschau wurde deutlich überarbeitet: Die Finanzübersicht nutzt jetzt eine moderne, ruhigere Finanz-App-Hierarchie mit prominentem monatlich frei verfügbarem Betrag, getrenntem Kontostand und offenen Fixkosten, sichtbarer Plan-/Ist-Trennung, Einnahmen-/Ausgaben-/Budget-/Trenddiagrammen, Sparziel-Fortschrittsbalken und Schnellaktionen für Buchung, Belegfoto und Spracheingabe. Der Wechsel zwischen `Meine Finanzen` und `Unser Haushalt` ist direkt erreichbar. Cloud- und technische Hinweise sind aus der primären Übersicht entfernt; Sicherheits- und Bestätigungstexte bleiben an den fachlich passenden Stellen erhalten.

Die synthetischen Werte werden aus den im Prototyp definierten Buchungen, Fixkosten, Rücklagen und Budgets berechnet. Insbesondere ist der verfügbare Betrag `3.045,10 €` der aktuelle Kontostand `4.260,00 €` abzüglich offener Fixkosten `1.034,90 €` und Rücklage `180,00 €`; bereits im Kontostand enthaltene Ist-Ausgaben werden nicht erneut abgezogen.

Der Capture-Lauf setzt die Viewportgröße je Aufnahme ausdrücklich mit `page.setViewportSize()` und prüft danach `innerWidth`, `innerHeight`, den aktiven Breakpoint, horizontales Überlaufen, responsive Navigation, beschriftete Bedienelemente, Touch-Ziele und Formularlabels. Der aktuelle Lauf erzeugt `3 Varianten × 2 Viewports × 2 Themes = 12/12 PASS` mit `390×844` für Smartphone und `1440×1000` für Desktop. Fixture-Version: `synthetic-design-v2`.

| Variante | Überarbeitete Richtung | Aufnahmen |
|---|---|---|
| A | Ruhige Finanzzentrale mit stärkster Alltagshierarchie | `variant-a-smartphone-light/dark.png`, `variant-a-desktop-light/dark.png` |
| B | Analytischer Verlauf mit blauem Akzent und dichterem Diagramm-Schwerpunkt | `variant-b-smartphone-light/dark.png`, `variant-b-desktop-light/dark.png` |
| C | Schnelle tägliche Aktionen mit dunklerem, kontrastreichem Teal-/Blaucharakter | `variant-c-smartphone-light/dark.png`, `variant-c-desktop-light/dark.png` |

Die Prototypen bleiben eine Auswahlgrundlage. Die eigentliche App wurde nicht umfassend optisch umgebaut; die endgültige Richtung wird erst nach gemeinsamer Auswahl übertragen.

## Aktueller Nachtrag – kombinierte Designrichtung und vollständige Preview-Bereiche – 29.11.2026

Die kombinierte Richtung ist jetzt als `variant=final` bedienbar. Sie übernimmt die ruhige Informationshierarchie aus A, die Euro-skalierten Analysefunktionen aus B und die Schnellaktionen aus C. Die Startseite unterscheidet ausdrücklich zwischen `Verfügbarem Kontogeld` (aktueller Kontostand abzüglich offener Bindungen) und `Monatlichem Überschuss` (Einnahmen minus Ist-Ausgaben, Planwerte und Rücklagen).

Ergänzt wurden:

- ein gemeinsames SVG-Symbolsystem für Navigation, Konten, Belege, Sprache, Analyse, Haushalt und Einstellungen
- individuell auswählbare Akzentfarben (`Teal`, `Blau`, `Violett`, `Koralle`)
- `Hell`, `Dunkel` und `System` als Darstellungsmodi
- verschiebbare Startseitenmodule per Drag-and-drop sowie barrierearme Auf-/Ab-Steuerung und Ausblenden
- nächste fällige Zahlungen mit Datum, Bereich und Plan-Kennzeichnung
- interaktive Diagramme mit Euro-Achsen, Zeitfenster und Monatsfokus
- eine einheitliche Budget-Warnlogik: Grün `im Plan`, Gelb `aufmerksam`, Rot `überschritten`
- vollständige Preview-Bereiche für Finanzen, Erfassung, Planung, Mehr, Konten, Haushalt und Darstellung/Sicherheit
- Formulare für Buchung, Belegvorschlag, Spracheingabe, Fixkosten, Budgets, Sparziele, Konten und Haushaltseinladung

Der aktuelle Capture-Lauf erzeugt `48/48 PASS`: historische A/B/C-Vergleichsaufnahmen sowie die kombinierte Richtung für Startseite, Ist-/Plan-/Analyseansichten, Buchungserfassung, Budgetplanung, Startseitenmodule, Konten, Haushalt und Einstellungen. Jede Aufnahme prüft `page.setViewportSize()`, `innerWidth`, `innerHeight`, Breakpoint, Overflow, Navigation, Touch-Ziele, Control-Namen und Formularlabels. Smartphone-Aufnahmen verwenden `390×844`, Desktop-Aufnahmen `1440×1000`; Hell- und Dunkelmodus sind enthalten. Fixture: `synthetic-design-v3-final-combined`.

Die Vorschau bleibt lokal, synthetisch und reversibel. Die umfassende Übertragung in die eigentliche App ist weiterhin bis zur gemeinsamen Designauswahl gesperrt. Für die lokale Edge-Ausführung wird Playwright aus dem isolierten temporären Runner über `NODE_PATH` geladen; ohne diesen lokalen Runner wird kein externes Paket nachinstalliert und der Capture-Gate bleibt bewusst fehlgeschlagen.
-
## Aktueller Nachtrag 30.11.2026 – Übertragung in die echte App begonnen

Die kombinierte Richtung A+B+C ist freigegeben. Die echte App-Shell verwendet nun die fünf Bereiche `Start · Finanzen · Erfassen · Planung · Mehr` und das gemeinsame Tokenmodul `mobile/src/designSystem.mjs` mit Hell/Dunkel/System und vier Akzentfarben. Die Preview bleibt synthetische Referenz; sie ersetzt keine Produktfunktion und keine Plattformabnahme.

Der aktuelle Produktnachweis ist bewusst getrennt: Regression 988/988 und Expo-Webexport PASS, Browser-Realbedienung wegen Web-SQLite-Initialzustand NOT_RUN/BLOCKED, Android wegen nicht startendem ADB NOT_RUN und iOS unter Windows NOT_RUN. Neue echte App-Screenshots werden erst nach erfolgreicher Bedienung ergänzt.
