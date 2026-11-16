# Synchronisierung: Abnahmeplan für zwei Geräte (Entwicklung)

**Nur Testkonten und erfundene Buchungen verwenden.** Die lokale Buchungsliste, die Online-Buchungen und das Backend sind noch nicht vollständig verschlüsselt beziehungsweise vereinheitlicht.

## Voraussetzungen
- Node.js 22 oder neuer auf dem Entwicklungsrechner; `cd backend && npm test`, danach `npm start`.
- Zwei getrennte Testkonten A und B. Beide iPhones/Simulatoren erreichen die LAN-IP des Entwicklungsservers über `EXPO_PUBLIC_API_URL`.
- Haushalt von A anlegen, B per Einladung aufnehmen. B ist zunächst normales Mitglied.
- Die Testdatenbank für jeden Durchlauf neu anlegen; keine echten Finanzdaten.

## Prüfmatrix

| Nr. | Ablauf | Erwartetes Ergebnis |
| --- | --- | --- |
| 1 | A erstellt gemeinsame Buchung, B aktualisiert | Ein Eintrag auf beiden Geräten, gleicher Betrag und gleiche ID |
| 2 | A erstellt eine private Ausgabe aus gemeinsamen Mitteln, B aktualisiert | B sieht nur ID, Betrag, Datum und Version; keine Details, keinen Autor und keinen request_id |
| 3 | A erstellt zwei identische Beträge am selben Tag | Zwei getrennte Buchungen mit unterschiedlichen IDs; keine heuristische Zusammenführung |
| 4 | A geht offline und legt Buchung an, startet App neu, geht online | Genau eine Buchung auf Server; Warteschlange wird nach Bestätigung leer |
| 5 | A verliert die Antwort nach erfolgreichem POST, sendet denselben request_id erneut | Bestätigung als Duplikat; keine zweite Buchung |
| 6 | A öffnet Buchung, B ändert sie zuerst, A speichert alten Stand | HTTP 409; B-Änderung bleibt erhalten |
| 7 | A bearbeitet offline und sendet nach Wiederverbindung | Eine Änderung, Version steigt genau einmal |
| 8 | PATCH-Antwort geht verloren und A wiederholt denselben Auftrag | Server bestätigt denselben Auftrag; Version steigt nicht erneut |
| 9 | A löscht offline, geht online, wiederholt den Auftrag | Buchung verschwindet; wiederholter Auftrag wird bestätigt |
| 10 | A will offline löschen, B hat die Buchung zuvor geändert | HTTP 409; Buchung bleibt erhalten; Auftrag zur Prüfung sichtbar |
| 11 | B versucht als Mitglied fremde Buchung zu ändern oder zu löschen | HTTP 403; keine Veränderung |
| 12 | B wird aus dem Haushalt entfernt und aktualisiert | HTTP 403; kein weiterer Zugriff auf Haushaltseinträge |
| 13 | A meldet sich ab, B meldet sich auf demselben Gerät an | Warteschlange von A wird B nicht angezeigt oder als B übertragen |
| 14 | Verbindung fällt während des Abgleichs aus | Offene Aufträge bleiben gespeichert und werden nicht still verworfen |

## Ergebnis dokumentieren
Für jeden Fall Datum, Gerät/OS, App-Version/Commit, API-Version/Commit, Testkonto, erwartetes Ergebnis, tatsächliches Ergebnis und ggf. Fehlermeldung festhalten. **Phase 1 erst nach bestandenen Backendtests und dokumentiertem Zwei-Geräte-Test abnehmen.**

## Bekannte offene Punkte
- Kein bestätigter erfolgreicher Lauf auf echten Geräten.
- Lokale SQLite-Buchungsliste und Online-Buchungen sind weiterhin getrennte Datenbestände.
- Kein Push/Echtzeit-Abgleich; Aktualisierung geschieht manuell oder beim App-Vordergrund.
- Offline vorgemerkte Löschungen werden bis zur Serverbestätigung noch in der alten Liste angezeigt.
- Alte direkte DELETE-Endpunkte sind nicht versionsgeschützt; neue Offline-Aufträge verwenden die wiederholbaren POST-Löschendpunkte.
- Konflikte werden erkannt, aber nicht automatisch zusammengeführt.
