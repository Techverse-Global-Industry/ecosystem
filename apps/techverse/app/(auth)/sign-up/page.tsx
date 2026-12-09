import type { Metadata } from "next";
import { AuthShell } from "@techverse/ui";
import { Brand } from "../../../components/brand.tsx";
import { SignUp } from "../../../components/auth/sign-up.tsx";

export const metadata: Metadata = { title: "Create account" };

export default function Page() {
  return (
    <AuthShell
      brand={<Brand />}
      title="Create your account"
      subtitle="Buy learning resources and download them any time."
      footer={
        <>
          Already have an account?{" "}
          <a className="text-accent hover:underline" href="/sign-in">
            Sign in
          </a>
        </>
      }
    >
      <SignUp />
    </AuthShell>
  );
}
