import Image from "next/image";
import { LanguageToggle } from "@techverse/ui";
import { hasRole } from "@techverse/platform-auth";
import { getT } from "../../i18n/server.ts";
import { currentActor } from "../../server/auth.ts";
import { BasketLink } from "../listings/basket.tsx";
import { MobileNav } from "./mobile-nav.tsx";

const NAV = [
  { href: "/listings", key: "all" },
  { href: "/listings?type=SERVICE_APARTMENT", key: "serviceApartments" },
  { href: "/listings?type=LAND", key: "land" },
  { href: "/events", key: "events" },
] as const;

export async function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  const [actor, { t }] = await Promise.all([currentActor(), getT()]);
  const nav = NAV.map((n) => ({ href: n.href, label: t.nav[n.key] }));
  const area =
    actor.kind !== "user"
      ? { href: "/sign-in", label: t.nav.signIn }
      : hasRole(actor, "HOUSING", "HOUSING_ADMIN")
        ? { href: "/admin", label: t.nav.admin }
        : hasRole(actor, "HOUSING", "TENANT")
          ? { href: "/tenant", label: t.nav.myHome }
          : hasRole(actor, "HOUSING", "EVENT_CREATOR")
            ? { href: "/creator", label: t.nav.myEvents }
            : { href: "/welcome", label: t.nav.myAccount };
  return (
    <header
      className={
        overlay
          ? "absolute inset-x-0 top-0 z-40 text-white"
          : "sticky top-0 z-40 border-b border-border bg-bg/85 backdrop-blur-xl"
      }
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-5 sm:px-8">
        <a
          href="/"
          className={`flex items-center gap-2 ${overlay ? "" : "text-accent-strong"}`}
          aria-label={t.nav.home}
        >
          <Image
            src={
              overlay
                ? "/assets/brand/tg-housing-mark-white.png"
                : "/assets/brand/tg-housing-mark-blue.png"
            }
            alt=""
            width={492}
            height={180}
            className="h-6 w-auto"
            priority
          />
          <span className="hidden font-display text-lg font-bold min-[400px]:inline">
            TG Housing
          </span>
        </a>
        <nav
          aria-label={t.nav.main}
          className={`hidden items-center gap-1 rounded-full p-1 text-sm lg:flex ${overlay ? "border border-white/20 bg-white/10 backdrop-blur-md" : ""}`}
        >
          {nav.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className={`rounded-full px-4 py-2.5 ${overlay ? "hover:bg-white/15" : "text-text-muted hover:bg-surface-2 hover:text-text"}`}
            >
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <LanguageToggle onMedia={overlay} />
          <BasketLink overlay={overlay} />
          <a
            href={area.href}
            className={`hidden h-11 items-center rounded-full px-5 text-sm font-semibold lg:inline-flex ${overlay ? "bg-white text-[#090985] hover:bg-white/90" : "bg-accent text-accent-contrast hover:bg-accent-strong"}`}
          >
            {area.label}
          </a>
          <MobileNav links={[...nav, area]} overlay={overlay} />
        </div>
      </div>
    </header>
  );
}
