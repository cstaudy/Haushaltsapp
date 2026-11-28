# Haushaltsapp – dauerhafte Entwicklungsregeln

## Git und GitHub

- Zielbranch für geprüfte Entwicklungsstände: `integration/complete-haushaltsapp-consolidation`.
- Normale Pushes auf diesen Branch sind dauerhaft freigegeben. Vor jedem Push müssen relevante Tests und ein Secret-Scan erfolgreich sein.
- Kein Force-Push, kein Push nach `main` und kein Merge nach `main` ohne ausdrückliche Freigabe.
- Pull Request #43 darf auf dem bestehenden Entwicklungsbranch aktualisiert werden.

## Neon-Testumgebung

- Ausschließlich Projekt `green-rice-05247782`, Branch `dev-cloud-storage` (`br-quiet-base-bgggo9zw`) und Datenbank `haushaltsapp` verwenden.
- Cloud-Backup bleibt standardmäßig deaktiviert; keine produktive Aktivierung, Migration oder Bereitstellung.
- Nur synthetische Testdaten verwenden. Keine automatische Löschung bestehender Testobjekte.
- Direkten Neon-Host mit vollständiger TLS-Zertifikats- und Hostnamenprüfung verwenden; niemals TLS-Prüfungen umgehen oder den Pooler für diesen Test verwenden.
- Secrets ausschließlich über geschützte lokale Secret-Stores oder prozessgebundene Eingaben beziehen. Keine Secrets in Chat, Argumenten, Dateien, Logs oder Git.

## Qualität und Plattformen

- Nach Änderungen Regressionstests, Syntaxprüfung und Secret-Scan ausführen.
- Cloud-UI bleibt hinter dem Feature-Flag deaktiviert, solange keine ausdrückliche Testaktivierung für den isolierten Branch vorliegt.
- Android- und Browserprüfungen lokal durchführen, wenn Werkzeuge verfügbar sind. Reale iOS-Ausführung unter Windows ehrlich als `NOT_RUN` dokumentieren, sofern kein Apple-Gerät/Xcode verfügbar ist.
- Kostenpflichtige Dienste, echtes Finanzmaterial, Änderungen an `CFS-Zockt`, Deployment und automatische Löschung sind ausgeschlossen.

## Dauerauftrag und Abnahmematrix

- Die Auftraggeberfreigabe gilt dauerhaft für die selbstständige Bearbeitung aller sieben Phasen innerhalb dieser Sicherheitsgrenzen. Nach einem Arbeitspaket dokumentieren, testen und mit unabhängigen Aufgaben fortfahren; nicht auf eine weitere Zwischenfreigabe warten.
- Die zentrale Abnahmematrix steht in `docs/ABNAHMEMATRIX-7-PHASEN.md`. Ein Status darf nur mit nachvollziehbarem Quellcode-, Test- oder Gerätenachweis gesetzt werden.
- Geprüfte Commits dürfen auf `integration/complete-haushaltsapp-consolidation` gepusht werden. Force-Push, `main`, Deployment, Produktivmigration, echte Finanzdaten, kostenpflichtige Dienste und automatische Löschung bleiben ausgeschlossen.
- Historische BLOCKED-/NOT_RUN-Berichte bleiben als Verlauf erhalten; ein aktueller Abschnitt oder die Abnahmematrix hat Vorrang für den gegenwärtigen Status.

## Isolierter mobiler Cloud-UI-Test

- Der lokale Android-UI-Test darf den Loopback-Fixture-Transport nur mit `__DEV__` und `EXPO_PUBLIC_MOBILE_CLOUD_UI_TEST=1` aktivieren. Diese Testschalter dürfen nicht in produktive Builds oder produktive Konfigurationen übernommen werden.
- Die synthetische Recovery-Key-Übergabe erfolgt ausschließlich innerhalb des lokalen Fixture-Prozesses und des geschützten App-SecureStore. Schlüsselwerte dürfen weder als ADB-/CLI-Argument noch in Dateien, Logs oder Chat erscheinen.
- Beleg-/Dokument-Fixtures sind deterministisch, synthetisch und ausschließlich test-only. Der produktive Cloud-Default bleibt deaktiviert; iOS-Ausführung unter Windows ist ohne Apple-Toolchain als `NOT_RUN` zu dokumentieren.

## Verbindliche Design- und UX-Folgephase

- Nach der fachlichen Bearbeitung der sieben Phasen folgt eine eigenständige Design-/UX-Abnahme. Die verbindlichen Regeln stehen in `docs/DESIGN-UX-PHASE.md` und die Bildschirm-/Zustandsliste in `docs/SYNTHETIC-UI-SCREENSHOT-MANIFEST.md`.
- Bis zu diesem Gate keine umfassende optische Neugestaltung durchführen. Neue Funktionen müssen trotzdem verständlich beschriftet, konsistent gruppiert, tastatur-/touchbedienbar und mit sicheren Fehler- und Bestätigungszuständen versehen sein.
- Screenshots und UI-Fixtures dürfen ausschließlich synthetische Daten enthalten. Keine echten Finanzdaten, Dokumente, Recovery-Schlüssel oder Secrets in Aufnahmen, Fixtures, Logs oder Git.
- Browser- und Android-Screenshotnachweise werden mit Plattform, Zustand, Fixture-Version und Commit dokumentiert. iOS unter Windows bleibt ohne Apple-Toolchain `NOT_RUN`.

## Aktueller autonomer Arbeitsstand 28.11.2026

- Der reproduzierbare lokale Gate-Befehl ist `node scripts/run-full-regression.cjs`. Der aktuelle Lauf umfasst Root CJS 602/602, Root ESM 12/12, Mobile CJS 20/20, Mobile ESM 264/264 und Backend 77/77: insgesamt 975/975 PASS.
- Fuer die isolierte Zwei-Nutzer-Android-Pruefung sind `MOBILE_TWO_USER_UI_TEST=1` und ein Loopback-Backend erforderlich. Die synthetischen Testkonten, Owner-/Member-Rollen und Haushaltsdaten duerfen nur in dieser Entwicklungsumgebung verwendet werden.
- Native OCR und Spracheingabe sind lokal eingebunden und bestaetigungspflichtig. Fehlt ein lokales Offline-Sprachmodell, muss die UI den Zustand als nicht verfuegbar anzeigen; kein Netzwerk-Fallback und keine automatische Buchung sind zulaessig.
- Dokumentimporte speichern nach erfolgreicher lokaler Kopie den SHA-256-Hash der tatsaechlichen Bytes. Hash- oder Pfadfehler bleiben fail-closed.
- Der Standardbuild bleibt ohne Cloud- und Zwei-Nutzer-Testflags deaktiviert. Browser-Realbetrieb, iOS unter Windows und reale Geraete bleiben `NOT_RUN`, bis geeignete externe Werkzeuge vorhanden und freigegeben sind.
