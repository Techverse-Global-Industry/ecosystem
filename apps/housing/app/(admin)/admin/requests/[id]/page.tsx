import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Phone } from "lucide-react";
import { Badge, Field, Input, Select, StatusBadge } from "@techverse/ui";
import { REQUEST_TRANSITIONS, getRequestForAdmin } from "@techverse/domain-property";
import { db } from "../../../../../server/db.ts";
import { ago, dateTime, fcfa } from "../../../../../server/format.ts";
import { requirePageRole } from "../../../../../server/guard.ts";
import { advanceRequestAction, recordCheckAction } from "../../../../../server/actions/admin.ts";
import { ActionForm } from "../../../../../components/action-form.tsx";

export const metadata: Metadata = { title: "Request" };
const MANUAL = ["REVIEWING", "AVAILABILITY_CHECKING", "CUSTOMER_CONTACTED", "CLOSED"] as const;
const LABEL: Record<string, string> = {
  REVIEWING: "Start reviewing",
  AVAILABILITY_CHECKING: "Start availability checks",
  CUSTOMER_CONTACTED: "Mark customer contacted",
  CLOSED: "Close request",
};

export default async function RequestDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await requirePageRole(["HOUSING_ADMIN"], `/admin/requests/${id}`);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const r = await getRequestForAdmin(db, actor, id);
  if (!r) notFound();
  const next = REQUEST_TRANSITIONS[r.status].filter((s): s is (typeof MANUAL)[number] =>
    (MANUAL as readonly string[]).includes(s),
  );
  const checking = r.status === "AVAILABILITY_CHECKING";
  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <a href="/admin/requests" className="text-sm text-text-muted hover:text-text">
          ← Requests
        </a>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-mono text-xl font-bold">{r.reference}</h1>
          <StatusBadge status={r.status} />
        </div>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <Phone className="size-4" />
          {r.contactName} · {r.contactPhone}
          {r.contactEmail && ` · ${r.contactEmail}`} · prefers {r.preferredContact.toLowerCase()}
        </p>
        {r.notes && <p className="mt-2 rounded-lg bg-surface-2 p-3 text-sm">{r.notes}</p>}
      </div>

      <section aria-labelledby="props" className="space-y-3">
        <h2 id="props" className="font-semibold">
          Properties
        </h2>
        {r.items.map((it) => (
          <div key={it.id} className="rounded-2xl border border-border bg-surface p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <a
                  href={`/admin/listings/${it.property.id}`}
                  className="font-semibold hover:text-accent"
                >
                  {it.property.title}
                </a>
                <p className="text-xs text-text-muted">
                  {it.property.code} · {it.property.area}, {it.property.city} ·{" "}
                  {fcfa(it.property.price)} · last checked {ago(it.property.lastCheckedAt)}
                </p>
              </div>
              <StatusBadge
                status={it.outcome === "PENDING" ? "AVAILABILITY_CHECKING" : it.outcome}
                label={it.outcome === "PENDING" ? "Not checked" : undefined}
              />
            </div>
            {it.property.agentLinks.length > 0 && (
              <ul className="mt-3 space-y-1 rounded-xl bg-surface-2 p-3 text-sm">
                {it.property.agentLinks.map((l) => (
                  <li key={l.agentId}>
                    <Badge tone="info">Source agent</Badge>{" "}
                    <span className="font-medium">{l.agent.name}</span> ·{" "}
                    <a className="text-accent" href={`tel:${l.agent.phone}`}>
                      {l.agent.phone}
                    </a>
                    {l.agent.notes && (
                      <span className="block text-xs text-text-muted">
                        Internal: {l.agent.notes}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {it.checks.length > 0 && (
              <ul className="mt-2 text-xs text-text-muted">
                {it.checks.map((c) => (
                  <li key={c.id}>
                    {dateTime(c.checkedAt)} · {c.result.toLowerCase()}
                    {c.agent && ` via ${c.agent.name}`}
                    {c.notes && ` · ${c.notes}`}
                  </li>
                ))}
              </ul>
            )}
            {checking && it.outcome === "PENDING" && (
              <ActionForm
                action={recordCheckAction}
                submit="Record result"
                size="sm"
                className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_2fr_auto] sm:items-end"
              >
                <input type="hidden" name="itemId" value={it.id} />
                <input type="hidden" name="requestId" value={r.id} />
                <Field label="Result">
                  {({ id }) => (
                    <Select id={id} name="result">
                      <option value="AVAILABLE">Available</option>
                      <option value="UNAVAILABLE">Unavailable</option>
                    </Select>
                  )}
                </Field>
                <Field label="Checked with">
                  {({ id }) => (
                    <Select
                      id={id}
                      name="agentId"
                      defaultValue={it.property.agentLinks[0]?.agentId ?? ""}
                    >
                      <option value="">Directly</option>
                      {it.property.agentLinks.map((l) => (
                        <option key={l.agentId} value={l.agentId}>
                          {l.agent.name}
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
                <Field label="Notes">{({ id }) => <Input id={id} name="notes" />}</Field>
              </ActionForm>
            )}
          </div>
        ))}
        {checking && (
          <p className="text-sm text-text-muted">
            When every property has a result, the request moves to the right outcome automatically.
          </p>
        )}
      </section>

      {next.length > 0 && (
        <section aria-labelledby="move" className="rounded-2xl border border-border bg-surface p-4">
          <h2 id="move" className="font-semibold">
            Next step
          </h2>
          <div className="mt-3 flex flex-wrap gap-3">
            {next.map((to) => (
              <ActionForm
                key={to}
                action={advanceRequestAction}
                submit={LABEL[to]!}
                size="sm"
                variant={to === "CLOSED" ? "secondary" : "primary"}
                className="flex items-end gap-2"
              >
                <input type="hidden" name="requestId" value={r.id} />
                <input type="hidden" name="to" value={to} />
                {to === "CUSTOMER_CONTACTED" && (
                  <Field label="Note">
                    {({ id }) => <Input id={id} name="note" placeholder="What you told them" />}
                  </Field>
                )}
              </ActionForm>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="hist">
        <h2 id="hist" className="font-semibold">
          History
        </h2>
        <ol className="mt-2 space-y-1 text-sm text-text-muted">
          {r.history.map((h) => (
            <li key={h.id}>
              {dateTime(h.createdAt)} · {h.toStatus.toLowerCase().replace(/_/g, " ")}
              {h.note && ` · ${h.note}`}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
