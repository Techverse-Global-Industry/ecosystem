"use client";
import { LogOut } from "lucide-react";
import { Button } from "@techverse/ui";
import { authClient } from "../../lib/auth-client.ts";

export function SignOutButton() {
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
      Sign out
    </Button>
  );
}
