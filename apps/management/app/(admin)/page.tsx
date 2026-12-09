import type { Metadata } from "next";
import { Badge, ButtonLink } from "@techverse/ui";
import { db } from "../../server/db.ts";
import { Brand } from "../../components/brand.tsx";
import { SignOutButton } from "../../components/auth/sign-out-button.tsx";
import { requirePageRole } from "../../server/guard.ts";

export const metadata: Metadata = { title: "Overview" };

/** Checkpoint 3: guarded entry. The full dashboard (see /design) is wired to data in Checkpoint 6. */
export default async function Page() {
  const actor = await requirePageRole(["MANAGEMENT_ADMIN"], "/");
  const pending = await db.transaction.count({ where: { status: "PENDING_VERIFICATION" } });
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <header className="flex items-center justify-between gap-4">
        <Brand />
        <SignOutButton />
      </header>
      <section className="mt-12">
        <div className="flex gap-2">
          <Badge tone="accent">management admin</Badge>
          <Badge tone="success">2FA</Badge>
        </div>
        <h1 className="mt-3 text-display-sm font-semibold tracking-tight">Hello, {actor.label}</h1>
        <p className="mt-2 text-text-muted">
          You’re one of six equal admins. Every action you take is recorded under your name.
        </p>
        <ButtonLink href="/verification" className="mt-6">
          Verification queue · {pending} pending
        </ButtonLink>
      </section>
    </main>
  );
}
