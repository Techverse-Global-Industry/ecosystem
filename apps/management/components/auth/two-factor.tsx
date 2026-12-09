"use client";
import { TwoFactorForm } from "@techverse/ui";
import { authClient, authMessage } from "../../lib/auth-client.ts";

export function TwoFactor({ next }: { next: string }) {
  const done = () => window.location.assign(`/continue?next=${encodeURIComponent(next)}`);
  return (
    <TwoFactorForm
      onTotp={async (code) => {
        const { error } = await authClient.twoFactor.verifyTotp({ code });
        if (error)
          return {
            ok: false,
            message:
              error.status === 401
                ? "That code didn’t work. Check the time on your phone and try again."
                : authMessage(error),
          };
        done();
        return { ok: true };
      }}
      onBackupCode={async (code) => {
        const { error } = await authClient.twoFactor.verifyBackupCode({ code });
        if (error)
          return { ok: false, message: "That backup code isn’t valid or was already used." };
        done();
        return { ok: true };
      }}
    />
  );
}
