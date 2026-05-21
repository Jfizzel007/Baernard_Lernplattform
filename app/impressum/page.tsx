import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Impressum · Bärnard",
  description: "Anbieterkennzeichnung gemäß § 5 TMG / § 5 DDG.",
};

/**
 * Impressum (legal notice).
 *
 * Required by § 5 TMG / § 5 DDG for any "geschäftsmäßig" Telemedien-Angebot
 * available to the German public. Bärnard is a personal learning tool, but
 * because it's publicly reachable at example.com it falls under the
 * requirement — the safe play is to ship a full Impressum.
 */
export default function ImpressumPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-6 px-4 py-10 text-sm leading-relaxed break-words">
      <Link
        href="/"
        className="inline-block text-xs text-muted-foreground hover:text-foreground"
      >
        ← Zur Startseite
      </Link>
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Impressum</h1>
        <p className="mt-1 text-muted-foreground">
          Angaben gemäß § 5 TMG / § 5 DDG
        </p>
      </header>

      <section className="space-y-1">
        <h2 className="text-base font-semibold">Diensteanbieter</h2>
        <p>[NAME]</p>
        <p>[STRASSE UND HAUSNUMMER]</p>
        <p>[PLZ UND ORT]</p>
        <p>Deutschland</p>
      </section>

      <section className="space-y-1">
        <h2 className="text-base font-semibold">Kontakt</h2>
        <p>
          E-Mail:{" "}
          <a
            href="mailto:kontakt@example.com"
            className="underline-offset-2 hover:underline"
          >
            kontakt@example.com
          </a>
        </p>
      </section>

      <section className="space-y-1">
        <h2 className="text-base font-semibold">
          Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV
        </h2>
        <p>[NAME], Anschrift wie oben.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">Haftungsausschluss</h2>
        <p>
          Die Inhalte dieser Seite werden mit größtmöglicher Sorgfalt
          erstellt. Für die Richtigkeit, Vollständigkeit und Aktualität
          der Inhalte kann jedoch keine Gewähr übernommen werden. Bärnard
          ist ein persönliches Lernprojekt; es wird keine
          Gewährleistung oder Haftung für etwaige Lernerfolge oder
          Korrektheit der von KI generierten Inhalte (Übersetzungen,
          Definitionen, Beispielsätze, Konversationen, Aussprache-Feedback)
          übernommen.
        </p>
        <p>
          Externe Links wurden zum Zeitpunkt der Verlinkung auf mögliche
          Rechtsverstöße überprüft. Für die Inhalte verlinkter externer
          Seiten ist ausschließlich deren Betreiber verantwortlich.
        </p>
      </section>

      <section className="space-y-1">
        <h2 className="text-base font-semibold">Streitschlichtung</h2>
        <p>
          Die Europäische Kommission stellt eine Plattform zur
          Online-Streitbeilegung (OS) bereit:{" "}
          <a
            href="https://ec.europa.eu/consumers/odr/"
            target="_blank"
            rel="noreferrer"
            className="underline-offset-2 hover:underline"
          >
            https://ec.europa.eu/consumers/odr/
          </a>
          . Wir sind nicht bereit oder verpflichtet, an
          Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle
          teilzunehmen.
        </p>
      </section>
    </article>
  );
}
