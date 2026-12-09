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
          : "Two-factor authentication is required for every admin."
      }
      footer={<>Access is limited to TG Management admins. Every action is logged.</>}
    >
      <SignIn next={safeNext(sp.next)} />
    </AuthShell>
  );
}
