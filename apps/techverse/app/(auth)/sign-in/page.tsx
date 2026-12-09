import type { Metadata } from "next";
import { AuthShell } from "@techverse/ui";
import { Brand } from "../../../components/brand.tsx";
import { SignIn } from "../../../components/auth/sign-in.tsx";
import { safeNext } from "../../../server/safe-next.ts";

export const metadata: Metadata = { title: "Sign in" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reset?: string }>;
}) {
  const sp = await searchParams;
  return (
    <AuthShell
      brand={<Brand />}
      title="Sign in"
      subtitle={
        sp.reset
          ? "Password updated. Sign in with your new password."
          : "Welcome back to TechVerse Global."
      }
      footer={
        <>
          New here?{" "}
          <a className="text-accent hover:underline" href="/sign-up">
            Create an account
          </a>
        </>
      }
    >
      <SignIn next={safeNext(sp.next)} />
    </AuthShell>
  );
}
