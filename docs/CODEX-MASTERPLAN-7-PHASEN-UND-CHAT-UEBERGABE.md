# Haushaltsapp – verbindlicher Codex-Masterplan in sieben Phasen

**Stand:** 22.11.2026 · **Status:** Arbeits- und Übergabeplan, **keine** Produkt-/Daten-/Deploymentfreigabe.  
**Repository:** `cstaudy/Haushaltsapp` · **Planungsbranch:** `plan/codex-sieben-phasen-2026-11-22`  
**Wichtige Quelle:** `docs/GESAMTENTWICKLUNGSPLAN-UND-CHAT-UEBERGABE.md` (Stand 21.11.2026), `docs/finanzzentrale-anforderungen.md`, `docs/PRODUKTVISION-UND-MARKTEINTRITT.md`, `docs/E2E-ABNAHME-TESTPROTOKOLL.md` und die Fachverträge in `docs/funktionen/`.

> **Priorität des Auftraggebers:** Zuerst die Haushaltsapp mit sämtlichen Funktionen, Sicherungen, einheitlichem Design und nachweisbarer Datenintegrität fertig entwickeln; danach erst Beta, Veröffentlichung und kommerzielle Schritte. Codex setzt diesen Plan in kleinen, überprüfbaren Aufträgen um. Dieser Text dient auch als Einstieg für einen neuen Chat.

## 0. Verbindliche Arbeitsregeln für Codex und neue Chats

### Dauerhafte Auftraggeberfreigabe

Die Auftraggeberfreigabe gilt dauerhaft für die selbstständige Bearbeitung aller sieben Phasen innerhalb der Sicherheitsgrenzen dieses Dokuments und von `AGENTS.md`. Nach jedem Arbeitspaket werden Nachweise und Risiken dokumentiert; auf eine weitere Zwischenfreigabe wird nicht gewartet. Geprüfte Commits dürfen auf `integration/complete-haushaltsapp-consolidation` gepusht werden. Force-Push, `main`, Deployment, Produktivmigration, kostenpflichtige Dienste, echte Finanzdaten, automatische Löschung und Änderungen an CFS-Zockt bleiben ausgeschlossen.

Die aktuelle Bewertung steht in `docs/ABNAHMEMATRIX-7-PHASEN.md`; historische Übergabeberichte werden nicht nachträglich umgeschrieben.

1. **Zuerst lesen, dann handeln.** Lies dieses Dokument, den aktuellen Gesamtentwicklungsplan, die Funktionsverträge, `docs/finanzzentrale-anforderungen.md` und das E2E-Protokoll. Vergleiche den Plan mit dem tatsächlichen Branch-/Commitstand; Dokumentation ist kein Beweis für funktionierenden Code.
2. **Keine stillen Änderungen:** kein Merge nach `main`, kein Deploy/Render/Neon-Migrationslauf, keine GitHub Actions, keine kostenpflichtigen Builds, keine produktiven Datenzugriffe und keine echte Dateilöschung ohne ausdrückliche separate Freigabe. Vor jedem größeren Umbau Sicherung, Rückweg und isolierte Tests.
3. **Nur synthetische Finanz-/Belegdaten** in Entwicklung und Tests. Keine Zugangsdaten, Tokens, vollständigen Backups, privaten Belegbilder oder Finanzdaten in Git, Issues, PR-Logs oder Screenshots.
4. **Phasen sind Arbeitspakete, keine Freigaben.** Je Aufgabe festhalten: Ausgangs-Commit-SHA, betroffene Dateien, Sicherheitsrisiko, Änderung, Tests mit realem Exit-Code, Ergebnis (PASS/FAIL/BLOCKED/NOT_RUN), offene Punkte und nächster Schritt.
5. **Echte Nachweise statt Annahmen:** Quellcodeprüfung ≠ Node-Test ≠ SQLite-/Backend-Integration ≠ Expo-Build ≠ Android-/iOS-Gerätetest. Tests nie als bestanden bezeichnen, wenn sie nicht ausgeführt wurden.
6. **Datenwelten getrennt:** `mobile/` (Expo/React Native + SQLite), `public-demo/` (Browser/LocalStorage/IndexedDB), `backend/` (Entwicklungs-API) sind derzeit keine einheitliche produktive Datenwelt. Keine Migration aus Browser/Backend in die App ohne geprüfte Importverträge.
7. **Neon für die Haushaltsapp nur separat planen.** CFS-Zockt und dessen Render→Neon-Migration sind ein anderes Projekt; niemals die CFS-Zockt-Datenbank als Haushaltsapp-Datenbank verwenden.
8. **Dokumentationspflege:** Dieses Dokument ist die verbindliche Codex-Arbeitsreihenfolge; der bestehende Gesamtentwicklungsplan bleibt Quelle für technischen Ist-Stand und Testergebnisse. Bei Konflikten erst abgleichen, keine zwei widersprüchlichen Wahrheiten pflegen. Änderungen am Masterplan nur bewusst und nachvollziehbar.

## Phase 1 – Bestand sichern und Entwicklungsbasis stabilisieren

**Ziel:** Reproduzierbarer, sicherer Ausgangspunkt, bevor Funktionen umgebaut werden.

**Codex-Aufgaben:**
- Repo-/Branch-/PR-Inventar, aktuelle SHAs, Navigation, Abhängigkeiten, Datenmodelle, Testbefehle und offene Blocker prüfen; keine alten Branches oder Dateien vorschnell löschen.
- Versionskontrollierte Quelltexte und Dokumentation von **echten Nutzerdaten** unterscheiden. Git ist Quellcode-Historie, kein Backup von SQLite, IndexedDB, Belegdateien oder Datenbankinhalten.
- Sicherungsinventar je Datenwelt: mobile SQLite **plus** Originalfotos/PDFs/Metadaten, Browser LocalStorage **plus** IndexedDB-Blobs, Backend-SQLite. Unabhängige verschlüsselte Exporte, Hashes, Versionen, Speicherorte und Wiederherstellungsweg definieren.
- Fehlende/inkonsistente Lockdatei und reproduzierbaren Node-/Expo-Build ohne ungeprüfte Paketupdates klären; Originaltests lokal ausführen, nicht GitHub Actions.
- Erste funktionsfähige Android-Test-App auf dem vollständigen Originalcheckout starten; UI-Navigation, Persistenz und Fehlermeldungen prüfen.
- Backup-/Restore-Basistests B01–B06 vorbereiten und auf zweitem Gerät/Testprofil durchführen.

**Abnahme:** Ausgangs-SHA und Abhängigkeitsstand dokumentiert; Teststatus reproduzierbar; verifizierbare Backup-Datei **inklusive** Belegbytes; beschädigter Restore verändert Bestandsdaten nicht; kein stiller Datenverlust. Falls nicht möglich: BLOCKED mit konkretem Grund.

## Phase 2 – Finanzfunktionen und einheitliches Design fertigstellen

**Ziel:** Eine einzige benutzbare native Haushaltsapp, nicht mehrere Demo-Oberflächen.

**Codex-Aufgaben:**
- Bestehende fünf Hauptbereiche **Start, Konten, Analyse, Fixkosten, Mehr** als UX-Ziel prüfen und die tatsächlich implementierte Navigation daran ausrichten, ohne funktionierende Bereiche zu verlieren.
- Start/Dashboard: Ist-Kontostände, verfügbare Mittel, kommende Fälligkeiten, gebucht vs. geplant vs. Prognose, deutliche Aktion „Neue Buchung“.
- Einnahmen/Ausgaben, Centgenauigkeit, Journal, Storno, Umbuchungen, Anfangssalden, Kategorien und Unterkategorien, Splitbuchungen, Budgets, Sparziele, Fixkosten und Kreditmodell konsistent integrieren.
- Private/gemeinsame Haushalte, individuelle Kategorien, Haushaltswechsel und Sichtbarkeitsregeln; keine Datenvermischung bei verzögerten Antworten.
- UI-Designsystem konkretisieren: Typografie, Abstände, Farb-/Kontrastregeln, helle/dunkle Darstellung nach Entscheidung, Buttons, Fehler-/Leer-/Ladezustände, deutsche Texte, große lesbare Beträge, barrierearme Bedienung; Screens für Android und iPhone abgleichen.
- Benutzerabläufe vom Onboarding bis Buchung/Beleg/Analyse anhand eines einheitlichen Testdatensatzes durchspielen.

**Abnahme:** A01–A08 auf Android, anschließend iOS; korrekte Salden, keine Doppelzählung von Transfers/Fixkosten, keine Doppelbuchung bei Doppeltipp, kein Verlust beim Neustart.

## Phase 3 – Verschlüsselung, Backup/Restore, Konten, Sync und Neon

**Ziel:** Verlässlicher Gerätewechsel und optionaler gemeinsamer Haushalt bei Offline-Fähigkeit.

**Codex-Aufgaben:**
- Lokale SQLite-Daten und Dateiablage gegen Verlust/Manipulation absichern; Schlüsselablage, verschlüsseltes Backup, Backup-Versionierung, Integritätsprüfung, Wiederherstellung mit falschem Passwort/defekten Dateien und Recovery nach Absturz.
- Lokalen Export/Import und Restore **inklusive vollständiger Belegbytes** auf zweitem Gerät verifizieren; keine bloße JSON-Metadatenkopie als Vollbackup bezeichnen.
- Neon-Zielarchitektur **für Haushaltsapp separat** entwerfen: PostgreSQL-Schema, Migrationen, Rollen/Haushalts-ACL, Transport/TLS, minimale Berechtigungen, Test-/Produktivtrennung. Kein Neon-Projekt oder kostenpflichtiger Dienst ohne Freigabe erstellen.
- Belegbytes gehören in einen dafür geeigneten geschützten Dateispeicher, Neon hält Zuordnung/Metadaten/Hashes; private Daten dürfen nicht über öffentliche URLs zugänglich sein.
- Offline-Outbox, idempotente Schreiboperationen, Konfliktauflösung, Rechteentzug, sichere Sessions, Haushaltstrennung, Zwei-Geräte-Sync und vollständigen Wiederanlauf nach Netzwerk-/App-Abbruch testen.
- Datenexport, Konto-/Haushaltslöschung und Backup-Aufbewahrung transparent und getrennt von der 30-Tage-Belegbereinigung spezifizieren.

**Abnahme:** B01–B06 und D01–D06, realer Zwei-Geräte-Restore/Sync mit synthetischen Belegen, offline/online, Rechteentzug und Konflikten; keine Freigabe allein aus isolierten JS-Tests.

## Phase 4 – Kamera, OCR und universeller Dokumentenimport

**Ziel:** Fotos, Kassenbons, Rechnungen und PDFs werden lokal/datenschutzbewusst erkannt und als **editierbarer Vorschlag** angeboten.

**Codex-Aufgaben:**
- Kamera, Galerie und Dateiimport (PDF/JPEG/PNG; weitere Formate nach Prüfung), sichere private Dateikopie, Dateisignatur/MIME/Größe, SHA-256, Haushalts-/Rechtebindung und sichere Pfade.
- Native OCR-Engine auf Android/iOS auswählen und Datenschutz-/Offline-Verhalten dokumentieren; **vorhandener** `receiptOcrDraft.mjs` verarbeitet bisher nur bereits erkannten Text.
- Händler, Datum, eindeutig markierte Gesamtsumme, Steuer und möglichst Positionen erkennen; Rechnungen/Verträge nur nach dokumenttypabhängigen Regeln; bei Mehrdeutigkeit „unbekannt“ statt erfundener Werte.
- Originalbild neben editierbaren Feldern, Dublettenprüfung, nachvollziehbare Korrektur und **explizite** Buchungsbestätigung. OCR selbst speichert keine Buchung.
- Belegdatei und Buchung erst nach autorisierter, konsistenter Transaktion verknüpfen; Backup/Restore und Offline-Sync der Binärdateien prüfen.

**Abnahme:** Echte Kamera-/PDF-/OCR-Tests mit fiktiven Dokumenten, schlechte Bilder, mehrseitige PDFs, doppelte Beträge, Haushaltswechsel, Neustart, Restore und Dubletten.

## Phase 5 – Echte Spracheingabe und sichere Sprachausgabe

**Ziel:** Verständliche gesprochene Buchungsvorschläge und auf Wunsch vorgelesene Finanzzusammenfassungen.

**Codex-Aufgaben:**
- Vorhandene `VoiceDraftPanel.jsx`, `voiceIntent.mjs`, `voiceBookingConfirmation.mjs`, `voiceQueryRange.mjs`, `voiceSpeechOutput.mjs` als Grundlage verwenden; sie ersetzen **keinen** Mikrofon-/Lautsprecheradapter.
- Native Speech-to-Text-/Text-to-Speech-Adapter, Berechtigungen, Start/Stop/Abbruch, Audiofokus, Hintergrundverhalten und de-DE/de-AT testen. Offline-Fallback und Einwilligung bei externer Verarbeitung klären.
- Beispiele: „12 Euro 34 für Lebensmittel ausgeben“ → **prüfbarer Entwurf**; „Wie viel habe ich diesen Monat ausgegeben?“ → bestätigte Monatsauswertung, kurz und verständlich zusammengefasst.
- Keine heimliche Aufnahme, keine automatische Buchung, keine ungefragte Wiedergabe sensibler Beträge. Für private Betragsausgabe zusätzliche Bestätigung und expliziter „Vorlesen“-Knopf.
- Keine Erfolgsmeldung vor tatsächlich erfolgreicher SQLite-/Servertransaktion; unklare Erkennung verlangt Korrektur.

**Abnahme:** V01–V17 plus echte Mikrofon-/TTS-Gerätetests auf Android/iPhone, Zahlen-/Datums-/Dialektfälle, Abbruch, Offline, Datenschutz und Haushaltswechsel.

## Phase 6 – Sichere automatische 30-Tage-Bereinigung

**Verbindliche Produktregel:** **Nur bereits entfernte, vollständig nicht mehr referenzierte lokale Belegdateien** frühestens **30 × 24 Stunden nach dokumentiertem UTC-Entfernungszeitpunkt** bereinigen. **Nie** aktive Belege, Buchungen, Konten, Haushalte, Benutzer, Backups oder gemeinsame Daten allein wegen ihres Alters löschen. Das ist **keine** allgemeine „Fotos nach 30 Tagen löschen“-Funktion.

**Codex-Aufgaben:**
- Vorhandene `phase3LocalFileRetention.mjs`, `phase3CleanupAuthorization.mjs`, `phase3CleanupExecutionGate.mjs`, Recovery-/Journalmodule und `docs/funktionen/aufbewahrung-30-tage.md` beibehalten und auf echte SQLite-/Dateisystemadapter abbilden.
- Eine gemeinsame serialisierte Sperre für Schreiben, Backup/Restore, Import und Cleanup; Inventar/Rechte/Referenzen/UTC-Zeit vor **jedem** Schritt erneut verifizieren.
- Dauerhaftes Journal, geprüfte private Quarantäne, Integritäts-/Hashkontrolle, Absturz-Recovery, Wiederherstellung bei erneut auftauchender Referenz und getrennte Freigabe zur endgültigen Löschung.
- Grenztests 30 Tage ± 1 ms, falsche Uhrzeit, Duplikate, aktive/fremde Referenzen, Haushaltwechsel, Rechteentzug, paralleler Import, unvollständiges Inventar, fehlender Speicher, App-Abbruch.
- Bis vollständige E2E-Abnahme und ausdrückliche Freigabe vorliegen: **Automatik deaktiviert lassen; keine echten Dateien löschen.**

**Abnahme:** Tests auf echten Android-/iOS-Dateisystemen und SQLite, reproduzierbare Wiederherstellung, keinerlei aktive oder fremde Dateien betroffen.

## Phase 7 – Designabnahme, Gesamt-E2E, Beta und Release

**Ziel:** Erst veröffentlichen, wenn die gesamte App einschließlich Sicherungen zuverlässig funktioniert.

**Codex-Aufgaben:**
- Alle fünf Tabs und Unterseiten in **derselben** installierbaren Android-App, anschließend iPhone-App testen; keine Browser-Demo als Ersatz.
- Gesamtregression A01–A08, B01–B06, C01–C04 **separat für Browser**, D01–D06, V01–V17, OCR-/Cleanup-Tests, Accessibility, schwache Geräte, Offline, App-Kill, Wiederanlauf.
- Datenschutz-/Berechtigungsprüfung, minimale Telemetrie ohne Finanzinhalte, Support, Fehlerkanal, Release-/Rollback-Konzept, Store-/Signierungsanforderungen.
- Interne Beta nur mit ausdrücklicher Freigabe; öffentliche Veröffentlichung, Pricing und kostenpflichtige Dienste erst nach gesonderter Entscheidung.

**Abnahme:** Keine offenen kritischen Datenverlust-/Datenschutzfehler; getesteter Restore auf anderem Gerät; dokumentierter Build/Commit/Testnachweis; manuelle Freigabe durch Auftraggeber.

## Codex-Auftragsvorlage (für jeden kleinen Umsetzungsschritt)

```text
Projekt: cstaudy/Haushaltsapp
Verbindlicher Plan: docs/CODEX-MASTERPLAN-7-PHASEN-UND-CHAT-UEBERGABE.md
Aktuelle Phase / Unteraufgabe: [Phase X / konkrete Aufgabe]
Ausgangsbranch und vollständige SHA: [ermitteln]
Ziel: [ein überprüfbares Ergebnis]
Vorher lesen: Masterplan, Gesamtentwicklungsplan, zuständigen Fachvertrag und betroffene Originaldateien.
Grenzen: nur synthetische Daten; kein main-Merge, Deploy, GitHub Actions, kostenpflichtiger Build, Migration oder echte Löschung ohne separate Freigabe.
Umsetzung: minimal, rückbaubar, keine funktionalen Regressionen.
Tests: konkrete Befehle tatsächlich ausführen; PASS/FAIL/BLOCKED/NOT_RUN getrennt berichten.
Abschluss: Dateien/Commit, Ergebnis, Sicherheitsfolgen, offene Risiken, nächste kleine Aufgabe.
```

## Übergabe an einen neuen Chat – zuerst lesen

**Nutzerziel:** Eine vollständige private/gemeinsame Haushaltsapp für Android und iPhone mit Finanzdashboard, Sicherungen und Gerätewechsel, OCR-Belegfotos, Spracheingabe, sicherer Sprachausgabe, 30-Tage-Bereinigung ausschließlich verwaister Belegdateien, einheitlichem Design und später optionaler Neon-Synchronisierung. Erst fertig entwickeln und abnehmen, **dann** veröffentlichen.

**Ist-Stand laut GitHub-Dokumentation vom 21.11.2026 (kein neuer Laufzeitnachweis):**
- `mobile/` Expo/React Native + SQLite mit zahlreichen Funktionen; native vollständige Geräteabnahme offen.
- `public-demo/` Browserdaten sind separat und **nicht** automatisch mit `mobile/` synchronisiert.
- `backend/` Entwicklungs-API und Rechte-/Sync-Bausteine; keine bestätigte produktionsreife Ende-zu-Ende-Synchronisierung.
- Backup-/Restore-Code und isolierte Tests vorhanden, **B01–B06 auf zweitem Gerät NOT_RUN**.
- OCR: manuelle Vorschau aus bereits erkanntem Text, **kein nachgewiesener nativer Kamera-OCR-Lauf**.
- Sprache: textbasierte Entwürfe und TTS-Textvorbereitung, **kein echtes Mikrofon/Audio**.
- 30-Tage-Cleanup: reine Schutz-/Prüfbausteine, **automatische Dateilöschung deaktiviert**.
- Build-/Lockdatei-/iOS-Signierungsfragen und reguläre Node-/Expo-/Gerätetests offen; GitHub Actions bewusst nicht auslösen.
- Die sieben Phasen sind ein **geplanter Arbeitsablauf**, nicht sieben erledigte Meilensteine.

**Nächster Codex-Auftrag:** Phase 1, Teil 1: aktuellen Branch/Commit, vollständigen Test-/Buildstatus und Backup-Inventar **lesend** erfassen; die größten P0-Blocker mit konkreten Nachweisen benennen. Keine Daten verändern. Danach erst Freigabe für gezielte Korrekturen einholen.

**Weitergabe:** In einem neuen Chat den Link zu diesem Dokument und die zuletzt bearbeitete Commit-SHA angeben. Bei Widerspruch immer zuerst den aktuellen GitHub-Stand prüfen, nicht die Chat-Zusammenfassung als Codebeweis behandeln.


## Konsolidierungsstatus PR #43 (22.11.2026)

Der Integrationsbranch enthält gezielt isolierte Phase-2-/Phase-3-Vertragsmodule und synthetische Testdateien. Diese Bausteine sind noch kein Nachweis für produktive Synchronisierung, native OCR/Sprachaufnahme, Zwei-Geräte-Restore oder aktive Bereinigung. Große Änderungen an `App.js`, Backend, Abhängigkeiten und CI wurden bis zum lokalen Volltest nicht übernommen. Siehe `docs/KONSOLIDIERUNGSBERICHT-2026-11-22.md`.

Teststatus des Konsolidierungsschritts: Repository-/Ref-Inventar **PASS**; lokaler Modul-/Backend-/Expo-/Gerätetest **BLOCKED/NOT_RUN**, weil der Integrationsbranch in dieser Umgebung nicht als vollständiger Git-Checkout verfügbar ist. Keine Funktion darf deshalb als produktionsreif gelten.


## Konsolidierungsfortschritt 2026-11-23

Read-only Backup-Preflight, SQLite-Leseadapter und Belegdatei-Leseadapter sind als isolierte mobile Module ergänzt. Sie prüfen Inventare, Haushaltstrennung, sichere Pfade, Symlink-Ausschluss, Größen und Hashes, schreiben nicht und setzen `can_restore:false`. Mobile 249/249, Backend 15/15 und Browser/Security/Recovery 485/485 Tests bestanden. Expo-, native Geräte-, echter Dateisystem- und Absturztest bleiben offen; produktiver Export/Restore ist nicht freigegeben.


## Fortschritt 2026-11-23 – read-only Expo-Diagnose

Die Backup-Prüfung besitzt jetzt SQLite-, generische Datei- und vorbereitete Expo-Leseadapter. Alle Adapter sind schreibfrei; `can_restore:false`. Mobile 250/250, Backend 15/15 und Browser 485/485 bestehen. App.js bleibt ohne aktive Backup-Diagnoseaktion, bis Expo-/native Laufzeit und ein realer Hash-/Dateisystemtest verfügbar sind. Offline-Sync und Recovery bleiben getrennte, nicht produktiv synchronisierte Datenwelten.


## Fortschritt 2026-11-23 – Native Testvorbereitung

Die Expo-Backup-Diagnose verweigert jetzt fail-closed, wenn Symlink-Sicherheit nicht nachgewiesen ist, und begrenzt Lesezugriffe auf den freigegebenen Beleg-Root. Eine native Testanleitung ist unter `mobile/NATIVE-TEST-VORBEREITUNG.md` dokumentiert. Mobile 251/251, Backend 15/15 und Browser 485/485 PASS; native Tests bleiben NOT_RUN wegen TCP/443.


## Abschlussprüfung 2026-11-23

Keine weitere Funktionsentwicklung vor nativer Abnahme. Bekannte Sicherheits- und Integrationsbereiche sind statisch bzw. mit synthetischen Tests geprüft; Expo-, Geräte-, Dateisystem- und Absturztests bleiben offen. PR #43 bleibt Draft; technische Mergefreigabe ist wegen fehlender nativer Nachweise nicht erteilt.


## Phase-2-Fortschritt 2026-11-23

Ein isolierter Vertrag für gemeinsame Ausgaben wurde ergänzt: Erfasser/Zahler, vollständige gegenseitige Freigaben und optionale Prozentaufteilung werden getrennt und ohne automatische Zahlungsforderung berechnet. Produktive Backend-/App-Anbindung und native Zwei-Personen-Abnahme bleiben offen. Teststand: Mobile 256/256, Backend 15/15, Browser 485/485 PASS.


## Phase-2-Fortschritt 2026-11-23 – isolierte Persistenz

Der versionierte Backend-Persistenzbaustein für gemeinsame Buchungen ist als isolierte Testmigration implementiert. Er deckt Haushaltstrennung, Erfasser/Zahler, gegenseitige Freigaben, Korrekturen, Idempotenz und Versionskonflikte ab. Die produktive Server-/App-UI-Verkabelung und native Abnahme bleiben offen; keine produktive Migration wurde ausgeführt. Teststand: Mobile 259/259, Backend 22/22, Browser 485/485, gesamt 766/766 PASS.


## Phase-2-Fortschritt – autoritative Backend-Integration 2026-11-23

Die isolierte Backend-Schicht für gemeinsame Haushalte nutzt jetzt serverseitig aufgelöste Mitgliedschaften und versionsgebundene Freigaben. Veraltete Freigaben werden bei Korrekturen verworfen und nicht in Auswertungen gezählt. Die HTTP-/App-Verkabelung und native Abnahme bleiben offen; keine produktive Migration oder Synchronisierung wurde aktiviert. Teststand: 259 mobile, 25 backend und 485 browser tests PASS, gesamt 769.


## Phase 2 – authentifizierte HTTP-Anbindung (23.11.2026)

Neu: optionale Shared-Finance-Routen in backend/server.js unter SHARED_FINANCE_EXPERIMENTAL=1. Bearer-Sitzungen bestimmen die Identität; serverseitige members bestimmen die Berechtigungen. Gemeinsame Erfassung, Freigaben, Korrekturen, Auswertungen und Versionskonflikte sind über lokale synthetische HTTP-Tests geprüft.

PASS: Mobile 259/259, Backend 26/26, Browser/Security/Recovery 485/485, gesamt 770/770. Noch offen: mobile/App.js/UI-Anbindung, produktionsreife Migration, Expo/Android/iOS und Zwei-Geräte-Abnahme. PR bleibt Draft.


## Phase-2-Fortschritt – mobile gemeinsame Haushaltsoberfläche 2026-11-23

Die vorhandene SharedHouseholds-Navigation bindet nun die isoliert geprüften Shared-Finance-Routen über householdApi.js an. Gemeinsame Buchungen können mit tatsächlichem Zahler erfasst, freigegeben und versionsgebunden korrigiert werden; die Auswertung zeigt nur freigegebene gemeinsame Summen. Private Daten bleiben getrennt. Native Geräteabnahme und echter Zwei-Personen-UI-Test fehlen weiterhin.


## Phase-2-Fortschritt – End-to-End-Kostenaufteilung 2026-11-23

Die vereinbarte freiwillige Kostenaufteilung ist durch UI, authentifizierten Endpoint, versionierte SQLite-Testpersistenz und Summary-Anzeige verbunden. Tests mit zwei synthetischen Personen bestätigen Haushaltstrennung, Freigaben, Zahler, Korrekturen, Summen und stale-version rejection. Private Daten bleiben getrennt. Native/offline Gerätetests fehlen weiterhin.


## Phase-2-Fortsetzung – centgenaue Aufteilungsziele 2026-11-23

Die gemeinsame Summary liefert neben Prozentanteilen jetzt pro freigegebener Buchung auch centgenaue target_cents je Mitglied. Die letzte Person erhält deterministisch den Restcent; die Summe bleibt exakt gleich dem Buchungsbetrag. Isolierter Backend-Test ergänzt.

PASS: Mobile 259/259, Backend 27/27, Browser/Security/Recovery 485/485, gesamt 771/771, Exit 0. Native, Offline-Gerät und echte Zwei-Geräte-Abnahme bleiben BLOCKED/NOT_RUN.

## Phase-2-Fortsetzung – Neon Cloud Storage V1 und Regression 2026-11-25

Die Arbeit bleibt auf `integration/complete-haushaltsapp-consolidation` am Ausgangscommit `f4953589e959b414fe0d32bc8e6b26265790a3f0`. Die unveränderte Paketkopie `haushaltsapp-cloud-v1/` bleibt erhalten; integrierte Dateien liegen unter `backend/cloud-storage/` und in der Cloud-Storage-Dokumentation.

**PASS:** 69-Dateien-Regression `scripts/` + `tests/` **595/595**, Backend **53/53**, Cloud-Adapter inklusive persistentem Adapter **26/26**, `npm ci --ignore-scripts` mit `pg@8.16.3`. Die neun vorherigen Fehler wurden ursächlich behoben und sind im f495-Baseline-Checkout bereits vorhanden gewesen.

Die historische **771/771**-Angabe bleibt als getrenntes Aggregat (259 Mobile, 27 Backend, 485 Browser/Security/Recovery) erhalten. Sie ist nicht derselbe Collector wie die aktuelle 595-Test-Ausführung; die vorherige 585-Angabe war ein Zwischenstand mit anderem Umfang.

**Vorbereitet, aber nicht aktiviert:** TLS-verifizierter PostgreSQL-Pool, parametrisierte/RLS-kompatible Metadatenanbindung und ein lokaler AES-256-GCM-Storage-Vertrag für die drei privaten Buckets. Der echte Neon-Testbranch-Login und der synthetische Object-Storage-Upload bleiben **BLOCKED/NOT_RUN**, weil geschützte Testbranch-Variablen fehlen und die Upload-Ausführung separat freigegeben werden muss. Migrationen werden nicht erneut ausgeführt; kein Produktionspfad, Deployment, Push oder Merge.

**Commit-Vorbereitung:** IndexedDB-Überschreibschutz **109/109 PASS**, `.env.example` ausschließlich mit Platzhaltern, echte `.env`-Dateien ignoriert, minimale Login-Rollen-Vorlage ohne Passwort. Der vollständige synthetische Neon-Backup-Test ist unter `scripts/neon-cloud-storage-backup-test.cjs` vorbereitet, standardmäßig gesperrt und löscht keine Objekte automatisch. Finaler Stand: Gesamt **595/595 PASS**, Backend **53/53 PASS**, npm Audit **0 vulnerabilities**. Kein Commit-Push, Deployment oder Merge nach `main`.

**Freigegebene Neon-Prüfung:** `@aws-sdk/client-s3@3.1177.0` ist exakt gepinnt. Der echte Neon-TLS-Handschlag endete ohne Zertifikatsfehler mit `TLS_PASS_AUTH_REJECTED`; die Rolle `haushaltsapp_cloud_backend` ist ausschließlich Runtime-Mitglied ohne erhöhte Rechte. Persistente PostgreSQL-Metadaten und Capability-Preflight sind vorbereitet. Der echte verschlüsselte Upload bleibt **BLOCKED/NOT_RUN**, bis die geschützten Werte injiziert sind und die vorhandene Runtime-Rolle die Verifikationsrechte ausdrücklich besitzt.
## Korrekturstand - 25.11.2026

Die unabhaengige Pruefung wurde eingearbeitet: spaltenbezogene INSERT-Pruefung statt Tabellen-UPDATE-Pruefung, atomare Statusfunktionen als nicht ausgefuehrte Vorlage, `prepareBackup` statt `beginBackup`, Backend-Aufloesung des S3-Clients, exakte Neon-Zielbindung, vollstaendige synthetische Beleg-/Dokumentbytes und Neustart-Restore mit verschluesseltem Schluesselenvelope. Zusaetzliche Tests decken Wiederholbarkeit, idempotente Pfade und verwaiste Objekte nach DB-Fehlern ab.

Aktueller Nachweis: **598/598 PASS** Gesamtregression (70 Dateien), **56/56 PASS** Backend, **29/29 PASS** Cloud-Adapter und **15/15 PASS** gezielte Korrekturtests. Der reale Neon-Upload bleibt **BLOCKED/NOT_RUN**, weil keine geschuetzten Werte lokal vorliegen und fuenf Runtime-Faehigkeiten vor dem Upload read-only bestaetigt werden muessen. Keine Migration, kein Produktionspfad, kein Deployment, kein Push und kein Merge nach `main`.
## Autonomer Fortschritt 26.11.2026

## Fortschreibung 26.11.2026

### Nachweis Dateirestore und Android-Folgepruefung

- **PASS:** Phase 1/Backup-Sicherheit: private kanonische Dateibruecke, Traversal-/Symlink-Schutz, bytegenaue Dokumentpruefung und SHA-256-Read-back vor erfolgreicher SQLite-Aenderung.
- **PASS:** Phase 2/Cloud-UI: erster Emulator mit synthetischem Upload, Usage, Liste, Preview und bestaetigtem Restore; zweiter frischer Emulator mit Login, Key-Setup, Upload, Liste und Usage. Cloud-Flag nur im isolierten Testprozess aktiv.
- **PASS:** Phase 3/Regression: gezielte Dateirestoretests **5/5**; bestehender Testumfang wird nach dem finalen Lauf dokumentiert.
- **BLOCKED:** Phase 4/Geraetewechsel: Recovery-Key muss einmal geschuetzt in das zweite Geraet eingegeben werden. Automatischer Secret-Transport ueber ADB-Argumente, Logs oder Klartextdateien bleibt verboten.
- **BLOCKED/NOT_RUN:** Phase 5/aktueller Neon-E2E: Credential-Manager-Schreibzugriff ausserhalb der Codex-Sandbox ist fuer den direkten Lauf erforderlich. MCP konnte die autorisierte Rolle und das vorhandene branchgebundene Storage-Credential erneuern; keine geheimen Werte wurden ausgegeben.
- **NOT_RUN:** Phase 6/iOS: unter Windows ohne Xcode, iOS-Simulator oder Apple-Geraet. Phase 7/Produktivfreigabe, Deployment, Migration und `main`-Merge bleiben ausgeschlossen.

Die fehlenden authentifizierten mobilen Controller sind ergänzt und mit der Cloud-Oberfläche verbunden. Die Standardkonfiguration bleibt deaktiviert; nur ein lokaler synthetischer Fixture-Transport schaltet den Testlauf isoliert frei. Der Controller verschlüsselt vor dem Upload, bindet Requests an den authentifizierten Benutzer, prüft SHA-256/Bytezahl und fordert vor Restore eine Vorschau plus ausdrückliche Bestätigung.

**PASS:** Android-Emulator-UI mit synthetischem Upload/Usage/List/Preview/Restore; frische Controller-Instanz für Prozess-/Gerätewechsel; **927/927** Regression dreimal; Expo Doctor **20/20**; npm Audit **0 vulnerabilities**; Webexport.

**BLOCKED/NOT_RUN:** Zweite Emulator-UI-Recovery nicht vollständig nachweisbar wegen instabiler Eingabe/Navigationszustände; App-seitige Beleg-/Dokumentbyte-Wiederherstellung bleibt bis zum verifizierbaren Expo-Symlink-Nachweis fail-closed; reale iOS-Ausführung unter Windows nicht möglich. Kein produktiver Pfad, keine Neon-Löschung, kein Deployment.

Cloud-Backup-Integration bleibt testbranchgebunden und standardmäßig deaktiviert. Versionierte Manifest-Prüfung, Legacy-Kompatibilität, atomare Abschlusslogik, Immutability, authentifizierte HTTP-Transportpfade sowie lokaler Browser-/Expo-Nachweis sind umgesetzt. **917/917** Regressionstests bestehen. Reale Android-/iOS-Geräteabnahmen und jede produktive Aktivierung bleiben **NOT_RUN**.
