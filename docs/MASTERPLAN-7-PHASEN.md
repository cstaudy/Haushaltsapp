# HAUSHALTSAPP – VERBINDLICHER 7-PHASEN-MASTERPLAN

**Datei:** `docs/MASTERPLAN-7-PHASEN.md`  
**Repository:** `cstaudy/Haushaltsapp`  
**Status:** Verbindlicher Entwicklungs-Masterplan  
**Gültigkeit:** Ab sofort für die weitere Entwicklung  
**Arbeitsbranch:** Bestehender Integrationsbranch von PR #43

---

## 1. Zweck dieses Dokuments

Dieser Masterplan legt die langfristige Produktvision, die technische Reihenfolge, die Sicherheitsanforderungen und die Abnahmekriterien für die Haushaltsapp fest.

Er fasst die bereits begonnene Entwicklung und die neu definierten Anforderungen zusammen.

**Dieser Plan ist die zentrale Grundlage für alle zukünftigen Entwicklungsschritte.**

Codex muss bei jedem neuen Arbeitspaket zuerst prüfen:

1. Welche Phase ist aktuell?
2. Was ist bereits implementiert?
3. Was wurde tatsächlich getestet?
4. Welche Anforderungen sind noch offen?
5. Was ist das nächste kleinste sinnvolle Arbeitspaket?

Der Masterplan darf nicht stillschweigend durch einen anderen Entwicklungsplan ersetzt werden. Änderungen an Umfang, Reihenfolge oder grundlegender Architektur sind zu dokumentieren. Die dauerhafte Auftraggeberfreigabe erlaubt die selbstständige Umsetzung innerhalb der bestehenden Sicherheitsgrenzen; eine erneute Zwischenfreigabe ist nicht erforderlich. Produktionsaktivierung, Migration, Deployment und `main`-Merge bleiben ausdrücklich freigabepflichtig.

Die historischen Entwicklungsberichte bleiben erhalten.

---

## 2. Verbindliche Produktvision

Die Haushaltsapp soll eine benutzerfreundliche Finanz- und Haushaltsplanungs-App für Einzelpersonen, Paare und Familien werden.

Zielplattformen:

- iPhone
- Android
- Möglichst auch Browser/Web-App

Jeder Nutzer besitzt ein eigenes Profil mit denselben grundlegenden Funktionen.

Zwei Nutzer können ihre Profile freiwillig verbinden und einen gemeinsamen Haushalt führen. Persönliche Daten bleiben dabei grundsätzlich privat, sofern sie nicht ausdrücklich freigegeben werden.

Die App soll Menschen helfen, folgende Fragen zu beantworten:

- Wie viel Geld habe ich monatlich zur Verfügung?
- Wie hoch sind meine festen Verpflichtungen?
- Wie viel gebe ich für Lebensmittel aus?
- Wie viel benötigen meine Haustiere?
- Was kostet mein Auto?
- Wie viel Geld kann ich für Freizeit verwenden?
- Wie viel kann ich sparen?
- Was bleibt nach allen geplanten Ausgaben übrig?
- Wie verändern sich diese Zahlen, wenn zwei Personen einen gemeinsamen Haushalt führen?
- Können wir uns eine größere Anschaffung oder ein weiteres Haustier leisten?

### Keine Banking-App

Die Haushaltsapp darf keine echten Banküberweisungen ausführen.

Eine automatische Bankanbindung ist nicht Bestandteil des verbindlichen Produktumfangs.

Bankkonten werden innerhalb der App als **manuell geführte Finanzkonten** abgebildet.

Banknamen, Kontobezeichnungen und Kontostände dienen ausschließlich der freiwilligen Haushaltsplanung.

Die App muss jederzeit unterscheiden zwischen:

1. Tatsächlichen, manuell erfassten Kontoständen
2. Gebuchten Einnahmen und Ausgaben
3. Geplanten Ausgaben und Verpflichtungen
4. Reservierten Budgets und Sparbeträgen
5. Tatsächlich frei verfügbarem Geld

Planungen dürfen niemals unbemerkt echte Buchungen verändern.

---

## 3. Verbindliche Sicherheits- und Entwicklungsregeln

1. Ausschließlich künstliche Testdaten verwenden.
2. Keine echten Finanzdaten für Entwicklung oder Tests anfordern.
3. Keine vorhandenen Nutzerdaten überschreiben oder löschen.
4. PR #43 bleibt bis zur ausdrücklichen Freigabe ein Draft.
5. Kein Merge nach `main` ohne ausdrückliche Freigabe.
6. Kein produktives Deployment ohne ausdrückliche Freigabe.
7. Keine produktive Neon-Migration ohne ausdrückliche Freigabe.
8. Keine Änderungen an produktiven Datenbanken ohne ausdrückliche Freigabe.
9. Die Haushaltsapp erhält eine eigene, von anderen Projekten getrennte Datenbankumgebung.
10. Datenverlustschutz hat Vorrang vor neuen Funktionen.
11. Änderungen werden in kleinen, überprüfbaren Arbeitspaketen umgesetzt.
12. Nach jedem Arbeitspaket wird ein Bericht erstellt; die dokumentierte Freigabe gilt für den gesamten Entwicklungsauftrag.
13. Alle sieben Phasen dürfen innerhalb der bestehenden Sicherheitsgrenzen selbstständig und ohne erneute Zwischenfreigabe bearbeitet werden.
14. Automatisierte Tests ersetzen keine erforderlichen echten Browser- und Gerätetests.
15. Bestehende Funktionen werden vor einer Neuimplementierung überprüft.

---

# PHASE 1 – DATENSICHERHEIT, BACKUP V4 UND WIEDERHERSTELLUNG

**Priorität:** Kritisch  
**Status:** In Entwicklung, nicht vollständig abgenommen

## Ziel

Alle relevanten Haushaltsdaten, Buchungen, Dokumente und lokalen Änderungen müssen vollständig gesichert und zuverlässig wiederhergestellt werden können.

## Bereits vorhandene Entwicklungsansätze

Nach bisheriger Projektdokumentation und Codex-Berichten existieren unter anderem:

- Lokale Browserdaten in `localStorage`
- Belegfotos in IndexedDB
- Dokument- und Kontoauszugsdateien in IndexedDB
- Backup-v3-Export
- Isolierte Backup-v4-Komponenten
- Manifest- und Integritätsprüfungen
- SHA-256-Prüfsummen
- Staging- und Recovery-Journale
- Rollback-Mechanismen
- Automatisierte Backup- und Regressionstests

Die vollständige Integration und reale Wiederherstellbarkeit sind noch nicht abschließend nachgewiesen.

## Arbeitspakete

### 1.1 Dateninventar

Sämtliche dauerhaften Speicherorte und Datenformate erfassen.

Insbesondere:

- Nutzer- und Haushaltsdaten
- Persönliche Konten
- Gemeinsame Konten
- Buchungen
- Umbuchungen
- Kategorien
- Budgets
- Fixkosten
- Verträge und Abonnements
- Sparziele
- Belegmetadaten
- Originalfotos
- PDF-Dokumente
- Kontoauszugsdateien
- Offline-Outbox
- Synchronisierungsmetadaten
- Konfliktinformationen
- Recovery- und Staging-Daten

Für jeden Datentyp dokumentieren, ob er exportiert, validiert und wiederhergestellt werden kann.

### 1.2 Vollständigen Backup-v4-Vertrag definieren

Ein versioniertes, eindeutig dokumentiertes Backupformat festlegen.

Es muss alle relevanten Nutzerdaten und erforderlichen Wiederherstellungsinformationen enthalten.

### 1.3 Export vervollständigen

Alle erforderlichen lokalen Speicherbereiche integrieren.

Fehlende oder unlesbare Daten dürfen nicht stillschweigend als vollständiges Backup ausgegeben werden.

### 1.4 Sicheren Import vervollständigen

Vor jedem Import:

- Format prüfen
- Version prüfen
- Manifest prüfen
- Prüfsummen prüfen
- Dateizuordnungen prüfen
- Vollständigkeit prüfen
- Importvorschau anzeigen

### 1.5 Recovery und Rollback

Unterbrochene Wiederherstellungen müssen erkannt werden.

Bei Fehlern muss der ursprüngliche Zustand erhalten bleiben oder zuverlässig wiederhergestellt werden können.

### 1.6 Backup-Schutz

Geeignete Verschlüsselung, Schlüsselverwaltung und Schutz vor unberechtigtem Zugriff festlegen.

### 1.7 Reale Wiederherstellungstests

Tests mit:

- Echter IndexedDB
- Echtem Browser
- iPhone Safari
- Unterbrochenem Import
- Fehlerhaften Dateien
- Fehlendem Speicherplatz
- Zwei geöffneten Tabs
- Älteren Backupversionen

## Abnahmekriterien

Phase 1 ist erst abgeschlossen, wenn:

- Das Dateninventar vollständig ist.
- Alle erforderlichen Daten im Backup enthalten sind.
- Vollständige Wiederherstellung nachgewiesen wurde.
- Fehlerhafte Backups sicher abgewiesen werden.
- Unterbrechungen keine unkontrollierten Datenverluste verursachen.
- Echte Browser- und Safari-Tests dokumentiert sind.
- Die Risiken bewertet und die Phase ausdrücklich freigegeben wurde.

---

# PHASE 2 – NEON, BENUTZERKONTEN UND SICHERE SYNCHRONISIERUNG

**Status:** Vorbereitung

## Ziel

Eine sichere, getrennte Cloud-Grundlage schaffen, damit Nutzer ihre Haushaltsdaten auf mehreren Geräten verwenden können.

## Arbeitspakete

### 2.1 Architektur und Datenmodell

Eigenes Neon-Projekt für die Haushaltsapp vorsehen.

Versioniertes Schema für:

- Benutzer
- Profile
- Haushalte
- Mitgliedschaften
- Einladungen
- Berechtigungen
- Konten
- Buchungen
- Kategorien
- Budgets
- Fixkosten
- Sparziele
- Belege
- Dokumentreferenzen
- Synchronisierungszustände

### 2.2 Anmeldung und Benutzerrechte

Sichere Registrierung, Anmeldung und Sitzungsverwaltung.

Persönliche Daten dürfen nur mit entsprechender Berechtigung zugänglich sein.

### 2.3 Sichere Dokumentablage

Originalbilder und PDFs über eine geeignete, zugriffsgeschützte Dateispeicherung verwalten.

Metadaten und Dateiinhalte konsistent miteinander sichern.

### 2.4 Offline-Funktionalität

Nutzer müssen Buchungen auch ohne Internetverbindung erfassen können.

Lokale Änderungen werden in einer nachvollziehbaren Offline-Outbox gespeichert.

### 2.5 Synchronisierung

Änderungen werden nach Wiederherstellung der Verbindung übertragen.

Doppelte Buchungen müssen durch eindeutige Vorgangskennungen verhindert werden.

### 2.6 Konfliktbehandlung

Gleichzeitige Änderungen auf verschiedenen Geräten erkennen.

Keine stillschweigende Überschreibung ohne definierte Konfliktregel.

### 2.7 Fail-closed-Schutz

Ein leerer, beschädigter oder unvollständiger Cloudzustand darf lokale Daten niemals automatisch ersetzen.

### 2.8 Löschsynchronisierung

Gelöschte Daten dürfen nicht durch alte Offline-Geräte unbeabsichtigt wieder auftauchen.

### 2.9 Testumgebung

Zuerst ausschließlich mit künstlichen Daten in isolierter Entwicklungsumgebung testen.

### 2.10 Zwei-Geräte-Abnahme

Zwei getrennte Geräte und Benutzerkonten testen, einschließlich Offline-Änderungen und Wiederverbindung.

## Abnahmekriterien

- Datenrechte serverseitig durchgesetzt
- Keine unberechtigten Zugriffe
- Keine doppelten Buchungen
- Offline-Änderungen zuverlässig synchronisiert
- Konflikte nachvollziehbar behandelt
- Cloud-Backups und Restore geprüft
- Zwei-Geräte-Test erfolgreich
- Keine produktive Migration ohne Freigabe

---

# PHASE 3 – PERSÖNLICHE PROFILE UND GEMEINSAME HAUSHALTE

**Status:** Teilweise vorbereitet

## Ziel

Jeder Nutzer erhält ein eigenes Profil und kann gemeinsam mit anderen einen Haushalt verwalten.

## Arbeitspakete

### 3.1 Einheitliches Profil

Jeder Nutzer erhält denselben grundlegenden Funktionsumfang.

### 3.2 Persönlicher Haushalt

Jeder Nutzer kann seine eigenen Einnahmen, Ausgaben, Konten und Sparziele verwalten.

### 3.3 Partnereinladung

Ein Nutzer kann einen anderen Nutzer einladen.

Eine Verknüpfung entsteht nur mit Zustimmung beider Beteiligten.

### 3.4 Gemeinsamer Haushalt

Zwei Nutzer können ihre freigegebenen Finanzen gemeinsam planen.

### 3.5 Konten und Privatsphäre

Unterscheiden zwischen:

- Privatem Konto
- Für den Haushalt freigegebenem Konto
- Gemeinsam geführtem Haushaltskonto

Private Daten bleiben geschützt.

### 3.6 Kostenaufteilung

Unterstützen:

- 50/50
- 60/40 und andere Prozentverteilungen
- Einkommensabhängige Aufteilung
- Individuelle Beträge pro Buchung

Alle Berechnungen müssen centgenau sein.

### 3.7 Zahlende Person und Kostenanteil

Die App muss unterscheiden, wer eine Ausgabe bezahlt hat und wer welchen wirtschaftlichen Anteil trägt.

### 3.8 Vermeidung von Doppelzählungen

Eine gemeinsame Ausgabe darf in der Haushaltsstatistik nur einmal erscheinen.

### 3.9 Optionaler Kostenausgleich

Die App darf berechnen, wer wem rechnerisch Geld schuldet.

Sie führt keine echten Überweisungen aus.

### 3.10 Haushaltswechsel und Trennung

Persönliche Daten bleiben erhalten, wenn eine Verknüpfung beendet wird.

Zugriffsrechte auf gemeinsame Daten müssen klar geregelt sein.

## Abnahmekriterien

- Zwei Nutzer können einen gemeinsamen Haushalt bilden.
- Persönliche Daten bleiben geschützt.
- Kostenaufteilungen stimmen centgenau.
- Gemeinsame Ausgaben werden nicht doppelt gezählt.
- Haushaltsverknüpfungen lassen sich sicher aufheben.

---

# PHASE 4 – FIXKOSTEN, MONATSBUDGET, FINANZPLANUNG UND SPARZIELE

**Status:** Teilweise vorhanden

## Ziel

Die App zeigt, wie viel Geld nach allen Verpflichtungen, geplanten Ausgaben und Sparbeträgen noch zur Verfügung steht.

## Arbeitspakete

### 4.1 Einnahmen

Persönliche und gemeinsame Einnahmen erfassen und darstellen.

### 4.2 Fixkosten

Erfassen von:

- Miete
- Wohnnebenkosten
- Strom und Heizung
- Internet und Mobilfunk
- Versicherungen
- Abonnements
- Auto
- Krediten
- Sonstigen regelmäßigen Verpflichtungen

### 4.3 Wiederkehrende Kosten

Monatliche, quartalsweise und jährliche Zahlungen berücksichtigen.

Jährliche Kosten können für die Planung auf Monatsrücklagen verteilt werden.

### 4.4 Variable Budgets

Monatsbudgets für:

- Lebensmittel
- Haushalt und Drogerie
- Haustiere
- Gesundheit
- Freizeit
- Kleidung
- Mobilität
- Weitere frei definierbare Kategorien

### 4.5 Persönliche und gemeinsame Planung

Jede Person kann eigene Budgets führen.

Der gemeinsame Haushalt erhält zusätzliche gemeinsame Budgets.

### 4.6 Frei verfügbares Geld

Berechnung:

**Geplante Einnahmen − Fixkosten − variable Budgetplanung − Sparrücklagen = frei verplanbarer Betrag**

Daneben den tatsächlichen Stand aus bestätigten Buchungen getrennt anzeigen.

### 4.7 Sparziele

Persönliche und gemeinsame Sparziele mit:

- Zielbetrag
- Zieltermin
- Monatlichem Sparbetrag
- Fortschritt
- Optionalen Rücklagen

### 4.8 Haustierplanung

Für jedes Haustier optional:

- Name
- Tierart
- Futterkosten
- Tierarztkosten
- Medikamente
- Versicherung
- Zubehör
- Rücklagen

### 4.9 Zukunftsrechner

Beispielsweise prüfen:

- Können wir uns ein weiteres Haustier leisten?
- Wie verändern sich die Monatskosten bei einer größeren Wohnung?
- Wie viel könnten wir monatlich sparen?
- Wie viel Freizeitbudget bleibt nach allen Verpflichtungen?

### 4.10 Monatsauswertungen

Vergleich zwischen:

- Geplant
- Tatsächlich ausgegeben
- Noch verfügbar

Historische Monate vergleichen und Trends anzeigen.

## Abnahmekriterien

- Centgenaue Berechnungen
- Keine Vermischung von Plan- und Ist-Werten
- Umbuchungen nicht als Ausgaben zählen
- Persönliche und gemeinsame Kosten korrekt dargestellt
- Frei verfügbares Geld nachvollziehbar berechnet
- Sparziele und Rücklagen funktionieren

---

# PHASE 5 – BELEGARCHIV, DOKUMENTE UND EINFACHE EINGABE

**Status:** Teilweise vorhanden

## Ziel

Ein übersichtlicher persönlicher und gemeinsamer Dokumentenspeicher für Belege, Rechnungen und andere Finanzunterlagen.

## Arbeitspakete

### 5.1 Dokumentenarchiv

Eigenen Bereich für Belege und Dokumente erstellen.

### 5.2 Foto- und PDF-Erfassung

Unterlagen fotografieren oder aus Dateien importieren.

### 5.3 Metadaten

Je Dokument speichern:

- Belegdatum
- Erfassungsdatum
- Betrag
- Beschreibung
- Kategorie
- Dokumenttyp
- Zugehöriges Konto
- Persönlicher oder gemeinsamer Haushalt
- Optional verknüpfte Buchung

### 5.4 Suche und Filter

Unterlagen suchen nach:

- Datum von/bis
- Monat
- Jahr
- Kategorie
- Betrag
- Person
- Dokumenttyp

### 5.5 Unabhängiges Archiv

Dokumente müssen auch ohne zugehörige Buchung gespeichert werden können.

### 5.6 Aufbewahrungsregeln

Standardmäßig dauerhaft speichern, bis der Nutzer eine Löschung veranlasst.

Optional temporäre Ablage mit einer Frist von beispielsweise 30 Tagen.

### 5.7 Bestätigung vor Löschung

Vor endgültiger Löschung ausdrückliche Bestätigung verlangen.

Ohne Bestätigung keine automatische endgültige Löschung.

Die Finanzbuchung bleibt erhalten, wenn nur die zugehörige Datei gelöscht wird.

### 5.8 Löschung und Backups

Synchronisierung und Backup-Aufbewahrung müssen definieren, wie Löschungen wirksam werden.

### 5.9 Texterkennung

Optional später Beträge, Daten und Beschreibungen aus Belegen erkennen.

Erkannte Werte müssen vor einer Buchung bestätigt werden.

### 5.10 Spracheingabe

Buchungen per Sprache vorbereiten.

Beispiel:

„Heute 35 Euro für Lebensmittel ausgegeben.“

Daraus einen bearbeitbaren Vorschlag erzeugen, keine automatische ungeprüfte Buchung.

## Abnahmekriterien

- Dokumente sicher gespeichert und abrufbar
- Datumsfilter funktionieren
- Belege korrekt zugeordnet
- Backup und Restore vollständig
- Keine unbestätigte endgültige Löschung
- Erkannte Inhalte vor Speicherung überprüfbar

---

# PHASE 6 – BENUTZEROBERFLÄCHE, NAVIGATION UND PRAXISTESTS

**Status:** Offen beziehungsweise teilweise vorbereitet

## Ziel

Eine moderne, übersichtliche und im Alltag leicht bedienbare App.

## Navigationsstruktur

### Start

- Monatliche Einnahmen
- Fixkosten
- Geplante Ausgaben
- Tatsächliche Ausgaben
- Frei verfügbares Geld
- Kommende Zahlungen
- Sparfortschritt

### Finanzen

- Konten
- Buchungen
- Kategorien
- Fixkosten
- Budgets
- Auswertungen

### Ziele

- Sparziele
- Rücklagen
- Zukunftsplanung
- Haustierplanung

### Belege

- Archiv
- Fotos
- PDFs
- Suche
- Datumsfilter
- Aufbewahrung

### Mehr / Haushalt

- Eigenes Profil
- Gemeinsamer Haushalt
- Partnereinladungen
- Freigaben
- Einstellungen
- Backup und Wiederherstellung

## Bedienanforderungen

- Klare, einheitliche Navigation
- Wenige Schritte für neue Buchungen
- Persönliche und gemeinsame Ansicht schnell wechselbar
- Gut lesbar auf iPhone und Android
- Verständliche Begriffe
- Sichtbarer Offline- und Synchronisierungsstatus
- Keine unnötigen Untermenüs
- Barrierearme Bedienung
- Verständliche Fehlermeldungen

## Praxistests

- Echtes iPhone mit Safari
- Echtes Android-Gerät
- Native Expo-App
- Browser mit echter IndexedDB
- Zwei Geräte gleichzeitig
- Offline-Buchungen
- Wiederverbindung
- Partnerverknüpfung
- Datenwiederherstellung
- Große Belegarchive
- Speicherplatzmangel
- Unterbrochene Prozesse

## Abnahmekriterien

- Kernfunktionen auf echten Geräten nutzbar
- Navigation verständlich
- Keine kritischen Datenverluste
- Keine unkontrollierten Synchronisierungsfehler
- Geschlossene Pilotversion freigegeben

---

# PHASE 7 – PRODUKTIONSFREIGABE, DATENSCHUTZ UND VERÖFFENTLICHUNG

**Status:** Offen

## Ziel

Die Haushaltsapp sicher für echte Nutzer veröffentlichen und zuverlässig betreiben.

## Arbeitspakete

### 7.1 Sicherheitsprüfung

Authentifizierung, Berechtigungen, Datenspeicherung und Schnittstellen prüfen.

### 7.2 Datenschutz

Datenschutzerklärung, Datenexport, Löschung, Kontoschließung und Aufbewahrungsregeln vorbereiten.

### 7.3 Produktionsumgebung

Entwicklungs-, Test- und Produktionsumgebungen sauber trennen.

### 7.4 Produktive Datenhaltung

Neon-Datenbank, Dokumentenspeicher und Berechtigungen produktionsreif konfigurieren.

### 7.5 Backups und Wiederherstellung

Automatische Sicherungen und regelmäßige Restore-Tests.

### 7.6 Monitoring

Fehler, Synchronisierung, Speicherverbrauch und Backupzustand überwachen.

### 7.7 Migration

Vorhandene lokale Daten nur mit vollständiger Sicherung und überprüftem Migrationsverfahren übernehmen.

### 7.8 Veröffentlichung

Geschlossene Pilotphase und anschließend mögliche Veröffentlichung über:

- Apple App Store
- Google Play
- Web-App

### 7.9 Betrieb

Wartung, Updates, Fehlerbehebung und Support organisieren.

### 7.10 Skalierung

Betriebskosten, Speicherkosten und Nutzerwachstum berücksichtigen.

## Abnahmekriterien

- Sicherheitsprüfung bestanden
- Datenschutzanforderungen geklärt
- Backup und Restore nachgewiesen
- Produktive Rechte und Zugriffe geprüft
- Keine offenen kritischen Datenverlustrisiken
- Geschlossene Pilotphase erfolgreich
- Ausdrückliche Freigabe zur Veröffentlichung

---

# 4. VERBINDLICHE REIHENFOLGE

Die Entwicklung erfolgt grundsätzlich in dieser Reihenfolge:

1. Datensicherheit und Backup
2. Cloud-Grundlage und Synchronisierung
3. Profile und gemeinsame Haushalte
4. Finanzplanung und Sparziele
5. Belege und Eingabefunktionen
6. Benutzeroberfläche und Praxistests
7. Produktionsfreigabe

Bereits vorhandene Komponenten aus späteren Phasen dürfen weiterverwendet und getestet werden.

Das bedeutet jedoch nicht, dass eine spätere Phase vorzeitig als abgeschlossen gilt.

Technische Vorarbeiten über Phasengrenzen hinweg müssen begründet und dokumentiert werden.

---

# 5. DOKUMENTATION UND FORTSCHRITT

Folgende Dokumente müssen gepflegt werden:

- `docs/MASTERPLAN-7-PHASEN.md` – verbindlicher Hauptplan
- `docs/ENTWICKLUNGSPLAN.md` – laufender technischer Entwicklungsverlauf
- `docs/UEBERGABE.md` – aktueller Projektstand und Übergabeinformationen

Bei jedem Arbeitspaket dokumentieren:

**Phase:**  
**Arbeitspaket:**  
**Status vor Beginn:**  
**Bereits vorhanden:**  
**Neu umgesetzt:**  
**Geänderte Dateien:**  
**Commit und PR-Head:**  
**Automatisierte Tests:**  
**Echte Browser-/Gerätetests:**  
**Offene Probleme:**  
**Risiken:**  
**Abnahmekriterien erfüllt:** Ja / Nein  
**Nächster sinnvoller Schritt:**

Die Begriffe „implementiert“, „automatisiert getestet“, „auf echtem Gerät getestet“ und „produktiv freigegeben“ müssen klar voneinander getrennt bleiben.

---

# 6. FREIGABEREGEL

Die dauerhafte Auftraggeberfreigabe umfasst die selbstständige Bearbeitung aller sieben Phasen innerhalb der dokumentierten Sicherheitsgrenzen. Nach jedem Arbeitspaket werden Ergebnis, Risiken, Tests und Status dokumentiert; auf eine weitere Zwischenfreigabe wird nicht gewartet.

Nach Abschluss:

1. Tests ausführen.
2. Ergebnisse dokumentieren.
3. Offene Risiken nennen.
4. Fortschritt im Masterplan und den Begleitdokumenten aktualisieren.
5. Historische Zwischenfreigabe-Formulierung; für den aktuellen Generalauftrag gilt die dauerhafte Freigabe in Abschnitt „Dauerhafte Auftraggeberfreigabe“.

Keine eigenmächtige Erweiterung des Auftrags.

Kein Merge nach `main`.

Kein produktives Deployment.

Keine produktive Datenbankmigration.

Keine Verwendung echter Finanzdaten.

---

# 7. AKTUELLER STARTPUNKT

**Aktive Phase: Phase 1 – Datensicherheit und Backup v4**

**Nächstes Arbeitspaket: 1.1 – Vollständiges Dateninventar und Lückenanalyse**

Codex soll zuerst prüfen:

- Welche Daten tatsächlich gespeichert werden
- Welche Daten Backup v3 abdeckt
- Welche Daten Backup v4 abdeckt
- Welche Daten im sichtbaren Export fehlen
- Ob Dokument-IndexedDB vollständig berücksichtigt ist
- Ob Offline-Outbox und Konfliktinformationen berücksichtigt sind
- Ob Restore und Recovery alle relevanten Bereiche abdecken
- Welche echten Browser- und Safari-Tests noch fehlen

Zuerst eine nachvollziehbare Abdeckungsmatrix erstellen.

**Keine neue Implementierung beginnen, bevor diese Bestandsaufnahme vorliegt und freigegeben wurde.**

---

# 8. ABSCHLIESSENDE VERBINDLICHE ANWEISUNG

Dieser Masterplan ist die dauerhafte Entwicklungsgrundlage der Haushaltsapp.

Codex soll ihn bei jedem zukünftigen Arbeitsschritt berücksichtigen und die Entwicklung daran ausrichten.

**Ziel ist nicht, möglichst schnell viele Funktionen einzubauen, sondern eine vollständige, verständliche, sichere und dauerhaft nutzbare Haushaltsapp zu entwickeln.**

Die Entwicklung erfolgt kontrolliert, Phase für Phase, mit nachvollziehbaren Tests und ausdrücklicher Freigabe nach jedem Arbeitspaket.

---

# 9. Dauerhafte autonome Fortsetzung und Design-/UX-Folgephase

Die historische Formulierung zur Freigabe nach jedem Arbeitspaket wird fuer den aktuellen Entwicklungsauftrag durch die dauerhafte Freigabe in `AGENTS.md` und den aktuellen Auftraggeberauftrag ueberlagert. Gepruefte unabhaengige Aufgaben aller sieben Phasen werden ohne erneute Zwischenfreigabe bearbeitet, getestet, dokumentiert und auf dem freigegebenen Entwicklungsbranch gesichert.

Nach der fachlichen Fertigstellung der sieben Phasen wird die eigenstaendige Design-/UX-Folgephase gestartet. Sie umfasst die vollstaendige Sichtung aller App-Bereiche, konsistente Informationsarchitektur, Verstaendlichkeit, Barrierearmut, Touch-/Tastaturbedienung, Fehlerzustaende und reproduzierbare Screenshots mit synthetischen Daten. Bis zu diesem Gate erfolgt keine umfassende optische Neugestaltung; neue Funktionen muessen bereits strukturiert und verstaendlich sein.

Verbindliche Nachweise und Zustandsvarianten stehen in `docs/DESIGN-UX-PHASE.md` und `docs/SYNTHETIC-UI-SCREENSHOT-MANIFEST.md`. Reale iOS-Nachweise bleiben unter Windows ohne Apple-Toolchain `NOT_RUN`. Sicherheitsgates, TLS-Pruefung, Benutzertrennung, Fail-closed-Recovery und die ausdrueckliche Bestaetigung vor Wiederherstellung duerfen in keiner Designaenderung abgeschwaecht werden.
# Neon-Cloud-Storage-Gate – 26.11.2026

Der isolierte Testbranch ist infrastrukturell vorbereitet. Der Freigabestatus bleibt vor produktiver Aktivierung geschlossen, bis ein geschützter lokaler Secret-Store bzw. eine interaktive sichere Eingabe für den transienten Lauf verfügbar ist.

PASS: Neon-MCP-Zugriff, Rollenmodell, TLS-Zielvalidierung, private Buckets, Runtime-Grants und lokale Regression.
BLOCKED/NOT_RUN: echter Upload, Download, Entschlüsselung und Restore gegen Neon Object Storage; kein Deployment, Push oder Merge.

# Neon-Cloud-Storage-Folgeprüfung - 26.11.2026

PASS: Der synthetische Neon-Testbranch-Lauf ist mit direktem Host, vollständiger TLS-Prüfung, vier privaten Objekten und 581 Bytes bestätigt. Es wurde nichts automatisch gelöscht.

PASS: Die SQL-Abschlussprüfung erzwingt Manifest-Hash, Part-Lücken, Part-Status und Byte-Gesamtsumme; das vorhandene vollständige Testbackup ist konsistent verifiziert.

PASS: Der standardmäßig deaktivierte Cloud-Backup-Kern und die geräteunabhängige Schlüsselwiederherstellung sind vorbereitet. Mobile Builds bleiben deaktiviert.

PASS: Die lokale Gesamtsuite umfasst 877/877 Tests. NOT_RUN bleiben echte Android-/iOS-Geräteabnahme und produktive Aktivierung. Kein Deployment, Push oder Merge.

# Folgephase Cloud-Backup-UI und Restore - 26.11.2026

PASS: SQL-Manifest-Neuberechnung, konkurrierende Abschluss-Sperre und Immutability-Guards sind für den freigegebenen Testbranch umgesetzt.

PASS: Browser- und Mobile-UI sind mit Status, Fortschritt, Intervall, WLAN-Gate, Speicheranzeige, Schlüsselprüfung und Restore-Vorschau vorbereitet. Standardmäßig erfolgt keine Aktivierung und kein Datentransfer.

PASS: Snapshot und Tests decken Budgets sowie wiederkehrende Buchungen zusätzlich ab. **886/886** Regressionstests bestanden.

NOT_RUN: reale Android-/iOS-Geräteabnahme, weil im Checkout keine Mobile-Abhängigkeiten oder Simulatoren vorhanden sind.
## Fortschreibung 26.11.2026

Phase Cloud-Backup-Integration: **PASS** für versionierte SQL-Verifikation, Legacy-Kompatibilität, atomare Statusübergänge, Immutability-Guards, direkten Neon-E2E-Test und authentifizierte Browser-/Expo-Transportpfade. Die UI-Flags bleiben standardmäßig aus. Gesamtsuite: **917/917 PASS**.

Die verbleibenden Plattformnachweise sind bewusst offen: Android-Gerätetest mangels verbundenem Gerät/Emulator und iOS-Gerätetest unter Windows mangels Xcode/Apple-Gerät (**NOT_RUN**). Produktionsfreigabe, Deployment, Push und Merge nach `main` sind nicht erfolgt.
## Dauerhafte GitHub-Freigabe 26.11.2026

Normale Pushes geprüfter Commits auf `integration/complete-haushaltsapp-consolidation` sind dauerhaft freigegeben und müssen nicht erneut bestätigt werden. Diese Freigabe gilt nicht für Force-Push, `main`, Deployment oder produktive Migrationen. Expo-Sicherheitsaudit: **0 vulnerabilities** nach SDK-58-Update und kompatiblem Minimatch-Override.

## Plattformnachweis 26.11.2026

## Aktueller siebenphasiger Abgleich 27.11.2026

Die frÃ¼here Formulierung, nach jedem Arbeitspaket auf eine weitere Freigabe zu warten, ist durch die dauerhafte Auftraggeberfreigabe Ã¼berschrieben. Arbeitspakete werden weiterhin einzeln dokumentiert und getestet, aber alle unabhÃ¤ngigen Aufgaben der sieben Phasen werden selbststÃ¤ndig fortgesetzt.

- **PASS:** Der gemeinsame aktuelle Testlauf umfasst **966/966** Tests. Backend: 73/73; Scripts: 271; Mobile-/Browser-/v4-Suite im gemeinsamen Lauf enthalten.
- **PASS:** Neon-Testbranch `green-rice-05247782` / `dev-cloud-storage` nutzt weiterhin den direkten Host mit aktivierter TLS-Zertifikats- und HostnamenprÃ¼fung. Neue Backup-SÃ¤tze speichern zusÃ¤tzlich den Gesamt-Ciphertext-Hash; alte nullable DatensÃ¤tze bleiben rÃ¼ckwÃ¤rtskompatibel.
- **PASS:** Erster AVD: authentifizierter verschlÃ¼sselter Upload Ã¼ber die mobile UI. Zweiter AVD: vorher `pm clear`, Recovery-Key nur Ã¼ber den isolierten test-only Prozess, Vorschau, ausdrÃ¼ckliche BestÃ¤tigung, Prozessneustart und Wiederherstellung von zwei synthetischen Dateien. Die Bytes und SHA-256-PrÃ¼fsummen stimmen Ã¼berein.
- **PASS:** Die Cloud-Panel-Komponente aktualisiert nach erfolgreichem Restore Ã¼ber den neuen `onRestoreCompleted`-Callback den lokalen Datenbestand; ein Prozessneustart bleibt zusÃ¤tzlicher unabhÃ¤ngiger Nachweis.
- **PASS:** Zentrale Matrix: `docs/ABNAHMEMATRIX-7-PHASEN.md`. Offene ProduktlÃ¼cken der Phasen 3â€“7 bleiben dort ausdrÃ¼cklich als teilweise oder nicht implementiert markiert.
- **NOT_RUN:** echter Browserbedienungstest, reale iOS-/Android-GerÃ¤te, vollstÃ¤ndige Zwei-Nutzer-Synchronisierung und produktive Betriebsfreigabe.
- **BLOCKED:** keine unabhÃ¤ngige Entwicklungsaufgabe; die verbleibenden GÃ¤tes-/Produktionsnachweise liegen auÃŸerhalb der verfÃ¼gbaren Windows-Testumgebung bzw. der erteilten Sicherheitsfreigabe.
- **FAIL:** kein Fehler im aktuellen automatisierten oder isolierten Android-Lauf.

Die Matrix ist fÃ¼r die aktuelle Abnahme maÃŸgeblich; frÃ¼here PASS/BLOCKED/NOT_RUN-Berichte werden als historische Nachweise aufbewahrt.

Android ist mit einem lokalen Emulator und Metro verifiziert. Der Cloud-Bereich wird in der App angezeigt, bleibt im Standardbuild aus SicherheitsgrÃ¼nden deaktiviert und Ã¼bertrÃ¤gt keine Daten. Ein aktivierter authentifizierter Cloud-Lauf ist weiterhin kein Produktionsschritt und bleibt bis zur expliziten Testkonfiguration **NOT_RUN**. iOS kann unter Windows ohne Xcode/Apple-GerÃ¤t nicht real ausgefÃ¼hrt werden; kostenlose Optionen sind ein physisches GerÃ¤t mit Expo Go oder ein autorisierter Remote-Expo-Simulator.

## Aktueller autonomer Abgleich 28.11.2026

Die verbindliche Dauerfreigabe erlaubt die selbststaendige Bearbeitung aller sieben Phasen auf dem Entwicklungsbranch. Der reproduzierbare lokale Gate-Befehl ist `node scripts/run-full-regression.cjs`; der aktuelle Nachweis lautet 975/975 PASS. Der Webexport besteht. Der Android-Debug-Build mit nativer ML-Kit-OCR und `expo-speech-recognition` wurde erfolgreich gebaut und auf zwei AVDs installiert.

Die Zwei-Nutzer-UI wurde auf zwei frisch geleerten AVDs mit getrennten synthetischen Testkonten bedient. Nach Auswahl desselben Testhaushalts wurden Owner-/Member-Rolle, gemeinsame Kontenansicht und eine gemeinsame synthetische Buchung nach Aktualisierung sichtbar. Die vollstaendige Offline-Konflikt-, Loesch- und Rechteentzug-Abnahme ueber beide UIs ist damit noch nicht abgeschlossen und bleibt in der Matrix `Teilweise`/`NOT_RUN`.

Native Spracheingabe erreicht unter Android die Berechtigungs- und Recognizer-Schicht, aber das deutsche On-Device-Sprachmodell ist auf dem Test-AVD nicht installiert. Die UI bleibt deshalb lokal und bestaetigungspflichtig und meldet den fehlenden Offline-Zustand; eine Transkription wird nicht als bestanden behauptet. Native OCR ist gebaut und lokal verdrahtet, ein praktischer Bildlauf ist `NOT_RUN`.

Dokumentimporte schreiben jetzt den SHA-256-Hash der kopierten Bytes in die lokale Metadatenzeile. Browser-Realbetrieb, echte iOS-Ausfuehrung, reale Geraete, produktiver Cloud-Betrieb, Deployment und Merge nach `main` bleiben ausdruecklich offen.
## Nachtrag 28.11.2026 - aktueller E2E- und Regressionstand

- PASS: Der geschuetzte Windows-PowerShell-Lauf gegen den direkten Neon-Host endete mit Exit-Code 0. Vier private synthetische Objekte, Upload, Download, Entschluesselung, Restore und Benutzertrennung wurden geprueft; keine automatische Loeschung.
- PASS: Die mobile Cloud-UI wurde im isolierten AVD-Test ueber den authentifizierten Backend-Transport bis zum freigegebenen Neon-Testbranch ausgefuehrt. DB- und Storage-Secrets blieben ausserhalb der App.
- PASS: Der gemeinsame Testcollector umfasst 966/966 Tests; Expo Doctor 20/20, Backend- und Mobile-Lockfile-Audits 0 vulnerabilities, statische Render-/PWA-/Phase-1-Pruefungen und der Render-Build-Check bestehen.
- NOT_RUN: echter Browser-Realbetrieb, reale iOS-/Android-Geraete, vollstaendiger Zwei-Nutzer-Offline-Sync und produktiver Betrieb.
- BLOCKED: kein unabhaengiger Code- oder Testschritt; offene Nachweise erfordern externe Geraete/Apple-Toolchain oder eine nicht erteilte Produktivfreigabe.

## Aktueller Ausführungsstand 29.11.2026

Die sieben Phasen werden weiter autonom innerhalb der Sicherheitsgrenzen bearbeitet. Die verbindliche Abnahmematrix enthält den aktuellen Nachweis und überschreibt ältere Statusangaben nur dort, wo sie ausdrücklich aktualisiert wurden.

- **PASS:** Zentrale Regression 976/976, separate Browser-Praxisprüfung 2/2, Android-PDF/PNG-Import mit Byte-/SHA-256-Vergleich, native OCR mit explizitem Bestätigungs-Gate, npm Audit 0 und Expo Doctor 20/20.
- **PASS:** Neon-MCP-Read-only-Prüfung des ausschließlich freigegebenen Branches bestätigt Rollenattribute, SQL-Verifikationsfunktionen, drei Immutability-Trigger und die vorhandenen Backup-Zustände.
- **PASS:** Direkter aktueller Neon-Upload-/Download-E2E nach gezieltem CLI-Refresh der bestehenden Credential und des Rollenpassworts: TLS, verschlüsselter Upload/Download, Entschlüsselung, Restore und Benutzertrennung bestanden; keine automatische Löschung.
- **NOT_RUN:** echte Sprachaufnahme, Kamera, reale Geräte, iOS unter Windows, vollständiger Zwei-Nutzer-Offline-/Konflikt-/Lösch-/Rechteentzug-UI-Lauf und produktive Betriebsabnahme.

Die Design-/UX-Folgephase bleibt als eigener Masterplan-Schritt vorgemerkt. Bis die wesentlichen offenen Synchronisations- und Abnahmegates geschlossen sind, werden nur funktionale, verständlich beschriftete und sicher bestätigte Ergänzungen vorgenommen; eine umfassende optische Neugestaltung und die Screenshot-Sammlung starten erst danach.

## Aktueller autonomer Folgeauftrag – 29.11.2026

Die dauerhafte Freigabe gilt weiterhin für unabhängige Arbeiten innerhalb der bestehenden Sicherheitsgrenzen; eine erneute Zwischenfreigabe ist nicht erforderlich. Der aktuelle Schwerpunkt ist die fachliche und praktische Abnahme gemeinsamer Haushalte. Der frisch reproduzierbare synthetische Backend-/Transportlauf steht bei 11/11 PASS. Die Android-UI-Nachweise sind Teilnachweise für Einladung/Annahme, gemeinsamen Haushalt, Offline-Outbox/Wiederanlauf und Planung; sie werden nicht als vollständige Zwei-AVD-Abnahme aller Konflikt- und Rechtefolgen überinterpretiert.

Die Design-/UX-Vorbereitung darf parallel dokumentiert werden, ersetzt aber keine fehlenden Funktionsnachweise. Die Galerie und der UX-Bericht sind deshalb vorbereitet, ohne eine umfassende optische Neugestaltung vorzunehmen. Dunkelmodus, iOS, reale Geräte, echte Audioaufnahme und produktive Cloud-Aktivierung bleiben ausdrücklich `NOT_RUN` bzw. außerhalb der Freigabe.

## Autonomer Fortschritt 29.11.2026

### UI-Szenarien und interaktive Designvorschau

- **PASS:** Die zentrale Regression steht bei 985/985. Die zusätzlichen Prüfungen decken stabile mobile IDs, acht kurze isolierte Android-Szenarien sowie die lokale Designvorschau ab.
- **PASS:** Die drei tatsächlich gerenderten Varianten A, B und C verwenden dieselben synthetischen Finanzdaten, die alternative Navigation `Start–Finanzen–Erfassen–Planung–Mehr`, Hell-/Dunkelmodus und responsive Ansichten. Ein separater Browserlauf bedient Buchung, Bestätigung und Modulauswahl.
- **PARTIAL:** Die stabilen IDs reduzieren Scroll-/Eingaberisiken. Der vollständige Zwei-AVD-Nachweis für Offline-Replay, Konflikt, Löschsynchronisierung, Rechteentzug und Haushaltstrennung ist noch nicht abgeschlossen.
- **BLOCKED/NOT_RUN:** iOS, reale Geräte, echte deutsche Audio-Transkription, produktiver Dark Mode und produktive Aktivierung bleiben offen. Eine umfassende optische Neugestaltung beginnt erst nach gemeinsamer Auswahl der Prototyp-Richtung.

Die funktionale Bearbeitung wird mit einem fachlichen Plan/Ist-Abgleich fortgesetzt. Wiederkehrende Pläne werden nur dann automatisch einer tatsächlichen Buchung zugeordnet, wenn die Zuordnung eindeutig ist; mehrdeutige Beträge bleiben sichtbar und werden nicht stillschweigend verrechnet. Der reproduzierbare Zwei-Nutzer-Backend-Nachweis läuft jetzt ausschließlich in einer frischen In-Memory-Testumgebung.

Die Design- und UX-Folgephase ist verbindlich vorbereitet, aber noch nicht als irreversible Neugestaltung freigegeben. Informationsarchitektur, Design-Tokens, Sprache, Barrierefreiheit und Varianten sind dokumentiert. Die nächste funktionale Priorität bleibt die vollständige Zwei-AVD-Bedienabnahme der offenen Synchronisations- und Berechtigungsfolgen; iOS, Dunkelmodus und echte Audioaufnahme werden nicht als erledigt markiert.
