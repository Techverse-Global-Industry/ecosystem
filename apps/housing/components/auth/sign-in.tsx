"use client";
import { SignInForm } from "@techverse/ui";
import { authClient, authMessage } from "../../lib/auth-client.ts";

export function SignIn({ next }: { next: string }) {
  return (
    <SignInForm
      forgotHref="/forgot-password"
      onSubmit={async (email, password) => {
        const { data, error } = await authClient.signIn.email({ email, password });
        if (error) return { ok: false, message: authMessage(error) };
        if ((data as { twoFactorRedirect?: boolean } | null)?.twoFactorRedirect) {
          window.location.assign(`/two-factor?next=${encodeURIComponent(next)}`);
          return { ok: true };
        }
        window.location.assign(`/continue?next=${encodeURIComponent(next)}`);
        return { ok: true };
      }}
    />
  );
}
