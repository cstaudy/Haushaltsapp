# Phase 1 – Binärdaten im Recovery-Journal: Fail-Closed-Schutz (20.11.2026)

## Änderung

`public-demo/backup-v4-journal.js` (Commit `635f5867`) validiert vor der JSON-basierten Größenabschätzung rekursiv die Werte im Recovery-Journal. `Blob`, `ArrayBuffer`, `SharedArrayBuffer` und `ArrayBuffer`-Views (TypedArrays, DataView) werden mit `Binärdaten im Journal noch nicht unterstützt` zurückgewiesen. Nicht-JSON-Objekte (`Date`, `Map` usw.) werden ebenfalls abgewiesen; zyklische Strukturen bleiben verboten. Wiederverwendete, nichtzyklische Objektverweise bleiben zulässig.

**Absicht:** `JSON.stringify` kann Binärdaten massiv unterschätzen. Solange kein belastbarer binärer Snapshot-Vertrag besteht, darf der Journal-Adapter diese Daten nicht stillschweigend akzeptieren.

## Neue Tests

`tests/backup-v4-journal.test.cjs` (Commit `f52bbb39`) enthält vier zusätzliche Fälle:
1. `Blob` wird vor dem Öffnen der IndexedDB zurückgewiesen.
2. `ArrayBuffer`, `Uint8Array` und `DataView` werden zurückgewiesen.
3. `Date` und `Map` werden zurückgewiesen.
4. Geteilte, nichtzyklische Referenzen werden weiterhin akzeptiert.

**Status:** Die vier neuen Tests wurden noch nicht ausgeführt. Die zuvor ausgeführten elf Journal-Mock-Tests sind ein älterer Teststand. Keine neue Gesamterfolgsquote behaupten.

## Sicherheitsgrenzen

Der Schutz ist **keine** Unterstützung binärer Fotos oder Dokumente. Die tatsächliche App kann solche Daten enthalten; daher keine Live-Integration. Die JSON-Größenschätzung bleibt für zugelassene Werte eine Näherung. Accessor-/`toJSON`-Sonderfälle und mutierende Objekte sind noch nicht vollständig abgesichert. Der Snapshot-Vertrag und die Integrität vor dem Restore müssen separat geklärt werden.

## Nächste Schritte

Neue Tests lokal ausführen; einen expliziten binären Snapshot-Vertrag mit realistischen Datenmengen definieren; erst danach eine begrenzte binäre Speicherstrategie entwickeln. Echte Browser-/Mehrtab-/Crash-Tests bleiben offen. Kein Deploy, keine Änderung an `main` und keine echten Finanzdaten.
