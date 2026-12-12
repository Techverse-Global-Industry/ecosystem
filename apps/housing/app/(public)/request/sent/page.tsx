import { getT } from "../../../../i18n/server.ts";
import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";
import { ButtonLink } from "@techverse/ui";
import { SiteHeader } from "../../../../components/site/header.tsx";
import { ClearBasket } from "../../../../components/listings/clear-basket.tsx";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.request.sentTitle };
}

export default async function Sent({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const [{ t }, sp] = await Promise.all([getT(), searchParams]);
  const ref = sp.ref?.replace(/[^A-Z0-9-]/g, "") ?? "";
  const [before, after] = t.request.sentBody.split("{ref}");
  return (
    <main>
      <SiteHeader />
      <ClearBasket />
      <div className="mx-auto max-w-xl px-5 py-16 text-center sm:px-8">
        <CheckCircle2 className="mx-auto size-12 text-success" />
        <h1 className="mt-4 font-display text-2xl font-bold">{t.request.sentTitle}</h1>
        <p className="mt-2 text-text-muted">
          {before}
          <span className="font-mono font-semibold text-text">{ref}</span>
          {after}
        </p>
        <ButtonLink href="/listings" variant="secondary" className="mt-8">
          {t.request.keepBrowsing}
        </ButtonLink>
      </div>
    </main>
  );
}
