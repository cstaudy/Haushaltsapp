# LohnCheck, Belege und Haushaltseinnahmen

Stand: 28.12.2026

## Ziel

Die Haushaltsapp soll wiederkehrende Einnahmen und Ausgaben verständlich zusammenführen, Arbeitsabrechnungen nachvollziehbar prüfen und wichtige Belege auffindbar aufbewahren. Bankzugang, automatische Buchungen und automatische Weitergabe an einen gemeinsamen Haushalt sind dafür nicht erforderlich.

## Was der Quellstand heute macht

- **Haushaltsbelege:** Die Haushaltsapp legt ausgewählte Dateien lokal unter ihrem Belegspeicher ab und speichert Metadaten, Zuordnung und gegebenenfalls OCR-Text in `local_documents`. Eine Ausgabe kann separat nach Bestätigung mit einem Beleg verknüpft werden.
- **LohnCheck:** Der eingebettete LohnCheck hat einen AES-GCM-verschlüsselten lokalen Tresor je `financeOwnerKey`. Er kann je nach Build Text, Text-PDF und in geeigneten nativen Builds Bild-/PDF-OCR lesen. Originaldateien können owner-isoliert verschlüsselt archiviert und in einem verschlüsselten Vollbackup v2 mitgenommen werden. Erkannte Monatswerte bleiben prüf- und bestätigungspflichtig.
- **Grenze:** Ein bestätigter positiver Netto-Istbetrag kann eine private Haushaltseinnahme vorbereiten; die normale Buchungsbestätigung bleibt erforderlich. Es gibt keinen Bankzugriff, keine automatische Buchung und keine Synchronisierung der Lohnzettel-Originale in den Haushalt. Der KV-Katalog ist ein begrenzter Quellenhinweis, keine allgemeine Anspruchsprüfung.
- **Tarifabdeckung:** Der lokale KV-Katalog enthält nur ausgewählte Metall-Kollektivvertragsregeln. Die Datensätze tragen den Status `quellenabgleich-fachabnahme-offen`. Das ist ein Hinweis-/Referenzstand, keine verlässliche allgemeine KV-Prüfung.
- **Bestehende Rechenlogik:** Die LohnCheck-Steuerreferenz ist ausdrücklich keine vollständige Brutto-Netto-Abrechnung. Die Haushaltsapp unterscheidet bereits gebuchte Einnahmen von wiederkehrenden Einnahmenplänen; das muss erhalten bleiben.

## Begriffe, die getrennt bleiben müssen

1. **Kollektivvertrag:** bestimmt je nach anwendbarem Vertrag unter anderem Mindestentgelt, Einstufung und mögliche Vorrückungen. Der passende KV und die Einstufung hängen von Branche, tatsächlicher Tätigkeit, Arbeitszeit und weiteren Vertragsdetails ab.
2. **Lohnsteuer-/Einkommensteuertarif:** wird auf steuerpflichtiges Einkommen angewandt. Er ist nicht der Kollektivvertrag und allein kein Brutto-Netto-Rechner.
3. **Lohnzettel:** zeigt tatsächliche Brutto- und Nettoabrechnung, Zulagen und Abzüge für einen Zeitraum.
4. **Haushaltseinnahme:** ist der tatsächlich erhaltene, bestätigte Betrag mit Buchungs-/Auszahlungsdatum. Für den laufenden Haushaltsplan ist normalerweise der bestätigte Nettozufluss relevant; Brutto, Abzüge und KV-Referenz bleiben in LohnCheck.
5. **Kontoauszug:** kann den tatsächlichen Zahlungseingang bestätigen. Er beweist für sich allein weder die richtige KV-Einstufung noch die korrekte Bruttoabrechnung.

## Vorgeschlagener zusammenhängender Ablauf

### Arbeitsabrechnung prüfen

1. Unter **Finanzen → Einnahmen → Lohn & Gehalt** eine Lohn-/Gehaltsabrechnung lokal auswählen oder fotografieren.
2. Originaldatei in den privaten, verschlüsselten LohnCheck-Speicher übernehmen. Der Vorgang muss vor dem Kopieren Speicherort, Dateityp und vorhandene Dublette prüfen.
3. Lokal Text/OCR erfassen und einen strukturierten Entwurf zeigen: Abrechnungsmonat, Arbeitgeber, Grundentgelt, Zulagen/Überstunden, Sonderbezüge, Brutto, Sozialversicherung, Lohnsteuer, sonstige Abzüge und Netto. Unbekannte Felder bleiben leer.
4. Mathematische Plausibilität nur anhand klarer Summenbeziehungen prüfen. Fehlende, mehrdeutige oder nicht zusammenpassende Werte als konkrete Warnungen darstellen. Eine Warnung ist kein Beweis für einen Fehler.
5. KV-Vergleich nur nach Auswahl/Bestätigung von Vertrag, gültiger Fassung, Beschäftigungsgruppe, Stufe/Berufsjahren, tatsächlicher Wochenarbeitszeit und relevantem Monat anzeigen. Quelle und Gültigkeitszeitraum mit jedem Ergebnis zeigen. Bei fehlenden Angaben „nicht prüfbar“ anzeigen.
6. Person prüft jedes Feld und bestätigt das Archivieren des Monats. Kein OCR-Wert, KV-Ergebnis oder vermeintlicher Anspruch wird automatisch als gesichert behandelt.

### Einnahme ins Haushaltsbuch übernehmen

- Nach bestätigter Abrechnung eine eigene Aktion **„Netto als private Einnahme vorbereiten“** anbieten.
- In der normalen Einnahmemaske nur bestätigten Nettobetrag und Abrechnungsmonat vorbefüllen. Tatsächliches Auszahlungsdatum, Konto und Beschreibung prüft die Person.
- Haushaltssichtbarkeit standardmäßig **Nur ich**. Keine Übernahme von Brutto, Steuerpositionen oder Lohnzetteldatei in den gemeinsamen Bereich.
- Erst die normale Schaltfläche **„Einnahme speichern“** schreibt die Buchung. Vor der Bestätigung bleibt es ein Entwurf.
- Monatsauswertungen zählen nur gespeicherte Einnahmen. Erwartete Gehälter aus Planungen bleiben Prognosen und werden nicht zusätzlich zu gebuchten Beträgen summiert.

### Bankbeleg ohne Bankverbindung

- Kontoauszug PDF/CSV lokal importieren; keine Zugangsdaten, Kontoverbindung oder externe Bank-API.
- erkannte Zahlungseingänge mit vorhandenem Haushaltstagebuch nach Datum, Betrag und Beschreibung vergleichen.
- mögliche Übereinstimmungen als **„wahrscheinlich dieselbe Zahlung“** vorschlagen. Niemals parallel automatisch importieren und buchen.
- Nach Bestätigung entweder bestehenden Eingang mit dem Bankbeleg verknüpfen oder einen neuen Entwurf vorbereiten. Dublettenprüfung muss vor jeder Buchung greifen.

## Ein Speicherort, ohne die Tresorgrenze zu schwächen

Die Bedienung soll in einer zentralen Ansicht **Belege** erfolgen. Die Datenspeicherung darf dabei nicht alles in denselben unverschlüsselten Speicher kopieren:

- Kassenbons und allgemeine Haushaltsdokumente erscheinen im lokalen Belegarchiv mit Privat-/Gemeinsam-Filter.
- Arbeitsabrechnungen verbleiben samt Originaldatei und detaillierten Werten im privaten, verschlüsselten LohnCheck-Vault.
- Die zentrale Ansicht darf LohnCheck-Belege erst nach erfolgreichem Vault-Unlock anzeigen. Sperren des Vaults entfernt die Detaildaten aus dem Arbeitsspeicher.
- Eine Haushaltsbuchung kann einen privaten Verweis auf die bestätigte LohnCheck-Abrechnung tragen. Der Verweis darf weder Originaldatei noch Brutto-/Abzugsdaten in gemeinsame Snapshots kopieren.
- Gleicher Dateiinhalt soll nicht still doppelt gespeichert werden. Hashes und Treffer werden je Besitzer und Privatsphäre-Bereich geprüft.

## Navigation und Sprache

- **Erfassen:** Ausgabe, Einnahme, Beleg hinzufügen. Ein Bild/PDF kann direkt einen Entwurf vorbereiten.
- **Finanzen:** Buchungsjournal, Konten, Einnahmen und Auswertungen. LohnCheck heißt sichtbar **Lohn & Gehalt** und bleibt privat.
- **Planung:** wiederkehrende Einnahmen, Budgets, Fixkosten und Ziele. Geplante Werte deutlich als Planung kennzeichnen.
- **Mehr:** Belegarchiv, Kategorien, Hilfe und Darstellung.
- Wiederholte „optional“-Zusätze aus sichtbaren Beschriftungen entfernen. Nicht verpflichtende Felder schlicht benennen; eine kurze Erklärung nur dort zeigen, wo sie für eine richtige Entscheidung nötig ist. Spracheingabe aus dem primären Buchungsablauf herausnehmen, bis sie einen nachgewiesenen Alltagsvorteil bietet.

## Fachliche Grenzen und Quellen

- Die Arbeiterkammer erklärt, dass der anzuwendende KV und die Einstufung zur tatsächlichen Tätigkeit passen müssen; Mindestentgelt und Vorrückung unterscheiden sich nach KV. Die App darf deshalb keinen einzelnen Metall-KV als allgemeine österreichische Regel ausgeben: [AK: Lohn und Gehalt](https://ooe.arbeiterkammer.at/beratung/arbeitundrecht/Arbeitsvertrag/Lohn___Gehalt.html), [AK: So viel Lohn steht mir zu](https://www.arbeiterkammer.at/beratung/steuerundeinkommen/lohnundgehalt/So_viel_Lohn_steht_mir_zu.html).
- Für die monatliche Abrechnung sind Brutto, Sozialversicherungsbeiträge, Lohnsteuer und weitere Positionen relevant: [AK: Lohnabrechnung](https://www.arbeiterkammer.at/beratung/arbeitundrecht/beendigung/Lohnabrechnung.html).
- Einkommensteuer ist ein eigener Stufentarif, inklusive Absetzbeträgen; ein einfacher Tarifvergleich ersetzt keine persönliche Brutto-Netto-Abrechnung: [BMF: Steuertarif und Absetzbeträge](https://www.bmf.gv.at/themen/steuern/arbeitnehmerveranlagung/steuertarif-steuerabsetzbetraege/steuertarif-steuerabsetzbetraege.html), [BMF: Einkommensteuertarif](https://www.bmf.gv.at/services/glossar/e/einkommensteuertarif.html).
- WKO-KV-Tabellen müssen je konkrete Branche und gültige Fassung ausgewählt werden, beispielsweise die [Metalltechnik-Industrie-Tabelle](https://www.wko.at/kollektivvertrag/kollektivvertrag-metalltechnische-industrie-angestellte-2025). Der Katalog braucht einen reproduzierbaren Quellenabgleich und fachliche Abnahme, bevor ein Status von „Referenz/offen“ zu „geprüft“ wechseln darf.

## Umsetzung in abgesicherten Schritten

1. Zuerst LohnCheck-Originaldatei verschlüsselt archivieren und Wiederherstellung/Passwortfehler/Dateiduplikate testen.
2. Danach eine einzige bestätigungspflichtige Schnittstelle vom bestätigten LohnCheck-Netto zur privaten Haushaltseinnahme bauen. Kein automatischer Monatsimport.
3. Anschließend lokale Kontoauszugsvorschau und manuelle Dublettenauflösung ergänzen. Keine Bankverbindung.
4. KV-Referenzdaten einzeln mit offiziellen aktuellen Tabellen abgleichen; Prüfstatus und Quelle maschinenlesbar versionieren. Bis dahin nur „Hinweis, nicht verifiziert“.
5. Mit synthetischen Lohnzetteln, mehreren Monaten, Sonderzahlungen, Teilzeit, fehlenden/mehrdeutigen Positionen, Abrechnungsfehlern, mehrfachen Bankzeilen, Offline-Neustart und Besitzertrennung testen.
6. Native Kamera-, Android- und iPhone-/Safari-Prüfungen getrennt dokumentieren. Browser-OCR, Parser-Tests und native Geräte-OCR nicht gleichsetzen.

## Abnahmekriterien

- Kein externer OCR-/Bankdienst und keine Bankanmeldung.
- Keine automatische Buchung, Weitergabe oder Ersetzung vorhandener Monatswerte.
- Originale und detaillierte Lohnwerte bleiben privat und verschlüsselt im LohnCheck-Vault.
- Monatseinnahmen landen erst nach ausdrücklicher Prüfung in Finanzen; mögliche Kontoauszugsübereinstimmungen erzeugen keine Doppelbuchung.
- KV-, Steuer- und Brutto-Netto-Aussagen sind getrennt, auf eine gültige Quelle bezogen und bei unvollständigen Eingaben als unvollständig markiert.
- Einnahmen, Ausgaben, Planwerte, Belegdateien und gemeinsame Haushaltswerte bleiben in der Übersicht unterscheidbar.

## Umsetzungsnachtrag 28.12.2026

- Originale aus dem LohnCheck-Import werden nach erfolgreichem Lesen in `lohncheck_private_documents` abgelegt. Die komplette Nutzlast inklusive Dateiname, MIME-Typ, Größe und SHA-256-Prüfsumme wird mit AES-GCM und dem bestehenden privaten Vault-Schlüssel verschlüsselt. Der Cloud-Snapshot-Allowlist-Test schließt die Tabelle aus.
- Byte-identische Belege je Owner werden beim Import anhand einer verschlüsselten SHA-256-Angabe erkannt. Das Archiv zeigt Originale an und öffnet sie nur nach Nutzeraktion; die entschlüsselte temporäre Cachedatei wird nach dem System-Share-/Öffnen-Dialog entfernt.
- Ein bestätigter positiver Netto-Istbetrag kann nun als private Einnahme vorbereitet werden. Das öffnet die vorhandene Buchungsmaske; Auszahlungstag und Konto bleiben durch den Nutzer zu prüfen. Es erfolgt keine automatische Buchung.
- Gezielte Tests: 14/14 PASS. Vollständige lokale Regression: 1202/1202 PASS. Chromium-PWA-Ablauf: PASS (lokaler Import/Archiv, bestätigter privater Einnahmenentwurf, keine externen Requests oder Browserfehler). Expo-Webexport/PWA-Aufbereitung: PASS (`e660deb194adbe12`). Signierte APK v33 gebaut und Updateinstallation v32→v33 per `adb install -r` sowie App-Start bestanden.
- **Noch offen:** physischer iPhone/Safari- und nativer Android-Quelldateizugriff, verschlüsselte Dokumente im separaten LohnCheck-Backup, tatsächlicher Bankauszugabgleich und Vollständigkeit des KV-Katalogs. Die Dokumente bleiben bis zur Implementierung des Backup-Anhangs lokal; das vorhandene Textbackup schützt sie noch nicht vor Geräteverlust.

## Arbeitsnachtrag 28.12.2026 – Vollbackup mit Originalen

- **Navigation:** Start, Zeit, Prüfen, Gehalt und Mehr sind die fünf LohnCheck-Hauptziele. Planung, Kollektivvertrag, Archiv/Fristen und Datenschutz/Backup liegen in einer einzigen kompakten Mehr-Liste; die Funktionen selbst bleiben vorhanden.
- Backup v2 verpackt den LohnCheck-Zustand und bis zu 8 MB archivierte Originalbytes in einem AES-GCM-verschlüsselten Envelope. Das frühere v1-Textbackup bleibt importierbar. Der Textbackup-Button bleibt klar getrennt und sagt, dass er keine Originaldateien enthält.
- Datei-Restore ist nur in leerem Vault zulässig. Dateien werden lokal erneut mit dem Vault-Key verschlüsselt; SHA-256 und Deduplizierung greifen beim Einspielen. Teilweise Wiederherstellung löscht nichts; ein erneuter Import ist idempotent.
- Paket-, Dateigrenzen-, Integritäts-, Passphrasen- und Core-Restore-Tests bestehen; Gesamtregression **1208/1208 PASS**, LohnCheck **20/20 PASS**. Expo-PWA-Build `7785b2ef5c77adcc`; Chromium-E2E mit neuer Navigation **PASS**, inklusive privatem Tresor und Einnahmenentwurf, ohne externe Requests oder Browserfehler. WebKit durchlief den LohnCheck-Abschnitt, scheiterte danach am haushaltsweiten Händler-/Kategoriesuggestions-Test. Echtes iPhone **NOT_RUN**.
- **Weiter offen:** Nativer Dateidialog/Wiederherstellung auf Android, iPhone/Safari, echte Geräte, manuelle Bankauszugsabstimmung ohne Bankverbindung und offizielle Vollständigkeitsprüfung des KV-Katalogs.

## Arbeitsnachtrag 28.12.2026 – Händlerzuordnung und LohnCheck-Vollbackup

- WebKit zeigte: Händlertext sichtbar ausgewählt, aber gespeicherte Ausgabe hatte keinen `merchant_id`. Der Save-Pfad löst den lokalen Händler vor dem Commit auf. Die kontogebundene Ausgabenfunktion lernt jetzt ebenfalls die vom Nutzer bestätigte Kategorie; DB-Integrationstest sichert private owner-/scope-Trennung.
- Browservollablauf WebKit und Chromium sowie Regression 1211/1211 PASS. LohnCheck-Fullbackup, OCR-Entwurf und Einnahmenbestätigung ebenfalls im Browserablauf abgedeckt.
- KV-Abgleich 2027 nur für Metallgewerbe-Arbeiter:innen; Gesamtvollständigkeit des Katalogs und individuelle KV-Einstufung bleiben offen.
- Keine Veröffentlichung dieses lokalen Quellstands. Fehlende Secret-Scan-CLI blockiert Push; Geräteprüfungen bleiben NOT_RUN.

## Ergänzung 28.12.2026 – Secret-Scan-Gate

- Gitleaks v8.30.1 stammt aus dem offiziellen GitHub-Release; SHA-256 des Archivs geprüft. Der gestagte Diff (ca. 93,6 KB) meldet **0 Leaks**. Das frühere Scanner-Blockerprotokoll ist erledigt.
- Es steht noch aus, den Arbeitscommit ohne Force-Push in die freigegebene Integrationslinie zu übernehmen und den regulären PR-/Deploymentpfad zu prüfen.
