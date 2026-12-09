import type { Metadata } from "next";
import { AuthShell } from "@techverse/ui";
import { Brand } from "../../../components/brand.tsx";
import { SignOutButton } from "../../../components/auth/sign-out-button.tsx";

export const metadata: Metadata = { title: "No access" };

export default function Page() {
  return (
    <AuthShell
      brand={<Brand />}
      title="You don’t have access to this page"
      subtitle="Your account is signed in, but it doesn’t have the role this page needs. If you think that’s wrong, contact a TechVerse admin."
    >
      <div className="flex gap-2">
        <a
          href="/continue"
          className="inline-flex h-9 items-center rounded-md border border-border px-3 text-sm hover:border-border-strong"
        >
          Go to my area
        </a>
        <SignOutButton />
      </div>
    </AuthShell>
  );
}
