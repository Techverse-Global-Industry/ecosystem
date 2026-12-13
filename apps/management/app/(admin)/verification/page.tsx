import { getT } from "../../../i18n/server.ts";
import type { Metadata } from "next";
import Link from "next/link";
import { FileImage, Inbox, ShieldCheck } from "lucide-react";
import { Badge, EmptyState, StatusBadge, fmt, intlLocale } from "@techverse/ui";
import { listRecentDecisions, listVerificationQueue, policies } from "@techverse/domain-ledger";
import { DecisionForm } from "../../../components/ledger/decision-form.tsx";
import { db } from "../../../server/db.ts";
import { requirePageRole } from "../../../server/guard.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.verification.title };
}
const money = (d: { toFixed(n: number): string }, c: string) =>
  `${Number(d.toFixed(2)).toLocaleString("fr-FR")} ${c === "XOF" ? "F" : c}`;

/** Payments waiting for a decision, oldest first, with their evidence. */
export default async function VerificationPage() {
  const actor = await requirePageRole(["MANAGEMENT_ADMIN"], "/verification");
  const { t, locale } = await getT();
  const m = t.verification;
  const [queue, recent] = await Promise.all([
    listVerificationQueue(db, actor),
    listRecentDecisions(db, actor),
  ]);
  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">{m.title}</h1>
          <p className="text-sm text-text-muted">{m.lead}</p>
        </div>
        <Badge tone={queue.length ? "warning" : "success"} dot>
          {fmt(m.pending, { n: queue.length })}
        </Badge>
      </div>

      {queue.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={<Inbox className="size-5" />}
          title={m.emptyTitle}
          description={m.emptyBody}
        />
      ) : (
        <ul className="mt-6 space-y-3">
          {queue.map((tx) => (
            <li
              key={tx.id}
              className="grid gap-4 rounded-xl border border-border bg-surface p-4 md:grid-cols-[1fr_auto]"
            >
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/ledger/${tx.id}`}
                    className="font-mono text-xs text-text-subtle hover:text-accent hover:underline"
                  >
                    {tx.reference}
                  </Link>
                  <Badge>{t.source[tx.sourceSystem]}</Badge>
                  <Badge tone="accent">{tx.category.name}</Badge>
                </div>
                <p className="font-mono text-xl font-semibold tabular">
                  +{money(tx.amount, tx.currency)}
                </p>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                  <dt className="text-text-subtle">{m.payer}</dt>
                  <dd>{tx.customerRef?.displayName ?? tx.submittedByLabel}</dd>
                  <dt className="text-text-subtle">{m.methodRef}</dt>
                  <dd className="truncate">
                    {(tx.paymentMethod && t.method[tx.paymentMethod]) ?? tx.paymentMethod} ·{" "}
                    <span className="font-mono">{tx.paymentReference ?? "—"}</span>
                  </dd>
                  <dt className="text-text-subtle">{m.when}</dt>
                  <dd>
                    {tx.occurredAt.toLocaleString(intlLocale(locale), {
                      timeZone: "Africa/Porto-Novo",
                    })}
                  </dd>
                  {tx.foreignAmount && tx.exchangeRate && (
                    <>
                      <dt className="text-text-subtle">{m.paidNaira}</dt>
                      <dd className="font-medium">
                        {fmt(m.nairaLine, {
                          naira: `₦${Number(tx.foreignAmount.toFixed(2)).toLocaleString("fr-FR")}`,
                          rate: Number(tx.exchangeRate.toFixed(6)).toLocaleString(
                            intlLocale(locale),
                            {
                              maximumFractionDigits: 4,
                            },
                          ),
                        })}
                      </dd>
                    </>
                  )}
                  {tx.notes && (
                    <>
                      <dt className="text-text-subtle">{m.notes}</dt>
                      <dd className="text-text-muted">{tx.notes}</dd>
                    </>
                  )}
                </dl>
                <div className="flex flex-wrap gap-2">
                  {tx.evidence.map((e, i) => (
                    <a
                      key={e.id}
                      href={`/evidence/${e.storageKey}`}
                      target="_blank"
                      className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-xs hover:border-border-strong"
                    >
                      <FileImage className="size-3.5" /> {fmt(m.evidence, { n: i + 1 })}
                    </a>
                  ))}
                </div>
              </div>
              <div className="md:w-64">
                <DecisionForm
                  transactionId={tx.id}
                  ownSubmission={policies.isOwnSubmission(actor, tx)}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      <section className="mt-12" aria-labelledby="recent">
        <h2 id="recent" className="flex items-center gap-2 text-sm font-semibold">
          <ShieldCheck className="size-4" /> {m.recent}
        </h2>
        <ul className="mt-3 divide-y divide-border rounded-xl border border-border bg-surface">
          {recent.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
              <Link
                href={`/ledger/${r.id}`}
                className="font-mono text-xs text-text-subtle hover:text-accent hover:underline"
              >
                {r.reference}
              </Link>
              <span className="min-w-0 flex-1 truncate">
                {r.customerRef?.displayName ?? r.submittedByLabel}
              </span>
              <span className="font-mono tabular">{money(r.amount, r.currency)}</span>
              {r.receiptRefs[0] && (
                <span className="font-mono text-xs text-text-muted">
                  {r.receiptRefs[0].receiptNumber}
                </span>
              )}
              <StatusBadge status={r.status} />
            </li>
          ))}
          {recent.length === 0 && <li className="p-3 text-sm text-text-muted">{m.noDecisions}</li>}
        </ul>
      </section>
    </div>
  );
}
