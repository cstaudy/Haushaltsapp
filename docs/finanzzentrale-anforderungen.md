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

## Universeller Dokumentenimport (verbindliche Erweiterung)

**Nicht nur Kassenbons:** Nutzer können Fotos aufnehmen, vorhandene Bilder/Screenshots auswählen und Dateien (insbesondere PDF, JPG, PNG, CSV; weitere unterstützte Formate nach Prüfung) für alle Finanzbereiche importieren. Die Eingangsansicht fragt nach dem Dokumenttyp oder schlägt ihn vor: Kassenbon, Rechnung, Kreditvertrag/Kreditinformation, Versicherungsvertrag, Mietvertrag, Gehaltsabrechnung, Kontoauszug, sonstiges Dokument. Der Import kann sowohl zentral unter **Mehr → Dokumente** als auch kontextbezogen bei Konto, Kredit, Fixkosten oder Buchung gestartet werden.

**Ablauf:** (1) Quelle auswählen, (2) Original lokal sicher speichern, (3) Inhalt nur nach Zustimmung auslesen, (4) Dokumenttyp und Felder als *Vorschlag* erkennen, (5) Original neben bearbeitbaren Feldern anzeigen, (6) Nutzer bestätigt Ziel und Werte, (7) erst danach Konto/Kredit/Fixkosten/Buchung aktualisieren. Bei mehreren Dokumenten zu einem Vorgang Widersprüche anzeigen, nicht still überschreiben. Herkunft, Datum, Korrekturen und Verknüpfung zum Original dokumentieren. Keine automatische Buchung aus einer bloßen Rechnung oder einem Kreditvertrag.

**Feldvorschläge:** Kredit: Kreditgeber, Vertragsnummer (geschützt), Ursprungsbetrag, Restschuld mit Stichtag, Soll-/Effektivzins, Rate, Fälligkeit, Laufzeit, Sondertilgung. Versicherung/Fixkosten: Anbieter, Betrag, Intervall, Fälligkeit, Laufzeit/Kündigungsfrist. Gehalt: Arbeitgeber, Netto, Auszahlungstag. Kontoauszug: Konto, Anfangs-/Endsaldo, Zeitraum und Transaktionen mit Dublettenprüfung. Kassenbon: Geschäft, Datum, Gesamtbetrag und Einzelpositionen. Unklare Werte als unbekannt markieren statt raten.

**Sicherheit:** Vor OCR oder externer KI-Verarbeitung Einwilligung und Anbieter/Verarbeitungsort offenlegen. Standardmäßig keine ungefragte Cloud-Übertragung. Dateien nur mit geeigneter lokaler Verschlüsselung, Zugriffskontrolle und Lösch-/Exportmöglichkeit speichern; besonders sensible Angaben maskieren. Mehrseitige PDFs, schlechte Fotos und passwortgeschützte Dateien mit verständlichen Fehlerhinweisen behandeln. Vor einer produktiven Freigabe Datenschutz- und Sicherheitstests durchführen.

**Implementierungsphasen:** A) Universeller Import-Einstieg und Dokumenttyp-Zuordnung; B) sichere lokale Dateiablage und Vorschau; C) Extraktion/OCR und Freigabeformular je Dokumenttyp; D) konsistente Verbuchung/Verknüpfung, Dubletten und Synchronisation. Bis B–D umgesetzt sind, keine automatische Erkennung oder dauerhafte sichere Ablage versprechen.

## Individuelle Kategorien und persönliche Gestaltung (verbindlich)

Die App gehört ihren Nutzern: persönliche, gemeinsame und familienbezogene Finanzorganisation müssen möglich sein, ohne ein starres Kategoriensystem aufzuzwingen. Jede Person kann eigene Haupt- und Unterkategorien anlegen, umbenennen, sortieren, ausblenden und wieder aktivieren. Standardkategorien sind lediglich ein editierbarer Startpunkt. Oft verwendete Kategorien und Favoriten sollen schnell erreichbar sein; seltene Kategorien sollen die Navigation nicht überfrachten. Gemeinsame Haushaltskategorien sind von privaten Kategorien und privaten Buchungen zu trennen; Rechte der Familienmitglieder berücksichtigen.

**Sonstiges ist eine echte, bewusst wählbare Kategorie, kein automatischer Ersatz für fehlende Zuordnung.** Wenn eine Buchung nicht eindeutig passt, als „Noch nicht zugeordnet“ markieren und eine neue Kategorie vorschlagen. Beispiele: Abonnements → Streaming → Netflix, Abonnements → Gaming → PlayStation Plus, Freizeit → Videospiele → Spielekauf. Diese Zuordnungen sind nur Vorschläge und individuell anpassbar. Anbieter, Händler und Produkte sind nicht automatisch identisch mit einer Kategorie.

Aus Foto-/Dateiimporten und manuellen Eingaben dürfen Kategorie-Vorschläge entstehen, aber nur mit sichtbarer Herkunft, bearbeitbarer Vorschau und Bestätigung. Korrekturen sollen zukünftige Vorschläge verbessern, ohne ungefragte externe Übertragung oder unbemerkte Änderung vorhandener Buchungen. Personenbezogene Auswertungen für Familie/Kinder nur mit passender Privatsphäre und Zugriffssteuerung.

## Entscheidung: modularer Grundaufbau ohne „Sonstiges“ (aktualisiert)

Die frühere Regel, „Sonstiges“ als wählbare Standardkategorie anzubieten, ist **aufgehoben**. **Neue Installationen erhalten keine Standardkategorie „Sonstiges“.** Unbekannte Buchungen bleiben ausdrücklich „Noch nicht zugeordnet“ und sollen einen Hinweis zum Anlegen einer konkreten Kategorie anbieten. Historische Einträge, die auf „Sonstiges“ verweisen, dürfen bei der Migration nicht gelöscht oder heimlich umgebucht werden; sie bleiben sichtbar, bis Nutzer sie korrigieren.

Die App stellt einen sinnvollen, auswählbaren Grundbaukasten bereit. Nutzer aktivieren nur die Finanzbereiche, die sie brauchen (z. B. Konten, Kredite, Fixkosten, Abonnements, Kinder/Familie, Haustiere, Fahrzeuge, Sparziele). Nicht ausgewählte Bereiche sollen in Navigation, Einrichtung und Auswertungen ausgeblendet werden, ohne Datenverlust. Ein Bereich kann später wieder aktiviert werden. Vorlagen für Unterkategorien sind Vorschläge, nicht verbindliche Einteilungen. Für neue Ausgaben wird eine präzise Kategorie gewählt oder angelegt, statt auf „Sonstiges“ auszuweichen.

## Kreditdetails, Dokumentauswahl und verständliche gemeinsame Einkäufe

- Kreditformulare erfassen zusätzlich die **vertragliche Laufzeit in Monaten**, optionalen Jahreszinssatz und Vertragsbeginn. Diese Angaben sind Vertragseigenschaften; die tatsächliche Restlaufzeit ist erst mit belastbarem Tilgungsmodell (Zins-/Tilgungsplan, Änderungen, Sondertilgungen) berechenbar. Keine erfundene Enddatum-Prognose.
- Die iPhone-App bietet Kamera, Fotomediathek (auch Screenshots) und PDF-/Bilddateiauswahl an. **Nur die Auswahl ist implementiert**, noch keine OCR, automatische Feldextraktion, sichere dauerhafte Ablage oder Übernahme. Bis dahin keine echten sensiblen Dokumente verwenden.
- **Lebensmittel ist eine Ausgabenkategorie**, keine Sichtbarkeits- oder Aufteilungsart. Eine Buchung erhält getrennte Felder für (a) Kategorie/Unterkategorie, (b) wer gezahlt hat, (c) für wen sie gilt (privat/gemeinsam), (d) wie Kosten zwischen Personen geteilt werden (optional, mit Prozent/Betrag), (e) ob sie aus gemeinsamem Guthaben gezahlt wurde. Beispiel: Einkauf 60 €, Kategorie Lebensmittel → Supermarkt, von Person A bezahlt, 30 € Anteil A und 30 € Anteil B. Eine gemeinsame Ausgabe ist nicht automatisch 50/50 geteilt. Auch bei gemeinsamen Ausgaben bleiben private Detailangaben geschützt. Die bisherige Testbezeichnung `private_shared_funds` ist ein technischer Sichtbarkeitsmodus, keine Kategorie und keine Kostenaufteilung.

## Gemeinsame Finanzen: gegenseitige Prüfung und Freigabe

**Privat bleibt privat.** Eine persönliche Buchung gehört ausschließlich der jeweiligen Person. Nach einer Verbindung entsteht ein ausdrücklich ausgewählter gemeinsamer Bereich, ohne private Buchungen automatisch freizugeben. Eine gemeinsame Buchung enthält Zahlende, Kategorie, Betrag, Beleg, Datum, Aufteilung (z. B. 50/50, frei vereinbarte Prozente oder konkrete Beträge) und Beteiligte. Nicht jede Haushaltsausgabe ist gleichmäßig aufzuteilen.

**Freigabeprozess:** Eine Person erstellt oder korrigiert eine gemeinsame Ausgabe → Status `Zur Prüfung` → alle betroffenen Personen sehen die für die Prüfung erforderlichen Details → jede Person kann `Bestätigen` oder `Korrektur anfordern` → erst bei vollständiger erforderlicher Zustimmung Status `Freigegeben`. Bearbeitungen nach einer Zustimmung setzen betroffene Bestätigungen zurück und protokollieren die Änderung. Keine Person kann im Namen einer anderen bestätigen. Doppeltes Absenden muss idempotent sein. Berechtigungen und private Details bleiben geschützt.

**Automatische Summen:** getrennte Anzeigen für `Vorgemerkt / wartet auf Freigabe`, `Freigegebene gemeinsame Ausgaben`, `Von mir bezahlt`, `Mein Anteil` und `Ausgleich offen`. Nur freigegebene Beträge fließen in die endgültige gemeinsame Abrechnung; offene Posten werden separat gezeigt. Für einen Haushalt mit mehr als zwei Mitgliedern müssen Anteile pro Person berechnet werden, ohne automatisch 50/50 anzunehmen. Keine automatische Geldüberweisung ohne gesonderte Freigabe.

**Implementierungsstatus:** Diese gegenseitige Freigabe und die automatischen Ausgleichssummen sind noch **nicht** im bestehenden gemeinsamen Online-Testbereich umgesetzt. Zuerst Datenmodell, Berechtigungs- und Konflikttests, dann UI und Zwei-iPhone-Test. Bestehende Online-Buchungen dürfen bei einer Migration nicht unbemerkt als bestätigt gelten.

## Präzisierung: gemeinsames Einkaufsjournal statt zwingender Ausgleich

Primärer Nutzerfall: Person A kauft am Montag für 60 € Lebensmittel, Person B am Mittwoch für 40 €. Beide Einkäufe bleiben als **zwei einzelne, datierte Buchungen** mit erkennbarer zahlender Person erhalten; der gemeinsame Bereich summiert automatisch **100 € Lebensmittelausgaben** und zeigt zusätzlich **A: 60 €, B: 40 €** sowie die Anzahl der Einkäufe. Filter nach Zeitraum, Kategorie und zahlender Person. Die Buchungen werden für die Auswertung aggregiert, **nicht** zu einer einzigen Buchung verschmolzen. Änderungen an einer Buchung aktualisieren die Summen.

Die Ausgleichsrechnung (z. B. 50/50) ist **optional** und darf nicht ungefragt eine Schuld erzeugen. Gegenseitige Prüfung ist ein davon unabhängiger Status. Bereits erfasste, noch nicht bestätigte Einkäufe dürfen in einer ausdrücklich als `vorläufig` gekennzeichneten Übersicht sichtbar sein; die bestätigte Summe bleibt getrennt. Auch persönliche Einkäufe werden nicht automatisch in gemeinsame Summen übernommen.

## Produktleitbild: Mein Haushaltsbuch + Unser Haushaltsbuch

**Grundprinzip:** Jede Person besitzt ein vollständiges, unabhängig nutzbares persönliches Haushaltsbuch. Eine freiwillige Verbindung zu Partnerin, Partner oder anderen Personen ermöglicht zusätzlich ein gemeinsames Haushaltsbuch. Die Verbindung gibt **niemals automatisch** Einblick in persönliche Konten, Einkommen, Kredite, Dokumente, Ziele oder Einzelbuchungen. Jede Freigabe muss ausdrücklich und nachvollziehbar erfolgen; die persönliche Buchführung bleibt auch nach einer Trennung der Verbindung erhalten.

**Gemeinsame Transparenz ohne Wettbewerb:** Für ausdrücklich gemeinsam erfasste Ausgaben zeigt die App einzelne Zahlungen mit Datum, Kategorie und zahlender Person sowie automatische Summen pro Kategorie, Zeitraum und Person. Gemeinsame Budgets, Sparziele und Vergleichswerte unterstützen Fragen wie „Wo können wir sparen?“ und „Wo haben wir noch Spielraum?“. Aus einer ungleichen Zahlungssumme folgt **keine automatische Schuld oder Bewertung**. Eine Ausgleichsrechnung ist eine getrennte, freiwillige Funktion mit vereinbarten Regeln.

**Vertrauen und Kontrolle:** Beide können gemeinsame Buchungen nachvollziehen und, sofern aktiviert, gegenseitig prüfen bzw. Korrekturen anfordern. Vorläufige und bestätigte Beträge müssen klar unterscheidbar sein. Das Teilen einzelner persönlicher Daten ist optional und jederzeit mit verständlicher Sichtbarkeitsanzeige steuerbar. Beim Verlassen eines gemeinsamen Haushalts werden persönliche Daten nicht gelöscht; Zugriffsrechte auf gemeinsame Daten müssen explizit geregelt werden.

**Status:** Produktziel, nicht als vollständig implementierte Synchronisierung oder Berechtigungslogik missverstehen. Der bestehende Online-Testbereich und die lokale Finanzzentrale sind noch nicht durchgängig verbunden.

## Gemeinsamer Finanzrahmen mit freiwilligen Beiträgen und Bereichsbudgets

- Jede Person führt ihr privates Haushaltsbuch unabhängig. Nach freiwilliger Kopplung entsteht ein gemeinsamer Finanzplan. **Keine automatische Offenlegung** von Einkommen, Kontoständen, Schulden oder Privatbuchungen.
- Jede beteiligte Person kann einen **expliziten Monatsbeitrag** zum gemeinsamen Budget festlegen (z. B. A 1.200 €, B 1.000 €). Der Beitrag ist eine Planungszusage, **keine automatisch ausgeführte Überweisung**. Alternativ kann eine Person bestimmte Daten mit klarer Einwilligung zur Berechnung freigeben. Sichtbarkeit und Widerruf müssen verständlich sein.
- Gemeinsam verfügbar = Summe der freigegebenen bzw. vereinbarten verfügbaren Beiträge, nicht die ungeprüfte Summe aller privaten Kontostände. Einmalige Einzahlungen, gemeinsame Rücklagen und bereits gebundene Beträge sind gesondert auszuweisen, um Doppelzählung zu verhindern.
- Der Haushalt legt selbst **beliebige Budgetbereiche** an, beispielsweise Lebensmittel, Haustiere, Fahrzeuge, Wohnen, Freizeit und Sparziele. Budgets sind anpassbar, deaktivierbar und erweiterbar. Keine pauschale Kategorie „Sonstiges“.
- Übersicht je Monat: gemeinsam verfügbar, geplant, tatsächlich ausgegeben (nach Kategorie und zahlender Person), vorgemerkt/unbestätigt, bereits gebunden, Restbudget und optional Ausgleich. Geplante und tatsächliche Ausgaben sind **unterschiedliche Kennzahlen**.
- Eine Änderung an gemeinsamen Beiträgen oder Budgetregeln soll transparent und von den betroffenen Personen bestätigbar sein; persönliche Daten bleiben unabhängig davon privat.
- **Implementierungsstatus:** Dieses gemeinsame Beitrags- und Budgetmodell ist als Ziel spezifiziert, noch nicht in der nativen App oder im Online-Backend vollständig umgesetzt.

## Gemeinsame Bereichsauswertung und freiwilliger Kostenausgleich

- Im gemeinsamen Haushalt sind ausdrücklich geteilte Ausgaben **tabellarisch nach Zeitraum, Bereich/Kategorie, Buchung und zahlender Person** sichtbar. Kategorieansicht: Gesamtausgaben, von Person A bezahlt, von Person B bezahlt, jeweiliger vereinbarter Sollanteil und Differenz. Die Summe der Einzelbuchungen muss mit den Bereichs- und Haushaltsgesamtwerten übereinstimmen.
- **Erfasst von** und **bezahlt von** sind getrennte Datenfelder. Ein Eintrag darf nicht ohne Beleg der zahlenden Person zugerechnet werden, nur weil diese ihn erfasst hat. Private Einträge und geschützte Details dürfen nicht über Auswertungen offengelegt werden.
- Die Aufteilung ist **optional**, pro gemeinsamem Haushalt bzw. Bereich konfigurierbar: 50/50, frei vereinbarte Prozentwerte oder keine Aufteilung. Die Anteile müssen zusammen 100 % ergeben. Korrekturen müssen transparent nachvollziehbar sein und eine erneute Zustimmung auslösen, falls eine Bestätigung aktiviert ist.
- Beispiel: Lebensmittel 300 €, A zahlt 180 €, B zahlt 120 €. Bei 50/50 soll jede Person 150 € tragen. Der **optionale** Ausgleich wäre B an A 30 €. Kein automatischer Zahlungsauftrag, keine automatische Schuld und keine wertende Formulierung.
- Geplante Budgets, tatsächliche Zahlungen und rechnerische Ausgleichsvorschläge getrennt ausweisen; bei fehlendem Zahler keine scheinbar präzise Ausgleichsberechnung. Aufteilung darf auch vollständig deaktiviert werden.
- **Status:** Die derzeitige Online-Testübersicht gruppiert nur nach erfassender Person, nicht nach tatsächlich zahlender Person. Zahlerfeld, Kategorieauswertung und optionale Ausgleichsberechnung sind noch umzusetzen.

## Sparorientierte gemeinsame Ausgabenanalyse (Priorität vor Kostenausgleich)

- Primärziel der Verbindung: **gemeinsam verstehen, wie viel tatsächlich ausgegeben wird, und Sparpotenziale erkennen**, nicht gegenseitige Rechenschaft oder Zahlungsforderungen.
- Gemeinsame Übersicht mit rollierenden Zeitfenstern **letzte 14 Tage** und **letzte 28 Tage**, außerdem Kalendermonat und frei gewählter Zeitraum. Die Zeitfenster sind tagesgenau zu filtern; nicht mit zwei bzw. vier Kalenderwochen verwechseln. Nur tatsächlich gebuchte, für den Haushalt freigegebene Ausgaben zählen; geplante Budgets separat.
- Kennzahlen: Gesamtausgaben, Aufschlüsselung nach frei wählbaren Kategorien/Bereichen (z. B. Lebensmittel, Tiere, Fahrzeuge, Wohnen), Anzahl der Buchungen, optional pro zahlender Person soweit bekannt, Durchschnitt pro Woche, Vergleich mit **unmittelbar vorherigem gleich langem Zeitraum** und Budgetabweichung. Doppelte Erfassung, Überträge und interne Transfers dürfen Ausgaben nicht künstlich erhöhen.
- Fairness bei unterschiedlichen Einkommen: **50/50 darf nie als Pflicht oder moralischer Maßstab erscheinen**. Optional sind keine Aufteilung, frei vereinbarte Beträge, prozentuale Aufteilung oder eine bewusst gewählte einkommensproportionale Aufteilung, **ohne automatische Offenlegung privater Einkommen**. Kein automatischer Schuldsaldo und keine automatische Zahlungsaufforderung.
- Sparhinweise sollen sachlich sein (z. B. „Lebensmittel 35 € weniger als in den vorherigen 14 Tagen“), nicht vorwurfsvoll oder personenbezogen.
- **Status:** Diese Zeitraumanalyse und der gleich lange Vorperiodenvergleich sind als nächster Implementierungsschritt spezifiziert, nicht bereits in der Online-App vorhanden.

## Freie Datumsbereiche und vollständige Kalendermonate

- Neben „letzte 14 Tage“ und „letzte 28 Tage“ soll die persönliche und gemeinsame Ausgabenanalyse einen **frei wählbaren Zeitraum von/bis einschließlich beider Grenzen** anbieten. Beispiele: 01.10.–31.10., 01.11.–30.11. sowie beliebige über Monats- und Jahresgrenzen reichende Intervalle.
- Komfortauswahl für **Kalendermonat und Jahr** mit korrekter letzter Tageszahl einschließlich Schaltjahr (November hat 30 Tage, Oktober 31). Keine ungültigen Datumsangaben und kein Enddatum vor Startdatum zulassen.
- Auswertung für den gewählten Zeitraum: Gesamtausgaben, Kategorien/Bereiche, Einzelbuchungen, Anzahl, soweit zulässig zahlende Person, Plan/Ist und optional Vergleich mit passender Vorperiode. Persönliche und gemeinsam freigegebene Daten strikt getrennt behandeln.
- **Status:** Als Produktanforderung dokumentiert; freie Zeitraumauswahl in der nativen Analyse noch nicht implementiert.
