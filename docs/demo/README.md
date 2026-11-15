# Browser-Demo für das iPhone

Die Datei [index.html](index.html) ist ein eigenständiger mobiler Prototyp ohne Framework, Server oder Bankanbindung.

## Enthalten
- Einnahmen und Ausgaben erfassen
- Geschäft, Hauptkategorie, Datum und Betrag
- Saldo und Auswertung nach Kategorie
- Monatsbudgets und Buchungsverlauf
- Daten bleiben im `localStorage` des jeweiligen Browsers

## Auf dem Handy öffnen

Die Datei muss als Webseite über HTTPS bereitgestellt werden. GitHub speichert die Datei, **hostet sie aber nicht automatisch als Webseite**. Bei privaten GitHub-Repositories hängt GitHub Pages von den verfügbaren Plan- und Repository-Einstellungen ab. Nicht ohne Prüfung öffentlich schalten: Eine Pages-Seite kann öffentlich erreichbar sein, selbst wenn der Quellcode privat ist.

Eine alternative sichere Vorschau ist eine statische Hosting-Umgebung, die keine Finanzdaten erfasst. Diese Demo nutzt ausschließlich lokale Browserdaten.

## Grenzen
- **Nur Testdaten eingeben**: `localStorage` ist nicht für vertrauliche Finanzdaten geeignet.
- Browserdaten können bei Cache-Löschung oder privatem Modus verloren gehen.
- Kein gemeinsamer Haushalt, kein Login, keine Cloud-Synchronisierung.
- Keine installierbare native iOS-App.
- GitHub Pages oder ein anderes Hosting muss noch eingerichtet werden.
