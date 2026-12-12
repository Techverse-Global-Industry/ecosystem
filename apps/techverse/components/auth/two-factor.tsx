"use client";
import { TwoFactorForm } from "@techverse/ui";
import { useT } from "../../i18n/client.ts";
import { authClient, authMessage } from "../../lib/auth-client.ts";

export function TwoFactor({ next }: { next: string }) {
  const t = useT().auth;
  const done = () => window.location.assign(`/continue?next=${encodeURIComponent(next)}`);
  return (
    <TwoFactorForm
      onTotp={async (code) => {
        const { error } = await authClient.twoFactor.verifyTotp({ code });
        if (error)
          return {
            ok: false,
            message: error.status === 401 ? t.badCode : authMessage(error, t),
          };
        done();
        return { ok: true };
      }}
      onBackupCode={async (code) => {
        const { error } = await authClient.twoFactor.verifyBackupCode({ code });
        if (error) return { ok: false, message: t.badBackup };
        done();
        return { ok: true };
      }}
    />
  );
}
