import type { Metadata } from "next";
import { Field, Input, Textarea } from "@techverse/ui";
import { listAgents } from "@techverse/domain-property";
import { db } from "../../../../server/db.ts";
import { ago } from "../../../../server/format.ts";
import { requirePageRole } from "../../../../server/guard.ts";
import { saveAgentAction } from "../../../../server/actions/admin.ts";
import { ActionForm } from "../../../../components/action-form.tsx";

export const metadata: Metadata = { title: "Agents" };

type A = Awaited<ReturnType<typeof listAgents>>[number];
function AgentFields({ a }: { a?: A }) {
  return (
    <>
      {a && <input type="hidden" name="id" value={a.id} />}
      <Field label="Name" required>
        {({ id }) => <Input id={id} name="name" defaultValue={a?.name} />}
      </Field>
      <Field label="Phone" required>
        {({ id }) => <Input id={id} name="phone" type="tel" defaultValue={a?.phone} />}
      </Field>
      <Field label="WhatsApp">
        {({ id }) => <Input id={id} name="whatsapp" defaultValue={a?.whatsapp ?? ""} />}
      </Field>
      <Field label="Email">
        {({ id }) => <Input id={id} name="email" type="email" defaultValue={a?.email ?? ""} />}
      </Field>
      <Field label="Commission terms">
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
        Active
      </label>
      <Field label="Internal notes" className="sm:col-span-2">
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
  const agents = await listAgents(db, actor);
  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold">Agents</h1>
        <p className="text-sm text-text-muted">
          Internal only. Agent details and notes never appear on public pages.
        </p>
      </div>
      <ul className="space-y-3">
        {agents.map((a) => (
          <li key={a.id}>
            <details className="rounded-2xl border border-border bg-surface">
              <summary className="flex min-h-14 cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-4 py-3">
                <span>
                  <span className="font-semibold">{a.name}</span>{" "}
                  <span className="font-mono text-xs text-text-subtle">{a.code}</span>
                  {!a.isActive && <span className="ml-2 text-xs text-text-muted">(inactive)</span>}
                  <span className="block text-sm text-text-muted">
                    {a.phone} · {a.properties.length} listing{a.properties.length === 1 ? "" : "s"}
                  </span>
                </span>
                <span className="text-xs text-text-muted">
                  {a.properties
                    .map((p) => `${p.property.title}: checked ${ago(p.property.lastCheckedAt)}`)
                    .join(" · ")}
                </span>
              </summary>
              <ActionForm
                action={saveAgentAction}
                submit="Save agent"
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
          Add an agent
        </h2>
        <ActionForm
          action={saveAgentAction}
          submit="Add agent"
          size="sm"
          className="grid gap-3 sm:grid-cols-2"
        >
          <AgentFields />
        </ActionForm>
      </section>
    </div>
  );
}
