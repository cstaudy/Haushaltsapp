# Benutzerkonten, Einladungen und sichere Synchronisierung – technische Freigabegates

Stand: 2026-11-19. Dieses Dokument beschreibt **geplante** Produktionsarchitektur, nicht den Status der öffentlichen Browser-App.

## Bestandsaufnahme

- Render-Dienst `haushaltsplaner-vorschau` ist eine **statische Website** mit Auto-Deploy aus `main`. Statische Seiten können keine sichere serverseitige Authentifizierung oder persistente gemeinsame Datenhaltung bereitstellen.
- `backend/server.js` implementiert bereits **nur als Entwicklungs-/geschlossener Pilot** Registrierung mit genau zwei freigegebenen E-Mail-Adressen und individuellen Einrichtungscodes, Login/Sitzungen, persönliche Einladungen im Konto-Posteingang, Rollen, Mitgliedschaft und private/gemeinsame API-Buchungen.
- Der Backend-Prototyp verwendet `node:sqlite` auf lokalem Dateipfad. Ohne dauerhaftes, gesichertes Volume ist das **keine verlässliche Render-Mehrgeräte-Speicherung**; die vorhandene andere Render-Postgres-Datenbank gehört zu einem anderen Projekt und darf nicht verwendet werden.
- Die veröffentlichte `public-demo/index.html` benutzt lokalen Browser-Speicher. Ihre Scope-Kennzeichnung ist **keine Berechtigung**; die vollständige Finanzlogik ist nicht an das Pilot-Backend angeschlossen.

## Zielmodell

1. **Identität:** `users(id,email,...)`, sichere Passwort-Hashing-Parameter, verifizierte Kontoidentität, kurze/rotierende Sitzungen und Widerruf; keine Zugangsdaten in localStorage.
2. **Haushalt:** `households`, `memberships(household_id,user_id,role)`, auf exakt adressierte Personen beschränkte Einladungen, Ablauf/Widerruf, bestätigte Mitgliedschaft.
3. **Dateneigentum:** jeder Finanzdatensatz erhält entweder `owner_user_id` (privat) **oder** `household_id` (gemeinsam), niemals beides; Datenzugriff auf dem Server nach Authentifizierung und Mitgliedschaft autorisieren. Konten, Buchungen, Fixkosten, Budgets, Sparziele, Belege, Kategorien und Dokumente einschließen.
4. **Synchronisierung:** serverseitige Änderungsrevision und Löschmarkierungen, pro Gerät monotone Sync-Cursor, Idempotenzschlüssel für Mutationen, Konfliktbehandlung über Version/ETag (409), reproduzierbare Wiederholung bei Offline-Status. Keine automatische Migration oder Freigabe lokal vorhandener Buchungen.
5. **Datenschutz:** getrennte Dateispeicherung für Belege mit authentifizierten, zeitlich begrenzten Abrufen; Transportverschlüsselung, Verschlüsselung im Ruhezustand, Backups/Wiederherstellung, Zugriffsprotokolle ohne Finanzinhalte, Export/Löschung und Sitzungswiderruf.

## Reihenfolge und Abnahme

- [ ] Produktionsfähige persistente Datenbank **nur für Haushaltsapp** auswählen (Postgres mit Migrations- und Backupstrategie oder dauerhaftes SQLite-Volume mit klaren Grenzen). Vor kostenpflichtiger Anlage Zustimmung einholen.
- [ ] Render-Backend als **separaten Web-Service** mit HTTPS, Secrets im Render-Secret-Store, CORS auf exakte App-Origin, Sicherheitsheadern und Healthcheck bereitstellen. Keine Secrets in GitHub oder Browser-Bundle.
- [ ] Backend auf ausgewählte persistente Speicherung migrieren und mit zwei isolierten Testkonten gegen echte Render-Umgebung prüfen; Zugriff von Fremdkonten, nach Widerruf, nach Abmeldung und nach Serverneustart ablehnen.
- [ ] Browser-Anmeldebildschirm erst nach abgesicherter API-Freigabe aktivieren; Session-Cookies HttpOnly/Secure/SameSite, CSRF-Schutz und sichere Passwort-Rücksetzung/Verifizierung berücksichtigen. Kein Login-Formular, das Zugangsdaten an eine ungetestete API sendet.
- [ ] Alle Finanzmodule durch serverseitige Privat-/Gemeinsam-Zuordnung führen; getrennte Summen mit Tests, dass private Daten **nie** in gemeinsamen API-Antworten erscheinen.
- [ ] Geräte-Sync mit zwei realen iPhones testen: Offline-Buchung, Wiederholung, Konflikt, Einladung, Entfernen des Partners, abgelaufene Sitzung, Wiederherstellung und Dokumentzugriff.
- [ ] Expliziter, vorher einsehbarer Datenimport aus dem lokalen Browser-Speicher; Nutzer entscheidet, welche Datensätze privat oder gemeinsam werden. Import ist reversibel und darf nicht automatisch beim Login starten.
- [ ] Erst nach grünen Integrationstests, Datenschutzprüfung und iPhone-Abnahme für reale Daten freigeben.

## Navigation

`Mehr → Profil & Freigaben` zeigt bis zur sicheren Inbetriebnahme **ehrlich den Status** an. Anmeldung, Einladung und Sync dürfen erst dann als funktionsfähig erscheinen, wenn ein persistenter, geschützter Render-Dienst mit bestandenen Ende-zu-Ende-Tests existiert.

## Nicht tun

Keine Passwörter in `localStorage`, keine öffentliche offene Registrierung, keine Nutzung der projektfremden Datenbank, kein automatisches Teilen historischer Daten, keine Produktiv-Freigabe allein auf Basis eines erfolgreichen statischen Render-Builds.

## Implementierungsschritt: Sitzungsverwaltung (2026-11-19)

- Entwicklungsbackend: `POST /auth/logout-all` widerruft alle Sessions eines angemeldeten Benutzers, inklusive der anfragenden Sitzung.
- Entwicklungsbackend: `POST /auth/change-password` prüft das bisherige Passwort, verlangt ein anderes Passwort mit mindestens zwölf Zeichen, aktualisiert den Passwort-Hash transaktional und widerruft alle Sessions. Danach ist erneute Anmeldung nötig.
- Mobile Entwicklungs-API enthält Methoden für beide Aktionen. Ein fertiger sichtbarer Konto-Einstellungsbildschirm und ein produktiv betriebenes Backend sind **noch nicht** vorhanden.
- `backend/session-security.test.js` prüft falsche Passwörter, schwache neue Passwörter, parallele Sessions, Passwortwechsel und geräteübergreifenden Widerruf. In die Backend-Test-Suite aufgenommen.
- Diese Funktionen laufen **nicht** auf der statischen Render-Website; der Render-Build testet nur die Backend-Implementierung.
