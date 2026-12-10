# Lokale Qualitätsprüfung ohne EAS oder zusätzliche Actions-Kosten

Stand: 10.12.2026
Ausgangscommit: `38778854ed7fac918f7f2582188e88dfccd9b417`

## Reproduzierbare lokale Prüfung

Die Workflows verwenden Node 22. Die Windows-Lokalprüfung kann dieselbe Node-Hauptversion ohne EAS und ohne kostenpflichtige Dienste mit dem kostenlosen npm-Paket `node@22` ausführen. Voraussetzung für den ersten Aufruf ist Internetzugriff auf die npm-Registry; die Laufzeit wird lokal im npm-Cache wiederverwendet.

```powershell
# Gesamtregression; der Sammelrunner zählt Node-22- und neuere Node-Testberichte.
npx.cmd --yes --package=node@22 -- node scripts/run-full-regression.cjs

# Mobile-Expo-Check (Arbeitsverzeichnis mobile)
Push-Location mobile
npx.cmd --yes --package=node@22 -- node .\node_modules\expo\bin\cli install --check
npx.cmd --yes --package=node@22 -- node .\node_modules\expo\bin\cli export --platform ios --output-dir dist-local\ios
npx.cmd --yes --package=node@22 -- node .\node_modules\expo\bin\cli export --platform android --output-dir dist-local\android
npx.cmd --yes --package=node@22 -- node .\node_modules\expo\bin\cli export --platform web --output-dir dist
Pop-Location
node scripts/prepare-actual-pwa.cjs

# Mobile-Unit-Workflow
Get-Content mobile/src/moneyRules.js -Raw | npx.cmd --yes --package=node@22 -- node --input-type=module --check
Get-Content mobile/src/receiptFiles.js -Raw | npx.cmd --yes --package=node@22 -- node --input-type=module --check
Get-Content mobile/src/database.js -Raw | npx.cmd --yes --package=node@22 -- node --input-type=module --check
npx.cmd --yes --package=node@22 -- node --test mobile/tests/*.test.cjs

# Project-Quality-Workflow
npx.cmd --yes --package=node@22 -- node scripts/check-render-static.cjs
npx.cmd --yes --package=node@22 -- node --check public-demo/csv-preview.js
npx.cmd --yes --package=node@22 -- node scripts/check-pwa.cjs
npx.cmd --yes --package=node@22 -- node --test scripts/csv-preview.test.cjs scripts/statement-periods.test.cjs scripts/three-month-preview.test.cjs scripts/offline-import-shell.test.cjs scripts/pdf-statement-text.test.cjs scripts/household-sharing.test.cjs scripts/recurring-suggestions.test.cjs scripts/fixed-schedule.test.cjs scripts/statement-reconciliation.test.cjs scripts/contract-history.test.cjs scripts/contract-payments.test.cjs

# Separater Phase-1-Workflow und Browser-Demo-Workflow
npx.cmd --yes --package=node@22 -- node --test tests/backup-v4-*.test.cjs
node --check docs/demo/sw.js
```

`run-full-regression.cjs` deckt zusätzlich Root-CJS/ESM, Mobile-CJS/ESM und Backendtests ab. Artifact-Uploads aus Actions sind reine Diagnostik und keine Qualitätsprüfung; lokale Testausgaben bleiben die maßgebliche Evidenz. Für jede Änderung sind außerdem `git diff --check` und ein Secret-Scan des tatsächlich zu commitenden Diffs erforderlich. Geräte-, Netzwerk- und Cloud-Nachweise dürfen nicht aus einem lokalen Export abgeleitet werden.

## GitHub Actions und Merge-Regeln

Die Workflowdateien definieren automatische Trigger und Prüfkommandos, aber keine Merge-Regel. Das Repository ist privat; die GitHub-API-Integration kann die Branch-Protection-Einstellungen nicht lesen. Die offizielle GitHub-Dokumentation beschränkt Branch Protection/Rulesets für private Repositories auf Pro/Team/Enterprise. Die Repository-API meldete beim Schutzregelzugriff, dass ein Upgrade nötig wäre. Daher gibt es im aktuellen kostenlosen privaten Repository keinen nachgewiesenen, verfügbaren Actions-basierten Merge-Gate. Ein fehlgeschlagener Workflow bleibt trotzdem ein fehlgeschlagener/nicht ausgeführter Lauf und wird nicht in PASS umgedeutet. Es wird keine Schutzregel umgangen.

Runner-, Kontingent- und Abrechnungsdetails sind über die verfügbare GitHub-Integration nicht abrufbar. Auf dem vorherigen PR-Commit beendeten die kontrolliert erneut ausgelösten Jobs vor Runner-Zuweisung (`runner_id=0`, leere Schritte, keine abrufbaren Logs); die Ursache im Kontingent/Billing konnte nicht bestätigt werden. Es wurde weder ein kostenpflichtiges Limit erhöht noch ein weiterer unveränderter Lauf manuell gestartet.

## Ergebnisse dieser Runde

- Expo SDK `~58.1.2`; `expo install --check` besteht nach Angleichung von React Native auf `0.88.2`; Expo Doctor: **20/20 PASS**.
- iOS-, Android- und Web-JavaScript-Exports wurden lokal unter Node 22 erstellt. Der Expo-Webexport bündelt SQLite-WASM, PDF.js und lokale OCR-Ressourcen; es wird kein EAS benutzt.
- Regression unter Node 22: **1132/1132 PASS** (Root CJS 690, Root ESM 12, Mobile CJS 37, Mobile ESM 307, Backend 86). Der Sammelrunner wurde ergänzt, damit er sowohl das `# tests`-Summary von Node 22 als auch das neuere Informationssymbol-Format zählt.
- Actions-Gegenstücke: syntaktische Mobile-Prüfungen, 37 Mobiletests, Backendtests über Gesamtregression, PWA-Asset-/Shellprüfungen, 167 explizite Projektqualitätstests und 323 isolierte Backup-/Recoverytests: PASS. Das PWA-Asset-Skript kennzeichnet ausdrücklich, dass dies kein Geräte- oder Sicherheitstest ist.
- Backend `npm audit --omit=dev --audit-level=moderate`: **0 Schwachstellen**. Mobile Audit: **3 moderate transitive Meldungen** in `css-what@6.2.2` über `css-select@5.2.2` / `react-native-svg@15.16.0`. App-Quellcode verwendet nur statische SVG-Formen und exponiert keine nutzergesteuerte CSS-Selector-/SVG-CSS-Auswertung. Ein `--force`-Downgrade wäre ein Breaking Change und wurde nicht ausgeführt. Die Audit-Meldung bleibt offen.
- Dynamische Chromium- und OCR-Prüfungen für Foto, durchsuchbares PDF und Scan-PDF sind am vorherigen App-Stand PASS; lokale Verarbeitung, editierbare Vorschläge, keine externen Requests. Echte Safari-/iPhone-Ausführung bleibt **NOT_RUN**. Der dokumentierte Windows-WebKit-Lauf erreicht `crossOriginIsolated`, scheitert aber bei SQLite mit transientem Initialisierungsfehler; kein unveränderter Wiederholungsversuch.
- Android VersionCode 9 Build: **BLOCKED**. Zwei Versuche scheiterten im nativen Expo-Modules-Core/Ninja-Build an der fehlenden Verzeichniserstellung `CMakeFiles/expo-modules-jsi.dir/C_/Users/.../common/cpp`. Der zweite Versuch legte die aus dem generierten Ninja-Build identifizierten Zielordner innerhalb des CMake-Ausgabebaums vorab an, änderte den Fehler jedoch nicht. Kein weiterer Wiederholungsversuch ohne neue Erkenntnis. Es wurde keine APK als Version 9 bestätigt oder bereitgestellt.
- PWA, Kategorien, Unterkategorien, hierarchische Budgets, lokal bestätigungspflichtige Foto-/PDF-OCR und gruppierte Navigation sind im Quellcode enthalten. Die aktuelle vollständige PWA kann lokal aus dem geprüften Webexport bereitgestellt werden.
- PR #50 war am Ausgangsstand offen und mergeable. Merge und Render-Deployment wurden in dieser Runde wegen der nicht sauberen Mobile-Auditmeldung, des fehlgeschlagenen Android-Release-Builds und fehlender echter iOS/Safari-Abnahme nicht ausgeführt.

## Offene Freigabe- und Abnahmepunkte

1. RN-0.88.2-Windows-CMake/Ninja-Blockade in einer kompatiblen nativen Build-Umgebung beheben oder belastbar reproduzieren; danach signierte APK VersionCode 9 verifizieren.
2. Mobile `css-what`-Auditmeldung nach kompatibler upstream-Korrektur erneut bewerten; keine Breaking-Overrides ohne vollständige native/Web-Verifikation.
3. Echte iPhone/Safari-Installation, SQLite-Persistenz, Offline-Start und lokale OCR mit synthetischen Testbelegen prüfen.
4. Erst danach PR #50 normal ohne Bypass mergen und den separaten kostenlosen Render-Testdienst aktualisieren/live prüfen.

## Wiederholung nach lokalem Commit 612f0f9

- **Node-Version:** `node@22.24.0` wurde einmal aus dem bereits bezogenen kostenlosen npm-Paketcache direkt ausgefuehrt. In der verwalteten Windows-Sitzung benoetigt dessen Cachepfad eine geschuetzte Prozessausfuehrung; es wurde kein weiterer Registry-Zugriff erzwungen.
- **Expo-Abhaengigkeiten:** Das Online-`expo install --check` scheiterte mit `EACCES` beim Netzwerkzugriff. `EXPO_OFFLINE=1 expo install --check` meldet `Dependencies are up to date`, warnt aber ausdruecklich `Dependency validation is unreliable in offline-mode`; deshalb ist dies nur ein lokaler Hinweis. Der letzte vollstaendige Online-Check und Expo Doctor **20/20** PASS stammen vom Commit `c109f71`; `mobile/package.json` und `mobile/package-lock.json` sind seit diesem Commit unveraendert.
- **Plattformexporte unter Node 22:** iOS, Android und Web-JavaScript wurden exportiert. Der CI-identische iOS-Aufruf mit Hermes-Bytecode scheiterte beim Start von `hermesc.exe` mit Windows `permission denied`. Mit dem offiziellen Expo-Schalter `--no-bytecode` wurden iOS und Android erfolgreich gebuendelt; das prueft den JavaScript-Export, ist aber keine native APK-/IPA-Erstellung. Webexport und PWA-Verpackung PASS; PWA-Build-ID `e03e253f705fe70f`.
- **Workflow-Gegenpruefung:** `node scripts/run-full-regression.cjs` unter Node 22: **1136/1136 PASS** (Root CJS 691, Root ESM 12, Mobile CJS 37, Mobile ESM 310, Backend 86). Damit sind die Mobile-, Backend-, Projektqualitaets- und Phase-1-Testdateien der Workflows abgedeckt. Mobile- und Backend-Syntax, Render-Static-Check, CSV-Syntax, PWA-Shell, Demo-Inline-JavaScript, Demo-Service-Worker, Manifest/Icon: PASS unter Node 22. Der `npm install`-Setupschritt wurde nicht erneut ausgefuehrt; das vorhandene Lockfile/`node_modules` wurde nicht veraendert.
- **GitHub:** PR #50 ist weiterhin offen, mergeable und auf Remote-Head `c109f71`. Fuer diesen Head sind drei PR-Workflows und ein Push-Workflow fehlgeschlagen; der kombinierte Status-API-Endpunkt liefert keine Statuses. Laut Workflow-YAML stehen dort Trigger und Jobs, keine Merge-Regel. Die aktuelle Branch-Protection-/Ruleset-Konfiguration ist ueber die verfuegbare GitHub-Integration nicht lesbar; deshalb weder Schutzregel als fehlend behauptet noch umgangen. Kein weiterer Retry.
- **Render:** Der Dienst `haushaltsapp-expo-pwa-test` ist ein Static-Site-Dienst mit `autoDeploy=yes`, Branch `integration/complete-haushaltsapp-consolidation`, Publish-Pfad `mobile/dist`. Der aktuell live geschaltete Deploy bleibt `dep-dcd8qri9lscs73dljkn0` / Commit `c109f71`. Push des lokalen Stands wuerde automatisch einen neuen Live-Deploy ausloesen.
- **Freigabegrenze:** Trotz bestandener lokaler Regression bleiben WebKit-SQLite, echtes iPhone-Safari und ein signierter APK-Neubau offen. Der VersionCode-10-Build wurde durch die aktive PowerShell-Execution-Policy verweigert; diese wurde nicht umgangen. Daher wurden weder lokale Commits gepusht noch PR #50 gemergt oder Render aktualisiert.