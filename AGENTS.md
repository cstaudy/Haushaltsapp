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
