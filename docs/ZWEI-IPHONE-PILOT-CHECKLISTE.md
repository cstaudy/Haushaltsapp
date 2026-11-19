# Zwei-iPhone-Pilot: sichere Vorbereitung und Abnahme

Stand: 2026-11-19. **Nicht produktionsreif. Nur künstliche Testbuchungen.**
Die öffentliche Render-Vorschau ist eine statische Browser-App; sie ist **kein** synchronisierender API-Dienst.

## Vor dem ersten externen Test (Freigabegates)

- [ ] Zustimmung zu etwaigen Kosten für einen **eigenen** Backend-Web-Service und dauerhafte Speicherung einholen; keine fremde Datenbank wiederverwenden.
- [ ] Dauerhaftes, gesichertes Datenvolume und regelmäßige, überprüfte Backups bereitstellen; nach Neustart müssen Konten, Buchungen und Anfragebestätigungen bestehen bleiben.
- [ ] HTTPS mit gültigem Zertifikat und sichere Secrets-Konfiguration bereitstellen; keine Setup-Codes, Passwörter oder Token in GitHub, Screenshots oder Logs.
- [ ] Zwei ausdrücklich freigegebene Test-E-Mail-Adressen, je einen unterschiedlichen geheimen Einrichtungscode und einen exakten HTTPS-Web-Origin konfigurieren.
- [ ] Entwicklungsserver nur bei bestätigter dauerhafter Speicherung und hinter einem HTTPS-Proxy ins Netz binden: `DEV_HOST=0.0.0.0`, `PILOT_ALLOWED_EMAILS` (zwei Adressen), `PILOT_SETUP_CODES` (zwei getrennte Secrets), `PILOT_BEHIND_HTTPS_PROXY=1`, `PILOT_DURABLE_STORAGE_CONFIRMED=1`, `PILOT_WEB_ORIGIN` (exakter HTTPS-Origin), `DB_PATH` (absoluter Pfad auf persistentem Volume).
- [ ] Mobile App mit `EXPO_PUBLIC_API_URL=https://...` und `EXPO_PUBLIC_REQUIRE_HTTPS=1` bauen; die URL ist öffentlich, **kein Secret**.
- [ ] Zwei getrennte Testkonten auf zwei iPhones anmelden; niemals echte Finanzdaten importieren oder automatisch freigeben.

## Abnahmetests mit zwei echten Geräten

1. **Privatheit:** A legt private Buchung an. B darf sie weder in Listen noch in Snapshots, Einladungen oder Bestätigungsabfragen sehen.
2. **Einladung:** A lädt B an die ausdrücklich adressierte Test-E-Mail ein. B nimmt an. Gemeinsame Testbuchung wird auf beiden Geräten angezeigt.
3. **Geschützte gemeinsame Buchung:** A erstellt `private_shared_funds`. B sieht nur erlaubten Betrag/Datum/Version, niemals Geschäft, Kategorie oder Notizen.
4. **Offline-Erstellung:** Gerät A offline, Buchung vormerken, App beenden, erneut starten, online gehen. Genau eine Buchung erscheint; Warteschlange wird nach Bestätigung geleert.
5. **Verlorene Antwort:** Nach serverseitig bestätigter Erstellung, Änderung oder Löschung Antwort unterbrechen; nach App-Neustart muss die Bestätigungsabfrage den offenen Auftrag ohne erneute Mutation entfernen.
6. **Gleichzeitige Änderungen:** A und B laden Version 1. A speichert Version 2. B versucht Version 1: HTTP 409; B muss Serverstand vergleichen und ausdrücklich neu vormerken. Keine automatische Überschreibung.
7. **Gleichzeitiges Löschen:** A löscht Version 2; B versucht alte Änderung oder Löschung. Server verweigert sie; kein Wiederauftauchen.
8. **Mitgliedschaft entziehen:** A entfernt B. B darf keine gemeinsamen Daten mehr abrufen oder ändern. Die App muss eine vorher ausgewählte gemeinsame Buchung ausblenden.
9. **Sitzungswiderruf:** Passwortwechsel bzw. alle Geräte abmelden; alte Token müssen abgewiesen werden. Lokale vorgemerkte Aufträge dürfen nicht ungefragt unter einem anderen Konto gesendet werden.
10. **Neustart/Backup:** Backend neu starten; dann Testbuchungen, Berechtigungen und Anfragebestätigungen prüfen. Testwiederherstellung aus Backup dokumentieren.
11. **Fehlende Verbindung:** Bei Timeout bleibt der Auftrag im geschützten lokalen Speicher. Es darf keine Erfolgsmeldung ohne Bestätigung erscheinen.
12. **Rollen und Einladungen:** Unberechtigte Konten dürfen weder Mitglieder entfernen noch Einladungen erstellen oder fremde Haushalte auflisten.

## Zusätzliche Abnahme: Neustart, Konflikte und Datenschutz

13. **Konflikt nach Neustart:** A und B ändern dieselbe Buchung. B erhält 409, beendet die App vollständig und startet neu. Die Konfliktmarkierung muss erhalten bleiben; kein automatischer erneuter PATCH auf die veraltete Version.
14. **Unabhängige Offline-Aufträge:** Nach dem Konflikt von B darf eine Änderung an einer *anderen* Buchung übertragen werden. Spätere Änderungen an derselben konfliktbehafteten Buchung bleiben gesperrt.
15. **Bewusste Konfliktlösung:** B prüft den aktuellen autorisierten Serverstand und merkt die eigene Änderung mit neuer Anfragekennung vor oder verwirft sie nach ausdrücklicher Bestätigung. Nach der Entscheidung verschwindet die alte Konfliktmarkierung.
16. **Offline-Start ohne Server:** Nach vorherigem gültigem Online-Login und mit ausstehenden Aufträgen die Verbindung trennen, App vollständig schließen und starten. Nur die Anzahl lokal vorgemerkter Aufträge des zuletzt verifizierten Kontos darf sichtbar sein; **keine** Haushaltsnamen, Beträge, private Buchungen oder veraltete Mitgliederrechte. Ohne erneute Online-Prüfung keine automatische Übertragung.
17. **Kontowechsel:** Abmelden, danach offline starten. Weder Offline-Zähler noch Haushaltsdetails des vorherigen Kontos dürfen angezeigt werden.
18. **Bestätigungsfehler:** Bei gültigem Snapshot und vorübergehendem Ausfall von `/sync/receipts` darf die Anmeldung bestehen bleiben. Bei 401/403 dagegen keine unbestätigten Haushaltsdaten anzeigen.

19. **Paralleles Vormerken:** Während eine Buchung noch synchronisiert wird, eine weitere Buchung erfassen. Die neue Buchung muss nach der laufenden Aktion lokal gespeichert werden; es darf keine stille Verwerfung oder doppelte Übertragung geben.
20. **Speicherfehler während Vormerken:** Einen Fehler beim Schreiben in den geschützten Gerätespeicher simulieren. Die fehlgeschlagene Buchung muss als Fehler sichtbar bleiben; ein nachfolgender Auftrag darf nicht dauerhaft an einer gesperrten Warteschlange hängen.
21. **Langsame Serverbestätigungen:** Während der Prüfung von Synchronisierungsbestätigungen einen weiteren Auftrag vormerken. Die bestätigten alten Aufträge werden entfernt, der neue bleibt erhalten.

Diese Tests sind **noch nicht auf realen iPhones abgenommen**. Die lokale Offline-Ansicht zeigt bewusst nur Warteschlangen-Metadaten, keine vollständig offline nutzbare Haushaltsbuchführung.

## Protokoll je Testfall

Datum/Uhrzeit, Testfallnummer, Gerät A/B, App-Build, Backend-Commit, erwartetes/erhaltenes Ergebnis, HTTP-Status, Ergebnis nach Neustart, bestanden/nicht bestanden. **Keine** Passwörter, Einrichtungscodes, Session-Token oder Finanzinhalte protokollieren.

## Aktuelle Grenzen

Der Pilot ist nicht freigegeben, bevor persistente Speicherung, Backups, TLS, sichere Anmeldung, Datenschutzprüfung und reale iPhone-Tests nachgewiesen sind. Der Entwicklungsserver hat noch keine vollständige Produktionshärtung. Diese Checkliste richtet **keine** Infrastruktur ein und ersetzt keine Sicherheitsabnahme.
