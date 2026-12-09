import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";
import { ButtonLink } from "@techverse/ui";
import { SiteHeader } from "../../../../components/site/header.tsx";
import { ClearBasket } from "../../../../components/listings/clear-basket.tsx";

export const metadata: Metadata = { title: "Request sent" };

export default async function Sent({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const ref = (await searchParams).ref?.replace(/[^A-Z0-9-]/g, "");
  return (
    <main>
      <SiteHeader />
      <ClearBasket />
      <div className="mx-auto max-w-xl px-5 py-16 text-center sm:px-8">
        <CheckCircle2 className="mx-auto size-12 text-success" />
        <h1 className="mt-4 font-display text-2xl font-bold">Request sent</h1>
        <p className="mt-2 text-text-muted">
          Your reference is <span className="font-mono font-semibold text-text">{ref}</span>. We’ll
          confirm each property’s availability and contact you the way you chose.
        </p>
        <ButtonLink href="/listings" variant="secondary" className="mt-8">
          Keep browsing
        </ButtonLink>
      </div>
    </main>
  );
}
