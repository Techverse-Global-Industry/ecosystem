import type { Metadata } from "next";
import { listProducts } from "@techverse/domain-catalog";
import { SiteHeader } from "../../../components/site/header.tsx";
import { PageHeader } from "../../../components/site/page-header.tsx";
import { db } from "../../../server/db.ts";

export const metadata: Metadata = { title: "About" };
export const revalidate = 300;

/** Copy is drawn from the product specification (§1, §4, §43) — pending owner review (D-040). */
export default async function AboutPage() {
  const products = await listProducts(db);
  return (
    <main>
      <SiteHeader />
      <PageHeader eyebrow="About" title="About TechVerse Global" />
      <div className="mx-auto max-w-3xl space-y-6 px-5 py-10 text-[0.9375rem] leading-relaxed sm:px-8">
        <p>
          TechVerse Global is the parent company and ecosystem hub for a growing family of products
          and services. This website is the place to see what TechVerse does, what it has built,
          what is happening now, and where to find its products, services, community and project
          resources.
        </p>
        <p>
          Alongside the public site, TechVerse runs{" "}
          {products.length > 0 ? products.map((p) => p.name).join(", ") : "its products"}: each with
          a clear purpose of its own, connected so that important activity can be traced and managed
          in one place.
        </p>
        <p>
          The projects marketplace offers learning resources such as templates, examples,
          documentation, datasets and source-code demonstrations. It exists to help people learn and
          build, not to replace their own work.
        </p>
      </div>
    </main>
  );
}
