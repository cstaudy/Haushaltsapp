# Haushaltsapp

Private Entwicklung einer persönlichen und gemeinsamen Haushalts-Finanzapp für iPhone und Android. **Entwicklungsprototyp – nicht für echte Finanzdaten freigegeben.**

## Produktidee

Klare Trennung von Kontoständen, tatsächlich gebuchten Geldbewegungen, Verpflichtungen und Planungen. Umbuchungen sind keine Ausgaben. Österreichische Banken lassen sich auch ohne automatische Bankanbindung manuell erfassen.

## Aktueller Stand

- Expo-/React-Native-App unter [mobile/](mobile/) mit lokaler SQLite-Datenbank.
- Einnahmen, Ausgaben, Kategorien, Budgets, Fixkosten, Sparziele und Buchungsjournal.
- Kontogebundene Buchungen, Umbuchungen, Storno und protokollierte Kontostandskorrekturen.
- Foto-/PDF-Belege an Buchungen; keine automatische Texterkennung.
- Getrennter lokaler Beispielhaushalt über **Mehr → Demo-Haushalt öffnen**.
- Vorgangsschlüssel für ausgewählte Buchungen und Umbuchungen; kein vollständiger Duplikatschutz für alle Wege.
- Automatisierte Cent-Rechen-, Beleg- und Datenbank-Schutzprüfungen in [GitHub Actions](.github/workflows/mobile-unit-tests.yml).

## Ausprobieren

Die native App benötigt derzeit einen lokalen Expo-Entwicklungsserver. Ein dauerhaft öffentlich gehosteter Browser-Demolink und ein TestFlight-Build stehen noch nicht bereit. Siehe [Testanleitung](docs/testfreigabe-und-demo.md). Bitte nur erfundene Testdaten verwenden.

## Dokumentation

**Bei jedem Entwicklungsschritt fortschreiben:** [Projektübergabe](docs/UEBERGABE.md) und [Entwicklungsplan](docs/ENTWICKLUNGSPLAN.md). Diese beiden Dateien ermöglichen den direkten Wiedereinstieg in einem neuen Chat.

- [Finanzmodell und Architektur](docs/finanzmodell-und-produktarchitektur.md)
- [Produktprinzipien und Qualitätskriterien](docs/produktprinzipien-und-qualitaetskriterien.md)
- [Testfreigabe und Demo](docs/testfreigabe-und-demo.md)
- [Mobile-App und Entwicklungsgrenzen](mobile/README.md)

## Noch offen

SQLite-Integrationstests, bestätigter iPhone-Build, geräteübergreifende Synchronisation, sichere Backups und Wiederherstellung, konsistente Mehrbenutzer-Berechtigungen und öffentlich erreichbare Browser-Demo. Vorhandene lokale und servergestützte Entwicklungsansätze bilden noch keine produktive Synchronisierung.

## Sicherheit

Keine echten Bank- oder Finanzdaten für Tests verwenden. Keine Passwörter, Tokens oder Umgebungsdateien mit Geheimnissen committen.
