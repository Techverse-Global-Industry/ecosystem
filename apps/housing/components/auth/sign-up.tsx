"use client";
import { GoogleButton, SignUpForm } from "@techverse/ui";
import { useT } from "../../i18n/client.ts";
import { authClient, authMessage } from "../../lib/auth-client.ts";

export function SignUp({ next, google }: { next: string; google?: boolean }) {
  const t = useT().auth;
  return (
    <>
      {google && (
        <GoogleButton
          label={"Sign up with Google"}
          onClick={() =>
            authClient.signIn.social({
              provider: "google",
              callbackURL: next,
              errorCallbackURL: "/sign-in?error=google",
            })
          }
        />
      )}
      <SignUpForm
        onSubmit={async (name, email, password) => {
          const { error } = await authClient.signUp.email({ name, email, password });
          if (error)
            return {
              ok: false,
              message:
                error.code === "USER_ALREADY_EXISTS" || error.status === 422
                  ? t.exists
                  : authMessage(error, t),
            };
          window.location.assign(next);
          return { ok: true };
        }}
      />
    </>
  );
}
