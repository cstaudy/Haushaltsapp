# Lokaler iPhone-PWA-Test

## Aktueller Hoststatus 30.11.2026

- Lokale URL: `https://10.0.0.169:8443/`; Zertifikat-Fingerprint `D4D9FD26DA22A63F6897F3D291DBDC02387F5ECE`.
- Die Windows-Regel `Haushaltsapp iPhone PWA 8443 Private LAN` ist nach UAC aktiv: nur Profil `Private`, TCP 8443, `10.0.0.0/24` nach `10.0.0.169`, Programm `C:\Program Files\nodejs\node.exe`.
- Das aktuelle Smartphone-Testpaket liegt in `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test` und enthaelt Zertifikat, QR-Code, URL, APK und Anleitung; kein PFX und kein privater Schluessel.

## Aktueller lokaler Nachweis 30.11.2026

- Kanonische Adresse fuer den bereitgestellten Testhost: `https://10.0.0.169:8443/`.
- QR-Code: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\pwa-url-qr-current.png`.
- Oeffentliches Vertrauenszertifikat fuer diesen lokalen Host: `C:\Users\cstau\Desktop\Haushaltsapp – Smartphone-Test\Haushaltsapp-Local-Server-Trust-8443-current.cer`. Nur dieses Zertifikat manuell auf dem iPhone installieren und danach in den iOS-Zertifikatsvertrauenseinstellungen aktivieren.
- Der Host wurde nicht oeffentlich veroeffentlicht. Die eng begrenzte private LAN-Firewallregel fuer Port 8443 ist aktiv; es gibt kein Portforwarding und keine globale Firewallfreigabe.
- Strikte Node-TLS-Pruefung des 8443-Hosts: **PASS**, HTTP 200, COOP `same-origin`, COEP `credentialless`, CORP `same-origin`, Allowlist 10 Assets.
- Zusatzausfuehrung im Edge-Testfenster auf `https://10.0.0.169:8444/`: **PASS**; die echte Haushaltsapp zeigte die Startseite nach SQLite-WASM-/Worker-Initialisierung. Der verschachtelte WASM-Pfad wird durch die rekursive Host-Allowlist ausgeliefert.
- Der iPhone-Safari-/Home-Screen-/Offline-/Reload-/Quota-/Mehrtab-Nachweis bleibt **NOT_RUN**, weil kein iPhone bedient wurde.

Der Testhost ist ausschließlich für das private Heimnetz bestimmt. Er bindet an die lokale IPv4-Adresse, verwendet HTTPS mit einer lokalen CA und setzt:

- `Cross-Origin-Opener-Policy: same-origin`
- `Cross-Origin-Embedder-Policy: credentialless`
- `Cross-Origin-Resource-Policy: same-origin`
- `Cache-Control: no-store`

Die lokale CA muss auf dem iPhone ausdrücklich installiert werden. Danach in iOS unter **Einstellungen → Allgemein → Info → Zertifikatsvertrauenseinstellungen** das Root-Zertifikat vollständig aktivieren. Safari darf nur ohne Warnung und ohne deaktivierte Zertifikatsprüfung verwendet werden. Die CA- und Serverdateien bleiben außerhalb des Git-Checkouts und werden nicht committed.

Nach der Trust-Aktivierung:

1. iPhone und Windows-PC mit demselben privaten WLAN verbinden.
2. QR-Code oder `https://<lokale-ip>:8443/` in Safari öffnen.
3. Warten, bis die lokale SQLite-WASM-Initialisierung die echte Startseite zeigt.
4. Über **Teilen → Zum Home-Bildschirm** installieren.
5. Mit synthetischen Daten Start, Buchung, Reload, Offline-Neustart und Dokumentimport prüfen.

Die lokale PWA ist kein Produktionshost. Keine öffentlichen DNS-Einträge, kein Portforwarding, keine echten Finanzdaten und keine produktive Cloud-Aktivierung verwenden.
