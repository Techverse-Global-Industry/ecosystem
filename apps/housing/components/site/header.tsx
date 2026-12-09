import Image from "next/image";
import { hasRole } from "@techverse/platform-auth";
import { currentActor } from "../../server/auth.ts";
import { BasketLink } from "../listings/basket.tsx";
import { MobileNav } from "./mobile-nav.tsx";

export const NAV = [
  { href: "/listings", label: "All listings" },
  { href: "/listings?type=SERVICE_APARTMENT", label: "Service apartments" },
  { href: "/listings?type=LAND", label: "Land" },
  { href: "/events", label: "Events" },
];

export async function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  const actor = await currentActor();
  const area =
    actor.kind !== "user"
      ? { href: "/sign-in", label: "Sign in" }
      : hasRole(actor, "HOUSING", "HOUSING_ADMIN")
        ? { href: "/admin", label: "Admin" }
        : hasRole(actor, "HOUSING", "TENANT")
          ? { href: "/tenant", label: "My home" }
          : hasRole(actor, "HOUSING", "EVENT_CREATOR")
            ? { href: "/creator", label: "My events" }
            : { href: "/welcome", label: "My account" };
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
          aria-label="TG Housing home"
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
          <span className="font-display text-lg font-bold">TG Housing</span>
        </a>
        <nav
          aria-label="Main"
          className={`hidden items-center gap-1 rounded-full p-1 text-sm md:flex ${overlay ? "border border-white/20 bg-white/10 backdrop-blur-md" : ""}`}
        >
          {NAV.map((l) => (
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
          <BasketLink overlay={overlay} />
          <a
            href={area.href}
            className={`hidden h-11 items-center rounded-full px-5 text-sm font-semibold md:inline-flex ${overlay ? "bg-white text-[#090985] hover:bg-white/90" : "bg-accent text-accent-contrast hover:bg-accent-strong"}`}
          >
            {area.label}
          </a>
          <MobileNav links={[...NAV, area]} overlay={overlay} />
        </div>
      </div>
    </header>
  );
}
