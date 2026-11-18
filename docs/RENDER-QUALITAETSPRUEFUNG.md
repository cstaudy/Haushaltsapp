# Render-Bereitstellung und Qualitätskontrolle

Stand: 18. November 2026

## Tatsächlich verwendete Render-Dienste
- **haushaltsplaner-vorschau**: Static Site, Branch `main`, Publish Directory `public-demo`, Auto-Deploy aktiv. Build Command derzeit nur `echo 'Static demo only'`.
- **haushaltsapp-handy-demo**: Static Site, Branch `main`, Publish Directory `docs/demo`, Auto-Deploy aktiv. Build Command derzeit nur `echo 'Static demo, no build'`.

Beide Dienste haben den Squash-Merge `a51e2ebf3599f054a6cb6714a60e0f2cd6aac057` erfolgreich bereitgestellt. Die zwei Websites enthalten **verschiedene** Oberflächen und sind keine synchronisierten Konten.

## Qualitätsprüfung
`node scripts/check-render-static.cjs` prüft vor einem Release die veröffentlichten HTML-Einstiege, PWA-Manifeste, Icons, lokalen Script-Verweise und (sofern vorhanden) Service-Worker-Shell-Dateien beider Render-Ordner. Die Prüfung läuft zusätzlich im GitHub-Workflow `Project quality checks`.

**Wichtig:** Ein Render-Status `live` beweist nur die Bereitstellung. Render führt mit den aktuellen Echo-Build-Commands keine Anwendungstests aus. Die GitHub-Actions-Jobs sind zuletzt noch vor der Runner-Zuweisung fehlgeschlagen; CI muss deshalb gesondert repariert und grün bestätigt werden. Der neue statische Check ist keine Ersatzprüfung für Backend-Tests, echte Geräte oder Browser-E2E-Tests.

## Nächster Schritt in Render (manuell)
Nach erfolgreichem GitHub-CI-Lauf können die Build Commands der beiden Static Sites unter Render Dashboard → Settings → Build & Deploy auf `node scripts/check-render-static.cjs` umgestellt werden, **sofern** die Render-Build-Umgebung Node.js bereitstellt. Bis dahin keine automatische Umstellung: Ein fehlerhafter Build-Command könnte die Veröffentlichung blockieren.

Die Datenschutzgrenze bleibt bestehen: keine echten Bankdaten in CI oder Render-Logs, kein automatischer Import und keine implizite Haushaltsfreigabe.
