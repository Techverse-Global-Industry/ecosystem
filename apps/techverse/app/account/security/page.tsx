import type { Metadata } from "next";
import { AuthShell, Badge, fmt } from "@techverse/ui";
import { ShieldCheck } from "lucide-react";
import { Brand } from "../../../components/brand.tsx";
import { EnableTwoFactorPanel } from "../../../components/auth/enable-two-factor.tsx";
import { SignOutButton } from "../../../components/auth/sign-out-button.tsx";
import { requireSignedIn } from "../../../server/guard.ts";
import { getT } from "../../../i18n/server.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.auth.securityTitle };
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ required?: string }>;
}) {
  const actor = await requireSignedIn("/account/security");
  const [sp, { t }] = await Promise.all([searchParams, getT()]);
  return (
    <AuthShell
      brand={<Brand />}
      title={t.auth.securityTitle}
      subtitle={fmt(t.auth.signedInAs, { name: actor.label })}
      footer={<SignOutButton />}
    >
      {actor.twoFactorVerified ? (
        <div className="flex flex-col items-start gap-3">
          <Badge tone="success" icon={<ShieldCheck className="size-3.5" />}>
            {t.auth.on}
          </Badge>
          <p className="text-sm text-text-muted">{t.auth.onBody}</p>
          <a href="/continue" className="text-sm text-accent hover:underline">
            {t.auth.continue}
          </a>
        </div>
      ) : (
        <EnableTwoFactorPanel required={sp.required === "1"} next="/continue" />
      )}
    </AuthShell>
  );
}
