# Android-UI-Szenarien – 29.11.2026

## Ziel

Die instabilen langen Bediensequenzen werden durch kurze, isolierte Szenarien ersetzt. Die verbindliche Definition liegt in [scripts/android-ui-scenarios.json](../scripts/android-ui-scenarios.json). Jedes Szenario verwendet synthetische Testdaten, höchstens acht Schritte und einen definierten Ausgangszustand.

## Technische Absicherung

- Die mobile App versieht Kernaktionen, Eingabefelder, Cloud- und Spracheingabe-Aktionen mit stabilen `testID`- und Accessibility-Labels.
- Die ID-Präfixe sind `app-action-*`, `shared-action-*`, `shared-account-*`, `shared-finance-action-*`, `planning-*`, `cloud-action-*` und `voice-action-*`.
- Die beiden Testidentitäten bleiben ausschließlich über den ausdrücklich gesetzten Zwei-Nutzer-Testschalter verfügbar.
- Kein Szenario enthält ein Passwort, einen Token, einen Storage-Schlüssel oder einen produktiven Zielpfad.
- Cloud bleibt im Standardbuild deaktiviert; die Szenariodefinition fordert `CLOUD_BACKUP_FEATURE_ENABLED=0`.

## Szenarien

| ID | Ziel | Geräte | aktueller Nachweis |
|---|---|---|---|
| `owner-session` | Owner-Sitzung herstellen | `emulator-5554` | PASS: synthetischer Owner-Login und Datenaktualisierung auf frisch gestarteter AVD-Instanz bedient |
| `member-session` | Member-Sitzung herstellen | `emulator-5556` | PASS: synthetischer Member-Login, Datenaktualisierung und Synchronisationsdialog bedient |
| `shared-account-permission` | Konto freigeben und entziehen | beide | NOT_RUN (UI): Backend PASS; vollständige Kontenfreigabe mit anschließendem Entzug nicht durchgängig bedient |
| `concurrent-conflict` | konkurrierende Version und Konfliktprüfung | beide | NOT_RUN (UI): Backend PASS; konkurrierende Eingabe über beide AVDs fehlt |
| `offline-replay` | Offline-Auftrag einmalig synchronisieren | Owner | NOT_RUN (UI): Backend/Outbox PASS; vollständiger Serverstopp-/Wiederanlauf im aktuellen AVD-Paar nicht bedient |
| `delete-sync` | ausdrücklich bestätigte synthetische Löschsynchronisierung | beide | NOT_RUN (UI): Backend PASS; vollständiger bestätigter Löschlauf nicht bedient |
| `revoke-access` | Rechteentzug und private Datentrennung | beide | NOT_RUN (UI): Backend PASS; Rechteentzug auf beiden sichtbaren Sitzungen nicht bedient |
| `household-separation` | Haushalt verlassen, private Daten erhalten | Member | NOT_RUN (UI): Backend PASS; vollständiger sichtbarer Trennungsfluss nicht bedient |

## Aktueller Ausführungsnachtrag – zwei AVDs mit Loopback-Backend – 29.11.2026

Der Owner-/Member-Teilfluss wurde erneut auf den beiden frisch gestarteten, synthetischen AVDs ausgeführt. Die App war mit `EXPO_PUBLIC_MOBILE_TWO_USER_UI_TEST=1` gebündelt; das lokale Backend lief ausschließlich loopbackgebunden mit `MOBILE_TWO_USER_UI_TEST=1`, `NODE_ENV=test`, `DB_PATH=:memory:` und deaktiviertem Cloud-Backup.

- `emulator-5554` (Owner): gemeinsamer Haushalt geöffnet, synthetisch als Testperson 1 angemeldet und Datenaktualisierung ausgelöst.
- `emulator-5556` (Member): synthetisch als Testperson 2 angemeldet, Datenaktualisierung ausgelöst, `Jetzt synchronisieren` bedient und der Dialog `Keine vorgemerkten Buchungen.` ausdrücklich bestätigt.
- Der unabhängige Backend-Nachweis `node scripts/run-two-user-isolated-test.cjs` besteht weiterhin mit `11/11 PASS`; er verwendet eine eigene In-Memory-Datenbank und keine Cloud-Zugangsdaten.
- Die weitergehenden nativen Sequenzen `shared-account-permission`, `concurrent-conflict`, `offline-replay`, `delete-sync`, `revoke-access` und `household-separation` wurden in diesem Durchlauf nicht als vollständig bedient markiert. Es erfolgte keine automatische Löschung und kein Transport von Secrets über ADB, Dateien oder Logs.

## Massgeblicher aktueller Nachtrag 03.12.2026

Der vollstaendige isolierte Zwei-AVD-Lauf nach Commit `4bf931b` besteht mit
**8/8 PASS, 0 FAIL, 0 NOT_RUN, 0 BLOCKED**. Die acht Szenarien wurden auf
`emulator-5554` und `emulator-5556` mit einem frischen loopback-only
`DB_PATH=:memory:`-Backend pro Szenario ausgefuehrt. `persistentDataTouched` und
`appDataReset` blieben `false`; es wurden keine App-/AVD-Daten geloescht.

Damit ist der sichtbare synthetische Android-Nachweis fuer Sitzungen,
Kontofreigabe, Konflikt, Offline-Replay, Loeschung, Rechteentzug und
Haushaltstrennung aktuell **PASS**. iOS unter Windows, reale Geraete, Kamera und
echte Audioquelle bleiben **NOT_RUN**; der Cloud-Default bleibt deaktiviert.

## Status

- **PASS:** Manifest- und Quellcodeprüfung `3/3`, zentrale Regression `985/985`, isolierter Zwei-Nutzer-Backendlauf `11/11`, Owner-/Member-Sitzung auf zwei frischen AVD-Fenstern.
- **BLOCKED:** Der vollständige konkurrierende Zwei-AVD-UI-Lauf mit Offline-Replay, Konflikt, Löschung, Rechteentzug und Haushaltstrennung ist noch nicht als durchgängiger Gerätebeweis abgeschlossen. Bestehende synthetische Altbestände werden nicht automatisch gelöscht.
- **NOT_RUN:** reale Geräte, iOS und produktive Daten.

Die neue Struktur ist der nächste reproduzierbare Ausführungspunkt. Ein Backend-PASS wird weiterhin nicht als vollständiger UI-PASS ausgegeben.

## Maßgeblicher aktueller Nachtrag 07.12.2026

Der test-only Native-Runner durchsucht lange Bereiche nun begrenzt in beide
Scrollrichtungen. Der Standard-APK bleibt flag-frei; für die
`__DEV__`-geschützten synthetischen Testpersonen wird ausschließlich ein
lokaler Metro-Fixture-Prozess mit `EXPO_PUBLIC_MOBILE_TWO_USER_UI_TEST=1`,
loopback-only In-Memory-Backend und `adb reverse` verwendet.

- `owner-session`: **1/1 PASS**
- `member-session`: **1/1 PASS**
- vollständige isolierte Suite: **2 PASS, 0 FAIL, 0 BLOCKED, 6 NOT_RUN**
- zentrale Regression: **1107/1107 PASS**

Die sechs erweiterten Szenarien bleiben offen; kein Backend-PASS und kein
Login-Smoke wird zu einem vollständigen Zwei-AVD-PASS hochgestuft. Es wurden
keine App-/AVD-Daten gelöscht, keine Testobjekte automatisch entfernt und
keine Secrets über ADB, Dateien oder Logs transportiert.
