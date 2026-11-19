# Produktstrategie und Qualitätsmaßstab – Haushaltsapp

**Stand:** 19.11.2026 · **Status:** verbindliche Zielplanung, keine Aussage über bereits fertige Funktionen oder bestandene Tests.

## Produktvision
Eine leicht verständliche deutschsprachige, iPhone-zentrierte Haushaltsapp ohne verpflichtende Bankverbindung oder Abonnement. Sie hilft vor einer Ausgabe zu erkennen, wie viel nach bestätigten Einnahmen, tatsächlichen Ausgaben und geplanten Fixkosten noch verfügbar ist. Vorschläge sind keine Buchungen. Zunächst zwei private Zugänge; gemeinsamer Haushalt erst nach ausdrücklicher Freigabe und gesicherter Rechteprüfung.

## Anregungen aus vergleichbaren Anwendungen (keine Übernahme fremder Designs)
- **YNAB:** zweckgebundene Monatsbudgets, Sparziele, Zuordnung von Zahlungsempfängern und verständliche Budgetreste. Für uns: Plan/Ist sauber trennen, niemals nicht vorhandenes Geld als verfügbar ausweisen.
- **Actual Budget:** lokale Datenhaltung, kontrollierte Synchronisierung und Datenschutz. Für uns: local-first, verifizierbare Sicherung und Wiederherstellung; Verschlüsselung erst behaupten, wenn nachgewiesen.
- **Wallet by BudgetBakers:** übersichtliche Konten, Einnahmen, Ausgaben, Statistiken und Fixkosten. Für uns: eine ruhige zentrale Übersicht statt verstreuter Funktionen.
- **Goodbudget:** leicht verständliche Budget-Umschläge und gemeinsames Planen. Für uns: Restbeträge pro Kategorie, später freiwillige Haushaltsfreigabe.
- **Money Manager:** schnelle Erfassung, Kalender und Belegbilder. Für uns: iPhone-Fotoablauf und sichere, explizite Belegsicherung.

## Verbindliche Prioritäten und Abnahme

### P0 – Zuverlässigkeit, Datenschutz und Testbarkeit
- PDF-/CSV-Import mit synthetischen mehrseitigen Testdateien, eindeutiger Herkunft, Konto-/Monatszuordnung, Warnungen bei unlesbaren Zeilen und formatübergreifender Dublettenprüfung.
- Keine Buchung ohne ausdrückliche Bestätigung; bei unklaren Beträgen kein stilles Raten. Integer-Cent, Storno und Umbuchungen korrekt behandeln.
- Belegfotos und Originale nicht ungefragt hochladen; Export, gezieltes Löschen, Backup und Restore testen.
- Lokale Tests ohne Render/GitHub Actions ausführbar machen und deren tatsächliche Ergebnisse dokumentieren. Gescheiterte CI vor Runnerstart sind keine App-Testresultate.
- Bis zur Sicherheitsfreigabe ausschließlich künstliche Testdaten; keine Echtdaten auf öffentlicher Vorschau.

### P0 – Kassenbon-Assistent fürs iPhone
1. Kamera oder Mediathek/Dateien auswählen, unterstützte Bildformate und Fehlerfälle erklären.
2. Text lokal erkennen, soweit verfügbar; bei Offline-/OCR-Ausfall manuelle Eingabe anbieten.
3. Geschäft, Datum, Gesamtbetrag und optional Steuer als getrennte **Vorschläge** anzeigen; mehrere Summen oder schlechte OCR als unsicher markieren.
4. Vorschläge editierbar machen und Kategorie empfehlen; ausdrücklich bestätigen lassen.
5. Nur nach Bestätigung speichern, Quelle und Beleg erhalten; optional später mit Bankbuchung abgleichen, niemals doppelt zählen.
**Abnahme:** iPhone-Kamera/Dateien, schlechte Fotos, falsche Summen, Abbruch und manuelle Eingabe geprüft; kein unbeabsichtigtes Speichern.

### P1 – Dashboard „Was bleibt übrig?“
- Sichtbar getrennt: bestätigter Saldo, gebuchte Einnahmen/Ausgaben, geplante Fixkosten, verbleibendes Monatsbudget, Sparziele und Prognose.
- Verständliche Kategorien, Monatswechsel, Filter, leere Zustände, zugängliche große Bedienelemente und Einhandbedienung.
- Keine Addition von CSV/PDF-Zwischensummen und keine Doppelzählung zwischen Beleg, Bankbuchung und Fixkostenplan.
**Abnahme:** Beispielmonate mit Einnahmen, Umbuchungen, Rückerstattungen, fehlenden Daten und überzogenem Budget ergeben nachvollziehbare Werte.

### P1 – Fixkosten- und Budget-Assistent
- Wiederkehrende Zahlungen, Fälligkeiten, Abos, Kündigungsfristen, Sparziele und Budgetreste.
- Erkennung aus Auszügen ausschließlich als Vorschlag; Plan und tatsächliche Buchung getrennt und abgeglichen.
**Abnahme:** Kein Doppelzählen, Korrektur und Storno nachvollziehbar.

### P2 – Geschützter gemeinsamer Haushalt
- Zwei getrennte Identitäten, serverseitige Rechte, ausdrückliche Freigabe, Widerruf, Konfliktlösung und Zwei-iPhone-Test.
- Kein öffentlicher Pilot mit Echtdaten ohne nachgewiesene Sicherheit.

## Qualität und Kosten
- Pro Änderung: kleines Arbeitspaket, Positiv-/Negativ-/Grenzfalltests, tatsächlicher lokaler Testlauf, Dokumentation in Fahrplan, Entwicklungsplan und Übergabe.
- Für Releases zusätzlich Safari/iPhone-Test, Offline-/Cache-Test, Backup-/Restore-Test, Sicherheitsprüfung und dokumentierte Freigabe.
- Kein zusätzlicher Render-Dienst, keine kostenpflichtige OCR-/KI-API, keine kostenpflichtigen Codespaces und kein Tarifupgrade ohne vorherige Zustimmung. Kostenlose Software kann trotzdem Nutzungsgrenzen bei Hosting haben.
- GitHub-Entwicklungszweig und stabile Live-App bleiben getrennt. Bei blockierten GitHub Actions lokal testen; fehlende Testnachweise nicht als „bestanden“ darstellen.

## Nächste Umsetzungsschritte
1. Unabhängigen lokalen Testlauf für bestehenden PDF-/CSV- und Beleg-Code nachweisen.
2. Kassenbon-Erkennung bei mehrdeutigen Gesamtbeträgen absichern und Prüfung/Bestätigung auf iPhone vereinfachen.
3. Monatsübersicht mit nachweisbar korrekter Plan/Ist/Rest-Logik aufbauen.
4. Fixkosten und Budget-Wächter ergänzen; danach private Zwei-Personen-Synchronisierung absichern.
