"use client";
import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import { Button, ButtonLink, ErrorState, fmt } from "@techverse/ui";
import { useT } from "../i18n/client.ts";

/** Route-level error state: the shell stays, the user can retry or go home. */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useT().errors;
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
        title={t.title}
        description={error.digest ? fmt(t.bodyRef, { ref: error.digest }) : t.body}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={reset}>{t.retry}</Button>
            <ButtonLink href="/" variant="secondary">
              {t.home}
            </ButtonLink>
          </div>
        }
      />
    </main>
  );
}
