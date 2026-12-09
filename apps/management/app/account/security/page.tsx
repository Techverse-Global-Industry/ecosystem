import type { Metadata } from "next";
import { AuthShell, Badge } from "@techverse/ui";
import { ShieldCheck } from "lucide-react";
import { Brand } from "../../../components/brand.tsx";
import { EnableTwoFactorPanel } from "../../../components/auth/enable-two-factor.tsx";
import { SignOutButton } from "../../../components/auth/sign-out-button.tsx";
import { requireSignedIn } from "../../../server/guard.ts";

export const metadata: Metadata = { title: "Security" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ required?: string }>;
}) {
  const actor = await requireSignedIn("/account/security");
  const sp = await searchParams;
  return (
    <AuthShell
      brand={<Brand />}
      title="Two-factor authentication"
      subtitle={`Signed in as ${actor.label}`}
      footer={<SignOutButton />}
    >
      {actor.twoFactorVerified ? (
        <div className="flex flex-col items-start gap-3">
          <Badge tone="success" icon={<ShieldCheck className="size-3.5" />}>
            On
          </Badge>
          <p className="text-sm text-text-muted">
            Your account asks for a code from your authenticator app every time you sign in.
          </p>
          <a href="/continue" className="text-sm text-accent hover:underline">
            Continue
          </a>
        </div>
      ) : (
        <EnableTwoFactorPanel required={sp.required === "1"} next="/continue" />
      )}
    </AuthShell>
  );
}
