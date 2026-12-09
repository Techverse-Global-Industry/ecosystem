import type { Metadata } from "next";
import { Home, ShieldCheck } from "lucide-react";
import { AuthShell, ButtonLink, ErrorState, Field, Input, Textarea } from "@techverse/ui";
import { resolveQr } from "@techverse/domain-tenancy";
import { currentActor } from "../../../../server/auth.ts";
import { db } from "../../../../server/db.ts";
import { submitOnboardingAction } from "../../../../server/actions/public.ts";
import { ActionForm } from "../../../../components/action-form.tsx";
import { Brand } from "../../../../components/brand.tsx";

export const metadata: Metadata = { title: "Set up your tenant account", robots: { index: false } };

/** Where a unit's QR code lands (spec §13). Identifies the unit; verification still required. */
export default async function Onboard({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [unit, actor] = await Promise.all([resolveQr(db, token), currentActor()]);
  if (!unit)
    return (
      <AuthShell brand={<Brand />} title="This QR code isn’t valid">
        <ErrorState
          title="Ask TG Housing for a new code"
          description="The code may have been replaced. Your landlord contact can give you the current one."
        />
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
      title={`Welcome to ${unit.unitName}`}
      subtitle={
        <span className="flex items-center gap-1.5">
          <Home className="size-4" /> {unit.propertyTitle} · {unit.area}, {unit.city}
        </span>
      }
    >
      {!me ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-text-muted">
            Create your TG Housing account, then share your details. TG Housing verifies them before
            your tenant dashboard opens.
          </p>
          <ButtonLink href={`/sign-up?next=${encodeURIComponent(here)}`}>
            Create my account
          </ButtonLink>
          <ButtonLink href={`/sign-in?next=${encodeURIComponent(here)}`} variant="secondary">
            I already have an account
          </ButtonLink>
        </div>
      ) : (
        <ActionForm action={submitOnboardingAction} submit="Send my details for verification">
          <input type="hidden" name="token" value={token} />
          <Field label="Full name" required>
            {({ id }) => (
              <Input
                id={id}
                name="fullName"
                autoComplete="name"
                defaultValue={me.tenant?.fullName ?? me.displayName}
              />
            )}
          </Field>
          <Field label="Phone" required>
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
          <Field label="Occupation">{({ id }) => <Input id={id} name="occupation" />}</Field>
          <Field label="Emergency contact" required hint="Name and phone number">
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
            I confirm these details are correct and agree that TG Housing uses them to manage my
            tenancy.
          </label>
          <p className="flex gap-2 text-xs text-text-muted">
            <ShieldCheck className="mt-px size-4 shrink-0" /> Nothing is linked to the unit until TG
            Housing verifies you.
          </p>
        </ActionForm>
      )}
    </AuthShell>
  );
}
