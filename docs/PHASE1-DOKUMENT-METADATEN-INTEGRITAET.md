# Phase 1 – Integritätsbindung für Dokumentmetadaten (20.11.2026)

## Umsetzung

- `public-demo/backup-v4-binary-manifest.js` (`00d8b4ac`, `22922590`): Das V2-Dateimanifest enthält für Dokumente jetzt `metadataSha256` (SHA-256 der kanonischen JSON-Liste `[id,name,size,month,createdAt]`). Metadaten werden vor der Hashbildung auf Feldmenge, ID-Konsistenz, Dateiname, Monat, Datum und Dateigröße geprüft. `verify()` berechnet den Hash aus den gespeicherten Metadaten erneut und erkennt Änderungen.
- `tests/backup-v4-binary-manifest.test.cjs` (`706fe760`): fünf neue Tests für Metadaten-Hash, manipulierten Monat, manipulierten Dateinamen, fehlende Metadaten und ungültigen Hash bzw. Größenabweichung.
- Die zuvor implementierte Dokumentenbrücke überführt native Dokumentdatensätze in `{id,blob,metadata}`; das Staging speichert Metadaten mit.

## Wichtige Einschränkungen

**Tests angelegt, nicht ausgeführt.** Die private GitHub-Quelle konnte in der Containerumgebung nicht direkt geklont werden (DNS-Zugriff auf github.com fehlgeschlagen); es wurde deshalb kein erfolgreicher lokaler oder CI-Test behauptet.

Der Manifest-Codec erlaubt weiterhin Dokumente ohne `metadata` (aus Kompatibilitätsgründen für ältere isolierte Tests); dann steht `metadataSha256:null`. **Vor einer produktiven V2-Recovery muss für alle Dokumente ein Metadatenobjekt zwingend vorgeschrieben und durchgängig geprüft werden.** Außerdem deckt das Manifest die Metadaten nicht authentifiziert ab: Wer Datei und Manifest gleichzeitig verändern kann, kann neue Hashwerte berechnen. Eine digitale Signatur/HMAC bzw. Verschlüsselung ist noch nicht implementiert.

Weiterhin offen: Dokumentenbrücke in Recovery integrieren, echte Foto-/Dokument-IndexedDB-Adapter, Journal-V2-Transaktionstests, GitHub-CI-Nachweis, Browser-/iPhone-Abnahme und Entscheidung über Verschlüsselung. Keine Änderung an `main` oder Render.

**Phase 1 nicht abgeschlossen, Phase 2 nicht gestartet.**
