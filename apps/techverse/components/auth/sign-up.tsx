"use client";
import { GoogleButton, SignUpForm } from "@techverse/ui";
import { useT } from "../../i18n/client.ts";
import { authClient, authMessage } from "../../lib/auth-client.ts";

export function SignUp({ google }: { google?: boolean }) {
  const t = useT().auth;
  return (
    <>
      {google && (
        <GoogleButton
          label={"Sign up with Google"}
          onClick={() =>
            authClient.signIn.social({
              provider: "google",
              callbackURL: "/account",
              errorCallbackURL: "/sign-in?error=google",
            })
          }
        />
      )}
      <SignUpForm
        terms={<p className="text-xs text-text-muted">{t.terms}</p>}
        onSubmit={async (name, email, password) => {
          const { error } = await authClient.signUp.email({ name, email, password });
          if (error)
            return {
              ok: false,
              message:
                error.status === 422 || error.code === "USER_ALREADY_EXISTS"
                  ? t.exists
                  : authMessage(error, t),
            };
          window.location.assign("/account");
          return { ok: true };
        }}
      />
    </>
  );
}
