import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { Badge, ButtonLink } from "@techverse/ui";
import { getProduct } from "@techverse/domain-catalog";
import { SiteHeader } from "../../../../components/site/header.tsx";
import { PageHeader } from "../../../../components/site/page-header.tsx";
import { db } from "../../../../server/db.ts";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct(db, (await params).slug);
  return { title: p?.name ?? "Not found" };
}

export default async function ProductPage({ params }: Props) {
  const p = await getProduct(db, (await params).slug);
  if (!p) notFound();
  return (
    <main>
      <SiteHeader />
      <PageHeader eyebrow="Product" title={p.name}>
        {p.tagline ?? p.description}
      </PageHeader>
      <div className="mx-auto max-w-3xl space-y-8 px-5 py-10 sm:px-8">
        <Badge tone="accent" dot>
          {p.status.toLowerCase().replace(/_/g, " ")}
        </Badge>
        <p className="text-[0.9375rem] leading-relaxed whitespace-pre-line">{p.description}</p>
        {p.purpose && (
          <section>
            <h2 className="text-sm font-semibold">Purpose</h2>
            <p className="mt-2 text-text-muted">{p.purpose}</p>
          </section>
        )}
        {p.features.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold">Key features</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-text-muted">
              {p.features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </section>
        )}
        {p.url && (
          <ButtonLink
            href={p.url}
            rel="noopener noreferrer"
            iconRight={<ExternalLink className="size-4" />}
          >
            Open {p.name}
          </ButtonLink>
        )}
        <a href="/products" className="block text-sm text-accent hover:underline">
          All products
        </a>
      </div>
    </main>
  );
}
