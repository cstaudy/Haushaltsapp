# Phase 1 – Web-Locks-Sperre für Wiederherstellung (19.11.2026)

## Umsetzung

- `public-demo/backup-v4-lock.js`: isolierter Web-Locks-Wrapper `create({locks,name}).run(asyncOperation)`.
- `tests/backup-v4-lock.test.cjs`: 7 Node-Tests mit simuliertem Web-Locks-Provider.
- GitHub-Commits `b656c28c` (Code), `c74b7dcd` (Tests).

## Testnachweis

`node --test /mnt/data/haushaltsapp-lock/tests/backup-v4-lock.test.cjs`: **7/7 bestanden, 0 fehlgeschlagen**. Node-Testlauf mit lokal erzeugten Dateien, anschließend gleichlautender Code und Tests in GitHub committed; kein GitHub-CI-Lauf und keine automatische Bytevergleichsprüfung.

Geprüft: exklusiver Zugriff, zweiter Tab abgewiesen, Überlappung im selben Tab abgewiesen, Freigabe nach Fehler, fehlende Web Locks API verweigert Zugriff, ungültige Operation, eigener Sperrname.

## Vorgesehene Integration

Bei einer späteren Browserintegration müssen **alle** Restore- und Recovery-Pfade denselben Lock-Namen benutzen und den gesamten Ablauf inklusive Journalprüfung und -löschung innerhalb von `lock.run(...)` ausführen. Beispiel:

```js
const lock = BackupV4Lock.create({locks:navigator.locks});
await lock.run(() => BackupV4Recovery.restore({payload,inspect,adapters,journal}));
```

Die Sperre wird noch **nicht** in `index.html` eingebunden.

## Grenzen

- Web Locks schützen nur kooperierende Kontexte derselben Origin, die denselben Namen benutzen. Bestehende App-Schreibpfade sind nicht automatisch gesperrt.
- Kein echter Mehrtab-Test mit Browsern, keine Safari-/iPhone-Prüfung.
- Web Locks sind keine dauerhafte Crash-Recovery; hierfür bleibt das Journal notwendig.
- Bei fehlender Web Locks API verweigert der Wrapper die Wiederherstellung. Für nicht unterstützte Browser ist ein sicherer Alternativentwurf nötig.
- Keine UI-Anbindung, kein Deploy, keine echten Daten verändert.

## Nächster Schritt

Zwei echte Test-Tabs derselben Origin öffnen und Sperrkonflikt prüfen; dann Lock + Journal + Recovery mit synthetischen IndexedDB-Teststores in einer isolierten Browser-Testumgebung integrieren. Erst danach die eigentliche App-Integration erwägen.
