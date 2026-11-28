# Abnahmematrix der sieben Entwicklungsphasen

Stand: 28.11.2026. Grundlage ist der bestätigte Branchstand `326f95d` plus der geprüfte Arbeitsstand dieses Laufs. Historische Statusangaben in Übergabedokumenten werden nicht gelöscht; diese Matrix ist die aktuelle Bewertung.

Legende: `PASS` bedeutet den jeweils nachgewiesenen Testtyp, `Teilweise` einen begrenzten Nachweis, `NOT_RUN` einen nicht ausgeführten Nachweis. `Abnahmebereit` wird nur gesetzt, wenn alle für die Anforderung erforderlichen Plattform- und Sicherheitsnachweise vorliegen.

| Phase / Anforderung | Implementierungsstatus | Automatisiert getestet | Im Browser getestet | Im Android-Emulator getestet | Auf realem Gerät getestet | Abnahmebereit | Nachweis / offene Lücke |
|---|---|---|---|---|---|---|---|
| 1.1 Dateninventar aller Haushalts-, Finanz- und Recovery-Daten | Teilweise implementiert | PASS | Teilweise | PASS | NOT_RUN | Nein | Mobile Snapshot-/SQLite-Inventar und Browser-v4-Inventar vorhanden; Synchronisations- und Konfliktmetadaten sind nicht vollständig als Restore-Domäne abgebildet. |
| 1.2 Versionierter Backup-Vertrag | Implementiert | PASS | PASS (Harness) | PASS | NOT_RUN | Nein | v4-Browservertrag und mobile Snapshot-Version 1; Legacy-/Manifest-Kompatibilität getestet, echter Browser fehlt. |
| 1.3 Vollständiger Export einschließlich Dateibytes | Teilweise implementiert | PASS | PASS (Harness) | PASS | NOT_RUN | Nein | Zwei synthetische Dateien wurden über die mobile UI verschlüsselt gesichert; alle produktiven Dateiquellen und Browser-Realbetrieb sind noch nicht gemeinsam abgenommen. |
| 1.4 Sicherer Import mit Vorschau, Hash- und Pfadprüfung | Implementiert | PASS | PASS (Harness) | PASS | NOT_RUN | Nein | Fail-closed-Prüfungen, Symlink-/Traversal-Schutz, Vorschau und ausdrückliche Bestätigung; Safari-/Quota-Test offen. |
| 1.5 Recovery, Rollback und unterbrochene Wiederherstellung | Teilweise implementiert | PASS | PASS (Harness) | Teilweise | NOT_RUN | Nein | Browser-Journal/Rollback und mobile Happy-Path geprüft; atomare Rückabwicklung bereits geschriebener Dateien bei anschließendem SQLite-Fehler bleibt offen. |
| 1.6 Verschlüsselung und geräteunabhängiger Recovery-Schlüssel | Implementiert | PASS | PASS (Harness) | PASS | NOT_RUN | Nein | AES-GCM, Schlüsselprüfung und geschützte Testübergabe; produktives Schlüssel-Wiederherstellungskonzept und echte Geräte fehlen. |
| 1.7 Reale Browser-/Geräte-/Abbruchtests | Teilweise implementiert | PASS | NOT_RUN (manuell) | PASS (synthetisch) | NOT_RUN | Nein | Zweiter frischer Android-AVD nach Prozessneustart geprüft; echter Browser, iOS und reale Geräte offen. |
| 2.1 Neon-Schema, Rollen und branchgebundene Storage-Architektur | Implementiert | PASS | NOT_RUN | PASS (isolierter Test) | NOT_RUN | Nein | Dev-Branch, direkte TLS-Verbindung, Runtime-Rechte, Immutability und Hash-Neuberechnung nachgewiesen; produktive Architektur absichtlich nicht aktiviert. |
| 2.2 Sichere Anmeldung und Sitzungen | Teilweise implementiert | PASS | NOT_RUN | PASS (synthetische UI) | NOT_RUN | Nein | Backend-Sitzungssicherheit und test-only Login geprüft; vollständige Nutzeroberfläche/Profile und echte Identitätsabnahme fehlen. |
| 2.3 Private Dokumentablage und Metadatenbindung | Implementiert | PASS | NOT_RUN | PASS | NOT_RUN | Nein | Neon Storage bleibt privat; authentifizierter Transport über Backend, keine App-Secrets; produktiver Betrieb nicht freigegeben. |
| 2.4 Offline-Outbox | Implementiert | PASS | NOT_RUN | NOT_RUN (manuell) | NOT_RUN | Nein | Outbox-/Secure-Store- und Replay-Tests bestanden; manueller Offline-Online-UI-Nachweis fehlt. |
| 2.5 Synchronisierung und Idempotenz | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Backend-/Mobile-Replay- und Idempotenztests; vollständige UI-Synchronisierung aller Datenbereiche offen. |
| 2.6 Konfliktbehandlung | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN (manuell) | NOT_RUN | Nein | Konfliktplaner, Rebase-Gates und Backend-409-Tests; reale Zwei-Nutzer-UI mit konkurrierenden Geräten fehlt. |
| 2.7 Fail-closed bei beschädigtem Cloudzustand | Implementiert | PASS | NOT_RUN | PASS | NOT_RUN | Nein | Tamper-, Fremdnutzer-, Part-, Manifest- und Dateihash-Prüfungen; Produktionsfreigabe fehlt. |
| 2.8 Löschsynchronisierung | Nicht implementiert | Teilweise | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Lokale Lösch-/Retention-Gates existieren, aber keine vollständige serverseitige Löschsynchronisierung über alle Datenbereiche. |
| 2.9 Isolierte synthetische Testumgebung | Implementiert | PASS | NOT_RUN | PASS | NOT_RUN | Nein | Exakte Projekt-/Branch-/Host-Gates und test-only UI-Endpunkte; keine produktive Aktivierung. |
| 2.10 Zwei-Geräte-Abnahme für Sync und Rechte | Teilweise implementiert | PASS | NOT_RUN | PASS (Restore) | NOT_RUN | Nein | Zwei AVDs, frische Installation, Recovery und Dateihashes PASS; Zwei-Nutzer-Offline-Sync und Rechteentzug offen. |
| 3.1 Persönliches Profil | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Backend-Identität und lokaler Haushalt vorhanden; vollständige Profilpflege-UI und Datenschutzabnahme offen. |
| 3.2 Persönlicher Haushalt mit Konten/Buchungen/Sparzielen | Implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Mobile SQLite-Funktionen und Rechen-/Datenbanktests; vollständiger manueller Praxistest fehlt. |
| 3.3 Partnereinladung mit Zustimmung | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Backend-Mitgliedschafts-/Einladungslogik getestet; vollständige mobile Einladung und Zustimmungsfluss nicht abgenommen. |
| 3.4 Gemeinsamer Haushalt | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Shared-Finance-Backend und UI-Testseite vorhanden; echte Zwei-Personen-UI-Abnahme offen. |
| 3.5 Private, freigegebene und gemeinsame Konten | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Rollen-/Redaktionsregeln getestet; vollständige Kontenfreigabe-UI fehlt. |
| 3.6 Kostenaufteilung 50/50, Prozent und individuelle Beträge | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Centgenaue Backend-Regeln für Prozentaufteilung; vollständige Varianten und UI fehlen. |
| 3.7 Zahlende Person und wirtschaftlicher Anteil | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Backend-Summary nach tatsächlichem Zahler vorhanden; mobile Eingabe und End-to-End-Abnahme offen. |
| 3.8 Vermeidung doppelter gemeinsamer Ausgaben | Implementiert | PASS | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Shared-Finance- und Idempotenztests; manueller Mehrgeräte-Nachweis fehlt. |
| 3.9 Optionaler Kostenausgleich | Nicht implementiert | Nein | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Kein produktiver Ausgleichsrechner oder Zahlungsfluss vorhanden. |
| 3.10 Haushaltswechsel und Trennung | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Mapping-/Cleanup-Sicherheitsmodule vorhanden; vollständige UI- und Rechteentzug-Abnahme offen. |
| 4.1 Einnahmen | Implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Mobile/PWA-Buchungslogik und Tests; kein vollständiger manueller Geräteabnahmelauf. |
| 4.2 Fixkosten, Abonnements und Kredite | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Monatliche Fixkosten, Abos und Kreditfelder vorhanden; vollständige Kategorien- und Planlogik offen. |
| 4.3 Quartals-/Jahreskosten und Monatsrücklagen | Nicht implementiert | Teilweise | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Der mobile Plan unterstützt derzeit primär monatliche Werte. |
| 4.4 Variable Budgets | Implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Centgenaue Budget- und Auswertungsregeln; vollständiger UI-Praxistest offen. |
| 4.5 Persönliche und gemeinsame Planung | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Lokaler gemeinsamer Plan und Backend-Shared-Finance vorhanden; echte Synchronisierung offen. |
| 4.6 Frei verfügbares Geld, Plan/Ist-Trennung | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | PWA-/Berechnungslogik und Tests; mobile Darstellung und vollständige Wiederkehrkosten offen. |
| 4.7 Sparziele und Rücklagen | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Sparziele, Einzahlungen und idempotente Transfers vorhanden; Zieltermine/gemeinsame Abnahme offen. |
| 4.8 Haustierplanung | Nicht implementiert | Nein | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Nur ein Modul-Schalter/Platzhalter, keine fachliche Datenhaltung oder Berechnung. |
| 4.9 Zukunftsrechner | Nicht implementiert | Nein | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Keine fachliche Rechnerfunktion im aktuellen Quellcode. |
| 4.10 Monatsauswertungen und Trends | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Monats-, Kategorie- und Vergleichslogik vorhanden; Trends und vollständige mobile Praxisabnahme offen. |
| 5.1 Beleg- und Dokumentenarchiv | Implementiert | PASS | NOT_RUN | PASS | NOT_RUN | Nein | Zwei synthetische Dokumente nach Restore sichtbar; Browser-Realtest fehlt. |
| 5.2 Foto-/PDF-Erfassung | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Expo-Picker/Kamera/PDF-Pfade vorhanden; echte Kamera-/Picker-Bedienung nicht ausgeführt. |
| 5.3 Dokumentmetadaten | Teilweise implementiert | PASS | NOT_RUN | PASS | NOT_RUN | Nein | Name, MIME, Typ, Haushalt, Pfad, Datum und optionale Buchung; vollständige Betrags-/Kategorie-Metadaten fehlen. |
| 5.4 Suche und Filter | Teilweise implementiert | PASS | Teilweise (PWA) | NOT_RUN | NOT_RUN | Nein | PWA-Galeriefilter vorhanden; mobile Dokumentensuche nach Datum/Betrag/Person fehlt. |
| 5.5 Unabhängiges Archiv ohne Buchung | Implementiert | PASS | Teilweise | PASS | NOT_RUN | Nein | Lokales Dokument kann ohne Buchung gespeichert und wiederhergestellt werden; echter Browser fehlt. |
| 5.6 Aufbewahrung und Quarantäne | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Fail-closed-Retention-/Quarantänemodule getestet, noch nicht als vollständige UI-/Sync-Funktion integriert. |
| 5.7 Bestätigung vor Löschung | Implementiert | PASS | Teilweise | NOT_RUN | NOT_RUN | Nein | Explizite UI-Bestätigung und sichere Löschgates; keine automatische Löschung. |
| 5.8 Löschung und Backup-Aufbewahrung | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Regeln und Prüfmodule vorhanden; Cloud-Löschwirkung/Retention-End-to-End offen. |
| 5.9 Texterkennung | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN | NOT_RUN | Nein | OCR-Entwurf/Bestätigungslogik vorhanden; keine mobile OCR-Engine oder UI-Abnahme. |
| 5.10 Spracheingabe | Teilweise implementiert | PASS | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Sprachintentionen und Bestätigungsregeln vorhanden; keine native Speech-to-Text-Anbindung. |
| 6. Navigation und Kernbedienung | Teilweise implementiert | PASS | NOT_RUN (manuell) | PASS (Cloud-Fluss) | NOT_RUN | Nein | Navigation und Cloud-UI im AVD bedient; vollständige App-Praxisabnahme offen. |
| 6. Barrierearme Bedienung und Fehlermeldungen | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Rollen/Labels und verständliche Meldungen teilweise vorhanden; kein Accessibility-Audit. |
| 6. Plattform- und Abbruchtests | Teilweise implementiert | PASS | NOT_RUN | PASS (Prozessneustart) | NOT_RUN | Nein | Android-Prozesswechsel und Restore geprüft; Browser/iOS/echte Geräte/Unterbrechungen offen. |
| 7. Sicherheits- und Datenschutzabnahme | Teilweise implementiert | PASS | NOT_RUN | Teilweise | NOT_RUN | Nein | Security-/Secret-/Dependency-Checks PASS; keine produktive Datenschutz- oder externe Auditfreigabe. |
| 7. Betriebsumgebungen, Monitoring und Restore-Betrieb | Nicht implementiert | Teilweise | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Produktivbetrieb und Monitoring bleiben bewusst nicht eingerichtet. |
| 7. Migration und Veröffentlichung | Nicht implementiert | Nein | NOT_RUN | NOT_RUN | NOT_RUN | Nein | Ausdrücklich außerhalb der aktuellen Freigabe: Migration, Deployment, Store-Veröffentlichung. |

## Zusammenfassung

- **Automatisierter Ist-Lauf:** 966/966 Tests PASS (Backend 73, Scripts 271, Mobile-/Browser-/v4-Suite im gemeinsamen Lauf enthalten). `npm audit` und Expo-Doctor: PASS (beide Lockfiles 0 vulnerabilities, Expo Doctor 20/20).
- **Echter isolierter Android-Nachweis:** Zwei AVDs; der zweite wurde vor dem Restore mit `pm clear` frisch installiert. Authentifizierter Upload/Download über den Test-Backend-Transport, Vorschau, ausdrückliche Bestätigung, Prozessneustart, zwei Dateien und SHA-256-Bytevergleich PASS.
- **Nicht abnahmebereit:** echte Browserbedienung, reale Android-/iOS-Geräte, vollständige Zwei-Nutzer-Synchronisierung, offene Produktfunktionen der Phasen 3–7 und produktive Betriebsfreigaben.
