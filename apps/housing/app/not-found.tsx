import type { Metadata } from "next";
import { Compass } from "lucide-react";
import { ButtonLink, EmptyState } from "@techverse/ui";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main
      id="main"
      className="mx-auto grid min-h-dvh w-full max-w-xl place-items-center px-5 py-16"
    >
      <EmptyState
        className="w-full"
        icon={<Compass className="size-6" />}
        title="We couldn’t find that page"
        description="The link may be old, or the page may have moved."
        action={<ButtonLink href="/">Back to listings</ButtonLink>}
      />
    </main>
  );
}
