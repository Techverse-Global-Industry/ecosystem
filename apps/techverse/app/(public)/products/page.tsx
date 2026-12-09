import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { Badge } from "@techverse/ui";
import { listProducts } from "@techverse/domain-catalog";
import { SiteHeader } from "../../../components/site/header.tsx";
import { PageHeader } from "../../../components/site/page-header.tsx";
import { db } from "../../../server/db.ts";

export const metadata: Metadata = { title: "Products" };
export const revalidate = 300;
const STATUS: Record<string, { label: string; tone: "success" | "info" | "accent" | "neutral" }> = {
  LIVE: { label: "Live", tone: "success" },
  BETA: { label: "Beta", tone: "info" },
  IN_DEVELOPMENT: { label: "In development", tone: "accent" },
  PLANNED: { label: "Planned", tone: "neutral" },
};

export default async function ProductsPage() {
  const products = await listProducts(db);
  return (
    <main>
      <SiteHeader />
      <PageHeader eyebrow="Products" title="Applications across the TechVerse ecosystem">
        Each product has its own purpose. Important activity from all of them is recorded in TG
        Management.
      </PageHeader>
      <ul className="mx-auto grid max-w-7xl gap-4 px-5 py-10 sm:grid-cols-2 sm:px-8 lg:grid-cols-3">
        {products.map((p) => (
          <li key={p.slug}>
            <a
              href={`/products/${p.slug}`}
              className="group flex h-full flex-col gap-3 rounded-2xl border border-border bg-surface p-6 hover:border-border-strong"
            >
              <div className="flex items-center justify-between">
                <Badge tone={STATUS[p.status]?.tone ?? "neutral"} dot>
                  {STATUS[p.status]?.label ?? p.status}
                </Badge>
                <ArrowUpRight className="size-4 text-text-subtle group-hover:text-accent" />
              </div>
              <h2 className="font-display text-xl font-semibold">{p.name}</h2>
              <p className="text-sm text-text-muted">{p.tagline ?? p.description}</p>
            </a>
          </li>
        ))}
      </ul>
    </main>
  );
}
