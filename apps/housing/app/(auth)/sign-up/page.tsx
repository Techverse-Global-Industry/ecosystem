import type { Metadata } from "next";
import { AuthShell } from "@techverse/ui";
import { Brand } from "../../../components/brand.tsx";
import { SignUp } from "../../../components/auth/sign-up.tsx";
import { safeNext } from "../../../server/safe-next.ts";
import { googleSignIn } from "../../../server/env.ts";
import { getT } from "../../../i18n/server.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.auth.signUpTitle };
}

/** Used by QR onboarding: an account first, then details for verification (spec §44 C). */
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [{ t }, sp] = await Promise.all([getT(), searchParams]);
  const next = safeNext(sp.next, "/welcome");
  return (
    <AuthShell
      brand={<Brand />}
      title={t.auth.signUpTitle}
      subtitle={t.auth.signUpLead}
      footer={
        <>
          {t.auth.haveAccount}{" "}
          <a
            className="text-accent hover:underline"
            href={`/sign-in?next=${encodeURIComponent(next)}`}
          >
            {t.auth.signInLink}
          </a>
        </>
      }
    >
      <SignUp next={next} google={Boolean(googleSignIn)} />
    </AuthShell>
  );
}
