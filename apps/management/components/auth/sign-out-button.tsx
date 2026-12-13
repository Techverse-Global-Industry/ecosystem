"use client";
import { LogOut } from "lucide-react";
import { Button } from "@techverse/ui";
import { useT } from "../../i18n/client.ts";
import { authClient } from "../../lib/auth-client.ts";

export function SignOutButton() {
  const t = useT().auth;
  return (
    <Button
      variant="secondary"
      size="sm"
      icon={<LogOut className="size-4" />}
      onClick={async () => {
        await authClient.signOut();
        window.location.assign("/sign-in");
      }}
    >
      {t.signOut}
    </Button>
  );
}
