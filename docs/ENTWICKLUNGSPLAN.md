# Entwicklungsplan – geschlossener iPhone-Pilot

**Phase 1 – Render-Testlauf grün (20.11.2026):** Isolierte Testinstanz `haushaltsplaner-phase1-test` erfolgreich deployed (`dep-dc020gf40ujc73f6fnqg`, `live`). **222/222 Backup-/Recovery-Tests und 15/15 Backend-Tests bestanden**; alle Render-Build-Prüfungen grün, Node 26.13.1. Vorherige drei Fehler durch veralteten IndexedDB-Mock `put` statt `add` behoben. Echter Browser-/IndexedDB-/Safari-Restore noch nicht abgenommen; kein Merge nach `main`. [Render-Bericht](PHASE1-RENDER-BACKUP-TESTS.md).

**Phase 1 – Render-Browserfixture-Vorprüfung (20.11.2026):** Vier isolierte Testseiten mit externen und Inline-Skripten werden jetzt über `scripts/check-phase1-browser-fixtures.cjs` im Render-Build vorgeprüft. **4/4 statische Seitenprüfungen** im JS-Harness bestanden; kein echter Browser-/Render-Test. Render-Vorschau auf `main` bleibt `live` (Deploy `dep-dbvd148qsg7c73efdc8g`); kein neuer Deploy. [Details](PHASE1-RENDER-BACKUP-TESTS.md).

**Phase 1 – Render als Testweg (20.11.2026):** Nutzer bestätigt iPhone-Backup-Export nach iCloud Drive. Render-Workspace `My Workspace` bestätigt; `haushaltsplaner-vorschau` veröffentlicht `main`. Isolierte Phase-1-Tests in `scripts/check-render-build.cjs` auf dem Entwicklungsbranch ergänzt, aber **noch kein Render-Testlauf/Deploy**. Vor Merge fehlen Restore-/IndexedDB-/Zwei-Tab-Abnahmen mit synthetischen Daten. GitHub Actions nicht maßgebliches Freigabekriterium. [Testplan](PHASE1-RENDER-BACKUP-TESTS.md).

**Phase 1 – echter lokaler Node-22-Testlauf (20.11.2026):** Die drei aktuellen Web-Locks-/Recovery-Integrationsdateien aus GitHub wurden in separater lokaler Umgebung mit Node v22.16.0 getestet: **7/7 bestanden**, einschließlich echtem `node:vm`. Dies ist weder GitHub Actions noch die vollständige Testsuite oder ein echter Chromium-/IndexedDB-Zwei-Tab-Test. [Nachweis und Grenzen](PHASE1-WEB-LOCK-RECOVERY-INTEGRATIONSTESTS.md). Phase 1 offen.

**Phase 1 – Kontextübergreifende Sperrprüfung (20.11.2026):** Neuer Integrationstest lädt zwei getrennte Recovery-Instanzen und prüft Lock-Verweigerung vor Journal-Read; **7/7 Integrationstests** im separaten JS-Harness bestanden, aber noch kein echter Node-22-/Browsernachweis. CI für `5b7f29c` weiterhin fehlgeschlagen, Diagnose-Artefakte leer, Ursache unbekannt. [Details](PHASE1-WEB-LOCK-RECOVERY-INTEGRATIONSTESTS.md). Kein Merge/Deploy.

**Phase-1-CI-Diagnose (20.11.2026):** Der isolierte Node-22-Workflow schreibt jetzt Commit/Versionen/Testdateiliste und vollständige Testausgabe in ein Diagnose-Artefakt (`phase1-isolated-test-diagnostics`, `if: always()`, 14 Tage). `pipefail` bewahrt den Test-Exitcode. **Noch kein erfolgreicher offizieller CI-Lauf; frühere Fehlerursache weiterhin unbekannt.** [Details](PHASE1-CI-DIAGNOSE-NODE22.md). Kein Merge/Deploy.

**Phase 1 – Testdaten-Sperre und CI-Status (20.11.2026):** Crash-Recovery-Browserseite schützt jetzt auch Vorbereitung und Bereinigung mit demselben Web Lock wie Recovery. **6/6 statische Tests** im separaten JS-Harness bestanden. GitHub Actions für `e4164ed` weiterhin fehlgeschlagen (isolierte Tests und Qualitätsprüfungen); Jobdaten ohne Schritte/Logs, Ursache unbekannt. Echter Browser-/IndexedDB-/Node-22-Nachweis weiterhin offen. [Details](PHASE1-CRASH-RECOVERY-WEB-LOCKS.md).

**Phase-1-Fortsetzung – Web-Locks-/Recovery-Integration (20.11.2026):** Bestehende Integrationstests auf den direkten `lock`-Parameter von `restore()`/`recover()` umgestellt. Zwei neue Fälle prüfen fehlende Journal-/Inspektionszugriffe bei gesperrtem zweiten Tab sowie Recovery nach Freigabe. **6/6 im separaten JavaScript-Harness bestanden** (simulierte Web Locks, kein echter Browser-/Node-22-/CI-Nachweis). [Bericht](PHASE1-WEB-LOCK-RECOVERY-INTEGRATIONSTESTS.md). Phase 1 offen, `main`/Render unverändert.

**Phase-1-Fortsetzung – Web Locks im Crash-Recovery-Browsertest (20.11.2026):** Die isolierte Browserseite lädt jetzt den Web-Locks-Adapter und übergibt eine eigene Testsperre sowohl an die erfolgreiche Recovery als auch an den Fehler-/Retry-Pfad. Fünf statische Prüfungen im separaten JavaScript-Harness bestanden (5/5). **Echte Browser-/IndexedDB-/Zwei-Tab-Abnahme und Node-22-/CI-Lauf offen.** [Bericht](PHASE1-CRASH-RECOVERY-WEB-LOCKS.md). Keine produktive Integration, Phase 1 offen.

**Phase-1-Fortsetzung – Web Locks im isolierten Recovery-Koordinator (20.11.2026):** `restore()` und `recover()` akzeptieren jetzt optional `lock.run()`; damit werden Journal, Snapshot und Schreibvorgänge unter einer exklusiven Sperre ausgeführt. Verweigerte Sperre verhindert jeden Zugriff. Vier neue Regressionstests, **20/20 Recovery-Tests im separaten JavaScript-Harness bestanden**. **Ohne übergebenen Lock bleibt der bisherige Modus aktiv; keine produktive Integration, kein echter Browser-/CI-Nachweis.** [Bericht](PHASE1-RECOVERY-WEB-LOCK-INTEGRATION.md). Phase 1 offen, `main`/Render unverändert.

**Phase-1-Fortsetzung – Zwei-Tab-Web-Locks-Test (20.11.2026):** Neue isolierte manuelle Browserseite `public-demo/tests/backup-v4-web-locks-two-tabs-manual.html` prüft exklusive Sperre, Ablehnung eines zweiten Tabs, Freigabe und erneuten Erwerb – ohne App-Daten. Drei statische Prüfungen im separaten JavaScript-Harness bestanden (3/3). **Echter Zwei-Tab-Browserlauf und produktive Web-Locks-Integration weiterhin offen.** [Anleitung](PHASE1-WEB-LOCKS-ZWEI-TAB-TEST.md). `main`/Render unverändert, Phase 1 offen.

**Phase-1-Fortsetzung – Journal-Clear und Recovery-Sperre (20.11.2026):** Zwei weitere Regressionstests decken Journal-Löschfehler nach Restore-Schreibzugriffen und gleichzeitig gestartete Restore-/Recovery-Vorgänge innerhalb derselben JS-Instanz ab. **16/16 Recovery-Tests im separaten JavaScript-Harness bestanden**, kein offizieller Node-/Browser-/CI-Nachweis. Tabübergreifende Sperre bleibt offen. [Bericht](PHASE1-RECOVERY-CLEAR-LOCK-TESTS.md). `main`/Render unverändert; Phase 1 offen.

**Phase-1-Fortsetzung – Journal-Save-Validierung (20.11.2026):** `backup-v4-journal.js` weist unvollständige oder typfalsche Recovery-Snapshots nun bereits vor IndexedDB-Öffnung zurück (Fotos/Dokumente als Arrays, Haushaltsdaten und Archiv vorhanden). Drei Regressionstests ergänzt; **20/20 Journal-Tests im separaten JavaScript-Harness bestanden**, kein offizieller Node-/Browser-/CI-Test. Zusätzliche CI-Diagnose: Job-Schritte leer, Logs `404 BlobNotFound`; Fehlerursache weiter offen. [Bericht](PHASE1-JOURNAL-SAVE-VALIDIERUNG.md). `main`/Render unverändert, Phase 1 offen.

**Phase-1-Fortsetzung – Recovery-Retry-Regressionen (20.11.2026):** Zwei zusätzliche Tests für einmalig fehlgeschlagene Rollbacks bzw. Recovery-Aufrufe prüfen, dass das offene Journal erhalten bleibt, ein neuer Restore blockiert wird und der Retry den Originalzustand wiederherstellt. **14/14 Recovery-Tests im separaten JavaScript-Harness bestanden**, kein offizieller Node-/Browser-Test. GitHub Actions für den vorigen PR-Head: Runs `44702223537` und `44702223399` beide `failure`, Job-`steps` nicht verfügbar; Ursache offen. [Bericht](PHASE1-RECOVERY-RETRY-REGRESSION.md). Phase 1 offen, kein Merge/Deploy.

**Phase-1-Fortsetzung – Recovery-Fehler/Retry (20.11.2026):** Der isolierte Crash-Recovery-Browsertest prüft nun zusätzlich einen einmalig fehlgeschlagenen Rollback: offenes Journal bleibt erhalten, Startup-Gate bleibt gesperrt, erfolgreicher Retry stellt drei Testbereiche wieder her und löscht das Journal. Vier statische Prüfungen gegen die gespeicherte GitHub-Testseite im separaten JavaScript-Harness bestanden (4/4), Inline-Syntax geprüft. **Noch keine echte IndexedDB-/Browser-/CI-Abnahme.** [Prüfbericht](PHASE1-CRASH-RECOVERY-BROWSERTEST.md). Keine Änderung an `main`/Render; Phase 1 offen.

**Phase-1-Fortsetzung – fail-closed Recovery-Journal-Validierung (20.11.2026):** `public-demo/backup-v4-recovery.js` prüft nun vor dem ersten Rücksetzungs-Schreibzugriff die Struktur aller drei Snapshots einschließlich Haushaltsdaten und Archiv. Zwei Regressionstests prüfen unvollständige bzw. falsche Snapshots ohne Schreibzugriff und mit erhaltenem Journal. **12/12 Tests aus `tests/backup-v4-recovery.test.cjs` im separaten JavaScript-Prüf-Harness bestanden** (kein offizieller Node-/Browser-/CI-Lauf). [Bericht](PHASE1-RECOVERY-JOURNAL-VALIDIERUNG.md). `main`/Render unverändert; Phase 1 offen.

**Phase-1-Fortsetzung – simulierte Unterbrechung/Start-Gate (20.11.2026):** Isolierte Testseite `public-demo/tests/backup-v4-crash-recovery-manual.html` und statische Node-Testdatei `tests/backup-v4-crash-recovery-browser-page.test.cjs` angelegt. Szenario: Journal mit synthetischen Snapshots speichern, Teiländerung in separater IndexedDB, Reload, Startup-Gate zunächst gesperrt, Recovery, vollständige Rücksetzung und Journal-Clear prüfen. [Prüfbericht](PHASE1-CRASH-RECOVERY-BROWSERTEST.md). Syntax und wesentliche Bedingungen vorab geprüft; **kein echter Browser-Test, kein harter Prozessabsturz und kein bestätigter vollständiger CI-Lauf**. Keine Änderung an `main`/Render. Phase 1 offen.

**Phase-1-Fortsetzung – Journal-Browsertest (20.11.2026):** Neue isolierte Testseite `public-demo/tests/backup-v4-journal-manual.html` und drei statische Prüfungen in `tests/backup-v4-journal-browser-page.test.cjs`. Echte IndexedDB soll über Speichern, Reload, Readback, doppeltes `save()` mit `ConstraintError`, Schutz des Originals und Löschen/Wiederverwendung geprüft werden. Die JavaScript-Syntax und die wesentlichen statischen Bedingungen wurden vorab kontrolliert. **Kein realer Browser- oder vollständiger CI-Testlauf bestätigt.** Siehe [PHASE1-JOURNAL-BROWSERTEST.md](PHASE1-JOURNAL-BROWSERTEST.md).

**Phase-1-Fortsetzung – Journal-Überschreibschutz (20.11.2026):** Im bestehenden isolierten Prüfzweig wurde ein konkretes Recovery-Risiko behoben: `public-demo/backup-v4-journal.js` speichert das offene `pending`-Journal jetzt mit IndexedDB `add()` statt `put()`. Dadurch kann ein zweiter Save den für die Rücksetzung benötigten Snapshot nicht mehr überschreiben. Das Journal-Testdouble wurde angepasst, zwei Regressionstests ergänzt. Siehe [PHASE1-JOURNAL-UEBERSCHREIBSCHUTZ.md](PHASE1-JOURNAL-UEBERSCHREIBSCHUTZ.md). **Die neuen Tests sind noch nicht in einem vollständigen Node-/Browserlauf bestätigt.** Keine Änderung an `main`/Render, Phase 1 offen.


**GitHub-CI-Nachtrag (20.11.2026):** Auf PR #37 meldeten **Phase 1 isolated backup tests** (Run `44696395203`) sowie **Project quality checks** (Run `44696395164`) jeweils `failure`. Die einzelnen Jobs liefern `steps: null`; die Log-Abrufe ergeben 404 `BlobNotFound`. Ein konkreter Test- oder Codefehler ist damit **nicht** nachgewiesen; ein grüner CI-Status ebenso wenig. Die reale Browser- und iPhone-Abnahme bleibt offen.


> **Phase 1 – isolierter Staging-Browsertest vorbereitet (20.11.2026):** [PHASE1-BINAER-STAGING-BROWSERTEST-VORBEREITET.md](PHASE1-BINAER-STAGING-BROWSERTEST-VORBEREITET.md). Neuer Test nur mit eigener IndexedDB und fiktiven Dateien: Schreiben, Reload, SHA-256-/Metadaten-Readback, Manipulations-/Löschschutz und Bereinigung. Drei statische Testfälle im V8-kompatiblen Prüf-Harness gegen den gespeicherten GitHub-Inhalt bestanden (3/3); isolierter Workflow für Phase-1-PRs ergänzt, aber **kein realer Browser-, vollständiger Node-/CI- oder iPhone-Test nachgewiesen**. `main`/Render unverändert; Phase 1 offen.


> **Staging-Store-Testlauf 20.11.2026:** [PHASE1-51-LOKALE-TESTS-STAGING-STORE.md](PHASE1-51-LOKALE-TESTS-STAGING-STORE.md): **51/51** lokale Node-Tests bestanden, darunter sieben bestehende Tests des Binär-Staging-IndexedDB-Stores (simulierte Transaktionen). Kein vollständiger verifizierter Checkout, keine Browser-/CI-Abnahme.

> **Testlauf 20.11.2026:** [PHASE1-44-LOKALE-TESTS-JOURNAL-TRANSAKTIONEN.md](PHASE1-44-LOKALE-TESTS-JOURNAL-TRANSAKTIONEN.md): **44/44** lokal ausgeführte Node-Tests bestanden, darunter vier neue Journal-Envelope-Sicherheitsfälle und vier Journal-Transaktionstests mit IndexedDB-Testdouble. Kein verifizierter vollständiger Checkout, keine echte Browser-IndexedDB oder CI-Abnahme.

> **Journal-Envelope 20.11.2026:** [PHASE1-JOURNAL-ENVELOPE-GETTER-SCHUTZ.md](PHASE1-JOURNAL-ENVELOPE-GETTER-SCHUTZ.md): Äußere Journal- und Snapshot-Felder werden ohne Getter-Aufruf geprüft (`1a451488`); vier neue Tests (`a79dd6e9`) **noch nicht ausgeführt**. Letzter bestätigter lokaler Stand 36/36, vollständige CI-/Browser-Abnahme offen.

> **Journal-V2-Schutz 20.11.2026:** [PHASE1-JOURNAL-VERSTECKTE-FELDER-36-TESTS.md](PHASE1-JOURNAL-VERSTECKTE-FELDER-36-TESTS.md): Nicht aufzählbare und symbolische Felder sowie Array-Getter werden abgewiesen (`dd9ffb6e`, Tests `319bdb62`). **36/36 lokale Node-Tests bestanden**; vollständiger Checkout/CI/Browser-Abnahme offen.

> **Recovery-Ergebnis-Gate 20.11.2026:** [PHASE1-RECOVERY-ERGEBNIS-GATE-32-TESTS.md](PHASE1-RECOVERY-ERGEBNIS-GATE-32-TESTS.md): Ungültige Recovery-Ergebnisse sperren den App-Start; bei Tests entdeckten Promise-Fehler behoben (`7736c105`). **32/32 lokale Node-Tests bestanden**; vollständige GitHub-CI-/Browser-/iPhone-Abnahme offen.

> **Startup-Gate Race-Fix 20.11.2026:** [PHASE1-STARTUP-GATE-RACE-29-TESTS.md](PHASE1-STARTUP-GATE-RACE-29-TESTS.md): Veraltete Recovery-Ergebnisse können eine nachträgliche Sperre nicht mehr aufheben (`170c8683`), drei Regressionstests (`7a40e227`). **29/29 lokale Node-Tests bestanden**, vollständiger Git-Checkout/CI/Browser-Abnahme offen.

> **Startup-Gate 20.11.2026:** [PHASE1-STARTUP-GATE-26-TESTS.md](PHASE1-STARTUP-GATE-26-TESTS.md): Isoliertes fail-closed Start-Gate (`b89337e4`), sechs Tests (`c835a83c`), lokal **26/26** Node-Tests bestanden. Noch keine Einbindung in `index.html`, kein vollständiger Git-Checkout-/CI-/Browser-/iPhone-Nachweis.

> **Lokaler Testlauf 20.11.2026:** [PHASE1-RECOVERY-20-TESTS-LOKAL.md](PHASE1-RECOVERY-20-TESTS-LOKAL.md): 20/20 Tests der Recovery-Komposition und Journal-V2-Schemaprüfung in lokal rekonstruierter Node-22-Kopie bestanden. Kein verifizierter Checkout/CI-Lauf; echte IndexedDB-/Browser-/iPhone-Abnahme und vollständige Suite weiterhin offen.

> **Erster ausgeführter Testlauf 20.11.2026:** [PHASE1-RECOVERY-KOMPOSITION-LOKALER-TESTLAUF.md](PHASE1-RECOVERY-KOMPOSITION-LOKALER-TESTLAUF.md): Sieben Kompositions-Tests mit Node.js 22.16.0 in lokal rekonstruierter Kopie **7/7 bestanden**. Kein byteidentischer Checkout/CI-Nachweis, keine echte IndexedDB-/Browser-Abnahme. Vollständige Suite offen.

> **Restore-Fehler-Sperre 20.11.2026:** [PHASE1-RESTORE-FEHLER-STARTPRUEFUNG.md](PHASE1-RESTORE-FEHLER-STARTPRUEFUNG.md): Jeder fehlgeschlagene V2-Restore sperrt weitere Restores bis zur erneut erfolgreichen Start-Recovery (`0bb83dc3`), Integrationstest angepasst (`4ab590d3`). **Nicht ausgeführt**, Browser-Startup-Gate und echte IndexedDB-Abnahme offen.

> **Strikte Dokumentmetadaten 20.11.2026:** [PHASE1-STRICT-DOKUMENTMETADATEN-V2.md](PHASE1-STRICT-DOKUMENTMETADATEN-V2.md): V2-Recovery verlangt nun verpflichtend gehashte Dokumentmetadaten (`5ff35745`, `022cc832`); drei Manifesttests ergänzt (`f8c0a8f5`) und Kompositionsprüfung erweitert (`49bd0a63`). **Tests noch nicht ausgeführt.** Browser-/CI-/iPhone-Abnahme offen.

> **Recovery-Parallelität/Journal-Validierung 20.11.2026:** [PHASE1-RECOVERY-PARALLELITAET-JOURNAL-VALIDIERUNG.md](PHASE1-RECOVERY-PARALLELITAET-JOURNAL-VALIDIERUNG.md): parallele Restore-/Recovery-Aufrufe innerhalb der V2-Komposition blockiert (`6aa4c94c`, `9bed8d73`), Journal weist Sparse Arrays, zusätzliche Array-Felder und Getter zurück (`1ff3527b`). Sieben Tests ergänzt (`702fe16a`, `770320d4`), **noch nicht ausgeführt**. Browserintegration und CI-Abnahme offen.

> **Recovery-V2-Komposition 20.11.2026:** [PHASE1-RECOVERY-V2-KOMPOSITION.md](PHASE1-RECOVERY-V2-KOMPOSITION.md): Alle isolierten Adapter/Journal/Staging/Locks über einen expliziten Einstiegspunkt verbunden (`bc8c94b0`), Restore bis nach erfolgreicher Start-Recovery gesperrt (`76d34d98`), vier neue Tests (`6bc03320`) angelegt, **nicht ausgeführt**. Noch kein `index.html`-Startup-Gate für alle bestehenden Schreiboperationen; CI-/Browser-/iPhone-Nachweise offen.

> **Kritischer Journal-V2-Bugfix 20.11.2026:** [PHASE1-JOURNAL-V2-TRANSITIONSFIX.md](PHASE1-JOURNAL-V2-TRANSITIONSFIX.md): Überschriebener `onsuccess`-Handler verhinderte den persistierten `pending`→`cleanup`-Übergang; Handler-Verkettung korrigiert (`1afa9673`), vier neue Transaktions-Regressionstests (`d19eb76c`) angelegt, **nicht ausgeführt**. Echte IndexedDB-/Browser-Tests zwingend.

> **Echte IndexedDB-Adapter 20.11.2026:** [PHASE1-INDEXEDDB-ADAPTER-IMPLEMENTIERUNG.md](PHASE1-INDEXEDDB-ADAPTER-IMPLEMENTIERUNG.md): Foto-Store `images` (`235dc3ab`) und nativer Dokument-Store `documents` (`74873588`) als isolierte Snapshot-/Replace-Adapter implementiert. Neun Foto- und vier Dokumentadapter-Tests (`317b00e0`, `050c18e6`) angelegt, **noch nicht ausgeführt**. Echte IDB-Transaktionsprüfungen, kontrollierte V2-Komposition, Browser-/iPhone-Abnahme offen.

> **Recovery-Dokumentenbrücke 20.11.2026:** [PHASE1-RECOVERY-DOKUMENTENBRUECKE.md](PHASE1-RECOVERY-DOKUMENTENBRUECKE.md): Native Dokument-Snapshots werden vor Staging konvertiert und beim Rollback mit Metadaten rekonstruiert (`f5af1075`, `6ebb2584`); drei Integrationstests angelegt (`565921c7`), **noch nicht ausgeführt**. Die Bridge muss für echte Browserintegration verpflichtend sein; IndexedDB-Adapter, CI-/Browser-/iPhone-Nachweise offen.

> **Metadatenintegrität 20.11.2026:** [PHASE1-DOKUMENT-METADATEN-INTEGRITAET.md](PHASE1-DOKUMENT-METADATEN-INTEGRITAET.md): SHA-256 der kanonischen Dokumentmetadaten im V2-Manifest (`00d8b4ac`, `22922590`), fünf neue Manipulationstests (`706fe760`), **nicht ausgeführt**. Für produktive Recovery fehlen Pflichtmetadaten, echte Adapter, CI-/Browsernachweis und Authentifizierung/Verschlüsselung.

> **Dokumentmetadaten V2 20.11.2026:** [PHASE1-DOKUMENT-METADATENBRUECKE-V2.md](PHASE1-DOKUMENT-METADATENBRUECKE-V2.md): native `{file}`-Dokumente zu `{blob,metadata}` konvertierbar (`5e2ce50a`), Metadaten im Staging erhalten (`4f7af5f6`), sechs neue Tests angelegt (`0cb8fc95`), **nicht ausgeführt**. **Abnahmeblocker:** Metadaten nicht im SHA-256-Manifest, noch keine Recovery-/Browserintegration.

> **Haushaltsadapter 20.11.2026:** [PHASE1-HAUSHALTSADAPTER-UND-INTEGRATIONSGRENZEN.md](PHASE1-HAUSHALTSADAPTER-UND-INTEGRATIONSGRENZEN.md): Drei echte `localStorage`-Schlüssel einschließlich fehlender Werte abgesichert (`b1f09d71`), sieben synthetische Tests angelegt (`5aa6231d`). **Tests nicht ausgeführt, CI-Status leer.** Kritisch: Dokumentmetadaten fehlen noch im V2-Binär-Staging; echte Foto-/Dokumentadapter, Browser-/iPhone-Abnahme und Verschlüsselung offen.

> **Journal V2 / Cleanup 20.11.2026:** [PHASE1-JOURNAL-V2-CLEANUP.md](PHASE1-JOURNAL-V2-CLEANUP.md): separate persistente V2-IndexedDB, Zustände `pending`/`cleanup`, idempotentes Staging-Aufräumen und Recovery-Anpassung (`4137d681`, `fe7a4887`, `a4496606`, `1f3c469d`, `cbb61870`). Neun neue Journal-Schematests und Recovery-Cleanup-Test angelegt, **noch nicht ausgeführt**. Echte IndexedDB-/Browser-/iPhone-Tests und Adapter weiterhin offen.

> **Recovery-V2-Härtung 20.11.2026:** [PHASE1-RECOVERY-V2-HAERTUNG-ABNAHME.md](PHASE1-RECOVERY-V2-HAERTUNG-ABNAHME.md): Staging-Readback vor produktiven Schreibzugriffen (`50730806`), drei zusätzliche Tests (`6b29aa0c`), nun 12 Recovery-V2-Tests **angelegt, nicht ausgeführt**. CI-Statusabfrage ergab keine Statusmeldungen; kein nachgewiesener CI-Erfolg. Blocker: Staging-Orphans, V2-Journal, echte Adapter, Browser-/iPhone-Abnahme.

> **Recovery V2 20.11.2026:** [PHASE1-RECOVERY-V2-INTEGRATION.md](PHASE1-RECOVERY-V2-INTEGRATION.md): isolierter Koordinator mit Staging, Journal und Rollback (`86b7da2e`, `40965fcb`), neun neue synthetische Tests (`a18f238f`, `4b084164`). **Tests nicht ausgeführt; kein V2-Journal-Adapter, keine echten Haushalts-/Dokumentenadapter, kein Browsernachweis und keine Freigabe.**

> **Testautomatisierung 20.11.2026:** [PHASE1-STAGING-TESTAUTOMATISIERUNG.md](PHASE1-STAGING-TESTAUTOMATISIERUNG.md): sieben neue IndexedDB-Mock-Tests (`05daf11d`) und GitHub-Actions-Workflow für Node-22-Tests (`d5625555`). **Neue Tests nicht ausgeführt, CI-Ergebnis nicht bestätigt; echte Browser-/Crash-Tests und Recovery-V2-Integration offen.**

> **Größerer Phase-1-Block 20.11.2026:** [PHASE1-BINAER-STAGING-V2.md](PHASE1-BINAER-STAGING-V2.md): Binär-Staging-Koordinator mit SHA-256-Leseprüfung, separater atomarer IndexedDB-Store und acht synthetische Tests implementiert. **Neue Tests noch nicht ausgeführt, kein Browser-/Crashnachweis, keine App-Integration oder Freigabe.** Nächste Pakete: Testlauf, Journal-V2-Recovery, vollständige Browseradapter, Freigabeprüfung.

> **Binärmanifest-Testlauf 20.11.2026:** [PHASE1-BINAER-MANIFEST-V2-IMPLEMENTIERUNG.md](PHASE1-BINAER-MANIFEST-V2-IMPLEMENTIERUNG.md): **11/11** Node.js-Tests lokal bestanden, einschließlich strenger Prüfung unbekannter Felder und SHA-256-Format (`65490b48`, `3509a54f`). Kein CI/Browsertest, kein Staging/Restore und keine Freigabe.

> **Binärmanifest V2 20.11.2026:** [PHASE1-BINAER-MANIFEST-V2-IMPLEMENTIERUNG.md](PHASE1-BINAER-MANIFEST-V2-IMPLEMENTIERUNG.md): isoliertes SHA-256-Manifestmodul (`16d00272`) und neun Node-Tests (`83da9c69`) angelegt. **Tests noch nicht ausgeführt; kein Staging, kein Restore, keine Freigabe.**

> **Speicherinventar 20.11.2026:** [PHASE1-SPEICHER-INVENTAR-UND-RECOVERY-GRENZEN.md](PHASE1-SPEICHER-INVENTAR-UND-RECOVERY-GRENZEN.md) (Commit `66918085`): Drei relevante `localStorage`-Schlüssel, Foto-IndexedDB mit numerischen IDs/Blobs, separate Dokument-IndexedDB mit `file`, Journal-IndexedDB inventarisiert. V2 muss alle Schlüssel einschließlich nicht vorhandener Werte und sämtliche Binärdatensätze absichern. **Nur Inventar/Design, keine Implementierung oder Browserfreigabe.**

> **Binär-Snapshot-Vertrag 20.11.2026:** [PHASE1-BINAER-SNAPSHOT-SPEICHERVERTRAG.md](PHASE1-BINAER-SNAPSHOT-SPEICHERVERTRAG.md) (Commit `fc54d863`): V2-Architekturentwurf mit Staging, Manifest, Prüfsummen, Wiederanlauf und Freigabekriterien. Befund: Dokument-Codec liefert `Blob`, V1-Journal lehnt `Blob` bewusst ab. **Nur Entwurf; kein Code/Browser-Test für V2, keine Freigabe.**

> **Journal-Testlauf 20.11.2026:** Alle **15/15** Journal-Mock-Tests lokal unter Node.js v22.16.0 bestanden (einschließlich Binärdaten-Ablehnung). [PHASE1-JOURNAL-BINAERDATEN-SCHUTZ.md](PHASE1-JOURNAL-BINAERDATEN-SCHUTZ.md). Browserpersistenz, echte Foto-/Dokument-Recovery und Live-Integration weiterhin offen.

> **Journal-Binärdaten 20.11.2026:** [PHASE1-JOURNAL-BINAERDATEN-SCHUTZ.md](PHASE1-JOURNAL-BINAERDATEN-SCHUTZ.md): `backup-v4-journal.js` lehnt `Blob`, `ArrayBuffer`, TypedArrays und nicht unterstützte Objekte vor JSON-Größenschätzung ab (`635f5867`). Vier neue Tests (`f52bbb39`) **noch nicht ausgeführt**. Echte Foto-/Dokument-Recovery weiterhin nicht freigegeben; kein Deploy.

> **Journal-Testlauf 20.11.2026:** Alle **11/11** Journal-Mock-Tests lokal unter Node.js bestanden, einschließlich fehlender Snapshot-Schlüssel, Größenüberschreitung und zyklischer Daten. Siehe [PHASE1-JOURNAL-VOLLSTAENDIGKEIT-GROESSE.md](PHASE1-JOURNAL-VOLLSTAENDIGKEIT-GROESSE.md). **Echte Blob-/ArrayBuffer-Größen, Browserpersistenz und Live-Integration offen.**

> **Journal-Vollständigkeit 2026-11-20:** [PHASE1-JOURNAL-VOLLSTAENDIGKEIT-GROESSE.md](PHASE1-JOURNAL-VOLLSTAENDIGKEIT-GROESSE.md): `save()` lehnt unvollständige Snapshot-Sätze ab (`b8b5995`), drei neue Tests für fehlende Schlüssel, Übergröße und Zyklen (`4c66636`). **Neue Tests noch nicht ausgeführt.** Blob-/Binärgrößen und echte Browserpersistenz weiterhin ungeprüft. Kein Deploy.

> **IndexedDB-Transaktionsfehler 2026-11-19:** [PHASE1-JOURNAL-TRANSAKTIONSFEHLER-TESTS.md](PHASE1-JOURNAL-TRANSAKTIONSFEHLER-TESTS.md): fünf zusätzliche Mock-Tests für `oncomplete`, `onabort`, `onerror`, synchronen Transaktionsfehler und `QuotaExceededError` (`040abc8`). **5/5 lokal bestanden**. Echter Browser-/Speichermangeltest weiter offen; keine Live-Integration.

> **IndexedDB-Fehlerpfad 2026-11-19:** [PHASE1-JOURNAL-BLOCKED-OPEN-FIX.md](PHASE1-JOURNAL-BLOCKED-OPEN-FIX.md): Journal-Adapter schließt nach `onblocked` verspätet erfolgreich geöffnete Datenbankverbindungen (Commit `0056bafb`). Zwei zusätzliche Tests (`90c67fb6`), insgesamt **8/8 Node-Mock-Tests lokal bestanden**. Echter Browsertest weiterhin durch Navigationssperre offen; keine Live-Integration.

> **Chromium-Browsertest 2026-11-19:** [PHASE1-CHROMIUM-BROWSERTEST-BLOCKIERT.md](PHASE1-CHROMIUM-BROWSERTEST-BLOCKIERT.md): Playwright/Chromium 144 gestartet, aber lokale HTTP- und Datei-Navigation durch `ERR_BLOCKED_BY_ADMINISTRATOR` verhindert. **Browser-Integrationstest NICHT bestanden / nicht ausführbar in dieser Umgebung**. Isolierte Testseiten bleiben für manuelle Prüfung verfügbar. Keine Live-Änderungen.

> **IndexedDB-Browserintegration 2026-11-19:** [PHASE1-INDEXEDDB-RECOVERY-BROWSER-INTEGRATION.md](PHASE1-INDEXEDDB-RECOVERY-BROWSER-INTEGRATION.md): neue isolierte Browser-Testseite `public-demo/tests/recovery-indexeddb-integration-manual.html` (`7e5d0b0`) verbindet Lock, Recovery-Koordinator und echte IndexedDB-Teststores mit synthetischen Daten. **Browsertest noch nicht ausgeführt**; keine echte App-Integration, keine Verschlüsselung, kein Deploy. Nächster Schritt: Browser-Reload-/Recovery-Test ausführen und protokollieren.

> **Lock/Recovery-Testlauf 2026-11-19:** [PHASE1-LOCK-RECOVERY-TESTLAUF-4-FAELLE.md](PHASE1-LOCK-RECOVERY-TESTLAUF-4-FAELLE.md): vier kombinierte Integrationstests unter Node.js 22.16.0 **4/4 lokal bestanden** (simulierte Stores und Web Locks). Echte Zwei-Tab-/IndexedDB-/iPhone-Tests weiterhin offen. Kein Deploy oder Eingriff in App-Daten.

> **Mehrtab-Integration 2026-11-19:** [PHASE1-MEHR-TABS-INTEGRATIONSTEST.md](PHASE1-MEHR-TABS-INTEGRATIONSTEST.md): isolierte Zwei-Tab-Browser-Testseite `public-demo/tests/recovery-lock-multitab-manual.html` und vier synthetische Lock/Recovery-Integrationstests `tests/backup-v4-lock-recovery-integration.test.cjs` committed. **Neue Tests und echter Browsertest noch nicht ausgeführt.** Kein Deploy, keine UI-Integration. Nächster Schritt: Integrationstests lokal ausführen, zwei echte Tabs testen und Browser-Journal/Recovery gemeinsam prüfen.

> **Mehrtab-Sperre 2026-11-19:** [PHASE1-WEB-LOCKS-TEST.md](PHASE1-WEB-LOCKS-TEST.md): `public-demo/backup-v4-lock.js` und 7 Node-Tests (**7/7 lokal bestanden**), Commits `b656c28c`/`c74b7dcd`. Web Locks verweigern parallele Restore-Aufrufe; bei fehlender API wird sicher abgebrochen. **Noch keine Browser-Mehrtab-Tests oder UI-Integration**, kein Deploy. Nächster Schritt: zwei echte Tabs und Zusammenspiel mit Journal/Recovery testen.

> **Journal-Tests 2026-11-19:** [PHASE1-JOURNAL-TESTLAUF-UND-BROWSERTEST.md](PHASE1-JOURNAL-TESTLAUF-UND-BROWSERTEST.md): **6/6 lokale Node-Tests bestanden** mit simuliertem IndexedDB. Isolierte manuelle Browser-Testseite `public-demo/tests/recovery-journal-manual.html` auf Branch committed (`f21c641`), Testdatenbank getrennt. **Echter Browser-Reload-/iPhone-Test noch offen**; keine Live-Integration oder Verschlüsselung. Nächster Schritt: manuellen Browsertest ausführen und Mehrtab-Sperre prüfen.

> **IndexedDB-Journal 2026-11-19:** [PHASE1-INDEXEDDB-JOURNAL-ADAPTER.md](PHASE1-INDEXEDDB-JOURNAL-ADAPTER.md): Isolierter persistenter Journal-Adapter `public-demo/backup-v4-journal.js` und 6 Tests mit IndexedDB-Attrappe committed (`8e46a6e4`, `1c3ad7f5`). **Neue Tests noch nicht ausgeführt**, kein echter Browser-/Reload-/iPhone-Test, keine UI-Integration, keine Verschlüsselung, kein Deploy. Nächster Schritt: Tests ausführen, echte IndexedDB im Testprofil prüfen, Mehrtab-Sperre entwickeln.

> **Recovery-Journal 2026-11-19:** [PHASE1-RECOVERY-JOURNAL.md](PHASE1-RECOVERY-JOURNAL.md): Isolierter Journal-Koordinator `public-demo/backup-v4-recovery.js` und 10 synthetische Tests (**10/10 lokal bestanden**), Commits `302525de` / `b893a5e4`. Journal wird vor Schreibzugriff verlangt; offenes Journal blockiert weitere Restores; `recover()` kann Snapshots erneut zurückspielen. **Kein persistenter Browser-Adapter**, kein echter Crash-/iPhone-Test, keine Verschlüsselung und kein Deploy. Nächster Schritt: IndexedDB-Journal-Adapter, echte Browserfehler und Mehrtab-Sperre.

> **Restore-Entwicklung 2026-11-19:** [PHASE1-RESTORE-KOORDINATOR.md](PHASE1-RESTORE-KOORDINATOR.md): isolierter Koordinator `public-demo/backup-v4-restore.js` plus 8 lokale synthetische Tests (**8/8 bestanden**), Commits `c0c3eb2f` und `ad7eb06`. Vollständige Vorprüfung, Snapshots vor Schreibzugriff, Rollback-Versuch mit expliziter Fehlermeldung bei unvollständiger Rücksetzung. **Keine** Browser-Adapter/UI-Integration; Crash-Recovery und Verschlüsselung fehlen. Kein Deploy. Nächster Schritt: persistentes Recovery-Konzept und isolierte Browser-Adaptertests.

> **v4-Testlauf 2026-11-19:** [PHASE1-V4-TESTLAUF-20-FAELLE.md](PHASE1-V4-TESTLAUF-20-FAELLE.md): 20/20 lokale Node-Tests mit rekonstruierten Kopien der GitHub-Dateien erfolgreich; 4 neue Pakettests im Branch committed (`cff7a463`). Kein GitHub-CI-/iPhone-Test und kein Bytevergleich. Sicherheitslücken: fehlende authentifizierte Integrität/Verschlüsselung, unvollständige Schema-Prüfung und noch keine sichere Schreib-Restore-Logik. **Nächster Schritt:** isolierter Restore-Plan und Fehler-/Rollback-Tests. Kein Deploy.

> **Implementierung 2026-11-19:** [PHASE1-BACKUP-V4-IMPLEMENTIERUNG.md](PHASE1-BACKUP-V4-IMPLEMENTIERUNG.md): Isoliertes v4-Paket für Haushaltsdaten, Belegfotos und CSV/TXT-Dokumente sowie 8 neue Testfälle committed (`7f3b3ffc`, `886e36eb`). **Neue Tests noch nicht ausgeführt**, keine UI-Anbindung, keine Restore-Schreiblogik, keine Verschlüsselung, kein Deploy. Als Nächstes: Tests ausführen, Validator härten, Restore sicher planen.

> **Testnachweis 2026-11-19:** [PHASE1-TESTNACHWEIS-DOKUMENT-CODEC.md](PHASE1-TESTNACHWEIS-DOKUMENT-CODEC.md): Die aus GitHub gelesenen Codec-/Testdateien wurden lokal unter Node.js 22.16.0 ausgeführt: **8 bestanden, 0 fehlgeschlagen**. Kein GitHub-CI-, Browser- oder Gerätetest; noch keine UI-Integration oder vollständige Sicherung. Nächster Schritt: isolierte v4-Paketlogik für Haushaltsdaten + Fotos + Dokumente, anschließend Roundtrip-Tests.

> **Implementierung 2026-11-19:** `public-demo/backup-v4-documents.js` (Commit `c74b5c0`) und `tests/backup-v4-documents.test.cjs` (Commit `a47c984`) auf Planungsbranch ergänzt. Isolierter CSV/TXT-Codec für Dokumentmetadaten und Base64-Dateiinhalt mit Größen-/Typ-/ID-Prüfungen; **noch nicht** in `index.html` eingebunden und **kein** vollständiges Backup. Eine lokal erstellte Vorversion bestand 8/8 Node-Tests; **der exakt committed Stand wurde noch nicht separat ausgeführt**. Nächster Schritt: committed Testdatei ausführen, Randfälle prüfen, anschließend Version-4-Export und sichere Restore-Integration entwerfen. Kein Deploy/Live-Datenzugriff.

> **Prüfung 2026-11-19 – dokumentierte Backup-Lücke:** [PHASE1-BACKUP-VOLLSTAENDIGKEITSMATRIX.md](PHASE1-BACKUP-VOLLSTAENDIGKEITSMATRIX.md) belegt separate IndexedDB `haushaltsapp-demo-statement-docs-v1` für CSV/TXT-Kontoauszüge; JSON-Backup v1/v3 exportiert diese **nicht**, Restore importiert sie nicht. Nächster technischer Schritt: versioniertes vollständiges Backup inklusive Dokumenten (v4), sichere Wiederherstellung, synthetische Tests. Nur Code gelesen, **kein Test/Deploy**, keine Live-Daten verändert.

> **Bestandsaufnahme 2026-11-19:** [PHASE1-BESTANDSAUFNAHME-2026-11-19.md](PHASE1-BESTANDSAUFNAHME-2026-11-19.md) dokumentiert Quellcode-Befunde: Haushaltsdaten in localStorage, Belegfotos in IndexedDB, JSON-v1-Export ohne Fotos, JSON-v3-Fotoexport mit Archiv, Restore mit Rückfrage und nicht-atomarem Rollback. **Offen:** Dokumentenmodul, vollständige Datenmatrix, Verschlüsselung, synthetischer Roundtrip und zweites Gerät. Keine Tests/Deploys in diesem Schritt.

> **Planungsupdate 2026-11-19:** Der phasenübergreifende [Masterplan und die übertragbare Projektübergabe](MASTERPLAN-UND-UEBERGABE-2026-11-19.md) sind auf Branch `docs/phase1-sicherung-uebergabe-2026-11-19` ergänzt. **Nächste Aufgabe:** Bestandsaufnahme `public-demo/` (Export, Import, IndexedDB, Belegfotos, Navigation), dann zentrale Backup-Bedienung mit vollständigem Backup als Standard. Keine Live-Änderung, keine bestätigte vollständige Wiederherstellung, keine echten Finanzdaten. Die bisherigen technischen Notizen unten bleiben erhalten.

**Aktualisiert:** 2026-11-19. Dieser Plan ist gemeinsam mit [UEBERGABE.md](UEBERGABE.md) **nach jeder technischen Änderung** fortzuschreiben.

## Priorität P0 – Sicherheit und nachvollziehbare Tests

- [x] Zwei-Personen-Pilot als Produktanforderung dokumentieren.
- [x] Individuelle, geheime Einrichtungscodes für die zwei Testregistrierungen einführen (Backend und iPhone-Oberfläche; `2d27a9f`, `61974d4`).
- [x] Fehlende und vertauschte Einrichtungscodes in Backend-Pilottests abweisen (`1d77632`).
- [x] Isolierte Startkonfigurationstests für fehlende/identische Codes, fehlende Allowlist und fehlende Proxy-Bestätigung erstellen und in CI aufnehmen (`31e9023`, `a5d1e9e`, `be1c750`).
- [x] Detaillierte Zwei-iPhone-Test- und Anmeldecheckliste bereitstellen (`docs/ERSTER-IPHONE-TEST.md`).
- [x] Pflicht-Vorgangsschlüssel in den Pilot-Buchungstests ergänzen (`a50e10b`).
- [x] Entwicklungsbackend: Zwei-E-Mail-Allowlist für Registrierung, Anmeldung und authentifizierte Sitzungen implementieren.
- [x] E-Mail-Einladungen auf die beiden Adressen beschränken und Haushaltsmitglieder auf zwei begrenzen.
- [x] E-Mail-Allowlist-RegEx korrigieren und im Pilotmodus nur einen gemeinsamen Haushalt zulassen (`fa0441c`).
- [x] Backend-Pilottests um zweiten Haushalt sowie Trennung privater und ausdrücklich gemeinsamer Buchungen erweitern (`00e5472`, `906ffcb`).
- [x] Tests für vertrauliche gemeinsame Ausgaben (Details maskieren) und sofortigen Entzug der Haushaltsrechte ergänzen (`254460a`).
- [x] Bei Netzwerkbindung ohne Allowlist den Serverstart verweigern.
- [x] Bei nichtlokalem Serverstart zusätzlich ausdrückliche HTTPS-Reverse-Proxy-Bestätigung verlangen; **kein TLS-Nachweis** (`a902054`).
- [x] Option für HTTPS-Pflicht im mobilen API-Client hinzufügen.
- [x] Tests für Pilotregistrierung, Drittzugriff und Einladungen ergänzen.
- [x] Vorhandenen Backend-GitHub-Actions-Workflow um ausdrückliche Syntaxprüfung des Pilot-Sicherheitstests erweitern (`7d8e29c`).
- [ ] **Unmittelbar:** Backend-Tests (`cd backend && npm test`) und mobile Tests (`node --test mobile/tests/*.test.cjs`) erfolgreich ausführen bzw. CI-Ergebnis verifizieren; auftretende Fehler beheben.
- [ ] Pilotmodus gegen unerlaubte zusätzliche Haushalte, Rechteausweitung, fremde Sitzungen und Widerruf testen.
- [ ] Einladungstokens nicht mehr in API-Antworten offenlegen; sicheres persönliches Einladungsverfahren und Token-Widerruf prüfen.
- [ ] TLS-gesichertes Hosting, Geheimnisverwaltung, Backups, Protokollierung ohne sensible Daten und Freigabeprüfung einrichten.

## Priorität P1 – Zwei getrennte private iPhone-Zugänge

- [ ] Auf jedem iPhone separate Anmeldung und dauerhafte sichere Sitzungsverwaltung Ende-zu-Ende prüfen.
- [ ] Private Buchungen und private Konten pro Nutzer sauber isolieren; keine versehentliche Freigabe über gemeinsame Ansichten.
- [ ] Manuelle Anlage jedes Bankkontos ermöglichen und mit **VKB / Volkskreditbank Österreich** als Testfall prüfen (ohne Bank-API).
- [ ] Doppelspeicherung, Storno, Offline-Warteschlange, Wiederholung und Konflikte auf beiden Geräten testen.
- [ ] Verständliche Fehleranzeigen und robuste Wiederherstellung nach Verbindungsabbruch.

## Priorität P2 – Bewusst gemeinsam nutzen

- [ ] Einladung von Person A an Person B, Annahme und Mitgliedschaft auf beiden iPhones prüfen.
- [ ] Private Daten bleiben privat; nur explizit gemeinsame Buchungen werden synchronisiert.
- [ ] Zwei Geräte: Aktualisierung, Konflikte, Rollen, Widerruf und Synchronisierung in realen Tests kontrollieren.
- [ ] Unterschiede zwischen lokalem SQLite-Modell und Backend-Modell beseitigen oder transparent abgrenzen.

## Priorität P3 – Geschlossene Verteilung

- [ ] Apple-Developer-/Signierungsvoraussetzungen klären, ohne Apple-Zugangsdaten im Repository zu speichern.
- [ ] Installierbaren iOS-Testbuild erstellen und verifizieren.
- [ ] TestFlight-Verteilung nur an die beiden vorgesehenen Tester einrichten.
- [ ] Checkliste mit beiden iPhones durchlaufen; Freigabe nur für erfundene Testdaten.

## Qualitätsregeln

## Aktueller autonomer Arbeitsstand 30.11.2026 – Implementierung Arbeitspaket 1

- Die anpassbare Startseite ist in der echten App umgesetzt und speichert Modulreihenfolge sowie Sichtbarkeit getrennt von Finanzdaten.
- Als Nächstes bleiben die vollständige Finanzbereichsfilterung in allen Unteransichten, die reale Zwei-AVD-UI-Abnahme und die visuelle Nachprüfung aller Module offen.

## Aktueller autonomer Arbeitsstand 30.11.2026 – Finanzkontext

- Die fachliche Kennzahlenbasis ist in `financeContext.mjs` zentralisiert und mit synthetischen Monats-/Intervallfällen regressionsgeprüft.
- Die nächste unabhängige Restaufgabe ist die vollständige gemeinsame UI-Projektion einschließlich zweier test-only Sessions; die private Android-Mehrmonatsansicht ist bereits praktisch nachgewiesen.

- Geldbeträge als sichere Integer-Centwerte; Buchungen müssen atomar und wiederholbar sein.
- Keine automatische Bankverbindung behaupten, solange keine verifizierte Integration existiert.
- Sicherheitsregeln **serverseitig** prüfen, nicht nur in der Benutzeroberfläche.
- Kein öffentlicher Demo-Link, keine echten Bankdaten und keine Produktivfreigabe ohne Sicherheits- und Gerätetests.
- Ein Punkt gilt erst als **getestet**, wenn ein konkreter erfolgreicher Lauf oder eine dokumentierte manuelle Prüfung vorliegt.

## Nächster geplanter Arbeitsschritt

1. Tatsächlichen GitHub-Actions-Teststatus von `backend/pilot.test.js` (Workflow `.github/workflows/backend-tests.yml`) und den SQLite-Integrationstests ermitteln; bisher nicht bestätigt.
2. Tests reparieren und Grenzfälle ergänzen, bevor der Pilotserver bereitgestellt wird.
3. Übergabe und diesen Plan **im selben Entwicklungszyklus** aktualisieren, mit Commit-ID und offenen Risiken.

## Letzter Entwicklungszyklus (2026-11-16)

**Abschnitt A:** Allowlist-RegEx repariert und globalen Ein-Haushalt-Pilotmodus eingeführt.

**Abschnitt B:** Tests für zweiten Haushalt, private Buchungsisolation und beidseitige Sichtbarkeit gemeinsamer Buchungen ergänzt.

**Abschnitt C:** Übergabe und Plan aktualisiert. **Noch keine bestätigten grünen Tests.** Als Nächstes tatsächlichen CI-Lauf kontrollieren und Sicherheitsfehler vor dem iPhone-Test beheben.

## Letzter Entwicklungszyklus – weiterer Sicherheitsabschnitt (2026-11-16)

Erledigt: Datenschutz-Negativtests für private Details bei gemeinsamen Geldern und für entzogene Mitgliedschaften ergänzt. Netzwerkstart verlangt explizite Reverse-Proxy-Bestätigung; echte HTTPS-Prüfung bleibt offen. Übergabe aktualisiert. **Testlauf weiterhin nicht bestätigt.**

Nächste Priorität: Erfolgreiche Backend- und mobile Testläufe nachweisen und fehlgeschlagene Prüfungen korrigieren. Danach Einladungstoken sicher zustellen, ohne sie in API-Antworten des öffentlich erreichbaren Piloten preiszugeben.

## Letzter Entwicklungszyklus – Vorbereitung der Anmeldung (2026-11-16)

**Erledigt:** Persönliche Einrichtungscodes im Backend und im mobilen Registrierungsdialog; Negativtests; erforderliche Idempotenzschlüssel in Pilot-Buchungstests korrigiert. Geschlossenen Registrierungsablauf dokumentiert.

**Offen:** Verifizierte Testläufe, tatsächliche HTTPS-Bereitstellung, iOS-Build, TestFlight und Anmeldung auf zwei echten iPhones. Erst nach diesen Schritten dürfen beide Personen ihre Zugänge auf Geräten ausprobieren; bis dahin keine echten Finanzdaten.

**Nächste Arbeitspakete in Reihenfolge:** 1. GitHub Actions prüfen und alle Fehler beheben; 2. sichere Einrichtung/Verteilung der beiden Registrierungscodes; 3. TLS-Hosting und geschlossene iOS-Verteilung; 4. Anmelde-/Privat-/Gemeinsam-Tests auf beiden iPhones; 5. Ergebnisse und offene Probleme in Übergabe und Plan nachtragen.

## Aktueller Test-Einstieg (2026-11-16)

**Erstellt:** `docs/ERSTER-IPHONE-TEST.md` mit Stop-Kriterien, Registrierungsablauf, Trennung privat/gemeinsam, VKB-Test und Ergebnisprotokoll.

**Noch nicht erledigt:** Nachweis grüner CI-Läufe, echter HTTPS-Server, sichere Einladung, installierbarer iOS-Build, Test auf zwei iPhones. Diese Schritte nicht als abgeschlossen markieren, bevor echte Ergebnisse vorliegen.

**Nächste konkrete Aktion:** GitHub-Actions-Lauf `backend-tests.yml` nach den jüngsten Commits auswerten; bei Fehlern Tests oder Backend korrigieren. Anschließend `mobile-unit-tests.yml` prüfen und die sichere Pilot-Infrastruktur vorbereiten.

## Entwicklungszyklus – Wiederholte Anfragen und Testnachweis (2026-11-16)

- [x] Private und gemeinsame Buchungen auf Idempotenz bei wiederholtem Senden prüfen (Integrationstests; `0819c5a`).
- [x] Abweichende Daten bei wiederverwendetem Vorgangsschlüssel im Test mit HTTP 409 absichern (`0819c5a`).
- [x] Reproduzierbare Schritte für Backend-CI und Node-22-Testlauf in `docs/ERSTER-IPHONE-TEST.md` dokumentieren (`f0656b2`).
- [ ] Tatsächlichen erfolgreichen Backend- und Mobile-CI-Lauf mit konkretem Nachweis bestätigen.
- [ ] HTTPS-Testserver und sichere Einladung ohne Entwicklungs-Token-Exposition bereitstellen.
- [ ] Installierbaren iPhone-Build für exakt zwei Tester erstellen und anhand der Abnahmeliste testen.

**Blocker:** Kein bestätigter erfolgreicher Testlauf; keine gesicherte und erreichbare Testumgebung. Deshalb noch keine echte iPhone-Anmeldung.

## Entwicklungszyklus – Einladungen ohne Entwicklungs-Token (2026-11-16)

- [x] Im Pilotmodus keine Einladungs-Bearer-Token in der API-Antwort zurückgeben (`2f420d2`).
- [x] Authentifizierten Posteingang und kontogebundene Annahme mit Einmalnutzung implementieren (`2f420d2`).
- [x] Integrationstests für unberechtigten Posteingang, falsches Konto und doppelte Annahme ergänzen (`08ca65e`).
- [x] Mobile Einladungsliste mit direkter Annahme ergänzen (`c55b270`, `a9d48a6`).
- [x] Alte Entwicklungs-Code-Einladungsschaltflächen aus der mobilen Oberfläche entfernen und persönliches E-Mail-Einladen ergänzen (`c471528`).
- [ ] Backend- und Mobile-Tests **tatsächlich erfolgreich** ausführen und protokollieren.
- [ ] HTTPS-Testserver, installierbare iPhone-App und zwei echte Anmeldungstests fertigstellen.

**Nächster Schritt:** Verifizierte Tests und Aufräumen der Pilot-Oberfläche; keine realen Finanzdaten bis zur sicheren Gerätefreigabe.

## Entwicklungszyklus – vollständiger mobiler Einladungsweg (2026-11-16)

- [x] Persönliche Einladung aus der iPhone-Oberfläche erstellen und Entwicklungscode-UI entfernen (`c471528`).
- [x] Einladungs-Posteingang ohne Anmeldung und angenommene Einladung per Integrationstest prüfen (`8a59c07`).
- [x] Zwei-Geräte-Bedienfolge in `docs/ERSTER-IPHONE-TEST.md` festhalten (`abad667`).
- [ ] Tatsächlichen erfolgreichen Backend- und Mobile-CI-Lauf nachweisen.
- [ ] HTTPS-Hosting und sicheren iOS-Test-Build einrichten und auf beiden iPhones anmelden.

**Freigabestatus:** UI-Code fertiggestellt, aber weder erfolgreich ausgeführte Tests noch echter Gerätebetrieb bestätigt.

## Entwicklungszyklus – iPhone zuerst, Banken frei eingeben (2026-11-16)

- [x] Bankname je lokalem Konto optional speichern, bestehende SQLite-Datenbank migrieren (`97403c3`).
- [x] Freies Bankfeld in Kontoanlage und -bearbeitung einbauen (`76d9ba5`).
- [ ] Bankname in allen relevanten Kontenübersichten sichtbar machen und Bedienbarkeit prüfen.
- [ ] Mobile Tests und Datenbankmigration erfolgreich ausführen; Ergebnisse dokumentieren.
- [ ] Expo-Go-Test auf iPhone über gestarteten Entwicklungsserver vorbereiten und durchführen.
- [ ] Vor realen Finanzdaten Speicherung, Backup und Schutz privater Daten auf dem Gerät prüfen.
- [ ] Für gemeinsame Live-Daten sichere Synchronisierung getrennt planen; ohne Server sind lokale iPhone-Daten nicht automatisch gemeinsam.

**Wichtig:** Freie Bankbezeichnung ist keine automatische PSD2-Bankanbindung. Keine Zugangsdaten oder Screenshots mit IBAN/privaten Beträgen im Chat teilen.

## Entwicklungszyklus – Windows und erster iPhone-Start (2026-11-16)

- [x] Bankname in lokaler Kontenübersicht anzeigen und manuellen Stand kennzeichnen (`26e02b8`).
- [x] Schritt-für-Schritt-Anleitung für Windows-PC und Expo Go erstellen (`27a938a`).
- [ ] Node/Expo-Abhängigkeiten auf Windows tatsächlich installieren und Expo Go starten.
- [ ] Erster iPhone-Screenshot und Prüfung, ob Konto samt Bankname nach Neustart erhalten bleibt.
- [ ] Mobile Tests, Datensicherung und sichere Behandlung realer Finanzdaten bestätigen.
- [ ] Getrennt: sichere Synchronisierung zwischen den iPhones planen und bereitstellen.

**Abgrenzung:** Expo Go auf beiden iPhones ist noch keine synchronisierte Zwei-Personen-App. Echte Bankzugänge niemals in die App eingeben.

## Produktpriorität 2026-11-16 – verständlich, individuell, privat und gemeinsam

- [x] Konkrete Kategorien statt `Sonstiges` bei Neuanlage/Umbenennung erzwingen (`6c122c9`).
- [x] Haupt- und Unterkategorien lokal umbenennen, ohne Buchungszuordnungen zu verlieren (`dc6b73a`).
- [ ] Alle Buchungstypen mit verständlichem Bearbeiten-/Korrigieren-Ablauf versehen; Datenhistorie schützen.
- [ ] Fixkosten und Abos klar trennen, individuell ein-/ausblendbare Bereiche aufräumen.
- [ ] Private und gemeinsame Datensätze in jeder relevanten Ansicht eindeutig kennzeichnen; Backend-Zugriffsregeln prüfen.
- [ ] Startseite nach Wichtigkeit gestalten: Konten, verfügbares Geld, Fixkosten, Abos, nächste Fälligkeiten.
- [ ] Auf iPhone mit Expo Go tatsächlich testen, Screenshots auswerten, Barrierefreiheit und Migration prüfen.
- [ ] Erst nach Sicherheits-, Backup- und Synchronisierungsprüfung echte Finanzdaten einsetzen.

**Hinweis:** Die oben als offen markierten Punkte sind ausdrücklich noch nicht fertig. Ein Windows-PC steht für den ersten Expo-Go-Test zur Verfügung.

## Fortschritt 2026-11-16 – klare Fixkosten-/Abo-Übersicht

- [x] Abos der Kategorie `Abonnements` getrennt von anderen Fixkosten darstellen (`56debf6`).
- [ ] Auf dem iPhone prüfen, ob die Fixkostenübersicht verständlich und gut bedienbar ist.
- [ ] Abo-Funktionen um Laufzeit, Zahlungsintervall, nächsten Termin und Kündigungsfrist erweitern (nicht als fertig darstellen).
- [ ] Kategorie-Zuordnung auch für Unterkategorien und individuell benannte Abo-Kategorien klären.
- [ ] Privat/Gemeinsam-Kennzeichnung, Bearbeiten von Buchungen und sichere Synchronisierung weiterentwickeln.
- [ ] Vor Nutzung echter Kontodaten Datensicherung, Zugriffsschutz und Migration testen.

## Fortschritt 2026-11-16 – Abos auf einen Blick

- [x] Anzahl der Abos, monatliche Abo-Summe, getrennte Summe anderer Fixkosten und hilfreichen Leerzustand anzeigen (`a490d75`).
- [ ] Summen und Darstellung auf iPhone überprüfen, insbesondere bei leeren und umfangreichen Listen.
- [ ] Abos mit Unterkategorien, Zahlungsintervallen, Laufzeiten und Kündigungsfristen ausbauen.
- [ ] Privatsphäre und gemeinsame Haushaltsbuchungen durchgehend eindeutig abbilden.
- [ ] Bestehende Buchungen nachvollziehbar korrigierbar machen, ohne Buchungshistorie zu verlieren.
- [ ] Erst nach geprüfter Sicherung und Sicherheit echte Bankdaten verwenden.

## Fortschritt 2026-11-16 – Startfähigkeit und klare Datenbereiche

- [x] JSX-Fehler in der Abo-Liste reparieren (`9ebe61f`).
- [x] Lokales Buchungsjournal ausdrücklich als nicht automatisch geteilt kennzeichnen (`84f6a00`).
- [ ] App auf Windows tatsächlich über Expo starten und iPhone-Oberfläche prüfen.
- [ ] Datenschutzgrenzen und Authentifizierung für gemeinsame Synchronisierung durch Tests belegen.
- [ ] Bearbeitung und Korrektur vorhandener Buchungen mit sauberer Historie entwickeln.
- [ ] Abos, Fixkosten und Kategorien weiter verständlich und individuell ausbauen.

## Browser-Test ohne Expo (2026-11-16)

- [x] Eigenständige responsive Vorschau unter `docs/browser-test/index.html` mit Demo-Werten und Bearbeiten-Funktionen erstellen (`5494541`, `511d8b5`).
- [ ] Bereitstellung klären: privates GitHub-Repository nicht ohne Erlaubnis öffentlich machen. Nur Demo ohne echte Finanzdaten veröffentlichen, wenn Nutzer zustimmt.
- [ ] Tatsächliche Browser- und iPhone-Funktionstests durchführen, Fehler beheben und erst dann einen funktionierenden Link nennen.
- [ ] Vorschau nicht mit produktiver iPhone-App verwechseln; lokale Speicherung, Datenschutz und private/gemeinsame Synchronisierung separat fertigstellen.

## Verbindliche Produktentscheidung 2026-11-16

- [x] Produkt ausdrücklich als **Haushaltsplanung ohne Überweisungen, Zahlungsaufträge oder Bankzugriff** definieren (`ad8fd13`).
- [x] Browser-Vorschau sprachlich auf Planung und freiwillige manuelle Konten ausrichten (`093ab98`).
- [ ] Private Einnahmen/Ausgaben pro Person technisch strikt trennen; gemeinsame Einnahmen/Ausgaben nur nach ausdrücklicher Wahl teilen.
- [ ] Zwei persönliche Testzugänge und einen gemeinsamen Haushalt mit sicherer Einladung, nachvollziehbaren Änderungen und Berechtigungstests fertigstellen.
- [ ] Browser-Vorschau erst nach Entscheidung zur privaten oder öffentlichen Demo-Bereitstellung hosten; keinen ungeprüften Link versprechen.
- [ ] Historische interne Kontoumbuchungsoberfläche hinsichtlich Produktfokus prüfen und gegebenenfalls ausblenden; **keine** echte Banküberweisung implementieren.
- [ ] Datenschutz, Backup, Sicherheit und reale iPhone-Tests vor echten Finanzdaten abschließen.

## Fortschritt 2026-11-16 – schlanke, sinnvolle Kategorien

- [x] 16 verständliche Standardkategorien für neue native Datenbanken und neue Browser-Vorschauen festlegen (`b5704f0`, `ccb53d4`).
- [x] `Sonstiges` und `Tabak & Zigaretten` nicht als neue Standardkategorien anbieten.
- [x] Bestehende Kategorien und Buchungsreferenzen unangetastet lassen; keine destruktive Migration.
- [ ] Bestehende Kategorien auf Wunsch verlustfrei zusammenführen; keine automatische Löschung historischer Zuordnungen.
- [ ] Nützliche Unterkategorien nur bei Bedarf anzeigen (z. B. Wohnen: Miete, Strom; Abonnements: Streaming, Software).
- [ ] Einnahmenarten getrennt von Ausgabenkategorien modellieren; Rücklagen als Planung statt automatisch als Ausgabe behandeln.
- [ ] Kategorien, Abos und Privatsphäre auf echten iPhones mit Testdaten überprüfen.

## Fortschritt 2026-11-16 – Einnahmenarten trennen

- [x] Acht konkrete Einnahmenkategorien in der Browser-Vorschau bereitstellen (`e83a187`).
- [x] Kategorien beim Wechsel Einnahme/Ausgabe anpassen und beim Speichern auf die Buchungsart prüfen.
- [ ] Native Expo-App um eigene Einnahmenkategorien mit verlustfreier SQLite-Migration ergänzen.
- [ ] Überträge zwischen privaten und gemeinsamen Planungsbereichen separat erfassen, ohne Einnahmen doppelt zu zählen.
- [ ] Browser-Vorschau auf Mobilgeräten testen; kein Hosting ohne vorherige Freigabe.
- [ ] Zwei-Personen-Zugriffsregeln und Synchronisierung für ausdrücklich gemeinsame Einnahmen und Ausgaben testen.

## Fortschritt 2026-11-16 – Zwei Testzugänge und iPhone-Verteilung

- [x] iOS-Simulator-Buildprofil ohne Apple-Signatur in `mobile/eas.json` ergänzen (`30e012d`).
- [x] Zwei-Testkonten-Pilot, Berechtigungsprüfungen und iPhone-Freigabestufen dokumentieren (`75dab24`).
- [ ] Vorhandene Backend-Tests erneut ausführen und Ergebnisse festhalten.
- [ ] Native iPhone-Oberfläche an geschützte Zwei-Personen-Test-API anbinden und Berechtigungen Ende-zu-Ende testen.
- [ ] Zwei echte Testidentitäten erst nach sicherer Bereitstellung und privater Einrichtung anlegen.
- [ ] HTTPS, sichere Secrets, Backup/Restore und Datenschutzfreigabe vor externem Pilotbetrieb sicherstellen.
- [ ] EAS-Simulator-Build ausführen und iPhone-UI prüfen; Simulator ist kein physisches iPhone.
- [ ] Bei vorhandener bezahlter Apple-Developer-Mitgliedschaft signierten Build erzeugen und zwei TestFlight-Einladungen versenden; ohne Mitgliedschaft Expo-Go-Lokaltest.

## Fortschritt 2026-11-16 – TestFlight statt APK

- [x] Eigenes `iphone-test`-Profil für signierten iOS-TestFlight-Build ergänzen (`d2dab33`).
- [x] Windows-Anleitung für EAS-Build, TestFlight-Einreichung und zwei Tester dokumentieren (`bfccd5f`).
- [ ] EAS-Projekt und eindeutige iOS Bundle-ID mit dem eigenen Apple-/Expo-Konto einrichten.
- [ ] Nach Freigabe durch Apple signierten iOS-Build erzeugen, bei TestFlight einreichen und zwei Tester einladen.
- [ ] TestFlight-App auf beiden echten iPhones installieren und manuelle Testfälle protokollieren.
- [ ] Sichere Zwei-Personen-Synchronisierung mit separaten privaten Daten vor produktiver Nutzung integrieren und prüfen.

## 2026-11-16 – kostenloser iPhone-PWA-Pfad (statt kostenpflichtigem TestFlight)

- [x] Bestehende Browser-Demo mit PWA-Manifest, eigenem Icon, iPhone-Metadaten und statischem Offline-Cache ausstatten (`f86a47d`, `ead9797`, `a8a4bfb`, `37d2765`).
- [ ] Sichere HTTPS-Bereitstellung einer **getrennten Demo** festlegen; privates GitHub-Repository nicht öffentlich machen.
- [ ] PWA auf beiden iPhones über Safari → Teilen → Zum Home-Bildschirm installieren und Offline-Verhalten prüfen.
- [ ] PNG-Icons für iOS-Home-Screen ergänzen und auf Geräten testen.
- [ ] Zwei getrennte Konten und einen geteilten Haushalt mit authentifiziertem Backend integrieren; private Daten strikt abgrenzen.
- [ ] HTTPS, sichere Secrets, Berechtigungstests, Backups und Datenschutzprüfung vor echten Haushaltsdaten abschließen.
- [ ] Keine Bankanbindung, Überweisungen oder Zahlungsinitiation.

## Aktualisierung 2026-11-16 – verbindlicher Fertigstellungsprozess

- [x] Zentrales Architektur-, Sicherheits- und Abnahmedokument `docs/PROJEKT-FERTIGSTELLUNG.md` erstellt (`0583d17`).
- [x] Automatischen CI-Workflow für Backend-Integrationstests und PWA-Shell-Checks eingerichtet (`66491ff`, `860a67d`).
- [ ] Tatsächlichen CI-Lauf prüfen, eventuelle Fehler korrigieren.
- [ ] API-Verträge und Datenmodell zwischen PWA, Expo und Backend vereinheitlichen.
- [ ] Sichere Zwei-Konten-Anmeldung und gemeinsame Haushaltssynchronisierung in PWA integrieren.
- [ ] Berechtigungen, Backup/Export, Konfliktregeln und Offline-Verhalten testen.
- [ ] Separates HTTPS-Hosting nur nach Freigabe einrichten; privates GitHub-Repository privat lassen.
- [ ] Auf zwei echten iPhones installieren und Privatsphäre-/Funktionsmatrix abnehmen.
- [ ] Später nativen iPhone-Build und App-Store-Prozess vorbereiten.
- [x] Dokumentationsregel festgelegt: **jede Aktualisierung erhält Übergabe und Entwicklungsplan**.

## Aktualisierung 2026-11-16 – lokale Demodaten sichern

- [x] Expliziten JSON-Export für lokale PWA-Demodaten mit Warnung vor unverschlüsselter Datei ergänzt (`d05efaa`).
- [x] PWA-Shell-Prüfungen um Exportfunktion und Datenschutzwarnung erweitert (`186c336`).
- [ ] CI-Ergebnisse der neuen Tests prüfen und iPhone-Safari-Dateiexport manuell abnehmen.
- [ ] Datenimport mit Versionierung, Schema-Validierung und Datenschutzregeln entwickeln; aktuell bewusst nicht verfügbar.
- [ ] Zwei echte Testidentitäten, HTTPS-Synchronisierung und getrennte private Bereiche sicher integrieren.
- [ ] Kostenlose HTTPS-Demobereitstellung erst nach ausdrücklicher Freigabe und ohne Veröffentlichung des privaten Repositories.

## 2026-11-17 – PWA-Reset und Zwei-Personen-API-Vertrag

- [x] API-Vertrag für Pilot-Registrierung, Anmeldung, Einladungen und private/gemeinsame Buchungen dokumentiert (`ac5e7f7`).
- [x] PWA-Start-/Sicherheitshinweise ergänzt (`d8e206b`).
- [x] Lokalen Demo-Reset mit Bestätigung umgesetzt (`4aeca8b`).
- [x] Statischen PWA-Check für Reset ergänzt (`cf09689`).
- [ ] CI-Lauf prüfen; Funktion auf iPhone in Safari testen.
- [ ] Sicheren Login in PWA implementieren und mit Backend-Integrationstests prüfen.
- [ ] Zwei getrennte Testkonten und gemeinsamen Haushalt real synchronisieren.
- [ ] HTTPS-Hosting, Backup, Datenschutz, Berechtigungsprüfungen und iPhone-Installation abnehmen.

## 2026-11-17 – Browser-Origin-Schutz und Testfälle

- [x] Strikt konfigurierbare `PILOT_WEB_ORIGIN`-Freigabe für Browser-Anfragen implementiert (`4a1e33d`).
- [x] CORS-/Preflight-Integrationstests ergänzt und in Backend-Testskript eingebunden (`c4c9c5d`, `0da7771`).
- [x] Einrichtung und Sicherheitsgrenzen dokumentiert (`9ea333c`).
- [ ] Tatsächlichen CI-Lauf prüfen und Fehler beheben.
- [ ] PWA-Login und Session-Verwaltung implementieren, ohne Token dauerhaft in LocalStorage zu speichern.
- [ ] Zwei Pilotkonten und gemeinsamen Haushalt sicher anbinden und Zugriffsrechte auf zwei iPhones testen.
- [ ] HTTPS-Hosting, Backup/Restore und Sicherheitsfreigabe vor echten Daten umsetzen.

## 2026-11-17 – Browser-Pilotlogin und gezielter Offline-Cache

- [x] Getrennte Pilot-Anmeldeseite für HTTPS-Backend mit Haushaltsliste, Einladungsposteingang, Annahme und Logout angelegt (`409e28f`).
- [x] Pilotseite von der lokalen Demo aus verlinkt (`a8784cd`).
- [x] Statische Prüfungen für Login-Endpunkte und Token nur im Arbeitsspeicher ergänzt (`c0721da`).
- [x] Service Worker auf explizite statische Dateien eingeschränkt (`67371a9`).
- [ ] CI- und Browser-End-to-End-Tests ausführen und Ergebnisse prüfen.
- [ ] Pilot-Login und Einladungen an sicherem HTTPS-Backend mit zwei Konten real testen.
- [ ] Sichere Session-Erneuerung, Netzwerkfehler und Logout-Widerruf prüfen.
- [ ] Gemeinsame Buchungen und getrennte private Buchungen über API integrieren.
- [ ] Zwei iPhones und PWA-Hosting nur mit fiktiven Testdaten abnehmen.

## 2026-11-17 – Pilot-Haushalt und Einladungen

- [x] UI zum Erstellen eines gemeinsamen Testhaushalts integriert (`c6c284e`).
- [x] UI für Einladung des zweiten freigegebenen Kontos in verwaltbaren Haushalten ergänzt (`c6c284e`).
- [x] Statische PWA-Prüfungen um Haushalts- und Einladungsformulare erweitert (`8461a93`).
- [ ] CI- und End-to-End-Tests tatsächlich ausführen; zwei Konten auf getrennten Geräten testen.
- [ ] Persönliche und gemeinsame Buchungen sicher per API anzeigen/erfassen; private Daten strikt trennen.
- [ ] Sichere HTTPS-Bereitstellung, Datenschutzprüfung, Backup und iPhone-Installation vorbereiten.

## 2026-11-17 – getrennte Buchungsansichten im Browser-Pilot

- [x] Nur-Lesen-Ansicht für private Buchungen der angemeldeten Person ergänzt (`0f7842e`).
- [x] Haushaltsauswahl und gemeinsame Buchungsansicht mit Kennzeichnung verborgener privater Details ergänzt (`0f7842e`).
- [x] Statische PWA-Prüfungen um getrennte Ansichten erweitert (`d6cc541`).
- [ ] CI tatsächlich prüfen und Datenschutz-End-to-End-Test mit zwei Konten durchführen.
- [ ] Sichere Buchungserfassung mit expliziter Freigabe, serverseitiger Validierung und Idempotenz ergänzen.
- [ ] HTTPS-Pilotserver, Backup und zwei iPhones vor Nutzung mit realen Daten abnehmen.

## 2026-11-17 – Private/gemeinsame Testbuchungen schreiben

- [x] Testbuchungsformular mit expliziter Sichtbarkeit und privater Voreinstellung ergänzt (`fcf20cb`).
- [x] Cent-Konvertierung, Datumsprüfung und Request-ID zur Wiederholungsabsicherung ergänzt (`fcf20cb`).
- [x] Statische PWA-Prüfungen für Sichtbarkeit und Idempotenz ergänzt (`8d4780a`).
- [ ] Tatsächlichen CI-Lauf, Browser-Integration und Rechte auf zwei Konten prüfen.
- [ ] Sichere Bearbeiten-/Löschen-Abläufe mit Versionskonflikten entwickeln.
- [ ] HTTPS-Backend, Backup/Restore und Datenschutz auf zwei iPhones abnehmen; bis dahin nur erfundene Daten.

## 2026-11-17 – Versionsgeprüftes Löschen

- [x] Löschfunktion für eigene private und eigene gemeinsame Testbuchungen mit Bestätigung ergänzt (`561581e`).
- [x] `expected_version` und stabile `request_id` für Löschversuche integriert (`561581e`).
- [x] Statische Prüfungen für Berechtigungsanzeige und Löschanfragen ergänzt (`77adef1`).
- [ ] Tatsächliche CI-Ausführung und End-to-End-Löschtests mit zwei Identitäten verifizieren.
- [ ] Bearbeiten von Buchungen mit Versionskonflikt-Behandlung umsetzen.
- [ ] HTTPS-Backend, sichere Sessions, Backup und Zwei-iPhone-Abnahme vor echten Daten abschließen.

## 2026-11-17 – Versionsgeprüftes Bearbeiten

- [x] Bearbeiten-Formulare für eigene private und eigene gemeinsame Testbuchungen implementiert (`2e652aa`).
- [x] `PATCH` mit `expected_version` und UUID-`request_id` für Wiederholungsversuche integriert (`2e652aa`).
- [x] Statische PWA-Prüfungen um Bearbeiten und Versionskontrolle erweitert (`d4ef787`).
- [ ] CI-Ausführung, Browser-End-to-End-Tests und Zwei-Personen-Konflikttests tatsächlich durchführen.
- [ ] Berechtigungen, Logout, Session-Ablauf und Netzwerkfehler absichern.
- [ ] HTTPS-Pilot, Backup und iPhone-Installation vor echten Daten abnehmen.

## 2026-11-17 – Datenschutz- und Konfliktregressionen

- [x] Backend-Integrationstest um fremde private Bearbeitungs-/Löschversuche erweitert (`8af1da8`).
- [x] Versionskonflikte und idempotente Wiederholungen für private und gemeinsame Buchungen im Test abgedeckt (`8af1da8`).
- [ ] Testlauf mit Node 22 tatsächlich ausführen, CI-Ausgabe prüfen und eventuelle Fehler beheben.
- [ ] Zwei-Personen-Browser- und iPhone-End-to-End-Tests gegen geschlossenes HTTPS-Backend durchführen.
- [ ] Sicherheits- und Backupprüfung vor Nutzung mit echten Daten abschließen.

## 2026-11-17 – Datenschutz nach Änderungen

- [x] Regressionstest für maskierte private Metadaten nach Änderung einer `private_shared_funds`-Buchung ergänzt (`050360c`).
- [x] CI-Statusabfrage für `8af1da8` versucht; keine bestätigten Runs oder Statusmeldungen abrufbar.
- [ ] Node-22-Testlauf und GitHub-Actions-Push-Workflow erfolgreich nachweisen; Fehler beheben.
- [ ] Zwei-Personen-Tests im Browser und auf iPhones durchführen; HTTPS und Backup prüfen.

## 2026-11-17 – CI-Zuverlässigkeit und Dokumentation

- [x] CI-Pfadfilter für `scripts/check-pwa.cjs` bei Push und Pull Request ergänzt (`73241ec`).
- [x] Backend-README an tatsächlich vorhandene Versions-/Löschendpunkte angepasst (`f544325`).
- [ ] Erfolgreichen GitHub-Actions-Lauf für Backend und PWA nachweisen; mögliche Fehler beheben.
- [ ] Zwei-Konten-End-to-End-Tests, HTTPS-Proxy, Backup/Restore und iPhone-Abnahme durchführen.

## 2026-11-17 – Sitzungsablauf und Browser-Navigation

- [x] HTTP-401-Behandlung mit lokaler Sitzungsbereinigung ergänzt (`9558309`).
- [x] Flüchtige Sitzung und vorgemerkte Schreibaktionen bei `pagehide` und bfcache-Wiederherstellung bereinigt (`9558309`).
- [x] Statische Prüfungen für diese Fälle ergänzt (`cef2723`).
- [ ] Tatsächlichen Node-22-/GitHub-Actions-Testlauf erfolgreich nachweisen.
- [ ] Zwei-Personen-Tests und HTTPS-/Backup-/iPhone-Abnahme durchführen; keine echten Finanzdaten bis dahin.

## 2026-11-17 – Schreibbestätigung und Aktualisierungsfehler

- [x] Erfolg von POST/PATCH/Lösch-POST unabhängig vom anschließenden Listen-Refresh behandeln (`1239cdd`).
- [x] Statische Prüfungen für drei getrennte Erfolgs-/Refresh-Fehlermeldungen ergänzt (`ea43478`).
- [ ] Fehlerfälle bei langsamer/unterbrochener Verbindung automatisiert und im Browser testen.
- [ ] GitHub Actions/Node-22-Testlauf erfolgreich nachweisen und Zwei-Konten-HTTPS-Pilot prüfen.

## 2026-11-17 – Idempotenz bei verlorenen Antworten

- [x] Integrationstest für wiederholtes Erstellen nach verlorener Antwort ohne Doppelbuchung ergänzt (`33a3e0a`).
- [x] Tests für Payload-Konflikt bei gleichem Schlüssel, getrennte Schlüsselbereiche pro Konto, einmalige Versionssteigerung bei wiederholtem PATCH und wiederholtes Löschen ergänzt.
- [ ] Testlauf unter Node 22 und CI-Auswertung tatsächlich nachweisen.
- [ ] Browser- und Zwei-Geräte-Netzwerkfehlertests mit fiktiven Daten durchführen.

## 2026-11-17 – Browser-Vorschau

- [x] Anleitung zum sofortigen lokalen Browser-Anschauen der bestehenden Demo ergänzt (`7610c34`).
- [ ] Node-22-/PWA-Tests und CI-Lauf tatsächlich erfolgreich nachweisen.
- [ ] Nach ausdrücklicher Freigabe separate statische HTTPS-Demo für iPhone-Browser/Zum-Home-Bildschirm vorbereiten; Repository privat lassen.
- [ ] Zwei-Konten-Synchronisierung erst nach Backend-Sicherheits-, Backup- und Gerätetests anbieten.

## 2026-11-17 – Getrennte öffentliche Browser-Demo

- [x] Eigenständige statische Demo-Dateien in `public-demo/` erstellt (Commits `b0ad1c7`, `4522a19`, `b987292`, `c7ea0a1`).
- [x] Geschlossene Pilot-Anmeldeseite aus öffentlicher Demo entfernt; statische Isolationsprüfungen ergänzt (`9318a92`).
- [ ] Render-Arbeitsbereich vom Nutzer bestätigen lassen; erst dann statische HTTPS-Demo veröffentlichen und URL prüfen.
- [ ] CI-/Browser-/iPhone-Tests nachweisen; ausschließlich fiktive Daten, keine Bank-API.

## 2026-11-17 – Render-Demo veröffentlicht (Deployment läuft)

- [x] Nutzerfreigabe für Render `My Workspace` erhalten.
- [x] Statische Site `haushaltsplaner-vorschau` angelegt, Publish Path `public-demo`, URL https://haushaltsplaner-vorschau.onrender.com .
- [ ] Deploy `dep-dbtpi9gn74is73efuedg` als `live` bestätigen und HTTPS-Demo im Browser verifizieren (zuletzt `build_in_progress`).
- [ ] iPhone-Safari/Home-Screen-PWA prüfen; Screenshots und Feedback aufnehmen.
- [ ] Backend-/PWA-Tests unter Node 22 nachweislich ausführen und Zwei-Konten-Sicherheit abnehmen.

- [x] Render-Deploy `dep-dbtpi9gn74is73efuedg` meldet `live` (2026-11-17T00:01:11Z); iPhone-Browserprüfung bleibt offen.

## 2026-11-17 – Browser-Demo wieder bedienbar machen

- [x] Syntaxfehler in öffentlicher und lokaler Demo korrigiert (`e765350`, `00a13ca`); Render meldete Fix-Deployment `live`.
- [x] Syntaxprüfung aller Inline-Skripte und Service Worker zu PWA-Check hinzugefügt (`62be6df`).
- [ ] Syntaxcheck tatsächlich unter Node 22 ausführen und CI-Ergebnis nachweisen.
- [ ] Nutzerseitige iPhone-Bedienung aller Tabs und Eingabeformulare bestätigen.

## 2026-11-17 – CI für öffentliche Browser-Demo wieder grün

- [x] Ungültigen Inline-Script-RegEx in `scripts/check-pwa.cjs` korrigiert (`795a21a`); Node-22-Syntaxfehler der Prüfung behoben.
- [x] `public-demo/**` als Push-/PR-Pfad für `Project quality checks` ergänzt (`454e920`).
- [x] README an tatsächlichen Render-Status angepasst: statische lokale Beispieldemo online, keine gemeinsame Synchronisierung (`24ac3ba`).
- [x] **Erfolgreiche GitHub Actions belegt:** Runs [43985322364](https://github.com/cstaudy/Haushaltsapp/actions/runs/43985322364) und [43985335177](https://github.com/cstaudy/Haushaltsapp/actions/runs/43985335177) beide `success` (Backend und statische PWA-Checks).
- [ ] Interaktive Browser-/iPhone-Safari-Abnahme der Demo (Navigation, Einträge, Bearbeitung, Reset, Export, Cache-Update) durchführen; CI-Syntaxprüfung allein ist kein End-to-End-Test.
- [ ] Backend-Pilot mit zwei streng getrennten Identitäten über geprüftes HTTPS, Berechtigungen, Synchronisierung und Backup/Restore abnehmen; keine echten Finanzdaten vor Freigabe.

## 2026-11-17 – Bedienung vereinfachen und Dokumenterfassung vorbereiten

- [x] Öffentliche Demo: untere Navigation auf Start, Finanzen und Mehr reduzieren; Konten, Fixkosten, Kategorien als Unterbereiche erhalten (`dc60e3c`).
- [x] Schnellaktionen für neue Buchung und Belegerfassung, Bild-/PDF-Auswahl, Textimport, Vorschlag und manuell bestätigte Buchung ergänzen.
- [x] Lokale TextDetector-Erkennung bei Browser-Unterstützung nutzen, ohne Bilder hochzuladen.
- [ ] Robuste OCR für iPhone-Safari und PDFs mit überprüftem Datenschutzkonzept implementieren; aktuell kein verlässliches automatisches Auslesen dieser Dateien.
- [ ] Doppelte Buchungen verhindern, Vorschläge anhand echter (nur mit Freigabe verwendeter) Testbelege validieren, Kamera- und Dateiauswahl auf iPhone testen.
- [ ] Synchronisierte Zwei-Personen-App weiterhin getrennt und sicher entwickeln; öffentliche Demo nur mit fiktiven Daten verwenden.

## 2026-11-17 – Selbstbestimmte Bedienung als Leitlinie

- [x] Freiwillige Modi Manuell, Unterstützt (Standard), Automatisch vorbereiten in der öffentlichen Demo auswählbar; jederzeit änderbar (`7fa4c7b`).
- [x] Warnung vor möglicherweise doppelt erfassten Belegen mit gleichem Namen, Betrag und Typ; Übernahme weiterhin explizit.
- [ ] Vollautomatische Belegerkennung auf iPhone/PDF datenschutzgerecht entwickeln; Moduswahl ist derzeit keine vollautomatische Verarbeitung.
- [ ] Verlässliche Dublettenprüfung mit Datum, Händler und Belegidentität statt nur Namen/Betrag; Fehlalarme testen.
- [ ] Freiwilligkeit, Bearbeitbarkeit, private Sichtbarkeit, keine Druckmechaniken und keine automatische Datenweitergabe als verbindliche Produktkriterien prüfen.

## 2026-11-17 – Belegvorschläge bearbeitbar machen

- [x] Vorschläge vor dem Speichern für Beschreibung, Betrag, Datum, Kategorie und private/gemeinsame Kennzeichnung bearbeiten (`e62e7b5`).
- [x] Einfache Datumsableitung aus Belegtext und Datum als weiteres Merkmal bei Dublettenwarnung.
- [ ] Datumserkennung robust validieren (unmögliche Kalendertage, verschiedene Formate); OCR und PDF-Import iPhone-tauglich machen.
- [ ] Echte iPhone-Interaktion und Bestätigungsschritte testen; bis dahin nur fiktive Daten.

## 2026-11-17 – Stabilisierung Belegimport

- [x] Veraltete PWA-Assertion für Dublettenhinweis korrigiert (`ffcbbb4`); vorherige PWA-CI-Läufe fehlgeschlagen.
- [x] Belegdatum gegen echte Kalendertage prüfen und ungültige Datumsangaben ohne Ausnahme ignorieren (`1833996`, `5f0ef36`).
- [ ] Aktuelle CI-Läufe prüfen und Browser-/iPhone-Test der bearbeitbaren Belegvorschläge durchführen.
- [ ] PDF- und Kamera-OCR verlässlich und datenschutzkonform integrieren; aktuell Browser-abhängig oder manuelle Texteinfügung.

## 2026-11-17 – Kamera-Zugang verbessern

- [x] Separate Kamera-Aktion in öffentlicher Demo mit `capture=environment`, Dateiimport weiterhin verfügbar (`b2fa80e`).
- [x] Bei vorhandener Browser-TextDetector-API Vorschlag nach Bilderkennung direkt vorbereiten; keine automatische Speicherung.
- [x] Statische PWA-Assertions für Kamera-Aktion und OCR-Vorschlag ergänzt (`e9d568e`).
- [ ] Kamera und Dateiauswahl auf iPhone Safari wirklich testen; Browser-Unterstützung von TextDetector ist begrenzt.
- [ ] Plattformübergreifende lokale OCR bzw. datenschutzgeprüfte Alternative für Bilder und PDFs entwickeln.

## 2026-11-17 – Kamera-UI reparieren

- [x] Fehlenden Kamera-Button im Belegpanel nach fehlgeschlagenem PWA-Test ergänzen (`9b321a1`).
- [x] Kamera-spezifische Dateiauswahl nach Auswahl zurücksetzen (`6bcc669`).
- [ ] CI für aktuellen Stand bestätigen und Kamera/Datei-Auswahl auf echtem iPhone testen.
- [ ] Zuverlässige lokale OCR für Safari und PDF-Erkennung unabhängig von TextDetector umsetzen.

## 2026-11-17 – Weniger UI-Druck bei Belegerfassung

- [x] Belegformular auf Start und Finanzen standardmäßig verbergen; nur auf bewusste Aktion öffnen (`d70920a`).
- [x] Formular explizit schließen können; PWA-Assertions ergänzt (`e5a303b`).
- [ ] Auf echtem iPhone prüfen, ob die Erfassung ohne Verwirrung auffindbar und schließbar ist.
- [ ] Zuverlässige iPhone-/PDF-OCR statt nur browserabhängigem TextDetector entwickeln.

## 2026-11-17 – Bessere Betragserkennung

- [x] Gesamtbeträge im lokalen Belegtext höher priorisieren als Steuer-, Rückgeld- und Zahlungszeilen (`051ab7f`).
- [x] Statische Assertions für die Priorisierung ergänzen (`1a70e15`).
- [ ] Parser mit vielfältigen fiktiven Belegen als echte Verhaltenstests abdecken, insbesondere Mehrfachbeträge und fehlende Summen.
- [ ] OCR für Fotos und PDFs auf iPhone zuverlässig und datenschutzgerecht implementieren.

## 2026-11-17 – Verhaltenstests für Belegparser

- [x] Sieben fiktive Belegfälle gegen die echte Parser-Funktion aus der öffentlichen Demo testen (`1c28ffe`).
- [x] Gesamtbetrag, Steuer/Rückgeld, gültiges und ungültiges Datum, Schaltjahr, leere/ungeeignete Belege sowie private Voreinstellung prüfen.
- [ ] CI-Ergebnis bestätigen und weitere realistische fiktive Kassenbon-Layouts testen.
- [ ] Foto-/PDF-OCR auf iPhone und vollständigen Belegworkflow am Gerät testen.

## 2026-11-17 – Unsicherheit sichtbar machen

- [x] Bei fehlender eindeutiger Summenzeile oder konkurrierenden Summen Warnung im Prüf-Formular anzeigen (`3c0781e`).
- [x] Drei zusätzliche Verhaltenstests für unsichere und eindeutige Beträge ergänzen (`a20d8b6`).
- [ ] Warnlogik anhand weiterer fiktiver Belegformate prüfen und Fehlalarme minimieren.
- [ ] Zuverlässige OCR für iPhone-Fotos und PDF-Dokumente entwickeln; derzeit nur heuristische Textauswertung.

## 2026-11-17 – Stabilität beim Belegimport

- [x] Veraltete asynchrone TextDetector-Ergebnisse bei Schließen/neuer Erkennung verwerfen (`d59ece3`).
- [x] Bitmap-Ressourcen sicher schließen und Status nach Render erhalten.
- [x] Belegdatum vor Speicherung auf echte Kalendertage prüfen; statische und Datums-Regressionstests (`67ad00a`).
- [ ] Echte iPhone-Tests für Kamera, Wechsel zwischen Belegen und Abbruch.
- [ ] Lokale iPhone-/PDF-OCR implementieren und gesondert auf Datenschutz und Offlineverhalten prüfen.

## 2026-11-17 – Dateiwechsel bei Belegen absichern

- [x] Alten ungespeicherten Belegvorschlag bei neuer Dateiauswahl entfernen (`a0edf7f`).
- [x] Leere Dateien und Dateien über 12 MiB vor Erkennung abweisen und verständlich erklären.
- [x] Statische Prüfungen für Zurücksetzen und Größenlimit ergänzen (`3bd4845`).
- [ ] Bei echten iPhone-Gerätetests Dateiwechsel, große Fotos und Abbruch prüfen.
- [ ] Zuverlässige lokale Foto-/PDF-OCR implementieren; TextDetector bleibt nur ein optionaler Browserpfad.

## 2026-11-17 – Kamera und PDF-Auswahl getrennt

- [x] Eigene Kamera-Dateieingabe ergänzen, regulären Bild-/PDF-Dateidialog unverändert lassen (`370c441`).
- [x] Statische PWA-Prüfungen auf die neue Eingabestruktur umstellen (`b861319`).
- [ ] CI des aktuellen Standes bestätigen und Kamera-Abbruch/PDF-Auswahl auf echtem iPhone prüfen.
- [ ] Datenschutzgerechte, zuverlässige OCR für iPhone-Fotos und PDFs implementieren.

## 2026-11-17 – Sichere Demo ohne eigene Belege

- [x] „Mit Beispielbeleg testen“ in der Belegerfassung ergänzen (`77d2a90`).
- [x] Vorhandene Parser- und Prüf-Formularlogik mit fest eingebauten fiktiven Daten nutzbar machen.
- [x] Statische Prüfung des Test-Einstiegs ergänzen (`b3ad74f`).
- [ ] Beispielablauf auf einem echten iPhone prüfen.
- [ ] Foto-/PDF-OCR unabhängig von browserabhängigem TextDetector entwickeln.

## 2026-11-17 – Geldbeträge in Belegtexten

- [x] Beträge mit Punkt-/Leerzeichen-Tausendergruppierung erkennen (`7b61686`).
- [x] Alleinstehende Datumszeilen aus Betragserkennung ausschließen.
- [x] Drei Verhaltenstests für beide Betragsformate und Datumszeile ergänzen (`3106a36`).
- [ ] Weitere internationale Schreibweisen und OCR-Fehlerbilder mit fiktiven Belegen testen.
- [ ] Zuverlässige lokale OCR für iPhone-Fotos und PDFs entwickeln und am Gerät prüfen.

## 2026-11-17 – Zweizeilige Belegbeträge

- [x] Summenüberschriften unmittelbar vor einer Betragszeile berücksichtigen (`3e296d5`).
- [x] Zweizeilige Steuer-/Bargeld-/Zahlungsangaben von Gesamtbeträgen abgrenzen.
- [x] Drei fiktive Verhaltenstests ergänzen (`f4bd923`).
- [ ] OCR-bedingte Zeilenumbrüche mit weiteren synthetischen Belegen prüfen.
- [ ] Foto-/PDF-OCR für iPhone lokal und datenschutzgerecht entwickeln und am Gerät testen.

## 2026-11-17 – OCR-Abbruch bei Navigation

- [x] Laufende Erkennung bei Tab-, Bereichs- und Wechsel zur manuellen Bearbeitung ungültig machen (`c0695ce`).
- [x] Nach dem Laden eines Bitmaps vor dem eigentlichen Erkennen nochmals auf veraltete Anfragen prüfen.
- [x] Fehlendes `createImageBitmap` abfangen und Test-Assertions ergänzen (`5782690`).
- [ ] Kamera-/Navigationswechsel und Abbruch auf einem echten iPhone testen.
- [ ] Verlässliche lokale Foto-/PDF-OCR entwickeln und Datenschutz-/Offlineverhalten prüfen.

## 2026-11-17 – Belegvorschlag an Quelltext binden

- [x] Bei Änderungen am Belegtext den bisherigen Buchungsvorschlag verwerfen (`3e00052`).
- [x] Laufende asynchrone Erkennung bei Textänderungen ungültig machen und erneute Auswertung verlangen.
- [x] PWA-Assertions für den Ablauf ergänzen (`f46d756`).
- [ ] Browser- und iPhone-Test für Textänderung während laufender Erkennung.
- [ ] Zuverlässige lokale Foto-/PDF-OCR entwickeln und am Gerät prüfen.

## 2026-11-17 – Datumsangaben im Belegtext

- [x] Datumsangaben auch innerhalb einer Zeile vor der Geldbetragsuche maskieren (`5d85c42`).
- [x] Drei fiktive Tests für Datum ohne Betrag, Datum plus Summe und Datum plus Einzelpreis (`153096f`).
- [ ] Weitere Belegformate und OCR-Zeilenfehler anhand fiktiver Daten prüfen.
- [ ] Lokale iPhone-Foto- und PDF-OCR entwickeln und am Gerät testen.

## 2026-11-17 – Rechnungsbezeichnungen

- [x] `Rechnungsbetrag`, `Fälliger Betrag` und `Zu bezahlen` bei der Summensuche berücksichtigen (`f6a004f`).
- [x] Drei fiktive Regressionstests für Rechnungsformate ergänzen (`badfc39`).
- [ ] Weitere Rechnungslayouts und OCR-Fehlerbilder mit fiktiven Testdaten prüfen.
- [ ] Lokale Foto-/PDF-OCR und iPhone-Gerätetests realisieren.

## 2026-11-17 – Mehrdeutige Summenzeilen

- [x] Abweichende Beträge auf derselben Summenzeile als Unsicherheit markieren (`f09390a`).
- [x] Zwei fiktive Regressionstests für konkurrierende und identische Beträge (`37719f7`).
- [ ] Warnhinweis und Korrekturablauf auf einem echten iPhone prüfen.
- [ ] Lokale Foto-/PDF-OCR realisieren und am Gerät testen.

## 2026-11-17 – Numerische Teiltreffer vermeiden

- [x] Betragstreffer innerhalb längerer Zahlentokens verwerfen (`a5c1f29`).
- [x] Drei fiktive Tests für überlange Zahlen, Kennungen und Betragsgrenze ergänzen (`d3a8eaf`).
- [ ] Weitere OCR-typische Zahlenfehler und mehrdeutige Beträge prüfen.
- [ ] Lokale Foto-/PDF-OCR auf iPhone entwickeln und am Gerät testen.

## 2026-11-17 – Verständliche Unsicherheitsgründe

- [x] Unsicherheit im Belegparser mit konkretem Grund erklären (`7e20e3e`).
- [x] Grund im Prüf-Formular sicher ausgeben und in bestehenden fiktiven Tests prüfen (`11f69df`).
- [ ] Darstellung und Verständlichkeit auf einem echten iPhone prüfen.
- [ ] Verlässliche lokale OCR für Fotos und PDFs entwickeln und am Gerät testen.

## Verbindlich: iPhone und Android gleichwertig unterstützen (2026-11-17)

- [x] Plattformneutraler Ansatz: gemeinsame Web-/PWA-Codebasis; kein exklusives iPhone- oder Android-Feature als Voraussetzung.
- [ ] Funktionsmatrix iOS Safari/PWA und Android Chrome/PWA für Navigation, Eingaben, Kamera, Dateiimport, Belegprüfung, PDF, Offline, Speicher und Berechtigungen pflegen.
- [ ] Kamera und lokale OCR mit tragfähigem Fallback für beide Plattformen implementieren; `TextDetector` ist optional, nicht Voraussetzung.
- [ ] Mit realen Geräten auf beiden Systemen testen, inklusive Fehlerfällen, Datenschutz und Barrierefreiheit; CI ersetzt dies nicht.
- [ ] Erst nach gleichwertigen Tests und Sicherheitsprüfung für reale Finanzdaten freigeben.
- [x] Warnungsgründe für reine Einzelpreise präzisiert (`87c97a7`).

## 2026-11-17 – iOS/Android-Dateiimport

- [x] Leeren MIME-Typ mobiler Dateiauswahl mit Endungs-Fallback behandeln (`3b2d7f2`).
- [x] Erneute Auswahl derselben Datei ermöglichen und statisch prüfen (`7c03e04`).
- [ ] Dateiimport auf realem iPhone (Safari/PWA) und Android (Chrome/PWA) mit JPEG, PNG, HEIC und PDF testen.
- [ ] Bildformat-Decodierung und lokale OCR unabhängig vom Browser prüfen; Dateiendung allein garantiert keine Lesbarkeit.

## 2026-11-17 – Plattformneutralere Bild-Decodierung

- [x] Bei fehlendem `createImageBitmap` auf `Image` und lokale Objekt-URL zurückfallen (`c64190a`).
- [x] Temporäre Objekt-URL und Bildressourcen freigeben, veraltete Erkennung verwerfen; statische Prüfungen ergänzen (`67e1c2f`).
- [ ] Browserübergreifende lokale OCR ohne `TextDetector` implementieren.
- [ ] Auf echten iPhone- und Android-Geräten testen, inklusive HEIC, JPEG und PDF.

## 2026-11-17 – OCR-Verfügbarkeit ehrlich anzeigen

- [x] Im Belegdialog lokale `TextDetector`-Verfügbarkeit zur Laufzeit anzeigen (`9d1e1f0`).
- [x] Ohne OCR auf Texteingabe/Beispielbeleg verweisen und PDF-Grenzen erklären (`0c59896`).
- [ ] Eine gemeinsame lokale OCR-Engine für iOS Safari und Android Chrome bereitstellen.
- [ ] Fähigkeitsanzeige und Erkennungsablauf auf beiden realen Plattformen testen.

## 2026-11-17 – iOS-/Android-Abnahme verbindlich prüfbar

- [x] [Testmatrix für iPhone Safari/PWA und Android Chrome/PWA](PLATTFORMTESTS-IOS-ANDROID.md) mit Testschritten und offenen Ergebnissen erstellen (`8ca726e`).
- [x] Existenz und Kernthemen der Matrix in der PWA-CI absichern (`e021ac1`).
- [ ] Testmatrix auf realen iPhone- und Android-Geräten ausfüllen und Abweichungen beheben.
- [ ] Browserübergreifende lokale OCR ohne `TextDetector` implementieren und testen.

## 2026-11-17 – Belegbild ohne OCR nutzbar

- [x] Lokale Bildvorschau für ausgewählte Belegfotos als manuelle Alternative bei fehlender OCR (`df46c5d`).
- [x] Temporäre Bild-URLs beim Wechseln/Schließen freigeben und Regressionstests ergänzen (`824db6e`).
- [ ] Bildvorschau auf realen iPhones und Android-Geräten testen, einschließlich HEIC/HEIF und großer Bilder.
- [ ] Plattformübergreifende OCR-Engine unabhängig von `TextDetector` integrieren.

## 2026-11-17 – Bildvorschau beim Dateiwechsel bereinigen

- [x] Alte Belegbild-Vorschau beim erneuten Import oder Wechsel auf PDF/ungültige Datei entfernen (`85c6931`).
- [x] DOM-Bereinigung und eindeutige Vorschau-ID statisch prüfen (`fbab13c`).
- [ ] Mehrfachen Dateiwechsel und Kameraabbruch auf iPhone und Android testen.

## 2026-11-17 – Mobile Kamera- und Dateiauswahl

- [x] Abbruch der Dateiauswahl ohne Verlust des vorhandenen Belegs behandeln (`8e5b7b1`).
- [x] Nicht darstellbare Bilder verständlich erklären und JPEG/PNG als Alternative nennen (`8e5b7b1`).
- [x] Statische Regressionstests für Abbruch und Bildfehler ergänzen (`28ecb23`).
- [ ] Kameraabbruch und nicht unterstützte Bildformate auf echten iPhones und Android-Geräten prüfen.

## 2026-11-17 – Belegbild getrennt vom Text entfernen

- [x] Bildvorschau ohne Verlust des eingegebenen Belegtexts entfernen (`f61a4d2`).
- [x] Ausstehende OCR beim Entfernen ungültig machen und statische Prüfungen ergänzen (`4509bb4`).
- [ ] Bildentfernung während laufender Erkennung auf echten iOS- und Android-Geräten testen.

## 2026-11-17 – Bildformatfehler über UI-Updates hinweg anzeigen

- [x] Nicht darstellbare Belegfotos auch nach Neuzeichnen des Prüf-Formulars als Fehler kennzeichnen (`2b93eb1`).
- [x] Fehlerstatus beim Dateiwechsel zurücksetzen und statisch prüfen (`37a9fff`).
- [ ] Auf realen iPhones und Android-Geräten mit unterstützten/nicht unterstützten Formaten prüfen.

## 2026-11-17 – Bildfehler barriereärmer behandeln

- [x] Inline-Bildfehlerbehandlung entfernen und JavaScript-Listener vereinheitlichen (`44b3aa5`).
- [x] Bildformatwarnung in beiden Vorschaupfaden als Statusmeldung kennzeichnen (`44b3aa5`).
- [x] Statische Tests für diese Regeln ergänzen (`2e8c071`).
- [ ] Statusmeldungen mit VoiceOver auf iPhone und TalkBack auf Android prüfen.

## 2026-11-17 – Unterstützte Bildformate explizit begrenzen

- [x] Rasterbild-MIME-Typen auf JPEG, PNG, WebP, HEIC/HEIF, GIF und BMP begrenzen; SVG ablehnen (`420ad74`).
- [x] Statische Prüfungen für Allowlist und SVG-Ablehnung ergänzen (`aa50b3b`).
- [ ] Bilddatei-Inhalt bei Bedarf zusätzlich unabhängig von MIME und Endung validieren.
- [ ] HEIC/HEIF-Decodierung auf echten iPhones und Android-Geräten prüfen.

## 2026-11-17 – Dateiinhalte statt nur Endungen prüfen

- [x] Unterstützte Bildsignaturen lokal vor Vorschau und OCR prüfen (`3069248`).
- [x] Asynchrone Dateiprüfung gegen überholte Anfragen absichern (`3069248`).
- [x] Statische Regressionstests für die Signaturprüfung ergänzen (`9dc8eb5`).
- [ ] Bildsignaturen und HEIC/HEIF-Marken mit echten Beispieldateien und Geräten verifizieren.
- [ ] Vollständige Bildvalidierung und plattformübergreifende OCR weiterentwickeln.

## 2026-11-17 – Ausführbare Tests für Dateiheader

- [x] 13 synthetische Positiv-/Negativfälle direkt gegen die Bildsignaturfunktion ausführen (`c1adbb6`).
- [ ] Mit echten (fiktiven) Bilddateien, besonders HEIC/HEIF, ergänzen.
- [ ] Dateiauswahl, Vorschau und OCR auf echten iPhone- und Android-Geräten prüfen.

## 2026-11-17 – Bild-MIME und Dateisignatur konsistent halten

- [x] Abweichende Bild-MIME-Typen vor Vorschau und OCR ablehnen (`b00e883`).
- [x] HEIC/HEIF als gemeinsame Formatfamilie behandeln und statisch absichern (`f73ce92`).
- [ ] Abweichende MIME-Angaben und tatsächliche HEIC/HEIF-Dateien auf Geräten prüfen.

## 2026-11-17 – OCR-/Bildtests gestartet: Infrastruktur und Protokoll

- [x] Browserseitige OCR-Diagnose mit fiktivem Canvas-Testbeleg und überprüfbaren Soll-Werten bereitstellen (`ca22c2f`).
- [x] CI-Syntax-/Strukturprüfung für die Diagnose ergänzen (`e9651ea`).
- [x] Schritt-für-Schritt-Protokoll und Ergebnistabelle für vier iOS-/Android-Umgebungen erstellen (`b72724d`).
- [ ] Tatsächliche OCR-/Bildtests auf iPhone Safari, iPhone PWA, Android Chrome und Android PWA durchführen und Ergebnisse eintragen.
- [ ] Fehlende Browser-OCR durch eine plattformübergreifende lokale Lösung ersetzen oder einen gleichwertigen Fallback nachweisen.

## 2026-11-17 – iPhone-Safari-OCR-Befund

- [x] Echtes Testergebnis dokumentiert: `TextDetector` auf dem getesteten iPhone in Safari nicht verfügbar (`327c1d3`).
- [ ] Bildvorschau und manuellen Fallback mit fiktivem Foto auf demselben iPhone prüfen.
- [ ] Alternative lokale OCR-Engine für Safari und Android auswählen und auf Geräten testen.
- [ ] iPhone-PWA und Android getrennt prüfen; keine Gleichsetzung mit Safari-Test.

## 2026-11-17 – iPhone Safari: PNG-Fallback praktisch bestätigt

- [x] Reales iPhone-Safari-Ergebnis: fiktives PNG-Belegbild sichtbar, manuelle Texteingabe funktioniert (`f3486a3`).
- [ ] OCR ohne `TextDetector` lokal auf Safari ermöglichen und verifizieren.
- [ ] JPEG, HEIC/HEIF, iPhone-PWA und Android separat prüfen.

## 2026-11-17 – Weitere iPhone-Bildanzeige bestätigt

- [x] Stuhlfoto wird laut Screenshot in der Belegbild-Vorschau angezeigt (`3b4211a`).
- [ ] Tatsächliches HEIC-/HEIF-Originalformat separat nachweisen und prüfen.
- [ ] Browserübergreifende lokale OCR weiterentwickeln.

## 2026-11-17 – iPhone-Aufnahmepfad präzisiert

- [x] Aufnahme mit iPhone-Kamera und anschließender Galerieimport mit Bildvorschau bestätigt (`8fa30f2`).
- [ ] „Kamera öffnen“ direkt aus der App testen.
- [ ] HEIC/HEIF-Originalformat getrennt nachweisen.

## 2026-11-17 – Direkte Kamera auf iPhone erfolgreich getestet

- [x] „Kamera öffnen“, direktes Foto aufnehmen und Bildvorschau anzeigen auf iPhone Safari bestätigt (`351c71e`).
- [ ] Abbruch der Kameraaufnahme prüfen.
- [ ] HEIC/HEIF-Dateityp und automatische lokale OCR separat testen.
- [ ] iPhone-PWA und Android weiter prüfen.

## 2026-11-17 – Tesseract.js als Safari-OCR-Experiment

- [x] Opt-in-Schaltfläche für lokale OCR nach gültiger Bildauswahl (`4b81444`, `d34e0cb`).
- [x] Deutsches Tesseract.js-Modell mit Lade-/Fortschrittsanzeige und Übernahme in bestehende Belegprüfung angebunden (`4b81444`).
- [x] Regressionstests ergänzt und veraltete Assertion korrigiert (`5147000`, `783feee`).
- [ ] Auf echtem iPhone in Safari mit fiktivem PNG-Beleg testen: Laden, OCR-Werte, Geschwindigkeit, Fehler und Fallback.
- [ ] Tesseract-Artefakte für Offlinebetrieb und Datenschutz möglichst selbst hosten statt CDN; Versionen fixieren und Sicherheitsprüfung.
- [ ] Danach iPhone-PWA und Android separat prüfen.

## 2026-11-17 – Tesseract.js auf iPhone: erste echte OCR bestätigt

- [x] Fiktiven Kassenbon in iPhone Safari mit Tesseract.js OCR lesen: Text erscheint automatisch (`353cc6d`).
- [x] Gesamt 5,77 € und Datum 12.11.2026 im sichtbaren OCR-Text erkannt.
- [ ] OCR-Fehler in Einzelpositionen beheben und Erkennungsqualität mit weiteren Testbelegen prüfen.
- [ ] Korrekte Extraktion des Buchungsvorschlags und Bestätigung auf iPhone verifizieren.
- [ ] iPhone-PWA, Android, Offline-Verhalten und tatsächliche Netzwerkanfragen separat testen.

## 2026-11-17 – Erster iPhone-End-to-End-OCR-Test erfolgreich

- [x] Fiktiven Beleg via Tesseract.js in Safari erkennen und als `Testmarkt` / `−5,77 €` / `Lebensmittel` / `Nur für mich` in Finanzen anzeigen (`ad5ad9f`).
- [ ] Gespeichertes Buchungsdatum und Persistenz nach Neustart prüfen.
- [ ] OCR-Qualität mit weiteren fiktiven Belegen und Fehlerfällen evaluieren.
- [ ] Android, iPhone-PWA, Offline-/CDN-Verhalten und Datenschutz-Netzwerkprüfung nachholen.

## 2026-11-17 – Datum aus Testbeleg korrekt übernommen

- [x] Nach OCR erzeugten Testmarkt-Eintrag in iPhone Safari bearbeitet: Datum **12.11.2026** vom Testenden bestätigt (`4f5a47f`).
- [ ] Unterschiedliche fiktive Belege und schwierige Fotos auf Erkennungsfehler prüfen.
- [ ] iPhone-PWA, Android, Offline-/Datenschutz- und Persistenztests fortsetzen.

## 2026-11-17 – Ein Beleg, eine Buchung, ein berechneter Kontostand

- [x] Konto beim Bestätigen eines OCR-Belegs optional auswählen (`fb69c3a`).
- [x] Startstand getrennt von berechneten Kontobewegungen anzeigen; nur zugeordnete Ausgaben/Einnahmen verrechnen (`fb69c3a`).
- [x] Datum und Kontozuordnung in Finanzübersicht anzeigen (`8c2a6e6`).
- [x] Statische PWA-Prüfungen ergänzen (`dd92b23`).
- [ ] Auf iPhone prüfen: Startstand 100,00 €, Testbeleg 5,77 € einem Konto zuordnen, erwarteter berechneter Stand 94,23 €; bearbeiten und erneut prüfen.
- [ ] Status geplant/vorgemerkt/gebucht und Abgleich mit späteren echten Bankumsätzen entwickeln, um doppelte Belastungen zu verhindern.
- [ ] Mehrere Konten, Kontoentfernung, Offline- und Android-Verhalten testen.

## 2026-11-17 – Automatische Kategorievorschläge für OCR-Belege

- [x] Schlüsselwörter für Haustiere, Lebensmittel, Gesundheit, Mobilität, Drogerie, Wohnen und Kleidung auswerten (`875e860`).
- [x] Unklare/mehrdeutige Zuordnungen mit Begründung anzeigen und Kategorie änderbar lassen (`875e860`).
- [x] Fiktive Verhaltensprüfungen ergänzen; Tierarztpraxis gegen allgemeine Arztpraxis abgrenzen (`fceb448`, `8ebc1b6`, `800aad4`).
- [ ] Auf iPhone Safari Tierarztpraxis-Beleg und SPAR-Beleg testen: vorgeschlagene Kategorie, Datum, Betrag, Konto und Ausgabenübersicht.
- [ ] Kategorisierung bei fehlerhafter OCR, Mischbelegen und individuellen Kategorien weiter verbessern.

## 2026-11-17 – Belegkennzeichnung und Schutz vor Doppelabzug

- [x] Nach OCR bestätigte Buchungen als Belegbuchung kennzeichnen und in Finanzen sichtbar machen (`c8df878`).
- [x] Bei gleichem Konto, Tag und Betrag vor möglichem Duplikat warnen (`c8df878`).
- [x] PWA-Prüfungen zur Belegherkunft und Dublettenwarnung ergänzen (`9fbd86f`).
- [ ] Optional Originalbeleg lokal datenschutzkonform speichern/verknüpfen; derzeit nur Buchungsdaten und Herkunft, nicht das Foto.
- [ ] Bankabgleich mit eindeutiger Transaktions-ID, Status und Zuordnung entwickeln, statt nur heuristische Warnungen.
- [ ] iPhone-Test: Konto mit 1.200 EUR Startstand, fiktiven 86,40-EUR-Beleg zuordnen, Ergebnis 1.113,60 EUR und Belegmarkierung prüfen.

## 2026-11-17 – Zielarchitektur: Beleg, Ausgabe und Bankumsatz ohne Doppelabzug

**Fachliche Entscheidung (Planung, noch nicht implementiert):** Belegfoto/OCR ist ein Nachweis und eine Quelle für einen Buchungsvorschlag, **kein eigenständiger zweiter Kontoumsatz**. Ausgaben erhalten stabile IDs, Betrag in Cent, Währung, Händler, Belegdatum, Kategorie, Konto-ID, Quelle, Prüfstatus und optional einen lokalen Beleg-Anhang. Bankumsätze erhalten separate IDs und providerseitige eindeutige Transaktionskennungen, Buchungs-/Wertstellungsdatum, Betrag, Währung, Konto-ID und Importzeitpunkt. Ein Zuordnungsdatensatz verknüpft einen Bankumsatz mit einer bestehenden Ausgabe, statt eine zweite Ausgabe zu erzeugen.

**Kontostände:** Den von der Bank gemeldeten Ist-Stand getrennt vom prognostizierten verfügbaren Stand darstellen. Der Prognosewert berücksichtigt nur noch nicht im Bank-Ist-Stand enthaltene vorgemerkte Ausgaben; ein bereits verbuchter Bankumsatz darf nicht nochmals abgezogen werden. Statusübergänge: Beleg geprüft/vorgemerkt → möglicher Banktreffer → vom Nutzer bestätigt/abgeglichen; unklare Fälle manuell klären. Bankseitige Transaktions-ID plus Konto zur idempotenten Importsicherung; Betrag, Datumsspanne, Händler und Referenz nur als Matching-Indizien. Teilzahlungen, Erstattungen, Bargeld, Kreditkarten und zeitversetzte Abbuchungen gesondert behandeln. Beim ersten Bankimport eine klare Saldo-Baseline definieren, um historische Ausgaben nicht erneut zu verrechnen.

**Belegablage:** Datenschutzfreundliche lokale Speicherung optional mit Vorschau und Löschfunktion evaluieren; bei mehreren Geräten später verschlüsselte Synchronisierung mit expliziter Zustimmung. OCR-Text und Metadaten getrennt vom Originalbild verwalten. Aktuell speichert die Demo das Foto **nicht dauerhaft** und besitzt **keine Bankanbindung**.

- [ ] Datenmodell und Statusübergänge mit Tests für Doppelimport, gleiche Beträge, Erstattung, Teilzahlung und fehlende Zuordnung implementieren.
- [ ] Bank-Ist-Stand und Prognose getrennt anzeigen; Bestandsdatenmigration/Startsaldo abstimmen.
- [ ] Sichere Belegablage mit Aufbewahrungs- und Löschkonzept entwerfen.
- [ ] Erst danach regulierte Bankanbindung und Anbieter-/Datenschutzprüfung durchführen.

## 2026-11-17 – Produktentscheidung: lesende Bankübersicht und dauerhafte Belegablage

Vom Nutzer bestätigt: Die Haushaltsapp soll **keine Zahlungen, Überweisungen oder Daueraufträge ausführen**, sondern Kontobewegungen ausschließlich **lesend** importieren und für die Haushaltsplanung filtern, kategorisieren und auswerten. Belegfotos sollen **dauerhaft** bei der jeweiligen Buchung abrufbar sein; Nutzer möchte eine übersichtliche Startseite mit Kontostand, prognostiziertem verfügbarem Betrag, Ausgaben/Budgets, letzten Buchungen und Belegkennzeichnung. Das sind Produktanforderungen, keine bereits implementierten Funktionen.

**Umsetzung in Etappen:** (1) lokale datenschutzfreundliche Belegablage mit Foto, Metadaten, Größenbegrenzung, Export/Löschung und Zuordnung zur einmaligen Buchung; Browser-Speichergrenzen und iPhone-PWA prüfen. (2) Haushaltsübersicht mit Kontostand vs. Prognose, kategorisierten Ausgaben und Belegliste. (3) importierte Banktransaktionen zunächst mit fiktiven Daten/Dateiimport testen: Konto, stabile Transaktions-ID, Betrag, Währung, Buchungsdatum, Händler, Status. (4) Dublettenabgleich von Beleg und Bankumsatz, getrennte Darstellung von internen Umbuchungen, Bargeld und Erstattungen; unklare Zuordnungen bestätigen lassen. (5) erst nach Sicherheits-/Datenschutzprüfung eine echte **read-only** Bankanbindung über geeigneten regulierten Anbieter evaluieren, mit expliziter Zustimmung und Widerrufsmöglichkeit. Keine Zugangsdaten selbst sammeln oder speichern.

## 2026-11-17 – Nutzerwunsch: visuelle Bank-Beleg-Abgleichansicht

Als künftigen eigenen Bereich **„Abgleich“** planen: Bankumsätze und fotografierte Belege in zwei gegenübergestellten Bereichen anzeigen (Desktop/Tablet nebeneinander, iPhone übereinander). Offene, vorgeschlagene und abgeglichene Zuordnungen klar unterscheiden. Kandidaten anhand von Konto, Betrag, Händler/Verwendungszweck und toleranter Datumsdifferenz anbieten; Nutzer kann Zuordnung bestätigen, ablehnen oder rückgängig machen. Nach Bestätigung **ein wirtschaftlicher Vorgang** mit verknüpftem Beleg und Banktransaktion, kein zweiter Saldoabzug. Unsichere oder mehrdeutige Treffer nicht automatisch zusammenführen. Belegfoto optional öffnen, Bank- und Belegdatum separat anzeigen. **Noch nicht implementiert; keine Bankanbindung vorhanden.** Erst mit fiktiven Testdaten und iPhone-Layout testen.

## 2026-11-17 – Erster interaktiver Abgleich-Prototyp

- [x] Neuen Bereich „Abgleich“ mit drei fiktiven Bankbewegungen einbauen (`93a641d`).
- [x] OCR-Belege anhand von Betrag, Konto und Datum (maximal sieben Tage) als Kandidaten anzeigen (`93a641d`).
- [x] Explizites Verknüpfen und Lösen mit lokaler Speicherung, ohne erneuten Saldoabzug (`93a641d`).
- [x] Statische PWA-Prüfungen ergänzen (`5711e7e`).
- [ ] iPhone-Test: fiktiven Tierarztbeleg 86,40 EUR mit Datum 12.11.2026 erfassen und mit fiktivem Bankumsatz 13.11.2026 verknüpfen; Zuordnung wieder lösen.
- [ ] Händler-/Verwendungszweckvergleich, Mehrfachtreffer, Zahlungsart und Statusmodell ergänzen.
- [ ] Dauerhafte lokale Belegfoto-Ablage entwickeln; derzeit werden Fotos nicht archiviert.
- [ ] Später echte Banktransaktionen nur lesend importieren und saldotechnisch korrekt abgleichen.

## 2026-11-17 – Navigation nach iPhone-Feedback vereinfachen

Nutzerfeedback: Zu viele einzelne Bereiche und zu viele Karten im Abgleich; Oberfläche soll sauberer und ruhiger werden. Erster Umsetzungsschritt (`d4a6dde`): vierten Navigations-Tab „Abgleich“ entfernen, wieder drei Hauptbereiche **Start / Finanzen / Mehr**. Die fiktive Abgleichansicht wird vorläufig aus **Finanzen → Prüfen** geöffnet, mit Rückweg; bestehende Zuordnungsfunktion bleibt erhalten. Dies ist ein Zwischenschritt, noch keine vollständig integrierte einheitliche Buchungsliste. Nächster UX-Schritt: Bank, Beleg und Ausgabe in einer Buchungszeile zusammenführen, nur ungeklärte Fälle als kompakte Prüfliste; keine dauerhaft sichtbaren drei separaten Karten pro Bankbewegung. iPhone-Test noch offen.

## 2026-11-17 – Ruhige Hauptseite und kompakte Finanzenliste

Nutzerpriorität: Start mit Kontostand, sauber bezeichneten Abbuchungen und Details; Finanzen mit Kategorien, Kontozuordnung und Bank-Beleg-Abgleich, ohne viele separate Karten. Umsetzung `f0041f5`: Startseite zeigt berechneten Demokontostand, Summe erfasster Ausgaben, geplante Fixkosten und die fünf letzten Buchungen als kompakte Zeilen. Finanzen zeigt kompakte Buchungsliste (Kategorie, Datum, Belegkennzeichnung, Kontoname, Abgleichstatus, Betrag, Details) sowie aggregierte Ausgabensummen nach Kategorie. Bestehender Test-Abgleich bleibt über Finanzen → Prüfen erreichbar. Alle Beträge beruhen auf lokalen Demobuchungen; keine echte Bankanbindung. Offene Arbeit: Bank-Testansicht ebenfalls in kompakte Prüfliste umgestalten, Belegbilder dauerhaft lokal speichern, Ist-/Prognosesaldo differenzieren, Monatfilter und tatsächliche Bankumsätze integrieren. iPhone-Gerätetest dieser Änderung ausstehend.

## 2026-11-17 – Fixkosten von variablen Ausgaben trennen

Nutzerfeedback: Geplante Fixkosten unbedingt erhalten; Lebensmittel sind keine Fixkosten, weil tatsächliche Ausgaben stark schwanken. Startseite bezeichnet nun getrennt **„Geplante Fixkosten / Monat“** und **„Erfasste variable Ausgaben (gesamt)“** (`2425634`). Die zweite Summe ist ausdrücklich **kein Monatswert**, solange kein Datumsfilter umgesetzt ist. Geplante Fixkosten sind unabhängig von den einzelnen tatsächlich erfassten Buchungen; künftig muss der Bankabgleich verhindern, dass Fixkostenpläne und deren tatsächliche Bankabbuchungen doppelt als Ausgabe gezählt werden. Optionales Lebensmittelbudget nur als Orientierungswert, nicht als feste monatliche Abbuchung. Noch offen: Buchungen mit Datum/Monatsfilter, Plan/Ist-Vergleich und variable Ausgaben nach Zeitraum.

## 2026-11-17 – Priorität: klare Haushaltsbuch-Struktur und Duplikatschutz

Nutzerentscheidung: Fokus auf verständliche manuelle Erfassung, saubere Kategorien, getrennte Fixkostenplanung und tatsächliche Buchungen, nachvollziehbare Kontozuordnung, Belege und später ausschließlich **lesenden** Bankabgleich. Keine Zahlungs-/Überweisungsfunktionen und kein klassisches Onlinebanking. Implementiert (`3e4a739`): identische Ausgaben/Buchungen mit gleichem Namen, Datum, Betrag, Konto und Typ werden bei der Belegerfassung und im manuellen Buchungsformular blockiert; manuelle Buchungen haben jetzt ein editierbares Buchungsdatum. Die Startseiten-Summe ist ausdrücklich **alle erfassten Ausgaben, ohne geplante Fixkosten**, nicht fälschlich ausschließlich variable Ausgaben. Bestehende Beleg-/Bank-Testzuordnung bleibt ein Vorschau-Prototyp und ändert den Saldo nicht. Statische Tests (`f7f2121`). Einschränkungen: Unterschiedliche Händlerbezeichnungen, fehlende Daten, Teilzahlungen und Bankimport benötigen später robusten idempotenten Abgleich; keine Garantie gegen alle Duplikate. Fixkostenpläne und Ist-Zahlungen bleiben getrennte Datenbereiche, dürfen in einer späteren Gesamtauswertung nicht doppelt gezählt werden. iPhone-Praxistest dieser Änderungen offen.

## 2026-11-17 – Fixkostenplan mit tatsächlicher Zahlung verknüpfen

Umgesetzt in `public-demo/index.html` (`db92fe4c06d27066eba8ad51f21c82913798d448`): Manuelle Einnahmen-/Ausgabenbearbeitung bietet optional die Auswahl einer bestehenden Fixkostenposition (`fixedId`, bei Speichern validiert). Die Verknüpfung markiert eine bereits erfasste Buchung, **erstellt keine weitere Buchung und belastet den Kontostand nicht erneut**. In Mehr → Abos & Fixkosten gibt es eine kompakte Plan-/Ist-Ansicht je Position: Planbetrag und Summe der zugeordneten tatsächlichen Ausgaben mit Buchungsdatum im aktuellen Monat. Der Plan selbst ist kein Kontoumsatz. Die Buchungszeile zeigt bei Zuordnung den Fixkostenplan. Statische Tests ergänzt (`1064b386c2bb7fb878a14cd402f0a8285781c668`). Noch offen: iPhone-Praxistest, komfortable Verknüpfung beim Belegscan, Monatsnavigation und fachlicher Abgleich von Bankbuchungen/Belegbildern. Das Ist ist ausschließlich aus gespeicherten manuellen/Beleg-Buchungen berechnet, keine Bankdaten. Historische Buchungen ohne Datum können noch nicht monatlich zugeordnet werden.

## 2026-11-17 – Beleg direkt einem Fixkostenplan zuordnen

In der Belegprüfung gibt es jetzt die optionale Auswahl „Fixkostenplan“ (`a2106397`). Beim Speichern wird `fixedId` nur übernommen, wenn die referenzierte Planposition existiert. Die Zahlung bleibt **ein einziger** Ausgabeneintrag; die Plan-/Ist-Auswertung liest dieselbe Buchung. In der manuellen Bearbeitung ist eine Fixkostenzuordnung für Einnahmen ausdrücklich gesperrt. Die aktuelle Monatsanzeige nutzt das lokale Jahr/den lokalen Monat statt UTC. Ergänzte statische Tests (`3ac2a966`). Noch nicht auf iPhone Safari/PWA oder Android praktisch getestet. Offene Punkte: eine verlässliche eindeutige Buchungsidentität beim künftigen read-only Bankimport, Löschung/Umbenennung verknüpfter Pläne, Belegbildspeicherung und Zeitraumauswahl.

## 2026-11-17 – Monatssummen ohne Doppelzählung

In `public-demo/index.html` (`e20700ecd0a482b758a78e01b4e8ed6fcf6bb000`) teilen sich Finanzen und Fixkostenübersicht den ausgewählten Monat. Finanzen zeigt die Summe tatsächlich erfasster datierter Einnahmen und Ausgaben sowie Kategorien für den gewählten Monat. Buchungen ohne Datum werden separat angezeigt und gehen **nicht** in Monatssummen ein. Fixkostenpläne bleiben Planwerte, zugeordnete Ausgaben bilden den Ist-Wert und werden nur einmal als Buchung gezählt. Monat ist standardmäßig der lokale Kalendermonat, nicht UTC. Statische Tests erweitert (`9261b1c`), alte Assertion an gemeinsamen Monat-Helfer angepasst (`0492568`). Grenzen: keine echte Bankanbindung; die Startseite zeigt weiterhin den gesamten berechneten Stand und die Gesamt-Ausgaben, nicht den gewählten Monatsfilter. Monatsfilter ist UI-Zustand und wird beim Neuladen zurückgesetzt. Noch offen: Browsergerätetest, Monatsnavigation, Umgang mit undatierten Alteinträgen, robuste Abgleich-IDs.

## 2026-11-17 – Referenzintegrität beim Bearbeiten und Löschen

In `public-demo/index.html` (`d6c6fba6a7921fdab0326f00074177285f9ef98e`) haben bestehende Einträge, Fixkostenpläne, Konten und unbenutzte Kategorien eine bestätigungspflichtige Löschaktion. Beim Löschen einer Buchung werden zugehörige fiktive Bank-Beleg-Verknüpfungen entfernt. Beim Löschen eines Fixkostenplans werden Buchungen entkoppelt, aber **nicht** gelöscht oder erneut gebucht. Beim Löschen eines Kontos bleiben Buchungen bestehen, verlieren ihre Kontozuordnung; das wirkt sich entsprechend auf berechnete Kontostände aus. Verwendete Kategorien sind gegen Löschen gesperrt. Änderungen an Betrag, Datum, Typ oder Konto einer abgeglichenen Belegbuchung lösen bestehende fiktive Bankzuordnungen auf, damit alte Abgleiche nicht fälschlich bestätigt bleiben. Statische Tests in `scripts/check-pwa.cjs` (`6ca2415`, Korrektur `d981d83`), CI erfolgreich: https://github.com/cstaudy/Haushaltsapp/actions/runs/44170043541. Noch offen: Browser-/iPhone-Test, Lösch-Rückgängig/Backup, Behandlung von Kategorien mit historischen Verweisen und tatsächlichen Bankimporten.

## 2026-11-18 – Validierte Wiederherstellung lokaler JSON-Sicherungen

Die Vorschau konnte bereits lokale Demodaten als unverschlüsselte JSON-Datei exportieren. Neu (`64afaa9`, `54692ea`) ist ein lokaler Dateiimport mit Prüfung von Format `haushaltsapp-demo-backup`, Version 1, Datenstruktur, eindeutigen IDs, Beträgen, Konten- und Fixkostenreferenzen, Datumswerten sowie bestehenden fiktiven Beleg-/Bankverknüpfungen. Größenlimit: 2 MB. Erst nach ausdrücklicher Bestätigung wird die Datei in `localStorage` geschrieben; bei Validierungsfehler oder Speicherausnahme bleiben bestehende Daten erhalten. Negative Kontostände sind zulässig. Import ersetzt den vollständigen Datenbestand, **kein Merge** und keine automatische Versionierung. Sicherheitsgrenze: nur lokale Demo mit erfundenen Daten; Backup ist unverschlüsselt und Belegfotos sind nicht enthalten. Statische Prüfungen ergänzt (`70474ac`). Weiter offen: Geräte-/Safari-Test, automatisierte dynamische Importtests, sicherer Datenbank-/IndexedDB-Umstieg, Migration und sichere Rückgängig-Funktion.

## 2026-11-18 – Lokaler Ein-Schritt-Rückgängig-Schutz

In der Demo speichert `save()` vor dem Überschreiben des Hauptstands eine Kopie des vorherigen JSON-Datenstands unter `haushaltsapp-browser-preview-v1-previous` (`37ad51c`). Unter „Testdaten sichern“ ist „Letzte Änderung rückgängig“ verfügbar: Die vorherige Version wird erst nach Validierung durch `validBackupData()` und ausdrücklicher Bestätigung wiederhergestellt. Beim Wiederherstellen werden aktueller und vorheriger Stand vertauscht; auch ein bestätigter JSON-Import sichert vorher den bestehenden Stand. Statische Tests ergänzt (`925687c`). Einschränkungen: nur **eine** vorherige Version, lokal auf demselben Gerät/Browser; keine Sicherung bei Verlust des Browserspeichers, keine Belegfotos, keine verschlüsselte Ablage, keine Mehrgeräte-Synchronisierung. Weiterhin regelmäßigen JSON-Export empfehlen. Noch offen: dynamische Browser-/iPhone-Tests und robustere atomare Speichermigration.

## 2026-11-18 – Optionale Belegfoto-Ablage (Demo)

In `public-demo/index.html` (`f2348ac`, UI-Korrektur `2baf6ac`) können Belegbilder beim Speichern einer geprüften Buchung **optional** im lokalen IndexedDB-Objektspeicher `haushaltsapp-demo-receipts-v1/images` abgelegt werden (maximal 5 MB). Der Eintrag erhält dann `photoStored`; über die Buchungsdetails lässt sich das Bild öffnen. Beim Löschen der Buchung versucht die Demo das Bild ebenfalls zu entfernen. Ist IndexedDB nicht verfügbar oder schlägt das Speichern fehl, kann die Buchung ohne Bild gespeichert werden. Fotos gehen **nicht** in JSON-Backups oder Ein-Schritt-Rückgängig ein; nach Rückgängig/Import können Foto-Markierungen und vorhandene Bilddateien voneinander abweichen. Belegfotos sind nicht verschlüsselt, nicht geräteübergreifend verfügbar und können bei Löschung von Browserdaten verloren gehen. Deshalb keine Zusage einer revisionssicheren Ablage. Statische Tests (`56cd9e8`, `e1eab8e`); dynamische iPhone-/Safari-Tests und ein konsistentes Backup/Migrationskonzept für Belegbilder stehen aus.

## 2026-11-18 – Belegfotos und Rückgängig konsistenter

Nach erfolgreichem CI-Lauf `44248890865` wurden die Foto-Löschregeln angepasst (`bb28280`). Beim Löschen einer Buchung wird das lokal in IndexedDB gespeicherte Belegfoto zunächst **nicht** automatisch gelöscht, damit ein Ein-Schritt-Rückgängig die Referenz wiederherstellen kann. Für ein absichtliches dauerhaftes Löschen des Fotos gibt es in den Buchungsdetails die bestätigungspflichtige Aktion „Foto entfernen“; die Buchung bleibt dabei erhalten. Neue Buchungen verwenden `newEntryId()` mit Kollisionsprüfung gegen vorhandene Einträge. Statische Prüfungen erweitert (`0438f2f`). Einschränkung: Bei dauerhaft gelöschten Buchungen können nicht referenzierte Belegfotos im IndexedDB-Speicher verbleiben; eine kontrollierte Bereinigungsfunktion fehlt noch. Fotoentfernung kann auch durch den Ein-Schritt-Datenstand nicht rückgängig gemacht werden. Kein iPhone-/Safari-Gerätetest durchgeführt.

## 2026-11-18 – Kontrollierte Bereinigung verwaister Belegfotos

`public-demo/index.html` (`b959c13`, Fehlerkorrektur `b4e4e88`) bietet unter „Testdaten sichern“ die bestätigungspflichtige Funktion „Nicht verwendete Belegfotos prüfen“. Sie liest ausschließlich lokale IndexedDB-Schlüssel, schützt alle IDs aus aktuellen Buchungen und aus dem validierten vorherigen Datenstand (Ein-Schritt-Rückgängig) und bietet nur die übrigen Fotos zur endgültigen Löschung an. Fehlt der vorherige Stand, ist eine Bereinigung möglich; ist er vorhanden, aber ungültig, wird sie abgebrochen. Lesefehler brechen ohne Löschung ab, Löschfehler werden angezeigt. Keine automatische Löschung im Hintergrund. Tests (`f066868`). Noch offen: Belegfoto-Export/-Import, iPhone-Safari-Gerätetest und dynamische IndexedDB-Tests. Fotos sind weiterhin nicht Bestandteil der JSON-Sicherung und nicht verschlüsselt.

## 2026-11-18 – Foto-inclusive JSON-Demosicherung (Version 2)

In `public-demo/index.html` (`3223fef`) steht neben dem bisherigen Export (Version 1, ohne Fotos) ein ausdrücklich bestätigungspflichtiger Export „Demodaten mit Belegfotos exportieren“ zur Verfügung. Der Export liest zu allen aktuell als `photoStored` markierten Buchungen die lokalen IndexedDB-Bilder, prüft unterstützte MIME-Typen und 5 MB pro Bild/12 MB insgesamt und erzeugt eine JSON-Datei mit Daten-URLs (Version 2). Fehlt ein Foto, wird der Export vollständig abgebrochen. Der Import akzeptiert Version 1 ohne Fotoverweise sowie Version 2 mit vollständigen, geprüften Bildreferenzen, maximal 25 MB Dateigröße. Version-2-Bilder werden vor dem Ersetzen der Buchungsdaten lokal geschrieben. Bei einem Fotoimportfehler bleiben die bisherigen Buchungsdaten erhalten, es können jedoch bereits importierte Fotos zurückbleiben. Die Sicherung ist **unverschlüsselt**, die Fotoablage bleibt lokal, und iPhone-/Safari-Tests stehen aus. Statische Tests (`8ca08c2`, `85fde85`). Nächste Schritte: Transaktionalität/Rollback bei Importfehlern, dynamische Import-/Exporttests, verschlüsselte Sicherung für echte Daten.

## 2026-11-18 – Belegfoto ohne Buchung behalten

Neue Aktion in Buchungsdetails (`e91c7a0`): „Buchungsdaten entfernen · Foto behalten“ entfernt eine erfasste Ausgabe aus `data.entries` und den Test-Abgleichzuordnungen, behält das nachweislich vorhandene lokale Bild und legt eine minimale Beschreibung/ID separat unter `haushaltsapp-browser-preview-v1-receipt-archive` ab. So wirkt der Beleg nicht mehr auf Monatszahlen oder Kontostand. Unter „Testdaten sichern“ können solche Belege über „Belege ohne Buchung verwalten“ angezeigt und nach Bestätigung vollständig gelöscht werden. Die Bereinigung verwaister Fotos schützt auch die separaten Archiv-IDs. **Einschränkung:** Diese separat aufbewahrten Fotos und ihre Beschreibungen sind noch nicht Teil des JSON-Exports; Warnhinweis in der UI (`ed53b17`). Keine geräteübergreifende Sicherung, keine iPhone-Safari-Praxistests. Statische Tests (`61273ec`). Nächster Schritt: Archiv in Foto-Backup und Restore aufnehmen sowie konsistente Lösch-/Undo-Semantik und dynamische Tests.

## 2026-11-18 – UX-Neustrukturierung vor weiteren Funktionen (Priorität)

Nutzerfeedback: Belegerfassung, Fotos, Buchungen und Speicher-/Backupaktionen sind über mehrere Oberflächen verstreut. **Neue Funktionen pausieren, bis die Wege verständlich sind.**

Zielnavigation: **Start** (Überblick), **Finanzen** (Buchungen, Konten, Fixkosten, Kategorien), **Belege** (eigener Arbeitsbereich), **Mehr** (Einstellungen, Sicherung, Wiederherstellung, Speicherbereinigung). Bestehende Datenmodelle, Saldenberechnung und Schutz gegen Doppelbuchung beibehalten. Auf Mobilgeräten möglichst wenige gleichrangige Aktionen pro Ansicht.

Belege als ein durchgängiger Ablauf: **Erfassen → Prüfen → Entscheiden** (als Buchung erfassen / nur Foto aufbewahren / verwerfen). Belegübersicht mit klaren Statuswerten **„Nur Beleg“**, **„Mit Buchung“**, **„Foto fehlt“**. Detailansicht bündelt **Foto ansehen/ersetzen**, **Belegdaten bearbeiten**, **Buchung zuordnen/lösen**, **Foto entfernen** und **vollständig löschen**; destruktive Aktionen mit eindeutiger Vorschau ihrer Auswirkungen und Bestätigung. Buchung und Originalfoto bleiben getrennt; nur Buchungen wirken auf Finanzzahlen.

Reihenfolge der Umsetzung: (1) Navigation und einheitliche Benennung, (2) Belegliste mit Status/Detailansicht, (3) konsistente getrennte Lösch-/Bearbeitungsaktionen, (4) Foto-Backup auch für archivierte Belege samt Fehler-Rollback, (5) dynamische Browser-/iPhone-Tests. Die aktuelle UI ist noch **nicht** entsprechend umgebaut; dies ist die verbindliche Struktur für die nächsten Implementierungsschritte.

## 2026-11-18 – Konkretisierte Informationsarchitektur: Finanzen und datierte Beleggalerie

Nutzerentscheidung: **Finanzen** ist die zentrale und einzige Oberfläche für Kontostände, Abbuchungen/Ausgaben, Einnahmen und den monatlichen Plan-Ist-Vergleich. Pro Monat getrennt ausweisen: geplante Einnahmen, geplante Ausgaben (inklusive Fixkostenpläne), tatsächlich gebuchte Einnahmen und Ausgaben, geplanten und tatsächlichen Überschuss. **Eine Quelle pro Zahl:** Tatsächliche Werte ausschließlich aus eindeutigen Buchungen; Belegbilder und Test-Bankabgleich erzeugen keine zusätzlichen Kontobewegungen. Fixkostenpläne sind Soll-Werte und dürfen nicht automatisch noch einmal als Ist abgezogen werden. Kontostand separat aus Startsaldo plus einmaligen kontozugeordneten Buchungen berechnen. Der bestehende Datenstand enthält bisher Fixkostenpläne, aber keinen eigenständigen Plan für regelmäßige Einnahmen: diesen vor einem vollständigen Plan-Ist-Vergleich explizit modellieren, nicht Einnahmen erfinden oder Ist als Soll übernehmen.

**Belege** ist ein eigenständiger Mediengalerie-Bereich: Vorschaubilder in einem nach Belegdatum absteigend sortierten Raster, Monatsgruppen und Filter nach Status (mit Buchung, nur Beleg, Foto fehlt). Für Belege ohne Belegdatum eine ausdrücklich gekennzeichnete Gruppe „Ohne Datum“; Uploadzeitpunkt nicht als Belegdatum ausgeben. Ein Klick öffnet die zentrale Detailansicht zum Ansehen, Bearbeiten, Zuordnen, Trennen oder Löschen. Auch separat aufbewahrte Belege benötigen künftig ein eigenes Datum und ein Backup der Originalbilder; bis dahin keine falsche Vollständigkeitszusage.

Implementierungsreihenfolge: (1) einheitliches Plan-/Ist-Rechenmodell und Datenmigration für geplante Einnahmen, (2) klare Finanzen-Ansicht, (3) Beleggalerie mit Metadaten und Status, (4) Archiv-Foto-Backup und robustes Wiederherstellen, (5) dynamische und iPhone-Tests. Diese Festlegung ist ein **Konzept**, keine Behauptung, dass die gezeigten Beispieloberflächen schon implementiert sind.

## 2026-11-18 – Erste Umsetzung Finanzen und Beleggalerie

`public-demo/index.html` (`d783ee3`) enthält jetzt vier Navigationspunkte: Start, Finanzen, Belege, Mehr. Unter **Finanzen** erscheinen der berechnete Kontostand und ein Monatsplan mit frei eintragbaren geplanten Einnahmen für den ausgewählten Monat, Fixkosten-Soll, gebuchten Ist-Einnahmen/-Ausgaben und Plan-/Ist-Überschuss. Plan-Einnahmen liegen unter `data.plannedIncome[YYYY-MM]` im bestehenden lokalen Datenstand und im JSON-Backup. **Achtung:** Ausgaben-Soll umfasst vorerst nur Fixkosten; variable Budgetplanung folgt. Belege haben eine eigene nach Belegdatum absteigend sortierte Liste mit Monatsgruppen und „Ohne Datum“, Unterscheidung „Mit Buchung“/„Nur Beleg“ und Aktionen zum Ansehen und Bearbeiten bzw. Löschen. **Noch keine Bildkacheln/Thumbnails** und kein Datum für separat archivierte Fotos; das ist die nächste Iteration. Statische Tests (`a7525f6`). iPhone-Safari-Praxistest steht aus.

## 2026-11-18 – Beleggalerie: Vorschaubilder und Datum für aufbewahrte Belege

`public-demo/index.html` (`ecd3cf7`, MIME-Absicherung `698ea28`) lädt für die Beleggalerie echte lokale IndexedDB-Bildvorschauen nach dem Rendern. Nur unterstützte Bildtypen werden als Bild angezeigt; bei fehlenden Dateien erscheint eine klare Fehlermeldung in der Kachel. Objekt-URLs werden bei erneutem Rendern freigegeben, asynchrone alte Ladevorgänge durch einen Generationenzähler verworfen. Separat aufbewahrte Belege übernehmen beim Trennen das Buchungsdatum; Bezeichnung und Belegdatum lassen sich danach bearbeiten, ohne eine Buchung zu erzeugen. Statische Tests (`15cf311`). **Offen:** Archivierte Fotos sind noch nicht im Backup; vollständige Datumskalenderprüfung und dynamische Safari-Tests folgen.

## 2026-11-18 – Komplettbackup der Belegablage und Import-Rollback

Die Foto-Sicherung in `public-demo/index.html` verwendet nun **Version 3** (`9a7218a`) und exportiert sowohl Bilder zu Buchungen als auch separat archivierte Belege inklusive Bezeichnung und Datum. Bei fehlendem Bild oder Überschreiten des 12-MB-Gesamtlimits wird kein unvollständiges Backup erzeugt. Der Import prüft Archiv-IDs, Datumsformat, doppelte IDs, Bildzuordnung und vollständige Bildliste; ältere Formate 1 und 2 bleiben lesbar. Importfehler führen nach Möglichkeit zum Zurücksetzen bereits geschriebener Bilder und lokaler Datensätze (`4a97d4c`). Scheitert das Zurücksetzen selbst, erscheint eine ausdrückliche Warnung. Statische Tests (`b7f06c4`, `295b71a`). **Noch offen:** vollständige atomare IndexedDB-/localStorage-Transaktion, dynamische Fehlersimulation, echte iPhone-Safari-Tests und verschlüsselte Sicherung. Weiterhin nur fiktive Testdaten verwenden.

## 2026-11-18 – Einheitliche Monatswerte für Start und Finanzen

`public-demo/index.html` (`70007aa`) verwendet jetzt die gemeinsame Funktion `monthSummary(month)` für Plan-/Ist-Monatswerte. **Start** zeigt links Einnahmen (Plan, Ist, noch offen), rechts Ausgaben (Fixkostenplan, Ist gesamt, noch offene ausdrücklich verknüpfte Fixkosten); darüber den separat berechneten Kontostand. **Finanzen** nutzt dieselbe Berechnungsfunktion. Tatsächliche Werte stammen nur aus datierten `data.entries`; `plannedIncome` und `data.fixed` sind reine Plandaten und erzeugen keine zusätzlichen Buchungen. Noch offene Einnahmen sind eine einfache Betragsdifferenz ohne eindeutige Verknüpfung einzelner Einnahmenpläne; offene Fixkosten zählen nur explizit verknüpfte Ist-Zahlungen. Keine echte Bankverbindung, keine Bankanmeldung, kein automatischer Import. Statische Tests (`7239c69`), iPhone-Praxistest offen.

## Beschluss: manuelle Haushaltskonten und CSV-Umsatzimport (2026-11-18)

Produktgrenze: keine Bankanmeldung, keine Überweisungen und keine Speicherung von Zugangsdaten. Konten pro Person und gemeinsame Konten bleiben lokale, manuell verwaltete Haushaltskonten. Ein CSV-Import aus dem Onlinebanking ist optional.

Umsetzungsreihenfolge:
1. Kontenmodell rückwärtskompatibel um Kontoinhaber (Person A, Person B, Gemeinsam) erweitern; keine IBAN-Pflicht. Interne Umbuchungen getrennt von Einnahmen und Ausgaben modellieren.
2. Wiederkehrende Einnahmenpläne mit tatsächlichen Buchungen verknüpfen; Fixkosten ebenso. Planwerte sind niemals zusätzliche Kontobewegungen.
3. CSV-Import zunächst als lokale Vorschau: Datum, Betrag bzw. Soll/Haben, Verwendungszweck, Kontozuordnung und frei prüfbarer Dreimonatszeitraum. Unterschiedliche Bankformate über explizite Spaltenzuordnung statt unbelegte Annahmen unterstützen.
4. Zeilen als neu, Duplikatverdacht, Plan-Zuordnung, Transferverdacht oder unklar kennzeichnen. Nichts Unklares automatisch verbuchen. Nutzer bestätigt; wiederholte Importe dürfen nicht doppelt zählen.
5. Monatsauswertung nur aus bestätigten Ist-Buchungen. Transfers zählen weder als Haushaltseinnahme noch als Haushaltsausgabe. Historische CSV-Umsätze dürfen nicht blind zu einem aktuellen Kontostand addiert werden: Anfangsbestand braucht einen Stichtag.
6. Backup- und Rückgängig-Logik für Kontoinhaber, Transfers und Importmetadaten erweitern; danach Tests mit fiktiven CSV-Dateien auf iPhone Safari.

Noch nicht implementiert: CSV-Import, Personen-/Transfermodell, wiederkehrende Einnahmenpläne. Keine Bankanbindung geplant.

## 2026-11-18 – Interne Umbuchungen (erste Umsetzung)

Commit `178e200`: In der Kontenverwaltung können manuelle interne Umbuchungen mit zwei verschiedenen vorhandenen Konten, Betrag, Datum und optionaler Notiz erfasst und wieder gelöscht werden. Die Transferdatensätze liegen separat in `data.transfers`; `accountMovement` berücksichtigt sie mit negativem Betrag am Quellkonto und positivem Betrag am Zielkonto. Monats-Einnahmen und -Ausgaben werden weiterhin nur aus tatsächlichen `data.entries` berechnet; Transfers verändern daher keine Haushaltssummen. Ein Konto mit bestehenden Transfers kann nicht gelöscht werden. Die bestehende Backup-Prüfung validiert die Transferstruktur, ältere Backups ohne Transfers bleiben zulässig. Statische Prüfungen in `scripts/check-pwa.cjs` (`7f09528`). **Offen:** Transfers bearbeiten, echte CSV-Importvorschau, Stichtagslogik für historische Kontostände, dynamische und iPhone-Safari-Tests. Keine echte Überweisung.

## 2026-11-18 – CSV-Umsätze: lokale, nicht buchende Prüfansicht

**Erledigt auf Branch `feature/csv-local-preview-2026-11-18`:**
- Unter **Mehr → Konten** neue CSV-Vorschau als reine clientseitige Dateiverarbeitung (`public-demo/csv-preview.js`) ergänzt; eine CSV-Datei wird weder hochgeladen noch gespeichert und verändert keine Haushaltsdaten.
- Maximal 1 MB, 3000 Datenzeilen, 40 Spalten und 500 Zeichen je Feld; parserseitige Ablehnung kaputter Quoting-Strukturen, lokale Beträge in ganzzahligen Cents und gültige Kalendertage.
- Freie Auswahl von Semikolon, Komma oder Tabulator und ausdrückliche Spaltenzuordnung für Buchungsdatum, Verwendungszweck, signierten Betrag oder getrennte Soll-/Haben-Spalten. Kein automatisches Erraten bankabhängiger CSV-Header.
- Auswahl eines bestehenden Haushaltskontos und eines Endmonats mit angezeigtem Drei-Monats-Fenster; getrennte Kennzeichnung `Neu`, `Duplikatverdacht`, `Transferverdacht`, `Planvorschlag`, `Unklar` und `Außerhalb Zeitraum`. Keine automatische Entscheidung bei Unsicherheit.
- Unit-Testdatei `scripts/csv-preview.test.cjs` und CI-Aufruf in `.github/workflows/project-quality.yml` ergänzt; Syntaxcheck für neues Browser-Skript. **CI bestätigt:** Push [44255371529](https://github.com/cstaudy/Haushaltsapp/actions/runs/44255371529) und PR [44255396439](https://github.com/cstaudy/Haushaltsapp/actions/runs/44255396439) erfolgreich (Backend, PWA/JavaScript-Syntax, CSV-Tests). **Gerätetests weiterhin offen.**
- `public-demo/service-worker.js` lädt das neue Skript offline mit neuem Cache-Namen.

**Nicht erledigt / als Nächstes:**
1. Erfolgreichen CI-Status des PR nachweisen und manuelle Safari-/Android-Tests mit ausgedachten CSV-Dateien durchführen; Fehlerszenarien (Kodierung, Dezimalzeichen, Zeilenumbrüche, leere Daten) abdecken.
2. Stichtagsmodell für Konto-Anfangssaldo, Kontoauszug-Zeiträume und schreibgeschützte Importmetadaten festlegen. Keine historischen Bankumsätze unkontrolliert auf den aktuellen Kontostand aufaddieren.
3. Eindeutige, persistente Import-IDs und Quellfingerprints, Duplikatabgleich über wiederholte Importe, explizite Vorschau-Freigabe und sichere Undo-/Backup-Logik vor **jedem** echten CSV-Import entwickeln.
4. Buchungen aus Kontoauszügen niemals als zusätzliche Einnahmen/Ausgaben zählen, wenn sie bereits als Beleg- oder manuelle Buchung vorhanden sind; interne Transfers nie als Haushaltsaufwand.
5. Nur fiktive Daten in der Demo; echte Kontodaten, Bank-Login und Online-Bankanbindung bleiben ausgeschlossen.

### Fortsetzung 2026-11-18 – Kodierung, doppelte CSV-Zeilen und Startsaldo
- Zeichensatz-Auswahl UTF-8, Windows-1252, ISO-8859-1 für ältere Bankexporte; ungültige UTF-8-Daten werden ausdrücklich abgelehnt.
- Identische CSV-Umsätze innerhalb eines Imports erhalten `Duplikatverdacht` statt mehrfach `Neu`.
- Optionaler, nur für die Vorschau gültiger Startsaldo-Stichtag: ältere und stichtagsgleiche Umsätze werden als `Vor Startsaldo` markiert. Keine Speicherung, kein Schreibimport.
- Zusätzliche Regressionstests für Kodierung, CSV-interne Duplikate und Stichtagsgrenze.
- Offen: persistente Quellidentität, sichere Rückabwicklung, Stichtagsdatenmodell und bestätigter Import.

### 2026-11-18 – CSV-Beträge gegen stille Fehlinterpretation gehärtet

Code-Review der lokalen, nicht buchenden CSV-Vorschau: Die bisherige Betragsfunktion entfernte EUR/€ und Leerzeichen auch zwischen Ziffern. Dadurch konnten defekte Bankwerte (z. B. 12EUR34 oder 1 2,50) zu gültig scheinenden Cents werden. Die Prüfung akzeptiert Währungssymbole jetzt nur am Anfang oder Ende (auch nach einem Vorzeichen) und Leerzeichen als Tausendertrenner nur in vollständigen Dreiergruppen; mehrdeutige Eingaben bleiben Unklar. Positive und negative Eurobeträge mit regulärer Tausendertrennung bleiben unterstützt. Regressionstests schützen die Einlesegrenze und den schreibgeschützten Importplan. Keine Buchungen, Saldenänderung, Produktivfreigabe oder echte Finanzdaten. iPhone-/Android-Praxistests weiter offen.


## 2026-11-18 – Fremdwährungen in kopierten PDF-Tabellen strenger abweisen

- Der lokale PDF-**Text**adapter lehnt explizite Fremdwährungsüberschriften nun auch ohne Klammern ab (z. B. `Betrag USD`, `Betrag in USD`, `Umsatz CHF`, `Amount GBP`). Auch bei einer unklaren Datumsüberschrift wird die fremde Währung nicht als Euro verarbeitet.
- Regressionstests prüfen die Ablehnung einschließlich der nicht buchenden Monatsvorschau sowie weiterhin zulässige EUR-Beträge.
- Keine Binär-PDF-Extraktion, kein OCR, keine Änderung von Buchungen/Kontoständen und keine Freigabe für echte Finanzdaten.
- CI-Stand bei Umsetzung: Run `44409086955` meldet beide Jobs als `failure`, aber die Verbindung liefert keine Jobschritte, Logs oder Artefakte; Ursache und vollständiger Teststatus bleiben ungeklärt.

## 2026-11-19 – Release-10-Kandidat: Finanzplan enthält variable Budgets

- [x] Separate variable Kategorienbudgets in die geplanten Monatsausgaben der Finanzansicht aufnehmen, ohne Buchungen oder Kontostände zu verändern (`9e320d4`).
- [x] Planüberschuss und Sechsmonatsprognose über denselben gemeinsamen Summenhelfer berechnen (`9e320d4`).
- [x] Statische Rechen-Regression mit rein erfundenen Centbeträgen ergänzen; Offline-Cache-Version aktualisieren (`43fa7e3`, `349e6ae`).
- [x] Übergabe und Entwicklungsplan fortschreiben.
- [ ] Tatsächliche Node-/PWA-Tests und GitHub-Actions-Status belegen; CI-Issue #7 bleibt offen.
- [ ] Monatsplan und Prognose mit und ohne variable Budgets in iPhone Safari prüfen; keine echten Finanzdaten verwenden.
- [ ] Nach Testfreigabe Pull Request mergen und sichere Veröffentlichung im bestätigten Render-Workspace prüfen. **Stand jetzt: nicht live.**

**Produktgrenze:** Geplante Fixkostenanteile und variable Budgets sind keine Geldbewegungen; Ist-Werte kommen nur aus gebuchten Einträgen. Private Zwei-Personen-Synchronisierung, sichere Backups und reale Geräteabnahme bleiben eigenständige offene Themen.

## 2026-11-20 – Binär-Staging: isolierter Browsertest (neuer Prüfzweig)

**Branch:** `test/phase1-binary-staging-browser-check-2026-11-20` (von `docs/phase1-sicherung-uebergabe-2026-11-19`, nicht gemergt). **Code-Commits:** `da78689c`, `bd6bc0ac`, `598c936e`, Syntax-/Testdatei-Korrektur `4c1205c4`, CI-PR-Trigger `0e59c6a0`.

**Dateien:** `public-demo/tests/backup-v4-binary-staging-manual.html`, `tests/backup-v4-binary-staging-browser-page.test.cjs`, `.github/workflows/phase1-isolated-tests.yml`, Bericht `docs/PHASE1-BINAER-STAGING-BROWSERTEST-VORBEREITET.md`, diese beiden Projektstatusdateien.

**Ergebnis:** Manuelle Browser-Testseite verwendet die echten bestehenden Manifest-/Store-/Staging-Module, aber ausschließlich den neuen separaten Test-DB-Namen mit fiktiven Blobs. Testpfad: Schreiben, Reload, echte IndexedDB erneut lesen, Prüfsummen-/Metadatenkontrolle, vorsätzliche Blob-Veränderung, Ablehnung durch `load()` und `clear()`, isolierte Bereinigung. Drei statische Node-Tests für sichere Testgrenze/Syntax/Bedienelemente ergänzt. Die JavaScript-Syntax der Inline-Seite und der Testdatei wurde vorab geprüft; **keine echte Browserausführung oder verifizierter vollständiger Node-/CI-Testlauf**. Der allgemeine Qualitätsworkflow meldete Fehler (Run `44696164079`), aber seine Jobschritte/Logs waren nicht abrufbar; die Ursache bleibt unbestimmt.

**Risiken und Grenzen:** Die Testseite ist keine App-Integration; keine Aussage über Quota, Abbruch, Crash, Wiederanlauf nach Unterbrechung, Multi-Tab, Verschlüsselung oder iPhone-Safari. Der bisherige 51/51-Lauf beruhte auf simulierten IndexedDB-Transaktionen. Keine echten Finanzdaten, kein `main`-Merge oder Render-Deploy.

**Unmittelbar nächster Schritt:** `node --test tests/backup-v4-*.test.cjs` unter Node 22 auf vollständig verifiziertem Checkout ausführen; dann isolierte HTML-Seite im Browser-Testprofil via localhost bedienen, Screenshots/Fehler/Browser-Version dokumentieren und anschließend mit Recovery-V2-Journal und Start-Sperre gegen echte IndexedDB testen. Erst nach weiteren Gate-Prüfungen Phase 1 abschließen.
## Phase 1.4h - Isolierte Erprobung von @noble/hashes 2.4.0 (2026-11-23)

- In `tests/backup-v4-hash-lab/` wurde ein separater, privater Node-Testpfad mit exakt `@noble/hashes@2.4.0` und reproduzierbarem `package-lock.json` angelegt. Der produktive Binary-Manifest-Pfad bleibt unveraendert.
- Die Paketmetadaten wurden ueber npm Registry geprueft: MIT, keine Laufzeitabhaengigkeiten, Node >=20.19.0, Registry-Tarball mit dokumentierter Integritaet. `npm audit --omit=dev` meldete 0 bekannte Schwachstellen.
- Der isolierte inkrementelle SHA-256-Pfad vergleicht `sha256.create().update(...).digest()` bytegenau mit `crypto.subtle.digest('SHA-256', ...)`: 5/5 Tests bestanden. Geprueft wurden leere Daten, Slice-Grenzen, synthetische grosse Blobs, Byteaenderung, Lesefehler, Abbruch und ungueltige Chunks.
- Die Bibliothek ist noch nicht in das Binary-Manifest integriert. Es gibt keinen Download, keinen Restore und keine Passwortableitung; Argon2id bleibt BLOCKED und PBKDF2 bleibt unaktiviert.
- Browser-Build-, Expo- und Hermes-Ausfuehrung wurden in dieser Umgebung nicht nachgewiesen. Der Testpfad nutzt Node 24.19.0; ein echter Browser-/Hermes-Test bleibt NOT_RUN.
- Speicherbefund: Der getestete Lesepfad verwendet 64-KiB-Slices und den inkrementellen Hashzustand; der Test erzwingt, dass `source.arrayBuffer()` nicht aufgerufen wird. Das beweist keine konstante Gesamtspeichernutzung des Exporters, da Manifest-/Exportmodule weiterhin vollstaendige Snapshots halten koennen.


## Phase 1.4i - Browsernachweis vor Manifestintegration (2026-11-23)

Die geforderte echte Browserpruefung konnte in dieser Arbeitsumgebung nicht gestartet werden: Es war kein nutzbares Cloud-Desktop-/Browser-Tool verfuegbar und der bisherige lokale Arbeitsordner war nicht vorhanden. Deshalb wurde der bestehende Binary-Manifest-Hashpfad nicht geaendert und @noble/hashes nicht in den Produktionspfad importiert.

Status: Browser-/IndexedDB-Test **NOT_RUN**; Expo-/Hermes-Test weiterhin **NOT_RUN**. Es gab in diesem Arbeitspaket keinen neuen Manifest-, UI-, Download-, Restore-, Mobile- oder Backend-Code. Der letzte isolierte Nachweis bleibt das Phase-1.4h-Labor mit 5/5 PASS; er ersetzt keinen echten Browsernachweis.

Naechste Voraussetzung: vollstaendiger Arbeitscheckout, erreichbare Browserlaufzeit mit bestehender Projektseite und ein reproduzierbarer Test der Bibliotheksladung, Slice-Lesung und bytegleichen Manifest-Hashes. Erst nach diesem Nachweis darf die interne Manifestintegration erneut geprueft werden. production_ready bleibt false; Argon2id bleibt BLOCKED und PBKDF2 unaktiviert.

## Phase 1.4j - Lokale Browserumgebung geprueft (2026-11-23)

Der angegebene VS-Code-Pfad ist nicht erreichbar und enthaelt keinen `.git`-Checkout. Die vorhandene temporaere Arbeitskopie ist ebenfalls kein Git-Checkout. `git` und Playwright sind nicht verfuegbar. Node `v24.19.0` und npm `11.17.0` sind verfuegbar.

Microsoft Edge ist lokal vorhanden: `Microsoft Edge 158.0.4370.33`. Ein isolierter lokaler HTTP-Testserver und eine synthetische Hash-/IndexedDB-Testseite wurden vorbereitet, aber der echte Browserlauf konnte nicht abgeschlossen werden. Der erste headless Start brach vor dem Seitentest mit `GPU process isn't usable` ab. Ein gezielter softwarebasierter/in-process-GPU-Lauf und ein Smoke-Test lieferten innerhalb des Zeitlimits keinen DOM-Abschluss.

Status: Browserhash-/IndexedDB-Test **BLOCKED/NOT_RUN**. Es wurde kein Browser-PASS behauptet. Keine Installation zusaetzlicher Browserpakete, kein Deployment und keine Manifestintegration. Naechste Voraussetzung ist eine interaktiv oder headless nutzbare Edge-/Chromium-Umgebung ohne die lokale GPU-/Prozessinitialisierungsblockade sowie ein vollstaendiger Git-Checkout. `production_ready` bleibt `false`.

## Phase 1.4t - Fail-closed-Konsistenzpruefung vor verschluesselter Rueckgabe (2026-11-23)

- `exportEncryptedBrowser()` verifiziert die tatsaechlich serialisierten Foto- und Dokumentbytes vor der Chunk-Erzeugung erneut gegen das bestehende Binary-Manifest.
- Abweichende Bytes, Groessen, IDs, Reihenfolgen, Dokumentmetadaten, fehlende Dateien und Lesefehler brechen den Export ohne Container-Rueckgabe ab. Das Backupformat und der sichtbare v3-Pfad bleiben unveraendert.
- Regressionen: gezielt 38/38 PASS; gesamter lokaler Backup-v4-/Security-/Recovery-Lauf 263/263 PASS, jeweils Exit 0.
- Speichergrenze: Die zweite Verifikation dekodiert den Payload erneut und baut temporaere Verifikationsgruppen auf. Die Pipeline puffert weiterhin Snapshots, Blobbytes, Base64-JSON und Chunks; `production_ready: false` bleibt bestehen.

## Phase 1.4w - Lokaler SHA-256-ESM-Vendorpfad (2026-11-23)

- `@noble/hashes@2.4.0` wurde fuer den isolierten Browserpfad lokal und unveraendert vendort: `sha2.js`, `_md.js`, `_u64.js`, `utils.js` sowie MIT-Lizenz und `INTEGRITY.json`.
- Node-Pruefung: 3/3 Vendor-Tests PASS; gesamter Backup-v4-/Security-/Recovery-Lauf: 266/266 PASS. Der lokale HTTP-Server liefert HTML und ESM mit Status 200 und weist einen Traversalpfad mit 404 ab.
- Der Nutzer bestaetigte den manuellen interaktiven Microsoft-Edge-158-Test der neuen Seite mit 3/3 PASS (WebCrypto, Blob-Slices, manipulierte Bytes). Dies ist ein Nutzer-Nachweis, kein von Codex selbst ausgefuehrter Browserlauf.
- Der produktive UMD-/Manifest-/Export-/Chunkpfad bleibt unveraendert; Argon2id bleibt BLOCKED, PBKDF2 unaktiviert und `production_ready: false` bestehen.

## Phase 1.4y - Inkrementelle SHA-256-Manifestintegration (2026-11-23)

- Der UMD-Manifestcodec akzeptiert jetzt einen expliziten `hashProvider` mit `hashMode: 'incremental'`. Der Browser-Export weist den Legacy-Puffermodus ab; es gibt dort keinen stillen Rueckfall auf `blob.arrayBuffer()` zur Hashbildung.
- Der lokale `@noble/hashes@2.4.0`-Provider liest ueber begrenzte `Blob.slice()`-Abschnitte. Identische Daten erzeugen weiterhin dieselbe Manifeststruktur und dieselben SHA-256-Werte.
- Geprueft: Provider-/Manifest-/Exporttests sowie Abbruch, Lesefehler, Groessenabweichung, Hashgleichheit und Fail-closed-Konsistenz. Gesamtlauf: **271/271 PASS**, Exit-Code 0.
- Der Nutzer bestaetigte manuell in Microsoft Edge 158 den UMD-Manifestlauf mit explizitem ESM-Provider und WebCrypto-Hashgleichheit: **2/2 PASS**. Dies ist als Nutzer-Nachweis dokumentiert, nicht als Codex-eigener Browserlauf.
- Vollpufferungen bestehen weiterhin in `wirePayload()`, Base64-/JSON-Aufbau, Chunklisten und der spaeteren Verifikation; `production_ready: false` bleibt bestehen.

## Phase 1.5a - Kanonischer isolierter Payload-Streaming-Serializer (2026-11-23)

- `public-demo/backup-v4-payload-stream-serializer.js` erzeugt den Browser-v4-Payload als begrenzte Async-Byteabschnitte. Der Pfad ist isoliert und nicht mit `backup-v4-browser-export.js` verbunden.
- Die Bytefolge wurde gegen die bisherige `JSON.stringify()`-/`TextEncoder`-Referenz verglichen. Feldreihenfolge, JSON-Escaping, UTF-8, Base64url, Unicode, mehrere Foto-/Dokumentdateien, Dokumentmetadaten und leere Gruppen sind bytegleich.
- Die Quelldateien werden ausschließlich über begrenzte `Blob.slice()`-Abschnitte gelesen. Ein vollständiger Quell-`arrayBuffer()`-Aufruf ist im Test verboten und wird nicht verwendet. Der Serializer benötigt einen injizierten SHA-256-Provider und prüft jede Datei gegen das übergebene Binary-Manifest.
- Fail-closed getestet: geänderte Bytes oder Größen, fehlende/vertauschte Dateien, Metadatenabweichungen, Lesefehler, Abbruch, Größenlimits und leere Binärdateien. Leere Gruppen werden als `files:[]` bytegleich serialisiert; leere Dateien bleiben entsprechend der Manifestregeln abgewiesen.
- Tests: isoliert **9/9 PASS**; vollständiger verfügbarer Backup-v4-/Security-/Recovery-Lauf einschließlich Serializer **280/280 PASS**, Exit-Code 0. Syntaxprüfungen mit `node --check` bestanden.
- Speichergrenze: Binärlesungen und Serializer-Ausgaben sind begrenzt; der Testpfad misst maximal 19-Byte-Slices bei synthetischen Testdaten. Für den Bytevergleich materialisiert nur der Testcollector den Gesamtoutput. Statische JSON-Teilbereiche werden weiterhin je Teilbereich durch `JSON.stringify()` erzeugt.
- Die produktive Chunkpipeline, `wirePayload()`, Base64-/JSON-Aufbau, Chunklisten und Verifikation bleiben unverändert und puffernd. Der Serializer ist daher nicht produktionsintegriert und nicht als vollständige Streamingpipeline freigegeben; `production_ready: false` bleibt bestehen.
## Phase 1.5b - Isolierter Async-Chunk-Adapter (2026-11-23)

- `public-demo/backup-v4-async-chunk-adapter.js` wandelt eine replaybare Async-Bytequelle in begrenzte v4-Chunks um. Der Adapter ist nicht an Export, Manifest oder UI angeschlossen.
- Der erste Durchlauf erzeugt Chunkanzahl, Indizes, Größen und SHA-256-Hashes über die bestehende `backup-v4-chunks.js`-Schnittstelle. Der zweite Durchlauf liefert eine frische Async-Quelle und wird vom bestehenden `encryptChunks()` vor AES-GCM gegen das erste Manifest geprüft.
- Wiederverwendete Iteratoren werden bereits vor der zweiten Verarbeitung fail-closed abgewiesen. Änderungen von Bytes oder Länge, vertauschte/fehlende Quellen, Abbruch und Lesefehler liefern keinen Container.
- Die bestehende AES-GCM-Funktion erzeugt weiterhin Nonces und AAD unverändert. Identische Eingaben erzeugen dasselbe Chunkmanifest und dieselben AAD-Bindungen; die Nonces bleiben pro Verschlüsselung zufällig.
- Adaptertests: **8/8 PASS**; vollständiger verfügbarer Backup-v4-/Security-/Recovery-Lauf: **288/288 PASS**, Exit-Code 0. Syntaxprüfungen mit `node --check` bestanden.
- Speichergrenze: Der Adapter hält nur den aktuellen Klartextchunk und kleine Zusammenführungsdaten. `encrypted[]` sammelt weiterhin alle verschlüsselten Chunks; vollständige Streamingfähigkeit ist daher nicht erreicht. `production_ready: false` bleibt bestehen.
## Phase 1.5c - Isolierter Streaming-End-to-End-Nachweis (2026-11-23)

- `tests/backup-v4-streaming-e2e.test.cjs` verbindet ausschließlich im Testharness den kanonischen Streaming-Serializer, den Async-Chunk-Adapter, den inkrementellen Manifestprovider, die bestehende AES-GCM-Schicht und `verifyEncryptedBrowser()`.
- Der Streamingpfad erzeugt seine Bytes ausschließlich über `serializer.serialize(snapshot)` und verarbeitet die Quelle in zwei Durchläufen. Der bisherige vollpuffernde Export wird nur in `fullPayloadBytes()` als Bytevergleichsoracle verwendet.
- Der synthetische Positivfall umfasst zwei Fotos mit insgesamt 9 MiB und ein Dokument. Payloadbytes und Chunkmanifest sind bytegleich zum bisherigen Export; Fotos, Dokumentbytes und Metadaten stimmen nach bestehender Verifikation überein.
- Spezifische Negativassertions prüfen Manifestabweichungen, fehlende Payloaddateien, Abbruch, Lesefehler, wiederverwendete Async-Quellen, Chunkmanifestbindung, Ciphertextauthentifizierung und falsche Containerbindung. Kein fehlerhafter Container wird zurückgegeben.
- E2E-Harness: **4/4 PASS**. Vollständiger verfügbarer Backup-v4-/Security-/Recovery-Lauf einschließlich Harness: **292/292 PASS**, Exit-Code 0. `node --check` bestanden.
- Speichergrenze: Der Referenzoracle und die Verifikation erzeugen absichtlich vollständige Testpuffer. Im Streamingpfad bleiben `encrypted[]`, Containerassemblierung und die bestehende vollpuffernde Verifikation bestehen. Es wurde keine produktive Streamingintegration vorgenommen; `production_ready: false` bleibt bestehen.

## Phase 1.5d - Kontrollierte Integration des internen verschlüsselten Browser-v4-Exports (2026-11-23)

- `exportEncryptedBrowser()` verwendet jetzt verpflichtend den explizit injizierten `backup-v4-payload-stream-serializer.js` und `backup-v4-async-chunk-adapter.js`. Fehlende oder unvollständige Streamingabhängigkeiten werden fail-closed abgewiesen; der alte vollpuffernde `wirePayload()`-Pfad ist dort nicht mehr erreichbar.
- `exportBrowser()` erstellt weiterhin den Snapshot und das inkrementelle Binary-Manifest. Der Serializer erzeugt in beiden Durchläufen dieselben kanonischen Payloadbytes aus den Snapshot-Referenzen und prüft Foto-/Dokumentbytes, Größen, IDs, Typen und Dokumentmetadaten jeweils gegen das ursprüngliche Manifest.
- Der erste Adapterdurchlauf erstellt das Chunkmanifest. Der zweite Durchlauf prüft jeden Chunk vor AES-GCM gegen Index, Größe und SHA-256; bestehende AAD-/Containerbindungen und Nonce-Erzeugung bleiben unverändert. Manipulationen, Quellenänderungen, Abbruch und Lesefehler liefern keinen Container.
- Nachweis: Browser-Export-Integration **16/16 PASS**, Streaming-E2E **4/4 PASS**, gesamter verfügbarer Backup-v4-/Security-/Recovery-Lauf **292/292 PASS**, jeweils Exit-Code 0; Syntax- und Diffprüfungen bestanden.
- Die E2E-Referenz ist test-only und nicht Teil des Produktionspfads. Vollständige Puffer bleiben in `encrypted[]`, der Containerassemblierung und `verifyEncryptedBrowser()`; Snapshots, JSON-/Base64-Verifikation und weitere Adapterpuffer bestehen ebenfalls. Daher bleibt `production_ready: false`.
- Echte Browser-, Expo-, Hermes-, Android- und iOS-Gerätetests wurden in diesem Arbeitspaket nicht ausgeführt und bleiben **NOT_RUN**; Argon2id bleibt **BLOCKED**.

## Phase 1.5e - Manueller Edge-Nachweis des verschlüsselten Browser-v4-Streamingexports (2026-11-23)

- Der isolierte Harness unter `public-demo/tests/backup-v4-encrypted-streaming-manual.html` verwendet den tatsächlich integrierten `exportEncryptedBrowser()`- und den bestehenden `verifyEncryptedBrowser()`-Pfad. Er lädt die UMD-/ESM-Module ausschließlich lokal und verwendet nur synthetische Haushalts-, Foto- und Dokumentdaten.
- Der Nutzer bestätigte den manuellen Lauf per Screenshot in Microsoft Edge **158 unter Windows**: **10 PASS, 0 FAIL, 1 NOT_RUN**. PASS umfasst den verschlüsselten Export mit bestehender Verifikation sowie neun spezifische Negativfälle für Provider, Quellenänderungen, Lesefehler, Abbruch, Ciphertext und Containerbindung. Der einzige NOT_RUN-Fall betrifft Android-/iOS-Gerätetests. Dies ist ausdrücklich ein Nutzer-Nachweis und kein von Codex ausgeführter Browserlauf.
- Der lokale HTTP-/MIME-/Traversal-Test bestand: Testseite und lokale `.js`-/`.mjs`-Module 200 mit JavaScript-/HTML-MIME-Typ, Traversal 404. Der vollständige verfügbare Node-Lauf einschließlich Harness bestand mit **295/295 PASS**, Exit-Code 0.
- Die verbleibenden Speichergrenzen sind unverändert: `encrypted[]`, Containerassemblierung und `verifyEncryptedBrowser()` puffern vollständige Daten; `production_ready: false` bleibt bestehen. Expo-, Hermes- und native Geräteabnahme bleiben **NOT_RUN**, Argon2id bleibt **BLOCKED**.

## Phase 1.5g - Isolierter EncryptedChunkSink-Vertrag (2026-11-23)

- `public-demo/backup-v4-encrypted-chunk-sink.js` definiert einen ausschließlich In-Memory arbeitenden Sink mit `begin`, getrennten `accept`-/`store`-Stufen, `write`, `complete`, `abort`, `cleanup` und `result`. Die Zustände sind `pending`, `complete` und `aborted`; Staging-IDs werden nicht wiederverwendet.
- Der Sink erzwingt die AES-GCM-Prüfung selbst über das unveränderte `containerCrypto.decrypt()` mit einem nicht exportierbaren AES-256-GCM-Key. Danach werden Plaintext-Größe und SHA-256 gegen das bestehende Chunkmanifest geprüft. Eine beliebige positive Callback-Rückgabe ist nicht mehr ausreichend und wird nicht als Sicherheitsvertrag verwendet.
- Vor `complete()` ist kein Container über `result()` sichtbar. Fehlende, doppelte, vertauschte oder falsch gebundene Chunks, Nonce-Kollisionen bereits während `accept()` sowie Schreib-/Quota-Fehler, Abbruch und Abschlussfehler führen zu keiner Freigabe. `complete()` assembliert erst nach vollständiger Prüfung über die bestehende Containerstruktur.
- Sinktests: **13/13 PASS**. Vollständiger verfügbarer Backup-v4-/Security-/Recovery-Lauf einschließlich Sink: **308/308 PASS**, Exit-Code 0. Der In-Memory-Sink beweist keine Speicheroptimierung; ein persistenter Sink benötigt eigene Transaktions-, Cleanup-, Quota- und Recovery-Regeln.
- Keine IndexedDB-/OPFS-Anbindung und keine produktive Exportintegration. Wiederaufnahme nach Reload ist nicht freigegeben; Speicheroptimierung und native Tests bleiben offen. `production_ready: false`, Argon2id **BLOCKED**.

## Phase 1.5h - Isolierte Zwei-Pass-Sink-Integration (2026-11-23)

- `public-demo/backup-v4-sink-two-pass-integration.js` verbindet ausschließlich isoliert den bestehenden Async-Chunkadapter, `backup-v4-chunks.js` und den EncryptedChunkSink. Der erste Durchlauf erstellt das Chunkmanifest; der zweite Durchlauf validiert jeden Klartextchunk über `encryptChunks()` gegen dieses Manifest, verschlüsselt ihn mit dem unveränderten AES-GCM-Modul und übergibt ihn unmittelbar an `sink.write()`.
- `encryptChunks()` ist ein Async-Generator: Pro Iteration wird genau ein Klartextchunk geprüft und ein einzelner Ciphertext erzeugt. Der neue aufrufende Pfad baut keine `encrypted[]`-Liste auf. Der Sink authentifiziert jeden Chunk weiterhin selbst, einschließlich AAD-/Manifestbindung, Plaintextgröße, SHA-256 und Nonce-Eindeutigkeit; Nonce-Kollisionen werden auch zwischen `accept()` und `store()` erkannt.
- Der erfolgreich abgeschlossene synthetische Container wurde mit der bestehenden `verifyEncryptedBrowser()`-Logik geprüft; künstliche Foto-, Dokument- und Metadatenreferenzen blieben korrekt. Negative Integrationstests decken Quellenänderungen, fehlende/vertauschte/manipulierte Chunks, falsche Bindungen, Nonce-Kollisionen, Abbruch und Lesefehler im zweiten Durchlauf, Schreib-/Quota-/Abschlussfehler, Cleanup und Async-Quellenwiederverwendung ab.
- Syntax- und isolierte Integrationstests: **6/6 PASS**. Vollständiger verfügbarer Backup-v4-/Security-/Recovery-/Hash-Lauf einschließlich neuem Harness: **314/314 PASS**, Exit-Code 0. Die Verifikation lief in Node mit synthetischen Daten; dies ist kein neuer echter Browsertest.
- Der Aufrufer sammelt kein `encrypted[]`; der In-Memory-Sink und `assemble()` halten weiterhin alle verschlüsselten Chunks, und `verifyEncryptedBrowser()` puffert weiterhin entschlüsselte Nutzdaten. Eine produktive Speicheroptimierung ist nicht nachgewiesen. Keine produktive Sink-Anbindung, keine IndexedDB-/OPFS-/Dateisystemanbindung, keine Wiederaufnahme nach Reload; Browser-, Expo-/Hermes- und native Gerätetests dieses Pakets bleiben **NOT_RUN**, Argon2id bleibt **BLOCKED**, `production_ready: false`.

## 2026-11-25 – Isolierte Neon-Cloud-Storage-V1 übernommen

Das bereitgestellte Paket `haushaltsapp-cloud-v1` wurde kontrolliert in den bestehenden Checkout übernommen. Neu integriert sind der deaktivierte Metadatenadapter unter `backend/cloud-storage/`, die 10 isolierten Adaptertests, die bereits angewandte SQL-Referenzmigration und der synthetische SQL-Sicherheitsnachweis. Die unveränderte Paketkopie bleibt als Prüfkopie erhalten.

Der bestehende SQLite-Backendpfad und die Haushalts-/Finanzlogik wurden nicht ersetzt. Der Adapter verwendet ausschließlich serverseitig aufgelöste Identitäten, transaktionslokales `haushaltsapp.actor_id`, parametrisierte Abfragen und die erzwungene PostgreSQL-RLS-Isolation. Es gibt weiterhin keine HTTP-Routen, S3-Operationen, Downloads, Restore-Funktion oder produktive Aktivierung.

Die Migration `001-metadata.sql` wurde nicht erneut ausgeführt, weil sie laut Paket bereits auf `dev-cloud-storage` angewandt ist. Keine Dateien, echten Finanzdaten oder Zugangsdaten wurden übertragen. Die sichere Upload-Anbindung bleibt offen, bis Byte-/Hash-Verifikation über den tatsächlichen verschlüsselten Objektinhalt, Part-/Manifest-Abschluss, kurzlebige Backend-Berechtigungen und Fehler-/Quota-/Recovery-Tests implementiert und geprüft sind.

## 2026-11-25 – Regression, PostgreSQL-Treiber und lokaler verschlüsselter Storage-Vertrag

- Der lokale Stand wurde vor der Weiterarbeit nach `C:\Users\cstau\AppData\Local\Temp\haushaltsapp-dev-backup-20261125-185759` gesichert. Die unveränderte Paketkopie `haushaltsapp-cloud-v1/` blieb erhalten.
- Die neun ursprünglichen Regressionfehler wurden behoben: ein zeilenendenabhängiger Dashboard-Test und fehlerhaft doppelt kodierte deutsche Textstellen in Mobile/Savings. Tests wurden nicht entfernt, abgeschwächt oder übersprungen.
- Die aktuelle 69-Dateien-Suite unter `scripts/` und `tests/` endet mit **595/595 PASS**, **0 FAIL**, **0 SKIPPED**, Exit 0. Die Backend-Suite endet mit **53/53 PASS**; die Cloud-Komponentenprüfungen einschließlich persistentem Adapter mit **26/26 PASS**.
- Die dokumentierten **771/771** stammen aus einem historischen getrennten Aggregat (Mobile 259 + Backend 27 + Browser/Security/Recovery 485) und sind kein identischer aktueller Collector. Der aktuelle reproduzierbare Collector umfasst 69 Dateien und 595 Tests; Backend wird separat mit 49 Tests gezählt. Die frühere 585-Angabe war ein Zwischenstand eines anderen Umfangs.
- `pg@8.16.3` wurde exakt gelockt und mit `npm ci --ignore-scripts` installiert. Der Adapter erzwingt für entfernte PostgreSQL-Ziele `rejectUnauthorized: true`, entfernt URL-SSL-Overrides außer `application_name`, erlaubt unverschlüsselte Verbindungen nur lokal außerhalb von Production und bleibt auf `dev-cloud-storage`/`CLOUD_STORAGE_EXPERIMENTAL=1` begrenzt.
- Der lokale Storage-Vertrag ist standardmäßig deaktiviert. Er verschlüsselt vor Übertragung mit AES-256-GCM, nutzt private Bucket-Zuordnung, eindeutige `v1/<uuid>`-Pfade, serverseitige Identität, unveränderliche Objekte, Byte-/SHA-256-Prüfung, Idempotenz, atomare Backup-Freigabe und autorisierte Restore-Downloads. Es gibt keine öffentlichen URLs und keine automatische Löschung.
- Ein echter Neon-PostgreSQL-/Object-Storage-Upload wurde **NOT_RUN/BLOCKED**: `DATABASE_URL` und die getrennten Storage-Testbranch-Umgebungsvariablen liegen nicht vor; ein Lauf erfordert außerdem eine separate Freigabe. `001-metadata.sql` und `002-security-test.sql` wurden nicht erneut ausgeführt.

## 2026-11-25 – Abschlussvorbereitung für lokalen Commit und Neon-Test

- Die zuvor beauftragte IndexedDB-Sicherheitskorrektur ist vollständig enthalten: Journal- und Binär-Staging schreiben mit `add()` und schützen bestehende pending-/Staging-IDs vor Überschreiben. Der gezielte Lauf aus 13 Testdateien endete mit **109/109 PASS**.
- Die Paketkopie enthält vier byteidentische Dateien zur kontrollierten Übernahme (`001-metadata.sql`, `002-security-test.sql`, `boundary.cjs`, `boundary.test.cjs`). Sie bleibt auf ausdrückliche Vorgabe erhalten. Eine zusätzliche bestehende identische `icon.svg`-Kopie ist unabhängig vom Cloud-Paket.
- `.env.example` enthält ausschließlich Platzhalter. `.env`, `.env.*` und lokale Backend-Varianten bleiben durch `.gitignore` ausgeschlossen; nur `.env.example` ist erlaubt.
- `runtime-role.sql.example` bereitet eine separate, nicht privilegierte Login-Rolle vor. Kein Datenbank-Owner-Passwort wird im Backend oder Repository verwendet.
- `scripts/neon-cloud-storage-backup-test.cjs` vorbereitet den vollständigen synthetischen Ablauf: Finanzdaten, verschlüsselte Belege/Dokumente/Backup, private S3-Objekte mit `IfNoneMatch`, Read-back-Hash, atomare lokale Adapterfreigabe, Restore, falscher Schlüssel, Manipulation, unvollständiges Backup und fremde Identität. Standard ist **NOT_RUN**; keine automatische Löschung.
- Abschlussprüfungen: Gesamtregression **595/595 PASS**, Backend **53/53 PASS**, `npm audit --omit=dev --audit-level=high` **0 vulnerabilities**. Direkte Neon-Uploads bleiben **BLOCKED/NOT_RUN**, bis geschützte Testbranch-Variablen und die Ausführungsfreigabe vorhanden sind.

## 2026-11-25 – Neon-Testbranch freigegeben, Credentials fehlen noch

- `@aws-sdk/client-s3@3.1177.0` ist exakt gelockt; der Sicherheits-Audit meldet 0 Schwachstellen.
- Gegen den echten Neon-Host wurde mit einem synthetischen Platzhalterpasswort ein schreibfreier TLS-Test ausgeführt: `TLS_PASS_AUTH_REJECTED`. Das belegt die aktive Zertifikats-/Hostnamenprüfung ohne Datenzugriff.
- Die Login-Rolle `haushaltsapp_cloud_backend` ist ausschließlich Mitglied der NOLOGIN-Runtime-Rolle und besitzt keine Owner-/Superuser-Rechte. `persistent.cjs` nutzt keine Privilegieneskalation.
- Der End-to-End-Test wird erst nach lokaler Secret-Injektion gestartet. Vor jedem Upload prüft er die erforderlichen Verifikationsrechte; bei fehlendem `UPDATE`/Part-Insert endet er mit **BLOCKED** ohne Owner-Fallback und ohne automatische Löschung.
## 2026-11-25 - Neon-Korrekturpruefung und Restart-Restore

- Die Capability-Pruefung nutzt `has_column_privilege` fuer alle benoetigten INSERT-Spalten und `has_function_privilege` fuer atomare Statusfunktionen; pauschale Status-UPDATE-Rechte und Owner-Fallback sind ausgeschlossen.
- Der freigegebene Ablauf nutzt `prepareBackup`, pinned den S3-Client `@aws-sdk/client-s3@3.1177.0` aus `backend/node_modules`, validiert Projekt/Branch/Hosts/Region vor Netzwerkzugriff und verwendet eindeutige Run-IDs.
- Das verschluesselte synthetische Backup enthaelt Finanzdaten sowie vollstaendige Beleg- und Dokumentbytes. Nach Schliessen des ersten Pools erfolgt Adapter-/Pool-Neuinitialisierung, Restore ueber ein verschluesseltes Schluesselenvelope und bytegenauer Vergleich.
- Regressionen decken Wiederholung, Pfadkollision, DB-Fehler nach Object-Upload und das bewusste Ausbleiben automatischer Loeschung ab. Die unveraenderte Paketkopie bleibt erhalten.
- Nachweis: **598/598 PASS** Gesamtregression (70 Dateien), **56/56 PASS** Backend, **29/29 PASS** Cloud-Adapter, **15/15 PASS** gezielte Korrekturtests. Echter Neon-Upload: **BLOCKED/NOT_RUN** wegen fehlender geschuetzter Variablen und noch nicht bestaetigter minimaler Runtime-Rechte. Keine Migration, kein Deployment, kein Push, kein Merge.
# Neon-Testbranch-Anbindung – Status 26.11.2026

- PASS: Autorisierte Neon-MCP-Sitzung für Projekt `green-rice-05247782` und Branch `dev-cloud-storage` bestätigt; Branch ist `ready`.
- PASS: Region `aws-eu-central-1`, PostgreSQL 18 und Object Storage aktiviert; alle drei Buckets sind privat.
- PASS: `haushaltsapp_cloud_backend` ist LOGIN-fähig, nicht SUPERUSER/CREATEROLE/CREATEDB, NOINHERIT und NOBYPASSRLS; Mitgliedschaft nur in `haushaltsapp_cloud_runtime`.
- PASS: Testbranch-spezifische Minimalrechte für Part-INSERT sowie die atomaren `verify_file`-/`complete_backup`-Funktionen angewandt. Keine DELETE-Rechte, kein Owner-Fallback.
- PASS: Lokale Backend-Regression `56/56`.
- BLOCKED: Echter TLS-/S3-Backup-Lauf konnte wegen lokaler Netzwerk-Sandbox und fehlender sicherer Secret-Store-Übergabe nicht außerhalb der Sandbox ausgeführt werden. Keine Secrets gespeichert.

## Secret-Store-Automatisierung – 26.11.2026

- PASS: `scripts/start-neon-cloud-test.ps1` unterstützt Windows Credential Manager mit drei benannten Generic-Credentials und liest diese ohne Dateien oder Kommandoargumente.
- PASS: `-ValidateOnly` prüft Projektpfad, Git-Branch, Node.js, lokale Abhängigkeiten und PowerShell-Syntax ohne Netzwerkzugriff.
- BLOCKED: Die einmalige Befüllung des Windows Credential Managers darf nicht durch den Agenten aus MCP-Secretwerten simuliert werden. Dafür ist eine direkte geschützte Eingabe im lokalen Terminal erforderlich.

## Neon CLI und echter Cloud-Lauf – 26.11.2026

- PASS: Offizielle Neon CLI 9.10.0 per Browser-OAuth angemeldet; Profil `DEFAULT` liegt im Windows-Keyring.
- PASS: CLI-Provisionierung setzt das Passwort von `haushaltsapp_cloud_backend` zurück und verwendet ein vorhandenes gültiges Storage-Credential. Es wurde kein neuer Storage-Schlüssel erzeugt.
- PASS: S3-Zuordnung korrigiert: `token_id` ist `AWS_ACCESS_KEY_ID`; `s3_secret_access_key` ist `AWS_SECRET_ACCESS_KEY`. `api_token` wird nicht für S3 verwendet.
- PASS: Echter synthetischer Cloud-Test Exit-Code 0; vier private Objekte, Byte-/SHA-256-Prüfung, Download, Entschlüsselung, Restore und Benutzertrennung erfolgreich.
- PASS: Vollständige Regression 598/598 in 70 Testdateien. Die vorherigen 586/586 umfassten nur 67 CommonJS-Dateien; drei zusätzliche ESM-Dateien enthielten zusammen 12 Tests.

## Abschluss Cloud-Integration und Backup-Vorbereitung - 26.11.2026

- Der echte Neon-Testbranch-Lauf ist PASS. Vier private Objekte mit insgesamt 581 Bytes sowie der vollständige verschlüsselte Backup-Satz wurden ohne automatische Löschung geprüft.
- Die SQL-Abschlussfunktion prüft Manifest-Hash, Part-Lücken, Part-Status und Byte-Gesamtsumme atomar; der bestehende `complete`/`pending`-Widerspruch wurde durch Verifikation der beiden Parts behoben.
- Der standardmäßig deaktivierte Cloud-Backup-Kern ist vorbereitet: vollständiger Snapshot, Upload-Fortschritt, unterbrochene Backups, Intervall-/WLAN-Konfiguration, Speicherverbrauch, verschlüsselter Download sowie Restore-Vorschau und ausdrückliche Bestätigung.
- Die Wiederherstellung umfasst den Snapshot-Vertrag für Finanzdaten, Konten/Buchungen, Kategorien, Sparziele, Haushalte, Belege, Dokumente, Einstellungen, Outbox und Konflikte. Die erneute Download-/Entschlüsselungsprüfung verhindert die Nutzung eines alten Arbeitsspeicherzustands.
- Die mobile Schlüsselwiederherstellung ist als passphrasenbasierte, geräteunabhängige AES-GCM-Hülle vorbereitet; Windows Credential Manager wird nicht vorausgesetzt. Mobile und produktive Aktivierung bleiben deaktiviert.
- `-ValidateOnly` des Windows-PowerShell-Startskripts ist ohne Netzwerk und ohne Zugangsdaten PASS. Es verwendet ausschließlich direkte Neon-Ziele, TLS-Zertifikats-/Hostnamenprüfung und prozessgebundene Geheimnisse.
- Aktueller Regressionstand: **877/877 PASS**. Android-/iOS-Gerätetests, produktive UI-Aktivierung und Deployment sind NOT_RUN.

## Folgephase: Cloud-Backup-UI und SQL-Integrität - 26.11.2026

- SQL berechnet den Manifest-Hash unabhängig aus den gespeicherten Backup-Parts und sperrt die Backup-Zeile beim atomaren Abschluss. Nach `complete` sind Backup-Satz, Parts und verifizierte Backup-Objekte unveränderlich.
- Browser- und Mobile-Oberfläche sind hinter standardmäßig deaktivierten Flags vorbereitet: Sofortsicherung, Zeitplan, WLAN-only, Status, Fortschritt, Speicherverbrauch, Sicherungsliste, Schlüssel einrichten/prüfen und Restore-Vorschau.
- Der vollständige Snapshot deckt zusätzlich Budgets und wiederkehrende Buchungen ab. Restore bleibt an frischen Download, Integritätsprüfung, Vorschau und ausdrückliche Bestätigung gebunden.
- Neuer Regressionstand: **886/886 PASS**, gezielt **20/20 PASS**, Backend **56/56 PASS**. Mobile-Abhängigkeiten sind im Checkout nicht installiert; native Geräteabnahme ist NOT_RUN.
## Folgephase: versionierte Neon-Kompatibilität und plattformübergreifender Transport - 26.11.2026

## Abschlussprüfung Controller, Android-UI und Gerätewechsel - 26.11.2026

- **PASS:** Authentifizierter Snapshot-, Upload-, Listen-, Usage-, Recovery- und Restore-Controller ergänzt; UI-Aufrufe in `CloudBackupPanel` nutzen den Bearer-gebundenen Transport.
- **PASS:** AES-GCM-Implementierung verwendet portable Noble-Krypto mit Expo-Zufallsquelle als Hermes-Fallback. TLS-/Hostnamenprüfung bleibt im Transport unverändert aktiviert.
- **PASS:** Verschlüsselter synthetischer Android-UI-Lauf mit Upload, Fortschritt, Bytesummen, Schlüsselprüfung, Vorschau und ausdrücklicher Wiederherstellung. Cloud-Feature-Flag war nur im lokalen Testprozess aktiviert.
- **PASS:** Prozess-/Gerätewechsellogik als frische Controller-Instanz mit leerem lokalem Store, verschlüsselten Bytes und expliziter Schlüsselübergabe getestet.
- **BLOCKED:** Zweite frische Emulatorinstanz ließ sich nach erfolgreichem Login nicht stabil durch die komplette Recovery-UI bedienen; keine Aussage über einen vollständigen zweiten Geräte-UI-Lauf.
- **NOT_RUN:** Dokument-/Belegbyte-Restore in der App, solange Expo keinen verifizierbaren Symlink-Status liefert; der Adapter bleibt absichtlich fail-closed. Reale iOS-Ausführung unter Windows bleibt NOT_RUN.
- **PASS:** **927/927** in drei vollständigen Läufen; gezielte Controller-/Gerätewechseltests **6/6**. `npm audit` **0 vulnerabilities**, Expo Doctor **20/20**, Webexport **PASS**.

- **PASS:** Zwei bestehende vollständige Test-Backups bleiben unverändert als `manifest_version=1` lesbar und bestehen die unabhängige Legacy-Hash-Prüfung. Neue Backups verwenden ausschließlich Version 2; unbekannte Versionen werden abgewiesen.
- **PASS:** `complete_backup` sperrt die Backup-Zeile, berechnet den Hash je Version aus den registrierten Parts und akzeptiert keine nachträgliche Mutation. Die Triggerfunktion ist tabellenspezifisch, sodass `backup_id` nicht mehr für `file_objects` ausgewertet wird.
- **PASS:** Echter Neon-End-to-End-Test mit aktueller SQL-Version: direkter TLS-Host, private Storage-Objekte, verschlüsselter Upload/Download, Byte-/SHA-256-Prüfung, Entschlüsselung, Neustart-Restore und Benutzertrennung. Exit-Code 0; keine automatische Löschung.
- **PASS:** Browser- und Expo-Transport sprechen die authentifizierten Cloud-Routen an; unverschlüsselte Nutzdaten werden nicht akzeptiert. Cloud bleibt standardmäßig deaktiviert.
- **PASS:** Mobile-Abhängigkeiten installiert; Expo Doctor **18/18 PASS**, Expo-Webexport **PASS** inklusive `expo-sqlite`-WASM-Konfiguration.
- **PASS:** Gesamtsuite **917/917 PASS**, Backend **71/71 PASS**, Cloud-Transporttests **2/2 PASS**. `adb` 37.0.3 vorhanden.
- **NOT_RUN:** Echter Android-Gerätetest mangels angeschlossenem Gerät/Emulator. Echter iOS-Test unter Windows mangels Xcode/iOS-Simulator/Apple-Gerät. Keine produktive Aktivierung, kein Deployment, kein Push/Merge.
- **PASS:** Dauerhafte Freigabe für normale Pushes auf `integration/complete-haushaltsapp-consolidation` ist in `AGENTS.md`, Masterplan und Übergabe festgehalten. Force-Push, `main`, Deployment und Produktivmigration bleiben ausgeschlossen.
- **PASS:** Expo SDK **58.1.0** und kompatible Expo-Module installiert. Die 13 npm-Warnungen wurden analysiert; `image-size`/`postcss` wurden durch das SDK-Update behoben, `minimatch@11.0.1` beseitigt die verbleibenden Hinweise.
- **PASS:** `npm audit --omit=dev` meldet **0 vulnerabilities**.
- **NOT_RUN:** Android-Emulator-/UI-E2E und reale iOS-Ausführung bleiben bis zur verfügbaren Testinstanz offen.
- **PASS:** Android-Debug-Build und Emulator-Smoke-Test nach Metro-Verbindung erfolgreich. Cloud-UI ist erreichbar und im Default-Build sichtbar deaktiviert; kein Datentransfer.
- **PASS:** Vollständiger npm-Audit inklusive Entwicklungsabhängigkeiten: 0 vulnerabilities.
- **PASS:** Gesamtsuite im Wiederholungslauf 917/917 und Backend 71/71.

## Dateisystem- und Emulator-Folgepruefung - 26.11.2026

- **PASS:** `cloudBackupFileSystem.mjs` erzwingt einen privaten kanonisierten Expo-Root, generierte Haushaltsdateinamen sowie PDF/JPG/PNG-Endungen. Traversal, fremde Haushalte und Symlink-Ziele werden vor Lesen und Schreiben verworfen.
- **PASS:** Snapshot und Restore speichern bzw. pruefen Dateigroesse und SHA-256. Alle Dokumentbytes werden vor SQLite-Aenderungen validiert; nach dem Schreiben erfolgt ein Read-back-Hash. Ein absichtlicher Schreibfehler hinterlaesst keine SQLite-Aenderung.
- **PASS:** Zieltests fuer Dateibridge und lokalen Adapter **5/5**.
- **PASS:** Android-Emulator 1: Upload, Usage (**2409 Bytes**), Liste, Vorschau und bestaetigter Restore (**17 synthetische Datensaetze**). Emulator 2 nach `pm clear`: Login, Navigation, Recovery-Key-Einrichtung, Upload, Liste und Usage (**4818 Bytes**) erfolgreich.
- **BLOCKED:** Der Cross-Device-Restore des ersten Backup-Satzes bleibt bis zur geschuetzten Eingabe des Recovery-Schluessels in Emulator 2 offen. Ein ADB-Kommandoargument oder eine Ausgabe des Schluessels ist aus Sicherheitsgruenden ausgeschlossen; ohne gueltigen lokalen Schluessel verweigert die App den Restore korrekt.
- **BLOCKED/NOT_RUN:** Aktueller echter Neon-E2E-Lauf. MCP konnte Rolle und vorhandenes branchgebundenes Storage-Credential erneuern; der lokale Credential-Manager-Schreibzugriff wurde in der Codex-Sandbox mit `Access denied` blockiert. Keine geheimen Werte wurden ausgegeben, gespeichert oder committed.
- **PASS:** `start-neon-cloud-test.ps1 -ValidateOnly` bleibt ohne Netzwerk und Zugangsdaten erfolgreich; TLS- und Hostnamenpruefung sowie direkter Neon-Host bleiben unveraendert.
- **NOT_RUN:** iOS-Ausfuehrung unter Windows mangels Xcode/iOS-Simulator/Apple-Geraet; kein Deployment, keine produktive Aktivierung und keine produktive Migration.
- **HISTORISCHER STAND VOR DER FOLGEPRUEFUNG:** Aktivierter Cloud-UI-/Restore-Lauf und reale iOS-Ausfuehrung waren zu diesem Zeitpunkt noch nicht ausgefuehrt.

## 2026-11-27 - Siebenphasen-Abgleich und aktueller Abschlussnachweis

## Korrekturstand 28.11.2026 - direkte Cloud-UI und Abnahmematrix

- **PASS:** Der aktuelle gemeinsame Lauf endet mit **966/966 PASS**. Backend 73/73; die übrigen Tests umfassen Mobile-, Browser-, v4-, PWA- und Sicherheitsverträge.
- **PASS:** Die Cloud-Benutzeroberfläche wurde im isolierten synthetischen Build mit dem authentifizierten Backend-Transport und dem freigegebenen Neon-Testbranch bedient. Es wurden keine DB- oder S3-Secrets in die App übertragen.
- **PASS:** Neuer Backup-Satz mit Gesamt-Ciphertext-Hash; ältere vollständige Sätze ohne dieses optionale Feld bleiben über die Legacy-Kompatibilität lesbar.
- **PASS:** Zwei-AVD-Gerätewechsel: zweiter AVD vor Restore frisch geleert, Recovery-Key nur über dev-only Testkanal, Vorschau plus ausdrückliche Bestätigung, Prozessneustart, zwei Dateien und SHA-256-Bytevergleich PASS.
- **PASS:** Restore aktualisiert die mobile Anzeige nach Abschluss jetzt über `CloudBackupPanel` → `onRestoreCompleted`.
- **PASS:** Zentrale Anforderungsbewertung in [ABNAHMEMATRIX-7-PHASEN.md](ABNAHMEMATRIX-7-PHASEN.md). Offene Phasen-3-bis-7-Funktionen sind nicht als abgeschlossen markiert.
- **NOT_RUN:** manuelle Browserbedienung, reale Geräte/iOS und produktive Aktivierung.
- **BLOCKED:** keine unabhängige Entwicklungsaufgabe; offene Punkte sind Plattform- oder Produktivfreigabegates.
- **FAIL:** kein Fehler im aktuellen Lauf.

Die sieben Phasen wurden gegen den aktuellen Checkout, die Tests und die Emulatornachweise abgeglichen. Historische `BLOCKED`-/`NOT_RUN`-Eintraege bleiben als Verlauf erhalten; die folgenden Eintraege sind der aktuelle Stand.

1. **Phase 1 - Browser-Backup und Recovery: PASS fuer automatisierte Vertrags-, Sicherheits- und Regressionstests.** Echte iOS-/Safari-Abnahme bleibt `NOT_RUN`.
2. **Phase 2 - Lokale Haushaltsapp und Mobile-UI: PASS.** Android-Debug-App, Metro, Navigation, Cloud-Ansicht und Default-off-Verhalten wurden auf zwei AVDs geprueft.
3. **Phase 3 - Authentifizierung, Haushaltstrennung und Backend: PASS.** Backend-Suite 73/73; produktives HTTPS-/Deployment-Gate bleibt absichtlich offen.
4. **Phase 4 - Neon/Object Storage: PASS im freigegebenen Testbranch.** Direkter Neon-Host, TLS, SQL-Manifest-Neuberechnung, atomare Statusuebergaenge, Immutability, Upload/Download/Entschluesselung/Restore und Benutzertrennung sind nachgewiesen. Keine Loeschung und keine produktive Migration.
5. **Phase 5 - Cloud-Transport und UI: PASS im isolierten synthetischen Neon-UI-Test.** Authentifizierter Bearer-Transport, Fortschritt, Liste, Usage, Recovery-Key, Vorschau, ausdrueckliche Bestaetigung und der direkte Neon-Testbranch sind verbunden. DB- und Storage-Secrets bleiben ausserhalb der mobilen App.
6. **Phase 6 - Geraetewechsel und Dateiwiederherstellung: PASS fuer den synthetischen Android-Nachweis.** Zweiter AVD wurde mit `pm clear` frisch gestartet; 21 Datensaetze, 2 Dateien, Bytegroessen und SHA-256 wurden ohne Zugriff auf den ersten Geraetespeicher wiederhergestellt. Der Test-Key bleibt dev-only und wird nicht in produktive Builds uebernommen.
7. **Phase 7 - Qualitaet, Dokumentation und Uebergabe: PASS.** 966/966 Gesamtregression, 73/73 Backend, PWA-/Render-Checks, Expo Doctor 20/20 und beide npm-Audits 0 vulnerabilities. AGENTS.md, Status, Entwicklungsplan und Uebergabe sind aktualisiert.

### Verbleibende Freigabegates

- `NOT_RUN`: echte iOS-Ausfuehrung ohne Xcode, iOS-Simulator oder Apple-Geraet.
- `NOT_RUN`: produktive mobile UI gegen Neon und produktiver Betrieb; der isolierte synthetische UI-Test gegen den Neon-Testbranch ist PASS.
- `NOT_RUN`: produktive Aktivierung, produktive Migration, Deployment oder Merge nach `main`.
- **FAIL:** keine neuen Fehler im aktuellen Lauf.
- **BLOCKED:** keine unabhaengige Entwicklungsaufgabe ist aktuell technisch blockiert; die genannten Gates erfordern ausdrueckliche Produktiv-/Plattformfreigaben.

## 2026-11-28 - Fachliche Folgefunktionen und UX-Vorbereitung

- **PASS:** Die lokale mobile Planungsdomäne deckt wiederkehrende Kosten mit monatlichem, quartalsweisem und jaehrlichem Intervall, zusaetzliche Jahreskosten, Haustierplanung, Zukunftsszenarien, Monatsruecklagen, centgenauen Kostenausgleich und Monats-/Trendzusammenfassungen ab. Die Funktionen sind in `PlanningPanel` erreichbar und standardmaessig lokal; es gibt keinen automatischen Zahlungs- oder Cloud-Schreibpfad.
- **PASS:** Die mobile Dokumentenansicht besitzt eine lokale Suche und Typfilterung. Die vorhandene Dateibruecke bleibt fail-closed; die Restore-Transaktion stellt bereits geschriebene Dateien bei einem nachfolgenden SQLite-Fehler zurueck.
- **PASS:** Profile sind als authentifizierter Backend-Endpunkt und als sichere, secretfreie Mobile-UI vorbereitet. Profile bleiben benutzergetrennt; die App uebertraegt kein Passwort und keine Datenbank-/Storage-Secrets.
- **PASS:** Gezielte neue Tests: Planung 4/4, Dokumentensuche 2/2, Dateirestore-Rollback 4/4 und Profilisolierung 1/1. Vollstaendige aktuell ausgefuehrte Suiten: Root CJS 596/596, Root ESM 12/12, Mobile CJS 20/20, Mobile ESM 261/261, Backend 74/74, zusaetzlicher Cloud-UI-Gate 2/2.
- **NOT_RUN:** Manuelle Browser-/Android-UI-Abnahme der neuen Planungs-, Profil- und Suchbereiche sowie reale iOS-Abnahme. Der Webexport wurde erneut erfolgreich gebundelt; das ersetzt keinen manuellen Praxistest.
- **OFFEN:** Vollstaendige Zwei-Nutzer-Offlinesynchronisierung, native OCR-/Speech-to-Text-Anbindung, echte Geraeteabnahme und produktive Betriebs-/Monitoringphase bleiben in der Matrix offen. Die verbindliche spaetere Design-/UX-Phase ist in `docs/DESIGN-UX-PHASE.md` und `docs/SYNTHETIC-UI-SCREENSHOT-MANIFEST.md` vorbereitet.
## Fortschreibung 28.11.2026 - gemeinsamer Haushalt, native Eingabe und Dokumentintegritaet

- **PASS:** Backend- und Mobile-Pfade fuer private/gemeinsame Haushaltskonten, Sichtbarkeit, Rollen, optimistic concurrency, Eigentumsuebertragung und Austritt sind implementiert und automatisiert mit 77/77 Backendtests geprueft.
- **PASS:** Zwei AVDs wurden frisch gestartet. Die isolierte Test-UI meldet Testperson 1 als Owner und Testperson 2 als Member desselben synthetischen Haushalts; gemeinsame Konten-/Buchungsansichten und eine gemeinsame synthetische Buchung sind nach Aktualisierung sichtbar.
- **PASS:** Lokaler Dokumenthash `sha256File` ist in den Import-/Metadatenpfad aufgenommen und mit synthetischen Bytes getestet. Der bestehende Backup-Adapter prueft weiterhin Dateigroesse und Hash vor und nach Restore.
- **PASS:** Zentraler Regressionstest 975/975; Webexport PASS; Android-Debug-Build PASS; npm-Installationslauf weiterhin 0 vulnerabilities.
- **PASS:** Expo Doctor 20/20 nach dokumentierter Ausnahme fuer die als New-Architecture-untested markierte, lokal isolierte ML-Kit-OCR-Abhaengigkeit.
- **PARTIAL/NOT_RUN:** Der vollstaendige Zwei-Nutzer-Offline-/Konflikt-/Loesch-/Rechteentzug-UI-Lauf, praktische Foto-/PDF-Auswahl, reale OCR-Transkription und erfolgreiche deutsche Offline-Spracheingabe sind noch nicht abgenommen. Der Android-Recognizer meldet auf dem AVD ein fehlendes deutsches Offline-Modell.
- **BLOCKED:** Browser-Realbedienung ist wegen fehlender separater autorisierter Browserinstanz/Playwright-Laufzeit blockiert. iOS-Ausfuehrung bleibt unter Windows ohne Xcode/Apple-Geraet `NOT_RUN`.

## Fortschreibung 29.11.2026 - praktische Browser-/Android-Abnahme

- **PASS:** Die separate Edge-/Playwright-Instanz mit temporärem Profil prüft Browser-Navigation, Konto, Buchung, Fixkosten, Jahresplan, Budget, Sparziel, lokale Datei-Vorschau und Bestätigungsdialog reproduzierbar mit 2/2 Fällen.
- **PASS:** Der echte Android-Picker importiert synthetische PDF- und PNG-Dateien. Die gespeicherten Dateien sind bytegleich und ihre SHA-256-Prüfsummen stimmen mit den Ausgangsdateien überein. Die native ML-Kit-OCR erkennt einen synthetischen Händler, Betrag und Termin und übernimmt die Werte erst nach Bestätigung.
- **PARTIAL/NOT_RUN:** Das deutsche Offline-Sprachmodell ist installiert und der On-Device-Recognizer startet; ohne Audioquelle ist die Transkription nicht ausgeführt. Kamerahardware, reale Geräte und iOS bleiben offen.
- **PASS:** Backend- und Mobile-Audit melden 0 vulnerabilities; Expo Doctor besteht 20/20. `node scripts/run-full-regression.cjs` meldet 976/976 PASS.
- **PASS:** Der aktuelle direkte Neon-E2E lief nach gezieltem CLI-Refresh der bestehenden Credential und des Rollenpassworts mit Exit-Code 0; TLS, verschlüsselter Upload/Download, Entschlüsselung, Restore und Benutzertrennung sind PASS. Keine automatische Löschung wurde ausgeführt.
- **Nächster autonomer Schwerpunkt:** Zwei-Nutzer-Offlinesynchronisierung einschließlich konkurrierender UI-Änderungen, Löschsynchronisierung und Rechteentzug fachlich abschließen und danach mit zwei AVDs abnehmen. Die Design-/UX-Phase startet erst nach diesem Gate; bis dahin keine umfassende optische Neugestaltung.

## Autonomer Nachweis 29.11.2026 – Zwei-Nutzer-Abnahme und UX-Vorbereitung

- **PASS:** `scripts/two-user-practical-test.cjs` lief gegen einen frischen, lokalen synthetischen Datenbankprozess mit 11/11 PASS. Abgedeckt sind getrennte Sitzungen, Haushaltsrollen, private/gemeinsame Konten, Freigabe und Entzug, private/gemeinsame Buchungen, Idempotenz, Versionskonflikt, Zahler/Kostenaufteilung, bestätigte Löschsynchronisierung, Eigentumsübertragung, Austritt und erneute Einladung.
- **PASS:** Zwei Android-AVDs bedienten den test-only Einladungs-/Annahmefluss und die gemeinsame Haushaltsansicht. Der Offline-Queue-/Wiederanlaufpfad wurde mit gestopptem Loopback-Server und anschließendem synthetischem Wiederanlauf tatsächlich bedient; die Buchung wurde einmalig übertragen.
- **PASS:** `SharedHouseholds` enthält keine nicht definierte Logout-State-Referenz mehr. `SharedFinancePanel` zeigt Mitgliederlabels statt technischer IDs und kann centgenaue Zielanteile lesbar ausgeben.
- **PASS:** Browser-Praxistest 2/2, Gesamtregression 976/976, npm Audit 0. Die reale UI-Galerie umfasst 22 Aufnahmen; der UX-Bericht dokumentiert alle erfassten Bereiche und offenen Nachweise.
- **PARTIAL/NOT_RUN:** Die vollständige konkurrierende Zwei-AVD-UI-Sequenz für Konflikt, Löschsynchronisierung, Rechteentzug und Haushaltstrennung ist noch nicht als durchgängige Bedienabnahme durchgeführt. Deutsche Audio-Transkription, Kamerahardware, Dunkelmodus, iOS und reale Geräte bleiben offen.

## Fortschrittsnachtrag 29.11.2026

### Stabile Android-Szenarien und Designprototypen

- **PASS:** Der zentrale Regressionstest meldet 985/985. Die neuen Dateien `scripts/android-ui-scenarios.json`, `scripts/android-ui-scenarios.test.cjs`, `scripts/design-preview.test.cjs` und `scripts/design-preview-interaction.cjs` enthalten keine Geheimnisse oder produktiven Endpunkte.
- **PASS:** Mobile Kernaktionen haben deterministische `testID`-/Accessibility-IDs. Die vorherige lange AVD-Sequenz wurde in kurze, isolierte Szenarien für Owner, Member, Kontenfreigabe, Konflikt, Offline-Replay, Löschsynchronisierung, Rechteentzug und Trennung aufgeteilt.
- **PASS:** Die lokale Designvorschau ist interaktiv und gerendert: drei Varianten mit identischer synthetischer Datenbasis, sechs PNG-Nachweise, Hell-/Dunkelmodus und responsive Smartphone-/Desktop-Ansichten.
- **BLOCKED:** Die vollständige Ausführung aller neuen UI-Szenarien auf zwei frischen AVD-Sitzungen ist noch nicht reproduzierbar abgeschlossen. Der Backend-Vertrag bleibt durch den isolierten 11/11-Lauf abgedeckt; UI und Backend werden nicht vermischt.
- **NOT_RUN:** iOS/Apple-Hardware, reale Geräte, echte Audioquelle und produktiver Dark Mode. Die optische Umgestaltung der bestehenden App bleibt bis zur gemeinsamen Richtungswahl ausgesetzt.

- **PASS:** `node scripts/run-full-regression.cjs` meldet 979/979. Die drei neuen Planungsfälle für eindeutige Zuordnung, mehrdeutige Beträge und jährliche Zahlungen sind enthalten.
- **PASS:** `node scripts/run-two-user-isolated-test.cjs` meldet 11/11. Der Wrapper verwendet `DB_PATH=:memory:`, Loopback und eine bereinigte Kindprozessumgebung ohne Cloud-Secrets. Der direkte Test ohne explizite Basis wurde bewusst gesperrt, damit ein laufender AVD-Server keine Altbestände in die Abnahme mischt.
- **PASS:** Die UI-Galerie wurde auf 27 reale Aufnahmen erweitert; der Design-/UX-Bericht und das Konzept dokumentieren die sichtbaren Probleme und drei mögliche Richtungen.
- **BLOCKED/NOT_RUN:** UI-Konfliktprüfung, Rechteentzug, Haushaltstrennung, echte Audio-Transkription, Dunkelmodus, iOS und reale Geräte bleiben offen. Die nächste Ausführung muss neue Sitzungen verwenden und die AVD-Datenbasis von der isolierten Backend-Abnahme getrennt halten.
-
## Autonomer Fortschrittsnachtrag 30.11.2026

Weitere Umsetzung: Die echten Unterpanels beziehen ihre Darstellung jetzt aus usePanelStyles/useTheme; der gemeinsame Finanzbereich erhält einen klar getrennten Kontext und keine implizite persönliche Verfügbarkeitsdarstellung. Ein visueller Dunkelmodus-Check korrigierte die Lesbarkeit ausgewählter Chips und Bereichsschalter.

Nachtrag: Die echte App ist jetzt im Browser und auf dem vorhandenen Android-AVD bedienbar. Die ThemeProvider-Shell verwendet am Desktop eine Seitenleiste und am Smartphone eine beschriftete Unterleiste; SQLite-WASM/Worker werden exportiert. Der aktuelle Gate-Lauf beträgt **991/991 PASS**. Produktaufnahmen und die offenen Header-/Zwei-AVD-Grenzen sind in `docs/PRAKTISCHE-ABNAHME-2026-11-30.md` festgehalten.

Die freigegebene Designrichtung A+B+C wird in der echten App fortgeführt. Die erste Umsetzung zentralisiert die Shell-Token und die Hauptnavigation, ohne Daten- oder Sicherheitslogik zu ersetzen. Die vorhandenen Eingabe-, Dokument-, OCR-, Sprach-, Haushalts-, Cloud- und Planungsflüsse bleiben in ihren echten Panels.

Aktueller Gate: `node scripts/run-full-regression.cjs` **988/988 PASS**; Expo-Webexport PASS; `npm.cmd --prefix mobile audit --omit=dev --audit-level=high` **0 vulnerabilities**. Browser-Produktlauf ist wegen Web-SQLite-Initialisierung NOT_RUN/BLOCKED, ADB/Android wegen nicht startendem Dienst NOT_RUN und iOS unter Windows NOT_RUN. Nächster Schwerpunkt ist die wiederverwendbare Komponentenübertragung in die Unterpanels plus belastbare Produkt-Screenshots.
## Autonomer Fortschrittsnachtrag 30.11.2026 - aktuelle Fach- und Geräteprüfung

- **PASS:** Der aktuelle Gate-Lauf beträgt **1000/1000 PASS**; Webexport, npm-Audit (0 vulnerabilities), Secret-Scan, Manifest-JSON und Diff-Prüfung sind PASS.
- **PASS:** `financeContext.mjs` trennt Kontostand, verfügbares Kontogeld, offene fällige Zahlungen, geplante Rücklagen und monatsbezogenen Überschuss. Der bestehende Plan-/Ist-Abgleich verhindert Doppelabzüge.
- **PASS:** Persönliche Startseitenprofile sind benutzerbezogen gespeichert und in SQLite-/Backup-Pfaden berücksichtigt.
- **PASS:** Der echte synthetische Mehrmonats-Haushalt ist auf Android sichtbar; beide vorhandenen AVDs sind als `device` verbunden. Der System-UI-Zustand des zweiten AVDs wurde ohne Datenlöschung behoben.
- **OFFEN:** Vollständige native Zwei-AVD-Sequenzen, iOS, produktiver Browser-Header-Nachweis sowie die noch ausstehenden professionellen SVG-Symbole/Diagramm- und Schnellaktionsausbaustufen.

## Autonomer Fortschrittsnachtrag 30.11.2026 – nächste überprüfbare Schritte

- Finanzkontext, Fälligkeitsanker, Rücklagen-/Verfügbarkeitskennzahlen und Scope-Schutz sind implementiert und fachlich regressionsgeprüft.
- Die echte Android-App ist mit synthetischen Mehrmonatsdaten abgenommen; die Galerie dokumentiert die sichtbaren Produktansichten statt einer reinen Designvorschau.
- Als nächste unabhängige Aufgaben verbleiben die vollständige native Zwei-AVD-UI-Sequenz, die Erweiterung der realen Galerie auf weitere Unterbereiche sowie die explizite Browser-Header-/WASM-Produktprüfung. Nicht verfügbare iOS-Prüfungen bleiben NOT_RUN.
- Jeder weitere geprüfte Stand muss weiterhin Regression, Secret-Scan, diff-check und die Sicherheitsgrenzen erfüllen; `main`, Deployment, produktive Aktivierung und automatische Löschung bleiben ausgeschlossen.

### Fortschrittsnachtrag 30.11.2026 – fachliche Korrektur und Gerätegalerie

- **PASS:** `node scripts/run-full-regression.cjs` **1002/1002**, gezielte Fachtests **17/17**, Webexport, Browser **2/2**, Audit **0 vulnerabilities**, Secret-Scan und Diff-Check.
- **PASS:** Rücklagen werden nach offen/fällig und zukünftigen Reserven getrennt; bezahlte fällige Kosten führen nicht mehr zu einem Abzug aus späteren Rücklagen. Tatsächliche `first_due_on`-Anker sind in Datenbank und Backup abgebildet.
- **PASS:** Beide AVDs zeigen die echte App mit synthetischem Haushalt. Die geprüfte Galerie wurde auf die fünf Hauptbereiche beider Geräte erweitert.
- **OFFEN:** Die fünf langen Zwei-AVD-UI-Szenarien bleiben unabhängig vom erfolgreichen Backend-Vertrag offen; iOS und reale Geräte sind unter Windows nicht ausführbar.
## Phase 1.5m - Abschlusspruefung des isolierten IndexedDB-Sinks (2026-11-30)

- **PASS:** Die fuenf Sink-/Harness-Dateien wurden erneut statisch und sicherheitsorientiert geprueft. Die Implementierung ist bereits in `f4953589e959b414fe0d32bc8e6b26265790a3f0` enthalten; produktive App-, Restore- und Recovery-Module blieben unveraendert.
- **PASS:** Der Sink verwendet ausschliesslich `haushaltsapp-demo-encrypted-export-staging-v1` mit den Stores `sessions` und `chunks`. Bekannte produktive App-/Recovery-Datenbanknamen werden abgewiesen; der manuelle Edge-Harness akzeptiert nur `haushaltsapp-phase1-idb-sink-edge-v1-` und loescht nur diese synthetische Testdatenbank.
- **PASS:** Web Locks serialisieren jede Session fail-closed. Persistiert werden nur Ciphertext und notwendige Integritaetsmetadaten; der nicht exportierbare AES-256-GCM-Key und Klartext werden nicht persistiert. Entschluesselter Klartext wird nur zur Authentifizierung im Speicher verwendet und danach best-effort genullt.
- **PASS:** Unique-Nonce-Index, AAD-/Manifestbindung, Plaintextgroesse, SHA-256, Transaktionsabbruch, Revisionspruefung und vollstaendige Chunkmenge verhindern eine Freigabe bei Duplikaten, Manipulation, Quota-/Schreibfehlern oder unvollstaendiger Session. `result()` bleibt bis `complete()` gesperrt.
- **PASS:** Reload-, getrennte Session-, Cleanup- und Fehlerpfade sind durch den gezielten Lauf abgedeckt. Eine pending Session bleibt nach Reload unveroeffentlicht; Cleanup ist auf die eigene Session begrenzt und wiederholbar.
- **PASS:** Historischer Phase-1.5m-Wert: Node **332/332 PASS**, erneut ausgefuehrt. Aktueller Collector: Root CJS **612/612**, Root ESM **12/12**, Mobile CJS **20/20**, Mobile ESM **286/286**, Backend **77/77**, insgesamt **1007/1007 PASS**. Gezielter Sink-/Harness-Lauf: **18/18 PASS**; Syntaxpruefungen und `git diff --check` PASS.
- **PASS (Nutzer-Nachweis):** Microsoft Edge manuell **13 PASS, 0 FAIL, 1 NOT_RUN**. Der NOT_RUN-Fall betrifft die Quota-/Transaktionssimulation im Browser; diese ist nur im Node-Fake abgedeckt.
- **NOT_RUN:** Echte Browserabsturz-, Quota- und Mehrtab-Fehlersimulationen sind nicht nachgewiesen. Expo-, Hermes-, Android- und iOS-Tests wurden in diesem Arbeitspaket nicht ausgefuehrt. Eine produktive Speicheroptimierung ist nicht nachgewiesen.
- **BLOCKED:** Argon2id bleibt BLOCKED; Produktionsfreigabe: **nein**. Keine produktive Exportintegration, neue Dependency, Mobile-/Backend-Aenderung, Migration, Deployment oder Merge nach `main`. PR #43 bleibt Draft.
- **Empfohlene kleinste Folgephase:** ein separat isolierter Browser-Fehlerharness fuer echte Transaktions-/Quota-/Mehrtab-Simulationen und dokumentierte Crash-Wiederaufnahme, weiterhin ohne Produktivintegration oder Format-/Kryptoaenderung.

## Autonomer Fortschrittsnachtrag 30.11.2026 – iPhone-Kompatibilität und echte Haushaltsapp-PWA

- **PASS:** Die bestehende Expo-/React-Native-Codebasis erzeugt mit `npm.cmd --prefix mobile run pwa:build` einen installierbaren Webexport in `mobile/dist`. Der Export enthält Manifest, Service Worker, Safari-Home-Screen-Metadaten, Safe-Area-Viewport, professionelles SVG-/PNG-Symbol und die reale App-Oberfläche; es wurde keine vereinfachte Parallel-Demo erzeugt.
- **PASS:** Offline-Shell, versionierter Cache und Netzwerk-Fallback sind auf statische App-Ressourcen begrenzt. API-, Session- und Backup-Anfragen werden nicht vom Service Worker gecacht. `navigator.storage.persisted()`/`persist()` wird nur best effort angefragt; eine Safari-Quota-Garantie wird nicht behauptet.
- **PASS:** Der vorhandene Dokumentimport unterstützt im Web zusätzlich Safari-kompatible `<input type=file>`-/Kamera-Auswahl. Die Blob-Datei wird in einem eigenen IndexedDB-Dateispeicher abgelegt, mit Dateiname/Größe validiert und beim Öffnen erst als Object-URL erzeugt. Datenbankzeilen und Blob-Transaktionen bleiben getrennt; Cleanup entfernt nur die eigene Datei.
- **PASS:** Web-SQLite-WASM und Worker werden weiterhin aus Expo exportiert. Für den späteren HTTPS-Host sind COOP `same-origin` und COEP `credentialless`/`require-corp` erforderlich; der Export selbst ersetzt keine Header-Konfiguration. SQLite-Daten und Dokumente bleiben origin-gebunden.
- **PASS:** Native iOS-Konfiguration ist für einen späteren TestFlight-Schritt vorbereitet: Bundle-ID `app.haushalt.planer.iphone.test`, Build `1`, App-Symbol sowie Kamera-, Fotomediathek- und Mikrofon-Hinweise. Es wurde kein iOS-Build signiert, hochgeladen oder veröffentlicht.
- **PASS:** Web-PWA-, Service-Worker-, IndexedDB-Dateispeicher- und iOS-Konfigurationsprüfungen bestehen; Syntax und Expo-Webexport bestehen. Der Web-Pfad speichert keine CryptoKeys oder Session-Secrets in der PWA-Shell. Der Web-Dokumentenspeicher ist bewusst kein Ersatz für verschlüsselte Backup-Payloads.
- **PASS:** Final erneut ausgeführt: `node scripts/run-full-regression.cjs` **1008/1008 PASS** (Root CJS 613/613, Root ESM 12/12, Mobile CJS 20/20, Mobile ESM 286/286, Backend 77/77); `node scripts/check-pwa.cjs`, gezielter PWA-Test **1/1**, Expo-Webexport, `git diff --check`, Secret-Pattern-Scan und `npm audit --omit=dev --audit-level=high` (**0 vulnerabilities**) bestehen.
- **NOT_RUN:** Safari auf einem echten iPhone, Home-Screen-Installation, Neustart-/Offline-/Persistenzprüfung, Kamera-/PDF-Auswahl, SQLite-WASM mit echten Safari-Headern, Browserabsturz, Quota und Mehrtab unter Safari. Diese Nachweise benötigen ein iPhone und einen autorisierten HTTPS-Host.
- **OFFEN:** Web-Datenbankverschlüsselung, produktiver verschlüsselter PWA-Backup-Export, Safari-spezifische Recovery-/Migrationstests, lokale OCR-/Spracheingabe-Alternativen und der vollständige Android↔iPhone-Sync bleiben separate Abnahmestufen. Die PWA darf deshalb nicht als Produktionsfreigabe gelten.
- **BLOCKED:** Argon2id bleibt BLOCKED; Cloud-Default, Deployment, öffentliche Freigabe und echte Finanzdaten bleiben ausgeschlossen.

### Verbindliche iPhone-/PWA-Grenzen

## Autonomer Fortschrittsnachtrag 30.11.2026 - iPhone-Testhost und Firewall

- **PASS:** Der lokale HTTPS-Testhost laeuft weiterhin auf `10.0.0.169:8443`. Die aktuelle strikte TLS-Pruefung liefert fuer `__healthz`, Startseite, Service Worker, Expo-Worker und den tatsaechlich exportierten `expo-sqlite`-WASM-Pfad HTTP 200.
- **PASS:** Zertifikat `CN=10.0.0.169`, Fingerprint `D4D9FD26DA22A63F6897F3D291DBDC02387F5ECE`, gueltig `01.12.2026 00:13:12` bis `30.11.2028 00:13:12`. Keine Zertifikatspruefung wurde umgangen.
- **PASS:** Eine UAC-bestaetigte Windows-Firewallregel erlaubt ausschliesslich eingehenden TCP-Port 8443 vom privaten Netz `10.0.0.0/24` zur lokalen Adresse `10.0.0.169`, nur fuer `C:\Program Files\nodejs\node.exe` und nur im Profil `Private`. Keine globale Deaktivierung und kein Portforwarding.
- **PASS:** Der Desktop-Ordner `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test` enthaelt Zertifikat, QR-Code, URL, APK und Installationsanleitung; kein privater Schluessel und kein PFX.
- **NOT_RUN:** Safari-Aufruf auf einem echten iPhone, Zertifikatsaktivierung, Home-Screen-Installation, Standalone-Start, synthetische Buchung, Neustart-Persistenz, Offline-Start, Dokumentimport sowie Hell-/Dunkelmodus auf iOS. Der Edge-Produktnachweis ist kein iPhone-Nachweis.
- **OFFEN:** Echte Browserabsturz-, Quota- und Mehrtabtests, produktive Web-Datenbankverschluesselung, vollstaendig verschluesselter PWA-Backup-/Recovery-Export, Android-APK-Update auf einem Geraet und Android<->iPhone-Sync bleiben offen. Argon2id bleibt **BLOCKED**; Produktionsfreigabe bleibt **nein**.

## Autonomer Fortschrittsnachtrag 30.11.2026 - lokaler HTTPS-PWA-Host und SQLite-WASM

- **PASS:** `npm.cmd --prefix mobile run pwa:build` erzeugt die echte PWA aus der gemeinsamen Expo-/React-Native-Codebasis. Build-Version `2cee95e4d1743f79`; 9 Shell-/Bundle-Assets werden explizit allowlisted. Die WASM-URL wird buildabhaengig absolut in der Bootstrap-Konfiguration gesetzt.
- **PASS:** Der Service Worker loescht nur eigene `haushaltsplaner-pwa-*`-Caches, verwendet die buildabhaengige Version und cached nur die explizite Asset-Allowlist. Finanz-, Session-, API- und Backup-Anfragen bleiben ausserhalb des Caches.
- **PASS:** Der lokale HTTPS-Testhost `scripts/start-pwa-test-host.cjs` bindet an `10.0.0.169`, nutzt eine rekursive explizite Allowlist, setzt COOP `same-origin`, COEP `credentialless`, CORP `same-origin`, `Permissions-Policy` und `nosniff`. Der kanonische Host ist `https://10.0.0.169:8443/`; QR und Zertifikat liegen ausserhalb des Git-Checkouts.
- **PASS:** Strikte Node-TLS-Pruefung ohne `rejectUnauthorized`-Umgehung: HTTP 200, COOP/COEP/CORP korrekt, `assetCount=10`. Eine Windows-Firewallregel wurde wegen fehlender administrativer Berechtigung nicht automatisch gesetzt; keine oeffentliche Erreichbarkeit wurde hergestellt.
- **PASS:** Edge-Produktnachweis auf dem lokalen HTTPS-Host: Die echte Startseite wurde nach SQLite-WASM-/Worker-Initialisierung angezeigt. Die vorherige `Invalid URL`-Fehlermeldung wurde auf die einstufige Host-Allowlist fuer den verschachtelten WASM-Pfad zurueckgefuehrt und behoben.
- **PASS:** Syntaxpruefungen, `scripts/check-pwa.cjs`, gezielter PWA-Test **1/1**, `git diff --check` und `node scripts/run-full-regression.cjs` **1008/1008 PASS**. Keine Dependency-, AES-GCM-, SHA-256-, AAD-, Nonce- oder Backupformat-Aenderung.
- **NOT_RUN:** Echtes iPhone-Safari, Zertifikatsinstallation auf dem iPhone, Home-Screen-Installation, Safari-Offline-/Reload-/Persistenz-/Quota-/Crash-/Mehrtabtests, Browser-Quota-/Transaktionssimulation und Kamera-/Dokumentimport auf iOS. Der Edge-Nachweis ist kein iPhone-Nachweis.
- **OFFEN:** Web-Datenbankverschluesselung, vollstaendig verschluesselter PWA-Backup-/Recovery-Export, produktive Speicheroptimierung und Android<->iPhone-Synchronisierung sind nicht nachgewiesen. Argon2id bleibt **BLOCKED**; Produktionsfreigabe bleibt **nein**.

Safari unterstützt Web App Manifest/Service Worker und Web Locks; trotzdem muss der Mehrtab- und Worker-Fall für jede kritische Recovery-Operation empirisch auf der Ziel-Safari-Version geprüft werden. Der aktuelle isolierte IndexedDB-Sink bleibt bei fehlenden Locks fail-closed. IndexedDB-Transaktionen werden atomar und kurz gehalten; Versionwechsel müssen offene App-Tabs zum Reload auffordern. Best-effort-Speicher kann unter Quota-/Speicherdruck evicted werden, daher bleiben verschlüsselte Backups und Recovery für die spätere Abnahme zwingend.

Die kleinste nächste iPhone-Stufe ist ein autorisierter HTTPS-Host mit COOP/COEP, danach ein einzelner synthetischer Safari-Test auf einem iPhone: Installation, SQLite-Start, Buchung, Dokumentimport, Reload, Offline-Neustart und Export-/Recovery-Fehlerpfad. Erst danach folgt die native iOS-/TestFlight-Abnahme.

## Qualitäts- und Verständlichkeitsprüfung 01.12.2026

- **PASS:** Die tatsächliche Expo-/React-Native-App wurde auf dem vorhandenen Android-AVD und als lokale PWA mit synthetischem Datenpfad geprüft. Die fünf Hauptbereiche `Start`, `Finanzen`, `Erfassen`, `Planung` und `Mehr` bleiben unverändert erhalten.
- **PASS:** Die allgemeine Finanzkopfzeile wird in `Mehr` und `Darstellung` nicht mehr doppelt wiederholt. Dadurch bleiben zusätzliche Werkzeuge und Einstellungen auf kleinen Displays übersichtlicher; Finanzkontext und Bereichsschalter bleiben in den fachlichen Bereichen sichtbar.
- **PASS:** Sichtbare Profiltexte und der Hinweis zur nicht verfügbaren Bankanbindung verwenden verständliche Alltagssprache. Technische Begriffe werden dort nicht als normale Benutzerbeschriftung verwendet.
- **PASS:** `ensureSyntheticMultiMonthHousehold()` vervollständigt einen zuvor leer angelegten synthetischen Haushalt einmalig, ohne vorhandene Konten, Buchungen oder Benutzerdaten zu löschen oder zu überschreiben.
- **PASS:** Die PWA wurde erneut mit `npm.cmd --prefix mobile run pwa:build` gebaut. Build-Version: `ccf5f431b6a118dc`; SQLite-WASM/Worker, Manifest, Safe-Area-Metadaten und der buildabhängig versionierte Service Worker sind enthalten.
- **PASS:** `node scripts/actual-pwa.test.cjs`, `node scripts/check-pwa.cjs`, Syntaxprüfungen, `git diff --check` und der lokale Android-Debug-Kompilierungslauf bestanden. Der Debug-Lauf diente nur der Quellvalidierung und erzeugte keinen Ersatz für die geschützte Release-Signatur.
- **PASS:** Der vollständige Regressionstest wurde erneut ausgeführt: Root CJS **613/613**, Root ESM **12/12**, Mobile CJS **20/20**, Mobile ESM **286/286**, Backend **77/77**; insgesamt **1008/1008 PASS**.
- **PASS:** Hell-, Dunkel- und Systemmodus sowie die lokale PWA-Darstellungseinstellung wurden visuell geprüft. Die aktuelle Galerie ist `docs/ui-screenshots/qualitaetspruefung-2026-12-01.html`.
- **BLOCKED:** Die bestehende geschützte Release-Keystore-Übergabe ist in dieser Prozessumgebung nicht verfügbar. Deshalb wurde die vorhandene signierte APK nicht überschrieben; ein Debug-APK wurde nicht als Smartphone-Testversion ausgegeben.
- **NOT_RUN:** Echtes Android-Smartphone, echtes iPhone/Safari, Home-Screen-Installation, Safari-Offline-/Reload-/Quota-/Crash-/Mehrtabtests, produktive verschlüsselte Web-Datenbank, produktive Backup-/Recovery-Optimierung, Android↔iPhone-Sync und Argon2id (BLOCKED). Produktionsfreigabe bleibt **nein**.

## Aktueller autonomer Abgleich 03.12.2026

Der aktuelle Checkout wird gegen die verbindliche Matrix bewertet; ältere
Zwischenstände bleiben unverändert als Verlauf erhalten.

- **GATE:** `node scripts/run-full-regression.cjs` **1072/1072 PASS**.
- **PWA:** Build-Version `d4953c1f1e6eebda`; Galerie 52/52, 23 Routen,
  Accessibility 573 Controls/0 unbenannt/0 Fokusfehler, Update 3/3 und
  Browser-Speicher 4/4. Die Reports sind unter `docs/ui-screenshots/`
  versioniert.
- **ANDROID:** Der isolierte Native-Zwei-AVD-Lauf besteht mit 8/8 PASS und
  ausschließlich synthetischen Loopback-Szenarien. Das ist kein iOS- oder
  Produktionsnachweis.
- **UX:** Lokale Planung wird als „Lokaler Planungsentwurf“ bezeichnet und
  nicht mit der serverseitigen „Gemeinsamen Planung“ gleichgesetzt.
- **NÄCHSTE EIGENSTÄNDIGE PRÜFUNG:** Bei Verfügbarkeit eines autorisierten
  Apple-Geräts bzw. der geschützten Release-Signatur die offenen Plattform-
  und Update-Nachweise ausführen. Bis dahin bleiben sie ehrlich `NOT_RUN`/
  `BLOCKED`; keine Produktivaktivierung, Migration oder Veröffentlichung.

## Aktueller autonomer Nachtrag 04.12.2026

- **FIX:** Die gemeinsame Konfliktansicht zeigt verständliche Betrags-,
  Datums-, Beschreibungs- und Kategorie-Zusammenfassungen statt interner
  Queue-Metadaten oder roher JSON-Ausgaben. Der Bearbeiten-Speichern-Schritt
  nutzt einen expliziten stabilen nativen Selector.
- **VERIFIKATION:** Commit `ca2ca9a`; zentrale Regression **1074/1074 PASS**,
  Android-/Mobile-Harness- und Strukturtests **32/32 PASS**. PWA-Export,
  Galerie **52/52**, Accessibility 573/0/0 und die PWA-Update-/Speicherläufe
  **3/3** bzw. **4/4** sind auf den Commit gebunden. Android-Debug-Build PASS
  über einen temporären kurzen Windows-Pfad.
- **AKTUELL OFFEN/BLOCKED:** Der post-fix native Konfliktlauf startete mit
  beiden AVDs, wurde aber wegen Android-System-/Launcher-ANR auf beiden
  Geräten als **1/1 BLOCKED, 0 UI-Schritte** beendet. Der letzte vollständige
  flag-korrekte Lauf vor dem Harness-Fix war **7/8 PASS, 1 NOT_RUN**. Der
  Status bleibt daher offen und wird nicht als 8/8 bewertet.
- **GRENZEN:** iOS/Apple-Toolchain, echte Geräte, manuelle Screenreader-,
  Kamera- und Audioabnahme bleiben `NOT_RUN`; Deployment, Produktivmigration,
  Cloud-Default und `main` bleiben ausgeschlossen.

## Aktueller Recovery-/Harness-Nachtrag 04.12.2026

- Beide AVDs wurden ohne Wipe oder `pm clear` von den zuvor beobachteten
  System-UI-/Launcher-ANR erholt; beide meldeten anschliessend `device` ohne
  sichtbaren ANR.
- Der Native-Runner setzt die Scrollposition vor dem Speichern reproduzierbar
  zurueck; der isolierte Orchestrator behandelt den ADB-Ready-String korrekt.
- Der erneute Konfliktversuch blieb **NOT_RUN**, weil nach synthetischer
  Eingabe am zweiten AVD kein stabil sichtbarer Speichern-Selector bzw. keine
  frische synthetische Sitzung vorlag. Der Nachweis bleibt offen und wird
  nicht als 8/8 bewertet.

## Aktueller Native-Konflikt-Nachweis 04.12.2026

- Der isolierte Lauf fuer `concurrent-conflict` besteht mit **1/1 PASS**,
  **0 FAIL**, **0 NOT_RUN** auf beiden AVDs.
- Das frische loopback-only In-Memory-Backend und alle sichtbaren Schritte von
  Anmeldung ueber konkurrierende Edits bis Konfliktdialog und Serververgleich
  wurden beobachtet. Der vollstaendige 8-Szenarien-Lauf bleibt offen.

## Massgeblicher aktueller Nachtrag 08.12.2026 - Galerie und PWA-Accessibility

- **PASS:** Die echte Expo-PWA wurde nach dem Planungs-Update erneut exportiert;
  Build-Version `4b03bac2236ada78`.
- **PASS:** Die commitgebundene Produktgalerie `current-complete-product-gallery-2026-12-08`
  wurde mit Commit `e3fa797`, der synthetischen Fixture
  `synthetic-multimonth-household-v1` und Microsoft Edge neu aufgenommen:
  **52/52 PASS**, 0 Dialoge und 0 Browser-/JavaScriptfehler.
- **PASS:** Der Accessibility-Bericht prueft dieselben 23 Routen bei
  `390x844`: **614 Controls**, 0 unbenannte Controls, 0 Fokusfehler und 0
  Browserfehler. iOS bleibt korrekt `NOT_RUN`.
- **NACHWEIS:** Galerie, Hashes und Audit liegen unter
  `docs/ui-screenshots/current-complete-product-gallery-2026-12-08.*` bzw.
  `current-complete-pwa-accessibility-audit-2026-12-08.json`; die gezielten
  Galerie-/PWA-Tests bestehen **4/4 PASS**.
- **ABGRENZUNG:** Ausschliesslich synthetische Browserdaten; keine echte
  iOS-/Screenreader-/Android-Native-Abnahme und keine Produktivaktivierung.

## Aktueller Native-UI-Abgleich 08.12.2026

- **PASS:** Lesende ADB-Prüfung: `emulator-5554` und `emulator-5556` melden
  `device`; Owner- und Member-Sitzungsfluss bestehen isoliert jeweils **1/1**.
- **FIX:** Der Native-Runner vermeidet redundante Accessibility-Scans nach der
  Haushaltsauswahl und kann den optionalen Buchungs-Section-Jump im
  Kontofreigabeszenario überspringen.
- **NOT_RUN/BLOCKED:** Vollständige Orchestrierung **0 PASS, 0 FAIL,
  2 BLOCKED, 6 NOT_RUN**. Der Konto-Editor wird erreicht, die ADB-
  Texteingabe bleibt unbestätigt. Kein nativer Voll-PASS.
- **SICHERHEIT:** Nur synthetisch, frisch In-Memory, kein Wipe und keine
  Secrets. Strukturtests **8/8 PASS**, Regression **1112/1112 PASS**.

## Aktueller Integrationsnachtrag 08.12.2026 - Einnahmen-Forecast auf der Startseite

- **PASS:** Wiederkehrende Einnahmen werden im echten App-Refresh aus dem
  aktiven Finanzbereich geladen und in den zentralen `financeSummary` geführt.
  Der Finanzverlauf trennt gebuchte Einnahmen, geplante Einnahmen (Forecast)
  und die Prognose inklusive Einnahmenplänen.
- **PASS:** Die Anzeige bleibt fachlich fail-closed und forecast-only: kein
  automatisches Buchen, keine Vermischung mit Kontostand, Ist-Buchungen,
  Reserven oder offenen Zahlungen.
- **NACHWEIS:** Struktur-/Fachtests **53/53 PASS**, Regression
  **1112/1112 PASS**, PWA-Build `4b03bac2236ada78`, Galerie **52/52 PASS**,
  Accessibility **614 Controls** und gezielte Galerie-/PWA-Tests **4/4 PASS**;
  npm Audit **0 vulnerabilities**, Diff-Check PASS und Secret-Scan **0
  Hochrisiko-Treffer**.
- **OFFEN:** iOS, echte Apple-Hardware, manuelle Screenreader-/Audioabnahme
  sowie vollständige native Zwei-AVD-Szenarien bleiben **NOT_RUN**.

## Aktueller Fixture-Nachtrag 08.12.2026 - Forecast sichtbar verankert

- **UMGESETZT:** Der synthetische Mehrmonats-Seeder erzeugt nun zwei
  deterministische private Einnahmenplaene fuer die Startseiten-Prognose.
  Bei einem bereits vorhandenen Fixture-Haushalt werden ausschliesslich
  fehlende gleichnamige Zeilen nachgetragen; bestehende Daten bleiben erhalten.
- **VERIFIKATION:** Commit `a9238d1`; fokussierte Tests **59/59 PASS**,
  Regression **1113/1113 PASS**, PWA-Build `13a2000c3eaa4b12`, Galerie
  **52/52 PASS**, Accessibility **614 Controls** und PWA-Tests **4/4 PASS**.
  npm Audit meldet **0 vulnerabilities**.
- **GRENZEN:** Nur synthetische lokale Fixture-Daten; keine automatische
  Buchung, keine produktive Cloud-Aktivierung. iOS und vollstaendige native
  Zwei-AVD-Szenarien bleiben **NOT_RUN**.

## Aktueller Native-/PWA-Nachtrag 08.12.2026

- **UMGESETZT:** Commit `4196cb3` wiederholt den gemeinsamen Section-Jump
  begrenzt nach Layout-Erfassung; der isolierte Native-Runner sucht den
  Kontenbereich in der beobachteten Richtung und bleibt bei unbestaetigten
  Eingaben fail-closed.
- **VERIFIKATION:** Strukturtests **8/8 PASS**, Regression **1113/1113 PASS**;
  PWA-Build `be259d6e8f1572bf`, Galerie **52/52 PASS**, Accessibility **614
  Controls** und PWA-Tests **4/4 PASS**.
- **OFFEN:** Ein isolierter Lauf erreichte Kontoanlage und synthetische Felder,
  aber der sichtbare native Abschluss bleibt wegen variabler ADB-/AVD-
  Accessibility-Reaktion **NOT_RUN**. iOS und echte Apple-Hardware bleiben
  ebenfalls **NOT_RUN**.

## Aktueller Android-Build-Nachtrag 08.12.2026

- **UMGESETZT:** Commit `c17d138` stabilisiert den Short-Path-Build fuer
  Android. Das CMake-Autolinking wird auch bei einem scheinbar aktuellen
  Gradle-Task neu auf den temporaeren Node-Modules-Alias geschrieben; die
  Pfadnormalisierung entfernt den abschliessenden Schraegstrich.
- **VERIFIKATION:** Der Debug-Build mit recoverablem `-ResetCmakeCache` meldet
  `BUILD SUCCESSFUL`. Die APK hat 205180636 Bytes und SHA-256
  `0C4EEB5A2A176230C6665698E6C4B46D9848FFAF9544A3AF3CB51D3D7E11A6C3`.
  `adb install -r` bestand auf `emulator-5554` und `emulator-5556`; bestehende
  Testdaten wurden nicht zurueckgesetzt.
- **GATE:** Regression **1113/1113 PASS**, fokussierte Android-Tests **5/5
  PASS**, Diff-Check und Secret-Scan **PASS**.
- **OFFEN:** Das Artefakt ist nur ein lokaler Debug-Build. Release-Signierung,
  iOS/Apple-Hardware, manuelle Screenreader-Abnahme und der vollstaendige
  sichtbare Zwei-AVD-Funktionslauf bleiben **NOT_RUN** bzw. offen.

## Aktueller PWA-/UX-Artefaktnachtrag 08.12.2026

- **UMGESETZT:** Expo-Webexport, Galerie, Accessibility-Audit und PWA-
  Artefaktmanifest wurden auf Quellstand `c17d138` neu gebunden. Build-Version
  ist `be259d6e8f1572bf`; die Galerie umfasst 52/52 synthetische Aufnahmen.
- **VERIFIKATION:** 23 Routen, 614 Controls, 0 unbenannte Controls, 0
  Fokusfehler und 0 Browserfehler. Installations-/Update-Test **3/3 PASS**,
  Zwei-Tab-/Storage-Test **4/4 PASS**, PWA-Artefakt mit 10 gehashten
  Artefaktdateien, davon 9 Allowlist-Assets.
- **OFFEN:** Mobile Web ist kein iOS-Gerätetest. iOS/Apple-Hardware,
  manuelle Screenreader-Abnahme und der vollständige sichtbare Zwei-AVD-
  Funktionslauf bleiben **NOT_RUN** bzw. offen.
## Arbeitspaket 11.12.2026 – keine Queue-Synchronisierung während Restore

- **Ausgang:** Der verschlüsselte Backup-Snapshot enthielt die separate Offline-Sync-Warteschlange bereits additiv. Es fehlte eine dauerhafte Schranke zwischen Queue-Import und Abschluss der Haushaltstabellen.
- **Implementierung:** Restore-ID wird an die SHA-256-Prüfsumme der bestätigten Sicherung gebunden. `pending_restore_gate` liegt im separaten Offline-Sync-SQLite-Speicher. Sync samt Receipt-Recovery und manuelle Queue-Mutationen prüfen die Sperre; Exporte sind währenddessen angehalten. Ein SQLite-Transaktionsschritt kann die Sperre nur für dieselbe Restore-ID wiederverwenden; ein paralleler anderer Restore wird abgewiesen. Der Adapter setzt sie vor dem Queue-Merge und gibt sie nur nach erfolgreichem Datei- und Haushaltstabellen-Commit frei.
- **Abbruch/Reparatur:** Ein unterbrochener Haushaltsrestore lässt die Sperre bestehen. Der additive Merge bleibt wiederholbar und über Request-IDs idempotent. Ein Dateifehler rollt den lokalen Dateistand wie bisher zurück; ein SQLite-Fehler entfernt die Sperre nicht.
- **Prüfungen:** 48 gezielte Tests, Vollregression **1166/1166 PASS**, PWA-Build `4ed52e8aa43913cf`, Chromium-Praxisablauf **PASS**. Kein Netzwerkzugriff im Browserlauf (0 externe Requests); keine echten oder produktiven Daten verwendet.
- **Risiken/offene Arbeit:** Reale iOS-Safari- und Cloud-Cross-Device-Wiederherstellung bleiben NOT_RUN. Das separate IndexedDB-VFS-Projekt erfordert weiter Restart-, Offline-, Integritäts-, Parallelzugriff- und Migrationsprüfungen, bevor SQLite umgestellt wird. Die Sperre selbst ersetzt diese Plattformabnahme nicht.
- **Abschluss/Veröffentlichung:** PR #71 normal gemergt (`1bb97f0a3d27c2d682bca4ef45389d9b6dc39f91`), Integration/main fast-forward-synchronisiert. Test-PWA-Deploy `dep-dce3unirblcs73a7ieig` **live**; HTTPS-Smoke 200. Der separate Safari-Prototyp besteht inzwischen **23/23** praktische WebKit-/Chromium-Checks; die App-Integration bleibt bewusst offen, bis API-Kompatibilität und Datenexport/Migration gesichert sind.
