# Haushaltsapp

Private Entwicklung einer persönlichen und gemeinsamen Haushalts-Finanzapp für iPhone und Android.

## Ziel
Einfache Erfassung nach **Geschäft → Hauptkategorie → Betrag**, Haushaltsübersicht, Budgets, Fixkosten, Sparziele und optional gemeinsamer Haushalt mit klarer Trennung privater und gemeinsamer Daten.

## Entwicklungsstand
**v0.4 – Entwicklerprototyp.** Die mobile App und das Testbackend wurden lokal entwickelt. Die vollständigen v0.4-Quelldateien sind noch nicht in dieses Repository übertragen; aktuell liegen Projektkonfiguration und Statusdokumentation vor. Siehe [Projektstatus](docs/STATUS.md).

## Struktur
- `mobile/` – Expo-/React-Native-App (Konfiguration vorhanden)
- `backend/` – Node.js-/SQLite-Backend (Konfiguration vorhanden)
- `docs/` – Status und Entwicklungsplanung

## Sicherheit
Keine echten Bank- oder Finanzdaten für Tests verwenden. Das Backend ist noch nicht für den öffentlichen Betrieb abgesichert. Keine Passwörter, Tokens oder `.env`-Dateien committen.
