import type { Metadata } from "next";
import { AuthShell } from "@techverse/ui";
import { Brand } from "../../components/brand.tsx";
import { SignOutButton } from "../../components/auth/sign-out-button.tsx";
import { requireSignedIn } from "../../server/guard.ts";

export const metadata: Metadata = { title: "Welcome" };

/** Signed in, no role yet: a tenant mid-onboarding waits for verification (spec §13). */
export default async function Page() {
  const actor = await requireSignedIn("/welcome");
  return (
    <AuthShell
      brand={<Brand />}
      title={`Welcome, ${actor.label}`}
      subtitle="Your account isn’t linked to a tenancy yet. Once TG Housing verifies your details, your tenant dashboard opens here."
      footer={<SignOutButton />}
    >
      <p className="text-sm text-text-muted">The QR onboarding form arrives in Checkpoint 5.</p>
    </AuthShell>
  );
}
