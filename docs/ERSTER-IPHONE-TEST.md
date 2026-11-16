# Erster geschlossener iPhone-Test – Ablauf und Abnahmeliste

**Status:** Vorbereitung, **noch keine Freigabe**. Nur erfundene Testdaten. Genau zwei Personen mit jeweils eigenem iPhone.

## 0. Freigabesperren vor dem ersten Test

- [ ] GitHub Actions: Backend-Tests inklusive `pilot.test.js` und `pilot-config.test.js` **grün**, mobile Tests ebenfalls **grün**; konkrete Lauf-URLs dokumentieren.
- [ ] Sicherer Server mit echtem HTTPS, gültigem Zertifikat, kontrollierten Zugriffsrechten und ohne ungeschützten öffentlichen Demo-Zugang erreichbar.
- [ ] `PILOT_ALLOWED_EMAILS` enthält **genau** die beiden vorgesehenen E-Mail-Adressen, `PILOT_SETUP_CODES` enthält zwei **unterschiedliche zufällige** Geheimnisse mit mindestens 24 Zeichen (positionsgleich). Keine Geheimnisse ins Repository oder in öffentliche Umgebungsvariablen schreiben.
- [ ] `PILOT_BEHIND_HTTPS_PROXY=1` ist nur die Betreiberbestätigung – TLS **separat** prüfen.
- [ ] `EXPO_PUBLIC_API_URL` verweist auf die erreichbare **HTTPS**-Adresse; `EXPO_PUBLIC_REQUIRE_HTTPS=1` für den geschlossenen Test setzen.
- [ ] Ein installierbarer iPhone-Build ist erstellt, nur an die zwei vorgesehenen Tester verteilt und auf beiden Geräten geöffnet worden.
- [ ] Datenbank ist eine **neue, leere Testdatenbank** ohne frühere unsichere Registrierungen; sichere Datensicherung/Wiederherstellung vorsehen.
- [x] Im geschlossenen Pilot gibt die Einladungs-API keinen geheimen Token mehr zurück; die eingeladene Person erhält eine kontogebundene Einladung im eigenen Posteingang (Code implementiert; Testlauf offen).

**Stop:** Solange ein Punkt oben offen ist, keine echte Anmeldung über einen öffentlich erreichbaren Testserver durchführen. Ein lokaler Node-Integrationstest ist kein iPhone-Test.

## 1. Einzelkonten – getrennt

1. Person A öffnet die App, registriert sich mit ihrer freigegebenen E-Mail, einem **eigenen** langen Passwort und **ihrem** persönlichen Einrichtungscode; danach anmelden.
2. Person B registriert sich auf dem zweiten iPhone mit **anderer** freigegebener E-Mail, eigenem Passwort und dem **anderen** Einrichtungscode; danach anmelden.
3. Auf beiden Geräten überprüfen: kein gemeinsamer Haushalt vorhanden, bevor Person A ihn anlegt und Person B die Einladung akzeptiert.
4. A speichert eine private Testausgabe von 12,50 €; B darf sie nicht sehen. B speichert eine private Testeinnahme von 25,00 €; A darf sie nicht sehen.
5. Anmeldung nach App-Neustart prüfen. Danach auf einem Gerät abmelden und erneute Anmeldung prüfen.
6. Negative Tests: fehlender oder vertauschter Einrichtungscode, nicht freigegebene dritte Adresse, falsches Passwort. Niemals echte Zugangsdaten in Screenshots oder Logs speichern.

## 2. Bewusst gemeinsamer Haushalt

1. A legt **einen** gemeinsamen Haushalt an.
2. A öffnet im gemeinsamen Haushalt **Persönlich einladen** und lädt **nur** B über ihre freigegebene E-Mail-Adresse ein. B öffnet nach eigener Anmeldung **Meine Einladungen laden** und nimmt die Einladung im eigenen Konto an. A darf die Einladung nicht im eigenen Posteingang sehen; ein fremdes Konto darf sie nicht annehmen.
3. A legt eine ausdrücklich gemeinsame Testausgabe von 20,00 € an. Sie muss auf **beiden** Geräten erscheinen.
4. A legt eine Ausgabe aus gemeinsamen Mitteln mit **privaten Details** an. B darf nur die erlaubten Finanzdaten, nicht Händler/Kategorie/Notizen sehen.
5. App auf beiden Geräten neu starten und Anzeige/Sync erneut prüfen.
6. Eine wiederholte Anfrage darf keine Doppelbuchung erzeugen; Offline-Warteschlange und Konflikte separat testen.
7. Nach testweisem Entfernen von B muss B keinen Zugriff mehr auf gemeinsame Buchungen haben; persönliche Buchungen bleiben erhalten. Wiederaufnahme nur über neue explizite Einladung.

## 3. Manuelles VKB-Konto

- [ ] Auf dem iPhone von B ein Konto mit frei eingetragenem Banknamen **VKB / Volkskreditbank Österreich** ohne Bank-API anlegen.
- [ ] Testbetrag als Kontostand setzen und eine Testbuchung vornehmen; korrekte Cent-Rechnung prüfen.
- [ ] Kontrollieren, dass dieses Konto privat bleibt, solange es nicht ausdrücklich geteilt wird.
- [ ] Nicht behaupten, dass eine VKB-Onlineanbindung vorhanden ist.

## 4. Testprotokoll

| Prüfung | Gerät A | Gerät B | Ergebnis / Fehler |
|---|---|---|---|
| Registrierung / Anmeldung | offen | offen | |
| Privater Eintrag isoliert | offen | offen | |
| Gemeinsamer Haushalt | offen | offen | |
| Gemeinsame Buchung synchron | offen | offen | |
| Vertrauliche Details geschützt | offen | offen | |
| Abmeldung / erneute Anmeldung | offen | offen | |
| VKB manuell | n/a | offen | |
| Offline / Wiederholung | offen | offen | |
| Mitgliedschaftsentzug | offen | offen | |

**Nach dem Test:** Fehler ohne persönliche Daten dokumentieren, `docs/UEBERGABE.md` und `docs/ENTWICKLUNGSPLAN.md` aktualisieren und erst danach weitere Funktionen freigeben.

## 5. Reproduzierbarer technischer Testlauf vor Gerätefreigabe

**GitHub Actions:** Im Repository auf **Actions → Backend-Tests → letzten Lauf** gehen. Die Workflowdatei ist `.github/workflows/backend-tests.yml` und enthält Syntaxprüfung und `npm test`. Der mobile Testlauf liegt unter **Actions → mobile-unit-tests**. Beide müssen erfolgreich sein; die URL des jeweiligen Laufs und das Datum im Testprotokoll festhalten. GitHub Actions lässt sich auch über **Run workflow** manuell starten, sofern GitHub diese Option anbietet.

**Lokaler Node-Test (falls eine vertrauenswürdige Entwicklungsumgebung vorhanden ist):**

```sh
node --version   # Node 22 oder neuer
cd backend
npm test
```

Der Test verwendet temporäre SQLite-Datenbanken. Erwartet werden **null fehlgeschlagene Tests**. Insbesondere `pilot.test.js` (Anmeldung, Rechte, Datenschutz, doppelte Anfragen) und `pilot-config.test.js` (Startverweigerung bei fehlender Konfiguration) müssen erfolgreich sein. Ein fehlgeschlagener Test ist eine **Freigabesperre**, keine Warnung.

**Aktueller Nachweisstatus:** Die Testfälle wurden ins Repository committed, ein tatsächlich erfolgreicher Lauf ist noch nicht dokumentiert. Keine grünen Ergebnisse behaupten, solange sie nicht anhand des Workflows oder eines echten Node-Testprotokolls überprüft wurden.

## 6. Einladung – konkrete iPhone-Bedienfolge

1. **iPhone A:** Mit erstem Testkonto anmelden, Haushalt öffnen und unter **Persönlich einladen** die zweite freigegebene E-Mail-Adresse eintragen. **Einladung senden** drücken.
2. **iPhone B:** Mit zweitem Testkonto anmelden und **Meine Einladungen laden** drücken. Der Haushalt muss als offene persönliche Einladung erscheinen.
3. **iPhone B:** **Einladung annehmen** drücken. Der Haushalt muss danach auf beiden Geräten als gemeinsamer Haushalt sichtbar sein.
4. Erneut **Meine Einladungen laden** drücken: Die angenommene Einladung darf nicht mehr offen angezeigt werden.
5. **Negativprüfung:** Ohne Anmeldung ist der Posteingang nicht abrufbar; Person A darf die Einladung nicht anstelle von B annehmen.

Die veralteten Code-Schaltflächen sind aus der mobilen Oberfläche entfernt; das Backend behält alte Code-Endpunkte ausschließlich für lokale Entwicklungsumgebungen außerhalb des geschlossenen Piloten. **Dieser Ablauf ist implementiert, aber noch nicht auf zwei Geräten abgenommen.**
