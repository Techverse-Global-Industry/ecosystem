import credits from "../../public/assets/photos/credits.json";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:px-8 md:grid-cols-3">
        <div>
          <p className="font-display text-lg font-bold text-accent-strong">TG Housing</p>
          <p className="mt-2 text-sm text-text-muted">
            Building trust, one home at a time. Part of the TechVerse ecosystem.
          </p>
        </div>
        <div className="text-sm text-text-muted">
          <p className="font-semibold text-text">How listings work</p>
          <p className="mt-2">
            <strong className="text-text">Verified</strong>: TG Housing has direct access or has
            confirmed it. <strong className="text-text">Agent listing · unconfirmed</strong>:
            supplied by an agent; we confirm availability when you ask.
          </p>
        </div>
        <div className="text-xs text-text-subtle">
          <p className="font-semibold text-text-muted">Photo credits</p>
          <ul className="mt-2 space-y-1">
            {credits
              .filter((c) => c.creditRequired)
              .map((c) => (
                <li key={c.file}>
                  <a className="underline" href={c.page}>
                    {c.title}
                  </a>{" "}
                  · {c.creator} · {c.license}
                </li>
              ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
