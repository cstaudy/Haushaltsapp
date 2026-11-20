# Phase 1 – Haushalts-localStorage-Adapter (20.11.2026)

## Implementiert

`public-demo/backup-v4-household-adapter.js` (Commit `b1f09d71`) ist ein isolierter, per Dependency Injection versorgter Adapter für die drei tatsächlich inventarisierten Schlüssel:

- `haushaltsapp-browser-preview-v1` → `current`
- `haushaltsapp-browser-preview-v1-previous` → `previous`
- `haushaltsapp-browser-preview-v1-receipt-archive` → `archive`

`snapshot()` liefert für jeden Schlüssel den Rohstring oder `null`, wenn der Schlüssel nicht existiert. `replace()` akzeptiert nur exakt diese drei Schlüssel mit String oder `null` und stellt sie in festgelegter Reihenfolge wieder her. Bei einem synchronen Schreibfehler versucht der Adapter eine sofortige Kompensation bereits erfolgreich geänderter Schlüssel; schlägt diese fehl, wird ein Fehler mit `rollbackErrors` geworfen. Die übergeordnete Recovery muss das Journal bis zur vollständigen Rücksetzung behalten.

`tests/backup-v4-household-adapter.test.cjs` (Commit `5aa6231d`) enthält sieben synthetische Tests für fehlende Werte, alle drei Schreibzugriffe, Löschung, ungültige Snapshots, Teilschreibfehler mit Kompensation, fehlende Mutation bei ungültigem Input und fehlende Storage-API.

## Grenzen und nächste Schritte

**Neue Tests noch nicht ausgeführt.** Die GitHub-Commitstatusabfrage für den Testcommit lieferte eine leere Statusliste: kein nachgewiesener CI-Erfolg.

Der Adapter ist nicht mit der Live-App verbunden. `localStorage` unterstützt keine gemeinsame Transaktion über drei Schlüssel. Ein Absturz zwischen zwei Schreibzugriffen kann daher nur über das separat zu prüfende persistente V2-Journal repariert werden.

**Weiterer kritischer Integrationsblocker:** Der native Dokumentenspeicher verwendet `{id,name,size,month,createdAt,file}`. Das V2-Binär-Staging verwendet derzeit `{id,blob}` und speichert die Dokumentmetadaten nicht. Eine verlustfreie Dokument-Recovery erfordert ein separates, geprüftes Metadatenmanifest oder ein angepasstes Staging-Schema. Ebenso fehlen echte Foto-/Dokument-IndexedDB-Adapter, Browser- und iPhone-Tests, bestätigter CI-Lauf sowie eine Entscheidung zur Verschlüsselung.

**Kein Deploy, keine Änderung an `main`, keine Produktivfreigabe. Phase 2 nicht gestartet.**
