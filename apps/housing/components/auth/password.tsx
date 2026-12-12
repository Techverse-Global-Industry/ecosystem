"use client";
import { ForgotPasswordForm, ResetPasswordForm } from "@techverse/ui";
import { useT } from "../../i18n/client.ts";
import { authClient, authMessage } from "../../lib/auth-client.ts";

export function ForgotPassword() {
  const t = useT().auth;
  return (
    <ForgotPasswordForm
      onSubmit={async (email) => {
        const { error } = await authClient.requestPasswordReset({
          email,
          redirectTo: "/reset-password",
        });
        // Same answer whether or not the email exists.
        if (error && error.status === 429) return { ok: false, message: authMessage(error, t) };
        return { ok: true };
      }}
    />
  );
}

export function ResetPassword({ token }: { token: string }) {
  const t = useT().auth;
  return (
    <ResetPasswordForm
      onSubmit={async (newPassword) => {
        const { error } = await authClient.resetPassword({ newPassword, token });
        if (error)
          return {
            ok: false,
            message: t.linkExpired,
          };
        window.location.assign("/sign-in?reset=1");
        return { ok: true };
      }}
    />
  );
}
