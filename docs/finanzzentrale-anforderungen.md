# Produktziel: persönliche Finanzzentrale

Status: abgestimmte Zielanforderungen; **keine Behauptung, dass alle Funktionen implementiert sind**.

## Grundprinzip
Die App ist keine bloße Haushaltsbuchliste. Die Startseite zeigt den finanziellen Ist-Zustand, Verpflichtungen, kommende Abbuchungen, verfügbare Mittel und konkrete Ausgabentreiber. Nutzer können alles manuell erfassen, korrigieren und nachträglich ändern. Bankanbindung ist optional und kommt nach der Sicherheits- und Synchronisierungsphase.

## Ersteinrichtung (jederzeit änderbar und überspringbar)
1. Konten: Name, Typ, Währung, Saldo, Stichtag; optional Bargeld und Sparkonto.
2. Einnahmen: Gehalt, sonstige Einnahmen, Betrag, Rhythmus und Zahltag.
3. Kredite: Gläubiger, Restschuld, Zinssatz, Rate, Abbuchungstag, Start/Ende, Sondertilgungen; Tilgungsplan bei bekannten Konditionen.
4. Fixkosten: Betrag, Kategorie, Empfänger, Intervall (monatlich/vierteljährlich/jährlich), nächster Fälligkeitstag, Abbuchungskonto, Ende.
5. Budgets und Sparziele: Kategorienlimits, Zielbetrag, monatliche Sparrate.

## Dashboard
- Kontostand je Konto und gesamt, mit Stichtag und Datenquelle (manuell / Import / Bank).
- Prognose bis Monatsende: erwartete Einnahmen minus geplante Zahlungen; getrennt vom Ist-Saldo.
- Fällige Zahlungen, Kreditraten und offene Verpflichtungen.
- Einnahmen, Ausgaben und Saldo nach frei wählbarem Zeitraum.
- Ausgabenrangliste, Anteile und Trends je Kategorie; Budgetüberschreitungen und vorsichtige Sparhinweise.
- Keine doppelte Zählung von Kontotransfers, Kredit-Tilgungsanteil oder importierten Duplikaten.

## Kategorien
Bestehende Hauptkategorien: Lebensmittel, Drogerie & Pflege, Haushalt, Wohnen, Mobilität, Freizeit, Gesundheit, Tierhaltung, Sonstiges.
Ergänzungen als konfigurierbare Haupt-/Unterkategorien: Tabak/Zigaretten, Versicherungen, Abonnements, Kommunikation/Internet, Steuern/Gebühren, Restaurant/Lieferdienst, Kleidung, Bildung, Geschenke, Reisen, Kinder/Familie, Kreditkosten/Zinsen.
Fixkosten ist **eine Eigenschaft der Buchung**, nicht exklusiv eine Kategorie. Nutzer können Kategorien umbenennen, hinzufügen und Regeln korrigieren. Ausgaben dürfen in mehrere Kategorien aufgeteilt werden.

## Belege und Buchungsimport
- Foto, Screenshot oder Datei auswählen; Bild sicher ablegen.
- OCR/Belegerkennung liefert Händler, Datum, Gesamtsumme, Steuer und möglichst Einzelpositionen als **Vorschlag**.
- Vor dem Speichern Korrekturansicht mit Originalbeleg, Kategorien, Aufteilung und expliziter Bestätigung.
- Fehlerhafte oder unvollständige Erkennung markieren; Dublettenabgleich gegen vorhandene Buchungen.
- Datenschutz, Aufbewahrung, Löschung und ggf. Cloud-Verarbeitung explizit erklären.

## Bankanbindung (spätere optionale Phase)
- Zunächst manueller CSV-/Dateiimport und Regelzuordnung mit Vorschau.
- Später nur über geeigneten regulierten Open-Banking-Anbieter und mit ausdrücklicher Einwilligung.
- Buchungen mit Quelle, Bank-ID, Buchungs-/Wertstellungsdatum und Importstatus versehen; Kategorienvorschläge manuell korrigierbar.
- Importierte Transaktionen und bereits erfasste Belege/Fixkosten abgleichen, um Doppelzählungen zu vermeiden.
- Kein Zwang zur Bankverbindung.

## Technische Prioritäten
1. Bestehende Backend-/Offline-Tests tatsächlich ausführen, Fehler beheben, Zwei-Geräte-Test dokumentieren.
2. Lokale Buchungen und Serverbuchungen in ein konsistentes Datenmodell zusammenführen.
3. Sicherheit: Verschlüsselung ruhender Daten, Transport/TLS, Backups, Berechtigungen, Wiederherstellung.
4. Ersteinrichtung, Konten, Salden, Kredite, Fixkosten und Dashboard in der nativen App.
5. Kategorienhierarchie, Budgetanalysen, Sparhinweise, Daueraufträge.
6. Belegscan mit Freigabe; optionaler Bankimport und erst danach Open Banking.

## Buchungsmodell
Eine Buchung benötigt eindeutige ID, Konto, Betrag, Währung, Datum, Typ, Kategoriezuordnung(en), optional Beleg, Quelle, Änderungsstand und Verknüpfung zu Fixkosten/Kredit. Saldo und Prognose getrennt berechnen. Bei Krediten Zinsen als Aufwand und Tilgung als Schuldabbau modellieren.

## Verbindliche UX-Leitlinien: einfach und übersichtlich
- Fünf Hauptbereiche: **Start**, **Konten**, **Analyse**, **Fixkosten**, **Mehr**. Kredite als Unterbereich bei Konten/Verpflichtungen; Sparziele, Belege, gemeinsamer Haushalt und Einstellungen unter Mehr.
- Start zeigt auf einen Blick Ist-Kontostände, verfügbare Mittel, nächste Fälligkeiten und eine klare Schaltfläche „Neue Buchung“.
- Keine Doppelpflege: Eine bestätigte Buchung wirkt sich konsistent auf Konto, Kategorie, Budget und ggf. Fixkosten/Kredit aus.
- Wenige Pflichtfelder beim Erfassen; zusätzliche Details erst bei Bedarf einblenden. Kategorien mit optionalen Unterkategorien und frei editierbarer Zuordnung.
- Immer sichtbare Trennung zwischen **gebucht**, **geplant** und **prognostiziert**. Keine geplanten Abbuchungen als bereits ausgegeben zählen.
- Deutsche Beschriftung, Euro als Standard, große gut lesbare Beträge, barrierearme Bedienelemente und iPhone-taugliche Navigation.
- Beleg- und Bankvorschläge müssen vor der Übernahme kontrollierbar und korrigierbar sein; Herkunft und Änderungen nachvollziehbar.
- Gemeinsame Haushaltsdaten dürfen private Buchungsdetails nicht offenlegen.
- Diese Navigation ist eine Zielvorgabe; die bestehende native App verwendet noch andere Tabs.
