# Read-only Bankanbindung: Berliner Sparkasse

## Ziel

Zwei getrennte Wege in LohnCheck anbieten:

1. Kontoauszug (CSV/PDF/Scan) lokal importieren und vor jedem Abgleich prüfen.
2. Berliner-Sparkasse-Konto über Open Banking ausschließlich lesend verbinden.

Die Verbindung darf Konten, Salden und Umsätze lesen. Zahlungsinitiierung, Überweisungen, Lastschriften, Zahlungsempfänger-Verwaltung und automatische Buchungen gehören nicht zum Umfang.

## Anbieterprüfung

- Enable Banking führt Berliner Sparkasse (DE) in einem Anbieter-Changelog als Integration: <https://enablebanking.com/blog/2026/02/17/enable-banking-changelog-january-2026>.
- Die Anbieterdokumentation beschreibt einen eingeschränkten Produktionsmodus für selbst verknüpfte Konten und individuelle, nicht kommerzielle Nutzung: <https://enablebanking.com/docs/api/linked-accounts/>.
- Die Dokumentation nennt kostenlosen Zugriff für verknüpfte Konten, beschreibt aber zugleich volumenabhängige Preise und Verträge für öffentlichen Produktivbetrieb. Vor einer Aktivierung müssen konkrete Bedingungen und mögliche Gebühren im Anbieter-Konto geprüft werden: <https://enablebanking.com/docs/faq/>.
- Die Abdeckung in der Anbieterliste ist noch kein praktischer Nachweis für Login, konkrete Kontotypen, Umsatztiefe oder erfolgreiche Autorisierung. Der persönliche Bankfluss ist `NOT_RUN`.

## Bestand im Haushaltsapp-Projekt

- Der lokale Kontoauszug-Import und die manuelle Lohnzettel-Abstimmung sind bereits vorhanden: CSV, PDF-Text und unterstützte Scans werden lokal ausgewertet; Duplikat- und Bestätigungslogik sind vorhanden.
- Es gibt einen serverseitigen Enable-Banking-API-Client, Mapper und lokalen Service für den Prüfentwurf. Der Service speichert minimale Sitzungsdaten AES-256-GCM-verschlüsselt, bindet sie an den authentifizierten App-Nutzer, verbraucht einmalige Zustimmungszustände und schließt die Banksitzung bei ausdrücklich bestätigtem Trennen. `backend/bank-connection-http.js` ergänzt jetzt eine separat testbare Route-Schicht für Anmeldung, Zustimmung, Callback, Zeitraumprüfung und bestätigtes Trennen. Sie ist noch nicht in `server.js` eingebunden und kann daher keine Liveverbindung bereitstellen.
- Das Haushaltsapp-Backend ist als Entwicklungsbackend dokumentiert. Es hat keine vollständige Produktionshärtung und darf laut `backend/README.md` nicht unverändert öffentlich bereitgestellt werden.
- Der aktuelle Render-Testdienst für die App ist statisch. In Render wurde bei der Bestandsaufnahme kein Haushaltsapp-Backenddienst gefunden. Provider-Schlüssel können daher nicht sicher in der PWA liegen und sind derzeit auch nicht durch einen vorhandenen Haushaltsapp-Server geschützt.

## Umsetzungsentwurf

1. Vorhandener lokaler Client signiert kurze RS256-JWTs aus injizierter Serverkonfiguration, nutzt feste HTTPS-Provider- und Rücksprungziele, blockiert Redirects und gibt Anbieterantworten nicht in Fehlern aus. Provider-Schlüssel bleiben ausschließlich serverseitig; niemals in Expo-Konfiguration, JavaScript-Bundle, APK, URL, Logs oder Git.
2. Nur Kontoinformation, Salden und Umsätze implementieren. Keine Payment-Initiation-Routen oder Payment-Berechtigungen.
3. Bankautorisierung über den Anbieter und die Sparkasse ausführen. Callback mit streng geprüftem `state`, festem Redirect, TLS, Ablaufzeit und CSRF-Schutz absichern.
4. Kontoverbindungen eindeutig dem authentifizierten App-Nutzer zuordnen. Kein Zugriff aus Haushaltsfreigaben auf private Banktransaktionen.
5. Importierte Umsätze zunächst in eine Review-Liste übernehmen. Provider-Transaktions-ID, Betrag, Datum und Konto für Idempotenz verwenden. Erst nach Nutzerbestätigung darf LohnCheck einen Gehaltsvergleich speichern; die Haushaltsbuchung bleibt eine eigene Bestätigung.
6. Verbindung widerrufen/pausieren und Einwilligungsablauf verständlich anzeigen. Anbieterfehler, abgelaufene Zustimmung und doppelte Umsätze sicher behandeln.
7. Provider-Sandbox mit synthetischen Konten testen. Den persönlichen Berliner-Sparkasse-Test erst ermöglichen, wenn ein kostenfreier, isolierter HTTPS-Backendpfad und die Berechtigungs-/Datenschutzprüfung nachgewiesen sind.

## Verbindliche offene Gates

- Geeigneter Haushaltsapp-Backend-Deploypfad ohne zusätzliche Kosten: `BLOCKED` (derzeit nicht vorhanden).
- Provider-Bedingungen, Gebühren und konkrete Eigenkontenfreigabe prüfen: `NOT_RUN`.
- Provider-Sandbox und Callback-End-to-End: `NOT_RUN`.
- Verschlüsselte Speicherung von Banktoken/Consent und Kontentrennung auf dem vorgesehenen Server praktisch nachweisen: `NOT_RUN`.
- Berliner-Sparkasse-Liveautorisierung und echte Umsätze: `NOT_RUN`; keine echten Kontodaten wurden abgerufen.
- Zahlungsinitiierung ausgeschlossen: Client und Mapper enthalten keine Zahlungsfunktion oder Payment-Endpunkte; dies ist mit synthetischen Tests abgesichert.

## Lokaler Adapter-Nachweis · 05.01.2027

- `backend/enable-banking-client.js` bildet die dokumentierten AIS-Schritte ab: Anbieterliste, Start der Zustimmung, Session-Autorisierung, Session-/Saldo-/Umsatzabruf. Es exportiert keine Zahlungsfunktion.
- `backend/enable-banking-mapper.js` verarbeitet gebuchte EUR-Zeilen, Haben/Soll, Buchungs-/Wertstellung und paginierte Antworten. Nicht gebuchte Zeilen werden übersprungen; unsichere gebuchte Zeilen erzeugen einen Fehlerhinweis und keinen geratenen Vorschlag. IBANs werden nicht in die Ausgabe übernommen.
- `backend/read-only-bank-feed.js` erzeugt nutzergebundene Review-Vorschläge, markiert doppelte Provider-IDs und lehnt unbekannte oder Zahlungsrechte ab.
- `backend/bank-connection-service.js` bindet Start-/Callbackzustand an den Nutzer, speichert nur reduzierte Sitzungsdaten verschlüsselt, holt Buchungen nur für einen vom Nutzer gewählten Zeitraum und bietet explizites Trennen mit providerseitigem Session-Schluss.
- Provider-, Mapper-, Service- und HTTP-Routentests verwenden ausschließlich generierte RSA-Testschlüssel, In-Memory-SQLite und synthetische Konten. Sie decken Klartextpersistenz, Nutzertrennung, Callback-Replay, Ablauf, ungültige Datumsbereiche, nicht bestätigtes Trennen und fehlende Payment-Routen ab.
- Nach der HTTP-Schicht: gezielte Banktests **25/25 PASS**; vollständige lokale Regression **1288/1288 PASS**, davon Backend **111/111 PASS**. `git diff --check` meldet keinen Whitespacefehler; Git weist nur auf die LF/CRLF-Konvertierung von `backend/package.json` hin.
- Offizielle API-Referenz: <https://enablebanking.com/docs/api/reference>. Es gibt lokale HTTP-Routen als isoliertes Modul, aber keinen Anbieterzugang und keine Verbindung zu Enable Banking oder der Berliner Sparkasse.

## HTTP-Schicht · lokal vorbereitet

- `backend/bank-connection-http.js` kapselt die Bank-API-Routen und verlangt für Listen, Start, Review und Trennen die bestehende Authentifizierungsfunktion. Der Callback akzeptiert nur Code plus einmaligen Service-State und antwortet ohne Cache, Referrer oder Rückgabe des Autorisierungscodes.
- Review gibt ausdrücklich `requiresConfirmation: true` zurück; es gibt keine Route zum Buchen oder Bezahlen. Der Modul-Export ist noch nicht in `backend/server.js` verdrahtet, weil das Backend laut Bestandsaufnahme Entwicklungsbackend ist und kein sicherer, freigegebener HTTPS-Server mit Provider-Secrets existiert.
- LohnCheck kann über den optionalen `bankFeedReview`-Eingang einen Read-only-Prüfentwurf in seine bestehende Auswahl von Gehaltseingängen übernehmen. `parseReadOnlyBankFeedReview` lehnt abgelaufene Zustimmung, Zahlungsrechte, nicht ausstehende Einträge, Nicht-EUR-Werte und unvollständige Felder ab. Importierte Provider-Transaktionshashes werden im privaten Tresor gespeichert und beim erneuten Prüfen pro Abrechnungsmonat idempotent abgewehrt; ältere Verlaufsdatensätze bleiben unverändert lesbar. Die App übergibt derzeit noch keinen Live-Feed, da der Backendpfad nicht aktiviert ist.
- Die Brücke nutzt nur lokale/synthetische Tests. Aktueller Expo-Webexport und `npm run pwa:build` PASS. Vollständige Regression **1292/1292 PASS** (LohnCheck-Integration 54/54, Backend 111/111); `git diff --check` PASS.

## Sicherheitsgrenze

Bis alle erforderlichen Gates bestanden sind, bleibt die bestehende manuelle Importmöglichkeit der nutzbare Weg. Keine Bankzugangsdaten an Codex übermitteln. Eine PWA-UI-Schaltfläche ohne sicheren Backendpfad wäre kein funktionsfähiger oder sicherer Bankanschluss und wird daher nicht als solcher ausgewiesen.

## Sicherheitsnachtrag · 08.01.2027

- Die Session-Autorisierung akzeptiert jetzt ausschließlich die Scope-Felder `balances`, `transactions` und `valid_until`. Zusätzliche oder unbekannte Rechte, insbesondere `payments`, werden vor der verschlüsselten Speicherung abgewiesen.
- Die Callback-Antwort entfernt den einmaligen Autorisierungscode mit einem nonce-geschützten Same-Origin-Script aus der sichtbaren Browseradresse. Der Response nutzt eine restriktive CSP, `no-store` und `no-referrer`; der Code wird nicht in die Antwort geschrieben.
- Neuer synthetischer Negativtest: Ein Anbietergrant mit Kontostand, Umsätzen **und** Zahlungsrecht wird verworfen; es wird keine Bankverbindung angelegt.
- Bank-Client-, Mapper-, Feed-, Service- und HTTP-Tests: **26/26 PASS**. Vollständige Backend-Suite unter Node 24.19.0: **106/106 PASS**. `npm audit --prefix backend --audit-level=moderate`: **0 vulnerabilities**.
- Beide Backend-Workflows fehlten zuvor die Lockfile-Installation; der integrierte Qualitätsworkflow ist korrigiert, und die separate Backend-Prüfung erhält dieselbe `npm ci`-Stufe.
- Diese Korrektur macht die Routen nicht live: `server.js` bindet das isolierte Routenmodul weiterhin nicht ein. Ein sicheres dauerhaftes HTTPS-Backend, providerseitige Bedingungen/Einwilligung und ein Sandbox-Ende-zu-Ende-Nachweis fehlen weiterhin. Kein Anbieterzugriff und keine echten Bankdaten wurden verwendet.

## Anbieterbedingungen geprüft · 08.01.2027

- Enable Banking nennt Control Panel und API unter seinen am 09.01.2026 aktualisierten Bedingungen als kostenfrei. Der Production-Modus ohne Vertrag ist jedoch nur zur Evaluation oder persönlichen Nutzung mit verknüpften eigenen Konten erlaubt; öffentliche Nutzung, Konten anderer Personen und geschäftliche Nutzung fallen nicht darunter. Bestehende individuelle Verträge können Vorrang haben.
- Damit ist ein eigener, auf das verknüpfte eigene Konto beschränkter Test grundsätzlich als kostenlose Anbieteroption beschrieben. Das ist keine Freigabe zur Nutzung echter Finanzdaten in unseren synthetischen Entwicklungstests.
- Die deutsche Anbieteranleitung beschreibt für Sparkassen den Redirect zur Bank und S-pushTAN beziehungsweise chipTAN. Ein Enable-Banking-Changelog führt Berliner Sparkasse als Integration auf; die Verfügbarkeit für das konkrete Konto und ein erfolgreicher persönlicher Autorisierungsablauf wurden hier nicht praktisch bestätigt.
- Der aktuelle Haushaltsapp-Renderdienst ist eine statische PWA. Es fehlt weiterhin ein sicherer, dauerhaft erreichbarer HTTPS-Backendpfad für Anbieterschlüssel, Callback und verschlüsselte Verbindungsdaten. Daher gibt es noch keinen nutzbaren In-App-Bankzugang. CSV/PDF-Import bleibt der verwendbare Weg.
- Quellen: [Enable Banking Terms](https://enablebanking.com/terms/), [FAQ](https://enablebanking.com/docs/faq), [eigene Konten im eingeschränkten Modus](https://enablebanking.com/docs/api/linked-accounts), [Deutschland/Sparkasse](https://enablebanking.com/docs/markets/de), [Januar-2026-Changelog](https://enablebanking.com/blog/2026/02/17/enable-banking-changelog-january-2026).

## Android-Build-Nachtrag · 01.01.2027

- Der geschützte Testsignaturschlüssel war vorhanden; der zuletzt verzeichnete Release war VersionCode 63. VersionCode 64 wurde einmal über `build-android-new-test-release.ps1` angestoßen.
- Gradle 9.4.1 erreichte `:expo-modules-core:mergeReleaseNativeLibs`, brach nach 8:47 Minuten jedoch mit `AccessDeniedException` im generierten `mobile/node_modules/expo/node_modules/expo-modules-core/android/build/.../arm64-v8a` ab. Vorher erschienen zahlreiche Warnungen zu veränderten unveränderlichen Gradle-Transform-Caches. Es wurde keine APK verifiziert oder ausgegeben; Signaturmetadaten wurden nicht auf Version 64 fortgeschrieben.
- Der betroffene Ordner erbt eine Windows-ACL mit verweigertem `DeleteChild` für `Everyone` und Schreibverweigerung für die Codex-Sandboxgruppe. Keine ACL wurde verändert und kein Build-Retry ausgeführt. Nächster sicherer Ansatz: isolierter kurzer Buildpfad mit normal vererbten Projekt-Buildrechten oder eine gezielte Gradle-Auslagerung der Expo-Unterprojekt-Buildverzeichnisse aus `node_modules`; vorher prüfen, dass dabei keine Sicherheitsrichtlinie abgeschwächt wird.

## Android-Build-Abschluss · 01.01.2027

- Der dokumentierte erste Fehler wurde in einer isolierten Buildkopie unter `C:\HA` behoben, ohne ACLs, die globale Ausführungsrichtlinie oder den geschützten Signaturschlüssel zu ändern. Nach zwei fehlgeschlagenen Läufen wegen unvollständig synchronisierter Quellkopie wurden 375 aktuelle mobile Projektdateien (ohne `node_modules` und generierte Dist-/Buildordner) abgeglichen. Der anschließende Lauf der vorhandenen geschützten Release-Pipeline war erfolgreich.
- Gradle 9.4.1, CMake 3.31.6 und NDK 27.1.12297006; `assembleRelease` **BUILD SUCCESSFUL**. Die Pipeline bestätigte Paket `app.haushalt.planer.test2`, VersionCode **64** und das bereits dokumentierte Zertifikat `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`.
- APK: `C:\Users\cstau\OneDrive\Desktop\Haushaltsapp-Smartphone-Test\Haushaltsapp-test2-v64.apk`, 121742993 Byte, SHA-256 `A6E6C731812138B7F6ECD616F1851E42FBFB6188D1FEAA75FB9C9D7C6DAED865`.
- Die APK wurde gebaut und kryptografisch/metadatenbezogen geprüft; Installation auf einem physischen Android-Gerät, Update über die Vorversion und Erhalt vorhandener Gerätedaten bleiben **NOT_RUN**.
- Nach dem Build: `node scripts/run-full-regression.cjs` **1292/1292 PASS** (Root CJS 718, Root ESM 12, Mobile CJS 39, Desktop CJS 4, Mobile ESM 354, LohnCheck-Integration 54, Backend 111).

## LohnCheck-Review-Korrektur · 01.01.2027

- Unsigned CSV-Umsätze mit neutraler Beschreibung bleiben nach dem Import unklassifiziert. LohnCheck bietet jetzt eine explizite manuelle Bestätigung „Als Gehaltseingang bestätigen“ für den privaten Vergleich an; der Quellumsatz wird nicht stillschweigend geändert und ohne die Bestätigung wird der Vergleich nicht freigegeben.
- Die zusätzliche synthetische Chromium-Regressionssequenz bestätigt zuerst den gesperrten Zustand, danach die explizite Richtungswahl und schließlich den Vergleich. Sie speichert keine Haushaltsbuchung. `verify-browser-ocr-runtime.cjs` **PASS**, keine externen Requests/Browserfehler; gezielte Tests **68/68 PASS**, Gesamtregression **1294/1294 PASS**.
- PWA-Export lokal **PASS**, Build-ID `4b1cd3e7b446f8b3`. Signierte Test-APK v65: Paket `app.haushalt.planer.test2`, VersionCode 65, Zertifikat-SHA-256 `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`, APK-SHA-256 `4621758CBE14B75445CED48D68B4540DD3EBA4CC7B5FB276C16E82B8E60D7F0F`; Datei `C:\Users\cstau\OneDrive\Desktop\Haushaltsapp-Smartphone-Test\Haushaltsapp-test2-v65.apk`.

## Wiederverwendbare Kurzpfad-Vorbereitung · 01.01.2027

- `scripts/build-android-test-release-shortpath-copy.ps1` kopiert `mobile` und `scripts` ohne Node-Abhängigkeiten oder generierte Buildausgaben in einen neuen kurzen Ordner außerhalb des Checkouts, verifiziert alle kopierten Quellen per SHA-256 und delegiert anschließend an `build-android-new-test-release.ps1`.
- Vorhandene BuildRoot-/APK-Pfade werden abgelehnt. Die Kopie bleibt bei Fehlern zur Diagnose erhalten. Ein dauerhafter Gradle-Cachepfad außerhalb des Repositories ist als Parameter vorgesehen.
- Der Orchestrator erhielt PowerShell-Parseprüfung und drei statische Schutztests (**3/3 PASS**); vollständige Regression danach **1297/1297 PASS**. Noch kein zweiter APK-Build über diesen neuen Orchestrator.
- Volle `npm audit --audit-level=moderate`-Prüfung für `mobile` und `backend`: **0 vulnerabilities** in beiden Lockfile-Ständen.
