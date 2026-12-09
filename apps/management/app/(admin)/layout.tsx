import { AppShell } from "../../components/shell/app-shell.tsx";
import { db } from "../../server/db.ts";
import { requirePageRole } from "../../server/guard.ts";
import { initials } from "../../server/format.ts";

/** Every screen in this group needs a TG Management admin with 2FA. Pages re-check; domain policies check every action. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await requirePageRole(["MANAGEMENT_ADMIN"], "/");
  const pending = await db.transaction.count({ where: { status: "PENDING_VERIFICATION" } });
  return (
    <AppShell pending={pending} user={{ name: actor.label, initials: initials(actor.label) }}>
      {children}
    </AppShell>
  );
}
