"use client";
import QRCode from "qrcode";
import { EnableTwoFactor } from "@techverse/ui";
import { authClient, authMessage } from "../../lib/auth-client.ts";

export function EnableTwoFactorPanel({ required, next }: { required: boolean; next: string }) {
  return (
    <EnableTwoFactor
      required={required}
      onStart={async (password) => {
        const { data, error } = await authClient.twoFactor.enable({ password });
        if (error || !data)
          return {
            ok: false,
            message:
              error?.status === 400 || error?.status === 401
                ? "Password is incorrect."
                : authMessage(error),
          };
        if (!("totpURI" in data))
          return {
            ok: false,
            message: "Authenticator setup isn’t available. Contact a TechVerse admin.",
          };
        const qrDataUrl = await QRCode.toDataURL(data.totpURI, { margin: 1, width: 352 });
        return {
          ok: true,
          data: { totpURI: data.totpURI, backupCodes: data.backupCodes, qrDataUrl },
        };
      }}
      onConfirm={async (code) => {
        const { error } = await authClient.twoFactor.verifyTotp({ code });
        if (error)
          return {
            ok: false,
            message: "That code didn’t work. Check the time on your phone and try again.",
          };
        window.location.assign(next);
        return { ok: true };
      }}
    />
  );
}
