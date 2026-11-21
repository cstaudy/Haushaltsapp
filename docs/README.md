# Dokumentation – ein Einstieg, klare Zuständigkeiten

**Aktueller Arbeitsstand:** Entwicklungsprototyp, keine Freigabe für echte Finanzdaten. Die drei Datenwelten (Browser-Demo, Mobile-SQLite, Backend-SQLite) sind getrennt. Keine GitHub Actions, kein Deploy, kein Merge nach `main` ohne ausdrückliche Freigabe.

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

## Historische Unterlagen

Die vielen `PHASE1-*.md`-, `PHASE2-*.md`- und sonstigen älteren Berichte sind **historische Nachweise, keine aktuellen Arbeitsanweisungen**. Sie werden erst nach Prüfung von Querverweisen, eindeutigen Testergebnissen und ggf. Übernahme noch relevanter Informationen entfernt oder in wenige Themenordner überführt. Nicht blind löschen: einzelne Dateien können die einzige Beschreibung eines Restore-Vertrags oder Fehlers enthalten. Git-Historie bleibt als Rückweg erhalten.

Die früheren, fortlaufend duplizierten Übergabe-/Entwicklungsplan-Dateien `UEBERGABE.md`, `ENTWICKLUNGSPLAN.md`, `MASTERPLAN-UND-UEBERGABE-2026-11-19.md`, `PR38-ABSCHNITTE-UEBERGABE-2026-11-21.md`, `STATUS.md` und `PROJEKT-FERTIGSTELLUNG.md` sind auf diesem Bereinigungsbranch entfernt. Ihr historischer Inhalt bleibt über frühere Git-Commits abrufbar; aktuelle Sicherheitsregeln und Blocker stehen im Gesamtplan.

## Regeln gegen neue Doppelungen

1. Neue Statusmeldungen nur im **Gesamtentwicklungsplan**, nicht in mehreren Übergaben.
2. Neue Testergebnisse nur im zuständigen Testprotokoll und eine kurze Statusreferenz im Gesamtplan.
3. Pro Thema genau eine aktuelle Anleitung; historische Ergebnisse über Git-Commits statt fortlaufender Kopien.
4. Dateien nicht allein nach ähnlichen Namen löschen: erst Referenzen, Testabdeckung und eindeutigen Inhalt prüfen.
5. `mobile/`, `backend/`, `public-demo/`, `scripts/` und `tests/` enthalten ausführbaren Code oder Testdaten und werden nicht als Dokumentationsduplikate behandelt.
