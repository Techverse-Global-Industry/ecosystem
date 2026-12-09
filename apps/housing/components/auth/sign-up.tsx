"use client";
import { SignUpForm } from "@techverse/ui";
import { authClient, authMessage } from "../../lib/auth-client.ts";

export function SignUp({ next }: { next: string }) {
  return (
    <SignUpForm
      onSubmit={async (name, email, password) => {
        const { error } = await authClient.signUp.email({ name, email, password });
        if (error)
          return {
            ok: false,
            message:
              error.code === "USER_ALREADY_EXISTS" || error.status === 422
                ? "An account with this email already exists. Sign in instead."
                : authMessage(error),
          };
        window.location.assign(next);
        return { ok: true };
      }}
    />
  );
}
