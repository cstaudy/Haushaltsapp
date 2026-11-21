# Spracheingabe und Sprachausgabe
Stand: 21.11.2026 · Entwicklungsprototyp, keine echte Mikrofon- oder Audiofreigabe

## Was vorhanden ist
- `mobile/src/VoiceDraftPanel.jsx`: Vorschau aus eingegebenem/transkribiertem Text, **ohne Mikrofon** und ohne automatische Datenbankschreibung.
- `voiceIntent.mjs`, `voiceBookingConfirmation.mjs`, `voiceQueryRange.mjs`: konservative deutschsprachige Entwurfs- und Monatsabfrage-Logik mit Bestätigung.
- **Neu:** `voiceSpeechOutput.mjs` bereitet kurze deutschsprachige Texte für eine spätere Text-to-Speech-Anbindung vor. Die Funktion ist rein lokal und seiteneffektfrei; sie spielt **kein Audio** ab.
- **Neu:** `voiceSpeechOutput.test.mjs`, `npm run test:voice-output`, eingebunden in `npm run test:voice`.

## Verbindliche Regeln
- Kein automatisches Zuhören, kein heimliches Mikrofon, keine unbestätigte Buchung und keine ungefragte Wiedergabe sensibler Beträge.
- Monatssummen nur mit expliziter Bestätigung und Bestätigung einer privaten Wiedergabesituation vorbereiten; die tatsächliche Audio-Ausgabe muss nochmals durch eine direkte Nutzeraktion ausgelöst werden.
- Keine Händler-, Konto-, Haushaltsnamen, Belegtexte oder Rohtranskripte in standardisierten Ausgabetexten.
- Vorschlagsbestätigung ist keine Speicherung; keine Erfolgsansage ohne tatsächliche bestätigte Datenbanktransaktion.
- Nutzer muss Spracheingabe/-ausgabe jederzeit abbrechen können. Berechtigungen, Audiofokus, Kopfhörer, Hintergrundverhalten und Datenschutz auf iOS/Android prüfen.

## Tatsächlich geprüft
**9/9 isolierte V8-Funktionsprüfungen bestanden:** gültige Monatsausgabe, Datenschutzbestätigung, ausdrückliche Bestätigung, ungültige Metrik/Monat/Betrag, Ausschluss sensibler Felder, keine falsche Speichermeldung, unbekannter Intent. **Nicht** die vollständige `node --test`-Suite im Originalcheckout und **kein** echter Lautsprechertest.

## Offen
Native Mikrofon-/Speech-to-Text- und Text-to-Speech-Adapter auswählen, Paket-/Berechtigungsprüfung, Nutzeroberfläche mit Start/Stop, Sprachqualität in de-AT/de-DE, Offline-Fallback und echte iOS-/Android-Gerätetests. Keine neue native Abhängigkeit ohne Build- und Datenschutzprüfung. [Geräteabnahme](../SPRACHEINGABE-EXPO-GERAETEABNAHME.md).
