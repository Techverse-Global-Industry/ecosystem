"use client";
import { useState } from "react";
import { FileImage, Lock, MessageSquare, ShieldCheck, X } from "lucide-react";
import { Button, Field, StatusBadge, Textarea, Timeline, cn } from "@techverse/ui";
import { fmt, fmtDate, type Txn } from "./fixtures.ts";

const sourceLabel = {
  HOUSING: "TG Housing",
  TECHVERSE: "TechVerse Global",
  MANAGEMENT: "Entered in TG Management",
};

/** Record view: fields, evidence, verify/reject, record-attached comments and the audit trail. */
export function TransactionPanel({
  txn,
  onClose,
  onDecide,
}: {
  txn: Txn;
  onClose: () => void;
  onDecide: (ref: string, status: "VERIFIED" | "REJECTED") => void;
}) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [comment, setComment] = useState("");
  const [comments, setComments] = useState([
    { who: "Rachidi Bello", when: "Today 09:12", body: "Why is this still pending?" },
    {
      who: "Afiavi Houngbo",
      when: "Today 09:20",
      body: "Checking it against the MTN statement now.",
    },
  ]);
  const pending = txn.status === "PENDING_VERIFICATION";

  return (
    <aside aria-label={`Transaction ${txn.ref}`} className="flex h-full flex-col bg-bg-elevated">
      <div className="flex items-start justify-between gap-3 border-b border-border p-4">
        <div className="min-w-0">
          <p className="font-mono text-xs text-text-subtle">{txn.ref}</p>
          <p className="mt-1 truncate font-semibold">{txn.party}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          className="grid size-9 place-items-center rounded-md text-text-muted hover:bg-surface-2 hover:text-text"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        <div className="flex items-end justify-between">
          <p
            className={cn(
              "font-mono text-2xl font-semibold tabular",
              txn.direction === "EXPENSE" && "text-text-muted",
            )}
          >
            {txn.direction === "EXPENSE" ? "−" : "+"}
            {fmt(txn.amount)}
          </p>
          <StatusBadge status={txn.status} />
        </div>

        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          {[
            ["Business", txn.business === "TGH" ? "TG Housing" : "TechVerse Global"],
            ["Category", txn.category],
            ["Date", fmtDate(txn.date)],
            ["Method", txn.method],
            ["Payer reference", txn.payerRef ?? "—"],
            ["Property", txn.property ?? "—"],
            ["Source", sourceLabel[txn.source]],
            ["Submitted by", txn.submittedBy],
            ["Verified by", txn.verifiedBy ?? "—"],
          ].map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-text-subtle">{k}</dt>
              <dd className="truncate text-right">{v}</dd>
            </div>
          ))}
        </dl>

        <div>
          <p className="mb-2 text-xs font-medium text-text-muted">Evidence</p>
          <div className="flex items-center gap-3 rounded-lg border border-border bg-surface p-3">
            <span className="grid size-10 place-items-center rounded-md bg-surface-2 text-text-muted">
              <FileImage className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">momo-receipt.jpg</p>
              <p className="text-xs text-text-subtle">
                Attached by payer · signed link, expires in 5 min
              </p>
            </div>
          </div>
          <p className="mt-2 flex items-start gap-1.5 text-xs text-text-subtle">
            <ShieldCheck className="mt-px size-3.5 shrink-0" aria-hidden="true" /> A screenshot is
            evidence, not proof. Check it against the Mobile Money statement.
          </p>
        </div>

        {pending &&
          (rejecting ? (
            <div className="space-y-3 rounded-lg border border-danger/30 bg-danger-soft p-3">
              <Field
                label="Reason for rejection"
                required
                hint="Shown to the payer and kept in the audit trail."
              >
                {({ id, describedBy }) => (
                  <Textarea
                    id={id}
                    aria-describedby={describedBy}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="min-h-20"
                  />
                )}
              </Field>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => setRejecting(false)}>
                  Back
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={reason.trim().length < 5}
                  onClick={() => onDecide(txn.ref, "REJECTED")}
                >
                  Reject payment
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => setRejecting(true)}>
                Reject…
              </Button>
              <Button onClick={() => onDecide(txn.ref, "VERIFIED")}>Verify</Button>
            </div>
          ))}
        {txn.status === "VERIFIED" && (
          <p className="flex items-center gap-2 rounded-lg bg-surface-2 p-3 text-xs text-text-muted">
            <Lock className="size-3.5" aria-hidden="true" /> Verified records are locked.
            Corrections create an adjustment.
          </p>
        )}

        <div>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-text-muted">
            <MessageSquare className="size-3.5" aria-hidden="true" /> Comments on this record
          </p>
          <ul className="space-y-3">
            {comments.map((c, i) => (
              <li key={i} className="flex gap-2.5">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-2 text-2xs font-semibold text-text-muted">
                  {c.who
                    .split(" ")
                    .map((p) => p[0])
                    .join("")}
                </span>
                <div>
                  <p className="text-xs">
                    <span className="font-medium text-text">{c.who}</span>{" "}
                    <span className="text-text-subtle">· {c.when}</span>
                  </p>
                  <p className="text-sm text-text">{c.body}</p>
                </div>
              </li>
            ))}
          </ul>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!comment.trim()) return;
              setComments((cs) => [
                ...cs,
                { who: "Kossi Agbo", when: "now", body: comment.trim() },
              ]);
              setComment("");
            }}
          >
            <label htmlFor="new-comment" className="sr-only">
              Add a comment
            </label>
            <input
              id="new-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Add a comment…"
              className="h-9 flex-1 rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-accent"
            />
            <Button size="sm" type="submit" variant="secondary">
              Post
            </Button>
          </form>
        </div>

        <div>
          <p className="mb-3 text-xs font-medium text-text-muted">Audit trail</p>
          <Timeline
            items={[
              {
                id: "a",
                title: <>Received from {sourceLabel[txn.source]}</>,
                meta: `${fmtDate(txn.date)} · system`,
                tone: "neutral",
              },
              {
                id: "b",
                title: <>Evidence attached</>,
                meta: `${fmtDate(txn.date)} · ${txn.submittedBy}`,
                tone: "neutral",
              },
              ...(txn.verifiedBy
                ? [
                    {
                      id: "c",
                      title: (
                        <>
                          {txn.status === "REJECTED" ? "Rejected" : "Verified"} by {txn.verifiedBy}
                        </>
                      ),
                      meta: fmtDate(txn.date),
                      tone: txn.status === "REJECTED" ? ("danger" as const) : ("success" as const),
                    },
                  ]
                : []),
            ]}
          />
        </div>
      </div>
    </aside>
  );
}
