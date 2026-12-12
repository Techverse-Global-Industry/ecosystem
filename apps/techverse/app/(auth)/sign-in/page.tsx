import type { Metadata } from "next";
import { AuthShell } from "@techverse/ui";
import { Brand } from "../../../components/brand.tsx";
import { SignIn } from "../../../components/auth/sign-in.tsx";
import { safeNext } from "../../../server/safe-next.ts";
import { getT } from "../../../i18n/server.ts";
import { googleSignIn } from "../../../server/env.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.auth.signInTitle };
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reset?: string; error?: string }>;
}) {
  const [sp, { t }] = await Promise.all([searchParams, getT()]);
  return (
    <AuthShell
      brand={<Brand />}
      title={t.auth.signInTitle}
      subtitle={
        sp.error === "google"
          ? t.auth.googleFailed
          : sp.reset
            ? t.auth.passwordUpdated
            : t.auth.signInWelcome
      }
      footer={
        <>
          {t.auth.newHere}{" "}
          <a className="text-accent hover:underline" href="/sign-up">
            {t.auth.createAccountLink}
          </a>
        </>
      }
    >
      <SignIn next={safeNext(sp.next)} google={Boolean(googleSignIn)} />
    </AuthShell>
  );
}
