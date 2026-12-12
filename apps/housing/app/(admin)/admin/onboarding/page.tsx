import type { Metadata } from "next";
import { Field, Input, StatusBadge, Textarea } from "@techverse/ui";
import { listOnboardingQueue } from "@techverse/domain-tenancy";
import { db } from "../../../../server/db.ts";
import { dateTime } from "../../../../server/format.ts";
import { requirePageRole } from "../../../../server/guard.ts";
import { reviewOnboardingAction } from "../../../../server/actions/admin.ts";
import { ActionForm } from "../../../../components/action-form.tsx";

export const metadata: Metadata = { title: "Onboarding" };

/** QR onboarding submissions waiting for verification (spec §13, §44 C). */
export default async function Onboarding() {
  const actor = await requirePageRole(["HOUSING_ADMIN"], "/admin/onboarding");
  const queue = await listOnboardingQueue(db, actor);
  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Onboarding to verify</h1>
        <p className="text-sm text-text-muted">
          Check the person’s identity and details before linking them to the unit. Approving creates
          the tenancy and opens their dashboard.
        </p>
      </div>
      {queue.length === 0 && (
        <p className="rounded-2xl border border-dashed border-border p-8 text-center text-text-muted">
          Nothing waiting.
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
                label={`Submitted ${dateTime(o.createdAt)}`}
              />
            </div>
            <dl className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-text-subtle">Occupation</dt>
                <dd>{form.occupation || "—"}</dd>
              </div>
              <div>
                <dt className="text-text-subtle">Emergency contact</dt>
                <dd>{form.emergencyContact}</dd>
              </div>
            </dl>
            {occupied && (
              <p className="mt-3 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">
                This unit already has an active tenancy.
              </p>
            )}
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <ActionForm
                action={reviewOnboardingAction}
                submit="Verify & link tenancy"
                size="sm"
                className="grid gap-2 rounded-xl bg-surface-2 p-3 sm:grid-cols-2 sm:items-end"
              >
                <input type="hidden" name="onboardingId" value={o.id} />
                <input type="hidden" name="decision" value="approve" />
                <Field label="Start">
                  {({ id }) => (
                    <Input
                      id={id}
                      name="startDate"
                      type="date"
                      defaultValue={new Date().toISOString().slice(0, 10)}
                    />
                  )}
                </Field>
                <Field label="Rent (F)">
                  {({ id }) => (
                    <Input
                      id={id}
                      name="rentAmount"
                      inputMode="numeric"
                      defaultValue={o.unit.price.toFixed(0)}
                    />
                  )}
                </Field>
                <Field label="Due day">
                  {({ id }) => <Input id={id} name="dueDay" inputMode="numeric" defaultValue="1" />}
                </Field>
                <Field
                  label="Next rent due"
                  hint="Existing tenants only. Leave blank for new ones."
                >
                  {({ id, describedBy }) => (
                    <Input id={id} name="nextDueDate" type="date" aria-describedby={describedBy} />
                  )}
                </Field>
              </ActionForm>
              <ActionForm
                action={reviewOnboardingAction}
                submit="Reject"
                variant="secondary"
                size="sm"
                className="flex flex-col gap-2 rounded-xl bg-surface-2 p-3"
              >
                <input type="hidden" name="onboardingId" value={o.id} />
                <input type="hidden" name="decision" value="reject" />
                <Field label="Reason (shown to the person)">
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
