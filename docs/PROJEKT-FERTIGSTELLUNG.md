# Projekt fertigstellen – gemeinsame technische Leitlinie

Stand: 16.11.2026. Dies ist der verbindliche Arbeitsplan für die nächste Entwicklung. **Kein Produktions- oder Sicherheitsfreigabestatus.**

## Produktziel

Eine einfach bedienbare Haushaltsplanungs-App für zwei Personen mit getrennten privaten Daten und genau einem gemeinsam nutzbaren Haushalt. Einnahmen, Ausgaben, Budgets, Kategorien, Abos und Fixkosten; später als native iPhone-App im App Store möglich. **Keine Bankanbindung, Überweisungen oder Zahlungsinitiierung.** Nur freiwillige manuelle Kontonamen und Planungsstände.

## Zwei Auslieferungswege, ein Datenmodell

- **Jetzt kostenlos:** Browser-PWA in `docs/browser-test/`, als Home-Screen-App über HTTPS nutzbar. Derzeit reine lokale Demo ohne Anmeldung oder Synchronisierung.
- **Später nativ:** Expo/React Native unter `mobile/`; native SQLite-Daten. Ein Apple-Developer-Konto ist für die reguläre App-Store-Veröffentlichung nötig.
- **Gemeinsames Backend:** `backend/` enthält Entwicklungs-API mit Authentifizierung, privaten Buchungen, Haushalten und Einladungen. Es ist noch nicht für öffentliche Bereitstellung gehärtet.
- **Architekturregel:** Browser- und native Oberfläche sind getrennte Implementierungen. Gemeinsame API-Verträge und Geschäftsregeln werden bewusst dokumentiert und getestet; nicht behaupten, dass beide Oberflächen automatisch identisch sind.

## Reihenfolge bis zur ersten gemeinsamen Nutzung

1. **Demo stabilisieren:** PWA-Shell und Backend automatisch testen. Nur fiktive Werte, kein Live-Hosting ohne Freigabe.
2. **PWA-Datenmodell:** Browser-Demo klar von echten Daten trennen. Gemeinsame API-Verträge für Benutzer, Haushalt, Buchung, Kategorien und Budgets definieren.
3. **Zwei-Konten-Anmeldung:** Einladungs- und Rollenfluss in Browser und nativer App implementieren. Passwörter nie in lokalen Demo-Speicher schreiben.
4. **Datenschutz:** Private Buchungen ausschließlich Eigentümer; gemeinsam sichtbare Einträge explizit freigeben. Vorhandene Sonderregel `private_shared_funds` (Betrag/Datum sichtbar) fachlich klären und absichern.
5. **Synchronisierung:** HTTPS, sichere Sessions, Konfliktregeln, Idempotenz, Wiederherstellung und Offline-Strategie.
6. **Online-Test:** Separat gehostete PWA mit Testdaten, privates GitHub-Repository bleibt privat. Hosting-/Datenbank-Anbieter und Konten erst nach Nutzerfreigabe verbinden. Kostenlos-Tarife sind nicht automatisch dauerhaft verfügbar.
7. **Abnahme:** Zwei reale iPhones, zwei echte Testidentitäten, Privatsphäre-Matrix, Offline/Online, Datenexport, Backups, Barrierefreiheit und Sicherheitsprüfung.
8. **Spätere Veröffentlichung:** Native iOS-Buildpipeline, Bundle-ID, Apple-Signierung, TestFlight, Datenschutzangaben, App-Store-Review. Keine automatische App-Store-Zulassung.

## Definition of Done für jede Änderung

- Codeänderung mit nachvollziehbarem GitHub-Commit.
- Passende Tests ergänzen oder begründen, warum noch keine ausführbar sind.
- **Bei jeder Aktualisierung** `docs/UEBERGABE.md` und `docs/ENTWICKLUNGSPLAN.md` fortschreiben: Datum, Commit-IDs, Dateien, Ergebnis, tatsächlich ausgeführte Tests, offene Risiken und nächste Schritte.
- Keine Zugangsdaten, echten Finanzdaten oder Secrets im Repository.
- Keine öffentliche Bereitstellung ohne ausdrückliche Freigabe.

## Aktuelle Grenzen

Es gibt noch **keinen HTTPS-Demolink**, keinen gemeinsam synchronisierten Haushalt in der PWA, keine verifizierte iPhone-Installation, keine zwei real angelegten Testkonten und keine Produktionsfreigabe. Die CI-Workflows sind Prüfmechanismen, kein Beweis für bestandene Tests, solange ihre Läufe nicht kontrolliert wurden.

## Wiedereinstieg in einem neuen Chat

Repository: `cstaudy/Haushaltsapp` (privat). Zuerst `docs/UEBERGABE.md`, `docs/ENTWICKLUNGSPLAN.md` und dieses Dokument lesen. Danach offene CI-Läufe prüfen, den kleinsten nächsten Meilenstein implementieren, Tests ausführen und **beide** Übergabedokumente im selben Entwicklungsschritt aktualisieren.
