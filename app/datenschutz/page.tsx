import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Datenschutzerklärung · Bärnard",
  description: "Welche Daten Bärnard verarbeitet und warum.",
};

/**
 * Datenschutzerklärung (privacy policy).
 *
 * Covers actual data processing in Bärnard:
 *   - Account (Email + verschlüsseltes Passwort) via Supabase Auth
 *   - Lerndaten (Vokabeln, Reviews, Konversationen) in Supabase Postgres
 *   - BYOK Anthropic + OpenAI Keys (AES-256-GCM verschlüsselt)
 *   - hCaptcha auf Auth-Seiten (Bot-Schutz)
 *   - Hosting via Vercel (Logs)
 *   - KI-Anfragen an Anthropic + OpenAI mit dem eigenen Schlüssel des Users
 *
 * Disclaimer: dies ist ein Boilerplate-Text, der die offensichtlichen
 * DSGVO-Pflichtangaben abdeckt. Für absolute Rechtssicherheit empfiehlt
 * sich der Abgleich mit e-Recht24 / datenschutz-generator.de.
 *
 * The operator data below are placeholders. Fill them in before deploying.
 */
export default function DatenschutzPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-6 px-4 py-10 text-sm leading-relaxed break-words">
      <Link
        href="/"
        className="inline-block text-xs text-muted-foreground hover:text-foreground"
      >
        ← Zur Startseite
      </Link>
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">
          Datenschutzerklärung
        </h1>
        <p className="mt-1 text-muted-foreground">
          Informationen zur Verarbeitung personenbezogener Daten nach Art. 13/14
          DSGVO. Stand: Dezember 2026.
        </p>
      </header>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">1. Verantwortlicher</h2>
        <p>
          Verantwortlich im Sinne der DSGVO ist:
          <br />
          [NAME]
          <br />
          E-Mail:{" "}
          <a
            href="mailto:kontakt@example.com"
            className="underline-offset-2 hover:underline"
          >
            kontakt@example.com
          </a>
        </p>
        <p>
          Die vollständige Postanschrift findest du im{" "}
          <a href="/impressum" className="underline-offset-2 hover:underline">
            Impressum
          </a>
          .
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">
          2. Welche Daten wir verarbeiten — und warum
        </h2>
        <h3 className="mt-3 font-semibold">2.1 Kontodaten</h3>
        <p>
          Bei der Registrierung speichern wir deine E-Mail-Adresse und ein
          verschlüsseltes (gehashtes) Passwort. Diese Daten werden über
          Supabase Auth verarbeitet und sind nötig, damit du dich anmelden
          kannst. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Erfüllung des
          Nutzungsvertrags).
        </p>

        <h3 className="mt-3 font-semibold">2.2 Lerndaten</h3>
        <p>
          Vokabelkarten, Wiederholungen, Lektionsfortschritte, Niveau-Tests
          und Chat-Verläufe speichern wir, damit deine Lernfortschritte
          erhalten bleiben und der Spaced-Repetition-Algorithmus funktionieren
          kann. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
        </p>

        <h3 className="mt-3 font-semibold">2.3 API-Schlüssel (BYOK)</h3>
        <p>
          Bärnard nutzt keine eigenen Schlüssel für die KI-Anbieter — du
          trägst deine eigenen Schlüssel von Anthropic und OpenAI ein.
          Diese werden mit AES-256-GCM verschlüsselt in der Datenbank
          abgelegt und in der App nicht wieder angezeigt. Für jede
          KI-Anfrage entschlüsselt unser Server den passenden Schlüssel
          kurzzeitig, um die Anfrage an den Anbieter zu senden.
          Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
        </p>

        <h3 className="mt-3 font-semibold">
          2.4 Bot-Schutz (hCaptcha)
        </h3>
        <p>
          Auf den Anmelde-, Registrierungs- und Passwort-Reset-Seiten
          setzen wir hCaptcha der Intuition Machines, Inc. (USA) ein, um
          automatisierte Anmeldeversuche zu verhindern. hCaptcha kann
          dabei IP-Adresse, Browserdaten und Mausbewegungen verarbeiten.
          Details:{" "}
          <a
            href="https://www.hcaptcha.com/privacy"
            target="_blank"
            rel="noreferrer"
            className="underline-offset-2 hover:underline"
          >
            hCaptcha-Datenschutzerklärung
          </a>
          . Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (berechtigtes
          Interesse an Schutz vor Missbrauch).
        </p>

        <h3 className="mt-3 font-semibold">
          2.5 Server-Logs
        </h3>
        <p>
          Beim Aufruf der Seite werden technisch notwendige Daten in
          Server-Logs gespeichert (Datum/Uhrzeit, aufgerufene URL,
          HTTP-Status, IP-Adresse, User-Agent). Die Logs werden
          ausschließlich zur Sicherstellung der Funktionalität und zur
          Abwehr von Angriffen verwendet. Rechtsgrundlage: Art. 6 Abs. 1
          lit. f DSGVO.
        </p>

        <h3 className="mt-3 font-semibold">2.6 Theme- und Sprachwahl</h3>
        <p>
          Deine Theme- und Sprachpräferenz speichern wir lokal im
          Browser-Speicher (Local Storage), nicht auf unserem Server. Es
          handelt sich nicht um Cookies im Sinne der DSGVO.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">
          3. Empfänger und Auftragsverarbeiter
        </h2>
        <p>
          Wir nutzen folgende Dienstleister, mit denen jeweils Auftrags-
          verarbeitungsverträge (Art. 28 DSGVO) bzw.
          Standardvertragsklauseln (Art. 46 DSGVO) abgeschlossen sind:
        </p>
        <ul className="ml-5 list-disc space-y-1.5">
          <li>
            <strong>Supabase Inc.</strong> (USA / EU-Region eu-central-1):
            Authentifizierung, Datenbank und Dateispeicher.
          </li>
          <li>
            <strong>Vercel Inc.</strong> (USA / EU-Region fra1):
            Hosting und Auslieferung der Web-Anwendung.
          </li>
          <li>
            <strong>Intuition Machines, Inc. / hCaptcha</strong> (USA):
            Bot-Schutz auf Auth-Seiten.
          </li>
          <li>
            <strong>KAS All-Inkl.com</strong> (Deutschland): Domain- und
            E-Mail-Versand für transaktionale E-Mails (Bestätigungslinks,
            Passwort-Reset).
          </li>
        </ul>
        <p>
          Lautschrift und Aussprache-Beispiele stammen vom freien
          Wörterbuchdienst <strong>dictionaryapi.dev</strong>. Unser Server
          fragt dort das einzelne Wort ab. Spielst du ein Beispiel ab, lädt
          dein Browser die Audiodatei direkt von dort und übermittelt dabei
          deine IP-Adresse.
        </p>
        <p>
          Wenn du KI-Funktionen nutzt, werden die Inhalte deiner Anfragen
          mit deinem eigenen API-Schlüssel direkt an{" "}
          <strong>Anthropic, PBC</strong> (Claude) oder{" "}
          <strong>OpenAI, L.L.C.</strong> (Whisper / TTS) gesendet. Die
          Vertragsbeziehung mit diesen Anbietern besteht direkt zwischen dir
          und dem Anbieter — Bärnard ist hierbei nur technischer Vermittler.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">
          4. Datenübermittlung in Drittländer
        </h2>
        <p>
          Einige der oben genannten Anbieter haben ihren Sitz in den USA.
          Soweit Daten in die USA übertragen werden, geschieht dies auf
          Grundlage des EU-US Data Privacy Framework (sofern der jeweilige
          Anbieter zertifiziert ist) oder auf Basis von
          Standardvertragsklauseln gemäß Art. 46 Abs. 2 lit. c DSGVO.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">5. Speicherdauer</h2>
        <p>
          Account- und Lerndaten werden so lange gespeichert, wie dein
          Konto aktiv ist. Auf Anfrage löschen wir deinen Account
          inklusive aller verbundenen Daten innerhalb von 30 Tagen.
          Server-Logs werden nach 14 Tagen automatisch gelöscht.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">6. Deine Rechte</h2>
        <p>Du hast jederzeit das Recht auf:</p>
        <ul className="ml-5 list-disc space-y-1">
          <li>Auskunft über deine gespeicherten Daten (Art. 15 DSGVO)</li>
          <li>Berichtigung unrichtiger Daten (Art. 16 DSGVO)</li>
          <li>Löschung deiner Daten (Art. 17 DSGVO)</li>
          <li>Einschränkung der Verarbeitung (Art. 18 DSGVO)</li>
          <li>Datenübertragbarkeit (Art. 20 DSGVO)</li>
          <li>Widerspruch gegen die Verarbeitung (Art. 21 DSGVO)</li>
          <li>
            Beschwerde bei einer Aufsichtsbehörde (Art. 77 DSGVO), z. B.
            der für deinen Wohnsitz zuständigen Landesdatenschutzbehörde
          </li>
        </ul>
        <p>
          Um diese Rechte auszuüben, schreib einfach eine E-Mail an{" "}
          <a
            href="mailto:kontakt@example.com"
            className="underline-offset-2 hover:underline"
          >
            kontakt@example.com
          </a>
          .
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">
          7. Pflicht zur Bereitstellung der Daten
        </h2>
        <p>
          Die Bereitstellung deiner E-Mail-Adresse ist erforderlich, um
          einen Account anzulegen — ohne diese Daten ist eine Nutzung
          der App nicht möglich. Die übrigen Lerndaten entstehen erst
          durch deine Nutzung.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">
          8. Keine automatisierte Entscheidungsfindung
        </h2>
        <p>
          Es findet keine automatisierte Entscheidungsfindung mit
          rechtlicher Wirkung gegenüber dir statt (Art. 22 DSGVO). Die
          KI-Bewertungen deiner Antworten und das Spaced-Repetition-
          Verfahren dienen ausschließlich der Lernsteuerung innerhalb
          der App.
        </p>
      </section>
    </article>
  );
}
