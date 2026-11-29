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

## Status

- **PASS:** Manifest- und Quellcodeprüfung `3/3`, zentrale Regression `985/985`, isolierter Zwei-Nutzer-Backendlauf `11/11`, Owner-/Member-Sitzung auf zwei frischen AVD-Fenstern.
- **BLOCKED:** Der vollständige konkurrierende Zwei-AVD-UI-Lauf mit Offline-Replay, Konflikt, Löschung, Rechteentzug und Haushaltstrennung ist noch nicht als durchgängiger Gerätebeweis abgeschlossen. Bestehende synthetische Altbestände werden nicht automatisch gelöscht.
- **NOT_RUN:** reale Geräte, iOS und produktive Daten.

Die neue Struktur ist der nächste reproduzierbare Ausführungspunkt. Ein Backend-PASS wird weiterhin nicht als vollständiger UI-PASS ausgegeben.
