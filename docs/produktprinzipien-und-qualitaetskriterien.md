# Produktprinzipien und Qualitätskriterien

## Mission
Eine verständliche, verlässliche Haushaltsapp für Einzelpersonen, Paare und Familien – ohne Zwang zur Bankanbindung, ohne unnötige Komplexität und ohne verpflichtende Zusatzmodule. Nutzer sollen sich mit ihren Finanzen sicher fühlen.

## Verbindliche Grundsätze
1. **Rechnerische Korrektheit:** Beträge in ganzen Cent; negative Kontostände korrekt behandeln; Eingänge erhöhen und Ausgänge senken den Saldo. Umbuchungen dürfen nicht als Konsumausgaben doppelt zählen.
2. **Nachvollziehbarkeit:** Zu jeder Buchung gehören Betrag, Richtung/Typ, Datum, Konto bzw. Zahlungsweg, Kategorie und eine verständliche Beschreibung. Änderungen und Stornierungen sollen auditierbar sein.
3. **Planung ≠ Zahlung:** Fixkosten, vorgemerkte Abbuchungen und tatsächlich gebuchte Geldbewegungen müssen getrennt erfasst und angezeigt werden. Keine doppelte Belastung.
4. **Kontrolle statt Automatik:** Belegerkennung darf keine unbestätigten Beträge buchen. Bei unklarer Zuordnung oder fehlenden Daten lieber Rückfrage als stilles Raten.
5. **Modularität:** Nicht benötigte Bereiche lassen sich ausblenden und jederzeit wieder einschalten, ohne Datenverlust.
6. **Bankunabhängigkeit:** Manuelle Konten für beliebige Banken, auch österreichische Institute, ohne verpflichtenden Bank-Login. Optionale Schnittstellen erst nach Sicherheitsprüfung.
7. **Privat vor gemeinsam:** Persönliche Daten werden nicht ohne ausdrückliche Zustimmung in den gemeinsamen Haushalt übernommen.
8. **Einfachheit:** Klare Startseite, wenige Schritte für Alltagseingaben, verständliche Kategorien, Erläuterung jeder Kennzahl.

## Abnahmekriterien für größere Entwicklungspakete
- Rechenfälle mit negativen Salden, Eingängen, Ausgängen, Umbuchungen, Rückzahlungen und Stornierungen sind getestet.
- Wiederholte Speicherversuche erzeugen keine unbemerkten Doppelbuchungen.
- Jede angezeigte Kennzahl lässt sich aus ihren Datenquellen erklären.
- Kategorien sind einsehbar, anpassbar und für Auswertungen filterbar.
- Ausgeblendete Module verändern weder gespeicherte Daten noch Summen.
- Belege sind einer Buchung zugeordnet, ohne zusätzliche Ausgabe auszulösen.
- Fehlerfälle (fehlende Dateien, fehlende Konten, Datenbankfehler) werden sichtbar und ohne stille Teilbuchung behandelt.
- Keine Funktion wird als iPhone-getestet bezeichnet, bevor ein entsprechender Test stattgefunden hat.

## Nächste zusammenhängende Arbeitspakete
1. Buchungsjournal, Korrekturen/Storno und Kontostandsabgleich samt Datenbank-Integrationstests.
2. Fixkosten mit Fälligkeitsstatus (geplant/bezahlt) und Vermeidung von Doppelzählungen.
3. Kategorienverwaltung und erklärbare Auswertungen.
4. Personalisierte Startseite und dauerhafte Modul-Sichtbarkeit.
5. Beleg- und Dokumenttests, Backup-/Sicherheitskonzept sowie iPhone-Test.
6. Erst danach vertiefte Synchronisation für zwei iPhones.

Dieses Dokument definiert Ziele und Abnahmekriterien, nicht den Nachweis, dass sämtliche Funktionen bereits umgesetzt oder getestet sind.
