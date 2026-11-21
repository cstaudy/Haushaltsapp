# Spracheingabe und Sprachausgabe

**Vorhanden:** `mobile/src/VoiceDraftPanel.jsx` verarbeitet **eingefügten/transkribierten Text** als Vorschau; ausdrücklich **kein Mikrofon** und keine unmittelbare Datenbankschreibung. `voiceIntent.mjs`, `voiceBookingConfirmation.mjs`, `voiceQueryRange.mjs` und zugehörige Tests unterstützen Entwurf/Bestätigung/Monatsabfrage.

**Noch nicht nachgewiesen:** echte Mikrofon-Spracherkennung auf iOS/Android und **Sprachausgabe (Text-to-Speech)**. Sprachausgabe ist ein gesondertes Feature und darf nicht mit vorhandener Textvorschau gleichgesetzt werden. Nutzerfreigabe, Privatsphäre, Fehlerbehandlung, manuelle Bestätigung und Geräteeignung sind vor Aktivierung zu testen. [Geräteprotokoll](../SPRACHEINGABE-EXPO-GERAETEABNAHME.md).
