# Phase 1 – Verpflichtende Dokumentmetadaten im Recovery V2 (20.11.2026)

## Sicherheitskorrektur

Der bisherige Manifest-Codec ließ Dokumente ohne Metadaten für ältere isolierte Tests zu und kennzeichnete deren `metadataSha256` als `null`. Für eine tatsächliche V2-Recovery wäre das eine Integritätslücke.

`public-demo/backup-v4-binary-manifest.js` (Commit `5ff35745`) bietet jetzt `create({crypto,requireDocumentMetadata:true})`. Im strikten Modus werden Dokumente ohne Metadaten abgewiesen, und für jedes Dokument wird der SHA-256-Hash der kanonischen Metadaten verlangt. Der Dateinamenvalidator weist auch Windows-Pfadtrennzeichen zurück.

`public-demo/backup-v4-recovery-composition.js` (Commit `022cc832`) aktiviert den strikten Modus für die V2-Recovery zwingend. Die alten isolierten Manifest-Tests können weiterhin den bisherigen Standardmodus verwenden; **dieser darf nicht für eine reale Recovery-Komposition eingesetzt werden**.

## Tests

`tests/backup-v4-binary-manifest.test.cjs` (Commit `f8c0a8f5`) ergänzt drei Tests für fehlende Metadaten, Hash-Roundtrip und manipulierte Metadaten/Pfadtrennzeichen. `tests/backup-v4-recovery-composition.test.cjs` (Commit `49bd0a63`) prüft, dass die V2-Komposition `requireDocumentMetadata:true` setzt.

**Die Tests wurden noch nicht ausgeführt.** Der Hash bietet Fehler-/Manipulationserkennung gegen nachträgliche Inkonsistenzen, aber keine Authentifizierung oder Verschlüsselung.

## Freigabe

Die V2-Komposition ist noch nicht in `index.html` eingebunden. Echte IndexedDB-Tests, ein vollständiger CI-Nachweis, die Startup-Sperre vor allen vorhandenen Schreiboperationen und Browser-/iPhone-Abnahme sind weiterhin offen. `main` und Render wurden nicht verändert. Phase 1 ist nicht abgenommen.
