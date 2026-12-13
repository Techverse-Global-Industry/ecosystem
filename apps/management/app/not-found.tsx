import type { Metadata } from "next";
import { Compass } from "lucide-react";
import { ButtonLink, EmptyState } from "@techverse/ui";
import { getT } from "../i18n/server.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.errors.notFoundTitle };
}

export default async function NotFound() {
  const { t } = await getT();
  return (
    <main
      id="main"
      className="mx-auto grid min-h-dvh w-full max-w-xl place-items-center px-5 py-16"
    >
      <EmptyState
        className="w-full"
        icon={<Compass className="size-6" />}
        title={t.errors.notFoundTitle}
        description={t.errors.notFoundBody}
        action={<ButtonLink href="/">{t.errors.home}</ButtonLink>}
      />
    </main>
  );
}
