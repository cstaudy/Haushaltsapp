# UI-/UX-Pruefbericht – 29.11.2026

## Zweck und Nachweisgrenzen

Dieser Bericht bewertet die bestehende Benutzeroberflaeche vor einer umfassenden Designphase. Es wurden keine KI-generierten Entwuerfe und keine produktiven Daten verwendet. Die Aufnahmen stammen aus der vorhandenen Browser-Testoberflaeche mit der synthetischen Fixture `synthetic-ui-v2` sowie aus zwei bereits bedienten Android-AVDs.

Die zentrale Galerie liegt in `docs/ui-screenshots/index.html`. Das Maschinenmanifest liegt in `docs/ui-screenshots/manifest.json`. Enthalten sind 20 Browseraufnahmen (Desktop und Smartphone, jeweils Hellmodus) und 7 echte Android-Smartphoneaufnahmen, insgesamt 27 Aufnahmen. Der aktuelle Browser-Demo-Stand besitzt keinen Dunkelmodus-Schalter; Dunkelmodus ist deshalb `NOT_AVAILABLE`. Eine echte iOS-Ausfuehrung ist unter Windows ohne Xcode oder autorisiertes Apple-Geraet `NOT_RUN`.

## Bewertungsskala

- **Gut:** Inhalt und naechste Handlung sind ohne zusaetzliche Erklaerung erkennbar.
- **Beobachtung:** Bedienung ist moeglich, aber Begriffe, Dichte oder Rueckmeldung sollten in der Designphase verbessert werden.
- **Offen:** Der Bereich ist im aktuellen Teststand nur als Teilansicht, Textnachweis oder automatisierter Pfad belegt.

## Bereichsbewertung

| Ansicht / Bereich | Screenshot-Nachweis | Uebersichtlichkeit | Verstaendlichkeit | Informationshierarchie | Bedienungsaufwand | Ueberfluessig / belastend | Fehlende Erklaerungen | Inkonsistenzen / Verbesserungspotenzial |
|---|---|---|---|---|---|---|---|---|
| Startseite / Uebersicht | `browser-home-*-light.png` | Beobachtung | Gut | Gut | Niedrig bis mittel | Viele Karten koennen die Kernsumme ueberdecken | Bedeutung von Plan, Ist und frei verfuegbar weiter erklaeren | Kernsummen, Hinweise und Aktionen staerker gruppieren |
| Konten | `browser-accounts-*-light.png`, Android-Planungsnachweis | Gut | Beobachtung | Gut | Mittel | Test-/Hinweistext nimmt Platz ein | Sichtbarkeit und Freigabestatus direkt an jedem Konto erklaeren | Private, freigegebene und gemeinsame Konten visuell eindeutig trennen |
| Einnahmen und Ausgaben | `browser-finances-*-light.png` | Gut | Gut | Gut | Mittel | Filter und Zusatzhinweise konkurrieren teilweise | Plan-/Ist-Definition am Filter erklaeren | Vorzeichen, Kategorien und Planwerte einheitlich darstellen |
| Buchungserfassung | `browser-booking-form-*-light.png` | Gut | Gut | Gut | Mittel | Viele Felder fuer einfache Buchung | Wirkung von privat/gemeinsam und Belegbindung erklaeren | Pflichtfelder und Bestaetigung klarer priorisieren |
| Fixkosten / Abonnements / Kredite | `browser-fixed-subscriptions-loans-*-light.png` | Beobachtung | Beobachtung | Mittel | Mittel bis hoch | Vertragsdetails und Soll-Ist-Hinweise sind dicht | Quartals-/Jahresumrechnung und ungeklaert vs. ungezaehlt erklaeren | Einfache Zusammenfassung von Detailansicht trennen |
| Budgets | `browser-budgets-*-light.png` | Gut | Gut | Gut | Niedrig bis mittel | Viele Kategorien auf kleiner Breite | Unterschied Budget, Ist und Restbetrag erklaeren | Warnzustand und Eingabefeld konsistent farblich markieren |
| Ruecklagen / Sparziele | `browser-home-*-light.png`, Android-Planungsnachweis | Beobachtung | Gut | Mittel | Mittel | Zielplanung und Monatsruecklage koennen verwechselt werden | Explizit sagen, dass Planung keine automatische Buchung ausloest | Fortschritt, Zieltermin und Monatsbedarf in einer kompakten Karte zusammenfuehren |
| Haustierplanung | in der Startseiten-/Planungsstruktur enthalten; keine eigene Browserroute | Offen | Beobachtung | Offen | Mittel | — | Kostenintervall, Tierbezug und Planwirkung fehlen als sichtbare Kurzinfo | Eigene Karte oder klarer Unterbereich fuer Tier und Kosten |
| Zukunftsrechner | in der Startseiten-/Planungsstruktur enthalten; keine eigene Browserroute | Beobachtung | Beobachtung | Mittel | Mittel | Szenarioauswahl kann die Ergebniszeile verdrangen | Annahmen, Unsicherheit und keine Buchungswirkung sichtbar halten | Ergebnis, Annahmen und Szenarien klarer trennen |
| Statistiken / Trends | `browser-home-*-light.png` als Dashboard-Kontext | Beobachtung | Beobachtung | Mittel | Mittel | Viele Kennzahlen konkurrieren | Zeitraum, Datenbasis und fehlende Daten erklaeren | Ein einheitliches Diagramm-/Kartenmuster definieren |
| Belegarchiv / Dokumente | `browser-documents-*-light.png` | Beobachtung | Gut | Mittel | Mittel | Filter, Suche und OCR-Aktionen liegen nah beieinander | Lokale Verarbeitung und fehlende Datei klar anzeigen | Datei, Metadaten und Buchungswirkung visuell trennen |
| Foto-/PDF-Erfassung / OCR | `browser-ocr-confirmation-*-light.png`, Android-Vorarbeiten | Gut | Gut | Gut | Mittel | OCR-Vorschlag und manuelle Eingabe koexistieren | Erkannt vs. bestaetigt noch staerker kennzeichnen | Bestaetigungsaktion als einziger primarer Abschluss hervorheben |
| Gemeinsamer Haushalt | `browser-shared-*-light.png`, `android-shared-household-smartphone.png` | Beobachtung | Beobachtung | Mittel | Mittel bis hoch | Rollen-, Einladung- und Finanzhinweise sind zahlreich | Privat vs. gemeinsam und Rechteentzug direkt erklaeren | Rollenstatus und Haushalt wechseln in eine stabile Kopfzeile |
| Kostenaufteilung | in `browser-shared-*-light.png` und Backend-/Android-Testpfad | Beobachtung | Beobachtung | Mittel | Mittel | Prozentwerte ohne Personenkontext sind schwer lesbar | Zahler, Anteil und Zielbetrag je Person erklaeren | Keine technischen IDs in der sichtbaren Darstellung; Namen/Labels verwenden |
| Profile / Freigaben | `browser-profile-settings-*-light.png` | Gut | Beobachtung | Mittel | Niedrig bis mittel | Sicherheits- und Freigabeeinstellungen liegen eng zusammen | Welche Daten privat bleiben, vor dem Speichern erklaeren | Gefahrenzone und normale Einstellungen trennen |
| Einstellungen | `browser-profile-settings-*-light.png` | Gut | Gut | Gut | Niedrig | — | Cloud-Default-off und Testmodus deutlich als Entwicklungszustand markieren | Ein konsistentes Muster fuer Speichern, Erfolg und Fehler nutzen |
| Cloud-Sicherung | Android-Cloud-/Haushaltsnachweis; produktiver Cloud-Default bleibt deaktiviert | Beobachtung | Beobachtung | Mittel | Mittel | Fortschritt, Speicher und Restore koennen ueberladen wirken | Verschluesselung, Schluessel und ausdrueckliche Vorschau erklaeren | Cloud-Status, Aktion und Restore-Gefahrenzone getrennt darstellen |
| Desktop-Ansicht | alle `browser-*-desktop-light.png` | Gut | Gut | Gut | Niedrig bis mittel | Horizontale Breite wird nicht immer fuer Prioritaet genutzt | — | Mehrspaltige Karten nur bei echter Vergleichbarkeit einsetzen |
| Smartphone-Ansicht | alle `browser-*-smartphone-light.png` plus Android-PNGs | Beobachtung | Gut | Mittel | Mittel | Lange Karten und viele Untertexte | Abschnittsueberschriften und Zurueckweg deutlicher | Touch-Ziele, Sticky-Aktion und Scrollposition pruefen |

## Festgestellte Bedienungsprobleme

1. Die Bereiche `Haustierplanung`, `Zukunftsrechner` und `Statistiken` sind fachlich vorhanden, aber im Browser nicht als eigenstaendige Navigationspunkte erkennbar. Fuer die Designphase sollte entschieden werden, ob sie als eigene Bereiche oder als klar benannte Planungssektionen erscheinen.
2. Planwerte, Ist-Werte, Ruecklagen und frei verfuegbares Geld verwenden mehrere aehnliche Begriffe. Jede Ansicht sollte die Rechenbasis direkt neben dem Wert anzeigen.
3. Bei gemeinsamer Kostenaufteilung darf keine technische Benutzer-ID als sichtbares Label erscheinen. Die Anzeige braucht einen Namen oder eine gekuerzte, erklaerte Identitaet.
4. Die Browser-Testoberflaeche hat keinen Dunkelmodus. Es gibt deshalb keinen belastbaren Hell-/Dunkelvergleich; dieser bleibt ein eigenes Design-Gate.
5. Der Android-Planungsbildschirm ist bedienbar, zeigt im leeren Fixture aber wenig Inhalt. Ein vollstaendiger Designreview benoetigt einen stabilen synthetischen Plan-/Ist-Datensatz auf dem AVD.
6. Spracheingabe bleibt bis zu einer sicheren Audioquelle `NOT_RUN`. Die UI muss den fehlenden Offline-Dienst als Zustand anzeigen und darf keine Buchung automatisch speichern.

## Empfohlene Reihenfolge fuer die spaetere Designbesprechung

1. Informationsarchitektur und Navigation: Planung, gemeinsamer Haushalt, Dokumente und Cloud klar gruppieren.
2. Finanzsprache: Plan/Ist, Ruecklage, verfuegbar, Zahler und Anteil mit einem einheitlichen Glossar versehen.
3. Smartphone-Layout: Kartenlaenge, Touch-Ziele, sticky Speichern/Bestaetigen und Rueckweg pruefen.
4. Sicherheitskommunikation: private/gemeinsame Sichtbarkeit, Cloud-Verschluesselung, Restore-Vorschau und Rechteentzug erklaeren.
5. Erst danach Farb-, Typografie- und Dunkelmodusentscheidungen treffen.

Dieser Bericht ist eine Vorbereitungsgrundlage. Er erklaert keine Funktion fuer abnahmebereit, wenn der zugehoerige Plattform- oder Sicherheitsnachweis in der Abnahmematrix fehlt.

## Fortschreibung 29.11.2026

### Gerenderte Varianten und stabile Bedienziele

- Die interaktive Vergleichsvorschau `docs/design-preview/index.html` ergänzt die Bestandsaufnahme um drei tatsächlich bedienbare Varianten. Sie ist kein KI-Entwurf und verwendet ausschließlich dieselben eingebetteten synthetischen Daten.
- Variante A priorisiert die Finanzübersicht, Variante B die Analyse und Variante C die schnelle Erfassung. Der konkrete Vergleich mit der bestehenden Oberfläche steht in `docs/DESIGN-PROTOTYPEN-2026-11-29.md`.
- Die mobile Oberfläche hat jetzt deterministische Accessibility-/`testID`-Ziele. Das reduziert instabile Scroll- und Eingabeabhängigkeiten, ersetzt aber nicht den noch offenen vollständigen Zwei-AVD-Praxistest.

- Die Galerie umfasst jetzt 27 reale Aufnahmen: 20 Browser-Aufnahmen und 7 Android-Smartphone-Aufnahmen mit synthetischen Daten. Die Android-Aufnahmen decken Start, Konten, Analyse, Fixkosten, weitere Funktionen, Planung und gemeinsamen Haushalt ab.
- Ein neuer UX-Konzeptentwurf liegt in `docs/DESIGN-UX-KONZEPT-2026-11-29.md`. Er priorisiert Finanzinformationen vor Cloud-Verwaltung und hält drei Varianten für die spätere gemeinsame Auswahl fest. Eine umfassende optische Neugestaltung wurde nicht begonnen.
- Die geprüften Quelltexte verwenden wieder korrekte deutsche Umlaute. Ein bereits lokal gespeicherter historischer Demo-Haushalt mit alter, falsch dargestellter Bezeichnung wurde nicht automatisch gelöscht; er ist als Altbestand sichtbar und muss vor einem Design-Freeze kontrolliert bereinigt werden.
- Der Entwicklungsmodus zeigt weiterhin den React-Native-Hinweis zur veralteten `SafeAreaView`-Komponente. Das ist kein funktionaler Regressionstestfehler, aber ein offener Stabilitäts-/UX-Punkt vor einer release-nahen Abnahme.
- Der isolierte Zwei-Nutzer-Runner besteht 11/11. Die UI-Teilnachweise auf zwei AVDs umfassen Einladung/Annahme, gemeinsame Buchung, gemeinsame Konten, Offline-Wiederanlauf und bestätigte Löschung. Konfliktprüfung, Rechteentzug und Haushaltstrennung bleiben als UI-Gates offen; der Backend-Vertrag ist separat vollständig getestet.
