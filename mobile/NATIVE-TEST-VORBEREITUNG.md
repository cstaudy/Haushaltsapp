# Native Testvorbereitung

Diese Anleitung setzt eine netzwerkfÃ¤hige Entwicklungsumgebung voraus. Keine TLS-, Proxy- oder SicherheitsprÃ¼fung umgehen.

1. Im Repository `mobile/` ausfÃ¼hren:

   `npm.cmd install --no-audit --no-fund`

2. Expo-Konfiguration prÃ¼fen:

   `npx.cmd --no-install expo install --check`

   `npx.cmd --no-install expo config`

3. Metro im Terminal starten:

   `npm.cmd start -- --clear`

   Ein laufender Metro-Prozess ist kein GerÃ¤te- oder SQLite-Test.

4. Android mit vorhandenem Emulator oder USB-GerÃ¤t:

   `npm.cmd run android`

   Danach synthetisch prÃ¼fen: App-Start, Haushaltswechsel, Kontoanlage, Buchung, Belegmetadaten und read-only Diagnose. Keine echten Daten verwenden.

5. iOS auf macOS mit Simulator:

   `npm run ios`

   iOS-GerÃ¤tetests benÃ¶tigen zusÃ¤tzlich eine passende Apple-/Xcode-Umgebung; sie sind lokal unter Windows nicht ausfÃ¼hrbar.

6. FÃ¼r den Expo-Datei-Preflight muss der native Adapter eine nachweisbare Symlink-sichere LesefÃ¤higkeit liefern (`symlinkSafeRead === true`) und ausschlieÃŸlich `FileSystem.documentDirectory + 'receipts/'` verwenden. Ohne diesen Nachweis verweigert der Adapter die PrÃ¼fung fail-closed.

Nach jedem Codewechsel erneut ausfÃ¼hren:

`node --test src/*.test.mjs tests/*.test.cjs`

Native PASS-Meldungen dÃ¼rfen nur mit tatsÃ¤chlichem Emulator-/GerÃ¤teprotokoll dokumentiert werden.

