# Import- und Freigabecheckliste (Entwurf)

Stand: 18.11.2026. Diese Checkliste beschreibt offene Freigabekriterien, **keine** produktive Bankanbindung. Für die öffentliche Demo ausschließlich fiktive Daten verwenden.

## 1. CI und Diagnose

- [ ] GitHub Actions `Project quality checks`: `backend` und `pwa` starten tatsächlich und erzeugen Steps/Logs.
- [ ] Ursache der Jobs ohne Steps klären (GitHub Runner-/Repository-Einstellungen, Berechtigungen, Actions-Abrechnung oder Infrastruktur). Aktuell enden beide Jobs nach wenigen Sekunden ohne Runner-Namen und ohne abrufbare Logs; daraus lässt sich **kein** konkreter Testfehler ableiten.
- [ ] Danach einen vollständigen grünen Lauf für denselben PR-Commit dokumentieren. Keine Freigabe allein aufgrund eines vorhandenen Testskripts.

## 2. Tests und Datenqualität

- [ ] Node-Tests für CSV, PDF-Text, Monatsgruppierung, Dubletten, Verträge und Datenschutz erfolgreich ausführen.
- [ ] Mit **erfundenen** Beispielen auf iPhone/Android/Desktop testen: fehlerhafte Daten, mehrere Dateien, ungültige Währungen, identische Zahlungen, fehlende Buchungstage.
- [ ] Fehlerhafte Zeilen dürfen nicht unbemerkt in Monatswerte einfließen; unlesbare Dateien und Konflikte bleiben sichtbar.

## 3. Oberfläche und Monatsansicht

- [ ] Monatsauswahl, private Konten, gemeinsames Budget und Prüfhinweise auf kleinen Displays testen.
- [ ] Vorschau muss erkennbar als `schreibgeschützt` beschriftet sein; Hinweise dürfen nicht wie bestätigte Zahlungen aussehen.
- [ ] Tastatur, Screenreader-Beschriftungen und lange Buchungstexte testen.

## 4. Privatsphäre und gemeinsame Finanzen

- [x] Haushaltsprojektion enthält nur explizit freigegebene Betragsanteile und technische Referenzen, keine privaten Beschreibungen/IBANs.
- [x] Nichtstring-/nichtnumerische Vertrags-IDs werden nicht in Referenzen umgewandelt.
- [ ] Berechtigungsprüfung auf dem Backend vor echter Zwei-Personen-Synchronisierung ergänzen; eine reine Browserprojektion ist **keine** Zugriffskontrolle.
- [ ] Eigentümerwechsel, Widerruf der Freigabe und getrennte Konten Ende-zu-Ende testen.

## 5. Import und Speicherung

- [x] CSV-/PDF-Textauswertung bleibt eine lokale, schreibgeschützte Vorschau; kein automatischer Buchungsimport.
- [ ] Produktentscheidung vor echter Übernahme: explizite Bestätigung pro Buchung oder Stapel, Rückgängig-Funktion, Konto-/Eigentümerprüfung, idempotente Dublettenerkennung und revisionsfähige Fehlermeldungen.
- [ ] Keine produktive Übernahme ohne grüne CI, Sicherheitsprüfung und eindeutige Zustimmung der Nutzer.

**Freigabestatus:** Blockiert durch fehlgeschlagene CI-Jobs und offene Ende-zu-Ende-Prüfungen. PR bleibt Entwurf; nicht mergen oder deployen.
