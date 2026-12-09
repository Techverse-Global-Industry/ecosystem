import type { Metadata } from "next";
import { AuthShell } from "@techverse/ui";
import { Brand } from "../../../components/brand.tsx";
import { SignUp } from "../../../components/auth/sign-up.tsx";
import { safeNext } from "../../../server/safe-next.ts";

export const metadata: Metadata = { title: "Create account" };

/** Used by QR onboarding: an account first, then details for verification (spec §44 C). */
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next, "/welcome");
  return (
    <AuthShell
      brand={<Brand />}
      title="Create your account"
      subtitle="For tenants moving into a TG Housing property."
      footer={
        <>
          Already have an account?{" "}
          <a
            className="text-accent hover:underline"
            href={`/sign-in?next=${encodeURIComponent(next)}`}
          >
            Sign in
          </a>
        </>
      }
    >
      <SignUp next={next} />
    </AuthShell>
  );
}
