import type { Metadata } from "next";
import { AuthShell } from "@techverse/ui";
import { Brand } from "../../../components/brand.tsx";
import { ForgotPassword } from "../../../components/auth/password.tsx";

export const metadata: Metadata = { title: "Reset password" };

export default function Page() {
  return (
    <AuthShell
      brand={<Brand />}
      title="Reset your password"
      subtitle="We’ll send a link to your email."
      footer={
        <a className="text-accent hover:underline" href="/sign-in">
          Back to sign in
        </a>
      }
    >
      <ForgotPassword />
    </AuthShell>
  );
}
