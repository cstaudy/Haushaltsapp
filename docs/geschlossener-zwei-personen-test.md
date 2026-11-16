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

## Verbindlicher Ablauf für zwei iPhones

Beide Testpersonen verwenden ein iPhone. TestFlight mit zwei individuell eingeladenen Apple-IDs ist die bevorzugte spätere Verteilung; ohne bestätigte Apple-Developer-/TestFlight-Einrichtung keine Behauptung eines verfügbaren Builds.

1. **Getrennt testen:** Beide registrieren sich mit ihren individuell freigegebenen Testidentitäten, erstellen je einen privaten Testbereich und buchen unabhängig mit erfundenen Daten. Die private Buchungsliste darf nicht beim anderen Konto erscheinen.
2. **Banken ohne Pflichtanbindung:** Ein Konto bei der österreichischen VKB / Volkskreditbank muss sich als manuelles Konto mit frei wählbarem Namen und Anfangssaldo erfassen lassen, selbst wenn keine Bank-API oder Bankliste verfügbar ist. Keine automatische VKB-Synchronisation versprechen.
3. **Gemeinsam verbinden:** Erst nach expliziter Einladung wird ein gemeinsamer Haushalt angelegt oder geteilt. Persönliche Daten dürfen dabei nicht stillschweigend übernommen werden.
4. **Auf beiden iPhones abgleichen:** Gemeinsame Buchungen, Umbuchungen, Stornos und Budgets auf Gerät A und B überprüfen, inklusive Synchronisation, Konflikten und Offline-Verhalten.
5. **Dritten Zugang ausschließen:** Nicht freigegebene Registrierung, Anmeldung, bestehende Sitzung und Haushaltszugriff verweigern.

**Noch offen:** Die aktuelle mobile App speichert primär lokal in SQLite; ein auf beiden iPhones nutzbarer gemeinsamer Datenbestand und die dazugehörige abgesicherte Anmeldung sind noch zu integrieren. Die Backend-Allowlist wird nur aktiv, wenn `PILOT_ALLOWED_EMAILS` mit genau zwei unterschiedlichen Adressen gesetzt ist. Ohne diese Einstellung bleibt die Entwicklungsregistrierung offen und ist **nicht** für einen öffentlich erreichbaren Testserver geeignet.

## Technische Konfiguration des geschlossenen Piloten

- Backend: `PILOT_ALLOWED_EMAILS=person1@example.test,person2@example.test` mit den zwei tatsächlichen Adressen **nur als geschützte Server-Umgebungsvariable**, nicht im Git-Repository. Jede andere Registrierung, Anmeldung und authentifizierte Anfrage wird zurückgewiesen.
- Backend: `DEV_HOST=0.0.0.0` (oder eine andere Nicht-Loopback-Adresse) startet nur, wenn die Zwei-Personen-Allowlist korrekt konfiguriert ist. Standardmäßig bindet das Entwicklungsbackend ausschließlich an `127.0.0.1`.
- Mobile: `EXPO_PUBLIC_REQUIRE_HTTPS=1` verhindert den Start des API-Clients mit einer unverschlüsselten HTTP-Adresse. `EXPO_PUBLIC_API_URL` muss dann eine echte `https://`-Adresse sein. **Dies prüft nur das URL-Schema, nicht Zertifikatsqualität oder Serverhärtung.**
- HTTPS-Terminierung, sichere Bereitstellung, Apple-TestFlight-Einladungen und ein realer Test auf beiden iPhones stehen noch aus. Ein ungeschützter LAN-Server ist nicht als privater Pilot freigegeben.

## Zusätzliche Start-Schutzschicht (2026-11-16)

Bei einer Backend-Bindung außerhalb der Loopback-Adresse sind nun **beide** Umgebungsvariablen erforderlich: `PILOT_ALLOWED_EMAILS` mit genau zwei gültigen unterschiedlichen Adressen und `PILOT_BEHIND_HTTPS_PROXY=1`. Letztere ist nur eine ausdrückliche Betreiberbestätigung und **kein technischer Beweis für TLS**. Ohne tatsächlich korrekt eingerichteten HTTPS-Reverse-Proxy und Sicherheitsprüfung darf der Dienst nicht erreichbar gemacht werden. Auf `127.0.0.1` bleibt lokale Entwicklung ohne diese Variablen möglich.

Die Backend-Pilottests prüfen außerdem die Ausblendung vertraulicher Händler-/Notizdaten bei gemeinsam finanzierten privaten Buchungen sowie die unmittelbare Sperre gemeinsamer Lese- und Schreibzugriffe nach Entfernung eines Haushaltsmitglieds. Diese Tests wurden ergänzt, aber noch nicht durch einen nachgewiesenen erfolgreichen Testlauf bestätigt.

## Persönliche Registrierungscodes (2026-11-16)

Die E-Mail-Allowlist allein verhindert keine Registrierung durch Personen, die eine der freigegebenen Adressen kennen. Deshalb erfordert der Pilot jetzt **zusätzlich** `PILOT_SETUP_CODES` mit zwei unterschiedlichen Geheimnissen von jeweils mindestens 24 Zeichen, durch Komma getrennt und **positionsgleich** zu `PILOT_ALLOWED_EMAILS`. Die erste E-Mail gehört zum ersten Code, die zweite zum zweiten. Keine Codes oder echten E-Mail-Adressen committen, in Screenshots teilen oder als `EXPO_PUBLIC_*`-Variable speichern. Beide Codes getrennt und über einen vertraulichen Kanal an die jeweilige Person übermitteln.

Beispiel **nur mit erfundenen Platzhaltern**: `PILOT_ALLOWED_EMAILS=person1@example.test,person2@example.test`; `PILOT_SETUP_CODES=<langer-zufaelliger-code-1>,<langer-zufaelliger-code-2>`. Die tatsächlichen Codes müssen zufällig generiert werden, dürfen kein Komma enthalten und sollten nach Registrierung widerrufen/rotiert werden. Die mobile Registrierung übermittelt `setup_code` nur beim Registrieren. Anmeldung benötigt anschließend nur E-Mail und Passwort.

**Vor iPhone-Freigabe zwingend:** HTTPS-Verbindung mit echter TLS-Konfiguration; vertrauenswürdige Bereitstellung und Secrets; überprüfter erfolgreicher Backend-/Mobile-Testlauf; zwei individuell eingerichtete Accounts; funktionierende private und gemeinsame Datenisolierung. Das Vorhandensein der Codes ist noch kein Nachweis von E-Mail-Eigentum oder einer produktionsreifen Authentifizierung.
