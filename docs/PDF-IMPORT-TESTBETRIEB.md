# PDF-Kontoauszüge – lokaler Testmodus

Die iPhone-Web-App kann nach dem Render-Build bis zu drei Kontoauszüge auswählen. CSV-Dateien werden bis 1 MB verarbeitet. Für PDFs bis 8 MB und 60 Seiten liest PDF.js lokal den **eingebetteten Text** aus; die JavaScript-Dateien werden beim Build lokal mit der Website ausgeliefert, nicht von einem CDN nachgeladen. Keine Bankdatei wird an Render übertragen.

Nur eindeutig formatierte PDF-Zeilen (Datum | Beschreibung | Betrag oder TAB-getrennt) werden als Buchungen in einer **schreibgeschützten Vorschau** erkannt. Banktypische Spaltenlayouts müssen bankabhängig ergänzt werden; gescannte PDFs haben ohne OCR keinen Text. Unklare Zeilen werden nicht automatisch als Einnahmen oder Ausgaben interpretiert. Es gibt keine automatische Buchung oder Übernahme.

**Render-Build Command nach Merge:** `npm install --ignore-scripts --no-audit --no-fund --no-package-lock && node scripts/check-render-build.cjs`. Erst mit diesem Build Command wird das PDF-Lesemodul aus `pdfjs-dist` lokal in `public-demo/vendor` kopiert. Ohne das Modul zeigt die App eine verständliche Fehlermeldung. Der Build benötigt dafür einmalig Zugriff auf das npm-Registry. Vor Aktivierung mit einem echten Render-Build und synthetischen Test-PDFs verifizieren.

**Datenschutz:** Die Render-Website ist noch ohne persönliche Anmeldung. Nur anonymisierte Testdokumente verwenden. Keine echten Bankdokumente vor Freigabe der Datenschutz- und Browserprüfung.
