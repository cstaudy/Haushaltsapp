# Phase 3 – Mein Speicher: lokale Dateien und Sicherungen

Stand: 2026-11-20. Architektur- und Sicherheitskonzept; **noch keine Implementierung**.

## Produktziel

Unter **Mehr → Mein Speicher** können Nutzer ihre in der Haushaltsapp gespeicherten Belege, hochgeladenen Dokumente, App-Sicherungen und Exporte finden, ansehen und verwalten. Das ist **kein Cloud-Laufwerk** und keine Zusage für dauerhafte Sicherung bei App-Deinstallation. iOS und Android erhalten dieselben Produktfunktionen, die nativen Dateidialoge dürfen sich unterscheiden.

## Technischer Prototyp (nicht freigegeben)

Der isolierte Vertrag `mobile/src/phase3LocalStorageCatalog.mjs` erzeugt aus bereitgestellten Metadatensätzen eine reine, konten- und haushaltsgefilterte Dateiliste. Er liest keine Dateien, überprüft keine echten Dateibytes, Hashes oder Berechtigungen am Dateisystem und ist nicht in die Produktoberfläche eingebunden. Auch `available` ist ein von außen übergebener Status, kein hier durchgeführter Existenznachweis.

Die 24 synthetischen Node-Testfälle decken unter anderem Fremddatenfilter, ungültige Datei-IDs, Größenangaben und kalendarisch ungültige UTC-Zeitstempel ab. Die früheren 16/16 Katalogtests wurden lokal mit Node 22 bestätigt; die acht neuen Buchungsberechtigungs-/Integrations-Tests und der vollständige Integrations-/Gerätetest sind noch nicht ausgeführt. Für die produktive Funktion fehlen Dateisystemadapter, echte SHA-256-Prüfung, sichere Zugriffskontrolle auf verknüpfte Buchungen, Backups/Restore, Fehlerbehandlung und eine freigegebene UI.

### Zusätzliche Buchungsfreigabe (Entwicklungsstand)

`filterCatalogByAuthorizedEntries` ist eine zweite, rein lesende Sichtbarkeitsprüfung für bereits gefilterte Katalogeinträge. Dateien mit `linkedEntryId` werden nur angezeigt, wenn die aufrufende Berechtigungsschicht die entsprechende Buchungs-ID ausdrücklich als lesbar übergibt. Ohne eine solche Liste bleiben verknüpfte Dateien verborgen; unverbundene Dateien bleiben im bereits auf Eigentümer und Haushalt begrenzten Katalog. Die Funktion führt **keine** eigene Datenbank-, Sitzungs- oder Dateisystemprüfung durch. Die aufrufende Schicht muss die freigegebenen IDs unmittelbar aus der aktuellen Berechtigungssituation ermitteln und beim Rechteentzug neu bestimmen. Keine UI-/Serverintegration und keine produktive Freigabe.

## Bereiche und Berechtigungen

1. **Belege**: Fotos, PDFs und Scans, verknüpft mit Buchungen oder separat abgelegt.
2. **Dokumente**: manuell importierte PDFs/Bilder und ihre Metadaten, mit Vorschau und Suchfiltern.
3. **Sicherungen**: versionierte Haushaltsapp-Backups mit Datum, Format, Größe, Herkunft und Prüfsumme.
4. **Exporte**: vom Nutzer erstellte Dateien; nur tatsächlich noch vorhandene Dateien anzeigen.
5. **Entwicklerbereich**: getrennt, standardmäßig verborgen und nicht Teil normaler Nutzerkonten oder Haushaltsfreigaben. Keine Entwicklerdaten in Produktiv-Backups oder produktiven Haushaltsdaten.

Der Nutzer darf nur eigene bzw. ausdrücklich für seinen Haushalt freigegebene Dokumente sehen. Die Sichtbarkeit von Dokumenten muss mit der Berechtigung der zugehörigen Buchung übereinstimmen. Der Entwicklermodus ist **keine** Berechtigungsumgehung: Testdaten gehören in eine isolierte lokale Datenbank oder Testumgebung, niemals in produktive Datenbanken.

## Lokale Speicherung

- Binärdateien liegen im privaten App-Dateisystem, Metadaten/Referenzen in SQLite.
- Pfade sind intern generierte IDs statt frei übernommener Dateinamen. Pfad-Traversal, MIME-/Dateisignatur-Abweichungen und übergroße Dateien ablehnen.
- Bereits vorhandene Belegbegrenzung von 15 MiB für PDF/JPEG/PNG als Ausgangspunkt verwenden; weitere Formate erst nach separater Prüfung.
- Dateiliste enthält Typ, Dateigröße, Erstellungs-/Importdatum, Haushaltsbezug, SHA-256, Speicherstatus und gegebenenfalls verknüpfte Buchung.
- Speichern erfolgt mit temporärer Datei, Prüfung und atomarem Commit der Metadaten; bei Fehlern temporäre Dateien bereinigen, ohne den vorherigen Stand zu beschädigen.
- Löschen verlangt Bestätigung, prüft Haushaltsrechte und verknüpfte Buchungen, behandelt fehlende Dateien und unvollständige Vorgänge sicher.

## Export, Wiederherstellung und Kosten

- **Kein kostenpflichtiger Cloud-Dienst, kein verpflichtendes Konto für lokale Dateiexporte.**
- iOS: über den nativen Teilen-/Dateidialog in „Dateien“ sichern.
- Android: über den nativen Dokument-erstellen-/Dateidialog an einen vom Nutzer gewählten Speicherort schreiben; auf echtem Android-Gerät testen.
- App-interner Speicher kann bei Deinstallation oder Geräteverlust verschwinden. Eine unabhängige Kopie außerhalb des App-Sandboxes muss jederzeit möglich sein.
- Sicherungsdateien mit persönlichen Finanzdaten langfristig verschlüsseln; Schlüssel/Passwort nicht ungeschützt in derselben Sicherung speichern.
- Import zunächst **nur Vorschau** (Formatversion, Haushaltszuordnung, Duplikate, Prüfsummen, vorhandene Daten); danach gesonderte Bestätigung, verifiziertes Backup und getestete Wiederherstellung. Keine stille Überschreibung.
- Beleg-Binärdaten sind nicht automatisch Teil eines JSON-Datenbackups. Benutzeroberfläche muss den Sicherungsumfang ausdrücklich ausweisen.

## Verhältnis zur zentralen Synchronisierung

„Mein Speicher“ ist zuerst **lokal**. Phase 3 darf Dokument-Metadaten und optional später verschlüsselte Binärdateien synchronisieren, aber nur nach eigener Architektur-, Datenschutz-, Quota- und Kostenentscheidung. Kein automatischer Upload aller Belege. Ein synchronisierter Löschvorgang ist kein Backup.

## Umsetzungsschritte und Abnahmekriterien

1. Read-only lokale Dateiübersicht und verifizierte Metadaten-Abfrage; fehlende Dateien erkennbar kennzeichnen.
2. Dokumentimport, Vorschau, Buchungsverknüpfung, Berechtigungsprüfungen und sichere Löschung.
3. Lokaler Backup-Katalog und Export in iOS-/Android-Dateisystem; Importvorschau ohne Schreibzugriff.
4. Separater Entwickler-/Testmodus mit isolierten fiktiven Daten, niemals produktive Berechtigungen umgehen.
5. Reale iPhone- und Android-Tests: Export, Import, Dateiberechtigungen, Speicher voll, abgebrochene Vorgänge, App-Neustart, Deinstallation, falscher Haushalt, Duplikate und defekte Dateien.

**Release-Gate:** Kein produktiver Rollout, keine Migration echter Nutzerdaten und keine Aktivierung kostenpflichtiger Infrastruktur ohne separate Freigabe.

## Phase-3-Nacharbeit: verpflichtender kombinierter Katalogzugang

Der neue schreibgeschützte Einstiegspunkt `buildAuthorizedLocalStorageCatalog(records,{householdId,ownerId,authorizedEntryIds})` verbindet die Eigentümer-/Haushaltsfilterung und die Buchungsfreigabe. Ohne explizite Liste freigegebener Buchungs-IDs schlägt die Anfrage fehl; nach einem Rechteentzug werden verknüpfte Dateien aus der neu berechneten Ansicht ausgeschlossen. Drei zusätzliche synthetische Tests ergänzen den Katalog auf **24 Testfälle**. **Die neuen Tests wurden noch nicht ausgeführt.**

Wichtig: Auch dieser Einstiegspunkt ist nur ein Vertrag über übergebene Metadaten. Für die reale App muss die autorisierte Buchungsliste aus einer aktuellen, authentifizierten Datenbankabfrage stammen; die Oberfläche darf weder die ungefilterten Rohdaten noch eine veraltete Ansicht zwischenspeichern. Eine sichere lokale Dateiablage, Datei-Existenz-/Hashprüfung, tatsächliche Vorschau, Backup-/Restore-Implementierung und iOS-/Android-Integration sind weiterhin offen. **Phase 3 ist deshalb nicht abgeschlossen.**

## Backup-Importvorschau (zusätzlicher Phase-3-Baustein)

`mobile/src/phase3BackupImportPreview.mjs` prüft ein minimales **synthetisches** Backup-Manifest mit `schema_version: 1`, Owner-ID, Haushalts-IDs, Datensatztypen und SHA-256-Feldern. Die Prüfung verweigert fremde Haushalte, doppelte Datensätze, unbekannte Felder und bereits belegte Ziel-IDs. Die Ausgabe enthält nur aggregierte Zählungen und Konfliktgründe. **Kein Import und keine Wiederherstellung**: `can_restore` ist unveränderlich `false`.

Elf Node-Testfälle sind in `phase3BackupImportPreview.test.mjs` vorbereitet und im Offline-Starter registriert; **Ausführung ausstehend**. Das Modul prüft weder echte Backup-Dateibytes noch kryptografische Prüfsummen, Signaturen, Verschlüsselung oder die Herkunft des Manifests. Die `sha256`-Werte sind hier nur syntaktisch validierte Metadaten. Eine echte Wiederherstellung ist ohne vollständige Formatdefinition, vertrauenswürdige Byteprüfung, Backup-Schlüsselverwaltung, Rollback und Gerätetest nicht freigegeben.

Aktueller Dateikatalog: **27** vorbereitete Tests (frühere Zwischenstände mit 24 sind historisch). Das neue Backup-Modul ergänzt **11** weitere Tests. Alle neuen Tests sind erst nach tatsächlichem Lauf als bestanden zu dokumentieren.

## Datei-Byteprüfung (neuer Phase-3-Vertrag)

`mobile/src/phase3FileByteVerification.mjs` validiert tatsächliche `Uint8Array`-Bytes: zulässige PDF-/JPEG-/PNG-Signaturen, Größenlimit von 15 MiB und SHA-256-Gleichheit mit dem erwarteten Digest. Die Hashfunktion wird vom aufrufenden Adapter bereitgestellt und muss plattformspezifisch vertrauenswürdig sein. Eine defensive Byte-Kopie verhindert Änderungen des ursprünglichen Puffers während des Hashens. Elf synthetische Tests stehen in `phase3FileByteVerification.test.mjs` und sind im Offline-Starter eingetragen; **Ausführung noch nicht bestätigt**.

**Sicherheitsgrenze:** Dateisignaturen sind nur eine erste Plausibilitätsprüfung, kein vollständiger Parser oder Virenscan. Insbesondere beweist die JPEG-Markerprüfung keine fehlerfreie Bilddekodierung. Ein echter Import benötigt weiterhin sichere Dateisystempfade, atomaren Datei-/SQLite-Commit, Abbruchbereinigung, Quota-Prüfung, Berechtigungsnachweis und Gerätetests. Dieser Vertrag schreibt keine Dateien und ist noch nicht in `mobile/App.js` eingebunden.

## Technische Nachprüfung: Byte-Snapshot und Offline-Test

Die Byteprüfung arbeitet nun für **Dateisignatur und Hash** mit derselben defensiven Kopie, statt die Signatur auf einem potenziell veränderlichen Quellpuffer zu lesen. Zwei zusätzliche Regressionstests prüfen die Quellpuffer-Mutation und einen manipulierten Hash-Eingabepuffer.

Am 20.11.2026 wurden **fünf isolierte lokale Testfälle** mit Node v22.16.0 gegen eine manuell übertragene Fassung der Byteprüfungsfunktion ausgeführt: 5/5 bestanden (PDF/PNG/JPEG, MIME-Abweichung, SHA-Abweichung, Größenlimit, defensive Kopie). **Dies ist kein Test des vollständigen GitHub-Checkouts**, und die zwei neuen Repository-Regressionstests sind noch nicht als ausgeführt bestätigt. Der vollständige Offline-Starter sowie die App-/Gerätetests bleiben offen. GitHub Actions wurden nicht gestartet.

## Kopierprüfung: Quellpuffer-Race geschlossen

`phase3CopiedFileVerification.mjs` erstellt vor der ersten asynchronen SHA-256-Berechnung eine defensive Kopie der Quelldaten. Sowohl der erste Digest als auch die Signaturprüfung arbeiten mit dieser Momentaufnahme. Die spätere Zielkopie muss exakt dieselbe SHA-256-Prüfsumme und Dateigröße haben. Zwei zusätzliche Regressionstests prüfen Manipulation des Hash-Eingabepuffers und eine gekürzte Zieldatei; der bestehende Mutationstest wurde an das korrigierte Verhalten angepasst. **Die Repository-Tests sind noch nicht ausgeführt.**

Grenzen: Die mobile App muss zusätzlich mit echten iOS-/Android-Dateien geprüft werden. Zwischen Datei-Commit und SQLite-Commit besteht noch keine echte atomare Transaktion; das Modul ersetzt weder Datei-Parser noch Malware-Prüfung. Die Dokumentintegration ist noch nicht gleichbedeutend mit der vollständigen Phase-3-Freigabe.

## Belegimport: integrierte Integritätsprüfung

`mobile/App.js` ruft nun für beide Belegpfade in `saveEntry()` (gewöhnliche Ausgabe und kontoverknüpfte Buchung) die gemeinsame Funktion `copyVerifiedReceipt` auf. Diese validiert Quellgröße, kollisionsfreien Zielnamen, Zielgröße, PDF/JPEG/PNG-Signatur und SHA-256-Identität von Quelle und Kopie. Erst danach wird die jeweilige Buchungs-/Belegreferenz gespeichert. Bei einem Fehler während der Kopie oder Prüfung wird die neue Kopie nach Möglichkeit entfernt; bei Datenbankfehlern greift die bereits bestehende Bereinigung im äußeren Speichervorgang.

**Noch nicht freigegeben:** Ein Dateisystem-/Datenbank-Commit ist nicht atomar. Für den vollständigen Schutz vor App-Absturz zwischen Dateikopie und Buchungscommit braucht es einen Recovery-/Journalmechanismus. Die neue Funktion und die Expo-Adapter müssen auf Android und iOS sowie in einem vollständigen lokalen Testlauf geprüft werden. Der isolierte SHA-256-Contract ersetzt keine vollständige Datei- oder Malwareprüfung. Es wurden keine produktiven Daten migriert.

## Dokumentimport: Parallelitäts- und Commit-Grenze

`mobile/App.js` sperrt nun parallele Aufrufe von `importDocument()` mit `documentImportBusyRef`. Der Ref wird auch bei Fehlern über `finally` zurückgesetzt. Der Datenbank-Commit wird explizit vor dem UI-Refresh als erfolgreich markiert; ein Fehler beim Aktualisieren der Anzeige darf danach nicht dazu führen, dass die bereits referenzierte Datei wieder gelöscht wird. Diese Änderung schützt gegen doppelte Tippaktionen und einen Post-Commit-Bereinigungsfehler.

Offen bleiben insbesondere Wiederanlauf nach Prozessabbruch, atomarer Datei-/SQLite-Commit, die vollständige Mein-Speicher-Oberfläche, iOS-/Android-Verifikation und die Ausführung der gesamten Testsuite. Keine GitHub Actions oder produktiven Migrationen ausgelöst.

## Erste sichtbare Oberfläche: Mehr → Mein Speicher

`mobile/App.js` enthält nun die Unterseite `storage`, erreichbar über `Mehr → Mein Speicher`. Sie zeigt die Zahl der lokalen `local_documents`-Einträge des aktuell gewählten Haushalts, den Haushaltsnamen, einen Link zur bestehenden Dokumentverwaltung und eine ehrliche Kennzeichnung der noch nicht verfügbaren Sicherungs-/Wiederherstellungsfunktionen. Die Anzeige behauptet bewusst **keine vollständige Speicherinventur**: Buchungsbelege aus anderen Tabellen und weitere lokale Daten sind noch nicht erfasst. Es gibt hier noch keine Export-, Import- oder Löschfunktion.

Die Änderung wurde über GitHub in den Draft-Branch geschrieben; vollständige Expo-/Node-Tests und Gerätetests stehen aus. Die Seite ist ein nutzbarer Navigations- und Informationsschritt, **keine Freigabe von Phase 3**.

## Dateinamen-Kollisionen und Testkorrektur

Die beiden aktiven Dateinamen-Erzeugungen in `mobile/App.js` verwenden nun `Crypto.getRandomBytes(16)` (128 Bit) statt `Math.random()`. Die 32-stellige hexadezimale Kennung entspricht dem vorhandenen `receiptLocalName`-Format und reduziert das Risiko einer Kollision zwischen gleichzeitigen oder wiederholten Importen erheblich. **Das ist kein atomarer No-Clobber-Schreibvorgang**: Zwischen Existenzprüfung und Kopiervorgang bleibt theoretisch eine Race Condition; ein staging-/journalbasierter Commit ist weiter nötig.

Ein zuvor falsch formulierter Hash-Provider-Test wurde korrigiert: Die Prüffunktion setzt ausdrücklich einen vertrauenswürdigen SHA-256-Provider voraus und kann böswillig inkonsistente Provider nicht selbst authentifizieren. Der neue Test prüft stattdessen die Ablehnung eines ungültigen Digest-Formats. Repository-Tests und Geräteprüfung weiterhin ausstehend.

## Schutz vor Löschen gemeinsam referenzierter Dateien

Die vorhandene `removeLocalDocument`-Aktion in `mobile/App.js` prüft vor dem Entfernen die Zugehörigkeit des Eintrags zum ausgewählten Haushalt und den unveränderten relativen Dateipfad. Nach dem Entfernen der Datenbankreferenz wird die Datei nur gelöscht, wenn `local_documents` keine weiteren Verweise auf denselben Dateinamen enthält. Das schützt insbesondere gegen versehentlich mehrfach referenzierte Dateien und gegen eine veraltete Auswahl im UI.

**Restgrenze:** Das Entfernen der Datenbankreferenz und der Dateilöschvorgang sind nicht atomar. Eine konkurrierende neue Referenz zwischen Prüfung und Löschen ist weiterhin möglich; deshalb ist dies noch keine vollständige crash-/race-sichere Speichertransaktion. Der End-to-End-Testlauf steht weiterhin aus.

## Dokumentöffnung: Haushaltsautorisierung und Dateisignatur

`openLocalDocument()` fragt den Eintrag nun vor der Öffnung erneut per `id` und `household_id` aus SQLite ab, gleicht den Pfad mit der UI-Auswahl ab, prüft die Datei auf Existenz und Größenlimit und verifiziert ihre PDF-/JPEG-/PNG-Signatur anhand der echten Bytes. Der Hash wird beim Öffnen frisch aus den Bytes berechnet; **ohne zuvor persistierten vertrauenswürdigen Hash ist dies keine nachträgliche Manipulationserkennung**. Das Öffnen erfolgt nur nach erfolgreicher Prüfung. Außerdem startet die Dokumentart-Auswahl jetzt mit einem gültigen Standardwert `receipt` und der Import weist ungültige Kategorien zurück.

**Offen:** Vollständige gespeicherte SHA-256-Metadaten, echte Recovery-Transaktionen, geräteübergreifende Backups, Testausführung auf Node und Expo sowie Geräteprüfung.

## Erweiterte lesende Dateiprüfung

Die Speicherprüfung klassifiziert nun zusätzlich zu fehlenden und unreferenzierten Dateien auch ungültige relative Pfade und gültig aussehende, aber zu einem anderen Haushalt gehörende Pfade in `local_documents`. Solche Datensätze werden nicht als zulässige Referenzen gezählt und können keine Dateilöschung auslösen. Die UI zeigt getrennte Anzahlen. Ein zusätzlicher Node-Test prüft die Abgrenzung. Es werden weiterhin keine Dateien repariert, gelöscht oder hochgeladen.

**Restarbeiten:** Vollständige Datensicherung und Restore, vertrauenswürdig gespeicherte Datei-Hashes, atomare Datei-/DB-Verwaltung, Ausführung der Tests und Gerätesimulation.

## Persistierte SHA-256-Prüfsummen für neue Dokumentimporte

`ensureDocumentsTable()` ergänzt bestehende `local_documents`-Tabellen bei Bedarf um die optionale Spalte `sha256 TEXT`; die Migration verändert keine alten Dateiinhalte. `addLocalDocument()` nimmt eine optionale, formal geprüfte SHA-256-Prüfsumme entgegen. Der reguläre Dokumentimport persistiert nun `verified.sha256` nach erfolgreicher Quell-/Zielprüfung. `openLocalDocument()` vergleicht die aktuellen Bytes beim Öffnen mit diesem gespeicherten Hash und lehnt Abweichungen ab. Alte Dokumente ohne Hash werden weiterhin anhand von Größe und Signatur geprüft, **nicht** anhand einer früheren Inhaltsversion.

**Wichtige Einschränkungen:** SHA-256-Metadaten werden aktuell nur bei neuen eigenständigen Dokumentimporten gespeichert, noch nicht bei allen Belegen aus Buchungstransaktionen. Ein lokaler Hash schützt nicht gegen einen Angreifer, der sowohl Datei als auch Datenbank ändern kann. Für starke Authentizität wären zusätzliche Vertrauensanker nötig. Expo-/SQLite-Migration und vollständiger Testlauf sind noch nicht auf Geräten geprüft.

## Prüfsummen jetzt auch für Buchungsbelege

`copyVerifiedReceipt()` liefert neben Dateiname und Zielpfad nun die verifizierte SHA-256-Prüfsumme zurück. Sowohl `saveExpenseWithReceipt()` als auch `saveAccountLinkedBooking()` verlangen bei einem neuen Beleg einen formal gültigen Hash und persistieren ihn in `local_documents.sha256` innerhalb der Buchungstransaktion. Die zugehörigen Aufrufer in `mobile/App.js` reichen den verifizierten Hash weiter. Die bestehende Datenbankmigration stellt die Spalte auch für Kontobuchungen bereit.

Die lesende Prüfung unter „Mein Speicher“ zeigt nun getrennt die Anzahl referenzierter Dokumentdatensätze mit gültig formatierter Prüfsumme und alter/ungültiger Datensätze ohne solche Metadaten. Diese Zählung prüft **nicht** die Dateibytes erneut; das erfolgt erst beim Öffnen. Zusätzliche Unit-Tests für die Metadatenzählung sind registriert, aber nicht ausgeführt.

**Offen:** Datenbank- und Dateisystem-Commit sind nicht gemeinsam atomar; die Migration ist noch nicht auf Geräten geprüft. Ein Hash in derselben lokalen SQLite-Datenbank ist kein Schutz gegen gleichzeitige Manipulation von Datei und Datenbank.

## Löschschutz und lokaler Testlauf (20.11.2026)

Die Dokumententfernung ist bis zur Implementierung einer absturz- und nebenläufigkeitssicheren Dateibereinigung auf **Datenbankreferenz entfernen, Datei behalten** begrenzt. Die UI macht diese Semantik vor der Bestätigung und nach dem Entfernen transparent. Das vermeidet eine ungeschützte Dateilöschung nach einer nicht-atomaren SQLite-Prüfung, kann aber lokal Speicher belegen; die lesende Speicherprüfung zeigt die dadurch entstehenden unreferenzierten Dateien.

Die sieben Unit-Tests von `phase3LocalReceiptAudit.test.mjs` wurden **lokal mit Node.js** auf einer isolierten Kopie des aktuellen Audit-Moduls ausgeführt: **7 bestanden, 0 fehlgeschlagen**. Dies ist kein vollständiger Projekt-Testlauf, keine Expo-Ausführung und kein Test der SQLite-Migration. GitHub Actions wurden nicht gestartet.

## 30-Tage-Aufbewahrung vor automatischer Bereinigung

Nach Nutzerentscheidung wird ein Dokumenteintrag weiterhin entfernt, aber die zugehörige Datei **nicht** sofort gelöscht. Eine neue SQLite-Tabelle `local_document_retention` merkt sich in derselben Transaktion den Pfad und den Zeitpunkt der Entfernung (`removed_at`, UTC). Für mehrfach entfernte Verweise auf denselben Pfad beginnt die Frist vorsichtshalber erneut. Bestehende unzugeordnete Dateien ohne solche Historie erhalten **keine** fiktive Löschfrist.

Die reine Auswertungsfunktion `evaluateLocalFileRetention()` verwendet 30 × 24 Stunden. Sie stuft nur Dateien als potenziell bereinigbar ein, die einem gültigen Haushalts-Dateinamensschema entsprechen, vorhanden sind, eine gültige vergangene Löschzeit besitzen, mindestens 30 Tage alt sind und von keinem der übergebenen Dokumenteinträge mehr referenziert werden. Die Funktion liest oder löscht selbst nichts. „Mein Speicher“ zeigt die Zahlen für potenziell bereinigbare, wartende und gesperrte Fälle an. Sieben neue Unit-Tests sind im Offline-Testskript registriert.

**Sicherheitsgrenze:** Das ist bislang eine **Vorschau, keine automatische Dateilöschung**. Vor Aktivierung der Bereinigung müssen insbesondere die haushaltsübergreifende Referenzprüfung zum Löschzeitpunkt, Nebenläufigkeit/Import-Sperren, Absturzbehandlung, dauerhafte Wiederherstellbarkeit und Gerätetests geklärt werden. Derzeit werden im UI nur Dokumente des ausgewählten Haushalts an die Vorschau übergeben; daraus darf keine echte Löschentscheidung abgeleitet werden.

## Erweiterte Schutzprüfung der 30-Tage-Vorschau

Die App liest für die Aufbewahrungsvorschau jetzt alle `local_documents`-Pfade aus sämtlichen Haushalten. Eine Datei, die irgendwo noch referenziert wird, darf dadurch nicht als potenziell bereinigbar erscheinen. Der reine Auswertungsvertrag weist zusätzlich doppelte Retention-Einträge und unmögliche Kalenderdaten zurück; drei zusätzliche Testfälle decken diese Grenzfälle ab.

**Noch nicht implementiert:** ein tatsächlich ausführender automatischer 30-Tage-Löschprozess. Die Vorschau ist kein Berechtigungsnachweis für eine spätere Löschung. Erforderlich sind mindestens eine erneute transaktionale Referenzprüfung unmittelbar vor dem Löschvorgang, Sperren gegen konkurrierende Importe, eine Crash-Recovery-Strategie und verifizierte Tests auf dem Gerät. Ohne diese Schutzmechanismen bleiben Dateien erhalten.

## Wiederherstellung innerhalb der Aufbewahrung

Die Retention-Tabelle erhält optionale Snapshot-Felder für Dokumentname, MIME-Typ, Dokumentart, verknüpfte Buchung und SHA-256. Beim Entfernen werden die Metadaten in derselben SQLite-Transaktion wie die Entfernung der aktiven Dokumentreferenz übernommen. Die neue `restoreLocalDocument()`-Funktion stellt den Eintrag transaktional wieder her, sofern keine aktive Dokumentreferenz auf denselben Dateinamen zeigt; falls die ursprüngliche Buchung nicht mehr existiert, wird die Zuordnung ausgelassen. In „Mein Speicher“ lässt sich vorerst jeweils das erste wiederherstellbare Dokument aus der Liste zurückholen. Vor dem Datenbank-Commit werden Existenz, Größe, Signatur und gegebenenfalls persistierter SHA-256-Hash der lokalen Datei überprüft.

**Grenzen:** Die Wiederherstellung ist noch keine vollständige Papierkorbansicht mit Auswahl aller entfernten Dokumente. Die Metadaten-Migration, die Datenbanktransaktionen und die UI wurden noch nicht auf einem Gerät getestet. Eine Datei-/DB-übergreifende Atomarität besteht weiterhin nicht. Die automatische 30-Tage-Löschung bleibt deaktiviert.

## Wiederherstellung: mehrere entfernte Dokumente

Die Wiederherstellungsfunktion in „Mein Speicher“ erlaubt jetzt das Durchblättern sämtlicher für den ausgewählten Haushalt vorhandener Retention-Einträge mit Dokumentmetadaten. Ein Dialog zeigt jeweils Namen, UTC-Entfernungszeitpunkt und Position in der Liste; „Nächstes“ springt zyklisch weiter. Vor der Wiederherstellung wird der beim Öffnen ausgewählte Haushalt erneut geprüft. Zusätzlich wurde ein Fehler im Dateinamens-Regulärausdruck der Datenbank-Wiederherstellung korrigiert und die Prüfung gespeicherter SHA-256-Metadaten verschärft.

**Noch offen:** Ein vollständiger Papierkorb mit Übersicht, Suchfunktion und Ablaufdatum fehlt. Das automatische Löschen nach 30 Tagen ist weiterhin deaktiviert. Weder Expo-Gerätetests noch ein vollständiger Projekt-Testlauf wurden für dieses Arbeitspaket ausgeführt.

## Letzte Referenz und unvollständige Inventur

Beim Entfernen eines Dokuments prüft die SQLite-Transaktion nun, ob nach dem Löschen des Eintrags noch irgendein aktiver Dokumentverweis auf denselben Dateipfad existiert. Nur wenn **kein** Verweis mehr existiert, wird die 30-Tage-Aufbewahrung für die Datei angelegt bzw. zurückgesetzt. Eine weiterhin verwendete Datei darf keine beginnende Löschfrist erhalten. Die rein lesende Aufbewahrungsvorschau sperrt außerdem sämtliche Kandidaten, sobald ein Dokumentdatensatz ohne auswertbaren `relative_path` in der übergebenen Referenzinventur vorkommt. Ein neuer Test deckt diesen Fail-Closed-Fall ab.

Die automatische Löschung ist weiterhin nicht aktiviert. Der transaktionale Löschpfad und die neuen Tests sind noch nicht durch einen vollständigen lokalen oder Geräte-Testlauf validiert.

## Wiederherstellung bei konkurrierenden Änderungen

Vor der Datei- und Hashprüfung liest die App den aktuellen Retention-Datensatz erneut und gleicht Entfernungszeitpunkt, SHA-256 und MIME-Typ mit der Auswahl ab. `restoreLocalDocument()` verlangt nun zusätzlich den zuvor geprüften Entfernungszeitpunkt und die SHA-256-Prüfsumme und prüft beide innerhalb der exklusiven SQLite-Transaktion erneut. Dadurch wird die Wiederherstellung abgebrochen, wenn der Datensatz zwischen Dateiprüfung und Datenbanktransaktion neu angelegt oder verändert wurde. Die Dateiprüfung selbst bleibt eine Dateisystemoperation außerhalb der SQLite-Transaktion; ein gleichzeitiger Austausch des Dateiinhalts ist dadurch **noch nicht** vollständig ausgeschlossen.

Die Änderung ist nicht durch einen vollständigen lokalen Testlauf oder Gerätetest bestätigt. Automatische Dateilöschung bleibt deaktiviert.

## Vollständiger Metadaten-Snapshot für Wiederherstellung

Die Wiederherstellung vergleicht nun vor der Dateiprüfung und erneut innerhalb der SQLite-Transaktion alle relevanten Retention-Felder: Haushalt, relativer Pfad, Entfernungszeitpunkt, SHA-256, MIME-Typ, Dokumentname, Dokumentart und verknüpfte Buchung. Ein gemeinsames, rein funktionales Vergleichsmodul vermeidet abweichende Prüflogik zwischen Oberfläche und Datenbank. Vier neue Offline-Testfälle decken identische Snapshots, Änderungen aller Felder, fehlende Felder und Dokumente ohne gespeicherte SHA-256-Prüfsumme ab. Die Tests sind im Offline-Check registriert, wurden aber nicht per GitHub Actions ausgeführt.

**Weiterhin offen:** Atomare Dateisystem-/Datenbankoperationen und sichere automatische Dateilöschung nach 30 Tagen. Die bisherige Berechnung bleibt rein lesend.

## Löschfreigabe: konservativer Vorabcheck

`mobile/src/phase3CleanupAuthorization.mjs` implementiert eine **rein lesende** Entscheidung für genau eine Datei. Der Aufruf benötigt den gewählten Retention-Snapshot, die frisch eingelesene Retention-Liste, sämtliche aktiven Dokumentverweise, die tatsächliche Dateiliste und den aktuellen Zeitpunkt. Eine Freigabe erfolgt nur bei exakt einem unveränderten Retention-Datensatz, vollständiger Inventur, sicherem Dateipfad, vorhandener Datei, mindestens 30 Tagen Aufbewahrung und fehlenden aktiven Referenzen. Doppelte oder veränderte Retention-Einträge, unvollständige Daten und Referenzen auch aus anderen Haushalten sperren die Freigabe.

Die sieben zugehörigen Tests wurden am 20.11.2026 mit Node.js 22 lokal erfolgreich ausgeführt (7 bestanden, 0 fehlgeschlagen); der Test ist außerdem in `backend/phase2-check.cjs` eingetragen. **Keine** GitHub Actions wurden gestartet. Die Bereinigung selbst ist weiterhin nicht implementiert: Die Freigabe darf erst nach Serialisierung aller Dateischreiber und einer absturzsicheren Quarantäne-/Wiederanlaufstrategie zum physischen Löschen genutzt werden.

## Zusätzliche Integritätsregeln (20.11.2026)

Die rein lesende Löschfreigabe lehnt jetzt auch mehrdeutige Dateiinventuren ab: Wenn der gewählte Dateiname mehrfach in der übergebenen Liste auftaucht, lautet der Sperrgrund `ambiguous_file_inventory`. Ein zusätzlicher Test deckt diesen Fall ab.

Beim Wiederherstellen von Legacy-Dokumenten ohne gespeicherte SHA-256-Prüfsumme wird der Hash der unmittelbar zuvor geprüften Datei nun als `sha256` im wiederhergestellten Dokumentdatensatz persistiert. Existiert bereits ein gespeicherter Hash, muss er mit dem neu berechneten übereinstimmen. `phase3VerifiedRestoreHash.mjs` stellt diese Regel als eigenständig testbaren Vertrag bereit. Die vier zugehörigen Tests wurden lokal unter Node.js 22.16.0 ausgeführt (4 bestanden, 0 fehlgeschlagen) und im Offline-Check registriert. Der neue Duplikat-Test der Löschfreigabe ist registriert, aber noch nicht lokal ausgeführt.

**Wichtig:** Der Dateisystem-/SQLite-übergreifende Löschvorgang ist weiterhin nicht aktiviert; ein vollständiger Testlauf und Gerätetests stehen aus. Es gab weder Merge noch Deployment.

## Absturz-Wiederanlauf: Entscheidungsmodell

`mobile/src/phase3CleanupRecovery.mjs` legt als **reine, nebenwirkungsfreie Funktion** die Wiederanlaufentscheidung für einen zukünftigen Quarantäne-basierten Bereinigungsablauf fest. Eingaben sind persistierter Bereinigungsstatus (`planned`, `quarantined`, `purged`), tatsächliche Existenz der Original- und Quarantänedatei, aktuelle aktive Referenzen und Unverändertheit des Retention-Datensatzes. Vor dem Verschieben bleibt das Original erhalten. Nach einem unterbrochenen Verschieben bleibt die Quarantänedatei erhalten. Besteht wieder eine aktive Referenz, fordert die Entscheidung das Zurückholen der Quarantänedatei an. Doppelte Dateien, fehlende Evidenz, unerwartete Zustände oder veränderte Aufbewahrungsdaten führen zur manuellen Prüfung. **Die Recovery-Funktion autorisiert niemals eine physische Dateilöschung.**

Elf Node-Tests dieses Entscheidungsmodells wurden lokal ausgeführt: 11 bestanden, 0 fehlgeschlagen. Der Test ist im Offline-Check registriert. Noch nicht implementiert sind das persistente Cleanup-Journal, atomare/serialisierte Dateibewegungen, die tatsächliche Quarantäne, der Wiederanlauf beim App-Start und die finale sichere Löschung. Eine automatische 30-Tage-Löschung ist weiterhin **deaktiviert**.

## Persistentes Bereinigungsjournal (Vorbereitung, noch nicht aktiviert)

Die lokale SQLite-Datenbank kann nun `local_cleanup_journal` anlegen. Die Tabelle speichert Haushalt, relativen Dateipfad, Entfernungszeitpunkt, Prüfsumme, Status (`planned`, `quarantined`, `purged`) und Anlagezeitpunkt; die Kombination aus Haushalt und Pfad ist eindeutig. `listLocalCleanupJournal(householdId)` liest die Aufträge.

`planLocalCleanup(householdId,relativePath,expectedSnapshot)` legt ausschließlich einen `planned`-Eintrag an. Innerhalb einer exklusiven SQLite-Transaktion werden der vollständige Retention-Snapshot, ein strikt parsebarer UTC-Entfernungszeitpunkt, mindestens 30 Tage Alter, die Abwesenheit jeglicher aktiver Dokumentreferenz auf denselben Pfad und die Einmaligkeit des Journaleintrags geprüft. Der Pfad muss dem ausgewählten Haushalt entsprechen. **Es werden weder Dateien bewegt noch gelöscht.** Die neue Journal-Integration wurde noch nicht auf einem Gerät oder in einem vollständigen SQLite-Integrationstest ausgeführt.

Vor einer Aktivierung fehlen weiterhin insbesondere: Koordination mit sämtlichen Dokument-Schreiboperationen, robuste Quarantänepfade, abgesicherte Statusübergänge, Wiederanlauf mit Abgleich der physischen Dateien und eine sichere finale Löschfreigabe. Bis dahin bleibt die automatische Bereinigung ausgeschaltet.

## Journal-Sperren für alle lokalen Dokument-Schreibpfade

Die folgenden Datenbank-Schreibpfade prüfen nun innerhalb einer exklusiven SQLite-Transaktion auf einen vorhandenen Bereinigungsauftrag für denselben relativen Dateipfad: `addLocalDocument`, `saveExpenseWithReceipt`, `saveAccountLinkedBooking` und `restoreLocalDocument`. Die Prüfung berücksichtigt Journalaufträge unabhängig vom Haushalt, damit gemeinsam referenzierte Dateipfade nicht parallel verwendet werden. `addLocalDocument` wurde dazu von einer einzelnen `runAsync`-Operation auf eine exklusive Transaktion umgestellt. Für `restoreLocalDocument` wird die Journal-Tabelle vor dem Transaktionsbeginn bereitgestellt.

**Einschränkung:** Die Sperren koordinieren derzeit nur SQLite-Schreiboperationen; Dateikopien und Dateibewegungen außerhalb der Datenbank sind dadurch noch nicht serialisiert. Die geplante Bereinigung wird noch nicht automatisch gestartet, die physische Löschung bleibt ausgeschaltet. Die neuen Datenbankpfade benötigen weiterhin lokale SQLite-Integrationstests und einen späteren Gerätetest.

## Statuswechsel des Bereinigungsjournals: Fail-Closed-Vertrag

`mobile/src/phase3CleanupJournalPolicy.mjs` stellt eine rein funktionale Statusprüfung bereit. Der Wechsel `planned → quarantined` ist nur erlaubt, wenn die Originaldatei fehlt, die Quarantänedatei vorhanden ist, keine aktive Dokumentreferenz besteht und die Aufbewahrungsdaten unverändert sind. Fehlende Eingaben, doppelte oder fehlende Dateikopien, geänderte Metadaten und aktive Verweise sperren den Wechsel. **Der Wechsel `quarantined → purged` ist absichtlich nicht autorisiert.** Die Funktion verändert weder SQLite noch das Dateisystem; die Integration in tatsächliche Quarantänebewegungen steht noch aus.

Sieben Tests der reinen Statuslogik wurden lokal mit Node ausgeführt (7 bestanden, 0 fehlgeschlagen). Sie sind außerdem in `backend/phase2-check.cjs` registriert. Zusätzlich prüft `planLocalCleanup` nun auf vorhandene Bereinigungsaufträge für denselben relativen Dateipfad **haushaltsübergreifend**, nicht nur innerhalb des ausgewählten Haushalts.

Die automatische Löschung bleibt deaktiviert; eine belastbare End-to-End-Prüfung mit realem SQLite und Dateisystem sowie der Gerätetest fehlen noch.

## Journal-Inventur nach einem Absturz

`mobile/src/phase3CleanupJournalAudit.mjs` verknüpft als reine, schreibgeschützte Funktion die gespeicherten Bereinigungsaufträge mit dem aktuellen Retention-Inventar, sämtlichen aktiven Dokumentreferenzen und den Dateilisten der Original- und Quarantäneverzeichnisse. Das Ergebnis enthält pro Auftrag eine konservative Wiederanlaufentscheidung. Fehlende oder doppelte Dateieinträge, doppelte Journalzeilen, unvollständige Referenzen, veränderte Retention-Metadaten und unbekannte Status führen zur manuellen Prüfung. Der Journal-Snapshot umfasst nur die gespeicherten Felder `removed_at` und `sha256`; eine vollständige Übereinstimmung aller Retention-Metadaten kann er noch nicht beweisen.

Wichtig: `phase3CleanupRecovery.mjs` verlangt bei einer inzwischen wieder aktiv referenzierten Datei in Quarantäne jetzt ausdrücklich eine **geprüfte manuelle Wiederherstellung**, statt eine ungeprüfte Rückverschiebung vorzuschlagen. Der zugehörige Vertragstest wurde aktualisiert. Zehn weitere Tests für die Journal-Inventur wurden angelegt und in `backend/phase2-check.cjs` eingetragen, aber noch nicht ausgeführt.

Noch nicht vorhanden: Quarantäne-Dateibewegungen, ein persistenter vollständiger Retention-Snapshot, eine sichere automatische Wiederanlauf-Orchestrierung und die physische Löschung. Die automatische Bereinigung bleibt ausgeschaltet.

## Korrektur der Journal-Inventur: Duplikate und unvollständige Daten

Die schreibgeschützte Journal-Inventur zählt jetzt **vor** jeder Einzelentscheidung alle Journalpfade, auch über Haushaltsgrenzen hinweg. Ein doppelter Pfad sperrt daher **sämtliche** betroffenen Journalzeilen; zuvor konnte die erste Zeile noch als unauffällig erscheinen. Unvollständige Retention-Zeilen sperren die Wiederanlaufentscheidung ebenfalls, statt stillschweigend als unbeteiligt behandelt zu werden. Malformierte Journalzeilen lassen die gesamte Prüfung fehlschlagen. Drei Regressionstests wurden ergänzt, der bestehende Duplikattest entsprechend verschärft.

Diese Änderungen sind in PR #38 eingecheckt. Ein tatsächlicher lokaler Node-Testlauf der neuen Regressionstests ist noch ausstehend. Es wurden keine GitHub Actions gestartet. Die automatische Dateilöschung bleibt deaktiviert.

## Zusätzliche Prüfung der Dateiinventur und Dokumentreferenzen

Die schreibgeschützte Wiederanlauf-Inventur verlangt nun bei **jeder aktiven Dokumentreferenz** einen gültigen positiven ganzzahligen `household_id` und einen String-`relative_path`. Fehlende Haushaltszuordnungen sind keine verlässliche Evidenz dafür, dass ein Pfad ungenutzt ist. Auch die Verzeichnisinventare müssen ausschließlich aus Dateinamen-Strings bestehen; null- oder objektförmige Einträge führen zu `manual_review` mit `incomplete_file_inventory`. Zwei zusätzliche Regressionstests wurden eingecheckt und ein bestehender Test auf vollständige Referenzdaten angepasst. Die Tests wurden noch nicht lokal ausgeführt.

Die Dateioperationen und die automatische 30-Tage-Löschung bleiben deaktiviert. Diese Prüfung ist ausschließlich eine Vorbereitung für den späteren Wiederanlauf.

## Vollständiger Retention-Snapshot im Cleanup-Journal

Das SQLite-Journal enthält jetzt zusätzlich `document_name`, `mime_type`, `document_type`, `entry_id` und `snapshot_complete`. Neue `planned`-Aufträge speichern diese Metadaten gemeinsam mit Haushalt, Pfad, Entfernungszeitpunkt und SHA-256 in einer exklusiven Transaktion. Die Schema-Erweiterung fügt fehlende Spalten bei bestehenden lokalen Installationen hinzu; ältere Journalzeilen erhalten `snapshot_complete=0` und werden **nicht** automatisch als unverändert anerkannt.

`auditCleanupJournal` fordert `snapshot_complete=1` und verwendet `sameRetentionSnapshot` für den vollständigen Vergleich aller acht Retention-Felder. Änderungen an Dokumentname, Dateityp oder Buchungszuordnung sperren damit ebenso wie Zeitstempel- oder Hashänderungen den Wiederanlauf. Zwei neue Tests decken alte unvollständige Journalzeilen und Metadatenabweichungen ab. Die neuen Tests und die SQLite-Migration sind noch nicht lokal ausgeführt; keine GitHub Actions wurden gestartet.

Automatische Quarantäne-Dateibewegungen und physische Löschung bleiben deaktiviert.

## Lokale Prüfungen am 20. November 2026

Ein lokaler SQLite-In-Memory-Test mit Python `sqlite3` hat die Journal-Schema-Erweiterung einschließlich der fünf nachträglichen Spalten und des Inserts mit vollständigem Snapshot erfolgreich geprüft: ältere Zeilen behalten `snapshot_complete=0`, neue erhalten `snapshot_complete=1`. Dies war ein isolierter SQL-Test, **kein** Expo-SQLite-Integrationstest.

Außerdem wurden die aktuelle Audit-Logik und ihre 18 Testfälle als lokale Node.js-Testkopie ausgeführt: **18 bestanden, 0 fehlgeschlagen**. Die Ausführung betraf die Audit-Tests, **nicht** die gesamte Offline-Testsuite und nicht die Smartphone-App. Zusätzlich verhindert die Audit-Logik nun, dass eine Aufbewahrungszeile eines anderen Haushalts mit demselben Dateipfad unbemerkt bleibt; ein neuer Regressionstest deckt dies ab.

Die echte Dateisystem-Quarantäne, App-Integration und automatische Löschung bleiben ausgeschaltet.

## SQLite-Inventur für schreibgeschützte Wiederanlaufprüfung

`readLocalCleanupAuditInventory(householdId)` in `mobile/src/database.js` liest jetzt Journal, Aufbewahrungszeilen und aktive Dokumentverweise **in einer exklusiven SQLite-Transaktion**. Die Abfrage berücksichtigt Referenzen und Aufbewahrungsdaten aller Haushalte, damit gemeinsam genutzte Pfade nicht übersehen werden. Es werden keine Dateien verändert. `auditCleanupInventory` in `phase3CleanupJournalAudit.mjs` verbindet diese Datenbankinventur mit den getrennt zu erhebenden Original- und Quarantäne-Dateilisten; fehlende Listen führen zum Abbruch statt zu einer leeren Inventur. Zwei Regressionstests prüfen den Adapter und die haushaltsübergreifende Referenzsperre.

**Noch offen:** echte Erfassung der Dateilisten in der Expo-App, Prüfung der Dateiinhalte/Hashes vor Quarantäne, Koordination mit konkurrierenden Dateischreibvorgängen, Absturz-Wiederanlauf und vollständige Integrationstests. Die automatische physische Löschung bleibt deaktiviert. Keine GitHub Actions oder produktiven Migrationen.

## Smartphone-Speicherprüfung mit Journal- und Quarantäneinventur

Die bestehende Schaltfläche „Speicherprüfung (nur lesen)“ in `mobile/App.js` ruft jetzt zusätzlich `readLocalCleanupAuditInventory` auf. Wenn Journalaufträge für den gewählten Haushalt existieren, prüft sie den Status von `FileSystem.documentDirectory+'receipts-quarantine/'`, liest bei vorhandenem Verzeichnis dessen Dateinamen und ruft `auditCleanupInventory` mit den Originaldateinamen aus `receipts/` auf. Die Anzeige fasst die Journalaufträge und Fälle mit manueller Prüfung zusammen.

Ein fehlendes Quarantäneverzeichnis wird ausdrücklich als **unvollständige Inventur** ausgewiesen und nicht als leere Dateiliste behandelt. Es gibt keinerlei Dateibewegung, Verzeichniserstellung oder Löschung. Das ist die erste echte App-Anbindung der schreibgeschützten Journalprüfung, aber **noch kein Smartphone-Laufzeittest**. Die Dateien werden bei dieser Prüfung nicht gehasht; eine zukünftige automatische Quarantäne braucht zusätzliche Integritätsprüfung und Konkurrenzschutz. Die 30-Tage-Löschung bleibt deaktiviert.

## Schutz vor fehlendem Originalverzeichnis und irreführender Anzeige

Die Smartphone-Speicherprüfung prüft jetzt auch, ob das Originalverzeichnis `receipts/` bei vorhandenen Bereinigungsaufträgen tatsächlich existiert und ein Verzeichnis ist. Ein fehlendes Originalverzeichnis wird nicht als leerer Dateibestand für die Journal-Wiederanlaufprüfung verwendet. Die Anzeige unterscheidet nun `manual_review`, `keep_original`/`keep_quarantine` und `complete`, statt abgeschlossene Aufträge fälschlich als „nur behalten“ zu zählen. Die Audit-Ergebnisse sind bereits über `household_id` eingeschränkt; eine zusätzliche Pfad-Präfix-Filterung unterbleibt, damit fehlerhafte Pfade weiterhin als Warnungen erscheinen.

Die App-Änderungen wurden im Branch eingecheckt, aber noch nicht auf einem Smartphone oder in einem vollständigen Expo-Testlauf ausgeführt. Es wurden keine Dateioperationen aktiviert.

## Metadatenvalidierung vor Wiederanlauf-Klassifikation

Die schreibgeschützte Journalprüfung verlangt jetzt zusätzlich eine gültige kleingeschriebene SHA-256-Prüfsumme mit genau 64 Hexadezimalzeichen und einen zum Dateisuffix passenden MIME-Typ (`.pdf` → `application/pdf`, `.jpg` → `image/jpeg`, `.png` → `image/png`). Einträge mit fehlendem/fehlerhaftem Hash oder widersprüchlichem MIME-Typ werden als `manual_review / invalid_file_metadata` ausgewiesen, selbst wenn der gespeicherte Retention-Snapshot mit dem Journal übereinstimmt. Zwei Regressionstests wurden ergänzt.

**Wichtig:** Diese Prüfung validiert nur Metadaten; sie liest und hasht keine tatsächlichen Dateibytes. Sie ist keine Freigabe für Quarantäne oder Löschung. Die neuen Tests sind noch nicht ausgeführt. Die automatische Dateilöschung bleibt deaktiviert.

## Tatsächliche SHA-256-Dateiprüfung in der Smartphone-Diagnose

Die Speicherprüfung in `mobile/App.js` liest für Journalentscheidungen `keep_original` und `keep_quarantine` nun die zugehörigen lokalen Dateibytes (aus `receipts/` beziehungsweise `receipts-quarantine/`) und prüft sie über `verifyLocalFileBytes` gegen den **im Journal gespeicherten** SHA-256-Wert und MIME-Typ. Die Prüfung verwendet `validateReceiptSize` und die vorhandene Expo-Crypto-SHA-256-Implementierung. Fehlende, beschädigte, zu große oder nicht lesbare Dateien werden in der Diagnose als „Prüfung fehlgeschlagen“ gezählt; sie werden nicht als erfolgreich bestätigt. Die Anzeige zählt erfolgreiche und fehlgeschlagene Inhaltsprüfungen getrennt.

**Sicherheitsgrenze:** Die Prüfung ist eine zeitpunktbezogene Beobachtung ohne transaktionale Sperre des Dateisystems. Sie erlaubt weder Quarantänebewegung noch Löschung und prüft keine `manual_review`- oder `complete`-Fälle. Ein erfolgreicher Hash beweist nicht, dass eine Datei später unverändert bleibt. Der Code wurde eingecheckt, aber noch nicht auf einem Smartphone ausgeführt; automatische Löschung bleibt deaktiviert.

## Erneute Prüfung nach SHA-256-Berechnung

Die Smartphone-Diagnose prüft nach dem Lesen und Hashen einer Journaldatei jetzt zusätzlich, ob die Datei weiterhin existiert und ihre Größe unverändert ist. Sie liest Journal, Retention und aktive Referenzen erneut aus SQLite, liest beide Dateilisten erneut und führt die Wiederanlaufklassifikation ein zweites Mal aus. Nur wenn der vollständige Journal-Retention-Snapshot, Journalstatus, Snapshot-Vollständigkeit und die Klassifikation unverändert geblieben sind, zählt die App die Datei als erfolgreich geprüft. Andernfalls erscheint sie unter „Prüfung fehlgeschlagen“.

Dies verkleinert das Zeitfenster für übersehene Änderungen, **schließt eine Race Condition aber nicht vollständig**: Gleich große Änderungen und Dateiaustausch nach der letzten Prüfung sind weiterhin möglich. Die Prüfung autorisiert daher ausdrücklich keine Quarantänebewegung und keine physische Löschung. Ein Expo-/Smartphone-Test ist noch ausstehend; GitHub Actions wurden nicht gestartet.

## Nachprüfung gegen gleich große Dateiveränderungen und frühe Kollisionssperre

Die schreibgeschützte Smartphone-Diagnose liest und hasht die geprüfte Datei nach dem ersten Hash- und Größenvergleich **ein zweites Mal**, um auch gleich große Änderungen während der Prüfung zu erkennen. Danach werden die SQLite- und Verzeichnisinventuren erneut verglichen. Eine Änderung **nach** der letzten Prüfung bleibt prinzipiell möglich; daraus folgt weiterhin **keine Berechtigung zum Verschieben oder Löschen**. Der Anzeigetext unterscheidet außerdem ausdrücklich einen abgeschlossenen *Journalstatus* von einer unabhängig bewiesenen physischen Löschung.

`planLocalCleanup` kontrolliert innerhalb seiner exklusiven SQLite-Transaktion jetzt auch, dass ein Pfad in der gesamten Aufbewahrungstabelle **genau einem Haushalt** zugeordnet ist. Eine haushaltsübergreifende Pfadkollision verhindert die Planung bereits vor dem Journaleintrag.

Diese Änderungen sind eingecheckt, aber weder auf einem Smartphone noch in einer vollständigen Testsuite ausgeführt. Die automatische Löschung bleibt deaktiviert.

## Kein Löschungsnachweis allein aus Journalstatus und fehlender Datei

Ein Journalstatus `purged` zusammen mit einer fehlenden Original- und Quarantänedatei ist **kein unabhängig verifizierter Nachweis einer physischen Löschung**. Die schreibgeschützte `auditCleanupJournal`-Prüfung stuft die bisherige Recovery-Entscheidung `complete` deshalb konservativ zu `manual_review / purge_not_independently_verified` herab. Die zugrunde liegende reine Recovery-Policy bleibt unverändert; erst die App-nahe Audit-Grenze verhindert eine irreführende Erfolgsmeldung. Zwei Regressionstests prüfen fehlende und weiterhin vorhandene Dateien im Zustand `purged`.

Vor einer tatsächlichen Löschfreigabe wären zusätzlich ein dauerhaftes Löschprotokoll, unabhängige Dateizustandsprüfung, Crash-Recovery-Tests und wirksame Synchronisation erforderlich. **Automatische Löschung und Quarantänebewegungen bleiben deaktiviert.** Die neuen Tests wurden noch nicht ausgeführt.

## Gemeinsame Metadatenprüfung beim Planen und Auditieren

`phase3CleanupFileMetadata.mjs` stellt die reine Funktion `hasValidCleanupFileMetadata` bereit. Sie akzeptiert ausschließlich einen 64-stelligen kleingeschriebenen SHA-256-Hexwert und passende Dateiendung/MIME-Kombinationen (PDF/JPG/PNG). Sowohl `planLocalCleanup` (innerhalb der exklusiven SQLite-Transaktion, vor dem INSERT) als auch `auditCleanupJournal` verwenden dieselbe Prüfung. Damit werden ungültige Metadaten bereits vor einem neuen Bereinigungsauftrag abgewiesen und bei alten Aufträgen konservativ als `manual_review` angezeigt.

Vier neue Node-Tests sind in `backend/phase2-check.cjs` registriert. **Tatsächlich lokal ausgeführt und bestanden:** die vier Tests der neuen reinen Hilfsfunktion, anhand einer in den lokalen Testcontainer übertragenen Kopie. **Nicht ausgeführt:** die gesamte Repository-Testsuite, SQLite-Integration und Expo-/Smartphone-Test. Es wurden keine GitHub Actions gestartet. Automatische Quarantäne und Löschung bleiben deaktiviert.

## Dateinamenvalidierung und einheitliche Inventurprüfung

Die gemeinsam genutzte Funktion `hasValidCleanupFileMetadata` prüft nun zusätzlich das **vollständige** lokale Dateinamensformat `<householdId>_<timestamp>_<random>.(pdf|jpg|png)` und weist Pfadtraversierung, Verzeichnispfade und ungültige Namensbestandteile zurück. Die schreibgeschützte Journalprüfung ermittelt fehlerhafte Dateilisten-Einträge einmal vor der Klassifikation aller Aufträge und behandelt betroffene Aufträge konservativ als `manual_review`. Ein weiterer Regressionstest deckt Pfadtraversierung und ungültige Namen ab.

**Lokal tatsächlich ausgeführt:** vier gezielte Node-Tests einer manuell übertragenen Kopie der Metadatenfunktion, alle bestanden. Das ist **kein** vollständiger Testlauf des Repository-Quellstands und kein Smartphone-Test. Automatische Quarantäne und Löschung bleiben deaktiviert.

## Korrektur und tatsächlich ausgeführter gezielter Node-Test

Bei der Prüfung der neu eingeführten Dateinamenvalidierung wurde eine doppelte Backslash-Maskierung im regulären Ausdruck entdeckt und korrigiert: Vorher wären selbst gültige Dateinamen abgelehnt worden. Der Ausdruck erkennt jetzt wieder das vorgesehene Muster `<householdId>_<timestamp>_<random>.(pdf|jpg|png)`.

**Tatsächlich lokal ausgeführt:** `node --test /tmp/phase3-check/phase3CleanupFileMetadata.test.mjs` gegen eine manuell aus dem GitHub-Quellstand übertragene Kopie der Hilfsfunktion und der fünf Tests; Ergebnis: **5 bestanden, 0 fehlgeschlagen**. Dies ist kein Test des vollständigen Repository-Checkouts, kein SQLite-Integrationstest und kein Smartphone-Test. Der reguläre Ausdruck wurde in GitHub korrigiert, die automatische Löschung bleibt deaktiviert.

## Zusätzliche Absicherung des Journalstatus `purged`

Die Audit-Grenze behandelt **jeden** `purged`-Journaleintrag konservativ als `manual_review / purge_not_independently_verified`, auch wenn ein aktiver Dokumentverweis oder eine Original-/Quarantänekopie existiert. Dadurch kann ein widersprüchlicher Löschstatus nicht mehr als `keep_original` erscheinen. Zwei zusätzliche Regressionstests decken aktive Referenzen und vorhandene Quarantänekopien ab.

**In dieser Arbeitssitzung tatsächlich ausgeführt:** `node --test /tmp/phase3-verification/phase3CleanupFileMetadata.test.mjs` mit einer manuell aus dem aktuellen GitHub-Quelltext übertragenen Kopie der Funktion und ihrer fünf Tests: **5 bestanden, 0 fehlgeschlagen**. Die beiden neuen Audit-Tests, der vollständige Offline-Runner, SQLite-Integration und Expo-Smartphone-Tests wurden **nicht** ausgeführt. Die automatische Löschung bleibt deaktiviert.

## Zusätzliche Größenkontrolle während der doppelten Smartphone-Prüfung

Nach dem zweiten Einlesen der Datei vergleicht `mobile/App.js` die tatsächliche Bytezahl mit dem ersten Leseergebnis und der ursprünglichen Dateigröße. Nach dem zweiten SHA-256-Vergleich wird der Dateistatus ein weiteres Mal gelesen; eine fehlende Datei, ein Verzeichnis statt einer Datei oder eine geänderte Größe zählt als fehlgeschlagene Prüfung. Diese Kontrollen ergänzen die bereits vorhandene erneute SQLite- und Verzeichnisinventur. **Gleich große Änderungen nach dem zweiten Hash und Race Conditions nach der letzten Statusabfrage sind weiterhin möglich.** Die Diagnose autorisiert daher weiterhin keine Quarantänebewegung und keine Löschung.

Die Änderungen sind eingecheckt, jedoch nicht auf einem Smartphone oder im vollständigen Repository-Testlauf ausgeführt.

## Konsistenzprüfung nach dem Dateihash als eigenständiger Vertrag

Die Smartphone-Diagnose verwendet nach dem zweiten SHA-256-Vergleich `isCleanupAuditStillCurrent` aus `mobile/src/phase3CleanupAuditRecheck.mjs`. Der reine, schreibgeschützte Vertrag verlangt einen eindeutigen Journaleintrag für den Dateipfad (über alle Haushalte), identischen achtteiligen Aufbewahrungs-Snapshot, unveränderten Journalstatus und Snapshot-Vollständigkeit sowie **genau eine** Wiederanlaufentscheidung mit unveränderter Aktion **und Begründung**. Fehlende, widersprüchliche oder mehrdeutige Daten ergeben `false` und damit in der App „Prüfung fehlgeschlagen“.

Fünf Regressionstests in `phase3CleanupAuditRecheck.test.mjs` sind im Offline-Runner registriert. **Diese neuen Tests wurden noch nicht ausgeführt.** Die Konsistenzprüfung ist nur eine Diagnose ohne Dateisystemsperre und keine Freigabe zum Verschieben oder Löschen. Automatische Quarantäne und Löschung bleiben deaktiviert.

## Nachtest der schreibgeschützten Hash-Nachprüfung

Die Nachprüfung fordert jetzt zusätzlich, dass die ursprüngliche Entscheidung exakt denselben Dateipfad wie der Journaleintrag betrifft und dass ihre Aktion `keep_original` oder `keep_quarantine` lautet. `manual_review`, `complete` und andere Aktionen können damit auch bei formal passenden neuen Inventurdaten nicht als erfolgreiche Dateiprüfung gezählt werden.

**Tatsächlich ausgeführt:** `node --test /tmp/phase3-current/phase3CleanupAuditRecheck.test.mjs` mit manuell übertragenen Kopien der aktuellen Prüffunktion, des Snapshot-Helfers und der sieben zugehörigen Tests: **7 bestanden, 0 fehlgeschlagen**. Das ersetzt weder den vollständigen Repository-Testlauf noch SQLite-/Expo-Integrationstests. Keine Datei wurde verschoben oder gelöscht.

## Haushaltsspezifische Nachprüfung und ausgeführte Regressionstests

Die schreibgeschützte Nachprüfung `isCleanupAuditStillCurrent` bindet die frische Inventur jetzt explizit an die positive `household_id` des zuvor geprüften Journaleintrags. Eine fehlende, ungültige oder abweichende `afterInventory.householdId` verhindert einen positiven Prüfbericht. Zwei Regressionstests decken eine fremde/fehlende Haushalts-ID und ungültige ursprüngliche IDs ab.

**Tatsächlich lokal ausgeführt:** `node --test /tmp/phase3-recheck/phase3CleanupAuditRecheck.test.mjs` mit manuell übertragenen Kopien der aktuellen Hilfsfunktion, des Snapshot-Vergleichs und aller neun Tests: **9 bestanden, 0 fehlgeschlagen**. Kein vollständiger Repository-Testlauf, kein SQLite- oder Smartphone-Test. Die Diagnose kann keine Race Conditions nach der letzten Prüfung ausschließen und autorisiert weiterhin keine Dateioperation.

## Vollständige Metadatenprüfung beim Nachlesen

Die nachgelagerte, reine `isCleanupAuditStillCurrent`-Prüfung fordert jetzt zusätzlich, dass bereits der ursprüngliche Journaleintrag einen vollständigen Snapshot (`snapshot_complete===1`) und gültige Metadaten gemäß `hasValidCleanupFileMetadata` besitzt. Damit können übereinstimmend fehlerhafte Alt- oder Testdaten nicht allein durch die Gleichheit zweier Snapshots als erfolgreich geprüft gelten. Zwei zusätzliche Tests prüfen ungültige ursprüngliche Hashes, MIME-/Pfadfehler und unvollständige Legacy-Snapshots.

**Ausführungsstatus:** Diese beiden neuen Tests und der vollständige Offline-Runner wurden in diesem Schritt noch nicht ausgeführt. Es wurden keine Dateien verschoben oder gelöscht; die Smartphone-Diagnose bleibt schreibgeschützt.

## Nachprüfung: begründete Entscheidung und zwölf lokale Regressionstests

`isCleanupAuditStillCurrent` weist jetzt eine fehlende, nicht-stringförmige oder leere ursprüngliche Wiederanlaufbegründung zurück. Damit genügt es nicht mehr, dass zwei unvollständige Entscheidungen denselben leeren Wert aufweisen. Ein neuer Regressionstest deckt `undefined`, `null` und `''` ab.

**Tatsächlich ausgeführt:** `node --test /tmp/phase3-check-live/phase3CleanupAuditRecheck.test.mjs` auf einer manuell aus dem aktuellen GitHub-Code übertragenen Kopie der Nachprüfung, der Metadaten- und Snapshot-Helfer sowie der zwölf Tests: **12 bestanden, 0 fehlgeschlagen**. Dies ist ausdrücklich kein vollständiger Repository-, SQLite- oder Smartphone-Test. Automatische Löschung und Quarantänebewegungen bleiben deaktiviert.

## Haushaltspräfix auch nach dem Hash prüfen

Die schreibgeschützte Nachprüfung verlangt jetzt, dass der Dateiname mit der **vollständigen** Haushalts-ID plus Unterstrich beginnt, nicht nur dass Inventur und Journaleintrag dieselbe ID behaupten. Damit können etwa `2_1000_abcdef.pdf` oder `10_1000_abcdef.pdf` nicht für Haushalt `1` als erfolgreich geprüft gelten. Zwei neue Regressionstests decken fremde Präfixe und Teilpräfix-Kollisionen ab.

**Ausführungsstatus:** Die neuen Tests sind eingecheckt, aber in diesem Schritt nicht ausgeführt. Die letzte tatsächlich ausgeführte gezielte Nachprüfungsgruppe umfasste zwölf bestandene Tests vor dieser Änderung. Der vollständige Repository-Testlauf, SQLite-Integration und Smartphone-Test stehen weiterhin aus. Automatische Quarantänebewegungen und Löschung bleiben deaktiviert.

## Zusammenhängender schreibgeschützter Integrationsvertrag

`mobile/src/phase3CleanupAuditIntegration.test.mjs` verbindet `auditCleanupInventory` mit `isCleanupAuditStillCurrent` und prüft sieben realitätsnahe Zustandsübergänge zwischen der ersten Inventur und der Nachprüfung: unverändertes Original, Quarantänekopie, verschwundene Datei, neuer aktiver Dokumentverweis, doppelter haushaltsübergreifender Journaleintrag, behaupteter Löschstatus und fremder Haushaltspräfix. Der Test ist in `backend/phase2-check.cjs` registriert.

**Wichtig:** Dies ist ein Integrationstest der **reinen Entscheidungsfunktionen mit simulierten Inventuren**, noch kein echter SQLite-/Expo-Dateisystem-Integrationstest. Der neue Test wurde in diesem Schritt **nicht ausgeführt**. Es wurden weder produktive Daten geändert noch Dateien verschoben oder gelöscht.

## Tatsächlich ausgeführter zusammenhängender Entscheidungsintegrationstest

Der in `mobile/src/phase3CleanupAuditIntegration.test.mjs` eingecheckte Test wurde mit **Node.js v22.16.0** lokal ausgeführt: `node --test /tmp/haushalt-integration/phase3CleanupAuditIntegration.test.mjs`. Ergebnis: **7 Tests bestanden, 0 fehlgeschlagen**. Die Ausführung erfolgte auf manuell aus dem aktuellen GitHub-Code übertragenen Kopien der Testdatei und ihrer fünf reinen Modulabhängigkeiten; keine GitHub Actions wurden gestartet.

Abgedeckt: unverändertes Original, Quarantänekopie, zwischen Inventuren verschwundene Datei, neue aktive Referenz, haushaltsübergreifender Journalpfad, behaupteter Löschstatus und fremder Haushaltspräfix. **Grenze:** simulierte Inventuren; weder echter SQLite-Zugriff noch Expo-Dateisystem oder Gerätetest. Die Lösch- und Quarantänefunktionen bleiben deaktiviert.

## Erste reale SQL-Fixture für die schreibgeschützte Bereinigungsprüfung

`mobile/src/phase3CleanupSqliteFixture.test.mjs` baut mittels `node:sqlite` (Node.js 22) eine echte temporäre SQLite-Datenbank im Arbeitsspeicher mit Journal-, Aufbewahrungs- und Dokumenttabelle auf. Die Testfälle lesen tatsächliche SQL-Abfrageergebnisse und führen diese durch die produktiven reinen Funktionen `auditCleanupInventory` und `isCleanupAuditStillCurrent`. Fünf Szenarien: unveränderter Originalzustand, neuer aktiver Dokumentverweis, geänderter Aufbewahrungsdatensatz, haushaltsübergreifender Journalpfad und `purged`-Status. Der Test ist im Offline-Runner registriert.

**Status:** Diese fünf neuen Tests wurden in diesem Schritt noch nicht ausgeführt. Es handelt sich um eine SQLite-Fixture für die Entscheidungsfunktionen, **nicht** um einen direkten Test der Expo-SQLite-Funktionen `readLocalCleanupAuditInventory` oder `planLocalCleanup`. Der vollständige Repository-Testlauf und ein Smartphone-Test stehen aus. Automatische Löschung und Quarantänebewegungen bleiben deaktiviert.

## Ausführung der SQLite-Fixture

Die fünf Szenarien der `phase3CleanupSqliteFixture.test.mjs` wurden am 21. November 2026 mit **Node.js v22.16.0** und `node --test /tmp/haushalt-sqlite/phase3CleanupSqliteFixture.test.mjs` lokal ausgeführt. **Ergebnis: 5 bestanden, 0 fehlgeschlagen** (TAP). `node:sqlite` meldete dabei lediglich den Hinweis, dass die Schnittstelle in Node 22 experimentell ist. Ausgeführt wurden manuell übertragene Kopien der GitHub-Testdatei und ihrer reinen Modulabhängigkeiten, keine GitHub Actions.

Die fünf tatsächlich geprüften Szenarien: unveränderte Originaldatei, neue aktive Dokumentreferenz, veränderte Aufbewahrungsmetadaten, haushaltsübergreifender Journalpfad und behaupteter `purged`-Status. Der Test verwendet eine echte SQLite-In-Memory-Datenbank, jedoch **nicht** die produktiven Expo-SQLite-Zugriffsfunktionen und kein Smartphone-Dateisystem. Keine Datei wurde verschoben oder gelöscht.

## Produktions-SQL und SQLite-Test verwenden dieselben Abfragen

Die drei schreibgeschützten SQL-Abfragen für Journal, Aufbewahrungsdaten und aktive Dokumentverweise sind in `mobile/src/phase3CleanupAuditQueries.mjs` zentralisiert. Sowohl `readLocalCleanupAuditInventory` in `mobile/src/database.js` als auch die In-Memory-SQLite-Fixture importieren `CLEANUP_AUDIT_SELECT`. Dadurch kann die Fixture nicht mehr versehentlich mit einer abweichenden `SELECT *`-Abfrage erfolgreich sein, während Expo SQLite andere Spalten liest.

**Status:** Die Änderung wurde eingecheckt, die fünf SQLite-Tests wurden nach dieser Umstellung **noch nicht erneut ausgeführt**. Die frühere Ausführung mit fünf bestandenen Tests bezog sich auf die vorherige SQL-Fixture. Die Expo-SQLite-Transaktionsimplementierung und ein Smartphone-Test bleiben offen. Keine Löschung oder Quarantänebewegung aktiviert.

## Gemeinsame Produktionsabfragen erneut getestet; SQL-Sicherheitsfälle erweitert

Nach der Umstellung der SQLite-Fixture auf die exakt gleichen `CLEANUP_AUDIT_SELECT`-Abfragen wie die Expo-App wurden die ursprünglichen fünf Fälle lokal mit Node.js v22.16.0 erneut ausgeführt: **5 bestanden, 0 fehlgeschlagen**. Danach wurden zwei echte SQLite-Fälle ergänzt: ein unvollständiger Legacy-Journalsnapshot (`snapshot_complete=0`) und ein zweiter Aufbewahrungseintrag desselben Pfads für einen fremden Haushalt. Der erweiterte Testlauf `node --test /tmp/haushalt-sqlite/phase3CleanupSqliteFixture.test.mjs` ergab **7 bestanden, 0 fehlgeschlagen**.

Ausführung auf lokal übertragenen Kopien der GitHub-Module mit einer SQLite-In-Memory-Datenbank. **Kein** vollständiger Repo-Test, keine produktive Expo-SQLite-Transaktion, kein Smartphone-Test und keine GitHub Actions. Physische Löschung und Quarantänebewegungen bleiben deaktiviert.

## SQLite-Fixture: Lesefreiheit und nachträgliche Konflikte

Drei weitere Tests in `phase3CleanupSqliteFixture.test.mjs` kontrollieren, dass die drei Inventur-`SELECT`-Abfragen keine Datenbankänderung auslösen (`total_changes()` und identische wiederholte Ergebnisse), dass ein nachträglich geänderter Journal-Hash die Nachprüfung ungültig macht und dass ein aktiver Dokumentverweis aus einem anderen Haushalt den bisherigen Bereinigungsentscheid entwertet.

**Ausführungsstatus:** Die SQLite-Fixture enthält jetzt zehn Fälle. Die sieben vorherigen Fälle wurden zuletzt tatsächlich bestanden; die drei neuen Fälle wurden noch **nicht ausgeführt**. Die `total_changes()`-Kontrolle gilt ausschließlich für die SELECT-Abfragen in der Node-Fixture und beweist **nicht**, dass Expo-SQLite-Schemainitialisierung keine DDL ausführt. Smartphone-Test, Expo-SQLite-Integration und automatisches Löschen bleiben weiterhin ausstehend beziehungsweise deaktiviert.

## Ausgeführte zehn SQLite-Fixture-Tests

Am 21. November 2026 wurde die erweiterte `phase3CleanupSqliteFixture.test.mjs` lokal mit Node.js **v22.16.0** und `node --test /tmp/haushalt-sqlite/phase3CleanupSqliteFixture.test.mjs` ausgeführt: **10 Tests bestanden, 0 fehlgeschlagen**. Die drei neu hinzugekommenen Fälle (unverändernde SELECT-Abfragen, nachträglich geänderter Journal-Hash, fremder aktiver Dokumentverweis) wurden ebenfalls bestanden. Node meldete nur die Experimentalwarnung für `node:sqlite`.

**Testumfang:** lokal übertragene Modulkopien, SQLite-In-Memory-Fixture und die gemeinsamen Produktions-SELECT-Abfragen; keine Expo-SQLite-Transaktionsausführung, kein Dateisystem-/Smartphone-Test, keine GitHub Actions. Der positive Test darf keine automatische physische Löschung oder Quarantänebewegung aktivieren.

## Journaleintrag-Identität nach der Dateiprüfung

`isCleanupAuditStillCurrent` verlangt jetzt eine positive sichere Integer-`id` im ursprünglichen Journaleintrag und dieselbe `id` in der nachträglichen Inventur. Dadurch reicht es nicht, dass ein während des Hashens ausgetauschter Journaleintrag denselben Pfad, dieselben Metadaten, denselben Zustand und dieselbe Begründung hat. Die direkten und zusammengesetzten Test-Fixtures enthalten nun die tatsächlich von SQLite gelesene `id`; drei neue Regressionstests decken ungültige IDs und Austausch mit unveränderten Metadaten ab, einschließlich einer SQL-Änderung der Primärschlüssel-ID in der In-Memory-Fixture.

**Status:** Die neuen Tests wurden in diesem Schritt **noch nicht ausgeführt**. Die letzte tatsächlich ausgeführte SQLite-Testgruppe umfasste zehn bestandene Fälle vor dieser Änderung. Es wurden keine GitHub Actions gestartet und keine Dateien verschoben oder gelöscht; Expo-SQLite und Smartphone bleiben ungetestet.

## Gemeinsamer Offline-Testlauf nach Bindung an Journal-ID

Am 21. November 2026 wurden die drei Testgruppen `phase3CleanupSqliteFixture.test.mjs`, `phase3CleanupAuditIntegration.test.mjs` und `phase3CleanupAuditRecheck.test.mjs` gemeinsam mit **Node.js v22.16.0** ausgeführt: **32 Tests bestanden, 0 fehlgeschlagen**. Kommando: `node --test /tmp/haushalt-sqlite/phase3CleanupSqliteFixture.test.mjs /tmp/haushalt-integration/phase3CleanupAuditIntegration.test.mjs /tmp/phase3-check-live/phase3CleanupAuditRecheck.test.mjs`.

Die Ausführung verwendete lokal vorhandene Modulkopien, die für die neu eingecheckte `id`-Bindung und die drei neuen Regressionstests mit dem GitHub-Stand abgeglichen wurden. Dies ist **kein vollständiger Checkout oder Repository-Test**; die Expo-SQLite-Zugriffsfunktionen und das Smartphone-Dateisystem wurden nicht ausgeführt. Der Test gibt keinerlei Freigabe für physische Löschung oder Quarantänebewegungen.

## Erstellungszeitpunkt als zusätzliches Journal-Konsistenzmerkmal

Die schreibgeschützte Nachprüfung `isCleanupAuditStillCurrent` vergleicht jetzt neben Journal-ID, Zustand und Snapshot auch `created_at` des ursprünglichen und nachträglich gelesenen Journaleintrags. Damit fällt eine Änderung des Erstellungszeitpunkts zwischen den beiden Inventuren auf. Zwei neue Tests decken den Unterschied mit einer direkten Fixture und einer tatsächlichen SQLite-`UPDATE`-Anweisung ab.

**Status:** Diese beiden neuen Tests wurden in diesem Schritt noch nicht ausgeführt. Der letzte tatsächlich berichtete kombinierte Offline-Lauf umfasste 32 bestandene Tests vor dieser Änderung. Expo-SQLite und Smartphone sind weiterhin offen; Löschung und Quarantänebewegungen bleiben deaktiviert.

## Zeitstempel: auch fehlende Ursprungswerte ablehnen

Die Journal-Nachprüfung fordert nun einen ursprünglichen `created_at`-Wert im SQLite-Zeitstempelformat `YYYY-MM-DD HH:MM:SS`. Ein identisch fehlender Wert auf beiden Seiten darf nicht mehr als erfolgreiche Konsistenzprüfung gelten. Die reinen Test-Fixtures enthalten einen realistischen Zeitstempel; die Node-SQLite-Fixture verwendet nun `created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP` entsprechend der produktiven Journaldefinition. Ein zusätzlicher Regressionstest prüft `undefined`, `null`, Leerstring und ungültige Zeichenfolge.

**Status:** Die nach dieser Änderung angepassten Tests wurden in diesem Schritt noch nicht ausgeführt. Die zuletzt bestätigten 32 bestandenen Tests beziehen sich auf einen älteren Code-Stand. Expo-SQLite und Smartphone sind noch offen; automatische Löschung und Quarantänebewegungen bleiben deaktiviert.

## Lokaler Regressionstest nach Zeitstempel- und Dateiinventuränderungen

Am 21. November 2026 wurden die drei Node-Testgruppen erneut gemeinsam ausgeführt: `phase3CleanupSqliteFixture.test.mjs`, `phase3CleanupAuditIntegration.test.mjs` und `phase3CleanupAuditRecheck.test.mjs`. Nach dem Abgleich der lokal vorhandenen kompakten Prüffunktionskopien mit der aktuellen GitHub-Zeitstempelprüfung ergab `node --test` **38 bestanden, 0 fehlgeschlagen** (Node.js v22.16.0). Der erste Versuch mit veralteten lokalen Modulkopien ergab drei Fehlschläge; diese waren auf fehlende `created_at`-Prüfungen in den Kopien zurückzuführen, nicht auf den eingecheckten Code.

Die drei neuen SQLite-Fälle prüfen das Entfernen des Journaleintrags während der Nachprüfung, doppelte Originaldateinamen und eine zusätzliche Quarantänekopie neben dem Original. Die Tests laufen mit lokal abgeglichenen Modulkopien und SQLite-In-Memory; **kein vollständiger Checkout, keine Expo-SQLite-Ausführung und kein Smartphone-Test**. Keine Dateibewegung oder automatische Löschung.

## Gemeinsamer asynchroner Inventurleser für Expo und SQLite-Fixture

Die Produktionsfunktion `readLocalCleanupAuditInventory` delegiert die drei `SELECT`-Aufrufe innerhalb ihrer exklusiven Expo-SQLite-Transaktion jetzt an `readCleanupAuditRows(tx,householdId)` in `mobile/src/phase3CleanupAuditRead.mjs`. Dieser Helfer verwendet die gemeinsamen `CLEANUP_AUDIT_SELECT`-Abfragen, validiert Haushalts-ID, Transaktionsschnittstelle und Array-Ergebnisse und liefert das schreibgeschützte Inventurformat. Schemainitialisierung und Transaktionslebensdauer bleiben unverändert im Produktionscode.

Zwei zusätzliche Node-SQLite-Fixture-Tests prüfen die **asynchrone Expo-kompatible `getAllAsync`-Schnittstelle** mit echten SQLite-Zeilen, korrekter Abfragereihenfolge sowie fehlenden oder ungültigen Rückgabewerten. **Diese beiden neuen Tests wurden noch nicht ausgeführt.** Dies ist keine echte Expo-SQLite-Transaktion und kein Smartphone-Test; physische Löschung bleibt deaktiviert.

## Asynchroner SQLite-Inventurleser lokal ausgeführt

Am 21. November 2026 wurde der aus GitHub übertragene Produktionshelfer `readCleanupAuditRows` mit den gemeinsamen SQL-Abfragen lokal unter Node.js v22.16.0 geprüft. Ein isolierter Testadapter verbindet `getAllAsync` mit einer echten `node:sqlite`-In-Memory-Datenbank. Der erste Versuch scheiterte an fehlenden `id`-Spalten in zwei **lokalen Testtabellen**; nach Angleichung an das Produktionsschema bestanden **3/3 isolierte Tests**: vollständiger asynchroner Leseweg, Ablehnung ungültiger Rückgaben und Weitergabe eines Fehlers beim zweiten `SELECT` ohne Teilerfolg. Der zusätzliche Fehlerfall wurde auch in die Repository-SQLite-Fixture eingecheckt.

**Wichtig:** Die drei lokal ausgeführten Tests sind eine verkleinerte Adapter-Fixture und **nicht** der komplette neu eingecheckte Repository-Testlauf. Die tatsächliche Expo-SQLite-Laufzeit, das Smartphone-Dateisystem und automatische Löschungen wurden nicht getestet beziehungsweise bleiben deaktiviert.

## Asynchrone Inventur: Abbruch unmittelbar nach ungültigem SELECT-Ergebnis

`readCleanupAuditRows` prüft nun **jedes** `getAllAsync`-Ergebnis unmittelbar auf ein Array. Liefert die Journalabfrage einen ungültigen Wert, werden weder Aufbewahrung noch Dokumente gelesen; bei ungültiger Aufbewahrung werden keine Dokumente mehr gelesen. Ein Fehlertext benennt die jeweilige Stufe. Drei neue Tests in der SQLite-Fixture prüfen jeweils die Anzahl und Reihenfolge der Aufrufe.

Eine separate lokale Node-Fixture des abgeglichenen Lesehelfers wurde mit vier Fällen ausgeführt: **4 bestanden, 0 fehlgeschlagen** (drei Abbruchstufen und gültige leere Inventur). Die drei **neu eingecheckten Repository-Tests selbst wurden noch nicht im vollständigen Projekt ausgeführt**. Der isolierte Lauf verwendet einen einfachen asynchronen Adapter und keine Expo-SQLite-Laufzeit. Automatische Löschung bleibt deaktiviert.

## SQLite-Schreibsperre und fehlende Tabellen in der asynchronen Fixture

Zwei neue Tests in `phase3CleanupSqliteFixture.test.mjs` prüfen, dass der produktive asynchrone Inventurleser bei aktivem SQLite-`PRAGMA query_only=ON` die Journal-, Aufbewahrungs- und Dokumentzeilen lesen kann, dabei `total_changes()` unverändert lässt und ein `DELETE` vom SQLite-Treiber abgelehnt wird. Ein zweiter Test entfernt in der In-Memory-Fixture die Aufbewahrungstabelle und erwartet die Weitergabe des SQL-Fehlers statt einer unvollständigen Inventur.

**Ausführungsstatus:** Das SQLite-`query_only`-Verhalten wurde mit Node.js v22.16.0 in einem isolierten Smoke-Test bestätigt (SELECT erfolgreich, DELETE mit `attempt to write a readonly database` abgelehnt). Die beiden neu eingecheckten Repository-Testfälle wurden **noch nicht** als Teil der vollständigen Fixture ausgeführt. `query_only` ist hier ausschließlich eine Test-Einstellung; es wird **nicht** für die produktive Expo-Datenbank gesetzt, die weiterhin normale Schreibfunktionen benötigt. Automatische Löschung bleibt deaktiviert.

## Eigenständige asynchrone SQLite-Testsuite im lokalen Prüflauf

Die neue Datei `mobile/src/phase3CleanupAuditRead.test.mjs` testet die **produktive** Hilfsfunktion `readCleanupAuditRows` und die gemeinsamen SELECT-Abfragen separat von der umfangreichen Bereinigungs-Fixture. Fünf Fälle decken SQLite-`query_only`, Abbruch nach jedem ungültigen SELECT-Ergebnis und ungültige Eingaben ab. `backend/phase2-check.cjs` führt diese Suite künftig im regulären lokalen Node-Testlauf mit aus.

Am 21. November 2026 wurde die Suite auf lokal übertragenen, mit dem GitHub-Inhalt abgeglichenen Dateien unter **Node.js v22.16.0** mit `node --test /tmp/haushalt-readcheck/phase3CleanupAuditRead.test.mjs` ausgeführt: **5 bestanden, 0 fehlgeschlagen**. Der vollständige Repository-Testlauf wurde dabei nicht ausgeführt. Dies ist kein echter Expo-SQLite- oder Smartphone-Test. Automatische Löschung bleibt deaktiviert.

## Ungültige SQLite-Zeilen vor der Audit-Klassifikation abweisen

`readCleanupAuditRows` verlangt nun nicht nur Array-Ergebnisse für Journal, Aufbewahrung und Dokumente, sondern auch gültige Zeilenobjekte mit positiver sicherer Integer-`household_id` und nicht leerem String-`relative_path`. Erst nach diesen Prüfungen erhält das Inventur-Objekt `read_only:true`. Fremde Haushalts-IDs bleiben ausdrücklich erhalten, um Kollisionen weiterhin zu erkennen. Die eigenständige Lesertestsuite enthält zwei zusätzliche Fälle: ungültige Zeilen in jeder der drei Tabellen und unveränderte haushaltsübergreifende Belege.

**Status:** Die zwei neuen Tests wurden in diesem Schritt noch nicht ausgeführt; die zuletzt ausgeführten fünf Tests der eigenständigen Suite beziehen sich auf den vorherigen Stand. Es wurden keine GitHub Actions gestartet. Expo-SQLite, vollständiger Repository-Testlauf und Smartphone bleiben offen; automatische Löschung bleibt deaktiviert.

## Lokaler Regressionstest: 45 bestanden (21. November 2026)

Die zuletzt hinzugefügten zwei Zeilenvalidierungsfälle wurden mit den fünf bestehenden Tests der eigenständigen `phase3CleanupAuditRead.test.mjs` lokal unter Node.js v22.16.0 ausgeführt: **7/7 bestanden**. Zusätzlich wurden diese sieben Tests zusammen mit den drei älteren, lokal vorliegenden Audit-/Recheck-/SQLite-Fixture-Suiten ausgeführt: **45/45 bestanden, 0 fehlgeschlagen**.

Ausgeführt:
`node --test /tmp/haushalt-sqlite/phase3CleanupSqliteFixture.test.mjs /tmp/haushalt-integration/phase3CleanupAuditIntegration.test.mjs /tmp/phase3-check-live/phase3CleanupAuditRecheck.test.mjs /tmp/haushalt-readcheck/phase3CleanupAuditRead.test.mjs`

**Grenze:** Die vier lokalen Testdateien sind teilweise manuell synchronisierte Arbeitskopien. Die ältere SQLite-Fixture enthält daher **nicht** alle inzwischen in GitHub eingecheckten neuen Async-Reader-Fälle. Diese 45 Tests sind **kein vollständiger Testlauf des aktuellen Repository-Stands**, keine GitHub Actions und keine Expo-/Smartphone-Validierung. Es wurde keine Datei automatisch gelöscht.

## SQLite-Zeilenprüfung jetzt vor jeder Folgeabfrage

Die asynchrone Produktionsfunktion `readCleanupAuditRows` verwendet `checkedRows` unmittelbar nach **jedem** SELECT. Fehlerhafte Journalzeilen verhindern somit das Lesen von Aufbewahrung und Dokumenten; fehlerhafte Aufbewahrungszeilen verhindern das Lesen der Dokumente. Die separate Testsuite enthält zwei zusätzliche Abbruchtests.

Ein **isolierter** lokaler Node-Test mit einer abgeglichenen Kopie des geänderten Lesehelfers prüfte die beiden neuen Abbruchfälle und den gültigen Dreifach-Leseweg: **3/3 bestanden, 0 fehlgeschlagen**. Für diesen isolierten Test wurden vereinfachte SELECT-Konstanten und ein Mock-Adapter verwendet; er ist ausdrücklich **kein vollständiger Lauf der eingecheckten Testdateien**. GitHub Actions, Expo-SQLite und Smartphone wurden nicht ausgeführt; automatische Löschung bleibt deaktiviert.

## Lokaler Regressionstest: 47 bestanden (21. November 2026)

Nach Synchronisierung der lokalen Kopie von `phase3CleanupAuditRead.mjs` mit der unmittelbaren Zeilenprüfung wurden auch die zwei zuletzt eingecheckten Abbruchtests in der lokalen Lesertestsuite ergänzt und ausgeführt. Gemeinsam mit den drei vorhandenen lokalen Audit-/SQLite-Testsuiten meldete Node.js v22.16.0: **47 Tests, 47 bestanden, 0 fehlgeschlagen**.

Befehl:
`node --test /tmp/haushalt-readcheck/phase3CleanupAuditRead.test.mjs /tmp/haushalt-sqlite/phase3CleanupSqliteFixture.test.mjs /tmp/haushalt-integration/phase3CleanupAuditIntegration.test.mjs /tmp/phase3-check-live/phase3CleanupAuditRecheck.test.mjs`

**Einschränkung:** Die älteren drei Testsuiten sind teilweise manuell synchronisierte lokale Arbeitskopien; der komplette Repository-Testlauf `backend/phase2-check.cjs` wurde nicht ausgeführt. Die vollständige aktuelle GitHub-SQLite-Fixture enthält zusätzliche Fälle, die nicht alle in dieser lokalen Kopie enthalten sind. Keine GitHub Actions, kein Smartphone-Test, keine automatische Löschung.

## Async-SQLite-Leseweg bis zur tatsächlichen Auditentscheidung verbunden

Zwei neue Tests in `mobile/src/phase3CleanupSqliteFixture.test.mjs` rufen `readCleanupAuditRows` über einen asynchronen `getAllAsync`-Adapter mit **echten SQLite-Datensätzen** auf und übergeben das Ergebnis anschließend direkt an `auditCleanupInventory`. Der erste Fall erwartet für einen unveränderten geplanten Vorgang `keep_original/move_not_started` und unverändertes `total_changes()`; der zweite prüft einen aktiven Dokumentverweis eines **anderen Haushalts** und erwartet `keep_original/active_reference`. Damit wird die Verbindung von Produktionsleser und Auditlogik geprüft, nicht nur der SQL-Text.

**Ausführungsstatus:** Beide neuen Repository-Tests sind eingecheckt, aber noch nicht ausgeführt. Der zuvor dokumentierte lokale 47/47-Testlauf bezieht sich auf ältere, teilweise manuell synchronisierte Testdateien. Ein vollständiger Lauf des aktuellen Repository-Stands sowie Expo-/Smartphone-Tests bleiben offen. Keine GitHub Actions, kein Merge, keine automatische Löschung.

## Lokaler Regressionstest: 50 bestanden (21. November 2026)

Die beiden asynchronen SQLite-zu-Audit-Integrationstests wurden in die lokale Fixture übernommen und zusammen mit den drei weiteren lokalen Testsuiten ausgeführt: zunächst **49/49 bestanden**. Danach wurde ein weiterer Repository-Test eingecheckt und lokal ausgeführt: Er liest das Audit-Inventar zweimal über `readCleanupAuditRows`, ändert dazwischen den Aufbewahrungseintrag und verlangt, dass `auditCleanupInventory` den Grund `changed_retention` meldet und `isCleanupAuditStillCurrent` den früheren Entscheid ablehnt. Der erneute Lauf ergab **50/50 bestanden, 0 Fehler** (Node.js v22.16.0).

Befehl:
`node --test /tmp/haushalt-sqlite/phase3CleanupSqliteFixture.test.mjs /tmp/haushalt-readcheck/phase3CleanupAuditRead.test.mjs /tmp/haushalt-integration/phase3CleanupAuditIntegration.test.mjs /tmp/phase3-check-live/phase3CleanupAuditRecheck.test.mjs`

**Grenzen:** Die lokalen Testsuiten sind weiterhin teils manuell synchronisierte Kopien; die vollständige aktuelle GitHub-Fixture und der Projekt-Testläufer wurden nicht vollständig ausgeführt. Kein Expo-SQLite-Gerätetest, keine GitHub Actions, kein Merge und keine automatische Löschung.

## Async-SQLite-Reread: Identitätswechsel und Haushaltskollision

Zwei weitere Tests in `phase3CleanupSqliteFixture.test.mjs` prüfen die vollständige Kette `readCleanupAuditRows → auditCleanupInventory → isCleanupAuditStillCurrent` bei konkurrierenden Datenbankänderungen. (1) Die Journal-`id` wird zwischen zwei Lesevorgängen ersetzt; selbst bei identischer `keep_original`-Entscheidung muss der Recheck `false` liefern. (2) Ein zweiter Journaleintrag aus einem anderen Haushalt mit demselben Pfad erscheint; die neue Entscheidung muss `duplicate_journal` sein und der Recheck ebenfalls `false`.

**Ausführungsstatus:** Diese beiden neu eingecheckten Tests wurden noch nicht ausgeführt. Der letzte lokal dokumentierte Lauf mit **50/50** Tests liegt vor diesen Ergänzungen und verwendet teilweise manuell synchronisierte Arbeitskopien. Der vollständige Projekt-Testlauf und der Smartphone-Test bleiben offen; keine GitHub Actions, kein Merge und keine automatische Löschung.

## Lokaler Regressionstest: 52 bestanden (21. November 2026)

Die beiden zuvor eingecheckten Async-SQLite-Reread-Tests für **ersetzte Journal-ID** und **neu hinzugefügten haushaltsübergreifenden Journal-Duplikatpfad** wurden in die lokale SQLite-Fixture übertragen und gemeinsam mit den drei weiteren lokalen Testsuiten ausgeführt: **52/52 bestanden, 0 fehlgeschlagen** (Node.js v22.16.0).

Befehl:
`node --test /tmp/haushalt-sqlite/phase3CleanupSqliteFixture.test.mjs /tmp/haushalt-readcheck/phase3CleanupAuditRead.test.mjs /tmp/haushalt-integration/phase3CleanupAuditIntegration.test.mjs /tmp/phase3-check-live/phase3CleanupAuditRecheck.test.mjs`

**Grenze:** Diese vier Testsuiten enthalten teils manuell synchronisierte Arbeitskopien. Der vollständige aktuelle Repository-Testlauf mit `backend/phase2-check.cjs` und die aktuelle vollständige GitHub-SQLite-Fixture wurden noch nicht ausgeführt. Expo-/Smartphone-Test, Merge und automatische Löschung bleiben ausstehend beziehungsweise deaktiviert. Keine GitHub Actions gestartet.

## Projekt-Testläufer: Freigabestatus eindeutig (21. November 2026)

Der Offline-Testläufer `backend/phase2-check.cjs` bezeichnet seinen Abschluss jetzt als **lokalen Projektcheck (Phase 2–4)** und unterscheidet einen erfolgreichen Node-Testlauf ausdrücklich von ausstehenden Geräte-/Sicherheitstests und produktiver Freigabe. Der zuvor eingeführte Befehl `npm run test:all` im Verzeichnis `mobile/` bleibt unverändert.

Die vier vorhandenen lokalen Audit-/SQLite-Testsuiten wurden erneut mit `node --test` ausgeführt: **52/52 bestanden**. Es handelt sich weiterhin um teilweise manuell synchronisierte Arbeitskopien, **nicht** um einen vollständigen Testlauf des aktuellen Repository-Checkouts. Die neue Abschlussmeldung des Projekt-Testläufers selbst wurde noch nicht über `npm run test:all` ausgeführt. Keine GitHub Actions, kein Merge, keine automatische Löschung.

## Smartphone-Diagnose: ungültiger Originalordner (21. November 2026)

In `mobile/App.js` prüft die schreibgeschützte Speicherdiagnose jetzt vor `FileSystem.readDirectoryAsync(folder)`, ob `FileSystem.getInfoAsync(folder)` tatsächlich ein **Verzeichnis** meldet. Ein existierender Nicht-Ordner-Pfad löst dadurch nicht mehr schon beim ersten Verzeichnislesen einen Fehler aus; die spätere Prüfung kann den Zustand als `Originalverzeichnis fehlt – manuelle Prüfung nötig` behandeln. Keine Dateien werden angefasst oder gelöscht.

**Teststatus:** Diese konkrete Expo-Dateisystem-Änderung ist eingecheckt, aber noch nicht auf einem Smartphone ausgeführt. Die bisherigen lokalen Node-Tests ersetzen keine Expo-Geräteprüfung. GitHub Actions, Merge und automatische Löschung bleiben deaktiviert.

## Originalordner-Warnung auch ohne Journalaufträge (21. November 2026)

Die schreibgeschützte Speicherdiagnose in `mobile/App.js` kennzeichnet nun explizit **fehlenden Originalordner** beziehungsweise **Originalpfad ist kein Ordner** direkt in der angezeigten Bestandsübersicht. Das gilt auch, wenn kein lokaler Bereinigungsauftrag existiert. Der aus Sicherheitsgründen verwendete leere `filenames`-Array darf nicht als Beweis für einen tatsächlich leeren Ordner erscheinen. Die übrigen Bestandszahlen bleiben Diagnosewerte, keine Freigabe für Löschung.

**Status:** Änderung eingecheckt, aber noch nicht mit Expo auf einem Smartphone geprüft. Kein GitHub-Actions-Lauf, kein Merge, keine automatische Löschung.

## Fehlender Originalordner sperrt auch die 30-Tage-Anzeige

Die read-only Speicherprüfung meldet bei fehlendem oder nicht als Verzeichnis lesbarem Originalpfad nicht mehr eine scheinbar belastbare Zahl unter `30-Tage-Frist erreicht (nur Vorschau)`, sondern `nicht prüfbar (Originalordner unzugänglich)`. Hintergrund: Die Dateinamenliste wird in diesem Fehlerfall vorsichtshalber leer gesetzt, darf aber keine Aussage über tatsächlich vorhandene Dateien oder eine mögliche Löschfreigabe begründen. Die Änderung betrifft nur die Smartphone-Diagnose, nicht die Aufbewahrungsberechnung oder Dateiverwaltung.

**Status:** Eingecheckt, nicht auf einem Smartphone ausgeführt. Vollständiger aktueller Repository-Testlauf weiterhin offen; automatische Löschung deaktiviert, keine GitHub Actions, kein Merge.

## Speicherordner-Zustand als getestete Diagnosefunktion

`mobile/src/phase3StorageDirectoryStatus.mjs` kapselt die schreibgeschützte Auswertung des Originalordners. Nur `exists===true` **und** `isDirectory===true` erlauben die Darstellung numerischer Dateizahlen; fehlende oder unvollständige Metadaten führen zur Warnung `nicht prüfbar`. `mobile/App.js` verwendet die Funktion jetzt sowohl für die Dateianzahl als auch für die 30-Tage-Vorschau, statt bei einem unzugänglichen Ordner eine scheinbar bestätigte Null anzuzeigen.

Die neue Testsuite `phase3StorageDirectoryStatus.test.mjs` deckt vier Fälle ab und wurde lokal mit Node.js ausgeführt: **4/4 bestanden**. Sie ist in `npm run test:cleanup` und im Offline-Gesamttest `backend/phase2-check.cjs` registriert. **Nicht ausgeführt:** vollständiger aktueller Repository-Testlauf, Expo-/Smartphone-Test. Keine GitHub Actions, kein Merge, keine automatische Löschung.

## Dateibestandsabhängige Zähler bei unzugänglichem Originalordner

`mobile/App.js` stellt nun auch die Zahlen `Ohne Datenbankeintrag` und `Referenz ohne Datei` bei fehlendem oder ungültigem Originalordner als `nicht prüfbar` dar. Beide Kennzahlen hängen von einer vollständigen Original-Dateiliste ab; eine leere Ersatzliste darf weder einen tatsächlichen Fehlbestand noch einen verwaisten Dateibestand behaupten. Bereits geschützt waren `Dateien` und `30-Tage-Frist erreicht`.

Die vier Tests der aktuellen `phase3StorageDirectoryStatus`-Logik wurden lokal mit Node.js ausgeführt: **4/4 bestanden**. Diese Prüfung umfasst nicht den vollständigen Expo-UI-Code; die Änderung der Anzeige und der aktuelle vollständige Repository-Testlauf sind noch nicht auf einem Smartphone beziehungsweise in einem vollständigen Checkout ausgeführt worden. Keine automatische Löschung, keine GitHub Actions, kein Merge.

## Alle Dateibestands-abhängigen Aufbewahrungszahlen gegen fehlende Ordner geschützt

In `mobile/App.js` werden nun zusätzlich `Noch in Aufbewahrung` und `Gesperrte Aufräumfälle` mit `storageCountLabel(...,directoryStatus)` ausgegeben. Denn `evaluateLocalFileRetention` klassifiziert fehlende Dateien aus der übergebenen Liste; wenn die Liste mangels Originalordner nur ein Ersatzwert ist, sind auch diese Zähler nicht belastbar. Damit sind alle drei Aufbewahrungszahlen (`eligible`, `waiting`, `blocked`) in diesem Fall als `nicht prüfbar` gekennzeichnet.

**Lokal ausgeführt:** Die vier Tests des separaten Speicherordner-Moduls wurden anhand der aktuellen GitHub-Dateiinhalte mit Node.js v22.16.0 bestanden (**4/4**). Ein kombinierter lokaler Lauf mit den vier älteren Audit-/SQLite-Arbeitskopien und dem aktuellen Speicherordner-Modul ergab **56/56 bestanden**. Die älteren Arbeitskopien sind teilweise manuell synchronisiert; der aktuelle vollständige Repository-Testlauf und ein Expo-Smartphone-Test wurden **nicht** ausgeführt. Keine GitHub Actions, kein Merge, keine automatische Löschung.

## Doppelte Aufbewahrungseinträge: vollständig gesperrt

In `mobile/src/phase3LocalFileRetention.mjs` werden Aufbewahrungseinträge je Pfad vor der Fristberechnung gezählt. Sobald für einen Pfad mehr als ein Eintrag im ausgewählten Haushalt existiert, erhalten **alle** zugehörigen Einträge den Sperrgrund `duplicate_retention`; kein erster Eintrag bleibt mehr fälschlich in `eligible` oder `waiting`. Das gilt unabhängig von der zeitlichen Reihenfolge der Einträge. Der bisherige Test, der einen `eligible`-Eintrag trotz Duplikat erwartete, wurde auf das sichere Verhalten korrigiert und ein zusätzlicher Regressionstest für beide Reihenfolgen ergänzt.

**Status:** Code und Tests eingecheckt. Der vollständige Testlauf aus dem aktuellen Repository-Checkout sowie ein Expo-Smartphone-Test sind weiterhin offen. Automatische Löschung deaktiviert; keine GitHub Actions, kein Merge.

## Haushaltsübergreifende Pfadkollisionen bei der Aufbewahrung

Die Duplikatzählung in `mobile/src/phase3LocalFileRetention.mjs` umfasst nun **alle Haushalte** statt nur den aktuell ausgewählten Haushalt. Existiert derselbe `relative_path` auch in einem fremden Haushalt, wird der lokale Eintrag mit `duplicate_retention` gesperrt; die fremde Zeile erscheint nicht als lokaler Aufräumfall. Andere Pfade fremder Haushalte blockieren lokale Dateien nicht. Zwei Regressionstests decken beide Reihenfolgen der Kollision und den unabhängigen Fremdpfad ab.

**Prüfung:** Drei gezielte lokale Node-Tests gegen eine manuell übertragene Kopie der aktuellen Berechnungsfunktion bestanden (3/3). Dies ist **kein** vollständiger Testlauf aus einem aktuellen Repository-Checkout und kein Smartphone-Test. Die automatische Löschung bleibt deaktiviert; keine GitHub Actions, kein Merge.

## Doppelte Dateinamen in der 30-Tage-Vorschau

`mobile/src/phase3LocalFileRetention.mjs` zählt nun Dateinamen in der übergebenen Original-Dateiliste, bevor ein Aufbewahrungseintrag als `eligible` oder `waiting` klassifiziert wird. Ist derselbe Pfad mehrmals enthalten, wird der Eintrag mit `ambiguous_file_inventory` gesperrt; doppelte, aber nicht betroffene andere Dateinamen ändern die Klassifikation dieses Pfads nicht. Zwei neue Regressionstests wurden eingecheckt.

**Lokal geprüft:** Drei gezielte Node-Tests gegen eine manuell übertragene Version der aktuellen Berechnungslogik bestanden (3/3). Kein vollständiger aktueller Repository-Testlauf, kein Expo-Smartphone-Test. Automatische Löschung deaktiviert, keine GitHub Actions, kein Merge.

## Geräte-Testabschnitte für den nächsten Smartphone-Probelauf

**Nur Testdaten verwenden.** Vor dem ersten Geräteversuch `cd mobile && npm install` und `npm run test:cleanup` mit Node.js 22+ auf einem lokalen Rechner ausführen. Der Befehl umfasst nun auch `phase3LocalFileRetention.test.mjs`; `npm run test:all` bleibt der umfassendere Offline-Node-Projektcheck. Ein erfolgreicher Node-Test ersetzt keinen Expo-Gerätetest.

1. **App-Start und Navigation:** `npm start` in `mobile/`; mit Expo Go auf einem unterstützten Testgerät öffnen. Start, Haushalt-Auswahl und Wechsel zu `Mein Speicher` ohne Absturz prüfen.
2. **Dokumente:** Nur synthetische PDF-/Bilddateien importieren und die Speicherübersicht erneut öffnen. Keine echten Belege oder Bankdaten verwenden.
3. **Ordnerdiagnose:** Normalfall mit lesbarem Originalordner prüfen. Fehlender oder beschädigter Ordner darf nicht als sicher leer beziehungsweise als Löschfreigabe dargestellt werden; Fehlerfälle nur in einer isolierten Testinstallation herstellen.
4. **Aufbewahrung:** 30-Tage-Frist, Sperrgründe und die explizite Meldung `Automatisches Löschen ist noch nicht aktiviert` prüfen. Auch bei erreichten 30 Tagen darf kein Dateilöschvorgang ausgelöst werden.
5. **Datenkonsistenz:** App neu starten, Testdokumente erneut anzeigen und überprüfen, ob lokale Metadaten stabil bleiben. Backup-/Wiederherstellung und geräteübergreifende Synchronisierung sind getrennte offene Freigabepunkte.

**Abnahmekriterium:** Alle Schritte mit dokumentiertem Gerät, Betriebssystem, Expo-Version und Ergebnis nachvollziehbar bestanden; keine Datenverluste, keine unerwarteten Schreibvorgänge. Bis dahin bleibt PR #38 Entwurf. Kein Merge, keine GitHub Actions, keine produktive Datenbankänderung und keine automatische Löschung.

## Fehlerhafte Dateilisten sperren sämtliche 30-Tage-Kandidaten

Die schreibgeschützte Berechnung `phase3LocalFileRetention.mjs` erkennt jetzt auch nicht-stringförmige Dateilisteinträge und klassifiziert die betroffenen Aufbewahrungseinträge als `incomplete_file_inventory`. Eine unvollständige oder mehrdeutige Inventur darf keine `eligible`-Einträge erzeugen. Zwei zusätzliche Tests wurden eingecheckt und die Aufbewahrungssuite zu `npm run test:cleanup` hinzugefügt. **Die neuen Tests wurden noch nicht ausgeführt.**

## Unvollständige Aufbewahrungsinventur blockiert sämtliche Kandidaten

`phase3LocalFileRetention.mjs` validiert jetzt vor der Klassifikation alle Aufbewahrungszeilen auf vorhandenes Objekt, gültige positive Integer-Haushaltskennung und String-Dateipfad. Ist auch nur eine Zeile unvollständig, erhält jeder sonst verarbeitbare lokale Aufbewahrungseintrag den Sperrgrund `incomplete_retention` und kann nicht als `eligible` oder `waiting` ausgegeben werden. Hintergrund: Eine fehlerhafte Zeile könnte eine weitere Referenz auf denselben Pfad verbergen. Zwei neue Regressionstests behandeln fehlerhafte Zeilentypen und die Reihenfolge.

**Status:** Code und Tests in PR #38 eingecheckt, aber diese neuen Tests noch nicht ausgeführt. Ein vollständiger Projekt-Testlauf aus aktuellem Checkout sowie Expo-Gerätetests bleiben offen. Kein Merge, keine GitHub Actions, keine automatische Löschung.

## Smartphone-Oberfläche: Speicherbericht direkt auf der Seite

Die Schaltfläche `Speicher prüfen (nur lesen)` zeigt die vollständige Diagnose nun als auswählbaren Text in einer zusätzlichen Karte auf der ohnehin scrollbaren Seite `Mein Speicher` statt in einem langen `Alert.alert`-Dialog. Ein Schließen-Link blendet den Bericht aus. Die Anzeige ist an die Haushaltskennung der Prüfung gebunden, sodass nach Haushaltswechsel kein Bericht eines anderen Haushalts angezeigt wird. Vor jeder neuen Prüfung wird der alte Bericht gelöscht; ein Fehler lässt daher keine veraltete Erfolgsmeldung stehen. Fehlermeldungen bleiben Dialoge.

**Offen:** JSX-/Expo-Build und echter Smartphone-Sichttest wurden noch nicht ausgeführt. Insbesondere Lesbarkeit, Scrollen, Haushaltswechsel und Fehlerfall auf einem Testgerät kontrollieren. Keine automatische Löschung, kein Merge oder Deploy.

## Speicherprüfung: parallele Starts verhindert

`mobile/App.js` hält für `inspectLocalStorage` eine synchrone `useRef`-Sperre und den sichtbaren Status `storageAuditBusy`. Ein zweiter Start während einer laufenden Prüfung kehrt sofort zurück. Die Schaltfläche `Speicher prüfen (nur lesen)` ist währenddessen deaktiviert und zeigt `Speicherprüfung läuft …`; `finally` gibt die Sperre nach Erfolg oder Fehler frei. Damit können sich zwei Prüfungen nicht gegenseitig mit veralteten Ergebnissen überschreiben.

**Offen:** Expo-/JSX-Build, kompletter Node-Projektcheck und echter Smartphone-Test. Bei der Geräteabnahme schnelle Mehrfachbetätigung, Fehlerfall und Freigabe der Schaltfläche nach Abschluss kontrollieren. Keine Löschaktivierung, keine GitHub Actions und kein Merge.

## Ausgeführter Aufbewahrungstest – 21.11.2026

Die aktuelle Logik aus `mobile/src/phase3LocalFileRetention.mjs` und alle 20 Testfälle aus `mobile/src/phase3LocalFileRetention.test.mjs` wurden manuell in ein lokales temporäres Node.js-Testverzeichnis übertragen. `node --check` der Berechnungsdatei erfolgreich; `node --test phase3LocalFileRetention.test.mjs` unter Node.js v22.16.0: **20 bestanden, 0 fehlgeschlagen**. Abgedeckt: 30-Tage-Frist, Referenzen, fehlerhafte Zeitstempel, Haushaltskonflikte, doppelte Aufbewahrungszeilen, doppelte Dateinamen, fehlerhafte Dateilisten und fehlerhafte Aufbewahrungszeilen.

**Aussagegrenze:** Der Test lief gegen manuell übertragene Inhalte, nicht gegen einen vollständigen aktuellen GitHub-Checkout. Expo-Build, vollständige Projekttests und Smartphone-Test sind weiterhin offen. Kein Merge, keine GitHub Actions und keine automatische Löschung.

## Laufende Speicherprüfung beim Haushaltswechsel entwerten

`mobile/App.js` nutzt zusätzlich zur Sperre gegen parallele Prüfungen eine monotone `storageAuditGenerationRef`. Der Haushaltsauswahlschalter ruft `changeHousehold` auf: Er erhöht die Generation, blendet einen alten Bericht aus und wechselt erst dann den Haushalt. Eine zuvor gestartete asynchrone `inspectLocalStorage`-Prüfung darf nur dann ihren Bericht oder einen Fehlerdialog anzeigen, wenn ihre Generation noch aktuell ist. Damit wird auch der schnelle Wechsel A → B → A abgesichert, bei dem ein bloßer Vergleich der Haushaltskennung nicht genügt. Die laufende Prüfung wird nicht physisch abgebrochen; ihre verspätete Ausgabe wird verworfen, und die Ausführungssperre wird in `finally` freigegeben.

**Noch zu testen auf Gerät:** Während langer Prüfung Haushalt A → B wechseln und danach A → B → A; keine alte Anzeige und kein veralteter Fehlerdialog, nach Abschluss neue Prüfung möglich. Vollständiger aktueller Expo-Build und Smartphone-Test weiterhin ausstehend. Keine automatische Löschung, keine GitHub Actions, kein Merge.

## Isolierter Regressionstest für asynchrone Speicherberichte

Die neue reine Funktion `phase3StorageAuditGeneration.mjs` entscheidet anhand von Startgeneration, aktueller Generation und Haushaltskennung, ob eine laufende Speicherprüfung ihre Ausgabe noch veröffentlichen darf. Sowohl Ergebnis- als auch Fehlerpfad in `mobile/App.js` nutzen diese Prüfung. Die Tests `phase3StorageAuditGeneration.test.mjs` decken gültige Identität, Generations-/Haushaltswechsel, A → B → A und ungültige Kennungen ab. Sie sind in `mobile/package.json` (`test:cleanup`) und `backend/phase2-check.cjs` (`test:all`) eingetragen.

**Lokal ausgeführt:** Die beiden neuen Dateien wurden aus ihrem GitHub-Inhalt in ein temporäres Verzeichnis übertragen und `node --test phase3StorageAuditGeneration.test.mjs` ausgeführt: **3/3 bestanden, 0 Fehler**. Dies ist kein vollständiger aktueller Checkout oder Expo-Gerätetest. PR bleibt Entwurf, automatische Löschung bleibt aus.

## Nachprüfung des asynchronen Haushaltswechsels (21.11.2026)

Die aktuelle reine Prüffunktion `phase3StorageAuditGeneration.mjs` und ihre drei Tests wurden lokal unter Node.js **v22.16.0** ausgeführt: `node --test phase3StorageAuditGeneration.test.mjs` → **3 bestanden, 0 fehlgeschlagen**. Getestet: gleiche Generation und Haushalt, abweichende Generation, anderer Haushalt, A → B → A sowie fehlende/ungültige Kennungen. Der Test erfolgte in einem temporären Verzeichnis mit den übertragenen Dateiinhalten, nicht als vollständiger GitHub-Checkout. Expo-Build, UI-Gerätetest und der vollständige Projektcheck bleiben offen.

PR #38 wurde erneut kontrolliert: **open, draft, unmerged**. Es wurden keine GitHub Actions ausgelöst.

## Speicherdiagnose: Fehlermeldungen auf der scrollbaren Seite

Fehler aus `inspectLocalStorage` erscheinen jetzt als auswählbarer Text in einer eigenen Karte unter `Mein Speicher`, nicht mehr als flüchtiger `Alert.alert`-Dialog. Der Fehler ist an den geprüften Haushalt gebunden und wird beim Haushaltswechsel oder beim nächsten Prüfstart gelöscht. Ein neuer Prüfstart löscht auch den bisherigen Erfolgsbericht; Fehler und Erfolg können daher nicht gleichzeitig als Ergebnis derselben Prüfung stehen. Die Generationsprüfung verhindert weiterhin verspätete Fehlermeldungen nach Haushaltswechsel.

**Geräteabnahme:** 1. Erfolgreiche Speicherprüfung zeigt vollständigen Bericht. 2. Isoliert provozierter Lesefehler zeigt eine Fehlerkarte und keinen alten Bericht. 3. Erneute Prüfung entfernt die Fehlerkarte. 4. Wechsel A → B → A während einer laufenden Prüfung zeigt weder fremde noch veraltete Ergebnisse. **Noch nicht ausgeführt:** Expo-Build und Geräteprüfung. Automatisches Löschen bleibt deaktiviert.

## Wiederholbarer Speicher-Schnelltest und lokaler 79-Fälle-Lauf (21.11.2026)

`mobile/package.json` bietet nun `npm run test:storage`: ein offline ausführbarer Node-Test für die drei fokussierten Dateien `phase3LocalFileRetention.test.mjs`, `phase3StorageDirectoryStatus.test.mjs` und `phase3StorageAuditGeneration.test.mjs`. Auf einem vollständigen lokalen Checkout: `cd mobile && npm run test:storage`. Die umfassenderen Befehle `npm run test:cleanup` und `npm run test:all` bleiben erhalten.

Zusätzlich wurden **sieben vorhandene lokale Testdateien** gemeinsam mit `node --test` unter Node.js v22.16.0 ausgeführt: **79 Tests bestanden, 0 fehlgeschlagen**. Die Gruppen umfassen Aufbewahrung, Haushaltswechsel-Generation, Ordnerstatus, SQLite-Bereinigungsfixture, Leseprüfung, Integration und Audit-Recheck. **Aussagegrenze:** Mehrere dieser Dateien sind ältere, teilweise manuell synchronisierte lokale Kopien und entsprechen nicht nachweislich dem vollständigen aktuellen GitHub-Checkout. Der neue `npm run test:storage`-Befehl wurde im aktuellen Repository nicht ausgeführt; ebenso fehlen vollständiger Projektcheck, Expo-Build und Geräteprüfung. Keine GitHub Actions, kein Merge und keine automatische Löschung.

## Globale Aufbewahrungsinventur statt Haushalts-Teilausschnitt (21.11.2026)

**Integrationslücke geschlossen:** `inspectLocalStorage` hatte bisher `listLocalDocumentRetention(household)` aufgerufen. Obwohl `evaluateLocalFileRetention` fremde Haushaltszeilen zur Erkennung identischer `relative_path`-Werte berücksichtigen kann, waren diese Zeilen in der App-Vorschau nicht vorhanden. Die neue schreibgeschützte `listAllLocalDocumentRetention()`-Abfrage liest `household_id`, `relative_path` und `removed_at` über alle Haushalte. `inspectLocalStorage` reicht die vollständige Liste an die bestehende, auf den ausgewählten Haushalt beschränkte Auswertung weiter. Es werden keine Dateien gelöscht oder Datenbankzeilen verändert.

Der SQL-Text liegt zentral in `phase3RetentionInventoryQuery.mjs`. `phase3RetentionInventoryQuery.test.mjs` führt ihn in einer temporären Node-SQLite-Datenbank aus und prüft: (1) fremder Haushalt mit identischem Pfad blockiert den Kandidaten, (2) fremder Haushalt mit anderem Pfad blockiert nicht. Die beiden neuen Tests wurden mit manuell übertragenen Dateien unter **Node.js v22.16.0** tatsächlich ausgeführt: **2 bestanden, 0 fehlgeschlagen**. Der Test ist in `test:storage`, `test:cleanup` und `test:all` eingebunden. **Grenzen:** kein vollständiger aktueller GitHub-Checkout, kein Expo-Build, kein Smartphone-Test. PR #38 bleibt Entwurf, automatische Löschung bleibt deaktiviert.

## Zusätzliche SQLite-Sicherheitsfälle

`phase3RetentionInventoryQuery.test.mjs` enthält nun zwei weitere Regressionstests: Eine haushaltsfremde Zeile mit `NULL` als Haushaltskennung führt bei der vollständigen Inventur zu `incomplete_retention` statt zu einem freigegebenen Kandidaten. Der zweite Test vergleicht vor und nach der Vorschau sämtliche Aufbewahrungszeilen und `total_changes()` der SQLite-Verbindung, um unbeabsichtigte Schreibzugriffe aufzudecken. Insgesamt umfasst diese Testdatei jetzt **vier** Fälle. **Diese zwei neuen Fälle sind noch nicht ausgeführt**; die zuvor gemeldeten 2/2 beziehen sich ausschließlich auf die älteren Fälle. Der vollständige Checkout ist in der aktuellen Laufzeit nicht verfügbar (GitHub-DNS-Auflösung fehlgeschlagen). Keine automatische Löschung, keine GitHub Actions.

## SQLite-Inventurtests ausgeführt (21.11.2026)

Die vier aktuellen Tests aus `phase3RetentionInventoryQuery.test.mjs` wurden zusammen mit den aktuellen Inhalten von `phase3RetentionInventoryQuery.mjs` und `phase3LocalFileRetention.mjs` in einem temporären lokalen Verzeichnis mit `node --test phase3RetentionInventoryQuery.test.mjs` ausgeführt: **4 bestanden, 0 fehlgeschlagen**, Node.js **v22.16.0**, Node-SQLite-Experimentalhinweis. Das bestätigt die beiden zuvor noch nicht ausgeführten Fälle (ungültige fremde Zeile sperrt; SQL-Vorschau schreibt nicht). Der Test verwendet manuell aus GitHub übertragene Dateien, keinen vollständigen aktuellen Checkout. Ein GitHub-Checkout scheitert in der Laufzeit weiterhin an DNS-Auflösung für `github.com`; vollständiger `test:all`-Lauf und Expo-Build bleiben ausstehend.
