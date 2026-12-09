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
    <html lang="en">
      <body className="grid min-h-dvh place-items-center bg-bg px-5 text-center text-text">
        <main>
          <h1 className="text-xl font-semibold">TechVerse Global is having trouble</h1>
          <p className="mt-2 text-text-muted">
            Please try again in a moment.
            {error.digest ? ` Reference: ${error.digest}.` : ""}
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-6 min-h-12 rounded-full bg-accent px-6 font-semibold text-accent-contrast"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
