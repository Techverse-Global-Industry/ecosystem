import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileImage, FileText, MessageSquare, Receipt } from "lucide-react";
import { Input, StatusBadge, Textarea, Timeline, cn } from "@techverse/ui";
import { getTransaction, policies } from "@techverse/domain-ledger";
import { listComments } from "@techverse/domain-ops";
import { ActionForm } from "../../../../components/forms/action-form.tsx";
import { DecisionForm } from "../../../../components/ledger/decision-form.tsx";
import { PageHeader, Panel } from "../../../../components/shell/page-header.tsx";
import {
  adjustAction,
  cancelAction,
  commentAction,
  submitDraftAction,
} from "../../../../server/actions/ledger.ts";
import { auditLabel } from "../../../../server/audit-labels.ts";
import { db } from "../../../../server/db.ts";
import { dateTime, day, fcfa, SOURCE } from "../../../../server/format.ts";
import { requirePageRole } from "../../../../server/guard.ts";

export const metadata: Metadata = { title: "Transaction" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export default async function TransactionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await requirePageRole(["MANAGEMENT_ADMIN"], `/ledger/${id}`);
  if (!UUID.test(id)) notFound();
  const [t, comments] = await Promise.all([
    getTransaction(db, actor, id),
    listComments(db, actor, "TRANSACTION", id),
  ]);
  if (!t) notFound();
  const fields: [string, React.ReactNode][] = [
    ["Business", t.businessEntity.name],
    ["Category", t.category.name],
    ["Date", day(t.occurredAt)],
    ["Amount", `${fcfa(t.amount)} (${t.currency})`],
    [t.direction === "INCOME" ? "Received from" : "Paid to", t.customerRef?.displayName ?? "—"],
    ["Property", t.propertyRef?.label ?? "—"],
    ["Payment method", t.paymentMethod ?? "—"],
    [
      "Payment reference",
      t.paymentReference ? <span className="font-mono text-xs">{t.paymentReference}</span> : "—",
    ],
    ["Source", SOURCE[t.sourceSystem]],
    ["Submitted by", t.submittedByName ?? "—"],
    ["Recorded", dateTime(t.createdAt)],
    ["Verified by", t.verifiedByName ? `${t.verifiedByName} · ${dateTime(t.verifiedAt!)}` : "—"],
  ];
  const fromManagement = t.sourceSystem === "MANAGEMENT";
  return (
    <div className="mx-auto max-w-6xl">
      <Link
        href="/ledger"
        className="mb-3 inline-flex items-center gap-1 text-sm text-text-muted hover:text-text"
      >
        <ArrowLeft className="size-4" /> Ledger
      </Link>
      <PageHeader
        title={t.reference}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <StatusBadge status={t.status} /> {t.direction === "INCOME" ? "Income" : "Expense"} ·{" "}
            {t.category.name}
          </span>
        }
        actions={
          <p
            className={cn(
              "tabular text-2xl font-semibold",
              t.direction === "EXPENSE" && "text-text-muted",
              ["REJECTED", "CANCELLED", "ADJUSTED"].includes(t.status) && "line-through opacity-60",
            )}
          >
            {t.direction === "EXPENSE" ? "−" : "+"}
            {fcfa(t.amount)}
          </p>
        }
      />

      {t.adjusts && (
        <p className="mb-4 rounded-lg bg-accent-soft px-3 py-2 text-sm text-accent">
          Correction of{" "}
          <Link href={`/ledger/${t.adjusts.id}`} className="font-mono underline">
            {t.adjusts.reference}
          </Link>{" "}
          (was {fcfa(t.adjusts.amount)}). Once verified, the original is marked adjusted and only
          this record counts.
        </p>
      )}
      {t.adjustments.length > 0 && (
        <div className="mb-4 rounded-lg border border-border px-3 py-2 text-sm">
          Corrections:{" "}
          {t.adjustments.map((a, i) => (
            <span key={a.id}>
              {i > 0 && ", "}
              <Link href={`/ledger/${a.id}`} className="font-mono text-accent hover:underline">
                {a.reference}
              </Link>{" "}
              ({fcfa(a.amount)}, {a.status.toLowerCase().replace(/_/g, " ")})
            </span>
          ))}
        </div>
      )}
      {t.rejectionReason && (
        <p className="mb-4 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          {t.status === "CANCELLED" ? "Cancelled" : "Rejected"}: {t.rejectionReason}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <Panel title="Details">
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {fields.map(([k, v]) => (
                <div key={k} className="min-w-0">
                  <dt className="text-2xs uppercase tracking-wide text-text-subtle">{k}</dt>
                  <dd className="mt-0.5 truncate text-sm">{v}</dd>
                </div>
              ))}
            </dl>
            {t.notes && (
              <p className="mt-4 rounded-lg bg-surface-2 px-3 py-2 text-sm whitespace-pre-line">
                {t.notes}
              </p>
            )}
          </Panel>

          <Panel title="Evidence">
            {t.evidence.length === 0 ? (
              <p className="text-sm text-text-muted">No files attached.</p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {t.evidence.map((e, i) => (
                  <li key={e.id}>
                    <a
                      href={`/evidence/${e.storageKey}`}
                      target="_blank"
                      rel="noopener"
                      className="flex h-12 items-center gap-2 rounded-lg border border-border px-3 text-sm hover:border-border-strong"
                    >
                      {e.contentType === "application/pdf" ? (
                        <FileText className="size-4 text-text-muted" />
                      ) : (
                        <FileImage className="size-4 text-text-muted" />
                      )}
                      <span className="flex-1 truncate">
                        File {i + 1} · {e.contentType.split("/")[1]}
                      </span>
                      <span className="text-xs text-text-subtle">
                        {Math.ceil(Number(e.sizeBytes) / 1024)} KB
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs text-text-subtle">
              Check against the Mobile Money or bank statement. A screenshot is evidence, not proof.
            </p>
          </Panel>

          <Panel title={`Comments · ${comments.length}`}>
            {comments.length > 0 && (
              <ul className="mb-4 space-y-3">
                {comments.map((c) => (
                  <li key={c.id} className="flex gap-3">
                    <MessageSquare
                      className="mt-1 size-4 shrink-0 text-text-subtle"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-xs text-text-subtle">
                        <span className="font-medium text-text">{c.authorLabel}</span> ·{" "}
                        {dateTime(c.createdAt)}
                      </p>
                      <p className="mt-0.5 text-sm whitespace-pre-line">{c.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <ActionForm action={commentAction} submit="Add comment" size="sm" variant="secondary">
              <input type="hidden" name="targetType" value="TRANSACTION" />
              <input type="hidden" name="targetId" value={t.id} />
              <label htmlFor="c-body" className="sr-only">
                Comment
              </label>
              <Textarea
                id="c-body"
                name="body"
                required
                maxLength={4000}
                placeholder="Add context for the other admins. Comments can’t be edited or deleted."
                className="min-h-20"
              />
            </ActionForm>
          </Panel>
        </div>

        <div className="space-y-4">
          {t.status === "PENDING_VERIFICATION" && (
            <Panel title="Decision">
              <p className="mb-3 text-sm text-text-muted">
                {fromManagement
                  ? "Recorded in TG Management."
                  : `Submitted in ${SOURCE[t.sourceSystem]}. The payer is told the result.`}
              </p>
              <DecisionForm
                transactionId={t.id}
                ownSubmission={policies.isOwnSubmission(actor, t)}
              />
            </Panel>
          )}
          {t.status === "DRAFT" && (
            <Panel title="Draft">
              <ActionForm action={submitDraftAction} submit="Send for verification" size="sm">
                <input type="hidden" name="id" value={t.id} />
              </ActionForm>
            </Panel>
          )}
          {fromManagement && (t.status === "DRAFT" || t.status === "PENDING_VERIFICATION") && (
            <Panel title="Cancel this record">
              <ActionForm action={cancelAction} submit="Cancel record" size="sm" variant="danger">
                <input type="hidden" name="id" value={t.id} />
                <label htmlFor="cancel-r" className="text-xs text-text-muted">
                  Reason (kept in the audit trail)
                </label>
                <Input id="cancel-r" name="reason" required minLength={5} className="h-10" />
              </ActionForm>
            </Panel>
          )}
          {t.status === "VERIFIED" && (
            <Panel title="Correct this record">
              <p className="mb-3 text-sm text-text-muted">
                Verified records are never edited. A correction is a new record that must be
                verified before it replaces this one.
              </p>
              <ActionForm
                action={adjustAction}
                submit="Request correction"
                size="sm"
                variant="secondary"
              >
                <input type="hidden" name="id" value={t.id} />
                <label htmlFor="adj-a" className="text-xs text-text-muted">
                  Correct amount (FCFA)
                </label>
                <Input
                  id="adj-a"
                  name="amount"
                  required
                  inputMode="decimal"
                  className="h-10"
                  defaultValue={t.amount.toFixed(0)}
                />
                <label htmlFor="adj-r" className="text-xs text-text-muted">
                  What was wrong
                </label>
                <Textarea id="adj-r" name="reason" required minLength={5} className="min-h-16" />
              </ActionForm>
            </Panel>
          )}
          <Panel title="Receipts">
            {t.receiptRefs.length === 0 ? (
              <p className="text-sm text-text-muted">
                {t.status === "VERIFIED" && t.direction === "INCOME"
                  ? "The source app is issuing its receipt."
                  : "Issued once verified income."}
              </p>
            ) : (
              <ul className="space-y-2">
                {t.receiptRefs.map((r) => (
                  <li key={r.id} className="flex items-center gap-2 text-sm">
                    <Receipt className="size-4 text-text-subtle" aria-hidden="true" />
                    {r.issuedBy === "MANAGEMENT" ? (
                      <a
                        href={`/receipts/${r.receiptNumber}`}
                        className="font-mono text-accent hover:underline"
                      >
                        {r.receiptNumber}
                      </a>
                    ) : (
                      <span className="font-mono">{r.receiptNumber}</span>
                    )}
                    <span className="text-xs text-text-subtle">
                      {SOURCE[r.issuedBy]} · {day(r.issuedAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="History">
            <Timeline
              items={t.audit.map((a) => ({
                id: String(a.id),
                tone: a.action.includes("verified")
                  ? "success"
                  : a.action.includes("rejected") || a.action.includes("cancelled")
                    ? "danger"
                    : "neutral",
                title: (
                  <>
                    <span className="font-medium">{a.actorLabel}</span> {auditLabel(a.action)}
                    {a.reason ? ` — “${a.reason}”` : ""}
                  </>
                ),
                meta: dateTime(a.occurredAt),
              }))}
            />
          </Panel>
        </div>
      </div>
    </div>
  );
}
