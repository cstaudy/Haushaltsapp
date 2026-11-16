# Kostenlose iPhone-Web-App (PWA) – Entwicklungsstand

Die Dateien `index.html`, `manifest.webmanifest`, `icon.svg` und `service-worker.js` bilden eine **lokale Offline-Demo**. Die Demo kann über einen HTTPS-Host als Home-Screen-Web-App installiert werden. **Noch keine sichere Zwei-Personen-App:** keine Anmeldung, keine echte gemeinsame Datenfreigabe, keine Synchronisierung.

## Lokal auf Windows prüfen

Im Repository-Stammordner mit installiertem Python:

```powershell
cd docs/browser-test
python -m http.server 8000
```

Auf dem Windows-PC `http://localhost:8000` öffnen. Auf dem iPhone funktioniert die PWA-Installation mit Service Worker regulär nur über HTTPS. Ein lokaler HTTP-Test am PC ersetzt keinen iPhone-Installationstest.

## Sichere Testgrenzen

Nur erfundene Beträge. Der Browser speichert lokal; ein „gemeinsam“ markierter Eintrag ist nicht mit dem anderen iPhone geteilt. Der JSON-Export ist unverschlüsselt und kein vollwertiges Backup. Keine Zugangsdaten oder Finanzdaten eingeben.

## Veröffentlichung

Das private Repository **nicht öffentlich stellen**. Eine separate statische Kopie könnte nach ausdrücklicher Zustimmung auf einem kostenlosen HTTPS-Host bereitgestellt werden. Ein öffentlich erreichbarer Link zur Demo bedeutet nicht, dass Benutzerkonten oder private Finanzdaten sicher sind.

## Weiterentwicklung

Verbindliche Dokumente: `docs/UEBERGABE.md`, `docs/ENTWICKLUNGSPLAN.md`, `docs/PROJEKT-FERTIGSTELLUNG.md`, `docs/API-VERTRAG-V1.md`. Nach jedem Commit Übergabe und Entwicklungsplan ergänzen.
