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
