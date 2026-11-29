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
| `owner-session` | Owner-Sitzung herstellen | `emulator-5554` | PASS: stabile Anmeldung-ID vorhanden; vollständiger wiederholter AVD-Lauf noch offen |
| `member-session` | Member-Sitzung herstellen | `emulator-5556` | PASS: stabile Anmeldung-ID vorhanden; vollständiger wiederholter AVD-Lauf noch offen |
| `shared-account-permission` | Konto freigeben und entziehen | beide | Backend PASS; UI-Szenario reproduzierbar beschrieben |
| `concurrent-conflict` | konkurrierende Version und Konfliktprüfung | beide | Backend PASS; UI-Szenario reproduzierbar beschrieben |
| `offline-replay` | Offline-Auftrag einmalig synchronisieren | Owner | Backend/Outbox PASS; UI-Szenario reproduzierbar beschrieben |
| `delete-sync` | ausdrücklich bestätigte synthetische Löschsynchronisierung | beide | Backend PASS; UI-Szenario reproduzierbar beschrieben |
| `revoke-access` | Rechteentzug und private Datentrennung | beide | Backend PASS; UI-Szenario reproduzierbar beschrieben |
| `household-separation` | Haushalt verlassen, private Daten erhalten | Member | Backend PASS; UI-Szenario reproduzierbar beschrieben |

## Status

- **PASS:** Manifest- und Quellcodeprüfung `3/3`, zentrale Regression `985/985`, isolierter Zwei-Nutzer-Backendlauf `11/11`.
- **BLOCKED:** Der vollständige konkurrierende Zwei-AVD-UI-Lauf ist noch nicht als durchgängiger Gerätebeweis abgeschlossen. Die vorherige lange Sequenz scheiterte an instabilen Sitzungs-/Scrollzuständen; bestehende synthetische Altbestände werden nicht automatisch gelöscht.
- **NOT_RUN:** reale Geräte, iOS und produktive Daten.

Die neue Struktur ist der nächste reproduzierbare Ausführungspunkt. Ein Backend-PASS wird weiterhin nicht als vollständiger UI-PASS ausgegeben.
