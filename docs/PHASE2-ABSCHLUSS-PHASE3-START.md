# Phase 2 abschließen → Phase 3 vorbereitet starten

Stand: 20.11.2026 · Arbeitsbranch `plan/phase2-zentrale-speicherung-2026-11-20` · Draft-PR #38.

## Ziel und klare Grenze

Phase 2 liefert einen **isolierten, nachvollziehbaren Sync-Prototyp für vorhandene persönliche und gemeinsame Buchungen**: authentifizierter Snapshot, datenschutzkonforme Haushaltsansicht, versionsgeschützte Änderungen/Löschungen, idempotente Quittungen, Offline-Outbox und manuelle Konfliktentscheidung. **Nicht** versprochen wird eine vollständige geräteübergreifende Synchronisation aller lokalen Finanzdaten, Belege oder Backups. Kein stilles Zusammenführen der Browser-, Expo- und Backend-Datenbanken.

Phase 3 kann mit vorbereiteten Architekturarbeiten beginnen, sobald die Phase-2-Sicherheitsgrenzen definiert und der Testplan ausführbar sind; **Freigabe oder Rollout** erst nach den tatsächlichen Phase-2-Nachweisen.

## Paket A – Phase-2-Code und Sicherheitsgrenzen

- [x] Read-only-Snapshot mit Autorisierung und geschwärzten Privatdetails.
- [x] Offline-Konfliktplaner, Abhängigkeitsprüfung, manuelles Rebase und UI-Prüfbericht im Entwicklungsbranch.
- [x] Versionsgeschützte PATCH-/DELETE-Aufträge und pro Konto gespeicherte Request-Quittungen.
- [x] Optionaler Schutzmodus `PHASE2_REQUIRE_VERSIONED_DELETES=1` für alte direkte DELETE-Routen; **standardmäßig nicht aktiviert**.
- [ ] Alt-Client-Strategie entscheiden, bevor der Schutzmodus jemals aktiviert wird. Alte Clients können andernfalls ungeschützt löschen; Aktivierung kann alte Clients blockieren.
- [ ] End-to-End-Verhalten auf zwei echten Testgeräten einschließlich Offline, Neustart, verlorener Antwort, 409 und Rechteentzug prüfen.

## Paket B – Testdurchlauf ohne GitHub Actions

Ein Einstiegspunkt vom Repository-Stammverzeichnis:

```bash
node backend/phase2-check.cjs
```

Voraussetzung: vollständiger Checkout dieses Branches und Node.js 22+. Keine npm-Installation für den Backend-Testlauf erforderlich. Der Starter ruft **zehn Backend-Testdateien** und **vierzehn reine mobile Node-Vertragstestdateien (einschließlich Phase-3-Mapping, Konten, Monatsbudgets, Belegmetadaten, Migrations-Dry-Run, Zielbestandsprüfung und lokalem Dateikatalog)** getrennt auf. Die Backend-Tests setzen ihre eigenen temporären `DB_PATH`-Werte; der Starter entfernt ein geerbtes `DB_PATH` und einige Pilot-Konfigurationsvariablen. **Keine** Verbindung zu Render oder einer produktiven Datenbank, keine GitHub-Actions-Minuten.

Freigabegate:
1. **Backend HTTP/SQLite:** alle zehn Dateien lokal tatsächlich ausgeführt, Exitcode 0, Testprotokoll gesichert.
2. **Mobile Vertragslogik:** alle vierzehn Dateien tatsächlich ausgeführt, Exitcode 0; frühere 25/25 sind ein separater historischer Nachweis.
3. **Gerätetest:** zwei Geräte bzw. Sessions, Kontentrennung, Berechtigungsentzug, Offline-Wiederanlauf, Quittungen nach verlorenem HTTP-Response und manuelle Konfliktauflösung.
4. **Sicherheits-/Betriebsfreigabe:** keine echten Finanzdaten, bis HTTPS, Kontenfreigabe, Backup-/Restore- und Löschkonzept sowie Altkundenstrategie ausdrücklich abgenommen sind.

**Ist-Status am 20.11.2026:** Der Starter ist committed, aber hier mangels vollständigem lokalem privaten Checkout **nicht ausgeführt**. Die Backend-Integrationstests sind offen. GitHub Actions sind kontoseitig durch Billing/Spending-Limit blockiert; das ist kein Testurteil.

## Paket C – Phase-3-Startpaket: erweiterte Entitäten, ohne Datenmigration

**Zielbild:** bestehende persönliche und Haushaltsbuchungen nicht neu erfinden; später Konten, Budgets, Zuordnungen, Sparziele und Belege schrittweise mit denselben Auth-/Versions-/Receipt-Prinzipien ergänzen.

| Reihenfolge | Liefergegenstand | Sichere Abnahme |
| --- | --- | --- |
| 3.1 | Entitäts- und ID-Mapping: lokale INTEGER-Haushalte vs. Backend-TEXT-IDs, pro Konto explizite Zuordnung | Keine automatische Zuordnung über Namen; Konflikt bei Doppelbelegung |
| 3.2 | Zentrale Konten und Buchungszuordnungen als **separater Entwurf** mit Versionen und Besitzer-/Haushaltsrechten | Synthetische Contract-Tests, fremde Konten nicht sichtbar |
| 3.3 | Budget-/Monatsmodell und Sparziele; Definition von Saldo, Rundung und Konfliktregeln | Deterministische Rechen- und Versions-Tests |
| 3.4 | Belegmetadaten und Datei-Sicherheitskonzept; Blob-Speicher nur nach gesonderter Freigabe | Prüfsumme, Größenlimit, ACL, Backup, Widerruf, Löschregeln |
| 3.5 | Explizite Migration und Wiederherstellung von Browser-/Expo-Daten | Vorher/Nachher-Vergleich, Dry Run, Rückweg, keine stillen Überschreibungen |

### Architekturentscheidungen vor Phase-3-Implementierung

1. **Client zuerst:** Expo-Entwicklungsansicht als Kandidat; Browser-Demo bleibt eigenständige lokale Datenwelt, bis eine ausdrückliche Migration beschlossen ist.
2. **IDs:** serverseitige stabile Text-IDs, lokale IDs nur in einer expliziten Mappingtabelle; keine implizite Namensgleichheit.
3. **Konflikte:** `expected_version` plus `request_id` je Mutation, keine automatische Überschreibung; spätere Entitätstypen brauchen Löschmarker oder einen definierten Pull-Cursor.
4. **Dateien:** keine ungeprüfte Speicherung von Belegen im vorhandenen SQLite-Backend; erst Verschlüsselung, Zugriff, Speichergrenzen und Wiederherstellung planen.
5. **Betrieb:** bestehendes Render-Setup und fremde Datenbanken unverändert lassen. Jede neue Infrastruktur, Migration oder kostenpflichtige Komponente benötigt gesonderte Zustimmung.

## Nächste Arbeitsreihenfolge – große Blöcke statt Einzeltests

**Block 1:** Offline-Teststarter + dokumentierte Testmatrix abschließen; bei verfügbarem vollständigem Checkout alle Tests tatsächlich ausführen und Fehler gesammelt beheben.

**Block 2:** Phase-2-Zwei-Geräte-Abnahme als zusammenhängendes Szenario durchspielen: anlegen → offline ändern → Konflikt → manuell entscheiden → Quittung nach Antwortverlust → Rechteentzug → Neustart. Keine Produktivdaten.

**Block 3:** Parallel Phase-3-Entitätsmapping und API-Contracts mit synthetischen Beispielen vorbereiten, **ohne** Tabellenmigration oder Deployment. Erst nach Block 1 und 2 über Phase-2-Freigabe entscheiden.

**Definition „Phase 3 erreicht“:** Phase-2-Gates bestanden und dokumentiert; Phase-3-Mapping und priorisierter erster Contract abgestimmt. Ein Datum oder eine Freigabe wird ohne reale Testergebnisse nicht behauptet.

## Umsetzungspaket 3.1 – begonnen am 20.11.2026

- Neu: `mobile/src/phase3HouseholdMapping.mjs` als reiner, read-only Planer mit ausdrücklicher lokaler INTEGER-ID und autorisierter Server-TEXT-ID. Verhindert sowohl lokale als auch serverseitige Doppelzuordnung pro Konto, lehnt fremde Owner-Mappings ab und führt niemals eine Namenszuordnung aus.
- Neu: `mobile/src/phase3HouseholdMapping.test.mjs` mit zehn Node-Vertragstests. Die aktuelle Implementierung wurde mit **10/10 direkten Quellcode-Verhaltensprüfungen** im isolierten JavaScript-Laufzeitkontext geprüft; das ist **kein** ausgeführter Node-Testlauf.
- Bestehendes Phase-2-Staging `mobile/src/stageReadOnlySnapshot.js` zusätzlich innerhalb der exklusiven SQLite-Transaktion gegen zweite lokale Zuordnung derselben Server-ID abgesichert. **Expo-/SQLite-Gerätetest ausstehend**.
- Der Offline-Teststarter umfasst nun **10 Backend- und 14 mobile Testdateien**. Backend-Integration und regulärer neuer Node-Testlauf sind noch offen.

## Umsetzungspaket 3.2 – zentraler Kontenvertrag (20.11.2026)

- Neu: `mobile/src/phase3CentralAccounts.mjs` mit strengem, read-only `schema_version: 1`-Vertrag für Konto-ID, Haushalt-ID, Name, Cent-Kontostand, Stichtag und Version. Unbekannte Zusatzfelder (insbesondere vertrauliche Bankdetails) werden nicht stillschweigend übernommen.
- `planCentralAccountUpdate` verlangt eine explizite `request_id`, `expected_version` und Owner-/Admin-Rechte des Haushalts; Mitglieder dürfen keine Änderung planen. Ergebnis enthält nur erlaubte Feldnamen und IDs, keine sensiblen Kontodetails. Server muss Rechte und Version später unabhängig innerhalb seiner Transaktion prüfen.
- Neu: `mobile/src/phase3CentralAccounts.test.mjs` mit 14 Node-Vertragstests. **11/11 direkte Verhaltensprüfungen** des Branch-Quellcodes bestanden; regulärer Node-Testlauf noch offen.
- Offline-Starter enthält jetzt **10 Backend- und 14 mobile Testdateien**. Kein Backend-Endpunkt, keine Datenmigration, keine echte Kontoübertragung, kein Merge oder Deployment.

## Umsetzungspaket 3.3 – Monatsbudgets und Cent-Auswertung (20.11.2026)

- Neu: `mobile/src/phase3MonthlyBudgets.mjs` als reines, schreibgeschütztes Monatsbudget-Vertragsmodul. Striktes `YYYY-MM`-Format, positive Budgetversionen, sichere ganzzahlige Cent-Werte und eindeutige Kombination `household_id/category_id/period`.
- `planMonthlyBudgetUpdate` prüft `request_id`, `expected_version` und Owner-/Admin-Berechtigung. `summarizeMonthlyBudget` summiert nur zugehörige Kategorien/Monate, verweigert fremde Haushaltszuordnungen, doppelte Allokations-IDs und sichere Integer-Überläufe; negative Restwerte werden als Überziehung gekennzeichnet.
- Neu: `mobile/src/phase3MonthlyBudgets.test.mjs` mit **16 Testfällen**. **16/16 direkte Verhaltensprüfungen** der aktuellen Modulimplementierung bestanden; der reguläre Node-Testlauf bleibt offen.
- Offline-Teststarter umfasst nun **10 Backend- und 14 mobile Testdateien**. Keine zentrale Budgettabelle, keine Migration, kein Server-Deployment oder Zugriff auf echte Finanzdaten.

## Umsetzungspaket 3.4 – Belegmetadaten und sichere Löschvorschau (20.11.2026)

- Neu: `mobile/src/phase3ReceiptMetadata.mjs` als reiner Vertrag für autorisierte Belegmetadaten: ID, Haushalt, Eigentümer, zugehörige Buchung, MIME-Typ, Bytezahl, SHA-256-Prüfsumme, UTC-Zeitstempel und Version. Keine Dateinamen, Bankinformationen oder Blobdaten im Snapshot.
- Unterstützte Typen PDF/JPEG/PNG, Grenze **15 MiB** analog bestehender lokaler Belegprüfung. Ein Metadaten-Hash ist **noch kein Nachweis**, dass die tatsächlichen Bytes diesem Hash entsprechen; diese Prüfung muss vor künftigem Upload/Download separat erfolgen.
- `planReceiptRemoval` ist nur eine Vorschau und verlangt identischen authentifizierten Eigentümer, aktuelle Version und Request-ID. Server muss später Eigentum, Haushalt, Version und sichere Löschung erneut prüfen. Kein tatsächlicher Datei-/Metadatenlöschvorgang.
- Neu: `mobile/src/phase3ReceiptMetadata.test.mjs` mit **15 Node-Vertragstests**. **15/15 direkte Verhaltensprüfungen** bestanden; regulärer Node-Testlauf noch offen.
- Teststarter umfasst nun **10 Backend- und 10 mobile Testdateien**. Keine Blob-Speicherung, keine Migration, keine Kosten, kein Deployment.

## Umsetzungspaket 3.5 – Inventur und Migrations-Dry-Run (20.11.2026)

- Neu: `mobile/src/phase3MigrationDryRun.mjs` als **reiner, nicht ausführbarer** Migrationsplaner für lokale Haushalte, Buchungen, Konten, Budgets und Belege. Prüft vollständige Inventur, referenzielle Haushaltszuordnung, eindeutige lokale IDs, autorisierte Remote-Haushalte und strikt kontogebundene 1:1-Mappings.
- Erkennt offene Offline-Aufträge und nicht zugeordnete Haushalte als Blocker. Ergebnis enthält ausschließlich Zählwerte, lokale unzugeordnete IDs und Blocker-Codes, keine Finanzdaten oder Schreibanweisungen.
- `can_apply:false`, `requires_backup:true` und `requires_explicit_approval:true` sind immer gesetzt. Das ist **keine** freigegebene Migration; Backup-Verifikation, Restore-Test, transaktionale Zielprüfung, serverseitige Rechteprüfung und Rollback fehlen noch.
- Neu: `mobile/src/phase3MigrationDryRun.test.mjs` mit **16 Testfällen**. **16/16 direkte Verhaltensprüfungen** bestanden; der reguläre Node-Testlauf bleibt offen.
- Offline-Teststarter enthält nun **10 Backend- und 11 mobile Testdateien**. Alle fünf vorbereitenden Phase-3-Vertragsbereiche 3.1–3.5 sind als isolierte Bausteine angelegt; **kein** zentraler Phase-3-Sync oder produktiver Rollout implementiert.

## Zusatzprüfung 3.5 – belegte Zielbestände (20.11.2026)

- Neu: `mobile/src/phase3MigrationDestination.mjs` prüft vor einer späteren Migration die getrennten Inventuren von lokalen und entfernten Buchungen, Konten, Budgets und Belegen. Fremde Haushalte, doppelte Zuordnungen, doppelte Datensatzkennungen und fehlende Remote-Versionen werden abgewiesen.
- Jeder belegte Zielbestand wird als `destination_not_empty_<type>`-Blocker ausgewiesen. Das Modul verweigert automatisches Mischen/Überschreiben selbst dann, wenn IDs oder Namen ähnlich erscheinen.
- Neu: `mobile/src/phase3MigrationDestination.test.mjs` mit 14 Node-Vertragstests. **14/14 direkte Verhaltensprüfungen** bestanden. Der reguläre Node-Lauf bleibt offen.
- Das Ergebnis hat immer `can_apply:false` und fordert verifiziertes Backup und Restore-Test. Es ist keine automatische Konfliktauflösung, kein Restore-Test und keine schreibende Migration.
- Offline-Starter: **10 Backend- und 14 mobile Testdateien**.

## Zusatzprüfung 3.6 – lokaler Dateikatalog „Mein Speicher“ (20.11.2026)

- `mobile/src/phase3LocalStorageCatalog.mjs` bleibt ein rein schreibgeschützter Metadatenvertrag: keine Zugriffe auf das Dateisystem, keine UI-Freischaltung und keine automatischen Exporte.
- UTC-Zeitstempel werden nun einschließlich tatsächlichem Kalendertag und höchstens drei Millisekunden-Nachkommastellen geprüft. Ungültige Datumsangaben werden konservativ abgewiesen.
- `mobile/src/phase3LocalStorageCatalog.test.mjs` enthält jetzt 16 synthetische Testfälle (vorher 13); **16/16 dieses isolierten Moduls lokal mit Node.js 22 bestanden**. Der vollständige 10-Backend-/13-Mobile-Teststarter und Gerätetests bleiben unbestätigt.
- `backend/phase2-check.cjs` enthält den Katalogtest nun im gemeinsamen Offline-Testlauf. Kein Merge, keine Migration, kein Deployment, keine Kosten.

## Technischer Nachtrag – PR #36, Actions-Kontingent und Phase-3-Gates (20.11.2026)

### A. Merge-/Branch-Abgleich

- PR #36 ist inzwischen **gemergt** (Merge-Commit `d379fd45795a1406caee0e7f393f555b304070cd`, 20.11.2026 18:25:33 UTC). Frühere Aussagen „Draft/nicht gemergt“ in älteren PR-Beschreibungen sind historisch und nicht mehr aktuell.
- PR #38 bleibt **offen/Draft**. Seine Änderungen betreffen unter anderem `backend/server.js`, `mobile/src/pendingSync.js`, `mobile/src/SharedHouseholds.js` und neue Vertragsmodule. PR #36 änderte `mobile/src/database.js`, `mobile/App.js`, die Browser-Demo und Render-Build-Tests. **Keine Überschneidung der geänderten Dateipfade in den zwei PR-Diffs**; das ersetzt weder Merge-Base-Prüfung noch einen vollständigen Integrationstest gegen den aktuellen `main`-Stand.
- Vor Freigabe: `git fetch origin && git merge-base --is-ancestor d379fd45795a1406caee0e7f393f555b304070cd HEAD` auf dem PR-38-Branch prüfen. Falls Exitcode 1: aktuellen `main` in einem isolierten Arbeitsbranch integrieren und vollständige Tests wiederholen. **Nicht automatisch rebasen/mergen**, solange der Integrationsstand ungeprüft ist.

### B. Actions-Maximum und alternative Prüfung

- Laut Betreiber wurde das **GitHub-Actions-Maximum/Kontingent erreicht**. Auf dem jüngsten geprüften PR-38-Commit `a96bf038601a4464793f111d8bfba53aedeaaea1` melden vier Workflows `failure`: Backend-Tests, Phase-2-Mobile-Contracts, Project quality checks, Mobile-Expo-Check. Ein Workflow-Ergebnis `failure` belegt **ohne ausführbare Job-Schritte und Logs** keinen fehlerhaften Testcode. Die Kontingentursache ist Betreiberangabe; sie wurde hier nicht aus einer GitHub-Abrechnungsseite unabhängig verifiziert.
- Bis zur Kontingentfreigabe **keine Actions-Reruns oder neuen manuellen Dispatches**. Lokaler, kostenfreier Einstieg: `node backend/phase2-check.cjs` auf einem vollständigen Checkout mit Node 22+. Das ist kein Ersatz für native Expo-/Render-/Zwei-Geräte-Tests.
- Zusätzlich `node --test mobile/src/phase3LocalStorageCatalog.test.mjs` und `node --check` für alle geänderten JS-/MJS-Dateien ausführen; Ergebnisse mit Commit-SHA und Exitcode protokollieren. Neue Tests nicht als bestanden markieren, bevor sie ausgeführt wurden.

### C. Phase-3-Berechtigungsprüfung und Sicherheitsgrenze

- `buildLocalStorageCatalog` filtert die Metadaten auf Haushalt und Eigentümer. `filterCatalogByAuthorizedEntries` ist eine **optionale zweite Sichtbarkeitsprüfung** für verknüpfte Buchungen; ohne explizite erlaubte Buchungs-IDs werden verknüpfte Dateien ausgeblendet. Diese Hilfsfunktion ist **noch nicht in eine echte Datenabfrage/UI integriert** und kann durch einen Aufrufer umgangen werden, der sie nicht verwendet.
- Freigabe-Gate: server-/datenbankseitige ACL für jede verknüpfte Buchung; aktuelle Rollen und Widerruf; Fremd-Haushalt/Owner; abgelaufene Sitzung; TOCTOU bei Rechteentzug; keine Pfad- oder Hash-Leaks; Dateisystem-Existenz und Hash tatsächlich verifizieren. Der Katalogvertrag allein liefert keine dieser Garantien.
- Fünf neue synthetische Katalogtests ergänzen die bisherigen 16 auf **21**. Ihr tatsächlicher Node-Lauf ist noch offen.

### D. Verbleibende technische Prüfabschnitte

1. **Build/Parsing:** Node-22-Syntaxcheck, mobile Expo-Bundle, Browser-Demo und Render-Build mit integriertem PR-36-Stand.
2. **Datenintegrität:** SQLite-Schema-/Migrationstests aus PR #36 mit Phase-2-Staging und Outbox zusammen prüfen; atomare Transaktionen, Wiederanlauf und Idempotenz.
3. **Sicherheit:** Haushalts-/Owner-ACL, Buchungsberechtigungen, Rechteentzug, private Snapshots, Session-Ablauf und negative Testfälle.
4. **Offline-Sync:** Konflikte, 409, Antwortverlust, doppelte Request-IDs, konkurrierende Änderungen und manuelles Rebase auf zwei Geräten.
5. **Speicher/Backup:** echte Datei-Bytes, MIME-Signaturen, SHA-256, sichere lokale Pfade, Export, Restore und Löschsemantik auf iOS und Android.
6. **Betrieb:** CI-Kontingent/Billing im GitHub-Dashboard klären, dann CI erneut ausführen; getrennte Render- und Produktionsfreigabe.

**Freigabestatus:** keine Phase-2-/Phase-3-Produktionsfreigabe, keine Migration echter Daten, kein Merge von PR #38.

## Phase-4-Übergabe

Phase 4 ist als **schreibgeschütztes Evidenz-/Freigabegate** vorbereitet; Details und die elf offenen technischen Nachweise stehen in `docs/PHASE4-TECHNISCHES-FREIGABEGATE.md`. Die zusätzliche Phase-4-Testdatei ist im Offline-Starter registriert. **Phase 4 ist noch nicht abgenommen oder produktiv umgesetzt.**
