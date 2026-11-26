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
