"use client";
import "./globals.css";

/** Last-resort error page when the root layout itself fails. Keeps to plain markup. */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fr">
      <body className="grid min-h-dvh place-items-center bg-bg px-5 text-center text-text">
        <main>
          <h1 className="text-xl font-semibold">
            TechVerse Global rencontre un problème
            <span lang="en" className="mt-1 block text-base font-normal text-text-muted">
              TechVerse Global is having trouble
            </span>
          </h1>
          <p className="mt-2 text-text-muted">
            Réessayez dans un instant. · <span lang="en">Please try again in a moment.</span>
            {error.digest ? ` Réf. / Ref: ${error.digest}.` : ""}
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-6 min-h-12 rounded-full bg-accent px-6 font-semibold text-accent-contrast"
          >
            Réessayer · <span lang="en">Try again</span>
          </button>
        </main>
      </body>
    </html>
  );
}
