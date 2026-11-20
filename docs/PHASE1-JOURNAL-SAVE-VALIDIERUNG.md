# Phase 1 – Journal-Speicherprüfung an Recovery-Struktur angepasst (20.11.2026)

## Sicherheitsbefund

`backup-v4-journal.js` prüfte beim Speichern bislang nur die Existenz der drei Snapshot-Schlüssel. Ein Journal mit fehlendem Haushaltsarchiv, fehlenden Haushaltsdaten oder falschen Foto-/Dokumenttypen konnte dadurch persistiert werden, obwohl `backup-v4-recovery.js` diese Struktur vor der Rücksetzung ablehnt. Das wäre ein unnötig persistierter, nicht wiederherstellbarer Recovery-Zustand.

## Umsetzung

`save()` verlangt nun Foto- und Dokument-Snapshots als Arrays sowie ein Haushaltsobjekt mit definierten `data` und `archive` als Array. Die bisherige Größen-/Binärdatenprüfung und der Überschreibschutz per `add()` bleiben bestehen.

Drei Regressionstests prüfen die Ablehnung fehlender `household.archive`, fehlender `household.data` und falscher Foto-/Dokumenttypen **vor** dem Öffnen der Test-IndexedDB.

## Nachweis

Alle **20/20** Tests aus `tests/backup-v4-journal.test.cjs` wurden gegen die gespeicherten GitHub-Dateien in einem separaten JavaScript-Prüf-Harness ausgeführt. Für das Harness wurden `structuredClone`, `Blob` und `queueMicrotask` simuliert; die Testdatei selbst verwendet weiterhin ihre eigene Fake-IndexedDB. **Das ist kein echter Node-22-Testlauf, kein echter Browser und keine reale IndexedDB.**

## CI-Befund

Für den zuvor geprüften PR-Head `586144d7ef08c32c756948aeb3e3920fac49ebb5` waren beide GitHub-Actions-Runs fehlgeschlagen. Zusätzliche Abrufe der Job-Schritte ergaben leere Arrays; Job-Logs lieferten `404 BlobNotFound`. Damit lässt sich die Ursache nicht sicher dem Code oder der Infrastruktur zuordnen. Die neuen Commits sind nicht als grün bestätigt.

## Offene Freigabe

Vollständiger Node-22-Testlauf, echte IndexedDB, Browser-/iPhone-Safari-Tests und CI-Ursache stehen aus. Phase 1 bleibt offen. Kein Merge auf `main`, keine Änderung an Render.
