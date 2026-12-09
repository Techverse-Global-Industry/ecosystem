"use client";
import { SignUpForm } from "@techverse/ui";
import { authClient, authMessage } from "../../lib/auth-client.ts";

export function SignUp() {
  return (
    <SignUpForm
      terms={
        <p className="text-xs text-text-muted">
          Resources are for learning and reference. Don’t submit them as your own work.
        </p>
      }
      onSubmit={async (name, email, password) => {
        const { error } = await authClient.signUp.email({ name, email, password });
        if (error)
          return {
            ok: false,
            message:
              error.status === 422 || error.code === "USER_ALREADY_EXISTS"
                ? "An account with this email already exists. Try signing in."
                : authMessage(error),
          };
        window.location.assign("/account");
        return { ok: true };
      }}
    />
  );
}
