# Eigenständiges Finanzmodell und Produktarchitektur

## Ziel
Keine bloße Kategorien-App: Das System erklärt Geldbestand, Geldbewegung, Verpflichtung und Planung getrennt, nachvollziehbar und für Menschen ohne Finanzfachwissen.

## Vier getrennte Ebenen
1. **Bestand**: Konten, Anfangssalden, dokumentierte Saldenkorrekturen, Stichtage. Manuelle Konten für jede Bank; Bank-API optional.
2. **Bewegung**: tatsächliche Einnahme, Ausgabe, Rückerstattung, Umbuchung, Storno. Jede Bewegung besitzt eine stabile ID, Datum, Betrag in Cent, Quelle/Ziel und ggf. Kategorie/Beleg. Umbuchungen sind kein Konsum.
3. **Verpflichtung**: Fälligkeiten, Fixkosten, Raten und offene Rechnungen. Eine geplante Zahlung ist noch keine gebuchte Bewegung. Zahlungserfüllung verweist auf eine konkrete Bewegung.
4. **Planung**: Budgets, Sparziele, Rücklagen, verfügbare Mittel. Pläne verändern den Kontostand nicht. Nur reale Bewegungen verändern den Geldbestand.

## Invarianten, die die Software durchsetzen muss
- Alle Geldbeträge werden als sichere ganzzahlige Centwerte verarbeitet; keine Fließkomma-Summen.
- Jede bestätigte Geldbewegung wird atomar gebucht oder gar nicht.
- Ein idempotenter Vorgangsschlüssel verhindert Doppelbuchung bei Wiederholung, Timeout und Neustart.
- Bei einer internen Umbuchung bleibt die Summe der beiden Konten gleich.
- Eine Stornierung kann nur einmal erfolgen und bewahrt den ursprünglichen Verlauf.
- Ein Beleg darf eine Buchung dokumentieren, aber niemals allein eine zweite Ausgabe auslösen.
- Fixkostenplanung und Zahlung werden nicht addiert, als seien beides tatsächliche Ausgaben.
- Ausgeblendete Module behalten ihre Daten und verändern keine Auswertung.
- Jede Kennzahl kann ihre Berechnungsgrundlage offenlegen.
- Gemeinsame und private Haushaltsdaten sind strikt getrennt; Teilen ist ausdrücklich zu bestätigen.

## Zielmodell für das Journal
Ein unveränderliches Bewegungsjournal mit `operation_id`, `household_id`, `booked_on`, `type`, `amount_cents`, `source_account_id`, `target_account_id`, `reversal_of`, `status`, `description`. Konto-Salden werden aus einem geprüften Anfangssaldo plus Bewegungen und expliziten Korrekturen erklärt. Vorhandene Tabellen werden migriert statt stillschweigend ersetzt. Alte Buchungen ohne Konto bleiben historische statistische Buchungen und werden nicht rückwirkend automatisch abgebucht.

## Bedienkonzept
- Startseite: Kontostände, tatsächlich frei verfügbarer Betrag, nächste Fälligkeiten, letzte Buchungen; jede Zahl mit Erklärung.
- Einfache Erfassung: Einnahme, Ausgabe, Umbuchung, Rückerstattung, Storno – jeweils mit klarer Auswirkung.
- Personalisierung: Module, Reihenfolge und Detailgrad wählbar; Ausblenden löscht nichts.
- Kategorien: nützliche Vorschläge, aber nicht Voraussetzung für Kontostandsverständnis; eigene Kategorien und Filter.
- Bankneutral: jede Bank manuell erfassbar, inklusive österreichischer Institute; keine versprochene automatische Anbindung.

## Abnahmeszenarien
| Szenario | Erwartung |
| --- | --- |
| Konto -200 €, Eingang 100 € | Neuer Saldo -100 € |
| Giro 500 €, Sparen 200 €, Umbuchung 80 € | 420 € und 280 €; Summe 700 € |
| Miete 800 € geplant, noch nicht bezahlt | Keine tatsächliche Ausgabe, offene Verpflichtung 800 € |
| Miete 800 € bezahlt | Genau eine Ausgabe 800 €, Verpflichtung erfüllt |
| Wiederholung derselben Speicheranfrage | Dieselbe Buchungs-ID, keine zweite Saldoänderung |
| Ausgabe mit Kassenbon | Eine Ausgabe und ein verknüpfter Beleg |
| Storno einer Ausgabe | Exakte Gegenbewegung; keine zweite Stornierung |
| Manuelle Saldenkorrektur | Separater Audit-Eintrag, keine fingierte Einnahme |
| Modul ausgeblendet | Daten und Summen unverändert |
| Partnerkonto privat | Keine automatische Freigabe |

## Reihenfolge der großen Umsetzungspakete
**A. Integrität:** persistente Idempotenz, SQLite-Integrationstests, Buchungs-/Storno-Transaktionen und Migrationsprüfung.
**B. Verpflichtungen:** Fixkosten als Plan, Fälligkeit, Zahlung und Status ohne Doppelzählung.
**C. Erklärbarkeit:** Kontoabgleich, Kennzahlen-Herkunft, Rückerstattungen und Filter.
**D. Alltag:** Startseite, individuelle Module, Kategorien, verständliche Fehlermeldungen.
**E. Verlässlichkeit:** Beleg-Backup, Wiederherstellung, iPhone-Tests, Zwei-Geräte-Synchronisation.

## Status
Dieses Dokument ist die technische Zielarchitektur. Die aktuelle App besitzt bereits Teilfunktionen für Kontobuchungen, Umbuchungen, Sparziele, Kategorien, Belege und Modulsichtbarkeit. Sie erfüllt **noch nicht** alle genannten Invarianten, insbesondere fehlen persistente Idempotenz, umfassende SQLite-Integrationstests, vollständige Verpflichtungslogik und End-to-End-Abnahme.
