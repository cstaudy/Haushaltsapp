# Verbindliche Design- und UX-Folgephase

## Aktuelle Arbeitsfreigabe 11.12.2026

Die Auftraggeberfreigabe erlaubt die direkte Überarbeitung der bestehenden App und aktuelle Vorher-/Nachher-Nachweise. Die ältere Startbedingung, die umfassende Verbesserungen bis zum Design-Gate aufschiebt, ist damit aufgehoben. Keine isolierten Prototypen anstelle der echten App. Historische Nachweise darunter behalten ihren damaligen Umfang; tatsächliche Plattform- und Geräteprüfungen müssen weiterhin praktisch erfolgen und dürfen nicht aus Browser-Simulationen abgeleitet werden.

Stand: 28.11.2026

Diese Phase beginnt erst nach der fachlichen Fertigstellung der sieben Produktphasen. Sie ist als eigener Abnahmeschritt im Masterplan verankert und darf nicht durch eine pauschale visuelle Neugestaltung vorgezogen werden.

## Ziel und Startbedingungen

- Alle wesentlichen Produktfunktionen werden zuerst anhand von `docs/ABNAHMEMATRIX-7-PHASEN.md` vervollständigt.
- Die Cloud-Funktionen bleiben standardmaessig deaktiviert. UI-Tests verwenden ausschliesslich synthetische Haushalte und test-only Transporte.
- Vor dem Design-Gate wird fuer jeden Bereich ein reproduzierbarer Zustand fuer Laden, Leerzustand, Fehler, Offline, Abbruch und bestaetigte Wiederherstellung vorbereitet.
- Die verbindliche Bildschirm- und Zustandsliste steht in `docs/SYNTHETIC-UI-SCREENSHOT-MANIFEST.md`.

## Umfang

Die Folgephase bewertet die gesamte Oberflaeche auf kleinen Android- und iOS-Ansichten sowie im Browser:

1. Startseite und Haushaltsauswahl
2. Einrichtung, Konten und Buchungserfassung
3. Journal, Analyse, Budgets, Fixkosten, Kredite und Sparziele
4. Gemeinsamer Haushalt, Einladungen, gemeinsame Planung und Kostenausgleich
5. Haustierplanung, Zukunftsrechner und Monats-/Jahrestrends
6. Dokumente, Belegarchiv, Suche, Filter, OCR-Entwurf und Spracheingabe
7. Einstellungen, Profil, Recovery, Cloud-Testansicht und Restore-Vorschau

Je Bereich werden Hierarchie, verständliche Bezeichnungen, Fokusreihenfolge, Touch-Ziele, Kontrast, Fehlermeldungen, Bestätigungsdialoge und irreversible Aktionen geprüft. Neue Funktionen müssen bereits vor dieser Phase konsistente Labels und einen nachvollziehbaren Zurück-Navigationsweg verwenden.

## Screenshot-Vorbereitung

Die Screenshots werden erst im freigegebenen Design-Review erzeugt. Bis dahin sind Manifest und synthetische Daten verbindlich vorbereitet. Es dürfen keine echten Finanzdaten, Dokumente, Recovery-Schlüssel oder Cloud-Zugangsdaten in Screenshots oder Test-Fixtures gelangen.

Für jeden Manifest-Eintrag sind mindestens diese Zustände vorgesehen:

- normaler Inhalt mit mehreren synthetischen Datensätzen,
- leerer Erstzustand,
- Validierungs- oder Transportfehler ohne Geheimnisleck,
- schmaler Bildschirm und Tastaturfokus,
- Offline-/Wiederanlaufzustand, sofern der Bereich synchronisiert wird.

## Abnahmekriterien

- Browser- und Android-Aufnahmen sind reproduzierbar und mit Commit, Plattform, Viewport/AVD und Fixture-Version dokumentiert.
- iOS-Aufnahmen werden unter Windows nur als `NOT_RUN` geführt, solange Xcode oder ein autorisiertes Apple-Testgerät fehlt.
- Keine Aufnahme gilt ohne nachvollziehbaren Testschritt als abnahmebereit.
- Die Designphase darf keine Sicherheitsgates, TLS-Prüfungen, Benutzertrennung, Fail-closed-Regeln oder ausdrückliche Restore-Bestätigungen abschwächen.

## Vorbereitungsstand 29.11.2026

Die Screenshot-Vorbereitung wurde mit der bestehenden Oberfläche und ausschließlich synthetischen Daten ausgeführt. `docs/ui-screenshots/index.html` ist eine zentrale Galerie mit 20 Browseraufnahmen (Desktop und Smartphone im Hellmodus) sowie zwei Android-AVD-Aufnahmen für Planung und gemeinsamen Haushalt. Das Maschinenmanifest steht in `docs/ui-screenshots/manifest.json`; die fachliche Bewertung je Ansicht steht in `docs/UI-UX-PRUEFBERICHT-2026-11-29.md`.

Die Aufnahmen sind ein Vorbereitungsgate, keine pauschale Abnahme aller Produktanforderungen. Haustierplanung, Zukunftsrechner, Trends und Cloud-Sicherung sind in den vorhandenen kombinierten Planungs-/Startseiten bzw. im Android-Nachweis enthalten; eigenständige UI-Sequenzen sind in der Matrix weiterhin als Teilnachweis markiert. Ein Dunkelmodus ist in `public-demo` nicht implementiert und daher `NOT_AVAILABLE`; iOS bleibt unter Windows `NOT_RUN`.
-
## Freigabe und Produktübertragung 30.11.2026

Die Auftraggeberfreigabe für die kombinierte Richtung A+B+C liegt vor. Die Übertragung in die echte App ist deshalb freigegeben und wurde mit dem gemeinsamen Tokenmodul `mobile/src/designSystem.mjs` sowie der fünfteiligen Hauptnavigation begonnen. Die Regeln dieses Dokuments bleiben für alle weiteren Panels verbindlich: synthetische Fixtures, klare Bestätigungen, verständliche Fehler, Touch-Ziele, Kontrast, Privat-/Gemeinsam-Kennzeichnung und ehrliche NOT_RUN-/BLOCKED-Dokumentation.

Die Designvorschau bleibt Referenz und wird nicht als Produktnachweis gezählt. Neue Produkt-Screenshots werden nach einem erfolgreichen Browser-/Android-Realbedienungslauf in die Galerie aufgenommen.

## Aktueller UX-Nachweis 02.12.2026

Die echte Expo-PWA wurde nach einem konkreten responsiven Darstellungsfix mit
der synthetischen Fixture `synthetic-multimonth-household-v1` erneut in Edge
bedient. Das Maschinenmanifest `docs/ui-screenshots/current-product-gallery-2026-12-02.json`
verknüpft **10/10** Aufnahmen mit Viewport, Modus, Fixture, Quellcommit
`36362b3` und SHA-256; der Lauf meldete 0 Dialoge und 0 Browser-/JavaScript-
Fehler. Auf der Smartphone-Ansicht bleibt der Betrag `€ 1.200,00` vollständig
lesbar. Dies ist ein aktueller Browser-/Responsive-Nachweis, aber keine
vollständige iOS-, Kamera-, Audio- oder manuelle Screenreader-Abnahme; diese
Status bleiben unter Windows **NOT_RUN**.

## Aktueller Kontrastnachweis 02.12.2026

Die Dunkelpalette verwendet für getönte Oberflächen akzentbezogene dunkle
Tint-Flächen. Der Kontrasttest prüft alle vier Akzentfarben in Hell- und
Dunkelmodus; die echte PWA-Galerie wurde mit Quellcommit `6e985ba` erneut
aufgenommen (**10/10**, 0 Dialoge, 0 Browser-/JavaScriptfehler). Der
Smartphone-Bereichsschalter bleibt dadurch im Dunkelmodus lesbar. Die
vollständige manuelle Screenreader-, iOS-, Kamera- und Audioabnahme bleibt
unter Windows **NOT_RUN**.

## Aktueller Hero-Kontrastnachweis 02.12.2026

Die Hero-Unterzeilen verwenden jetzt `onPrimary` statt der akzentabhängigen
Soft-Fläche. Die Kontrastberechnung deckt alle vier Akzentfarben in Hell- und
Dunkelmodus ab; die echte Galerie wurde mit Quellcommit `13c9ba7` erneut
aufgenommen (**10/10**, 0 Dialoge, 0 Browser-/JavaScriptfehler). Die manuelle
Screenreader-, iOS-, Kamera- und Audioabnahme bleibt **NOT_RUN**.

## Aktueller automatisierter Accessibility-Nachweis 02.12.2026

Die echte Expo-PWA wurde mit einer synthetischen Fixture in Edge bei `390x844`
auf Start, Finanzen, Erfassen, Planung, Mehr und Darstellung bedient. Der
automatisierte Smoke-Test fand **148** sichtbare Controls, **0** unbenannte
Controls, **0** Fokusfehler, **11** deaktivierte Controls und **0**
Browser-/JavaScriptfehler. Der Bericht ist in
`docs/ui-screenshots/current-pwa-accessibility-audit-2026-12-02.json` mit
Fixture-Version, Viewport und Quellcommit `13c9ba7` abgelegt.

Der Nachweis deckt Accessible Names und programmatischen Tastaturfokus ab; er
ersetzt keine manuelle Screenreader- oder echte Geräteprüfung. iOS, echte
Smartphones, Kamera, Audio und die manuelle Screenreader-Abnahme bleiben unter
Windows **NOT_RUN**.

## Historischer Native-UX-Nachweis 03.12.2026

Der isolierte Android-Lauf `node scripts/run-two-avd-native-ui-isolated.cjs`
besteht mit **8/8 PASS** auf `emulator-5554` und `emulator-5556`. Er deckt die
sichtbaren Sitzungs-, Konten-, Konflikt-, Offline-, Lösch-, Rechteentzugs- und
Trennungszustände ausschließlich mit synthetischen Testdaten ab. Pro Szenario
startet ein frischer loopback-only In-Memory-Backendprozess; App-Daten und AVD-
Daten wurden nicht zurückgesetzt. iOS, reale Geräte, Kamera, Audio und die
manuelle Screenreader-Abnahme bleiben unter Windows **NOT_RUN**.

## Aktueller vollständiger Produkt-Galerienachweis 03.12.2026

Die echte Expo-PWA wurde mit der synthetischen Fixture
`synthetic-multimonth-household-v1` in Edge über alle 23 erreichbaren
Routenbedienpfade aufgenommen. Die Galerie umfasst 46 Desktop-Aufnahmen in
Hell/Dunkel (`1440x1100`) und sechs mobile Webansichten in Hell (`390x844`),
insgesamt **52/52 PASS** ohne Dialoge oder Browser-/JavaScriptfehler. Sie ist
unter `docs/ui-screenshots/current-complete-product-gallery-2026-12-03.html`
abrufbar; das Manifest mit SHA-256-Prüfsummen und Quellcommit `8efcf42` liegt
in der gleichnamigen `.json`-Datei.

Der Vertragstest `scripts/current-complete-gallery.test.cjs` prüft die
Vollständigkeit, Bildpfade, Abmessungen, Hashwerte, Fixture-/Commitbindung und
Secretmuster. Die mobilen Aufnahmen sind mobile Browser-Webansichten und
ersetzen keine iOS-Ausführung. iOS, reale Smartphones, Kamera, Audio und die
manuelle Screenreader-Abnahme bleiben unter Windows **NOT_RUN**.

Der anschließende Gesamtgate `node scripts/run-full-regression.cjs` besteht mit
**1072/1072 PASS**; Galerie-, Accessibility- und PWA-Artefaktvertragstest sind in Root
CJS enthalten.

Der ergänzende Accessibility-Lauf deckt dieselben 23 echten PWA-Routen bei
`390x844` ab und bestätigt **573 Controls, 0 unbenannte Controls, 0
Fokusfehler und 0 Browser-/JavaScriptfehler**. Das stärkt die automatisierte
Abdeckung der Unterseiten, ersetzt aber keine manuelle Screenreader-Prüfung;
iOS und reale Geräte bleiben unter Windows **NOT_RUN**.

Die lokale Planungsseite ist im aktuellen Produktstand eindeutig als
**„Lokaler Planungsentwurf“** mit Speicherung nur auf diesem Gerät beschriftet.
Die serverseitig versionsgebundene **„Gemeinsame Planung“** ist davon getrennt.

## Aktueller PWA-Artefakt- und Update-Nachweis 03.12.2026

Der aktuelle echte Expo-Webexport wurde erfolgreich als installierbare PWA
aufbereitet. Service Worker und Shell sind buildabhängig versioniert
(`d4953c1f1e6eebda`), und das Artefaktmanifest dokumentiert zehn gehashte
Allowlist-Dateien. Der Standard-Vertragstest prüft den versionierten Nachweis
ohne Abhängigkeit von `mobile/dist`; der direkte Laufzeitabgleich gegen den
lokalen Export erfolgt mit `PWA_ARTIFACT_REQUIRE_DIST=1`. Dabei wird zusätzlich
geprüft, dass keine Backup-, Session- oder Autorisierungsdaten gecacht werden.
Die Registrierung erzwingt mit `updateViaCache: 'none'` einen frischen
Der praktische Installations-/Update-Smoke-Test besteht mit `3/3 PASS` in einem
frischen Edge-Profil und prüft den aktiven Service Worker, den Allowlist-Cache,
einen Reload sowie die Versionsrotation mit Entfernung des alten Shell-Caches
ohne Browser-/JavaScriptfehler.
Der maschinenlesbare Nachweis liegt in
`docs/ui-screenshots/current-pwa-install-update-2026-12-03.json`.
Der ergänzende Browser-Speichertest prüft zwei Tabs, parallele Dokumentzugriffe
und fail-closed Eingabegrenzen; sein Report liegt in
`docs/ui-screenshots/current-pwa-storage-2026-12-03.json`.
Der Nachweis ist lokal und synthetisch; produktive Signierung, Veröffentlichung
und iPhone-Ausführung bleiben ausgeschlossen bzw. **NOT_RUN**.

## Aktueller UX-Nachtrag 04.12.2026

Die gemeinsame Konfliktprüfung verwendet jetzt alltagssprachliche, lesbare
Zusammenfassungen statt technischer Queue-Metadaten oder roher JSON-Strukturen.
Der native Bearbeiten-Speichern-Schritt hat einen expliziten stabilen Selector;
der Runner behandelt ausschließlich identische Zahlen mit lokaler Punkt-/
Kommaschreibweise als gleich. Struktur- und Harness-Vertragstests bestehen
32/32. Die PWA-Galerie und Accessibility-Prüfung sind mit Commit `ca2ca9a`
aktualisiert. Der post-fix Zwei-AVD-Konfliktnachweis wurde wegen Android-
System-/Launcher-ANR auf beiden AVDs als `BLOCKED` beendet; keine iOS- oder
Screenreader-Freigabe wird daraus abgeleitet.

### Recovery-/Harness-Nachtrag 04.12.2026

Die AVDs wurden danach nichtdestruktiv von den ANR-Fenstern erholt und meldeten
ohne System-UI-/Launcher-ANR wieder `device`. Der Runner wurde um einen
deterministischen Scroll-Reset vor dem Buchungsspeichern und eine korrigierte
Ready-XML-Auswertung ergaenzt. Der folgende Konfliktversuch blieb wegen eines
instabil sichtbaren Speichern-Selectors bzw. einer nicht frischen synthetischen
Sitzung **NOT_RUN**; der sichtbare Zwei-AVD-Nachweis bleibt offen.

### Aktueller Native-Konflikt-Nachweis 04.12.2026

Der anschliessende isolierte `concurrent-conflict`-Lauf besteht mit **1/1
PASS**, **0 FAIL**, **0 NOT_RUN**. Beide AVDs und ein frisches In-Memory-
Backend wurden verwendet; Konfliktdialog und Serververgleich waren sichtbar.
Der vollstaendige 8-Szenarien-Lauf bleibt davon getrennt offen.

## Aktueller UX-/Native-Status 05.12.2026

Die älteren 8/8- und 1072/1074-Angaben in diesem Dokument sind historische
Nachweise und werden durch diesen Abschnitt aktualisiert. Der zentrale
Gate-Lauf `node scripts/run-full-regression.cjs` besteht mit **1083/1083
PASS**; der Collector enthält zusätzlich einen synthetischen
Finanz-Performance-Test mit 10.000 Buchungen und 250 Konten.

Die gemeinsame Haushaltsansicht bezeichnet die ältere Gruppierung nun als
„Erfassung nach Person“ und verweist für Zahler, Aufteilung und Ausgleich auf
den bestätigungsgebundenen Shared-Finance-Bereich. Dadurch entsteht kein
widersprüchliches Funktionsversprechen zwischen den beiden Teilansichten.

Der native Runner prüft den tatsächlichen Vordergrund über die aktuellen
Window-/Activity-Felder und bricht bei einem System- oder Launcher-ANR
fail-closed ab. `emulator-5556` reproduziert nach nichtdestruktivem Neustart
weiterhin `Application Not Responding: com.android.systemui`; ein frischer
API-35-AVD auf Port 5558 zeigt denselben Zustand. Daher bleibt der
vollständige sichtbare Zwei-AVD-Nachweis für die sechs offenen Sequenzen
**BLOCKED/NOT_RUN**. Die gezielten synthetischen Szenarien
`shared-account-permission` und `offline-replay` sind separat PASS und werden
nicht zu einem 8/8-Ergebnis addiert.

Die aktuelle PWA-Galerie bleibt mit **52/52 PASS** und dem automatisierten
Accessibility-Nachweis von 573 Controls, 0 unbenannten Controls, 0
Fokusfehlern und 0 Browser-/JavaScriptfehlern belegt. iOS, reale Geräte,
manuelle Screenreader-, Kamera- und Audioabnahme sowie produktive Signierung,
Cloud-Aktivierung und Deployment bleiben unter Windows **NOT_RUN** bzw.
ausgeschlossen.

## Aktueller UX-Nachtrag 06.12.2026

Die echte Erfassungsoberfläche zeigt nach einem lokalen Datenbank-/App-Neustart
einen offenen Buchungsentwurf ausdrücklich zur Fortsetzung oder zum Verwerfen
an. Es wird nichts automatisch gebucht; die Darstellung verwendet die zentrale
Info-Card-, Link- und Textrollen des bestehenden Designs. Der aktuelle
Regression-Gate besteht mit **1084/1084 PASS**. Die aktuelle echte Galerie
umfasst **52/52** synthetische Aufnahmen und ist im Manifest an `99bc00b`
gebunden. Ein harter nativer
Prozessabbruch sowie iOS und manuelle Screenreader-Abnahme bleiben unter
Windows **NOT_RUN**.

### Aktueller Native-/Fixture-Nachtrag 07.12.2026

Der isolierte Android-Wrapper startet Metro fuer den test-only Dev-Transport
jetzt reproduzierbar selbst. Der Standard-APK bleibt ohne Testschalter. Die
gezielten sichtbaren Nachweise bestehen fuer Owner und Member mit **2/2 PASS**
und fuer Konto-Freigabe mit **1/1 PASS**. Die vollstaendige Suite und die
fehlenden Hardware-/Screenreader-Flows bleiben davon getrennt offen.

## Aktueller vollständiger Produkt-Galerienachweis 08.12.2026

Die echte Expo-PWA wurde am geprüften Quellcommit `4df9be4` erneut mit der
synthetischen Fixture `synthetic-multimonth-household-v1` aufgenommen. Der
aktuelle Nachweis umfasst **52/52 PASS**: 46 Desktop-Aufnahmen über 23
erreichbare Routen in Hell/Dunkel bei `1440x1100` sowie sechs repräsentative
mobile Webansichten bei `390x844` im Hellmodus. Es gab 0 Dialoge und 0
Browser-/JavaScriptfehler.

Die aktuelle Galerie, Hashes und das Build-Manifest liegen unter
`docs/ui-screenshots/current-complete-product-gallery-2026-12-08.html` bzw.
`.json`. Die Accessibility-Prüfung deckt dieselben 23 Routen ab: **612
Controls, 0 unbenannte Controls, 0 Fokusfehler, 0 Fehler**. Das aktuelle
PWA-Artefakt ist unter
`docs/ui-screenshots/current-pwa-artifact-2026-12-09.json` mit 10 Allowlist-
Dateien und Build-Version `2d6a670dd444c482` dokumentiert.

iOS nativ, reale Apple-Hardware und manuelle Screenreader-Abnahme bleiben unter
Windows **NOT_RUN**; die Galerie verwendet ausschließlich synthetische Daten.

## Aktueller Artefakt-/UX-Nachweis 08.12.2026

Der aktuelle echte Expo-Webexport, die vollständige Produktgalerie und der
Accessibility-Audit sind auf Quellstand `c17d138` gebunden. Der Export hat die
Build-Version `be259d6e8f1572bf`; die Galerie umfasst 52/52 synthetische
Aufnahmen über 23 Routen in Hell/Dunkel sowie sechs mobile Webansichten.
Der Accessibility-Audit bestätigt 614 Controls, 0 unbenannte Controls, 0
Fokusfehler und 0 Browserfehler. Installations-/Update-Smoke-Test und
Zwei-Tab-/Storage-Test bestehen mit 3/3 bzw. 4/4.

Die mobilen Bilder sind Browseransichten und kein iOS-Nachweis. iOS/Apple-
Hardware, manuelle Screenreader-Abnahme und der vollständige sichtbare
Zwei-AVD-Lauf bleiben unter Windows **NOT_RUN** bzw. offen. Alle Fixtures
bleiben synthetisch.
Das PWA-Artefakt umfasst 10 gehashte Artefaktdateien, davon 9 Allowlist-Assets.
Installations-/Update-Smoke-Test und Zwei-Tab-/Storage-Test bestehen mit 3/3 bzw.
4/4.
