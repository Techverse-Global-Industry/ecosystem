import { LanguageToggle, fmt } from "@techverse/ui";
import { getT } from "../../../i18n/server.ts";
import {
  CalendarCheck,
  ClipboardList,
  Home,
  LayoutDashboard,
  QrCode,
  UserCheck,
  Users,
  UsersRound,
} from "lucide-react";
import { Brand } from "../../../components/brand.tsx";
import { SignOutButton } from "../../../components/auth/sign-out-button.tsx";
import { requirePageRole } from "../../../server/guard.ts";

const NAV = [
  { href: "/admin", key: "overview", icon: LayoutDashboard },
  { href: "/admin/requests", key: "requests", icon: ClipboardList },
  { href: "/admin/listings", key: "listings", icon: Home },
  { href: "/admin/agents", key: "agents", icon: Users },
  { href: "/admin/onboarding", key: "onboarding", icon: QrCode },
  { href: "/admin/tenants", key: "tenants", icon: UserCheck },
  { href: "/admin/events", key: "events", icon: CalendarCheck },
  { href: "/admin/team", key: "team", icon: UsersRound },
] as const;

/** Housing administration (internal). Every page also checks access; domain policies check every action. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await requirePageRole(["HOUSING_ADMIN"], "/admin");
  const { t } = await getT();
  const a = t.admin;
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="border-b border-border bg-surface lg:sticky lg:top-0 lg:h-dvh lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between gap-3 p-4">
          <Brand />
          <span className="flex items-center gap-2">
            <LanguageToggle />
            <span className="lg:hidden">
              <SignOutButton />
            </span>
          </span>
        </div>
        <nav
          aria-label={a.nav.label}
          className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible"
        >
          {NAV.map(({ href, key, icon: Icon }) => (
            <a
              key={href}
              href={href}
              className="flex h-10 shrink-0 items-center gap-2.5 rounded-lg px-3 text-sm text-text-muted hover:bg-surface-2 hover:text-text"
            >
              <Icon className="size-4" aria-hidden="true" />
              {a.nav[key]}
            </a>
          ))}
        </nav>
        <div className="hidden p-4 text-xs text-text-subtle lg:block">
          <p>{fmt(a.signedInAs, { name: actor.label })}</p>
          <div className="mt-3">
            <SignOutButton />
          </div>
        </div>
      </aside>
      <div className="min-w-0 p-4 sm:p-8">{children}</div>
    </div>
  );
}
