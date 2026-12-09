import type { Metadata } from "next";
import { AuthShell } from "@techverse/ui";
import { Brand } from "../../../components/brand.tsx";
import { TwoFactor } from "../../../components/auth/two-factor.tsx";
import { safeNext } from "../../../server/safe-next.ts";

export const metadata: Metadata = { title: "Two-factor authentication" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  return (
    <AuthShell
      brand={<Brand />}
      title="Enter your code"
      subtitle="Open your authenticator app and enter the 6-digit code."
    >
      <TwoFactor next={safeNext(sp.next)} />
    </AuthShell>
  );
}
