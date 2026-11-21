# Phase 4 – technisches Freigabe- und Integrationsgate

Stand: 20.11.2026 · PR #38 (Draft). **Phase 4 vorbereitet, nicht erreicht oder freigegeben.**

## 4.1 – Ausgangslage

PR #36 wurde am 20.11.2026 gemergt (Merge-Commit `d379fd45795a1406caee0e7f393f555b304070cd`). PR #38 ist offen und enthält isolierte Phase-2-/Phase-3-Verträge. Der vollständige Merge-Base-Abgleich, echte Build-/Gerätetests und der Nachweis einer erfolgreichen Datenwiederherstellung stehen aus. Der Betreiber meldet ein ausgeschöpftes GitHub-Actions-Kontingent; die Workflow-Fehler sind deshalb **nicht** als bestandene oder als nachweislich fehlgeschlagene Code-Tests zu behandeln.

## 4.2 – Implementierter Phase-4-Prototyp

`mobile/src/phase4ReadinessGate.mjs` prüft rein lokal ein explizites Evidenzregister, **ohne** Netzwerk, Datenbank, Migration oder Deployment. Alle elf Prüfpunkte sind standardmäßig `not_run`. `passed` verlangt eine Referenz und die **genaue aktuelle 40-stellige Commit-SHA**. Veraltete Nachweise werden abgewiesen. `ready_for_review` kann nur nach vollständigen Nachweisen wahr werden; `can_deploy` und `can_migrate` bleiben **immer false**. Eine spätere manuelle Freigabe bleibt zwingend.

Die Evidenz ist ein *vom Aufrufer geliefertes Register*, keine kryptografisch verifizierte CI-Attestation. Vor einer echten Freigabe müssen Quelle, Identität, Testprotokolle und Commit-SHA extern verifiziert werden. Keine automatische Übernahme von Nutzerangaben als Releasebeweis.

`mobile/src/phase4ReadinessGate.test.mjs` enthält sieben synthetische Tests; sie sind in `backend/phase2-check.cjs` aufgenommen. **Noch nicht als ausgeführt bestätigt.**

## 4.3 – Technische Abschnitte und Prüfnachweise

| Gate | Technische Abnahme | Noch offen |
| --- | --- | --- |
| Phase-1-Integration | PR-36-Merge-Commit im tatsächlichen PR-38-HEAD enthalten; Schema-/Demo-Regression | Ja |
| Backend | Node 22, HTTP/SQLite, temporäre Datenbank, Exit 0, Log | Ja |
| Mobile-Verträge | Node 22, alle 14 mobilen Testdateien, Exit 0, Log | Ja |
| Expo | Build/Bundle auf aktuellem integrierten Stand | Ja |
| Zwei Geräte | offline → 409 → manuelles Rebase → Neustart → Antwortverlust | Ja |
| Rechteentzug | aktuelle ACL, Sitzungsablauf, Owner-/Haushaltsisolation | Ja |
| Backup/Restore | echtes Backup auf zweitem Gerät vollständig verifiziert | Ja |
| Migration | Dry Run, Zielbestand, kein stilles Überschreiben | Ja |
| Datei-Integrität | tatsächliche Dateibytes, MIME, SHA-256, sichere Pfade | Ja |
| Security | negative Tests, Datenschutz, Versionen und Replay-Schutz | Ja |
| Betrieb | Kosten, Limits, Recovery, manuelle Freigabe | Ja |

## 4.4 – Offline-Prüfung ohne Actions-Kosten

Auf **vollständigem** Checkout von PR #38 mit Node 22+:

```sh
node --check mobile/src/phase4ReadinessGate.mjs
node --check mobile/src/phase4ReadinessGate.test.mjs
node --test mobile/src/phase4ReadinessGate.test.mjs
node backend/phase2-check.cjs
```

Ergebnisse mit Commit-SHA, Node-Version, Exitcode und vollständigem Testprotokoll dokumentieren. Die reine Node-Suite ersetzt keine echten Expo-/Android-/iOS- oder Render-Tests.

## 4.5 – Verbindlicher Test- und Betriebsweg (ohne GitHub Actions)

**Betreiberentscheidung vom 21.11.2026: GitHub Actions nicht verwenden.** Keine Workflows starten, erneut starten oder für Freigaben voraussetzen; dies gilt unabhängig von verfügbaren Kontingenten. Tests werden auf einem vollständigen Checkout lokal/offline mit Node 22+ durchgeführt und mit exakter HEAD-SHA, Node-Version, Befehlen, Exitcodes und Logs dokumentiert. GitHub dient als Quellcode- und PR-Ablage. **Render** darf ausschließlich nach ausdrücklicher Freigabe für eine konkret benannte isolierte Testumgebung oder Bereitstellung genutzt werden. Vor einer Freigabe Auto-Deploy, Zielbranch, Service, Datenisolation und mögliche Kosten prüfen. Isolierte Modultests ersetzen weder den vollständigen Checkout noch Expo-/Geräte- und Integrationstests.

Der aktuelle Abschnitts- und Nachweisstand wird in [PR38-ABSCHNITTE-UEBERGABE-2026-11-21.md](PR38-ABSCHNITTE-UEBERGABE-2026-11-21.md) fortgeschrieben.

## 4.6 – Releasegrenze

Phase 4 bedeutet hier **technische Freigabevorbereitung**, nicht Veröffentlichung. Kein Merge von PR #38, kein produktiver Sync, keine reale Migration, keine neue Infrastruktur und kein automatischer Deploy. Die Freigabe erfolgt erst nach dokumentierter Integration aller Phasen, unabhängigen Prüfungen und ausdrücklicher Entscheidung.
