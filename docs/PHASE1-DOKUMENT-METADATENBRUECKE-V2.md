# Phase 1 – Dokument-Metadatenbrücke V2 (20.11.2026)

## Implementiert

- `public-demo/backup-v4-document-bridge.js` (`5e2ce50a`) überführt native Dokumentdatensätze `{id,name,size,month,createdAt,file}` in Staging-Datensätze `{id,blob,metadata}` und zurück. Die bestehende V4-Dokument-Codec-Validierung wird für ID, Dateiname, Monat, Datum, MIME-Typ, Größe, Duplikate und Summengrenzen verwendet.
- `public-demo/backup-v4-binary-staging.js` (`4f7af5f6`) kopiert Dokumentmetadaten zusätzlich zu den Binärdaten in den isolierten Staging-Datensatz.
- `tests/backup-v4-document-bridge.test.cjs` (`0cb8fc95`) enthält sechs neue synthetische Tests: vollständiger Roundtrip, fehlende Metadaten, ID-Abweichung, ungültiger Monat, abweichende Größe, unerwartete Felder.

## Kritische Einschränkungen

**Die neuen Tests sind nicht ausgeführt.** Die Bridge ist noch **nicht** an den V2-Recovery-Koordinator oder die echten Dokument-IndexedDB-Adapter angeschlossen. Das Staging-SHA-256-Manifest deckt bislang ausschließlich Dateiinhalt, Typ, ID und Größe ab; **die zusätzlichen Metadaten werden nicht kryptografisch gehasht**. Ein manipulierter, aber schema-konformer Dateiname oder Monat könnte daher unentdeckt bleiben. Das ist ein expliziter Abnahmeblocker.

Die Konvertierung muss vor produktiver Integration durch ein erweitertes, kanonisches Metadatenmanifest mit Integritätsprüfung ergänzt werden. Außerdem fehlen echte Browser- und iPhone-Tests, bestätigtes CI, vollständige Foto-IndexedDB-Adapter und eine Entscheidung über Verschlüsselung.

**Kein Deploy, kein Eingriff in `main`, keine echten Finanzdaten und kein Start von Phase 2.**
