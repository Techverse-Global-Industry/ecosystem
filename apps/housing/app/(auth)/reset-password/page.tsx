import type { Metadata } from "next";
import { AuthShell, ErrorState } from "@techverse/ui";
import { Brand } from "../../../components/brand.tsx";
import { ResetPassword } from "../../../components/auth/password.tsx";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const sp = await searchParams;
  return (
    <AuthShell
      brand={<Brand />}
      title="Choose a new password"
      subtitle="This signs you out on every other device."
    >
      {sp.token && !sp.error ? (
        <ResetPassword token={sp.token} />
      ) : (
        <ErrorState
          title="This link isn’t valid"
          description="It may have expired. Request a new reset link."
          action={
            <a className="text-sm text-accent hover:underline" href="/forgot-password">
              Request a new link
            </a>
          }
        />
      )}
    </AuthShell>
  );
}
