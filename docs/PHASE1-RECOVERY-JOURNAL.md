# Phase 1 – Recovery-Journal, isolierter Prototyp (19.11.2026)

## Neu im Entwicklungszweig

- `public-demo/backup-v4-recovery.js` (Commit `302525de`): isolierter Restore-Koordinator mit `restore` und `recover`.
- `tests/backup-v4-recovery.test.cjs` (Commit `b893a5e4`): 10 synthetische Fehlertests.
- **Lokaler Testlauf:** `node --test tests/*.test.cjs` in einer lokalen Teststruktur, Node.js 22.16.0: **10 bestanden, 0 fehlgeschlagen**. Der nach GitHub übertragene Stand wurde noch nicht erneut separat ausgeführt.

## Ablauf / Vertragsbedingungen

1. Ein offenes Journal sperrt neue Restore-Vorgänge.
2. Das Backup wird vor jedem Schreibzugriff extern mit `inspect` validiert.
3. Snapshots von `photos`, `documents` und `household` werden aufgenommen.
4. `journal.save` muss das gesamte Snapshot-Journal **dauerhaft** speichern und darf erst danach erfolgreich zurückkehren.
5. Erst anschließend werden die drei Datenspeicher überschrieben.
6. Bei Fehler wird der alte Stand in umgekehrter Reihenfolge wiederhergestellt. Das Journal bleibt bei unvollständiger Rücksetzung erhalten.
7. Nach einem unterbrochenen Vorgang kann `recover()` das vorhandene Journal auslesen und die Rücksetzung erneut versuchen.

## Was die Tests nachweisen

Erfolgreicher Ablauf, Vorprüfung ohne Änderungen, Snapshot-Fehler, Journalspeicher-Fehler, Schreibfehler, Rollback-Fehler, Blockade bei offenem Journal, Wiederanlauf mit gespeicherten Snapshots, No-op ohne Journal und Ablehnung unbekannter Journalversion.

## Kritische Einschränkungen

- **Noch kein persistenter Journal-Adapter:** Der Test simuliert die Dauerhaftigkeit mit In-Memory-Daten; ein echter Tab-/Prozessabbruch wurde nicht getestet.
- Ein Browser-Adapter muss IndexedDB-Transaktionen erst nach `transaction.oncomplete` als erfolgreich melden; Fehler und Quotenüberschreitungen sind zu testen.
- `localStorage` und zwei IndexedDBs sind nicht gemeinsam atomar. Rollback kann scheitern; das Journal muss auch nach App-Neustart lesbar sein.
- Kein tabübergreifender Lock. Die aktuelle `busy`-Sperre gilt nur innerhalb einer JS-Instanz; konkurrierende Tabs müssen über Web Locks oder gleichwertige Strategie abgefangen werden.
- Journalintegrität und Snapshot-Größen sind noch nicht abgesichert. Journal und Sicherungsdatei sind unverschlüsselt. Für echte Finanzdaten nicht geeignet.
- Bei erfolgreichem Schreiben, aber fehlgeschlagenem `journal.clear()`, wird konservativ ein Rollback versucht. Dieses Verhalten muss mit realen Adaptern getestet werden.
- Keine UI-Anbindung, kein Deploy, keine echten Nutzer-/Finanzdaten verändert.

## Nächster Schritt

Einen isolierten IndexedDB-Journal-Adapter und Browser-Testaufbau implementieren; danach QuotaExceeded, Tab-Abbruch, parallele Tabs und Wiederanlauf nach Neuladen mit synthetischen Daten testen. Erst dann die Speicheradapter der App anbinden.
