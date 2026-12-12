import { Mail, MapPin, Phone } from "lucide-react";
import { getT } from "../../i18n/server.ts";
import { ORG } from "../../lib/org.ts";
import { NAV } from "./nav.ts";

export async function SiteFooter() {
  const { t } = await getT();
  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <p className="font-display text-lg font-semibold">TechVerse Global</p>
          <p className="mt-2 max-w-sm text-sm text-text-muted">{t.footer.blurb}</p>
        </div>
        <nav aria-label={t.nav.footer}>
          <ul className="grid gap-2 text-sm text-text-muted">
            {NAV.map((l) => (
              <li key={l.href}>
                <a className="hover:text-text" href={l.href}>
                  {t.nav[l.key]}
                </a>
              </li>
            ))}
            <li>
              <a className="hover:text-text" href="/services">
                {t.nav.services}
              </a>
            </li>
            <li>
              <a className="hover:text-text" href="/contact">
                {t.nav.contact}
              </a>
            </li>
          </ul>
        </nav>
        <div className="text-sm text-text-muted">
          <p className="font-medium text-text">{t.footer.learningTitle}</p>
          <p className="mt-2">{t.footer.learningBody}</p>
        </div>
        <div className="text-sm text-text-muted">
          <p className="font-medium text-text">{t.footer.reachUs}</p>
          <ul className="mt-2 grid gap-2">
            <li>
              <a
                className="inline-flex items-center gap-2 hover:text-text"
                href={`tel:${ORG.phone.tel}`}
              >
                <Phone className="size-4" aria-hidden="true" /> {ORG.phone.display}
              </a>
            </li>
            <li>
              <a
                className="inline-flex items-center gap-2 break-all hover:text-text"
                href={`mailto:${ORG.email}`}
              >
                <Mail className="size-4 shrink-0" aria-hidden="true" /> {ORG.email}
              </a>
            </li>
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {ORG.address}
            </li>
          </ul>
        </div>
      </div>
      <p className="border-t border-border py-5 text-center text-xs text-text-subtle">
        © {new Date().getFullYear()} TechVerse Global
      </p>
    </footer>
  );
}
