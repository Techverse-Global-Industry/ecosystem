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
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/requests", label: "Requests", icon: ClipboardList },
  { href: "/admin/listings", label: "Listings & rooms", icon: Home },
  { href: "/admin/agents", label: "Agents", icon: Users },
  { href: "/admin/onboarding", label: "Onboarding", icon: QrCode },
  { href: "/admin/tenants", label: "Tenants", icon: UserCheck },
  { href: "/admin/events", label: "Events", icon: CalendarCheck },
  { href: "/admin/team", label: "Team", icon: UsersRound },
];

/** Housing administration (internal). Every page also checks access; domain policies check every action. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await requirePageRole(["HOUSING_ADMIN"], "/admin");
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="border-b border-border bg-surface lg:sticky lg:top-0 lg:h-dvh lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between gap-3 p-4">
          <Brand />
          <span className="lg:hidden">
            <SignOutButton />
          </span>
        </div>
        <nav
          aria-label="Administration"
          className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible"
        >
          {NAV.map(({ href, label, icon: Icon }) => (
            <a
              key={href}
              href={href}
              className="flex h-10 shrink-0 items-center gap-2.5 rounded-lg px-3 text-sm text-text-muted hover:bg-surface-2 hover:text-text"
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </a>
          ))}
        </nav>
        <div className="hidden p-4 text-xs text-text-subtle lg:block">
          <p>Signed in as {actor.label}</p>
          <div className="mt-3">
            <SignOutButton />
          </div>
        </div>
      </aside>
      <div className="min-w-0 p-4 sm:p-8">{children}</div>
    </div>
  );
}
