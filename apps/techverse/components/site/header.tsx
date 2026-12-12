import Image from "next/image";
import { LanguageToggle } from "@techverse/ui";
import { hasRole } from "@techverse/platform-auth";
import { getT } from "../../i18n/server.ts";
import { currentActor } from "../../server/auth.ts";
import { MobileMenu } from "./mobile-menu.tsx";
import { NAV } from "./nav.ts";

export async function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  const [actor, { t }] = await Promise.all([currentActor(), getT()]);
  const account =
    actor.kind === "user"
      ? hasRole(actor, "TECHVERSE", "CONTENT_ADMIN")
        ? { href: "/admin/projects", label: t.nav.admin }
        : { href: "/account", label: t.nav.myAccount }
      : { href: "/sign-in", label: t.nav.signIn };
  return (
    <header
      className={
        overlay
          ? "absolute inset-x-0 top-0 z-40"
          : "sticky top-0 z-40 border-b border-border bg-bg/80 backdrop-blur-xl"
      }
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-5 sm:px-8">
        <a href="/" className="flex min-w-0 items-center gap-2.5" aria-label={t.nav.home}>
          <Image
            src="/assets/brand/techverse-emblem.png"
            alt=""
            width={480}
            height={428}
            className="h-8 w-auto"
            priority
          />
          <span className="hidden font-display text-[0.9375rem] font-semibold tracking-tight min-[380px]:inline">
            TechVerse Global
          </span>
        </a>
        <nav
          aria-label={t.nav.main}
          className="hidden items-center gap-1 text-sm text-text-muted lg:flex"
        >
          {NAV.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="rounded-lg px-3 py-2 hover:bg-surface-2 hover:text-text"
            >
              {t.nav[l.key]}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <a
            href={account.href}
            className="hidden h-10 items-center rounded-full border border-border-strong px-4 text-sm font-medium hover:bg-surface-2 lg:inline-flex"
          >
            {account.label}
          </a>
          <MobileMenu account={account} />
        </div>
      </div>
    </header>
  );
}
