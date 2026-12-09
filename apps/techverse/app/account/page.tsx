import type { Metadata } from "next";
import { Badge } from "@techverse/ui";
import { Brand } from "../../components/brand.tsx";
import { SignOutButton } from "../../components/auth/sign-out-button.tsx";
import { requirePageRole } from "../../server/guard.ts";

export const metadata: Metadata = { title: "My account" };

/** Checkpoint 3 landing: proves the guard. Real screens arrive in Checkpoints 4–6. */
export default async function Page() {
  const actor = await requirePageRole(["CUSTOMER", "CONTENT_ADMIN"], "/account");
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <header className="flex items-center justify-between gap-4">
        <Brand />
        <SignOutButton />
      </header>
      <section className="mt-12">
        <div className="flex flex-wrap gap-2">
          {actor.roles.map((r) => (
            <Badge key={r.role} tone="accent">
              {r.role.toLowerCase().replace(/_/g, " ")}
            </Badge>
          ))}
          {actor.twoFactorVerified && <Badge tone="success">2FA</Badge>}
        </div>
        <h1 className="mt-3 font-display text-display-sm font-semibold tracking-tight">
          My account
        </h1>
        <p className="mt-2 text-text-muted">
          Signed in as {actor.label}. Your purchases and downloads will appear here.
        </p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          <li className="rounded-xl border border-border bg-surface p-4 text-sm">
            Orders and payment status — Checkpoint 4
          </li>
          <li className="rounded-xl border border-border bg-surface p-4 text-sm">
            Downloads (entitlement-gated) — Checkpoint 4
          </li>
        </ul>
      </section>
    </main>
  );
}
