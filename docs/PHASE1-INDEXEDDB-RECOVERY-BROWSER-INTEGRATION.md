# Phase 1 – Isolierter Browser-Integrationstest mit echter IndexedDB (19.11.2026)

## Implementiert

`public-demo/tests/recovery-indexeddb-integration-manual.html` (Commit `7e5d0b0`): eine unabhängige Browser-Testseite, die die bestehenden Module `backup-v4-lock.js`, `backup-v4-recovery.js` und `backup-v4-journal.js` kombiniert.

Sie verwendet zwei ausschließlich für diesen Test benannte IndexedDB-Datenbanken:
- `haushaltsapp-recovery-integration-test-v1`: synthetische Stores `photos`, `documents`, `household`.
- `haushaltsapp-recovery-integration-journal-v1`: persistentes Recovery-Journal.

Die Web-Locks-Sperre verwendet den eigenen Namen `haushaltsapp-recovery-integration-test-lock-v1`.

## Testschritte

1. Entwicklungszweig lokal mit HTTP-Server bereitstellen und `/tests/recovery-indexeddb-integration-manual.html` öffnen.
2. „Testdaten initialisieren“: in allen drei Stores sollten `synthetic-old-*`-Werte vorliegen.
3. „Abbruch simulieren“: Snapshot-Journal speichern und nur `photos` auf `synthetic-partial-write` ändern.
4. „Neu laden“: die Seite muss ihren Zustand neu aus IndexedDB lesen.
5. „Zustand prüfen“: offenes `pending`-Journal und teilweise geänderte Daten sollten sichtbar sein.
6. „Recovery ausführen“: alle drei Stores sollen auf den Snapshot zurückgesetzt und das Journal gelöscht werden.
7. „Zustand prüfen“: `journal:null`, alle drei Stores entsprechen den Ursprungswerten.
8. Mit einem zweiten Tab prüfen, dass eine gleichzeitig gehaltene Web-Locks-Sperre die Aktion blockiert.

## Nachweisstatus

**Noch nicht durchgeführt:** echter Browser-Test, Neuladen, Zwei-Tab-Konflikt, Safari/iPhone, Browser-Prozessabbruch, Stromausfall und QuotaExceeded. Der Commit belegt nur die Erstellung des Testaufbaus, **nicht** das Bestehen der beschriebenen Tests.

## Einschränkungen

- Die Seite simuliert einen Abbruch zwischen zwei Schreibvorgängen, sie beendet den Browserprozess nicht tatsächlich.
- Das Journal ist unverschlüsselt. Nur synthetische Testdaten verwenden.
- Die Teststores sind absichtlich **nicht** die tatsächlichen Speicherstrukturen der Haushalts-App.
- Web Locks koordinieren nur kooperierende Tabs derselben Origin.
- IndexedDB `transaction.oncomplete` ist keine Garantie für physischen Datenträger-Fsync.
- Keine Anbindung an `index.html`, kein Deploy, keine Veränderung echter Haushaltsdaten.

## Nächster Schritt

Die manuelle Browser-Testsequenz auf einer lokalen HTTP-Origin tatsächlich durchführen, Ergebnisse und Browser-Version dokumentieren. Danach Quota-/Abbruchfehler und reale Speicheradapter getrennt prüfen.
