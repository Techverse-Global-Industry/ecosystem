import { getT } from "../../i18n/server.ts";
import type { Metadata } from "next";
import { Clock, XCircle } from "lucide-react";
import { AuthShell, StatusBadge, fmt } from "@techverse/ui";
import { myOnboardings } from "@techverse/domain-tenancy";
import { Brand } from "../../components/brand.tsx";
import { SignOutButton } from "../../components/auth/sign-out-button.tsx";
import { db } from "../../server/db.ts";
import { requireSignedIn } from "../../server/guard.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.welcome.title };
}

/** Signed in, no role yet: shows QR onboarding status (spec §13). */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string }>;
}) {
  const actor = await requireSignedIn("/welcome");
  const [obs, { t }] = await Promise.all([myOnboardings(db, actor), getT()]);
  const m = t.welcome;
  const submitted = (await searchParams).submitted;
  return (
    <AuthShell
      brand={<Brand />}
      title={fmt(m.hello, { name: actor.label })}
      subtitle={obs.length ? m.status : m.scan}
      footer={<SignOutButton />}
    >
      {submitted && (
        <p role="status" className="mb-4 rounded-lg bg-success-soft px-3 py-2 text-sm text-success">
          {m.sent}
        </p>
      )}
      <ul className="space-y-3">
        {obs.map((o) => (
          <li key={o.id} className="rounded-xl border border-border p-4 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">
                {o.unit.property.title} · {o.unit.name}
              </span>
              <StatusBadge
                status={
                  o.status === "APPROVED"
                    ? "VERIFIED"
                    : o.status === "REJECTED"
                      ? "REJECTED"
                      : "PENDING_VERIFICATION"
                }
                label={
                  o.status === "APPROVED"
                    ? m.verified
                    : o.status === "REJECTED"
                      ? m.notVerified
                      : m.awaiting
                }
              />
            </div>
            {o.status === "REJECTED" && (
              <p className="mt-2 flex gap-2 text-danger">
                <XCircle className="mt-0.5 size-4 shrink-0" />
                {o.rejectionReason}
              </p>
            )}
            {o.status === "APPROVED" && (
              <a
                href="/continue"
                className="mt-2 inline-block font-semibold text-accent hover:underline"
              >
                {m.open}
              </a>
            )}
            {(o.status === "SUBMITTED" || o.status === "UNDER_REVIEW") && (
              <p className="mt-2 flex gap-2 text-text-muted">
                <Clock className="mt-0.5 size-4 shrink-0" />
                {m.usually}
              </p>
            )}
          </li>
        ))}
      </ul>
    </AuthShell>
  );
}
