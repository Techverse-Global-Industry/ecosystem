import { getT } from "../../../../../i18n/server.ts";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Phone } from "lucide-react";
import { Badge, Field, Input, Select, StatusBadge, fmt, STATUS_LABELS } from "@techverse/ui";
import { REQUEST_TRANSITIONS, getRequestForAdmin } from "@techverse/domain-property";
import { db } from "../../../../../server/db.ts";
import { ago, dateTime, fcfa } from "../../../../../server/format.ts";
import { requirePageRole } from "../../../../../server/guard.ts";
import { advanceRequestAction, recordCheckAction } from "../../../../../server/actions/admin.ts";
import { ActionForm } from "../../../../../components/action-form.tsx";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.admin.request };
}
const MANUAL = ["REVIEWING", "AVAILABILITY_CHECKING", "CUSTOMER_CONTACTED", "CLOSED"] as const;

export default async function RequestDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await requirePageRole(["HOUSING_ADMIN"], `/admin/requests/${id}`);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const r = await getRequestForAdmin(db, actor, id);
  if (!r) notFound();
  const { t, locale } = await getT();
  const a = t.admin;
  const next = REQUEST_TRANSITIONS[r.status].filter((s): s is (typeof MANUAL)[number] =>
    (MANUAL as readonly string[]).includes(s),
  );
  const checking = r.status === "AVAILABILITY_CHECKING";
  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <a href="/admin/requests" className="text-sm text-text-muted hover:text-text">
          {a.backRequests}
        </a>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-mono text-xl font-bold">{r.reference}</h1>
          <StatusBadge status={r.status} />
        </div>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <Phone className="size-4" />
          {r.contactName} · {r.contactPhone}
          {r.contactEmail && ` · ${r.contactEmail}`} ·{" "}
          {fmt(a.prefers, { how: a.contact[r.preferredContact] ?? r.preferredContact })}
        </p>
        {r.notes && <p className="mt-2 rounded-lg bg-surface-2 p-3 text-sm">{r.notes}</p>}
      </div>

      <section aria-labelledby="props" className="space-y-3">
        <h2 id="props" className="font-semibold">
          {a.properties}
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
                  {fcfa(it.property.price)} ·{" "}
                  {fmt(a.lastChecked, { when: ago(it.property.lastCheckedAt, a) })}
                </p>
              </div>
              <StatusBadge
                status={it.outcome === "PENDING" ? "AVAILABILITY_CHECKING" : it.outcome}
                label={it.outcome === "PENDING" ? a.notChecked : undefined}
              />
            </div>
            {it.property.agentLinks.length > 0 && (
              <ul className="mt-3 space-y-1 rounded-xl bg-surface-2 p-3 text-sm">
                {it.property.agentLinks.map((l) => (
                  <li key={l.agentId}>
                    <Badge tone="info">{a.sourceAgent}</Badge>{" "}
                    <span className="font-medium">{l.agent.name}</span> ·{" "}
                    <a className="text-accent" href={`tel:${l.agent.phone}`}>
                      {l.agent.phone}
                    </a>
                    {l.agent.notes && (
                      <span className="block text-xs text-text-muted">
                        {fmt(a.internal, { notes: l.agent.notes })}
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
                    {dateTime(c.checkedAt, locale)} ·{" "}
                    {c.result === "AVAILABLE" ? a.result_AVAILABLE : a.result_UNAVAILABLE}
                    {c.agent && ` ${fmt(a.via, { name: c.agent.name })}`}
                    {c.notes && ` · ${c.notes}`}
                  </li>
                ))}
              </ul>
            )}
            {checking && it.outcome === "PENDING" && (
              <ActionForm
                action={recordCheckAction}
                submit={a.recordResult}
                size="sm"
                className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_2fr_auto] sm:items-end"
              >
                <input type="hidden" name="itemId" value={it.id} />
                <input type="hidden" name="requestId" value={r.id} />
                <Field label={a.result}>
                  {({ id }) => (
                    <Select id={id} name="result">
                      <option value="AVAILABLE">{a.available}</option>
                      <option value="UNAVAILABLE">{a.unavailable}</option>
                    </Select>
                  )}
                </Field>
                <Field label={a.checkedWith}>
                  {({ id }) => (
                    <Select
                      id={id}
                      name="agentId"
                      defaultValue={it.property.agentLinks[0]?.agentId ?? ""}
                    >
                      <option value="">{a.directly}</option>
                      {it.property.agentLinks.map((l) => (
                        <option key={l.agentId} value={l.agentId}>
                          {l.agent.name}
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
                <Field label={a.notes}>{({ id }) => <Input id={id} name="notes" />}</Field>
              </ActionForm>
            )}
          </div>
        ))}
        {checking && <p className="text-sm text-text-muted">{a.autoOutcome}</p>}
      </section>

      {next.length > 0 && (
        <section aria-labelledby="move" className="rounded-2xl border border-border bg-surface p-4">
          <h2 id="move" className="font-semibold">
            {a.nextStep}
          </h2>
          <div className="mt-3 flex flex-wrap gap-3">
            {next.map((to) => (
              <ActionForm
                key={to}
                action={advanceRequestAction}
                submit={a.advance[to] ?? to}
                size="sm"
                variant={to === "CLOSED" ? "secondary" : "primary"}
                className="flex items-end gap-2"
              >
                <input type="hidden" name="requestId" value={r.id} />
                <input type="hidden" name="to" value={to} />
                {to === "CUSTOMER_CONTACTED" && (
                  <Field label={a.note}>
                    {({ id }) => <Input id={id} name="note" placeholder={a.notePlaceholder} />}
                  </Field>
                )}
              </ActionForm>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="hist">
        <h2 id="hist" className="font-semibold">
          {a.history}
        </h2>
        <ol className="mt-2 space-y-1 text-sm text-text-muted">
          {r.history.map((h) => (
            <li key={h.id}>
              {dateTime(h.createdAt, locale)} · {STATUS_LABELS[locale][h.toStatus] ?? h.toStatus}
              {h.note && ` · ${h.note}`}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
