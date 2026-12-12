import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { Badge, ButtonLink, fmt } from "@techverse/ui";
import { getProduct } from "@techverse/domain-catalog";
import { SiteHeader } from "../../../../components/site/header.tsx";
import { PageHeader } from "../../../../components/site/page-header.tsx";
import { db } from "../../../../server/db.ts";
import { getT } from "../../../../i18n/server.ts";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct(db, (await params).slug);
  return { title: p?.name ?? (await getT()).t.projects.notFound };
}

export default async function ProductPage({ params }: Props) {
  const [{ t }, p] = await Promise.all([getT(), getProduct(db, (await params).slug)]);
  if (!p) notFound();
  return (
    <main>
      <SiteHeader />
      <PageHeader eyebrow={t.products.product} title={p.name}>
        {p.tagline ?? p.description}
      </PageHeader>
      <div className="mx-auto max-w-3xl space-y-8 px-5 py-10 sm:px-8">
        <Badge tone="accent" dot>
          {t.productStatus[p.status] ?? p.status}
        </Badge>
        <p className="text-[0.9375rem] leading-relaxed whitespace-pre-line">{p.description}</p>
        {p.purpose && (
          <section>
            <h2 className="text-sm font-semibold">{t.products.purpose}</h2>
            <p className="mt-2 text-text-muted">{p.purpose}</p>
          </section>
        )}
        {p.features.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold">{t.products.features}</h2>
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
            {fmt(t.products.open, { name: p.name })}
          </ButtonLink>
        )}
        <a href="/products" className="block text-sm text-accent hover:underline">
          {t.products.all}
        </a>
      </div>
    </main>
  );
}
