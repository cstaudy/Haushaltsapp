# Phase 1 – Backup-Paket v4: Implementierungsstand (19.11.2026)

## Hinzugefügt

- `public-demo/backup-v4-package.js`: isolierte `create()`- und `inspect()`-Funktionen für einen v4-JSON-Umschlag mit `data`, `archive`, `photos`, `documents`, `exportedAt`, `format`, `version`.
- `tests/backup-v4-package.test.cjs`: acht Node-Testfälle für Roundtrip, fehlende Fotos/Codec, Manipulation, doppelte IDs, unbekannte Version und Pflichtvalidierung.
- Wiederverwendung von `public-demo/backup-v4-documents.js` für CSV/TXT.

## Wichtige Grenzen

**Noch nicht getestet:** Die neuen v4-Dateien wurden auf GitHub gespeichert, aber nicht ausgeführt. Vor jeder weiteren Integration unbedingt `node --test tests/backup-v4-package.test.cjs tests/backup-v4-documents.test.cjs` ausführen und Probleme beheben.

**Nicht integriert:** Keine Änderung an `public-demo/index.html`, keine neue Backup-Schaltfläche, kein Service-Worker-Update, kein Render-Deploy.

**Nicht sicher genug für echte Daten:** JSON ist unverschlüsselt. Keine kryptografische Integritätsprüfung; Base64- und Größenprüfungen erkennen nicht jede Manipulation. Der `inspect`-Aufruf verlangt einen externen vollständigen `validateData`-Validator; die vereinfachte Testfunktion ersetzt nicht den echten App-Validator. Metadaten des Belegarchivs benötigen ebenfalls vertiefte Schema-Prüfung. Kein atomarer Restore über mehrere Browser-Speicherorte.

**Keine Wiederherstellung implementiert:** `inspect()` liefert geprüfte/decodierte Daten, schreibt aber absichtlich nichts in localStorage oder IndexedDB. Ein fehlgeschlagener Restore darf bestehende Daten nicht verändern.

## Nächste Schritte

1. Neue Tests tatsächlich ausführen, inklusive Randfällen (große Dateien, Safari-Browser, Fotoformat, beschädigte Nutzdaten).
2. Paketformat und Validator härten: Versionierung, maximale Gesamtdateigröße, vollständige Referenz-/Metadatenprüfung, Prüfsummen, Kompatibilität v1–v3.
3. Einen isolierten Restore-Plan mit Sicherung und Rollback für localStorage, Beleg-IndexedDB und Dokumenten-IndexedDB implementieren und synthetisch testen.
4. Verschlüsselung vor jeder Freigabe für echte Daten.
5. Erst nach erfolgreichen Tests UI unter `Mehr → Datensicherung` anbinden und iPhone-/Zweitgerätetest durchführen.

## Übergabe

Branch `docs/phase1-sicherung-uebergabe-2026-11-19`. Commits: `7f3b3ffc` (Paket) und `886e36eb` (Tests). Hauptbranch, Render-App, Datenbank und Finanzdaten unverändert.
