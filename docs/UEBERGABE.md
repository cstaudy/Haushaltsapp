# Projektübergabe – immer aktuell halten

**Stand:** 2026-11-16. **Branch:** `main`. **Repository:** `cstaudy/Haushaltsapp`.

## Auftrag und unveränderliche Produktentscheidungen

Eine zuverlässige Haushalts-Finanzapp für den Projektinhaber und seine Freundin, **beide mit iPhone**. Zuerst **genau zwei private Testkonten**, danach auf ausdrücklichen Wunsch **ein gemeinsamer Haushalt**. Private Einträge dürfen nicht automatisch geteilt werden. Keine dritte Person, keine offene Registrierung, kein öffentlicher Test. **VKB / Volkskreditbank Österreich** muss auch ohne Bank-API als manuelles Konto anlegbar sein. Zuerst nur **erfundene Testdaten**. Qualität, Geldkorrektheit, Datenschutz und iPhone-Nutzbarkeit vor Funktionsumfang.

## Was tatsächlich existiert

- `mobile/`: Expo SDK 54, React Native, lokale SQLite-Finanzlogik (`mobile/src/database.js`), Oberfläche (`mobile/App.js`), Belege, Buchungsjournal, Storno, Umbuchungen, Budgets, manuelle Finanzkonten.
- `mobile/src/SharedHouseholds.js` und `mobile/src/householdApi.js`: gesonderter Entwicklungsbereich für private und gemeinsame API-Buchungen, Sitzungen und Synchronisierungswarteschlange. **Nicht mit der vollständigen lokalen Finanz-App gleichsetzen.**
- `backend/server.js`: Node 22, `node:sqlite`, Entwicklungs-API für Registrierung, Anmeldung, private und gemeinsame Buchungen, Haushalte, Einladungen, Rollen und Autorisierung.
- `backend/pilot.test.js`: Tests für geschlossene Pilotzugänge. `backend/test.js`: API-/Rechte-/Buchungstests.
- `mobile/tests/sqliteIntegration.test.cjs`: Integrationstests mit Node-SQLite-Adapter. `.github/workflows/mobile-unit-tests.yml`: Node-22-Testworkflow.
- Zwei-Personen-Allowlist über `PILOT_ALLOWED_EMAILS` (zwei verschiedene E-Mail-Adressen). Bei nichtlokaler Bindung (`DEV_HOST`) ohne Allowlist verweigert der Server den Start. Bereits angemeldete, nicht erlaubte Identitäten werden bei authentifizierten Anfragen blockiert.
- `EXPO_PUBLIC_REQUIRE_HTTPS=1` verlangt im API-Client eine HTTPS-Basisadresse (nur URL-Schema-Prüfung).

## Nicht nachgewiesen / nicht fertig

- **Kein bestätigter erfolgreicher kompletter CI-Lauf** für die zuletzt ergänzten Tests; Testfehler möglich.
- Kein geprüfter, gehärteter und TLS-gesicherter Pilotserver; keine Bereitstellung mit den echten beiden erlaubten Adressen.
- Kein nachgewiesener TestFlight-Build oder Test auf zwei echten iPhones.
- Keine vollständig integrierte Synchronisierung aller Funktionen der lokalen Finanz-App mit dem Backend.
- Keine bestätigte VKB-Online-Bankanbindung; **manuelle Kontoanlage** ist das Ziel.
- Keine Freigabe für echte Bankdaten oder produktive Nutzung.

## Sicherheitskritische Hinweise

- Die Allowlist ist **optional** im lokalen Entwicklungsmodus. Sie muss bei Pilotbetrieb ausdrücklich konfiguriert sein; nicht aus dem Code auf tatsächliche Aktivierung schließen.
- Der Server gibt Einladungstokens im Entwicklungsmodus als `development_token` zurück. Vor öffentlicher Erreichbarkeit durch sicheres Einladungsverfahren ersetzen.
- Ein HTTPS-URL-Check ist **keine** TLS-/Hosting-Sicherheitsprüfung.
- Änderungen am Backend erfordern Berechtigungs-/Negativtests, besonders für fremde Konten, bestehende Sitzungen, private Details und widerrufene Mitgliedschaft.

## Sofortiger Wiedereinstieg in neuem Chat

> Wir entwickeln `cstaudy/Haushaltsapp` auf GitHub weiter. Lies zuerst `docs/UEBERGABE.md`, `docs/ENTWICKLUNGSPLAN.md` und `docs/geschlossener-zwei-personen-test.md`. Arbeite danach den nächsten offenen technischen Schritt ab, ändere den Code und Tests auf GitHub, überprüfe soweit möglich den Teststatus und aktualisiere **nach jeder Änderung** beide Dateien (Übergabe und Entwicklungsplan). Behaupte keine erfolgreichen Tests oder Builds ohne Beleg. Nur zwei private iPhone-Testkonten (ich und meine Freundin), später freiwillig gemeinsamer Haushalt; VKB muss manuell anlegbar sein; vorerst keine echten Finanzdaten.

## Regel für jede weitere Aktualisierung

1. Änderung implementieren, passende Tests ergänzen und tatsächlichen Prüfstatus benennen.
2. In dieser Datei festhalten: **Datum, geänderte Dateien, Ergebnis, Commit(s), offene Risiken, unmittelbar nächster Schritt**.
3. `docs/ENTWICKLUNGSPLAN.md` mit erledigten/offenen Punkten aktualisieren.
4. Dem Nutzer nach jedem Arbeitsschritt die Links zu **beiden** Dateien und eine knappe Zusammenfassung geben.

## Letzter dokumentierter Schritt (2026-11-16)

**Dateien:** `backend/server.js`, `backend/pilot.test.js`, `backend/package.json`, `mobile/src/householdApi.js`, `docs/geschlossener-zwei-personen-test.md`, `.github/workflows/backend-tests.yml`.

**Ergebnis:** Bestehender GitHub-Actions-Backendworkflow um explizite Syntaxprüfung von `backend/pilot.test.js` ergänzt (Commit `7d8e29c761f67b3ea53edfc959dcc026cf17ce05`). Zwei-Personen-Allowlist, Prüfung auch bestehender Sitzungen, Verbot von Code-Einladungen im Pilotmodus, Zwei-Mitglieder-Grenze, Startverweigerung bei Netzwerkbindung ohne Allowlist, optionaler HTTPS-Zwang im mobilen API-Client und Backend-Pilottests. **Tests und reale Bereitstellung noch nicht nachgewiesen.**

**Nächster Schritt:** Backend-Pilottests tatsächlich ausführen/verifizieren (bestehender Workflow `.github/workflows/backend-tests.yml` mit Push- und manuellem Auslöser); insbesondere sicherstellen, dass der geschlossene Modus keine offenen Wege zur Erstellung weiterer Haushalte/Benutzer zulässt. Danach iPhone-tauglichen, TLS-geschützten Testbetrieb und die Trennung privat/gemeinsam Ende-zu-Ende prüfen.
