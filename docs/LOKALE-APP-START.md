# Lokaler Start der tatsächlichen App

Der zentrale Start erfolgt aus dem Repository-Root über:

```powershell
.\scripts\start-local-app.ps1 -TwoUserTest
```

Damit startet die echte Expo-/React-Native-App mit ausgeschaltetem Cloud-Default und einem ausschließlich loopbackgebundenen Backend mit In-Memory-Datenbank. Es werden nur synthetische Testidentitäten verwendet. Der Start löscht keine App-, Emulator- oder Datenbankdaten.

Für die Webansicht:

```powershell
.\scripts\start-local-app.ps1 -TwoUserTest -Web -MetroPort 8081 -ApiPort 8787
```

Die Browser-Transportabnahme verwendet für jeden Testlauf eigene Browserkontexte und ein eigenes frisches In-Memory-Backend:

```powershell
$env:NODE_PATH = Join-Path $env:TEMP 'haushaltsapp-playwright-runner\node_modules'
node scripts/browser-two-user-ui-test.cjs
```

Der Browser-Transportlauf ist von der statischen Designvorschau getrennt und prüft echte authentifizierte Requests, Berechtigungen, Versionskonflikte, Offline-Replay, einmalige Synchronisierung, Kontenfreigabe, Löschung, Rechteentzug, Haushaltstrennung und private Datentrennung.

Nach dem Beenden von Expo wird der nur für den Testlauf gestartete Backendprozess beendet. Produktive Cloud-Aktivierung, Deployment, echte Finanzdaten und Push/Merge nach `main` bleiben ausgeschlossen.
