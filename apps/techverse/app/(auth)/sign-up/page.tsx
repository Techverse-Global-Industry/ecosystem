import type { Metadata } from "next";
import { AuthShell } from "@techverse/ui";
import { Brand } from "../../../components/brand.tsx";
import { SignUp } from "../../../components/auth/sign-up.tsx";
import { googleSignIn } from "../../../server/env.ts";
import { getT } from "../../../i18n/server.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.auth.signUpTitle };
}

export default async function Page() {
  const { t } = await getT();
  return (
    <AuthShell
      brand={<Brand />}
      title={t.auth.signUpTitle}
      subtitle={t.auth.signUpLead}
      footer={
        <>
          {t.auth.haveAccount}{" "}
          <a className="text-accent hover:underline" href="/sign-in">
            {t.auth.signInLink}
          </a>
        </>
      }
    >
      <SignUp google={Boolean(googleSignIn)} />
    </AuthShell>
  );
}
