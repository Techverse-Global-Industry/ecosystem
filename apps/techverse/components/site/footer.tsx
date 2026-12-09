import { NAV } from "./nav.ts";

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-display text-lg font-semibold">TechVerse Global</p>
          <p className="mt-2 max-w-sm text-sm text-text-muted">
            The home of TechVerse products, project resources, training, events and community.
          </p>
        </div>
        <nav aria-label="Footer">
          <ul className="grid gap-2 text-sm text-text-muted">
            {NAV.map((l) => (
              <li key={l.href}>
                <a className="hover:text-text" href={l.href}>
                  {l.label}
                </a>
              </li>
            ))}
            <li>
              <a className="hover:text-text" href="/contact">
                Contact
              </a>
            </li>
          </ul>
        </nav>
        <div className="text-sm text-text-muted">
          <p className="font-medium text-text">Learning resources</p>
          <p className="mt-2">
            Projects in the marketplace are for study and reference. Don’t submit them as your own
            work.
          </p>
        </div>
      </div>
      <p className="border-t border-border py-5 text-center text-xs text-text-subtle">
        © {new Date().getFullYear()} TechVerse Global
      </p>
    </footer>
  );
}
