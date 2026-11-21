# Installierbare App – Build- und Geräteabnahme

Stand: 21.11.2026 · **NOT_RUN / keine APK oder IPA erstellt**

## Zweck und Grenzen
Das Hauptprodukt ist eine **installierbare Android-/iPhone-App**, nicht die Browser-Demo. Diese Anleitung beschreibt eine sichere Vorprüfung; sie belegt weder eine fertige Store-App noch eine erfolgreiche Synchronisierung. Nur Entwicklungsbranch `plan/phase2-zentrale-speicherung-2026-11-20`, fiktive Finanzdaten, keine Änderung an `main`. **Keine kostenpflichtigen Cloud-Builds, Store-Uploads oder Deployments ohne ausdrückliche Freigabe.**

## Vorliegende Konfiguration (Quellcodeprüfung, keine Build-Bestätigung)
- `mobile/app.json`: Expo-App `Haushaltsplaner`, Slug `haushaltsplaner`, Version `0.1.0`, Android-Paket `app.haushalt.planer`; keine explizite iOS-Bundle-ID.
- `mobile/eas.json`: Profil `preview` setzt `distribution: internal` und Android-`buildType: apk`. Das beschreibt ein potenziell installierbares Android-Artefakt, **aber ein Build wurde nicht gestartet**.
- `ios-simulator` ist für den Simulator, nicht für ein echtes iPhone. `iphone-test` verwendet aktuell `distribution: store`, also **kein** geeignetes Profil für die hier beabsichtigte interne iPhone-Geräteabnahme. iOS-Signing, Bundle-ID und geeignete interne Verteilung vor einem iPhone-Build gesondert planen.
- `mobile/package.json`: Expo 54, React Native 0.81.5, `npm run test:voice`; die Vorschau ist textbasiert, ohne Mikrofon oder automatische Speicherung.

## Aktueller Build-Blocker: fehlende Lockdatei

**Am 21.11.2026 direkt im Entwicklungsbranch überprüft:** Weder `mobile/package-lock.json` noch `mobile/npm-shrinkwrap.json`, `mobile/yarn.lock` oder ein Root-`package-lock.json` sind vorhanden. Damit ist `npm ci` im Mobile-Projekt derzeit **BLOCKED**, bevor es überhaupt zu einem reproduzierbaren Build kommen kann. Dies ist eine Quellcode-/Dateibestandsprüfung; `npm ci` wurde nicht ausgeführt.

**Sichere Behebung (noch nicht durchgeführt):** Auf einem Rechner mit funktionierendem npm-Registry-Zugang den Entwicklungsbranch auschecken, im Ordner `mobile` mit passender Node-/npm-Version zunächst `npm install --package-lock-only --ignore-scripts` zur Lockdatei-Erzeugung verwenden, die aufgelösten Abhängigkeiten auf unerwartete Änderungen und bekannte Risiken prüfen, anschließend `npm ci` und die Tests tatsächlich ausführen. Die geprüfte Lockdatei separat committen. Falls die Paketauflösung scheitert, BLOCKED dokumentieren und nicht durch unkontrollierte Paketupdates umgehen.

## Tatsächliche lokale Umgebungsprüfung (21.11.2026)
- `node --version` → **v22.16.0**; `npm --version` → **10.9.2**.
- `npm ping --fetch-retries=0 --fetch-timeout=5000` → **FAIL**: `getaddrinfo EAI_AGAIN registry.npmjs.org` (DNS/Netzwerkzugriff nicht verfügbar).
- `npm cache ls expo` und `npm cache ls react-native` → keine zwischengespeicherten Paketdaten. **Keine Lockdatei generiert**, kein `npm ci` ausgeführt, keine APK erstellt.
- **Wichtig:** Die reinen Node.js-Tests aus `test:voice` benötigen selbst keine installierten Expo-Abhängigkeiten. Auf einem **vollständigen Checkout** kann `cd mobile && npm run test:voice` daher bereits vor `npm ci` ausprobiert werden; danach für reproduzierbare App-Builds weiterhin die Lockdatei und `npm ci` nachholen. Der Lauf im Originalcheckout ist hier weiterhin **NOT_RUN**.

## Automatischer Offline-Vorcheck (neu; Testausführung noch offen)
- Im vollständigen Checkout: `cd mobile && npm run check:build` (nur Node.js-Bordmittel, keine Installation und kein Cloud-Build). Meldet sechs Konfigurationsprüfungen als PASS/BLOCKED und beendet bei Blockern mit Exit-Code 1.
- `npm run test:build` führt vier synthetische Unit-Tests des Vorchecks aus. **Diese Tests wurden hier noch nicht tatsächlich ausgeführt.**
- Die Lockdatei wird nicht nur auf Existenz geprüft: gültiges npm-Lockformat (v2+), Name, Version und direkte Abhängigkeiten müssen mit `package.json` übereinstimmen. Diese statische Prüfung ersetzt **nicht** `npm ci` oder eine Integritäts-/Sicherheitsprüfung aller aufgelösten Pakete.\n- Aufgrund des bekannten Dateibestands sind aktuell mindestens `lockfile`, `ios-bundle-id` und `ios-internal` BLOCKED. Der Vorcheck prüft **nicht**, ob ein Build tatsächlich funktioniert, ob die Signierung gültig ist oder ob die App auf Geräten sicher läuft.
- Ein bestandener Konfigurationscheck ist nur eine notwendige Vorprüfung, **keine Build- oder Release-Freigabe**.

## Ausgeführter lokaler Vorcheck (21.11.2026)
- **Tatsächlich ausgeführt:** `node --test buildPreflight.test.mjs` mit aus GitHub rekonstruierten aktuellen Quelltexten; zuerst **FAIL durch Syntaxfehler** im vierten Test, danach korrigiert (Commit `e11d409`) und erneut ausgeführt: **4/4 PASS, 0 FAIL** (Node v22.16.0).
- **Tatsächlich ausgeführt:** `node mobile/scripts/buildPreflight.mjs` in einer **lokalen Rekonstruktion der aktuellen GitHub-Konfigurationsdateien**. Ergebnis: **3 PASS** (`expo`, `android-package`, `android-preview-apk`), **3 BLOCKED** (`lockfile`, `ios-bundle-id`, `ios-internal`), **Exit-Code 1**.
- **Einschränkung:** Kein vollständiger Originalcheckout; Konfiguration und Tests wurden lokal aus GitHub-Inhalten nachgebildet. Keine Abhängigkeiten installiert, keine APK/IPA gebaut, keine Geräteprüfung durchgeführt. Original-`npm run test:build` bleibt NOT_RUN.

## Plattformgetrennte Offline-Prüfung (neu, 21.11.2026)
- `cd mobile && npm run check:build:android` prüft **nur** gemeinsame Voraussetzungen (gültige npm-Lockdatei, Expo-Konfiguration) und Android-Paket/APK-Profil. Fehlende iOS-Konfiguration verhindert diesen Android-Check **nicht**.
- `npm run check:build:ios` prüft gemeinsame Voraussetzungen sowie iOS-Bundle-ID und internes iPhone-Profil. `npm run check:build` prüft weiterhin **beide** Plattformen gemeinsam.
- Drei weitere synthetische Node-Tests für die Plattformtrennung ergänzt: `npm run test:build` umfasst jetzt **7 definierte Tests**. **Die sieben Tests und die drei CLI-Modi wurden anschließend in einer lokalen Rekonstruktion tatsächlich ausgeführt (siehe Abschnitt unten).**
- Aus dem bekannten GitHub-Dateibestand folgt für Android weiterhin mindestens **BLOCKED: lockfile**. Der Android-spezifische Vorcheck ist keine Bestätigung für eine installierbare APK, Signierung oder Datenintegrität.

## Ausführung der Plattformtrennung (21.11.2026)
- **Tatsächlich ausgeführt** mit Node v22.16.0 und lokal aus GitHub-Dateien rekonstruierter Konfiguration: `node --test mobile/scripts/buildPreflight.test.mjs` → **7/7 PASS, 0 FAIL**.
- **Tatsächlich ausgeführt**: `node mobile/scripts/buildPreflight.mjs android` → **3 PASS / 1 BLOCKED** (`lockfile`), Exit-Code **1**.
- **Tatsächlich ausgeführt**: `node mobile/scripts/buildPreflight.mjs ios` → **1 PASS / 3 BLOCKED** (`lockfile`, `ios-bundle-id`, `ios-internal`), Exit-Code **1**.
- **Tatsächlich ausgeführt**: `node mobile/scripts/buildPreflight.mjs` → **3 PASS / 3 BLOCKED**, Exit-Code **1**.
- Die GitHub-Quellen wurden in eine lokale Teststruktur übertragen; **kein vollständiger Originalcheckout** und keine Installation von npm-Abhängigkeiten. Der Build bleibt BLOCKED, keine APK/IPA erstellt.

## Lockdatei-Abgleich erweitert (21.11.2026)
- Die statische Prüfung vergleicht direkte, Entwicklungs- und optionale Abhängigkeiten zwischen `package.json` und Lockdatei **unabhängig von der Reihenfolge der JSON-Schlüssel**. Eine geänderte `devDependencies`-Liste ohne passende Lockdatei blockiert den Vorcheck.
- Zwei zusätzliche synthetische Tests für Schlüsselreihenfolge und veraltete Entwicklungsabhängigkeiten ergänzt. Damit sind **9 Tests definiert**. **Diese zwei Tests wurden später im 12/12-Lauf ausgeführt**; zuletzt waren 7/7 in der lokalen Rekonstruktion erfolgreich.
- Weiterhin gilt: Ein statisch passender Root-Eintrag belegt **nicht** die Vollständigkeit aller transitiven Paketauflösungen. Erst `npm ci` und die nachfolgenden Tests können den tatsächlichen Installationsweg prüfen.

## npm-Shrinkwrap-Vorrang korrekt berücksichtigt (21.11.2026)
- npm verwendet bei gleichzeitiger Existenz `npm-shrinkwrap.json` vorrangig vor `package-lock.json`. Der Offline-Vorcheck prüft jetzt **nur die von npm bevorzugte Datei**. Eine defekte oder veraltete Shrinkwrap-Datei darf nicht durch eine gültige `package-lock.json` verdeckt werden.
- Zwei synthetische Regressionstests hinzugefügt: ungültiges Shrinkwrap-JSON und veraltete Shrinkwrap-Abhängigkeiten bei gültiger Package-Lockdatei. Damit sind **11 Tests definiert**. **Diese vier Tests wurden später im 12/12-Lauf ausgeführt (siehe aktuellen Abschnitt)**.
- Der tatsächliche Installations-/Buildnachweis steht weiterhin aus. Diese Prüfung führt **kein** `npm ci` aus.

## Ungültige JSON-Strukturen sicher blockieren (21.11.2026)
- Der Vorcheck weist `null`, Arrays und fehlende Expo-Objekte in den drei Konfigurationsdateien jetzt als **BLOCKED: config** zurück, statt bei späterem Eigenschaftszugriff unkontrolliert abzustürzen.
- Ein weiterer synthetischer Regressionstest prüft `package.json = null`, `app.json.expo = null` und `eas.json = []`. Insgesamt sind **12 Tests definiert**; **Diese fünf Tests wurden später im 12/12-Lauf ausgeführt (siehe aktuellen Abschnitt)**.
- Für eine neue Testbestätigung im vollständigen Checkout: `cd mobile && npm run test:build`; danach `npm run check:build:android` (wegen fehlender Lockdatei weiterhin erwarteter Exit-Code 1).

## Erneute Testausführung: alle 12 Prüfungen bestanden (21.11.2026)
- **Tatsächlich ausgeführt** mit Node v22.16.0 in einer aus den aktuellen GitHub-Quelldateien lokal rekonstruierten Teststruktur: `node --test mobile/scripts/buildPreflight.test.mjs` → **12/12 PASS, 0 FAIL**. Damit sind auch die zuvor als NOT_RUN markierten fünf Regressionstests ausgeführt.
- CLI erneut **tatsächlich ausgeführt** (rekonstruierte App-/EAS-Konfiguration): Android → **3 PASS / 1 BLOCKED** (`lockfile`), iOS → **1 PASS / 3 BLOCKED** (`lockfile`, `ios-bundle-id`, `ios-internal`), Gesamt → **3 PASS / 3 BLOCKED**. Jeweils Exit-Code **1** wie vorgesehen.
- **Einschränkung:** kein vollständiger Originalcheckout, keine Installation von Abhängigkeiten, kein `npm ci`, kein APK-/IPA-Build und kein Gerätetest. Ein PASS bestätigt ausschließlich die synthetischen Unit-Tests des Vorprüfprogramms.

## Fehlende direkte Paketauflösungen blockieren die Lockdatei (21.11.2026)
- Der Offline-Vorcheck akzeptiert keine rein synthetische Root-only-Lockdatei mehr. Für jedes Paket in `dependencies`, `devDependencies` und `optionalDependencies` muss ein versionierter `packages["node_modules/<name>"]`-Eintrag vorliegen. Diese Prüfung ersetzt **keine** Kontrolle transitiver Auflösungen oder `npm ci`.
- Test-Fixtures entsprechend erweitert und ein zusätzlicher Negativtest ergänzt. **Tatsächlich ausgeführt:** `node --test /mnt/data/build-preflight-check/mobile/scripts/buildPreflight.test.mjs` → **13/13 PASS, 0 FAIL**, Node v22.16.0, lokal aus GitHub-Dateien rekonstruierte Teststruktur.
- **Kein vollständiger Checkout**, keine echte npm-Lockdatei, kein `npm ci`, keine APK/IPA, keine Geräteabnahme. Android bleibt wegen fehlender Lockdatei BLOCKED.

## Stufe A – reproduzierbare lokale Vorprüfung (ohne Cloud-Build)
1. Entwicklungsbranch vollständig auschecken, SHA und sauberen Arbeitsbaum protokollieren.
2. `cd mobile && npm ci` ausführen; bei fehlender Lockdatei oder Installationsfehler **BLOCKED** dokumentieren, nicht blind Abhängigkeiten aktualisieren.
3. `npm run test:voice` und vorhandene weitere lokale Testskripte ausführen. PASS/FAIL mit tatsächlichem Log festhalten.
4. `npx expo start --clear` nur in einer ausdrücklich freigegebenen lokalen Entwicklungsumgebung ausführen; auf echtem Android/iPhone die 17 Fälle aus `docs/SPRACHEINGABE-EXPO-GERAETEABNAHME.md` durchführen.
5. Expo Go ist **nur Entwicklungs-/Funktionsprüfung**, keine Prüfung einer installierten Standalone-App.

## Stufe B – installierbarer Android-Testbuild (erst nach Freigabe)
1. Paketkennung, Signierung, App-Icon, Berechtigungen, Backup-Verhalten und Datenschutzhinweise prüfen.
2. Buildweg, mögliche Kosten, Zugangsdaten und Artefaktverteilung vorab explizit freigeben lassen. `eas build --platform android --profile preview` ist ein **möglicher späterer Befehl**, hier **nicht ausführen**.
3. APK auf Testgerät installieren, App ohne Expo Go starten, App-Neustart/Offline-Verhalten, Datenspeicherung, Export/Restore und Negativfälle prüfen. Keine echten Finanzdaten.
4. Crash- und Versionsprotokoll sowie Abnahmeergebnis festhalten. Ein grüner Build allein ist keine Produktfreigabe.

## Stufe C – iPhone und Stores (gesonderte Freigabe)
- Für echtes iPhone geeignete Bundle-ID, Apple-Signing, Geräteverteilung/TestFlight und Store-Voraussetzungen festlegen; das bestehende `iphone-test`-Profil nicht ungeprüft als internes Testprofil verwenden.
- Android und iOS getrennt abnehmen. Vor Veröffentlichung: zwei echte Geräte, Zugriffstrennung, Sync-Konflikte, Backup/Restore, Datenschutz und Support.
- Erst nach stabilem Release freiwillige, nicht manipulative Store-Bewertungen erwägen.

## Abnahmeprotokoll
| Prüfpunkt | Status | Nachweis |
|---|---|---|
| Vollständiger Originalcheckout + `npm ci` | BLOCKED | Lockdatei fehlt im GitHub-Branch (21.11.2026) |
| Original-`npm run test:voice` | NOT_RUN | – |
| Expo-Start auf echtem Gerät | NOT_RUN | – |
| Android-APK-Build und Installation ohne Expo Go | NOT_RUN | – |
| iPhone-Testbuild und Installation | NOT_RUN | – |
| Zwei-Geräte-Sync + Backup/Restore | NOT_RUN | – |
| Store-Compliance und Freigabe | NOT_RUN | – |

**Freigaberegel:** Kein öffentlicher Release und keine echten Finanzdaten, solange die relevanten Sicherheits-, Integritäts-, Geräte- und Wiederherstellungsprüfungen offen sind.

## iPhone-Testprofil auf interne Verteilung korrigiert (21.11.2026)
- `mobile/eas.json`: Profil `iphone-test` von `distribution: store` auf `distribution: internal` umgestellt (Commit `1bd39c7`). Das ist **nur eine Konfigurationsänderung**; keine EAS-Cloud-Build-Anfrage, keine Veröffentlichung, keine Signierung.
- **Tatsächlich ausgeführt:** lokale Node-Build-Preflight-Testdatei aus rekonstruierter GitHub-Struktur → **13/13 PASS**. Zusätzlich Konfigurations-Vorcheck mit lokal rekonstruierter `package.json`, `app.json` und aktualisierter `eas.json` → **BLOCKED (Exit-Code 1)**: npm-Lockdatei fehlt und iOS-Bundle-ID ist nicht gesetzt; `ios-internal` jetzt PASS. Die lokal vorhandene Preflight-Skriptkopie hat einen älteren Detailtext, die geprüften Status-IDs entsprechen der GitHub-Implementierung.
- **Wichtig:** kein Originalcheckout und kein `npm ci`, Expo-Start, APK/IPA oder Gerätetest. Apple-Bundle-ID und Signierung nur mit späterer bewusster Entscheidung festlegen.

## Lockdatei-Kopfmetadaten zusätzlich validiert (21.11.2026)
- `mobile/scripts/buildPreflight.mjs` prüft jetzt zusätzlich `lock.name` und `lock.version` gegen `package.json`. Ein übereinstimmender Root-Eintrag in `packages['']` allein reicht nicht mehr aus, wenn der Lockdatei-Kopf veraltet ist (Commit `6978d24`).
- Regressionstest für falschen Namen, falsche Version und gültige Metadaten ergänzt (Commit `a903a75`). **Tatsächlich ausgeführt** mit Node v22.16.0 in lokaler, aus GitHub-Dateien rekonstruierter Teststruktur: `node --test scripts/buildPreflight.test.mjs` → **14/14 PASS, 0 FAIL, Exit-Code 0**.
- Das ist ein statischer Vorcheck, keine Prüfung des vollständigen Abhängigkeitsbaums und kein `npm ci`. Die echte npm-Lockdatei fehlt weiterhin; kein APK-/IPA-Build und keine Geräteabnahme.
