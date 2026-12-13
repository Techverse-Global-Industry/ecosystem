"use client";
import { SignInForm } from "@techverse/ui";
import { useT } from "../../i18n/client.ts";
import { authClient, authMessage } from "../../lib/auth-client.ts";

export function SignIn({ next }: { next: string }) {
  const t = useT().auth;
  return (
    <SignInForm
      forgotHref="/forgot-password"
      onSubmit={async (email, password) => {
        const { data, error } = await authClient.signIn.email({ email, password });
        if (error) return { ok: false, message: authMessage(error, t) };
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
