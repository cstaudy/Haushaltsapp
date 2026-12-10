# Android-Testsignierung und Buildnachweis – 10.12.2026

## Release v10

- Artefakt: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-neuer-test-v10.apk`
- Paketname: `app.haushalt.planer.test2`
- VersionCode: `10`
- VersionName: `0.1.0-newtest.10`
- Zertifikat SHA-256: `59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`
- APK SHA-256: `51C9B8FE9599057F6DDC3B4D7047F649E0FA00C729E96F4CD958F0821C8FB08E`
- `scripts/verify-android-release-apk.cjs` verifizierte Paket, Version, einen RSA-3072-Signierer und APK Signature Scheme v2. Der bestehende geschuetzte Signaturpfad aktualisierte seine lokale Versionsmetadaten erst nach erfolgreicher Verifikation.

## Reproduzierbarer Windows-Build

- Der Ausgangscommit war `7d60525a092a1060c76d5c573962e1b84d6fe05f`.
- Der geschuetzte Build lief im separaten kurzen `C:\HA10`-Arbeitsbaum. Der vorhandene `C:\HA`-Arbeitsbaum wurde nicht veraendert. Weil `mobile/android` ignoriert ist, muss das Android-Projektgeruest fuer einen frischen Git-Arbeitsbaum aus dem passenden lokalen Checkout uebernommen oder durch Expo Prebuild erzeugt werden; generierte Caches wurden fuer diesen Lauf nicht kopiert.
- Gradle 9.4.1, Android SDK CMake 3.31.6 mit Ninja 1.12.1, NDK 27.1.12297006. Der Release-Build beendete Bundle, CMake und Signierung fuer `arm64-v8a`, `armeabi-v7a`, `x86` und `x86_64` erfolgreich.
- Das Buildskript setzt nun projektbezogen `android.cmakeVersion=3.31.6` und `expo.android.cmakeObjectPathMax=2048` im uebergebenen Gradle-User-Home. Die vier CMake-Caches weisen den Objektpfadwert nach. Abweichende oder doppelte Properties brechen ab, statt die bestehende Konfiguration still zu ueberschreiben.
- `Get-ExecutionPolicy -List` zeigte alle Scopes als `Undefined`; es gab keine Gruppenrichtlinie. `RemoteSigned` wurde nur im autorisierten PowerShell-Prozess verwendet. Nach dessen Ende war auch Process wieder `Undefined`; kein dauerhafter oder systemweiter Policy-Wechsel.

## Nicht durch diesen Build nachgewiesen

- Installation als Update ueber die vorhandene App mit Erhalt bereits gespeicherter Geraetedaten: **NOT_RUN**.
- Echter Safari-/iPhone-Lauf: **NOT_RUN**. Die persistente SQLite-Initialisierung scheitert weiterhin im dokumentierten Playwright-WebKit-Port am OPFS-`createSyncAccessHandle`; kein fluechtiger Fallback ist aktiv.
- `npm audit` konnte den Registry-Bulk-Advisory-Endpunkt nicht erreichen. Die bekannten drei moderaten Transitiven bleiben offen.
- Die APK wurde aus dem bereits gemergten App-Quellstand erstellt; in diesem Arbeitspaket geaenderte Dateien betreffen ausschliesslich Buildhelper und Dokumentation.
