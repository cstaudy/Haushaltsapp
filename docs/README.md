# Dokumentation – ein Einstieg, klare Zuständigkeiten

**Aktueller Arbeitsstand:** Entwicklungsprototyp, keine Freigabe für echte Finanzdaten. Die drei Datenwelten (Browser-Demo, Mobile-SQLite, Backend-SQLite) sind getrennt. Keine GitHub Actions, kein Deploy, kein Merge nach `main` ohne ausdrückliche Freigabe.

## Themenordner – zentrale Navigation

- [Planung und aktueller Status](planung/README.md)
- [Architektur, Backend, Datensicherheit](architektur/README.md)
- [Tests und Abnahme](tests/README.md)
- [Installation und Geräte](anleitungen/README.md)
- [Funktionen: Browser, 30 Tage, Sprache, OCR, Konten](funktionen/README.md)

Die Themenordner bündeln den **aktuellen Einstieg**. Bestehende technische Fachdateien liegen vorerst an ihren bisherigen Pfaden, damit Links, Render-/Browser-Testpfade und GitHub-Verweise nicht versehentlich brechen. Physisches Verschieben erfolgt erst nach Link-/Deployment-Prüfung.

## Verbindliche Dokumente

| Thema | Einzige aktuelle Referenz |
|---|---|
| Gesamtplan, aktueller Status, Risiken und nächste Schritte | [Gesamtentwicklungsplan](GESAMTENTWICKLUNGSPLAN-UND-CHAT-UEBERGABE.md) |
| Produktgrenzen und Architektur | [Produktprinzipien](produktprinzipien-und-qualitaetskriterien.md) · [Finanzmodell](finanzmodell-und-produktarchitektur.md) |
| Backend-/Sync-Verträge | [API-Vertrag](API-VERTRAG-V1.md) · [Konten und Sync](ARCHITEKTUR-KONTEN-UND-SYNC.md) |
| Automatisierte Node-, Backend- und SQLite-Tests | [Offline-Testumgebung](TESTUMGEBUNG-OFFLINE-NODE-SQLITE-BACKEND.md) |
| Geräte-, Browser- und Restore-Abnahme | [E2E-Testprotokoll](E2E-ABNAHME-TESTPROTOKOLL.md) |
| Native Builds | [Build- und Geräteabnahme](INSTALLIERBARE-APP-BUILD-ABNAHME.md) |
| Sprachfunktionen auf Geräten | [Sprach-Abnahme](SPRACHEINGABE-EXPO-GERAETEABNAHME.md) |
| Bestehende Browser-Testoberflächen | [browser-test/](browser-test/) · [demo/](demo/) (Assets, keine überflüssigen Berichte) |

## Bereinigungsstand
- Historische Phase-1-Testjournale und Phase-2-Übergabeberichte wurden aus dem aktuellen Branch entfernt; ihre früheren Fassungen bleiben in Git erhalten.
- Die zwei technischen Phase-1-Speicherverträge bleiben vorerst, weil sie sicherheitsrelevante Grenzen beschreiben. `PHASE3-MEIN-SPEICHER-KONZEPT.md` und `VEREINFACHUNG-PRIVAT-UND-MONATSDATEIEN.md` wurden auf die aktuellen Vertragsregeln gekürzt.
- Aktuelle, eigenständige Architektur-, Produkt- und Abnahmeunterlagen bleiben erhalten. `docs/browser-test/` und `docs/demo/` sind **ausführbare Browser-Assets**, keine überflüssigen Textberichte.
- Die Löschung alter Markdown-Dateien reduziert die Größe des aktuellen Arbeitsbaums, **nicht** automatisch den gesamten Git-Verlauf oder GitHub-Actions-Minuten.
- GitHub Actions: sieben vorhandene Workflows, automatische Trigger in einzelnen Workflows; Verbrauch/Abrechnung über die bestehende Repository-Verbindung nicht abrufbar. Vor erneutem Einsatz unter GitHub **Settings → Billing and licensing → Usage** und **Actions** den Verbrauch und Abrechnungszeitraum prüfen. Keine manuellen Läufe gestartet.

## Regeln gegen neue Doppelungen

1. Neue Statusmeldungen nur im **Gesamtentwicklungsplan**, nicht in mehreren Übergaben.
2. Neue Testergebnisse nur im zuständigen Testprotokoll und eine kurze Statusreferenz im Gesamtplan.
3. Pro Thema genau eine aktuelle Anleitung; historische Ergebnisse über Git-Commits statt fortlaufender Kopien.
4. Dateien nicht allein nach ähnlichen Namen löschen: erst Referenzen, Testabdeckung und eindeutigen Inhalt prüfen.
5. `mobile/`, `backend/`, `public-demo/`, `scripts/` und `tests/` enthalten ausführbaren Code oder Testdaten und werden nicht als Dokumentationsduplikate behandelt.
