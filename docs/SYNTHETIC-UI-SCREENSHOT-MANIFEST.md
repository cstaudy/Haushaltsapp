# Manifest fuer synthetische UI-Screenshots

Stand: 28.11.2026 (historischer Vorbereitungskatalog)

Dieses Manifest bereitet die spaetere Design- und UX-Abnahme vor. `PREPARED` bedeutet nur, dass Bereich, synthetischer Zustand und Nachweisweg festgelegt sind. Es ist kein behaupteter manueller Screenshot- oder Geraetenachweis.

| ID | Bereich | Synthetischer Inhalt | Mindestzustaende | Browser | Android | iOS | Status |
|---|---|---|---|---|---|---|---|
| UI-01 | Startseite | 2 Konten, Monatswerte, 3 Buchungen | Inhalt, Erstzustand | NOT_RUN | NOT_RUN | NOT_RUN | PREPARED |
| UI-02 | Haushaltsauswahl | privater und gemeinsamer Testhaushalt | Auswahl, leer, Fehler | NOT_RUN | NOT_RUN | NOT_RUN | PREPARED |
| UI-03 | Einrichtung | Konto, Kredit, Fixkosten | Schritt, Validierung, Abschluss | NOT_RUN | NOT_RUN | NOT_RUN | PREPARED |
| UI-04 | Konten | Girokonto, Sparkonto, negativer Saldo | Liste, Bearbeiten, Fehler | NOT_RUN | NOT_RUN | NOT_RUN | PREPARED |
| UI-05 | Buchung | Einnahme, Ausgabe, Kategorie, Beleg | Formular, Validierung, Erfolg | NOT_RUN | NOT_RUN | NOT_RUN | PREPARED |
| UI-06 | Journal | 6 synthetische Buchungen und Stornohinweis | Liste, Filter, leer | NOT_RUN | NOT_RUN | NOT_RUN | PREPARED |
| UI-07 | Analyse | 3 Monate, Kategorien, Vergleich | Inhalt, kein Ergebnis, Zeitraumfehler | NOT_RUN | NOT_RUN | NOT_RUN | PREPARED |
| UI-08 | Budgets | 2 Kategorien mit Plan/Ist | unter Limit, Warnung, leer | NOT_RUN | NOT_RUN | NOT_RUN | PREPARED |
| UI-09 | Fixkosten | monatlich, quartalsweise, jaehrlich | Plan, Bearbeiten, Fehler | NOT_RUN | NOT_RUN | NOT_RUN | PREPARED |
| UI-10 | Kredite | 1 Kredit mit Rate und Laufzeit | Inhalt, leer, Validierung | NOT_RUN | NOT_RUN | NOT_RUN | PREPARED |
| UI-11 | Sparziele | Urlaub und Ruecklage | Fortschritt, Einzahlung, leer | NOT_RUN | NOT_RUN | NOT_RUN | PREPARED |
| UI-12 | Gemeinsamer Haushalt | 2 synthetische Nutzer, Rollen | Mitglied, Einladung, Fehler | NOT_RUN | NOT_RUN | NOT_RUN | PREPARED |
| UI-13 | Gemeinsame Planung | 50/50, Prozent, individuelle Betraege | Berechnung, Rundung, Bestaetigung | NOT_RUN | NOT_RUN | NOT_RUN | PREPARED |
| UI-14 | Haustierplanung | 1 Tier, monatliche und jaehrliche Kosten | Liste, Kosten, leer | NOT_RUN | NOT_RUN | NOT_RUN | PREPARED |
| UI-15 | Zukunftsrechner | 12 Monate mit Ruecklage | Ergebnis, ungueltige Eingabe | NOT_RUN | NOT_RUN | NOT_RUN | PREPARED |
| UI-16 | Trends | 6 synthetische Monatswerte | Aufwaerts, Abwaerts, leer | NOT_RUN | NOT_RUN | NOT_RUN | PREPARED |
| UI-17 | Dokumente | JPG, PDF, unabhängiger Beleg | Liste, Suche, Typfilter, Datei fehlt | NOT_RUN | NOT_RUN | NOT_RUN | PREPARED |
| UI-18 | OCR und Sprache | synthetischer OCR-Entwurf, bestaetigte Intention | Entwurf, Rueckfrage, Abbruch | NOT_RUN | NOT_RUN | NOT_RUN | PREPARED |
| UI-19 | Profil und Einstellungen | Profilname, Sprache, Detailgrad | Inhalt, Login fehlt, Speichernfehler | NOT_RUN | NOT_RUN | NOT_RUN | PREPARED |
| UI-20 | Recovery und Cloud-Test | verschlüsseltes Testbackup, keine Secrets | Vorschau, Fortschritt, Fehler, bestaetigter Restore | NOT_RUN | NOT_RUN | NOT_RUN | PREPARED |

## Reproduzierbare Fixture-Regeln

- Alle Beträge sind synthetisch, z. B. `1234` Cent; keine realen Namen, IBANs, E-Mail-Adressen, Dateien oder Zugangsdaten.
- Dokumentdateien werden fuer einen spaeteren Bytevergleich aus festen Testbytes erzeugt; sie enthalten keine privaten Inhalte.
- Recovery-Schlüssel werden nur innerhalb eines isolierten Testprozesses erzeugt und nie in Screenshot-Dateien, Argumenten oder Logs gespeichert.
- Jeder spaetere Screenshot-Nachweis muss Fixture-Version, Commit, Plattform und Zustand nennen.

## Ausgefuehrter Nachweis 29.11.2026

- **PASS:** Die vorhandene Browser-Testoberflaeche wurde mit Fixture `synthetic-ui-v2` in einer isolierten Edge-Instanz mit temporaerem Profil aufgenommen: 10 Bereiche in Desktop-Light und Smartphone-Light, insgesamt 20 Browserbilder.
- **PASS:** Zwei echte Android-Smartphoneaufnahmen (`android-planning-smartphone.png`, `android-shared-household-smartphone.png`) dokumentieren die bereits bedienten AVD-Teilfluesse.
- **PASS:** `index.html` ist eine zentrale Galerie; `manifest.json` enthaelt Commit, Fixture, Plattform- und Ausfuehrungsstatus.
- **NOT_AVAILABLE:** Der aktuelle Browser-Demo-Stand besitzt keinen Dunkelmodus-Schalter.
- **NOT_RUN:** iOS-Aufnahmen, echte Hardware, Kamera und echte deutsche Audio-Transkription.

## Aktueller Galerie-Abgleich 05.12.2026

Die zwanzig Zeilen oben bleiben der ursprüngliche `PREPARED`-Katalog für die
Design-/UX-Folgephase. Sie werden nicht nachträglich als vollständige
Plattformabnahme umetikettiert. Der aktuelle echte Produktnachweis liegt
separat in `docs/ui-screenshots/current-complete-product-gallery-2026-12-03.html`
und dem zugehörigen JSON-Manifest.

- **PASS:** Die aktuelle Expo-PWA-Galerie umfasst **52/52** synthetische
  Aufnahmen über 23 Routen, Desktop `1440x1100` in Hell/Dunkel und sechs
  mobile Webansichten `390x844` in Hell. Fixture:
  `synthetic-multimonth-household-v1`; Browser: Microsoft Edge; Quellcommit:
  `ca2ca9a`.
- **PASS:** Der automatisierte Accessibility-Nachweis umfasst 573 Controls,
  0 unbenannte Controls, 0 Fokusfehler und 0 Browser-/JavaScriptfehler.
- **ABGRENZUNG:** Die mobilen Galerieaufnahmen sind mobile Browseransichten,
  keine iOS-Ausführung. Native Android-Teilnachweise sind separat in
  `actual-app-gallery-2026-11-30.html` und der Abnahmematrix dokumentiert;
  der vollständige sichtbare Zwei-AVD-Lauf bleibt **BLOCKED/NOT_RUN** wegen
  des reproduzierten Android-System-UI-/Launcher-ANR. iOS, reale Geräte,
  manuelle Screenreader-, Kamera- und Audioabnahme bleiben **NOT_RUN**.

## Massgeblicher aktueller Produktnachweis 08.12.2026

Der zwanzigteilige Katalog oben bleibt der verbindliche `PREPARED`-Katalog
für die Design-/UX-Abnahme. Der aktuelle echte Produktnachweis wird separat
über die vollständige Galerie geführt und nicht rückwirkend in die alten
Katalogzeilen umetikettiert.

- **PASS:** `docs/ui-screenshots/current-complete-product-gallery-2026-12-08.json`
  und die zugehörige HTML-Galerie enthalten **52/52** synthetische Aufnahmen
  aus `synthetic-multimonth-household-v1`: 46 Desktop-Aufnahmen über 23
  Routen in Hell/Dunkel sowie sechs mobile Webansichten bei `390x844`.
  Quellcommit: `4df9be4`; Browser: Microsoft Edge; 0 Dialoge und 0
  Browser-/JavaScriptfehler.
- **PASS:** Der zugehörige Accessibility-Nachweis umfasst dieselben 23 Routen
  mit **612 Controls, 0 unbenannten Controls, 0 Fokusfehlern und 0 Fehlern**.
  Das PWA-Artefakt ist mit 10 Allowlist-Dateien und Build-Version
  `2d6a670dd444c482` dokumentiert.
- **ABGRENZUNG:** Die sechs mobilen Aufnahmen sind mobile Browseransichten,
  keine iOS-Ausführung. Native iOS-/Apple-Hardware-, Kamera-, Audio- und
  manuelle Screenreader-Nachweise bleiben unter Windows **NOT_RUN**. Alle
  Aufnahmen verwenden ausschließlich synthetische Daten.

## Massgeblicher aktueller Artefaktnachweis 08.12.2026

Der historische `PREPARED`-Katalog bleibt unverändert. Der aktuelle echte
Produktnachweis ist separat an Quellstand `c17d138` gebunden:

- **PASS:** Galerie `current-complete-product-gallery-2026-12-08.*`:
  **52/52**, 23 Desktop-Routen in Hell/Dunkel und sechs mobile Webansichten;
  Fixture `synthetic-multimonth-household-v1`, 0 Dialoge und 0 Browserfehler.
- **PASS:** Accessibility-Bericht: **614 Controls**, 0 unbenannt, 0
  Fokusfehler, 0 Fehler. PWA-Build `be259d6e8f1572bf` und Artefaktmanifest
  mit 10 gehashten Allowlist-Dateien.
- **PASS:** Installations-/Update-Test **3/3 PASS** sowie Zwei-Tab-/Storage-
  Test **4/4 PASS**, beide mit synthetischen Daten und dem gleichen Commit.
- **ABGRENZUNG:** Mobile Webaufnahmen sind kein iOS-Gerätenachweis. iOS,
  Apple-Hardware, manuelle Screenreader-Abnahme und vollständige native
  Zwei-AVD-Funktionsabnahme bleiben **NOT_RUN** bzw. offen.
