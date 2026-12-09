import type { Metadata } from "next";
import Link from "next/link";
import { FileImage, Inbox, ShieldCheck } from "lucide-react";
import { Badge, EmptyState, StatusBadge } from "@techverse/ui";
import { listRecentDecisions, listVerificationQueue, policies } from "@techverse/domain-ledger";
import { DecisionForm } from "../../../components/ledger/decision-form.tsx";
import { db } from "../../../server/db.ts";
import { requirePageRole } from "../../../server/guard.ts";

export const metadata: Metadata = { title: "Verification queue" };
const fmt = (d: { toFixed(n: number): string }, c: string) =>
  `${Number(d.toFixed(2)).toLocaleString("fr-FR")} ${c === "XOF" ? "F" : c}`;
const SOURCE = {
  HOUSING: "TG Housing",
  TECHVERSE: "TechVerse Global",
  MANAGEMENT: "TG Management",
} as const;

/** Payments waiting for a decision, oldest first, with their evidence. */
export default async function VerificationPage() {
  const actor = await requirePageRole(["MANAGEMENT_ADMIN"], "/verification");
  const [queue, recent] = await Promise.all([
    listVerificationQueue(db, actor),
    listRecentDecisions(db, actor),
  ]);
  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Verification queue</h1>
          <p className="text-sm text-text-muted">
            Check each payment against the Mobile Money or bank statement. A screenshot is evidence,
            not proof.
          </p>
        </div>
        <Badge tone={queue.length ? "warning" : "success"} dot>
          {queue.length} pending
        </Badge>
      </div>

      {queue.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={<Inbox className="size-5" />}
          title="Nothing to verify"
          description="New payments from TG Housing and TechVerse Global appear here automatically."
        />
      ) : (
        <ul className="mt-6 space-y-3">
          {queue.map((t) => (
            <li
              key={t.id}
              className="grid gap-4 rounded-xl border border-border bg-surface p-4 md:grid-cols-[1fr_auto]"
            >
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/ledger/${t.id}`}
                    className="font-mono text-xs text-text-subtle hover:text-accent hover:underline"
                  >
                    {t.reference}
                  </Link>
                  <Badge>{SOURCE[t.sourceSystem]}</Badge>
                  <Badge tone="accent">{t.category.name}</Badge>
                </div>
                <p className="font-mono text-xl font-semibold tabular">
                  +{fmt(t.amount, t.currency)}
                </p>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                  <dt className="text-text-subtle">Payer</dt>
                  <dd>{t.customerRef?.displayName ?? t.submittedByLabel}</dd>
                  <dt className="text-text-subtle">Method · ref</dt>
                  <dd className="truncate">
                    {t.paymentMethod?.replace("_", " ").toLowerCase()} ·{" "}
                    <span className="font-mono">{t.paymentReference ?? "—"}</span>
                  </dd>
                  <dt className="text-text-subtle">When</dt>
                  <dd>{t.occurredAt.toLocaleString("en-GB", { timeZone: "Africa/Porto-Novo" })}</dd>
                  {t.notes && (
                    <>
                      <dt className="text-text-subtle">Notes</dt>
                      <dd className="text-text-muted">{t.notes}</dd>
                    </>
                  )}
                </dl>
                <div className="flex flex-wrap gap-2">
                  {t.evidence.map((e, i) => (
                    <a
                      key={e.id}
                      href={`/evidence/${e.storageKey}`}
                      target="_blank"
                      className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-xs hover:border-border-strong"
                    >
                      <FileImage className="size-3.5" /> Evidence {i + 1}
                    </a>
                  ))}
                </div>
              </div>
              <div className="md:w-64">
                <DecisionForm
                  transactionId={t.id}
                  ownSubmission={policies.isOwnSubmission(actor, t)}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      <section className="mt-12" aria-labelledby="recent">
        <h2 id="recent" className="flex items-center gap-2 text-sm font-semibold">
          <ShieldCheck className="size-4" /> Recent decisions
        </h2>
        <ul className="mt-3 divide-y divide-border rounded-xl border border-border bg-surface">
          {recent.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
              <Link
                href={`/ledger/${t.id}`}
                className="font-mono text-xs text-text-subtle hover:text-accent hover:underline"
              >
                {t.reference}
              </Link>
              <span className="min-w-0 flex-1 truncate">
                {t.customerRef?.displayName ?? t.submittedByLabel}
              </span>
              <span className="font-mono tabular">{fmt(t.amount, t.currency)}</span>
              {t.receiptRefs[0] && (
                <span className="font-mono text-xs text-text-muted">
                  {t.receiptRefs[0].receiptNumber}
                </span>
              )}
              <StatusBadge status={t.status} />
            </li>
          ))}
          {recent.length === 0 && (
            <li className="p-3 text-sm text-text-muted">No decisions yet.</li>
          )}
        </ul>
      </section>
    </div>
  );
}
