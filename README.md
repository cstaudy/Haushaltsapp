# Haushaltsapp

Private Entwicklung einer persönlichen und gemeinsamen Haushaltsplanungs-App für iPhone und Android. **Entwicklungsprototyp – nicht für echte Finanzdaten freigegeben.**

## Verbindlicher Produktumfang

**Haushaltsplanung, keine Banking-App.** Einnahmen, Ausgaben, Budgets, Fixkosten und Abos werden privat oder ausdrücklich gemeinsam geplant und erfasst. Keine Überweisungen, keine Zahlungsaufträge und keine automatische Bankanbindung. Banknamen und Kontostände sind höchstens freiwillige manuelle Planungshilfen. Zwei getrennte persönliche Zugänge und ein gemeinsamer Haushalt sind das Ziel; geräteübergreifende Kopplung ist noch nicht freigegeben.

## Bestehender technischer Stand

Klare Trennung von Kontoständen, tatsächlich gebuchten Geldbewegungen, Verpflichtungen und Planungen. Umbuchungen sind keine Ausgaben. Österreichische Banken lassen sich auch ohne automatische Bankanbindung manuell erfassen.

## Aktueller Stand

- Expo-/React-Native-App unter [mobile/](mobile/) mit lokaler SQLite-Datenbank.
- Einnahmen, Ausgaben, Kategorien, Budgets, Fixkosten, Sparziele und Buchungsjournal.
- Historisch implementierte lokale Kontobuchungen, interne Umbuchungs-Rechenlogik, Storno und protokollierte Kontostandskorrekturen. Diese lösen keine echten Banküberweisungen aus und sind nicht der Produktfokus.
- Foto-/PDF-Belege an Buchungen; keine automatische Texterkennung.
- Getrennter lokaler Beispielhaushalt über **Mehr → Demo-Haushalt öffnen**.
- Vorgangsschlüssel für ausgewählte Buchungen und Umbuchungen; kein vollständiger Duplikatschutz für alle Wege.
- Cent-Rechen-, Beleg- und Datenbank-Schutzprüfungen sind als lokale Tests vorhanden; GitHub Actions werden für dieses Projekt nicht verwendet.

## Ausprobieren

Die **öffentliche, rein statische Beispiel-Demo** ist unter [haushaltsplaner-vorschau.onrender.com](https://haushaltsplaner-vorschau.onrender.com) bereitgestellt (Quellcode: [public-demo/](public-demo/)). Sie speichert nur lokale Demodaten im jeweiligen Browser; **kein Login, keine Synchronisierung, keine echten Konten**. Die Bedienung auf echten iPhones ist noch nicht abgenommen. Eine getrennte [lokale Browser-Vorschau](docs/browser-test/index.html) liegt weiterhin im privaten Repository. Die native App benötigt derzeit einen lokalen Expo-Entwicklungsserver; ein TestFlight-Build steht noch nicht bereit. Siehe [Testanleitung](docs/testfreigabe-und-demo.md). Bitte nur erfundene Testdaten verwenden.

## Dokumentation

**Aktueller Einstieg für jeden neuen Chat:** [Gesamtentwicklungsplan und Chat-Übergabe](docs/GESAMTENTWICKLUNGSPLAN-UND-CHAT-UEBERGABE.md). Die [historische Projektübergabe](docs/UEBERGABE.md) und der [historische Entwicklungsplan](docs/ENTWICKLUNGSPLAN.md) bleiben als Referenz erhalten, sind aber nicht der aktuelle Aufgabenstatus.

- [Finanzmodell und Architektur](docs/finanzmodell-und-produktarchitektur.md)
- [Produktprinzipien und Qualitätskriterien](docs/produktprinzipien-und-qualitaetskriterien.md)
- [Testfreigabe und Demo](docs/testfreigabe-und-demo.md)
- [Mobile-App und Entwicklungsgrenzen](mobile/README.md)

## Noch offen

SQLite-Integrationstests, bestätigter iPhone-Build, geräteübergreifende Synchronisation, sichere Backups und Wiederherstellung, konsistente Mehrbenutzer-Berechtigungen und geräteübergreifend gekoppelte Pilot-App. Die öffentliche statische Demo ersetzt keine Synchronisierung. Vorhandene lokale und servergestützte Entwicklungsansätze bilden noch keine produktive Synchronisierung.

## Sicherheit

Keine echten Bank- oder Finanzdaten für Tests verwenden. Keine Passwörter, Tokens oder Umgebungsdateien mit Geheimnissen committen.

## Lokale Tests ohne GitHub Actions

Voraussetzung: **Node.js 22 oder neuer** und ein lokaler Checkout des Repository-Branches. Im Verzeichnis `mobile/`:

```bash
npm run test:cleanup  # Vier Node-Suiten: Audit, Recheck, SQLite und asynchroner Inventurleser
npm run test:all      # Vollständiger bestehender Backend-/Mobile-Testläufer
```

Die Testläufe sind lokal und starten keine GitHub Actions. `test:cleanup` verwendet `node:sqlite` und **keine** Expo-SQLite-Gerätelaufzeit. Ein erfolgreicher Node-Testlauf ist deshalb noch keine Smartphone-Freigabe. Die automatische Löschung lokaler Dokumente nach 30 Tagen ist weiterhin deaktiviert.


## Schreibgeschützte GitHub-Hygieneprüfung

Mit Node.js 22+ im vollständigen Checkout: `node scripts/audit-repository-hygiene.cjs > hygiene-report.json`. Das Skript listet byteidentische Dateien anhand SHA-256 und die größten Textdokumente; es löscht nichts. Der Bericht allein beweist **nicht**, dass Duplikate ungenutzt sind. Vor einer Bereinigung Aufrufer, Restore-Kompatibilität und Tests prüfen. Die JSON-Ausgabe lokal behalten und nicht ungeprüft committen.
