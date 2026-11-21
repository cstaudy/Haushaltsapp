# E2E-Abnahme – ausführbares Testprotokoll
Stand: 21.11.2026 · Projekt: gesamte Haushaltsapp · **Status: noch nicht durchgeführt**

## Testumgebung / Freigabe
- Ausschließlich **synthetische** Daten. Keine echten Konten/Finanzdaten und keine produktiven Backups.
- `main`-SHA: ______; Testbranch-SHA: ______; Node: ______; Gerät/OS: ______; Browser: ______; Datum: ______.
- Kein GitHub Actions. Render nur nach gesonderter ausdrücklicher Freigabe für Dienst, Branch, Kosten und Testdaten.
- Browser-Demo, mobile Expo-SQLite-App und Backend-Entwicklungsserver **getrennt** testen. Ein bestandener Test in einer Umgebung zählt nicht für die anderen.
- Ergebnis je Test: `NOT_RUN`, `PASS`, `FAIL`, `BLOCKED`. Beleg: Log/Screenshot (ohne Geheimnisse), exakte SHA, Soll/Ist, Ticket, Retest.

## Testdatensatz (nur fiktiv)
- Haushalte: `Privat A`, `Gemeinsam AB`, `Demo`; Benutzer A und B mit getrennten Testkonten.
- Konten: `Bargeld` Start 100,00 EUR; `Giro` Start 500,00 EUR.
- Kategorien: `Lebensmittel`, `Miete`, `Freizeit`; Monatsbudget Lebensmittel 200,00 EUR.
- Einnahme +1.000,00 EUR Giro; Ausgabe −12,34 EUR Lebensmittel Giro; Umbuchung 25,00 EUR Giro→Bargeld; Fixkosten 300,00 EUR Miete.
- Belege: kleines JPG und PDF mit zuvor lokal dokumentierten SHA-256-Werten. Kein echtes Dokument.
- Erwartete Salden **nur bei Buchungsmodell mit Anfangssalden**: Giro 1.462,66 EUR; Bargeld 125,00 EUR; Gesamt 1.587,66 EUR. Umbuchung verändert Gesamtsaldo nicht. Fixkostenplanung darf nicht automatisch als Ausgabe zählen, solange keine Buchung erfolgt.

**Ergänzende Sprachvorschau-Abnahme:** [17 konkrete Expo-/Geräteprüffälle V01–V17](SPRACHEINGABE-EXPO-GERAETEABNAHME.md), alle derzeit `NOT_RUN`. Diese Tests müssen zusätzlich zu A01–A08 auf den vorgesehenen Geräten ausgeführt werden; statische Node.js-Tests gelten nicht als Geräteabnahme.

## A – Lokale mobile App (iOS/Android)
| ID | Schritte | Erwartung | Status |
|---|---|---|---|
| A01 | Neu installieren, Testhaushalt anlegen, App schließen/öffnen | Haushalt dauerhaft vorhanden | NOT_RUN |
| A02 | Einnahme +1.000 EUR, Ausgabe −12,34 EUR erfassen, Neustart | Einträge genau einmal, korrekte Cent-Beträge | NOT_RUN |
| A03 | Giro→Bargeld 25 EUR umbuchen, dann stornieren | Salden und Journal konsistent, kein doppelter Aufwand | NOT_RUN |
| A04 | Monatsbudget 200 EUR, Monat wechseln | Zuordnung und Summen korrekt, keine Übernahmefehler | NOT_RUN |
| A05 | Fixkostenplan 300 EUR anlegen und echte Zahlung separat buchen | Keine Doppelzählung Plan/Buchung | NOT_RUN |
| A06 | JPG/PDF zu Buchung anhängen, App neustarten, öffnen | Originale unverändert und abrufbar | NOT_RUN |
| A07 | Privat A→Demo→Gemeinsam AB→Privat A wechseln | Keine Datenvermischung, auch bei Hintergrundprüfung | NOT_RUN |
| A08 | Falsche Eingaben, Doppeltippen auf Speichern, App-Abbruch | Kein stiller Datenverlust, keine Doppelbuchung | NOT_RUN |

## B – Backup und Restore (Freigabeblocker)
| ID | Schritte | Erwartung | Status |
|---|---|---|---|
| B01 | Vollbackup des synthetischen Haushalts exportieren | Datei vorhanden, Version/Größe/Hash dokumentiert | NOT_RUN |
| B02 | Backup in getrenntem Gerät/Testprofil importieren | Haushalte, Einträge, Salden, Kategorien, Belege identisch | NOT_RUN |
| B03 | Nach Restore App/Browser neu starten | Wiederhergestellte Daten bleiben konsistent | NOT_RUN |
| B04 | Beschädigtes/abgeschnittenes Backup importieren | Klare Fehlermeldung; vorherige Daten unverändert | NOT_RUN |
| B05 | Restore unterbrechen, danach wiederholen | Kein Doppelimport, kein beschädigter Zielzustand | NOT_RUN |
| B06 | Fehlende Datei, Speichermangel und ungültiger Dateipfad | Sicherer Abbruch, keine Löschung | NOT_RUN |

## C – Browser-Demo (separater Datenbestand)
| ID | Schritte | Erwartung | Status |
|---|---|---|---|
| C01 | Demo in Safari öffnen, fiktive Buchung, Reload | Lokale Demodaten korrekt erhalten | NOT_RUN |
| C02 | Zwei Tabs parallel öffnen und speichern | Kein stilles Überschreiben; Konflikt-/Recovery-Verhalten geprüft | NOT_RUN |
| C03 | Offline/Online, Seitenabbruch und Wiederanlauf | Keine unerklärten Duplikate oder Datenverluste | NOT_RUN |
| C04 | Browserdaten löschen | Verständlicher Hinweis: Demo-Speicher ist lokal, kein Serverbackup | NOT_RUN |

## D – Backend / Mehrbenutzer (nur isolierte Testdaten)
| ID | Schritte | Erwartung | Status |
|---|---|---|---|
| D01 | A/B registrieren, einladen, gemeinsame Buchung anlegen | Nur berechtigte Nutzer sehen gemeinsame Daten | NOT_RUN |
| D02 | Private Buchung von A; B/Unbeteiligter ruft Snapshot ab | Private Inhalte bleiben unsichtbar | NOT_RUN |
| D03 | A offline bearbeiten, B parallel bearbeiten, synchronisieren | Versionskonflikt explizit, kein stilles Überschreiben | NOT_RUN |
| D04 | Anfrage absenden, Antwortverlust simulieren, mit gleicher ID wiederholen | Genau ein Effekt, Receipt/Quittung korrekt | NOT_RUN |
| D05 | Mitglied B entziehen, erneute Requests/Offline-Outbox | Zugriff verweigert, keine privaten Daten ausgeliefert | NOT_RUN |
| D06 | Alte DELETE-Aufrufer und neue versionierte Löschung | Keine Umgehung von Versionsschutz | NOT_RUN |

## Originaltests vor E2E
1. Auf exakt dokumentiertem `main`: `cd backend && npm test`. Das Paket enthält neun benannte Node-Testdateien, u. a. `test.js`, `snapshot.test.js`, `sync-receipts.test.js`. Sie prüfen Teilaspekte von ACL, Snapshots und Receipts; **keine Geräte-E2E-Abnahme**.
2. Auf exakt dokumentiertem Entwicklungsbranch: `node backend/phase2-check.cjs`; Lauf und Exitcode protokollieren.
3. Hygiene-Selbsttest: `node --test scripts/audit-repository-hygiene.test.cjs`.
4. Gesamtes Arbeitsbaum-Inventar: `node scripts/audit-repository-hygiene.cjs > hygiene-report.json`. Vor Löschen alle Treffer gegen Aufrufer/Restore prüfen.

## Abnahmeformular
| ID | Branch+SHA | Gerät/OS | Soll | Ist | Ergebnis | Beleg/Fehler |
|---|---|---|---|---|---|---|
| | | | | | NOT_RUN | |

**Freigaberegel:** Ein Bereich wird nur als abgenommen markiert, wenn seine konkreten Fälle auf der tatsächlichen Zielumgebung erfolgreich waren, inklusive Negativtests. Bei `FAIL` oder `BLOCKED` keine Gesamtfreigabe. Backup-Restore und Datenschutz sind Pflicht-Gates. Jede Behebung bekommt einen Regressionstest und erneuten E2E-Lauf.

## Erste Code-zu-Test-Zuordnung (GitHub main, lesend geprüft)
- `backend/test.js`: HTTP-Registrierung, Einladung, Berechtigungen und Entzug über lokalen Testserver.
- `backend/snapshot.test.js`: private vs. gemeinsame Daten, Authentifizierung und Snapshot-Sichtbarkeit.
- `backend/sync-receipts.test.js`: verlorene Antwort, Quittungen und Trennung von Benutzerkonten.
- `mobile/package.json`: Expo-Startskripte, **kein** eigener Geräte-E2E-Befehl oder installierbarer Release-Build.
- Daher kann ein grüner `npm test` im Backend nicht die A-/B-/C-Gerätetests ersetzen.

**Nächster Arbeitsschritt:** Originaltests auf vollständigem Checkout, dann A01/A02 und B01/B02 mit dokumentierten Testgeräten. Vorher keine Behauptung eines erfolgreichen Gesamt-E2E-Laufs.

## Testprioritäten und grober personeller Aufwand (Planungsstand 21.11.2026)
- **P0 Originalquellen und Automatik:** vollständiger GitHub-Checkout, `cd mobile && npm run test:refresh-race`, `npm run test:all`, `cd backend && npm test`. Aktuell **BLOCKED** (DNS im verfügbaren Container). Bereits im Entwicklungsbranch hinzugefügte vier Demo-/Geschäfts-Mocktests plus 16 Source-Assertions sind **20/20 isoliert PASS**, zählen **nicht** als Node-Abnahme.
- **P0 Datenverlust/Privatsphäre:** A02/A03/A07/A08, B01–B06, D02/D04/D05 zuerst; durch echte iOS-/Android-, Browser- und Backend-Tests bestätigen, nicht mit einem anderen Datenbestand ersetzen.
- **P1 Funktions- und Browser-Baseline:** restliche A01–A06, C01–C04, D01/D03/D06, anschließend 17 Sprachvorschau-Gerätefälle aus der separaten Anleitung.
- **Aufwandsschätzung (keine Zusage):** Unter Annahme vollständiger Originalquellen, zwei Testgeräte, lauffähiger Builds, synthetischer Testdaten und eines Testbackends ca. **5–10 Personentage** für automatisierte Originaltests und die hier definierten A–D-Fälle. Nicht eingeschlossen sind unvorhergesehene Fehlerbehebungen, Release-/Datenschutzabnahme und etwaige Verzögerungen bei Lockdatei, iOS-Bundle-ID, Signierung oder Testbackend. Ohne diese Voraussetzungen gibt es keinen belastbaren Endtermin.
- **Status:** A01–A08, B01–B06, C01–C04, D01–D06 bleiben **NOT_RUN**; weder diese Priorisierung noch die Aufwandsschätzung ändern einen Fall zu PASS.
