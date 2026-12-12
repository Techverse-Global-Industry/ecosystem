import { Mail, Phone } from "lucide-react";
import credits from "../../public/assets/photos/credits.json";
import { getT } from "../../i18n/server.ts";
import { ORG } from "../../lib/org.ts";

export async function SiteFooter() {
  const { t } = await getT();
  const f = t.footer;
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:px-8 md:grid-cols-4">
        <div>
          <p className="font-display text-lg font-bold text-accent-strong">TG Housing</p>
          <p className="mt-2 text-sm text-text-muted">{f.blurb}</p>
        </div>
        <div className="text-sm text-text-muted">
          <p className="font-semibold text-text">{f.howTitle}</p>
          <p className="mt-2">
            <strong className="text-text">{f.verified}</strong>
            {f.verifiedBody}
            <strong className="text-text">{f.agent}</strong>
            {f.agentBody}
          </p>
        </div>
        <div className="text-sm text-text-muted">
          <p className="font-semibold text-text">{f.contact}</p>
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
          </ul>
        </div>
        <div className="text-xs text-text-subtle">
          <p className="font-semibold text-text-muted">{f.credits}</p>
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
