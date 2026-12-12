import type { Metadata } from "next";
import { AuthShell } from "@techverse/ui";
import { Brand } from "../../../components/brand.tsx";
import { SignOutButton } from "../../../components/auth/sign-out-button.tsx";
import { getT } from "../../../i18n/server.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.auth.noAccessTitle };
}

export default async function Page() {
  const { t } = await getT();
  return (
    <AuthShell brand={<Brand />} title={t.auth.noAccessTitle} subtitle={t.auth.noAccessLead}>
      <div className="flex gap-2">
        <a
          href="/continue"
          className="inline-flex h-9 items-center rounded-md border border-border px-3 text-sm hover:border-border-strong"
        >
          {t.auth.myArea}
        </a>
        <SignOutButton />
      </div>
    </AuthShell>
  );
}
