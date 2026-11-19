# Phase 1 – Mehrtab-Browsertest und Lock/Recovery-Integration (19.11.2026)

## Neu

- `public-demo/tests/recovery-lock-multitab-manual.html` (Commit `cacc236`): isolierte Browser-Testseite für zwei Tabs mit eigenem Lock-Namen. Kein Zugriff auf Haushaltsdaten.
- `tests/backup-v4-lock-recovery-integration.test.cjs` (Commit `ef655a4`): vier neue synthetische Integrationstests für Web-Lock + Recovery-Koordinator mit In-Memory-Stores.

## Manuelles Testprotokoll (noch nicht durchgeführt)

1. Den Entwicklungszweig lokal mit HTTP-Server auf **einer Origin** bereitstellen.
2. `/tests/recovery-lock-multitab-manual.html` in zwei Tabs öffnen.
3. In Tab A „Sperre halten“ anklicken. In Tab B „Sperre versuchen“: erwartet „ABGEWIESEN“.
4. In Tab A „Sperre freigeben“ anklicken. In Tab B erneut „Sperre versuchen“: erwartet „ERFOLG“.
5. Tab A während aktiver Sperre schließen und in Tab B erneut versuchen: Browser sollte die Sperre freigeben.
6. Browser, Version, Inkognito-/Speichermodus und Ergebnis dokumentieren.

## Integrationstests (noch nicht ausgeführt)

Die neue Node-Testdatei prüft:
- Erfolgreichen Restore innerhalb der Sperre und Journalbereinigung.
- Schreibfehler mit Rollback.
- Wiederanlauf nach simuliertem Abbruch unter derselben Sperre.
- Ablehnung eines zweiten gleichzeitigen Restore-Vorgangs.

**Status:** Code und Testfälle sind committed, aber die vier neuen Tests wurden noch nicht ausgeführt. Die Browser-Testseite wurde noch nicht in zwei echten Tabs getestet. Keine Behauptung über einen bestandenen Browser- oder Integrations-Test.

## Sicherheitsgrenzen

Der Test-Lock schützt nur kooperierende Tabs derselben Origin mit identischem Lock-Namen. Browser-Support, echte IndexedDB-Persistenz, Quota-Fehler, Tab-Abbruch und die App-eigenen Speicheradapter sind weiter offen. Kein Deploy, keine UI-Integration, keine echten Finanzdaten.
