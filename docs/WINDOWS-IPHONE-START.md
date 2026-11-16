# Haushalts-App auf dem iPhone testen – Windows-Anleitung

Stand: 2026-11-16. **Entwicklungsmodus, noch nicht für echte Bankdaten freigegeben.** Kein Apple-Developer-Abo erforderlich. Expo Go ist eine Entwicklungs-App und keine eigenständige TestFlight-Installation.

## Vorbereitung

1. Auf dem Windows-PC **Node.js LTS** von https://nodejs.org/ installieren. Nach Installation PowerShell neu öffnen und `node --version` und `npm --version` ausführen.
2. Auf dem iPhone **Expo Go** aus dem App Store installieren. PC und iPhone zunächst mit demselben WLAN verbinden. Keine VPN-Verbindung während des lokalen Tests.
3. Repository von https://github.com/cstaudy/Haushaltsapp herunterladen: **Code → Download ZIP** und ZIP in einen einfachen Ordner entpacken, beispielsweise `C:\\Haushaltsapp`. Alternativ mit Git klonen.
4. In PowerShell in den entpackten Ordner `mobile` wechseln (Pfad an tatsächlichen Ordnernamen anpassen).

## Start in PowerShell

```powershell
cd "C:\Haushaltsapp\mobile"
npm install
npx expo start --go
```

**Wichtig:** Der Ordner muss tatsächlich die Datei `package.json` enthalten. Wenn der ZIP-Download einen zusätzlichen Unterordner `Haushaltsapp-main` erzeugt hat, den Pfad entsprechend anpassen. `npm install` benötigt eine Internetverbindung.

Expo zeigt einen QR-Code an. **iPhone:** Kamera öffnen, QR-Code scannen und den Link in Expo Go öffnen. PowerShell während des Tests geöffnet lassen.

Falls Expo Go meldet, dass die installierte SDK-Version nicht zur App passt, **nicht blind auf eine andere Expo-Version aktualisieren**: Fehlermeldung als Screenshot schicken. Falls der lokale Verbindungsaufbau trotz gleichem WLAN scheitert, in PowerShell `npx expo start --go --tunnel` versuchen. Ein Tunnel ist ein externer Entwicklungs-Vermittlungsdienst; keine echten Finanzdaten darüber testen.

## Was auf dem iPhone zuerst prüfen?

1. App öffnet sich ohne roten Fehlerbildschirm.
2. In **Konten** ein Konto mit Bankname **VKB**, Kontoname **Girokonto Test** und fiktivem Stand **10,00 €** anlegen.
3. Die Kontenliste zeigt **VKB**, **Girokonto Test** und **Manuell erfasst**.
4. App vollständig schließen und in Expo Go erneut öffnen. Konto und Bankname müssen noch vorhanden sein.
5. Konto bearbeiten: Bankname ändern und wieder zurückändern; prüfen, ob die Änderung nach Neustart bleibt.
6. Einen Screenshot **ohne echte IBAN, echte Kontostände, Namen oder Zugangsdaten** schicken, wenn etwas unklar ist.

## Zwei iPhones

Beide können Expo Go installieren und denselben Entwicklungsserver über das WLAN öffnen. **Die lokalen Daten sind trotzdem getrennt.** Für automatische gemeinsame Haushaltsdaten muss später der geschützte Backend-Dienst erreichbar sein. Die Anmeldung im Backend-Bereich ist bei diesem reinen lokalen Test noch nicht nutzbar.

## Fehler melden

Bitte bei Problemen **die erste rote Fehlermeldung** am iPhone und die letzten sichtbaren Zeilen aus PowerShell als Screenshot schicken. Geheimnisse, private Daten, QR-Codes mit Tokens und Adressen vorher verdecken.

## Sicherheitsgrenze

Expo Go, unbestätigte lokale Datensicherung und ungetestete Migration sind kein freigegebener Speicher für echte Finanzdaten. Zunächst nur Testwerte. Bankname ist **keine** automatische Bankanbindung; es werden keine Bankpasswörter benötigt.
