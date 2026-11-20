# Phase 1 – IndexedDB-Öffnen: Blockierung und spätes Erfolgssignal (19.11.2026)

## Fehlerbild und Behebung

Der Journal-Adapter konnte bei `IDBOpenDBRequest.onblocked` die Öffnungs-Promise ablehnen, aber ein späteres `onsuccess` ließ die neu entstandene `IDBDatabase`-Verbindung ungeschlossen. Dies konnte unnötige offene Verbindungen hinterlassen.

In `public-demo/backup-v4-journal.js` wurde ein `settled`-Schutz ergänzt: Das erste Ergebnis entscheidet über die Promise; nach einer vorherigen Ablehnung wird eine verspätet geöffnete Verbindung über `close()` sofort geschlossen. Auch synchrone Fehler beim `indexedDB.open` werden als Ablehnung behandelt.

Code-Commit: `0056bafb`. Test-Commit: `90c67fb6`.

## Testnachweis

Die vorhandenen sechs Journal-Tests und zwei neue Fehlerpfad-Tests wurden lokal mit Node.js **v22.16.0** ausgeführt:

```sh
node --test tests/backup-v4-journal.test.cjs
```

**8 bestanden, 0 fehlgeschlagen.** Laufzeit ca. 71 ms.

Die lokalen Dateien wurden aus dem GitHub-Stand nachgebildet und um dieselben Änderungen ergänzt; es gab keinen automatischen Bytevergleich mit GitHub und keinen GitHub-CI-Lauf. Der IndexedDB-Provider ist ein **Mock**.

## Grenzen und nächste Schritte

Die Korrektur verhindert eine verspätete offene Datenbankverbindung, beweist aber weder echte IndexedDB-Persistenz noch ein sicheres Restore im Browser. Weiterhin offen: Browser-Reload, echte Mehrtab-Sperre, QuotaExceeded, Safari/iPhone und Abbruch-/Crash-Verhalten. Die Browserumgebung blockierte zuvor lokale Navigation mit `ERR_BLOCKED_BY_ADMINISTRATOR`; diese Einschränkung wurde nicht umgangen.

Keine Live-Integration, keine Änderungen an `main`, kein Deploy, keine echten Haushaltsdaten.
