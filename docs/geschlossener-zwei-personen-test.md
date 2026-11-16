# Geschlossene Testphase: zwei Personen

Status: **verbindliche Produktanforderung, noch nicht technisch freigegeben**.

## Testkreis

- Genau zwei namentlich eingeladene Testpersonen: Projektinhaber und dessen Freundin.
- Keine öffentliche Registrierung, keine Gastzugänge, keine frei weitergebbaren Einladungslinks.
- Zwei getrennte Identitäten; jede Sitzung ist eindeutig einer der beiden Personen zugeordnet.
- Zugang für andere Identitäten serverseitig ablehnen, nicht nur in der Oberfläche verstecken.
- Freigabe und Entzug von Testzugängen nur durch den Projektinhaber.

## Daten und Berechtigungen

- Gemeinsamer Haushalt nur mit expliziter Mitgliedschaft beider Personen.
- Private Daten einer Person sind für die andere Person nicht lesbar oder änderbar.
- Gemeinsame Daten sind nur für die beiden freigeschalteten Mitglieder zugänglich.
- Haushalts- und Benutzerberechtigungen bei **jedem** serverseitigen Lese- und Schreibzugriff prüfen.
- Keine echte Finanzinformation vor Abschluss der Sicherheitsprüfung; zunächst nur erfundene Testdaten.

## Verteilung und Infrastruktur

- Kein öffentlich erreichbarer Demo-Zugang mit Testdaten.
- Für iPhones bevorzugt geschlossene TestFlight-Verteilung an die beiden eingeladenen Apple-IDs; ein Browser-Test benötigt stattdessen eine separat abgesicherte Authentifizierung und Zugangskontrolle.
- Keine Freigabe über einen ungeschützten Expo-Entwicklungsserver oder einen frei zugänglichen Backend-Endpunkt.
- Einladungen nicht allein als Schutz verwenden: Geräte-/Build-Verteilung und serverseitige Autorisierung sind getrennte Schutzschichten.
- Zugriffssperre, Sitzungsablauf, Widerruf und Datenlöschung vor dem Test prüfen.

## Freigabekriterien

1. Beide Testpersonen können sich separat anmelden und nur ihren erlaubten Haushalt sehen.
2. Ein dritter, nicht freigeschalteter Account kann weder App-Testzugang erhalten noch Daten per API lesen oder verändern.
3. Die beiden Personen können gemeinsame Daten verwenden; private Daten bleiben voneinander getrennt.
4. Abmeldung und Widerruf unterbinden den weiteren Zugriff auch bei bestehenden Sitzungen.
5. Der Test wurde auf echten Geräten überprüft; erst danach Freigabe für die zwei Personen.

## Aktueller Stand

Die bestehende Expo-/SQLite-App ist derzeit primär ein lokaler Prototyp. Zwei sichere Benutzerkonten, serverseitige Zugriffskontrolle und ein privater TestFlight-Build sind **noch nicht umgesetzt und nicht geprüft**. Die obigen Anforderungen dürfen nicht als vorhandene Sicherheitsfunktionen interpretiert werden.
