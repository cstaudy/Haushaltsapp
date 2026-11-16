# Eigenständige iPhone-Testapp – Start und Freigabe

Stand: 2026-11-16. **Vorbereitet, nicht veröffentlicht.** Kein Build, kein TestFlight-Link und keine echten Testkonten sind derzeit vorhanden.

## Ziel

Eine auf **zwei iPhones eigenständig installierte** Haushaltsplanungs-App, ohne Expo Go. Private Einnahmen/Ausgaben bleiben privat; nur bewusst gemeinsam erfasste Daten sind geteilt. Keine Bankanbindung, keine Überweisungen. Nur erfundene Testdaten bis zur Sicherheitsfreigabe.

## Voraussetzungen für TestFlight

1. **Apple Developer Program** (kostenpflichtig, eine Mitgliedschaft für beide Testgeräte genügt).
2. Ein Apple-Developer-/App-Store-Connect-Zugang für die Person, die die App veröffentlicht, sowie ein **Expo-Konto**.
3. Node.js auf Windows, Zugriff auf das private GitHub-Repository und zwei iPhones mit der **TestFlight-App**.
4. Eine eindeutige iOS Bundle-ID (in `mobile/app.json` noch **nicht** gesetzt). Bei der ersten Apple-Signierung passend zum eigenen Entwicklerkonto festlegen. Keine fremde Kennung kopieren.
5. Expo/EAS-Anmeldung und Apple-Signierungsrechte. **Keine Zugangsdaten oder Zertifikate im GitHub-Repository speichern.**

## Build vom Windows-PC aus

```powershell
cd "C:\Haushaltsapp\mobile"
npm install
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform ios --profile iphone-test
```

Vor dem ersten Build prüfen, dass die EAS-Projektverknüpfung und die iOS Bundle-ID zum **eigenen** Konto gehören. `build:configure` kann Dateien verändern; Änderungen vor dem Commit kontrollieren. Das Profil `iphone-test` verwendet die für TestFlight erforderliche Store-Signierung. Bei Signierungsfragen den Anweisungen von EAS folgen. **Ein Build allein veröffentlicht noch keine App.**

## TestFlight-Verteilung

Nach erfolgreichem signiertem Build:

```powershell
npx eas-cli@latest submit --platform ios --latest
```

In **App Store Connect → TestFlight** die Verarbeitung abwarten, Testinformationen ergänzen und zwei Tester einladen. Bei externen Testern kann eine Beta-App-Review erforderlich sein. Die Einladung wird von Apple versendet; ohne erfolgreiche Verarbeitung und Einladung existiert kein nutzbarer Installationslink.

**Achtung:** Die aktuelle native App hat noch keine vollständig abgenommene geräteübergreifende Zwei-Personen-Synchronisierung. TestFlight ermöglicht zunächst einen **eigenständigen lokalen iPhone-Test**; zwei iPhones werden dadurch nicht automatisch gekoppelt.

## Was beide zuerst testen sollen

- App startet ohne Expo Go und ohne Absturz.
- Demo-Haushalt mit ausschließlich fiktiven Werten öffnen.
- Einnahmen, Ausgaben, Kategorien, Fixkosten und Abos prüfen.
- Daten nach Schließen/Neustart erneut prüfen.
- Private und gemeinsame Kennzeichnungen nicht mit tatsächlicher Freigabe verwechseln.
- Vor einer echten Kopplung: Zwei-Testkonten- und Sicherheitscheckliste unter [ZWEI-TESTKONTEN-IPHONE-FREIGABE.md](ZWEI-TESTKONTEN-IPHONE-FREIGABE.md) vollständig bestehen.

## Alternative ohne bezahlte Mitgliedschaft

Mit **Expo Go** kann die native Oberfläche auf beiden iPhones über einen lokalen Windows-Entwicklungsserver getestet werden. Das ist keine eigenständige Installation. Siehe [WINDOWS-IPHONE-START.md](WINDOWS-IPHONE-START.md). Ein iOS-Simulator-Build läuft **nicht** auf einem echten iPhone.

## Noch vor echter Freigabe offen

- Native App mit sicheren zwei getrennten Testkonten und gemeinsamem Haushalt verbinden.
- Datenschutz-/Berechtigungsprüfungen, Backend-Hosting mit HTTPS, Backup und Wiederherstellung.
- Automatisierte Tests ausführen, EAS-Build durchführen, tatsächliche Installation und Tests auf zwei iPhones bestätigen.

## Referenzen

- https://docs.expo.dev/build/introduction/
- https://docs.expo.dev/submit/ios/
- https://docs.expo.dev/submit/testflight/
