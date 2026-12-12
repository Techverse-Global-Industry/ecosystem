import { getT } from "../../../../i18n/server.ts";
import type { Metadata } from "next";
import { Home, ShieldCheck } from "lucide-react";
import { AuthShell, ButtonLink, ErrorState, Field, Input, Textarea, fmt } from "@techverse/ui";
import { resolveQr } from "@techverse/domain-tenancy";
import { currentActor } from "../../../../server/auth.ts";
import { db } from "../../../../server/db.ts";
import { submitOnboardingAction } from "../../../../server/actions/public.ts";
import { ActionForm } from "../../../../components/action-form.tsx";
import { Brand } from "../../../../components/brand.tsx";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.onboard.title, robots: { index: false } };
}

/** Where a unit's QR code lands (spec §13). Identifies the unit; verification still required. */
export default async function Onboard({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [unit, actor, { t }] = await Promise.all([resolveQr(db, token), currentActor(), getT()]);
  const m = t.onboard;
  if (!unit)
    return (
      <AuthShell brand={<Brand />} title={m.invalidTitle}>
        <ErrorState title={m.invalidHeading} description={m.invalidBody} />
      </AuthShell>
    );
  const me =
    actor.kind === "user"
      ? await db.user.findUnique({
          where: { id: actor.userId },
          select: {
            displayName: true,
            phone: true,
            tenant: { select: { fullName: true, phone: true, emergencyContact: true } },
          },
        })
      : null;
  const here = `/onboard/${token}`;
  return (
    <AuthShell
      brand={<Brand />}
      title={fmt(m.welcomeTo, { unit: unit.unitName })}
      subtitle={
        <span className="flex items-center gap-1.5">
          <Home className="size-4" /> {unit.propertyTitle} · {unit.area}, {unit.city}
        </span>
      }
    >
      {!me ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-text-muted">{m.intro}</p>
          <ButtonLink href={`/sign-up?next=${encodeURIComponent(here)}`}>{m.create}</ButtonLink>
          <ButtonLink href={`/sign-in?next=${encodeURIComponent(here)}`} variant="secondary">
            {m.haveAccount}
          </ButtonLink>
        </div>
      ) : (
        <ActionForm action={submitOnboardingAction} submit={m.submit}>
          <input type="hidden" name="token" value={token} />
          <Field label={m.fullName} required>
            {({ id }) => (
              <Input
                id={id}
                name="fullName"
                autoComplete="name"
                defaultValue={me.tenant?.fullName ?? me.displayName}
              />
            )}
          </Field>
          <Field label={m.phone} required>
            {({ id }) => (
              <Input
                id={id}
                name="phone"
                type="tel"
                autoComplete="tel"
                defaultValue={me.tenant?.phone ?? me.phone ?? ""}
                placeholder="+229 01 …"
              />
            )}
          </Field>
          <Field label={m.occupation}>{({ id }) => <Input id={id} name="occupation" />}</Field>
          <Field label={m.emergency} required hint={m.emergencyHint}>
            {({ id, describedBy }) => (
              <Textarea
                id={id}
                name="emergencyContact"
                aria-describedby={describedBy}
                defaultValue={me.tenant?.emergencyContact ?? ""}
                className="min-h-20"
              />
            )}
          </Field>
          <label className="flex min-h-11 items-start gap-3 text-sm">
            <input
              type="checkbox"
              name="consent"
              className="mt-0.5 size-5 accent-[var(--tv-accent)]"
            />{" "}
            {m.consent}
          </label>
          <p className="flex gap-2 text-xs text-text-muted">
            <ShieldCheck className="mt-px size-4 shrink-0" /> {m.notLinked}
          </p>
        </ActionForm>
      )}
    </AuthShell>
  );
}
