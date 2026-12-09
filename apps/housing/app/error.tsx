"use client";
import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import { Button, ButtonLink, ErrorState } from "@techverse/ui";

/** Route-level error state: the shell stays, the user can retry or go home. */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main
      id="main"
      className="mx-auto grid min-h-[60dvh] w-full max-w-xl place-items-center px-5 py-16"
    >
      <ErrorState
        className="w-full"
        icon={<TriangleAlert className="size-6" />}
        title="Something went wrong"
        description={
          error.digest
            ? `Nothing you entered was lost unless you were mid-way through a form. If it keeps happening, quote reference ${error.digest}.`
            : "Nothing you entered was lost unless you were mid-way through a form. Please try again."
        }
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={reset}>Try again</Button>
            <ButtonLink href="/" variant="secondary">
              Back to listings
            </ButtonLink>
          </div>
        }
      />
    </main>
  );
}
