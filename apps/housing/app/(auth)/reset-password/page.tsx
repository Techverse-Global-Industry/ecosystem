import type { Metadata } from "next";
import { AuthShell, ErrorState } from "@techverse/ui";
import { Brand } from "../../../components/brand.tsx";
import { ResetPassword } from "../../../components/auth/password.tsx";
import { getT } from "../../../i18n/server.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.auth.resetTitle };
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const [sp, { t }] = await Promise.all([searchParams, getT()]);
  return (
    <AuthShell brand={<Brand />} title={t.auth.resetTitle} subtitle={t.auth.resetLead}>
      {sp.token && !sp.error ? (
        <ResetPassword token={sp.token} />
      ) : (
        <ErrorState
          title={t.auth.badLinkTitle}
          description={t.auth.badLinkBody}
          action={
            <a className="text-sm text-accent hover:underline" href="/forgot-password">
              {t.auth.requestNew}
            </a>
          }
        />
      )}
    </AuthShell>
  );
}
