import type { Metadata } from "next";
import { AuthShell } from "@techverse/ui";
import { Brand } from "../../../components/brand.tsx";
import { TwoFactor } from "../../../components/auth/two-factor.tsx";
import { safeNext } from "../../../server/safe-next.ts";
import { getT } from "../../../i18n/server.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.auth.securityTitle };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [sp, { t }] = await Promise.all([searchParams, getT()]);
  return (
    <AuthShell brand={<Brand />} title={t.auth.twoFactorTitle} subtitle={t.auth.twoFactorLead}>
      <TwoFactor next={safeNext(sp.next)} />
    </AuthShell>
  );
}
