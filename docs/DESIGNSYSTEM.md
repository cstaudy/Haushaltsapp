# Haushaltsapp – Produkt-Designsystem

Stand: 30.11.2026

Nachtrag: Die ThemeProvider-Shell ist in der echten App aktiv. Desktop verwendet eine Seitenleiste, Smartphone eine beschriftete Unterleiste. Vier Akzentfarben wurden in Hell- und Dunkelmodus praktisch bedient; die vollständige Unterpanel-Tokenisierung bleibt als Folgepaket dokumentiert.

Die freigegebene kombinierte Richtung A+B+C wird in der echten Expo-/React-Native-Shell umgesetzt. Die HTML-Vorschau ersetzt keine Funktion.

## Token und Plattformen

`mobile/src/designSystem.mjs` liefert gemeinsame Farbrollen für Hintergrund, Oberflächen, Text, Hinweise, Fehler, Trennlinien und Statusflächen. Enthalten sind vier Akzentfarben (Teal, Blau, Violett, Koralle), die Darstellungsmodi System/Hell/Dunkel und österreichische Euroformatierung. Die Auswahl wird lokal im geschützten Store gespeichert. `mobile/App.js` verwendet die Token für Shell, Karten, Formulare, Chips, Listen und Tab-Bar.

## Informationsarchitektur

Die Hauptnavigation lautet `Start · Finanzen · Erfassen · Planung · Mehr`. Die bestehenden echten Panels bleiben erhalten: Finanzen öffnet die Analyse mit Zeitraum und Plan/Ist, Erfassen die Buchung mit Beleg/OCR/Sprache, Planung den vorhandenen Rechner und Mehr die Verwaltung, Dokumente, Sparziele, Haushalt, Profil und Cloud-Sicherung. Ein sichtbarer Bereichsschalter ermöglicht `Meine Finanzen` und `Gemeinsamer Haushalt`.

Kontostände, gebuchte Einnahmen/Ausgaben, Fixkostenpläne, Budgets, Rücklagen und gemeinsame Werte bleiben fachlich getrennt. Die vollständige Kennzahlenkarte und die Token-Übertragung in jedes Unterpanel sind ein nächstes Arbeitspaket.

## Nachweis

- Gesamtregression: **988/988 PASS**.
- Expo-Webexport: **PASS**.
- Designsystemtests: **3/3 PASS**; gezielte Design-/Szenariotests: **6/6 PASS**.
- Mobile npm audit: **0 vulnerabilities**.
- Browser-Produktbedienung: **NOT_RUN/BLOCKED**, da die Expo-Web-App im isolierten Edge-Lauf beim Web-SQLite-Initialzustand blieb. Kein Produkt-Screenshot wurde als Nachweis übernommen.
- Android: **NOT_RUN**, da der ADB-Dienst nicht startete. iOS unter Windows: **NOT_RUN**.

Alle Fixtures und Aufnahmen bleiben synthetisch. Cloud bleibt standardmäßig deaktiviert; keine produktiven Daten, Secrets, Migrationen, Löschungen oder Deployments wurden verwendet.
