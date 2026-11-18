# Render als Testumgebung (ohne GitHub-Actions-Minuten)

Hauptanwendung: `haushaltsplaner-vorschau`, Repository `cstaudy/Haushaltsapp`, Branch `main`, Publish Directory `public-demo`.

## Test-Build

Im Render Dashboard des **bestehenden** Dienstes unter Settings → Build & Deploy → Build Command setzen:

```sh
node scripts/check-render-build.cjs
```

Das Skript führt mit Node.js die statischen Asset-Prüfungen, Syntaxprüfung, PWA-Regressionen, elf Modul-Testdateien und `npm test` im Backend aus. Beim ersten Fehler beendet es den Build mit Fehlercode; Render soll dann die bisherige Live-Version behalten. Keine Bankdaten oder Geheimnisse in Logs einfügen.

Voraussetzung: Render-Build-Umgebung mit Node.js >=22 und `npm`. Es sind keine `npm install`-Schritte vorgesehen; das Backend nutzt keine externen Abhängigkeiten. Falls ein Build wegen der Umgebung fehlschlägt, die bestehende Live-Version nicht löschen, sondern das Build-Log prüfen.

Das optionale `render.yaml` beschreibt **nur einen** Dienst. Nicht als neuen Blueprint anlegen, wenn der bestehende Render-Dienst dadurch dupliziert würde. Änderungen am Build Command des vorhandenen Dienstes erfolgen separat im Render Dashboard.

## Live testen ohne Apple-Entwicklerabo

Die HTTPS-Website kann direkt im iPhone-Safari getestet und über Teilen → Zum Home-Bildschirm als Web-App hinzugefügt werden. Für diesen privaten PWA-Test ist keine App-Store-Veröffentlichung und kein Apple-Developer-Programm nötig. Das ist kein Ersatz für eine spätere native iOS-App oder App-Store-Veröffentlichung.

## Grenzen

Der erfolgreiche Build ist kein vollständiger echter iPhone-/Android-Browsertest. GitHub Actions bleiben konfiguriert, auch wenn ihr kostenloses Compute-Kontingent derzeit ausgeschöpft ist. Die App ist eine Testversion ohne produktionsreife serverseitige Freigabe oder Bankanbindung.
