# Bärnard

**Eine Web-App, mit der ich Englisch lerne: mit KI-Gesprächen, Vokabeltraining und Übungen, die sich meinem Niveau von A1 bis C2 anpassen.**

Ich wollte Gespräche, Vokabeln und Grammatik an einem Ort üben und von jedem Gerät aus weiterlernen. Daraus ist eine App mit Benutzerkonten geworden, die online läuft. Neue Konten gibt es zurzeit nur auf Einladung.

![Unterhaltung mit der KI, geöffnet sind zwei Korrekturen mit deutscher Erklärung](docs/screenshots/unterhaltung.png)

![Vokabelkarte mit Übersetzung, Beispielsatz und vier Bewertungen](docs/screenshots/vokabeln.png)

![Lesetext, in dem bekannte, lernende und unbekannte Wörter farbig markiert sind](docs/screenshots/reader.png)

*Die Screenshots zeigen Beispieldaten.*

## Was geht mit und ohne API-Schlüssel?

Bärnard arbeitet nach dem Prinzip **Bring your own key (BYOK)**: Wer die KI-Funktionen nutzen will, trägt in den Einstellungen eigene Schlüssel von Anthropic und OpenAI ein und zahlt direkt dort. Zum Ausprobieren ist kein Schlüssel nötig.

| Ohne Schlüssel | Mit eigenem Schlüssel |
|---|---|
| Vokabeln wiederholen (Spaced Repetition mit FSRS) | Unterhaltung und Rollenspiele mit Korrekturen |
| Wortlisten übernehmen | Lückentexte, Lese-, Hör- und Schreibübungen |
| Texte im Reader lesen und Wörter markieren | Sprachausgabe und Spracherkennung |
| Unregelmäßige Verben, Kollokationen, Grammatik nachschlagen | Niveau-Test, von der KI erstellt |
| Fortschritt, Lernserie und Aktivitätskalender | Wörter automatisch übersetzen und erklären lassen |

Die Schlüssel werden mit AES-256-GCM verschlüsselt gespeichert und in der App nicht wieder angezeigt. Der Server entschlüsselt sie nur, um die jeweilige Anfrage an den Anbieter zu senden.

## Einstieg in den Code

| Frage | Dateien |
|---|---|
| Wie läuft ein Gespräch ab, vom Senden bis zur Korrektur? | [Chat-Route](app/api/chat/route.ts) und [Chatansicht](app/conversation/ConversationClient.tsx) |
| Wie bleibt die KI auf dem richtigen Niveau? | [Lehrplan pro Stufe](lib/cefrSyllabus.ts) und [Prompts](lib/ai/prompts) |
| Was passiert, wenn die KI abbricht oder ungültiges JSON liefert? | [Antwortprüfung](lib/ai/messageText.ts), [JSON-Reparatur](lib/ai/jsonParse.ts) und [Tests](tests/ai-routes-output.test.ts) |
| Wann kommt eine Vokabel wieder dran? | [Planung mit FSRS](lib/srs/scheduler.ts) und [Tests](tests/srs.test.ts) |
| Wie sind Daten und Schlüssel geschützt? | [Zugriffsprüfung](lib/auth/requireUser.ts), [Verschlüsselung](lib/auth/encryption.ts), [Sicherheits-Header](lib/security/headers.ts) und [gesperrte Datenbank-Schnittstelle](prisma/migrations/20261021120000_lock_down_public_schema/migration.sql) |

## Technik

Next.js 15 mit React 19 und TypeScript, Postgres und Anmeldung über Supabase, Prisma, Tailwind CSS. Die Gespräche und Übungen laufen über Claude, Spracherkennung und Sprachausgabe über OpenAI. Gehostet wird die App bei Vercel.

## Lokal ausprobieren

Benötigt werden Node.js, npm und ein eigenes, kostenloses Supabase-Projekt. Die Tests laufen auch ohne Supabase.

```sh
npm ci
npm test
```

Um die App zu starten, `env.example` nach `.env.local` und `.env` kopieren und die Werte des eigenen Supabase-Projekts eintragen. Danach:

```sh
npx prisma migrate deploy
npm run dev
```

Die App läuft dann unter http://localhost:3000. Ein Konto lässt sich über die Registrierung oder im Supabase-Dashboard anlegen.

## Projektstand

Das ist ein persönliches Lernprojekt, das ich mit Claude Code entwickelt habe. Dieses Repository ist eine bereinigte Fassung der laufenden App:

- Die großen Wortlisten anderer Anbieter sind nicht enthalten, dafür kleinere Listen von A1 bis C2, falsche Freunde und Themenpakete.
- Impressum und Datenschutzerklärung enthalten Platzhalter. Wer die App selbst betreibt, muss dort eigene Angaben eintragen.
- Der Niveau-Test wird von einer KI erstellt und ist kein offizielles Zertifikat.

Alle Rechte vorbehalten.
