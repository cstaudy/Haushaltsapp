# Android-Testsignierung und Smartphone-Artefakte - 09.12.2026

## Aktueller Nachtrag nach Beleg-/Kontrastkorrektur

Gepruefter Quellstand ist `ab21607` auf
`integration/complete-haushaltsapp-consolidation`. Der vollstaendige
Regressioncollector besteht mit **1128/1128 PASS**. Die gezielten Nachweise
fuer Parser, SQLite-Scope/Idempotenz, native Eingabeflows, Auswahlkontraste
und Designsystem bestehen ebenfalls; Expo Doctor besteht mit **20/20** und
das mobile Audit meldet **0 vulnerabilities**.

Die erneute dynamische PWA-Abnahme nach diesen Aenderungen umfasst **52/52
PASS** (23 Routen in Hell/Dunkel sowie sechs mobile Ansichten). Der aktuelle
Accessibility-Lauf umfasst 23 Routen, **614 Controls**, 0 unbenannte Controls,
0 Fokusfehler und 0 Laufzeitfehler. Beide Nachweise verwenden ausschliesslich
die synthetische Mehrmonats-Fixture.

Die persoenlichen Smartphone-Rueckmeldungen wurden im Quellcode adressiert:

- `Privat`/`Gemeinsam` sowie vergleichbare Auswahlfelder verwenden klare
  Flaechen-, Rand- und Aktivtextrollen aus dem ThemeProvider fuer Hell-,
  Dunkel- und Systemmodus.
- Belege unterscheiden sichtbar zwischen `Als Ausgabe speichern` und
  `Nur archivieren`. Lokale Belege werden beim Speichern einer Ausgabe
  hashgebunden uebernommen; bereits archivierte Belege werden ohne
  Doppeldatei adoptiert, Doppelbuchungen werden abgewiesen, und das
  Buchungsjournal bleibt nach Scope getrennt.
- Der lokale OCR-Pfad startet direkt nach der Aufnahme, zeigt einen
  Ladezustand, erkennt konservativ Endbetrag/Datum/Geschaeft, uebernimmt nur
  bestaetigte Vorschlaege und erfindet keine fehlenden Werte. Der
  `setDocumentDate`/`setEntryDate`-Fehler ist korrigiert.
- Private Belege werden nicht in fremde oder gemeinsame Bereiche projiziert.
  Gemeinsame Online-Buchungen akzeptieren lokale Dateianhaenge weiterhin
  nicht; die UI blockiert diesen Verlustpfad ausdruecklich. Der lokale
  gemeinsame SQLite-Scope ist separat getestet.

### Aktuelle Smartphone-Testartefakte

| Artefakt | Paket/Build | Version | SHA-256 |
|---|---|---:|---|
| `Haushaltsapp-neuer-test-v3.apk` | `app.haushalt.planer.test2` | VersionCode 3, `0.1.0-newtest.3` | `50EEB92E995BC1ABDE2CA4621B745EF0A3F86860D8D7B2C850BFF203EEE33C5A` |
| `Haushaltsapp-iPhone-PWA-test-c1c2a33b062452d7.zip` | PWA `c1c2a33b062452d7` | 10 Dateien | `325CE6F2D93AA92CCC530CA8D5280883549C709B076858C400CCA77A3F8C01BB` |

Die APK ist mit dem geschuetzten separaten Testsignierer gebaut und erneut
gegen Paket, VersionCode, RSA-3072-Zertifikat und APK-Signaturschema verifiziert.
Der oeffentliche Zertifikatsfingerabdruck bleibt der bereits nachgewiesene
`59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`.
Die bisherigen APKs und die bisherige PWA wurden nicht ueberschrieben.

### Offene Abnahmegrenzen dieses Nachtrags

- **Android-Update mit erhaltenen Daten: NOT_RUN.** `adb devices` meldet
  derzeit kein Geraet. Es wurde deshalb weder installiert noch deinstalliert,
  kein `pm clear` ausgefuehrt und kein Datenbestand veraendert.
- **Native Smartphone-Screenshot-/Kameraabnahme nach der Korrektur: NOT_RUN.**
  Die automatisierten Regressionen, Parser-/SQLite-Tests, PWA-Pruefungen und
  die historische Galerie sind kein Ersatz fuer einen neuen realen
  Kamera-/Geraetelauf.
- **iOS-nativ: NOT_RUN.** Unter Windows stehen Xcode und Apple-Geraet nicht
  zur Verfuegung; die PWA ist als lokales Testartefakt erstellt.

## Programmierung

- Ein neuer Android-Testsignaturspeicher wurde nach ausdruecklicher Freigabe
  ausserhalb des Git-Checkouts eingerichtet.
- Der dauerhafte Zugriff erfolgt ueber den Windows Credential Manager. Der
  Keystore und die Zugangssicherung werden zusaetzlich mit Windows DPAPI
  verschluesselt gesichert. Der lokale Standardpfad ist
  `%LOCALAPPDATA%\Haushaltsapp\TestSigning\new-test-release`.
- Die Buildskripte erzwingen den separaten Paketnamen
  `app.haushalt.planer.test2`, lesen den Zugang nur prozessgebunden und
  transportieren kein Passwort als Argument. Restore und Build brechen
  fail-closed ab, wenn der geschuetzte Zugang fehlt.
- Die historische APK und das historische Testpaket bleiben unveraendert.
  Der neue Schluessel ist ausschliesslich fuer die separate Testinstallation
  vorgesehen.
- Es wurden keine Schluessel- oder Passwortwerte in Chat, Quelltext, Git,
  Logs oder Dokumentation ausgegeben.

## Oeffentliche Release-Nachweise

Beide APKs wurden mit genau einem RSA-3072-Signierer und APK Signature Scheme
v2 verifiziert. Das oeffentliche Zertifikat ist bei beiden identisch:

`59a710806a274326ec4a77c1134924a16fcae6c970185f0efab9c8ecbb2c8cab`

| Artefakt | Paket | VersionCode | SHA-256 |
|---|---|---:|---|
| `Haushaltsapp-neuer-test-v1.apk` | `app.haushalt.planer.test2` | 1 | `3A42D211833A6B810FA25436D03CCB1B07769032906447AEE247695463E424F7` |
| `Haushaltsapp-neuer-test-v2.apk` | `app.haushalt.planer.test2` | 2 | `B0976B8B732A4FD95B1E2C047207F4BB727F04CE67DAC43C4E305037F6FFA8E4` |

Der Wrapper erzwingt einen hoeheren VersionCode als der zuletzt verifizierte
Stand und verhindert das Ueberschreiben vorhandener Ausgabedateien.

## PWA

Die aktuelle PWA wurde aus demselben Quellstand exportiert und im zentralen
Desktop-Testordner abgelegt:

- Datei: `Haushaltsapp-iPhone-PWA-test-19a8f385f867c375.zip`
- Build-Version: `19a8f385f867c375`
- Umfang: 10 Dateien, davon 9 Allowlist-Assets
- SHA-256: `48DC7001C00844B07B36DB8A5B242DBAFA5B2BAE16E92088C2F5BDE7FBFFA302`

Dies ist die aktuelle iPhone-PWA/Browsershell. Eine native iOS-Ausfuehrung
bleibt unter Windows **NOT_RUN**.

## Tests und visuelle Abnahme

- Die bestehende dynamische Galerie bleibt mit **52/52 PASS** gueltig, da seit
  ihrem Nachweis keine UI-Quellen geaendert wurden.
- Abgedeckt sind 23 Routen, Hell-/Dunkelzustaende und sechs mobile Zustands-
  gruppen. Der Layoutguard prueft Ueberlauf, sichtbare Viewportgrenzen und
  abgeschnittene Texte.
- Die Accessibility-Pruefung erfasst 614 Controls ohne unbenannte Controls,
  Fokusfehler oder Laufzeitfehler.
- Die visuelle Durchsicht bestaetigt kompakte Kopfbereiche, kurze Erklaerungen,
  logische Gruppierung, Safe-Area-/Bottom-Navigation, Tastaturabstand,
  schrumpfbare grosse Eurobetraege, lange Namen und klare Hell-/Dunkelkontraste.
  Eine unveraenderte Galerie wurde nicht wiederholt.

## Offene Gates

- **Android-Installations-/Upgrade-Test: NOT_RUN.** `adb devices` meldet
  derzeit keine verbundenen Geraete. Deshalb wurde kein weiterer unveraenderter
  Emulatorversuch unternommen, keine APK installiert, kein `pm clear` ausgefuehrt
  und kein synthetischer Datenbestand veraendert. Der gemeinsame Signierer und
  die ansteigende VersionCode sind nachgewiesen, ersetzen aber nicht den
  sichtbaren Upgrade-Test mit erhaltenen Daten.
- Native iOS-/Apple-Abnahme, reale Geraete sowie manuelle Screenreader- und
  Audioabnahme bleiben **NOT_RUN**.
- Produktive Aktivierung, Deployment, kostenpflichtige Dienste, echte
  Finanzdaten und Merge nach `main` bleiben ausgeschlossen.
