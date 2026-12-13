import type { Metadata } from "next";
import { AuthShell } from "@techverse/ui";
import { Brand } from "../../../components/brand.tsx";
import { ForgotPassword } from "../../../components/auth/password.tsx";
import { getT } from "../../../i18n/server.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.auth.forgotTitle };
}

export default async function Page() {
  const { t } = await getT();
  return (
    <AuthShell
      brand={<Brand />}
      title={t.auth.forgotTitle}
      subtitle={t.auth.forgotLead}
      footer={
        <a className="text-accent hover:underline" href="/sign-in">
          {t.auth.backToSignIn}
        </a>
      }
    >
      <ForgotPassword />
    </AuthShell>
  );
}
