import { getT } from "../../../../i18n/server.ts";
import type { Metadata } from "next";
import { Field, Input, Textarea, fmt } from "@techverse/ui";
import { listAgents } from "@techverse/domain-property";
import { db } from "../../../../server/db.ts";
import { ago } from "../../../../server/format.ts";
import { requirePageRole } from "../../../../server/guard.ts";
import { saveAgentAction } from "../../../../server/actions/admin.ts";
import { ActionForm } from "../../../../components/action-form.tsx";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.admin.agents };
}

type A = Awaited<ReturnType<typeof listAgents>>[number];
async function AgentFields({ a }: { a?: A }) {
  const m = (await getT()).t.admin;
  return (
    <>
      {a && <input type="hidden" name="id" value={a.id} />}
      <Field label={m.name} required>
        {({ id }) => <Input id={id} name="name" defaultValue={a?.name} />}
      </Field>
      <Field label={m.phone} required>
        {({ id }) => <Input id={id} name="phone" type="tel" defaultValue={a?.phone} />}
      </Field>
      <Field label={m.whatsapp}>
        {({ id }) => <Input id={id} name="whatsapp" defaultValue={a?.whatsapp ?? ""} />}
      </Field>
      <Field label={m.email}>
        {({ id }) => <Input id={id} name="email" type="email" defaultValue={a?.email ?? ""} />}
      </Field>
      <Field label={m.commission}>
        {({ id }) => (
          <Input id={id} name="commissionTerms" defaultValue={a?.commissionTerms ?? ""} />
        )}
      </Field>
      <label className="flex min-h-11 items-center gap-3 self-end text-sm">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={a?.isActive ?? true}
          className="size-5 accent-[var(--tv-accent)]"
        />{" "}
        {m.active}
      </label>
      <Field label={m.internalNotes} className="sm:col-span-2">
        {({ id }) => (
          <Textarea id={id} name="notes" className="min-h-20" defaultValue={a?.notes ?? ""} />
        )}
      </Field>
    </>
  );
}

/** Internal agent registry (spec §8). Never shown publicly. */
export default async function Agents() {
  const actor = await requirePageRole(["HOUSING_ADMIN"], "/admin/agents");
  const [agents, { t }] = await Promise.all([listAgents(db, actor), getT()]);
  const m = t.admin;
  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold">{m.agents}</h1>
        <p className="text-sm text-text-muted">{m.agentsLead}</p>
      </div>
      <ul className="space-y-3">
        {agents.map((a) => (
          <li key={a.id}>
            <details className="rounded-2xl border border-border bg-surface">
              <summary className="flex min-h-14 cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-4 py-3">
                <span>
                  <span className="font-semibold">{a.name}</span>{" "}
                  <span className="font-mono text-xs text-text-subtle">{a.code}</span>
                  {!a.isActive && (
                    <span className="ml-2 text-xs text-text-muted">{m.inactive}</span>
                  )}
                  <span className="block text-sm text-text-muted">
                    {a.phone} ·{" "}
                    {a.properties.length === 1
                      ? m.oneListing
                      : fmt(m.nListings, { n: a.properties.length })}
                  </span>
                </span>
                <span className="text-xs text-text-muted">
                  {a.properties
                    .map((p) =>
                      fmt(m.checkedLine, {
                        title: p.property.title,
                        when: ago(p.property.lastCheckedAt, m),
                      }),
                    )
                    .join(" · ")}
                </span>
              </summary>
              <ActionForm
                action={saveAgentAction}
                submit={m.saveAgent}
                size="sm"
                className="grid gap-3 border-t border-border p-4 sm:grid-cols-2"
              >
                <AgentFields a={a} />
              </ActionForm>
            </details>
          </li>
        ))}
      </ul>
      <section className="rounded-2xl border border-border bg-surface p-4" aria-labelledby="new">
        <h2 id="new" className="mb-3 font-semibold">
          {m.addAgentTitle}
        </h2>
        <ActionForm
          action={saveAgentAction}
          submit={m.addAgent}
          size="sm"
          className="grid gap-3 sm:grid-cols-2"
        >
          <AgentFields />
        </ActionForm>
      </section>
    </div>
  );
}
