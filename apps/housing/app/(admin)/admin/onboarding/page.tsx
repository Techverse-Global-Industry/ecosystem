import { getT } from "../../../../i18n/server.ts";
import type { Metadata } from "next";
import { Field, Input, StatusBadge, Textarea, fmt } from "@techverse/ui";
import { listOnboardingQueue } from "@techverse/domain-tenancy";
import { db } from "../../../../server/db.ts";
import { dateTime } from "../../../../server/format.ts";
import { requirePageRole } from "../../../../server/guard.ts";
import { reviewOnboardingAction } from "../../../../server/actions/admin.ts";
import { ActionForm } from "../../../../components/action-form.tsx";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.admin.onboardingTitle };
}

/** QR onboarding submissions waiting for verification (spec §13, §44 C). */
export default async function Onboarding() {
  const actor = await requirePageRole(["HOUSING_ADMIN"], "/admin/onboarding");
  const [queue, { t, locale }] = await Promise.all([listOnboardingQueue(db, actor), getT()]);
  const a = t.admin;
  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">{a.onboardingTitle}</h1>
        <p className="text-sm text-text-muted">{a.onboardingLead}</p>
      </div>
      {queue.length === 0 && (
        <p className="rounded-2xl border border-dashed border-border p-8 text-center text-text-muted">
          {a.nothingWaiting}
        </p>
      )}
      {queue.map((o) => {
        const form = o.formData as { occupation?: string | null; emergencyContact?: string };
        const occupied = o.unit.tenancies.length > 0;
        return (
          <article key={o.id} className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold">{o.tenant.fullName}</h2>
                <p className="text-sm text-text-muted">
                  {o.tenant.phone} · {o.tenant.user.email}
                </p>
                <p className="mt-1 text-sm">
                  {o.unit.property.title} · <strong>{o.unit.name}</strong> ({o.unit.code})
                </p>
              </div>
              <StatusBadge
                status="PENDING_VERIFICATION"
                label={fmt(a.submittedAt, { date: dateTime(o.createdAt, locale) })}
              />
            </div>
            <dl className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-text-subtle">{a.occupation}</dt>
                <dd>{form.occupation || "—"}</dd>
              </div>
              <div>
                <dt className="text-text-subtle">{a.emergency}</dt>
                <dd>{form.emergencyContact}</dd>
              </div>
            </dl>
            {occupied && (
              <p className="mt-3 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">
                {a.unitTaken}
              </p>
            )}
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <ActionForm
                action={reviewOnboardingAction}
                submit={a.verifyLink}
                size="sm"
                className="grid gap-2 rounded-xl bg-surface-2 p-3 sm:grid-cols-2 sm:items-end"
              >
                <input type="hidden" name="onboardingId" value={o.id} />
                <input type="hidden" name="decision" value="approve" />
                <Field label={a.start}>
                  {({ id }) => (
                    <Input
                      id={id}
                      name="startDate"
                      type="date"
                      defaultValue={new Date().toISOString().slice(0, 10)}
                    />
                  )}
                </Field>
                <Field label={a.rent}>
                  {({ id }) => (
                    <Input
                      id={id}
                      name="rentAmount"
                      inputMode="numeric"
                      defaultValue={o.unit.price.toFixed(0)}
                    />
                  )}
                </Field>
                <Field label={a.dueDay}>
                  {({ id }) => <Input id={id} name="dueDay" inputMode="numeric" defaultValue="1" />}
                </Field>
                <Field label={a.nextDue} hint={a.nextDueHint}>
                  {({ id, describedBy }) => (
                    <Input id={id} name="nextDueDate" type="date" aria-describedby={describedBy} />
                  )}
                </Field>
              </ActionForm>
              <ActionForm
                action={reviewOnboardingAction}
                submit={a.reject}
                variant="secondary"
                size="sm"
                className="flex flex-col gap-2 rounded-xl bg-surface-2 p-3"
              >
                <input type="hidden" name="onboardingId" value={o.id} />
                <input type="hidden" name="decision" value="reject" />
                <Field label={a.reasonPerson}>
                  {({ id }) => <Textarea id={id} name="reason" className="min-h-16" />}
                </Field>
              </ActionForm>
            </div>
          </article>
        );
      })}
    </div>
  );
}
