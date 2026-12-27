# Haushaltsplaner – Expo / React Native

Lokaler, experimenteller Entwicklungsstand für Android und iOS. **Nicht
produktionsreif.** Die aktuelle Abnahme ist in
`../docs/ABNAHMEMATRIX-7-PHASEN.md` und
`../docs/PRAKTISCHE-ABNAHME-2026-12-01.md` dokumentiert.

## Aktueller Stand 08.12.2026

### Kostenloser iPhone-Funktionstest ohne Mac

Für einen iPhone-Test ohne Safari und ohne Mac installiere **Expo Go** aus dem
App Store. Unter Windows im Ordner `mobile` startest du `npm run start:iphone`.
Scanne den angezeigten QR-Code mit der Kamera oder Expo Go. iPhone und PC müssen
im selben erreichbaren WLAN sein. Die App läuft, solange der Entwicklungsserver
auf dem PC aktiv ist; das ist keine eigenständig installierte Haushaltsapp.

Expo Go enthält weder das lokale ML-Kit-Kassenbon-OCR-Modul noch das Modul für
lokale Spracheingabe. Die App kennzeichnet beide Funktionen und lädt diese
Pakete dort nicht. Finanzbuchungen, SQLite, Navigation und weitere verfügbare
App-Bereiche können so geprüft werden. Der Test ersetzt keine eigenständige
iPhone-Installation. Ein tatsächlicher iPhone-Lauf ist mangels Gerät weiterhin
`NOT_RUN`.

Eine dauerhaft installierte native iPhone-App ohne Safari benötigt Apple-seitig
eine signierte Verteilung. Expo Go umgeht das nur für Entwicklungstests. Für
TestFlight und reguläre Geräteverteilung verlangt Apple eine Mitgliedschaft im
Apple Developer Program; die EU-Webverteilung verlangt ebenfalls Apple-
Autorisierung und weitere Voraussetzungen. Ohne Mac kann Expo den iOS-Build
remote erstellen, aber Signierung und Verteilung benötigen weiterhin die
Apple-Berechtigungen. Aktuelle Grenzen: `https://developer.apple.com/help/account/membership/programs-overview/`
und `https://developer.apple.com/support/web-distribution-eu/`.

- Die echte Expo-/React-Native-App verwendet die fünf Bereiche `Start`,
  `Finanzen`, `Erfassen`, `Planung` und `Mehr`. Die fachlichen Daten bleiben
  lokal bzw. im ausdrücklich gekennzeichneten synthetischen Testhaushalt;
  automatische Bankanbindung, produktiver Cloud-Betrieb und echte Finanzdaten
  sind ausgeschlossen.
- Die aktuelle echte Expo-PWA-Galerie umfasst **52/52 PASS**: 23 Routen in
  Hell/Dunkel auf Desktop und sechs mobile Webansichten. Die vollständige
  Browser-Accessibility-Prüfung umfasst **612 Controls**, 0 unbenannte
  Controls, 0 Fokusfehler und 0 Browser-/JavaScriptfehler. Die maschinenlesbaren
  Nachweise liegen unter `../docs/ui-screenshots/` und sind an die geprüfte
  Produktquelle `4df9be4` gebunden.
- `node scripts/run-full-regression.cjs` besteht aktuell mit **1108/1108
  PASS**; der fokussierte Mobile-/Android-/Security-Block besteht mit
  **56/56 PASS**. Der Mobile-Audit meldet **0 vulnerabilities**, der
  Secret-Pattern-Scan **0 Hochrisiko-Treffer**.
- Die Offline-Warteschlange bleibt konto- und haushaltsbezogen geschützt,
  verarbeitet Mutationen single-shot und behält unbestätigte Aufträge bis zur
  Serverbestätigung. Der aktuelle Native-Harness trennt das Loopback-Backend
  erst unmittelbar vor dem Offline-Speichern und wertet ADB-/Accessibility-
  Timeouts fail-closed aus.
- **Nicht als erledigt gewertet:** Der sichtbare native `offline-replay`-
  Speicher-/Synchronisationsfluss blieb in drei gezielten AVD-Versuchen
  `NOT_RUN`; der vollständige sichtbare Zwei-AVD-Folgefluss bleibt offen.
  iOS/Apple-Toolchain, echte Geräte, manuelle Screenreader-, Kamera- und
  Audioabnahme bleiben unter Windows `NOT_RUN`.

Die maßgebliche Detailmatrix und die aktuellen maschinenlesbaren Nachweise
stehen in `../docs/ABNAHMEMATRIX-7-PHASEN.md`, `../docs/STATUS.md` und
`../docs/ui-screenshots/`. Die folgenden Abschnitte behalten ihre historische
Entwicklungsgeschichte und werden nicht als aktueller Status interpretiert.

## Historischer Stand 03.12.2026

- Die echte Expo-/React-Native-App nutzt die fünf Bereiche `Start`,
  `Finanzen`, `Erfassen`, `Planung` und `Mehr` sowie lokale SQLite-Daten.
- Die aktuelle PWA-Galerie deckt 23 erreichbare Routen ab; die vollständige
  synthetische Accessibility-Prüfung meldet 573 Controls ohne unbenannte
  Controls oder Fokusfehler.
- Android-Native-OCR ist lokal verfügbar und schreibt Vorschläge erst nach
  ausdrücklicher Bestätigung. Ohne lokale Audioquelle bleibt Spracheingabe
  `NOT_RUN`; im Web wird keine automatische OCR zugesagt.
- Der isolierte Zwei-AVD-Lauf besteht mit 8/8 PASS. Das ist ein
  test-only-Loopback-Nachweis und keine Produktions- oder iOS-Freigabe.

Ältere Abschnitte dieses Dokuments beschreiben bewusst historische
Entwicklungsstufen. Für den aktuellen Status gelten die oben verlinkte Matrix,
der aktuelle praktische Abnahmebericht und die maschinenlesbaren Reports unter
`../docs/ui-screenshots/`.

## Historischer Stand 04.12.2026

- Commit `ca2ca9a` macht die gemeinsame Konfliktprüfung verständlicher:
  lesbare lokale/Server-Zusammenfassungen ersetzen interne Queue-Metadaten
  und rohe JSON-Ausgaben.
- Die gezielten Android-/Mobile-Strukturtests bestehen **32/32**; die zentrale
  Regression besteht mit **1074/1074 PASS**.
- Der PWA-Export ist mit Version `2ac5daef60cea09c` PASS. Galerie **52/52**,
  Accessibility **573 Controls / 0 unbenannt / 0 Fokusfehler / 0 Fehler**.
- Der Android-Debug-Build ist PASS; der post-fix native Konfliktlauf ist wegen
  Android-System-/Launcher-ANR auf beiden AVDs **1/1 BLOCKED**. Der letzte
  flag-korrekte Gesamtstand vor dem finalen Harness-Fix war **7/8 PASS,
  1 NOT_RUN**.
- iOS/Apple-Toolchain, echte Geräte, manuelle Screenreader-, Kamera- und
  Audioabnahme bleiben unter Windows **NOT_RUN**.

## Recovery-/Harness-Nachtrag 04.12.2026

- Beide AVDs wurden ohne Datenloeschung von den historischen System-UI- und
  Launcher-ANR erholt und meldeten danach wieder `device` ohne sichtbaren ANR.
- Der Runner setzt vor dem Buchungsspeichern die Scrollposition reproduzierbar
  zurueck; der isolierte Orchestrator behandelt seine Ready-XML korrekt.
- Der erneute Konfliktlauf bleibt **NOT_RUN**, weil der Speichern-Selector am
  zweiten AVD bzw. die frische synthetische Sitzung nach der Eingabe nicht
  stabil sichtbar war. Kein 8/8-Status wird behauptet.

## Historischer Native-Konflikt-Nachweis 04.12.2026

Der anschliessende isolierte Lauf fuer `concurrent-conflict` besteht jetzt mit
**1/1 PASS**, **0 FAIL**, **0 NOT_RUN** auf beiden AVDs. Er verwendete ein
frisches loopback-only In-Memory-Backend und beobachtete Anmeldung, Buchung,
konkurrierende Edits, Synchronisierung, Konfliktdialog und Serververgleich.
Das ersetzt nicht den noch offenen vollstaendigen 8-Szenarien-Lauf.

## Aktueller Stand 06.12.2026

- Ein synthetischer Prozessgrenzen-Test beendet den Schreibprozess nach dem
  Persistieren eines lokalen Erfassungsentwurfs vor dem Commit. Ein zweiter
  Prozess liest den Entwurf, commitet mit demselben Vorgangsschluessel genau
  einmal und bereinigt ihn danach. Das ist ein zusaetzlicher Nachweis fuer
  Wiederherstellung nach Prozessende; ein harter nativer Android-Abbruch und
  iOS bleiben separat offen.
- Das Buchungsjournal unterstützt lokale Suche nach Beschreibung, Geschäft und
  Kategorie sowie Filter für alle Buchungen, Einnahmen, Ausgaben und
  Stornierungen. Die Abfrage bleibt auf den aktiven privaten oder gemeinsamen
  Finanzbereich begrenzt.

- Der aktuelle Produkt-/Harnessstand ist auf dem freigegebenen
  Integrationsbranch geprüft.
- Die zentrale Regression besteht mit **1105/1105 PASS**; Mobile-Audit und
  Secret-Scan sind ebenfalls PASS (**0 vulnerabilities**, **0 Hochrisiko-
  Treffer**).
- Die Fixkosten-/Kostenplan-Lesewege prüfen vor der Abfrage die Haushalts-
  Existenz; fokussierte SQLite-/Guard-Tests bestehen mit **21/21 PASS**.
- Weitere konten- und planungsbezogene Lesefunktionen prüfen denselben Scope;
  der fokussierte Gesamtcheck besteht mit **22/22 PASS**.
- Berichte, Sparziel-, Dokument-, Journal- und Kontobuchungslisten prüfen den
  Haushalt ebenfalls; der fokussierte Gesamtcheck besteht mit **23/23 PASS**.
- Der erneute isolierte Native-Zwei-AVD-Lauf endete mit **0 PASS, 0 FAIL,
  5 BLOCKED, 3 NOT_RUN**; `emulator-5556` reproduzierte während des Laufs
  erneut einen Android-System-/Launcher-ANR. Es wurden keine AVD- oder
  App-Daten gelöscht.
- Private und gemeinsame Haushaltsfelder besitzen jetzt getrennte native
  Selektoren; der UI-Struktur-/Szenariotest besteht mit **42/42 PASS** und
  prüft zusätzlich die globale Eindeutigkeit literaler Native-`testID`s.
  Der gezielte `owner-session`-Lauf blieb wegen des Native-Runner-Timeouts
  **NOT_RUN** und wird nicht als Geräte-PASS gewertet.
- Die native App-Shell verwendet gemessene Insets aus
  `react-native-safe-area-context`; die iOS-Keyboard-Avoidance bleibt aktiv,
  während Android den nativen Resize-Pfad verwendet.
- Der zentrale Collector enthält einen synthetischen Performance-Stresstest
  mit 10.000 Buchungen und 250 Konten; die Finanzzusammenfassung bleibt dabei
  innerhalb des lokalen Zeitbudgets.
- Die ältere Erfasser-Übersicht behauptet nicht mehr, dass Kostenaufteilung und
  Kostenausgleich fehlen; maßgeblich ist der bestätigungsgebundene
  `SharedFinancePanel`.
- Vorgemerkte Offline-Löschungen bleiben bis zur Serverbestätigung sichtbar;
  die Oberfläche kennzeichnet diesen Zustand und projiziert private sowie
  haushaltsbezogene Löschaufträge strikt getrennt.
- Die vollständige PWA-Galerie wurde am 06.12.2026 aus dem aktuellen Export
  neu erzeugt; das Manifest ist an Quellcommit `87eeff3` und Build
  `b94b900a228566cb` gebunden und enthält 52/52 Aufnahmen ohne Dialoge oder
  Browser-/JavaScriptfehler. Die vollständige Accessibility-Prüfung umfasst
  612 Controls, 0 unbenannte Controls, 0 Fokusfehler und 0 Browser-/
  JavaScriptfehler über 23 Routen.
- Der tatsächliche Vordergrund wird im nativen Runner geprüft. Der
  vollständige Zwei-AVD-Lauf bleibt **BLOCKED/NOT_RUN**, weil
  `emulator-5556` und ein frischer API-35-AVD auf Port 5558 einen
  Android-System-UI-/Launcher-ANR reproduzieren. Keine AVD-Daten wurden
  gelöscht.
- Der Android-Debug-Gradle-Build ist über
  `../scripts/build-android-debug-short-path.ps1` **PASS**; der temporäre
  Laufwerksalias umgeht den CMake/Ninja-Pfad über 260 Zeichen. Der erzeugte
  Debug-APK-Hash lautet
  `E8A5188DACFA84C48269E94B85E8718828AF319DB48DEDEC13024D045780A465`.
  Bei alten generierten `.cxx`-Metadaten kann der recoverable Schalter
  `-ResetCmakeCache` verwendet werden. Expo-Webexport und JavaScript-Gate
  sind PASS.
- `shared-account-permission` und `offline-replay` sind als gezielte
  synthetische Szenarien separat bestanden; das ersetzt keinen 8/8-Lauf.
  iOS/Apple-Toolchain, reale Geräte sowie manuelle Screenreader-, Kamera- und
  Audioabnahme bleiben unter Windows **NOT_RUN**.
- Die Kreditansicht zeigt bei vollständigen Vertragsdaten eine fail-closed
  Rückzahlungsprognose mit Restschuld und ungefähren Zinskosten. Sie ist eine
  Information und löst keine automatische Zahlung aus; fehlende oder
  ungültige Vertragsdaten werden sichtbar als nicht prognostizierbar markiert.
- Sparziele können jetzt innerhalb des aktiven Finanzbereichs bearbeitet und
  nach ausdrücklicher Bestätigung entfernt werden. Ein Entfernen wird
  fail-closed abgewiesen, solange noch Einzahlungen vorhanden sind; diese
  müssen vorher einzeln zurückgenommen werden.
- Budgets können im aktiven Finanzbereich nach ausdrücklicher Bestätigung
  entfernt werden; bereits erfasste Buchungen und Auswertungen bleiben dabei
  unverändert.
- Kredite können nach ausdrücklicher Bestätigung aus dem aktiven Finanzbereich
  entfernt werden. Dabei verschwinden nur die lokale Planungs- und
  Prognosezeile; vorhandene Buchungen bleiben unverändert.
- Kategorien können nach ausdrücklicher Bestätigung entfernt werden, wenn
  keine Buchungen, Budgets, Kostenpläne oder Unterkategorien darauf verweisen.
  Es findet keine automatische Umkategorisierung statt.
- Direkte Dokumentimporte und Belege speichern nach erfolgreicher lokaler Kopie
  den SHA-256-Hash der tatsächlich gespeicherten Bytes. Ungültige Hashwerte
  werden fail-closed abgewiesen; der Hash ist auch Teil der lokalen
  Idempotenzsignatur. Legacy-Dokumente ohne Hash werden beim Öffnen weiterhin
  kontrolliert nachgetragen.
- Buchungen, beleggebundene Buchungen und Fixkosten-/Kostenpläne weisen jetzt
  nicht vorhandene Kategorien fail-closed zurück. Damit entstehen keine
  verwaisten Kategorie-Referenzen in SQLite.
- Neue Fixkostenpläne, Kredite, Sparziele, Haustiere, Fahrzeuge,
  Familienpläne und Zukunftsszenarien werden nur noch für tatsächlich
  vorhandene Haushalte angelegt.

## Start

1. Node.js 22+ installieren.
2. Im Ordner `mobile` `npm install` ausführen.
3. `.env.example` nach `.env` kopieren und die LAN-IP des Entwicklungsrechners einsetzen.
4. `npx expo start --go` starten.

Die App verwendet `expo-sqlite` für lokale Speicherung.

## Umgesetzt im bisherigen lokalen v0.4-Prototyp

- Einnahmen und Ausgaben, Geschäfte, Hauptkategorien und Zeitraumauswertungen.
- Lokale Budgets je Hauptkategorie.
- Entwickler-API für Anmeldung, Haushalt und Einladungen.

## Grenzen

- Noch kein produktiver Cloud-Sync von Buchungen.
- Keine Bankanbindung und kein echter E-Mail-Versand. Belegimport ist lokal;
  native Android-OCR ist vorhanden, aber Web/iPhone-OCR und Kamerahardware
  bleiben offen.
- Lokale Haushalte sind keine sichere Mehrbenutzer-Datentrennung.
- **Noch nicht alle lokalen v0.4-Quelldateien in dieses Repository importiert.**

## Offline-Warteschlange (Entwicklung)

Im Bereich „Gemeinsamer Haushalt (Test)“ werden neue private und gemeinsame Online-Buchungen vor dem Senden in einer lokalen SQLite-Warteschlange gespeichert. Bei einem Netzwerkfehler bleiben sie erhalten, auch nach einem App-Neustart. Über „Jetzt synchronisieren“ werden sie in Reihenfolge erneut gesendet und erst nach erfolgreicher Serverbestätigung aus der Warteschlange gelöscht. Eine stabile `request_id` verhindert doppelte Speicherung bei Wiederholungen. Die Warteschlange ist pro Benutzer-ID getrennt; abgemeldete Daten bleiben auf dem Gerät und werden erst beim erneuten Anmelden desselben Kontos angezeigt.

**Datenschutz:** Neue Warteschlangen-Inhalte werden im Betriebssystem-geschützten Expo SecureStore abgelegt; SQLite speichert nur noch Zuordnungsdaten (Benutzer-ID, Buchungs-ID, Typ, Haushalts-ID und Zeitpunkt). Deshalb ausschließlich erfundene Testbuchungen verwenden. Eine verschlüsselte Datenablage, Hintergrund-Synchronisierung, Konfliktbehandlung, Wiederherstellung bei abgelaufener Sitzung und eine produktive Serveranbindung fehlen noch. Auch die bereits vorhandenen lokalen Buchungen außerhalb dieses Testbereichs werden nicht automatisch synchronisiert.

### Automatische Wiederaufnahme

Beim erfolgreichen Anmelden sowie beim Wechsel der App in den Vordergrund versucht die Entwicklungs-App vorgemerkte Buchungen automatisch erneut zu übertragen. Ein gleichzeitiger manueller und automatischer Durchlauf wird verhindert. Offene Buchungen sind sichtbar und können nach ausdrücklicher Bestätigung lokal verworfen werden. **Achtung:** Verwerfen löscht keine eventuell schon bestätigte Serverbuchung. Es gibt keine Hintergrund-Synchronisierung bei geschlossener App, keine garantierte Netzwerkerkennung und keine vollständige Verschlüsselung aller lokalen App-Daten. Bei HTTP-Fehlern (z. B. abgelaufener Sitzung oder fehlender Haushaltsberechtigung) bleiben die Einträge zur Klärung erhalten.

### Synchronisierungsfehler (aktueller Stand)

Die Warteschlange stoppt beim ersten Fehler, damit spätere Buchungen nicht ungeordnet übersprungen werden. Die Oberfläche zeigt den Grund (abgelaufene Anmeldung 401, fehlende Haushaltsberechtigung 403, Konflikt 409 oder Netzwerkproblem) und behält alle unbestätigten Buchungen. HTTP-Fehler beim erstmaligen Speichern löschen den Entwurf nicht mehr. **Neue Buchungsdetails der Warteschlange liegen im Expo SecureStore.** Die Metadaten in SQLite sowie andere lokale App-Daten sind weiterhin nicht vollständig verschlüsselt. Bitte keine echten Finanzdaten verwenden.

### Gleichzeitige Wiederholungen

Die Offline-Warteschlange verwendet pro angemeldetem Konto einen gemeinsamen laufenden Synchronisierungsauftrag. Ein zweiter Aufruf übernimmt dessen Ergebnis, statt dieselben offenen Buchungen parallel erneut zu senden. Das Backend sichert die Buchung zusätzlich durch `request_id` ab. Nach dem Wiederöffnen wird auch der zuletzt ausgewählte Haushalt aktualisiert. Die zugehörigen Backend-Regressionstests wurden erweitert; ein erfolgreicher Testlauf ist noch nicht bestätigt.

### Schutz der vorgemerkten Buchungsdetails

Neue Offline-Buchungsdetails werden vor dem Eintrag in die SQLite-Warteschlange in `expo-secure-store` gespeichert. SQLite enthält für neue Einträge nur ID, Kontozuordnung, Buchungstyp, Haushalts-ID und Zeitstempel; das bisherige `payload`-Feld bleibt leer. Beim Lesen alter Entwicklungs-Einträge wird zuerst eine geschützte Kopie geschrieben und danach das bisherige Klartextfeld geleert. Schlägt die Migration fehl, wird der Eintrag nicht automatisch gelöscht. Beim Löschen einer vorgemerkten Buchung wird auch ihr geschützter Inhalt entfernt.

**Grenzen:** SecureStore ist kein Ersatz für eine vollständige verschlüsselte Finanzdatenbank; die anderen SQLite-Daten, der Entwicklungsserver, Backups und die Synchronisierung sind damit nicht produktionssicher. Auf manchen Plattformen können SecureStore-Einträge nach Neuinstallation oder Änderung der Gerätesicherheit nicht mehr zugänglich sein. Die Migration wurde noch nicht auf echten Geräten geprüft. Weiterhin nur Testdaten verwenden.

### Zusätzliche Konsistenzprüfungen der Offline-Warteschlange

Die SecureStore-Schlüssel übernehmen die vollständige Anfragekennung unverändert (keine Normalisierung, die unterschiedliche Kennungen zusammenfallen lassen könnte). Vor einer wiederholten Einreihung prüft die App Benutzerkonto, Buchungstyp, Haushalt und den unveränderten Buchungsinhalt. Ein fremdes Konto darf eine vorhandene Anfragekennung nicht übernehmen. Beim Entfernen eines Eintrags wird der geschützte Inhalt nur dann gelöscht, wenn die Datenbankzeile tatsächlich zum angemeldeten Konto gehörte. Falls das Schreiben des SQLite-Verweises nach dem SecureStore-Schreiben fehlschlägt, wird der geschützte Inhalt vorsichtshalber nicht automatisch gelöscht. Für solche verwaisten Inhalte ist später eine sichere Bereinigungsroutine erforderlich.

### Einheitlicher Übertragungsweg

Auch die erste Übertragung einer neuen Online-Buchung läuft jetzt ausschließlich über die persistente Warteschlange und deren pro Konto serialisierten Synchronisierungsauftrag. Damit können ein automatischer Wiederholungsversuch beim App-Öffnen und das gleichzeitige Speichern nicht mehr unabhängig voneinander dieselbe Buchung per direktem POST absenden. Nach dem Versuch prüft die Oberfläche anhand der Anfragekennung, ob die Buchung noch vorgemerkt ist; eine fehlende Bestätigung wird nicht als erfolgreicher Upload angezeigt. Ein geräteübergreifender Abgleich und eine vollständige verschlüsselte lokale Finanzdatenbank fehlen weiterhin.

### Netzwerk-Timeout und Anmeldung

Jede Entwicklungs-API-Anfrage wird nach 15 Sekunden ohne Abschluss abgebrochen. Bei einer nicht bestätigten Buchungsübertragung bleibt die vorgemerkte Buchung samt eindeutiger Anfragekennung für einen späteren Versuch erhalten; ein Timeout ist **keine** Aussage darüber, ob der Server die Buchung bereits verarbeitet hat. Bei der Anmeldung werden Haushalte, persönliche Buchungen und die Warteschlange erst geladen, bevor die neue Sitzung in der Oberfläche aktiviert wird. Beim Abmelden werden die temporären Buchungskennungen im Formular zurückgesetzt. Die Änderung wurde noch nicht auf Geräten durchgetestet.

### Abgleich bestätigter Buchungen

Der Entwicklungsserver liefert bei privaten Buchungen die ursprüngliche `request_id` an den Eigentümer zurück. Bei Haushaltsbuchungen erhält nur der jeweilige Autor seine `request_id`; die stark eingeschränkte Ansicht einer privaten Ausgabe aus gemeinsamen Mitteln bleibt für andere Mitglieder unverändert (nur ID, Betrag, Datum). Bei einer manuellen oder automatischen Aktualisierung liest die App die Serverbuchungen aller zugänglichen Haushalte und entfernt lokale Warteschlangeneinträge ausschließlich dann, wenn eine Serverbuchung dieselbe `request_id` trägt. **Betrag und Datum werden nie als vermeintlich eindeutige Kennung benutzt.** Der Abgleich der separaten lokalen Buchungsdatenbank ist noch nicht umgesetzt. Tests sind ergänzt, aber nicht auf einem Gerät bestätigt.

### Haushaltsbuchungen löschen (Serverstand)

Die mobile Ansicht bietet jetzt das Löschen einer Server-Haushaltsbuchung mit Bestätigungsdialog an, wenn die Person selbst Autor ist oder im Haushalt die Rolle `owner` beziehungsweise `admin` hat. Nach bestätigter Löschung lädt die App die Haushaltsbuchungen erneut vom Server. Andere Geräte sehen den geänderten Bestand bei ihrer nächsten erfolgreichen Aktualisierung. Das ist **noch keine offlinefähige Lösch-Warteschlange** und keine Echtzeit-Push-Synchronisierung; Löschungen erfordern eine Verbindung. Bei privaten Ausgaben aus gemeinsamen Mitteln bleibt die eingeschränkte Detailansicht für andere Mitglieder erhalten.

### Buchungen in der mobilen Ansicht bearbeiten

In der Online-Buchungsliste steht nun für private Buchungen und berechtigte Haushaltsbuchungen eine Schaltfläche **Bearbeiten** bereit. Ein Formular erlaubt die Korrektur von Betrag, Datum, Geschäft/Beschreibung und Kategorie; das Vorzeichen einer Einnahme beziehungsweise Ausgabe bleibt erhalten. Bei einer fremden privaten Haushaltsbuchung können berechtigte Administratoren nur Betrag und Datum ändern. Der Server prüft die Werte und Zugriffsrechte erneut. Nach erfolgreichem Speichern wird die entsprechende Liste frisch geladen. Das Bearbeiten ist noch **online-only**, ohne Konflikterkennung bei gleichzeitigem Bearbeiten auf zwei Geräten; echte Gerätetests fehlen.

### Konflikte beim gleichzeitigen Bearbeiten

Jede Serverbuchung besitzt eine numerische `version` (bestehende Entwicklungsdatenbanken werden beim Start migriert). Beim Bearbeiten übermittelt die mobile Ansicht die beim Öffnen gelesene `expected_version`. Der Server aktualisiert die Buchung nur, wenn die Version noch übereinstimmt, und erhöht sie atomar; andernfalls antwortet er mit HTTP 409. Dadurch überschreiben zwei Geräte ihre Änderungen nicht mehr unbemerkt. Bei fremden privaten Haushaltsbuchungen wird lediglich die unkritische Versionsnummer zusätzlich zu ID, Betrag und Datum sichtbar. Konflikte werden noch nicht automatisch zusammengeführt; nach einem Konflikt muss der Benutzer die Serverdaten erneut laden und bewusst neu bearbeiten. Offline-Änderungen und echte Mehrgerätetests fehlen weiterhin.

### Offline vorgemerkte Bearbeitungen

Die Bearbeitungsoberfläche legt Änderungen jetzt **vor dem ersten Netzversuch** als `personal_update` oder `household_update` in der geschützten Warteschlange ab. Der Auftrag enthält Ziel-ID, `expected_version`, Änderungswerte und eine lokale Auftragskennung. Bei Wiederverbindung wird `PATCH` mit der ursprünglichen Version wiederholt; HTTP 409 hält den Auftrag zur manuellen Konfliktklärung fest. Ein zweiter offener Änderungsauftrag für dieselbe Buchung wird in der Bearbeitungsoberfläche abgewiesen. **Wichtig:** PATCH-Aufträge besitzen jetzt ebenfalls eine serverseitige Idempotenzkennung; identische Wiederholungen können deshalb ohne erneute Änderung bestätigt werden. Bei tatsächlich abweichendem Serverstand bleibt ein Versionskonflikt zur manuellen Prüfung bestehen. Offline-Löschungen sind weiterhin nicht umgesetzt.

### Wiederholbare PATCH-Aufträge

Der Entwicklungsserver speichert für PATCH-Aufträge mit `request_id` die Kennung und einen Hash aus Ziel, erwarteter Version und Änderungsfeldern gemeinsam mit dem Update in einer SQLite-Transaktion. Identische Wiederholungen liefern `duplicate:true`, ohne die Version nochmals zu erhöhen. Abweichende Wiederholungen liefern HTTP 409. Die Berechtigung zum Zugriff auf die betroffene Buchung wird vor dem Abruf einer gespeicherten Bestätigung erneut geprüft. Die mobile Offline-Warteschlange übermittelt die ursprüngliche `request_id` nun bei jedem Wiederholungsversuch. **Noch nicht erledigt:** Offline-Löschungen, End-to-End-Gerätetests und die Absicherung gegen alle denkbaren Synchronisierungsrennen.

### Offline-Löschaufträge

Die mobile Buchungsliste legt bestätigte Löschwünsche jetzt als `personal_delete` oder `household_delete` in der geschützten Warteschlange ab. Das Entwicklungsbackend bietet dafür die wiederholbaren POST-Endpunkte `/personal-entries/:id/delete` und `/households/:hid/entries/:id/delete`. Jeder Auftrag übermittelt `request_id` und `expected_version`; der Server prüft Berechtigungen und Versionsstand und führt Löschung sowie Speicherung der Auftragsbestätigung in einer Transaktion aus. Identische Wiederholungen erhalten `duplicate:true`; geänderte Kennungsdaten oder zwischenzeitlich veränderte Buchungen ergeben HTTP 409. Ein offener Änderungs- oder Löschauftrag für dieselbe Buchung wird in der Oberfläche abgewiesen. **Grenzen:** Die Löschung wird nicht sofort in der Serverliste ausgeblendet, solange sie offline vorgemerkt ist. Alte direkte DELETE-Endpunkte existieren weiterhin für Entwicklungszwecke und sind nicht versionsgeschützt. Reale Gerätetests und ein kompletter Testlauf sind noch ausständig.

## Navigation (aktueller Entwicklungsstand)

Die native App hat jetzt eine feststehende untere Navigation mit fünf Bereichen: **Start**, **Konten**, **Analyse**, **Fixkosten**, **Mehr**. Unter **Mehr** liegen Buchungserfassung, Budgets, Ansichtseinstellungen und der gemeinsame Online-Haushalt. Unterseiten bieten einen Rückweg zu **Mehr**. Die Tab-Leiste besitzt Beschriftungen und Accessibility-Rollen. Der Inhaltsbereich scrollt unabhängig von der Navigation. Die Oberfläche ist noch nicht auf einem realen iPhone geprüft; insbesondere Bildschirmgrößen, VoiceOver und Tastaturverhalten sind im Gerätetest zu kontrollieren.

## Einheitliches Layout der Hauptseiten

Start, Konten, Analyse und Fixkosten verwenden jetzt eine gemeinsame visuelle Hierarchie: hervorgehobene Kennzahl, klar gegliederte Karten, lesbare Listen, Eingabebereich und verständliche Leerdaten-Hinweise. Die Analyse zeigt relative Kategorieanteile; Konten und Fixkosten kennzeichnen ihre Werte als manuell beziehungsweise geplant. Die fünfteilige untere Navigation bleibt auf diesen Seiten sichtbar. **Noch nicht auf einem echten iPhone verifiziert.**

## Ersteinrichtung und Kredite

Unter **Mehr → Einrichtung** führt ein dreistufiger Assistent zu **Konten**, **Krediten** und **Fixkosten**. Die Schritte sind überspringbar. Unter **Mehr → Kredite** lassen sich Name, Restschuld zum Erfassungsdatum, Monatsrate und Abbuchungstag lokal erfassen; die Startseite zeigt Restschuld und Monatsraten als getrennte Kennzahlen. Noch keine automatische Kredit-Tilgung, Zinsberechnung, Fälligkeitserkennung oder Verrechnung mit Fixkosten/Bankkonten. Nur Testdaten verwenden. Gerätetests stehen aus.

## Lokaler Planungsentwurf – nicht synchronisierter Prototyp

Unter **Mehr → Lokaler Planungsentwurf** können zwei geplante Monatsbeiträge und beliebig benannte Monatsbudgets nur auf dem aktuellen Gerät gespeichert, geändert und entfernt werden. Die Ansicht berechnet die Beitragssumme, geplante Budgets und den unverplanten Rest automatisch. Ein negativer Rest ist erlaubt und zeigt eine Überplanung an. Der serverseitige Bereich **Gemeinsame Planung** ist davon getrennt.

**Wichtig:** Diese Planung ist noch **nicht** mit dem gemeinsamen Online-Haushalt verbunden. Der Beitrag der zweiten Person ist eine manuelle Planannahme und keine von ihr bestätigte Zusage. Die Beträge sind nicht automatisch von privaten Konten abgeleitet. Die Ansicht berechnet noch **keine tatsächlichen gemeinsamen Ausgaben**, keinen Ausgleich und keine gegenseitigen Freigaben. Nur Testdaten verwenden. Die neuen Änderungen sind noch nicht auf einem echten iPhone getestet.

## Ausgabenanalyse: frei wählbarer Zeitraum

Unter **Analyse → Zeitraum** sind zunächst **2026-11-01 bis 2026-11-30** vorbelegt. Nach **Zeitraum auswerten** berechnet die lokale SQLite-Auswertung Einnahmen, Gesamtausgaben, Kategorien und Geschäfte für diesen Zeitraum. Start- und Enddatum sind **einschließlich**; intern wird der Folgetag des Enddatums als exklusive SQL-Grenze verwendet. Ungültige Daten und umgekehrte Intervalle werden abgewiesen. Andere Zeiträume lassen sich im Format JJJJ-MM-TT eingeben; die bisherigen Schnellfilter bleiben erhalten.

Die Auswertung betrifft ausschließlich das **lokale persönliche Haushaltsbuch**, nicht die Online-Buchungen des verbundenen Haushalts. Es werden keine Beispielbuchungen automatisch angelegt. Noch nicht auf einem echten iPhone oder in einer vollständigen Expo-Build-Pipeline geprüft.

## Gemeinsame Online-Ausgaben nach Zeitraum und Kategorie

Im **Mehr → Gemeinsamer Haushalt**-Testbereich gibt es jetzt zusätzlich eine Zeitraumsauswertung mit frei eingebbaren, validierten ISO-Daten (vorbelegt: **2026-11-01 bis 2026-11-30**, einschließlich). Sie summiert die **bereits vom Server geladenen** gemeinsamen Ausgaben und gruppiert sichtbare Kategorien. Für serverseitig redigierte private Buchungen wird nur ein neutraler Sammelposten „Private Ausgabe – Details geschützt“ angezeigt. Fehlende sichtbare Kategorien heißen „Noch nicht zugeordnet“.

Die bestehende Gesamtausgabenübersicht nach erfassender Person bleibt davon getrennt und bezieht sich weiterhin auf **alle geladenen Daten**. Die getrennte Zahlererfassung, optionale prozentuale Kostenaufteilung und der bestätigungsgebundene Kostenausgleich werden im darunterliegenden `SharedFinancePanel` aus der serverautorisierten Zusammenfassung angezeigt; es wird keine Zahlung ausgelöst. Nicht umgesetzt sind in dieser Zeitraumsauswertung weiterhin eine serverseitige Zeitraumsuche und der praktische Offline-Einbezug nicht synchronisierter Buchungen. Nicht auf echten iPhones oder als vollständiger nativer Praxistest gegen den Entwicklungsserver abgenommen.

## Vergleich mit der Vorperiode

Die **persönliche Analyse** und die **gemeinsame Online-Testauswertung** zeigen beim frei gewählten Zeitraum zusätzlich die Ausgaben des unmittelbar vorherigen, **gleich langen** Zeitraums. Die Differenz wird als „mehr/weniger ausgegeben“ bezeichnet und nach sichtbaren Kategorien tabellarisch aufgeschlüsselt. Beispiel: 01.11.–30.11.2026 (30 Tage) wird mit 02.10.–31.10.2026 (30 Tage) verglichen. Dies ist **kein Vergleich zweier vollständiger Kalendermonate**; dafür ist später eine eigene Auswahl sinnvoll.

Persönliche Zahlen stammen aus der lokalen SQLite-Datenbank; gemeinsame Zahlen aus bereits geladenen und synchronisierten Serverbuchungen. Keine automatische Übernahme privater Buchungen in den gemeinsamen Haushalt. Nicht auf einem iPhone oder in einer vollständigen Build-/Integrationstest-Pipeline geprüft.

## Vollständige Kalendermonate vergleichen

In **Analyse → Zeitraum** und in der gemeinsamen Online-Testauswertung kann zwischen „Gleich viele Tage“ und „Ganze Kalendermonate“ gewählt werden. Die Monatsoption ist nur für einen vollständigen einzelnen Kalendermonat verfügbar; der Vergleichsmonat ist dann der **vollständige vorherige Monat**. Beispiel: **01.11.–30.11.2026** gegenüber **01.10.–31.10.2026**. Bei unvollständigen Intervallen wird die Auswahl abgelehnt bzw. beim Anwenden auf „Gleich viele Tage“ zurückgesetzt. Summen und sichtbare Kategorien werden nebeneinander angezeigt. Bei ungleichen Monatslängen sind absolute Euro-Differenzen nur eingeschränkt vergleichbar.

Die Umsetzung wurde in GitHub gespeichert, aber **nicht durch einen nativen Expo-Build, echte iPhone-Tests oder automatisierte Tests verifiziert**.

## Erste Verbindung: persönliche Eingabe → gemeinsame Ausgabe

Die lokale Buchungsmaske bietet bei Ausgaben nun **„Stattdessen als gemeinsame Ausgabe vorbereiten“**. Nach Prüfung eines positiven Betrags werden Betrag, Geschäft/Beschreibung und ausgewählte Kategorie **nur als Formularentwurf** an den bestehenden Online-Haushaltsbereich übergeben. Dort muss die Person selbst den gemeinsamen Haushalt auswählen und die Buchung ausdrücklich speichern; ein automatischer Upload findet nicht statt. Die lokale Buchung wird durch den Übergang **nicht** gespeichert und es wird **keine bestehende private Buchung freigegeben**. Online-Anmeldung und Berechtigungen gelten weiterhin.

Dies ist eine erste Navigation/Entwurfsintegration, **noch keine gemeinsame Datenbank, keine vollständige Zwei-Wege-Synchronisation und keine Freigabe bestehender privater Einträge**. Die Implementierung wurde noch nicht in einem Expo-Build oder auf echten iPhones getestet.

## Sparen & Rücklagen – lokaler erster Baustein

Unter **Mehr → Sparen & Rücklagen** lassen sich lokale private Sparziele mit Name, optionalem Zielbetrag, Anfangsbetrag und geplantem Monatsbetrag anlegen. Tatsächlich eingezahlte Beträge werden mit Datum separat erfasst und zum Anfangsbetrag addiert. Die Summe ist **eingezahltes Kapital**, keine Markt- oder Depotbewertung. Die Datensätze werden in den lokalen SQLite-Tabellen `savings_goals` und `savings_deposits` geführt, je lokalem Haushalt isoliert.

**Grenzen:** Keine Bearbeitung/Löschung von Zielen oder Einzahlungen, keine Kontenverknüpfung, keine automatische monatliche Buchung, keine geteilten Sparziele oder Zwei-iPhone-Synchronisierung. Sparbeiträge werden nicht in den Konsumausgaben erfasst und verändern nicht automatisch die Kontostände. Der Bereich wurde **nicht auf einem echten iPhone oder in einem Expo-Build getestet**.

## Sparziel-Einzahlung mit optionalem Quellkonto

Im Bereich **Sparen & Rücklagen** kann eine Einzahlung entweder ohne Kontoverknüpfung oder als Übertrag von einem bestehenden **lokalen Finanzkonto** erfasst werden. Bei der zweiten Option prüft die App, ob Konto und Sparziel zum ausgewählten lokalen Haushalt gehören und ob der erfasste Kontostand ausreicht. Kontostandsminderung und Sparziel-Einzahlung werden in einer SQLite-Transaktion zusammen gespeichert. Der Kontostand erhält das Übertragsdatum als Standdatum. Die Einzahlung erzeugt **keine Konsumausgabe** und keinen zusätzlichen Einkommenseintrag.

**Wichtige Einschränkungen:** Kontostände werden derzeit manuell geführt und nicht mit Bankumsätzen abgeglichen. Wurde ein Übertrag bereits im Kontostand berücksichtigt, darf er nicht nochmals abgezogen werden. Es gibt noch keine Stornierung/Bearbeitung, keine Übertragsliste, kein echtes Ziel-Bankkonto, keine Bankanbindung und keine automatische Synchronisation zwischen iPhones. Ein Sparziel ist ein rechnerischer Betrag und nicht automatisch zusätzliches Vermögen neben einem bestehenden Sparkonto; die Summen dürfen in einer späteren Vermögensübersicht nicht doppelt gezählt werden. Noch nicht in einem nativen Build oder auf iPhones getestet.

## Spar-Einzahlungen prüfen und zurücknehmen

Unter **Mehr → Sparen & Rücklagen → Einzahlungen & Korrekturen** werden die neuen Einzahlungen mit Datum, Sparziel und gegebenenfalls Quellkonto angezeigt. Nach Bestätigung kann eine Einzahlung vollständig rückgängig gemacht werden. Bei neu erfassten Kontoüberträgen wird der Betrag in derselben SQLite-Transaktion dem ursprünglichen Quellkonto wieder gutgeschrieben. Bereits erfasste Anfangsbeträge erscheinen nicht als einzelne Einzahlungen.

Die lokale SQLite-Tabelle `savings_deposits` erhält bei Bedarf die neue optionale Spalte `source_account_id`. **Alte Überträge vor dieser Erweiterung besitzen keine nachträglich rekonstruierbare Kontozuordnung**; sie werden bei Rücknahme daher nicht automatisch auf ein Konto zurückgebucht. Kontostände bleiben manuell; zwischenzeitliche manuelle Korrekturen können eine Rücknahme rechnerisch verfälschen. Es gibt noch keine unveränderliche Audit-Historie, keine Teilkorrektur und keine echte Bankabstimmung. **Nicht auf iPhones oder durch einen Expo-Build verifiziert.**

## Startseite: Sparen & Rücklagen

Die Startseite zeigt einen direkten Einstieg zu **Sparen & Rücklagen**, die Summe der dokumentierten Sparbeträge (Anfangsbestände plus spätere Einzahlungen), die **neuen Einzahlungen im aktuellen Kalendermonat** und bis zu drei Sparziele. Der Monatswert berücksichtigt nur Einzahlungen mit Buchungsdatum im aktuellen Monat und keine Anfangsbestände. Kontostände und Sparziele werden ausdrücklich **nicht zu einer Gesamtvermögenssumme addiert**, da ein Sparziel auch Geld auf einem bereits erfassten Bankkonto beschreiben kann. Die Sparübersicht ist unabhängig vom ausgewählten Ausgaben-Analysezeitraum. Noch nicht im nativen Build oder auf iPhones getestet.

## Geld-Rechenregeln und Regressionstests

`mobile/src/moneyRules.js` enthält eine reine Cent-Rechenfunktion für Ein- und Ausgänge, inklusive negativer Kontostände, Ganzzahlprüfung und Überlaufschutz. Sparüberträge nutzen diese Prüfung; ein Übertrag mit negativem resultierendem Quellkontostand wird weiterhin **bewusst abgelehnt**, nicht automatisch als Überziehung zugelassen. Bei der Rücknahme wird die sichere Addition vor der Kontogutschrift geprüft. Die SQLite-Transaktion hält Kontostand und Sparziel-Einzahlung bzw. Rücknahme zusammen.

`mobile/tests/moneyRules.test.cjs` enthält Node-Basistests für Einzahlung auf ein überzogenes Konto, Ausgaben, Sparüberträge und ungültige Zahlen. Ausführen vom Repo-Stamm mit `node --test mobile/tests/moneyRules.test.cjs`. **Die Tests wurden beim GitHub-Commit nicht ausgeführt**; ebenso wenig wurden Expo-Build oder iPhone-Verhalten geprüft. Noch nicht gelöst: durchgehendes Buchungsjournal, Storno-Audit, Konten-Überziehungsregeln, Kontostand-Abgleich mit manuell erfassten Bankständen und vollständige Integration von Einnahmen/Ausgaben mit Konten.

## Lokale Kassenbons und Dokumente (erster Stand)

Unter **Mehr → Dokumente & Kassenbons** können Kameraaufnahmen, Galerie-Bilder oder PDFs/JPG/PNG-Dateien ausgewählt und dauerhaft in das private App-Dateiverzeichnis (`receipts/`) kopiert werden. Die SQLite-Tabelle `local_documents` hält Metadaten mit lokalem Haushalt, Dokumenttyp und optionaler Referenz auf eine **bereits bestehende** Ausgabe. Die Auswahl einer Ausgabe erzeugt keine weitere Buchung und verändert keine Kontostände. Bilder werden in der App angezeigt, PDFs über den nativen Teilen-Dialog geöffnet; Dokumente können nach Bestätigung entfernt werden. Für diese Funktion sind `expo-file-system` und `expo-sharing` hinzugefügt.

**Noch offen:** Native Installation/Build und Berechtigungen testen; Dateityp und Dateigröße zusätzlich anhand des Inhalts validieren; Fehlerbehandlung und Wiederherstellung bei fehlenden oder beschädigten Dateien; Vorschau/Zuordnung direkt im Buchungsdetail; durchgehende Lösch- und Auditregeln; Backup, Datenschutz- und Zugriffsschutz. Es gibt **keine OCR**, keine automatische Erkennung von Beträgen, keine Cloud- oder Zwei-iPhone-Synchronisation. Lokale App-Daten können bei Deinstallation verloren gehen. Die Implementierung ist **nicht auf einem iPhone getestet**. Vor produktiver Nutzung mit sensiblen Unterlagen ist eine Sicherheitsprüfung erforderlich.

## Kassenbon direkt bei neuer Ausgabe

Das Formular **Neue Buchung** bietet für Ausgaben optional Kamera, Galerie oder PDF/Bilddatei. Beim Speichern wird die ausgewählte Datei zuerst in den lokalen App-Dokumentenordner kopiert; danach speichert `saveExpenseWithReceipt` in einer SQLite-Transaktion **genau eine Ausgabe, deren Kategoriezuordnung und einen verknüpften Beleg-Metadatensatz**. Bei einem Datenbankfehler wird die zuvor kopierte Datei bestmöglich wieder entfernt. Eine UI-Sperre reduziert das Risiko paralleler Doppelklicks. Ohne Beleg bleibt der bestehende Buchungsablauf unverändert. Einnahmen erhalten in diesem Schritt keine Kassenbons. Keine automatische Texterkennung oder Betragsübernahme; der Betrag wird manuell bestätigt.

**Grenzen:** Die Dateioperation und SQLite-Transaktion können nicht vollständig gemeinsam atomar sein (z. B. App-Absturz dazwischen); verwaiste Dateien sind daher noch möglich. Die Sperre ist nur lokal in der laufenden UI, keine dauerhafte Idempotenz gegen Neustarts. Dateigröße und echter Inhalt werden noch nicht validiert; Backup und sensible Daten müssen vor produktiver Nutzung abgesichert werden. Noch **kein nativer Build und kein iPhone-Test**.

## Größeres Stabilitätspaket: Belege, Datei-Sicherheit, Tests

- Die Datenbankimporte für Sparziele, Sparhistorie und Belege wurden in `App.js` vervollständigt.
- `receiptFiles.js` prüft zulässige MIME-Typen (PDF/JPG/PNG), maximal 15 MiB, lokale Dateinamen und erkennt nicht referenzierte Dateien ohne fremde Pfade zu berühren.
- Beide Importpfade prüfen vor dem Kopieren die Dateigröße. Unter **Dokumente & Kassenbons** kann eine **manuelle**, bestätigungspflichtige Bereinigung nicht referenzierter Belegdateien für den aktuellen Haushalt gestartet werden.
- `mobile/tests/receiptFiles.test.cjs` ergänzt Cent-Rechentests; GitHub Actions unter `.github/workflows/mobile-unit-tests.yml` führt die Node-Tests bei passenden Änderungen automatisch aus.

**Verbleibende Einschränkungen:** Kein iPhone-/Expo-End-to-End-Test, keine atomare Transaktion zwischen Dateisystem und SQLite, keine verschlüsselte Dokumentablage oder Backup-/Sync-Strategie. GitHub Actions wurde angelegt; der erfolgreiche Workflow-Lauf ist noch nicht bestätigt.

## Buchungsjournal und Stornierung

Unter **Mehr → Buchungsjournal** zeigt die App bis zu 100 aktuelle Buchungen des ausgewählten Haushalts, mit Datum, Betrag, Beschreibung bzw. Geschäft, Kategorien und Beleganzahl. Die Liste kann nach Beschreibung, Geschäft oder Kategorie durchsucht und nach allen Buchungen, Einnahmen, Ausgaben oder Stornierungen gefiltert werden. `voidBooking` markiert eine Einnahme/Ausgabe innerhalb einer SQLite-Transaktion als `void_income` bzw. `void_expense`; die ursprüngliche Buchung und zugeordnete Belege bleiben für die Nachvollziehbarkeit erhalten. Bereits stornierte Buchungen können nicht erneut storniert werden. Berichte verwenden weiterhin nur `income` und `expense`, wodurch stornierte Buchungen aus aktiven Summen fallen. **Keine Löschung des Buchungsverlaufs.**

**Wichtige Abgrenzung:** Einnahmen/Ausgaben im bisherigen lokalen Journal verändern die manuell gepflegten Kontostände **nicht automatisch**. Deshalb passt auch eine Stornierung keinen Kontostand an. Dies ist keine vollständige doppelte Buchführung und noch kein Kontoabgleich. Bevor echte Konto-Abbuchungen eingebaut werden, sind Kontozuordnung, Transaktionsjournal und automatische Gegenbuchungen erforderlich. Der SQLite-Integrationstest besteht; ein iPhone-Test steht noch aus.


## Kontogebundene Buchungen und Gegenbuchung bei Storno

Im Formular **Neue Buchung** kann ein lokales Finanzkonto ausgewählt werden. Ohne Kontowahl bleibt die bisherige rein statistische Buchung erhalten. Mit Kontowahl führt `saveAccountLinkedBooking` in **einer SQLite-Transaktion** folgende Schritte aus: Konto und Haushaltszuordnung prüfen, Cent-Betrag validieren, Eintrag erstellen, bei Ausgaben Kategorie und optionalen Beleg speichern, eine Kontobewegung in `account_booking_links` protokollieren und den Kontostand aktualisieren. Einnahmen erhöhen den Saldo auch im Minus; Ausgaben verringern ihn. Storno von kontogebundenen Buchungen wendet in `voidAccountLinkedBooking` die entgegengesetzte Kontobewegung an, markiert den Link als storniert und die Buchung als `void_*`. Bereits stornierte Buchungen lassen sich nicht erneut stornieren. Das Buchungsjournal zeigt das verknüpfte Konto.

**Wichtige Einschränkungen:** Das ist eine erste lokale Kontobuchungsfunktion, noch kein vollständiges Konto-Hauptbuch mit laufender Abstimmung. Manuelle Änderungen des Kontostands können die historische Herleitung durchbrechen; die Stornierung rechnet stets den ursprünglichen Buchungsbetrag gegen den **aktuellen** Kontostand. Rückerstattungen als eigene Vorgangsart und der Abgleich mit Bankauszügen stehen noch aus. Es wurde noch kein iPhone-Build verifiziert. Negative Kontostände sind rechnerisch erlaubt; Banküberziehungsregeln werden nicht automatisch modelliert.


## Kontoumbuchungen und nachvollziehbare Saldenkorrekturen

Unter **Konten** lassen sich Beträge zwischen zwei **verschiedenen Konten desselben Haushalts** umbuchen. `transferBetweenAccounts` aktualisiert beide Kontostände in einer SQLite-Transaktion und protokolliert Quelle, Ziel, Betrag, Datum und Notiz in `account_transfers`. Eine Umbuchung ist weder Einnahme noch Konsumausgabe und verändert die Summe beider Konten nicht. `reverseAccountTransfer` führt beide Kontobewegungen umgekehrt aus und markiert die Umbuchung als storniert; eine zweite Stornierung wird abgewiesen.

Manuelle Änderungen eines Kontostands über **Konto bearbeiten** werden jetzt bei geänderter Zahl in `account_balance_adjustments` mit altem und neuem Saldo protokolliert. Der Verlauf erscheint unter **Konten → Kontostandskorrekturen**. Solche Korrekturen werden bewusst nicht als Einnahme oder Ausgabe gerechnet. Es gibt zudem eine getrennte Datenbankfunktion `reconcileAccountBalance` für spätere gezielte Saldenabgleiche.

**Offen:** Es gibt noch keinen vollständigen Kontoauszugsimport und keine laufende Abstimmung von Anfangssaldo + allen Bewegungen gegen den tatsächlichen Banksaldo. Stornierungen rechnen gegen den jeweils aktuellen Saldo. Es fehlen End-to-End-Tests auf iPhone und eine automatische Backup-Strategie. Die lokale UI blockiert parallele Speichervorgänge, persistiert offene Erfassungsentwürfe vor dem Commit und verwendet für die unterstützten Buchungswege transaktionale Vorgangsschlüssel. Ein harter nativer Prozessabbruch ist nicht simuliert.


## Wiederholungssicherheit lokaler Buchungen

## Lokale OCR in der iPhone-PWA

Die Webfassung nutzt Tesseract.js 7 mit lokal ausgeliefertem deutschem `best_int`-Modell. `scripts/prepare-actual-pwa.cjs` kopiert Worker, WASM-Core und Sprachdaten in `mobile/dist/ocr/`. Die OCR-Ressourcen stehen auf demselben Origin wie die App; der Service Worker speichert sie erst beim ersten Aufruf und danach für Offline-Nutzung zwischen. Kein OCR-Dienst eines Drittanbieters wird aufgerufen.

JPG-/PNG-Fotos starten die OCR direkt nach der Auswahl. Der Vorschlag verlangt eine ausdrückliche Übernahme, füllt Händler/Betrag/Datum vor und erlaubt anschließend manuelle Korrekturen. Fehlende Werte bleiben leer. PDF-Texterkennung ist nicht implementiert; PDF-Belege bleiben manuell prüfbar.

Der synthetische Chromium-End-to-End-Lauf ist `node scripts/verify-browser-ocr-runtime.cjs` und setzt einen aktuellen `npm --prefix mobile run pwa:build` voraus. Er belegt Browser-OCR, keine echte iPhone-Kamera und keine Safari-Ausführung.

Für manuelle Einnahmen, Ausgaben **ohne Beleg**, Ausgaben **mit Beleg**, kontogebundene Buchungen und Konto-zu-Konto-Umbuchungen verwendet die Oberfläche einen Vorgangsschlüssel, der bei einem erneuten Speicherversuch derselben UI-Aktion wiederverwendet wird. Vor dem lokalen Commit wird die Eingabe zusätzlich in `booking_operation_drafts` begrenzt gespeichert. Nach einem Datenbank-/App-Neustart kann der Nutzer den Entwurf ausdrücklich fortsetzen oder verwerfen; eine automatische Buchung findet nicht statt. Bei Belegen bleibt der lokale Dateiname innerhalb dieser Aktion stabil. In `booking_operation_keys` wird die Kombination aus Haushalt, Vorgangsart und Schlüssel eindeutig gespeichert, zusammen mit der Nutzdaten-Signatur und der Ergebnis-ID. Der Datenbankcode nutzt `withExclusiveTransactionAsync`: erneute Anfragen mit demselben Schlüssel und denselben Daten liefern dieselbe Ergebnis-ID, ohne den Saldo erneut zu verändern; derselbe Schlüssel mit abweichenden Daten wird abgelehnt. Bei einer Änderung der wesentlichen Formularfelder erzeugt die Oberfläche einen neuen Schlüssel. Der Umbuchungsdialog blockiert außerdem wiederholtes Antippen während des Speicherns.

**Grenzen:** Ein harter nativer Prozessabbruch und eine manuelle Hardwareabnahme sind nicht simuliert. Änderungen an Kategorie/Geschäft oder Belegauswahl setzen den Schlüssel zurück und löschen den offenen Entwurf, damit keine veralteten Nutzdaten fortgesetzt werden. Der SQLite-Integrationstest prüft Wiederholung, Nutzdatenabweichung, Entwurfspersistenz nach Verbindungsneustart sowie die atomare Belegzuordnung; ein iPhone-Test bleibt offen.
