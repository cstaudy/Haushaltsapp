# Haushaltsplaner für Windows (Electron-Testversion)

Die Desktopversion lädt dieselbe Expo-Webapp wie die PWA. Sie ist keine zweite Fach-App und verwendet keine zusätzliche Cloud- oder Updateplattform.

## Voraussetzungen

- Node.js und npm
- Mobile-Abhängigkeiten installiert: `npm ci --prefix mobile`
- Electron-Abhängigkeiten installiert: `npm ci --prefix desktop/electron`

## Windows-Portable-Paket erstellen

Im Repository-Stamm ausführen:

```powershell
npm run package:win --prefix desktop/electron
```

Der Befehl erzeugt den Expo-Webexport, bereitet dieselben lokalen OCR-/SQLite-WASM-Ressourcen wie die PWA auf, lädt die festgelegte Electron-Runtime mit ihrer veröffentlichten Prüfsumme und kopiert anschließend Electron plus App in `desktop/electron/dist/Haushaltsplaner-Test-0.1.1-win-x64/`. Das Programm wird während der Paketierung nicht gestartet. Bereits vorhandene Zielordner werden nicht überschrieben.

Das portable Testpaket ist lokal und standardmäßig offline. Es bindet ausschließlich `127.0.0.1:41739` und verwendet den stabilen Web-Origin `http://localhost:41739`, den die bestehende PWA für ihren Service Worker erwartet. COOP/COEP/CORP werden für SQLite-WASM gesetzt; Origin und Port bleiben für persistente lokale Daten über Starts hinweg stabil. Eine belegte Portnummer führt zum Startabbruch statt zum Wechsel auf einen anderen Speicher-Origin. Externe Requests, Navigation und neue Fenster werden blockiert. Das Paket enthält keinen automatischen Updater.

Lokale Daten liegen im Electron/Chromium-Profil des Windows-Benutzers und sind getrennt von Browser-PWA und Smartphone. Das ist keine Datenmigration zwischen Geräten und kein Nachweis nativer iOS-/Android-Ausführung. Für den ersten Desktop-Test ausschließlich synthetische Finanzdaten verwenden.

## Grenzen

- Die Windows-Ausgabe ist ein Testpaket; Signierung und Installer sind nicht eingerichtet.
- Die Cloud-/Haushaltssynchronisierung wird im Desktop-Testpaket durch die externe Netzwerkblockade nicht genutzt.
- Noch kein Electron-Prozess wurde gestartet. Unit-Tests prüfen den lokalen Dateiserver, Header, WASM-MIME, verbotene Methoden, Traversal und das portable Paketlayout.
