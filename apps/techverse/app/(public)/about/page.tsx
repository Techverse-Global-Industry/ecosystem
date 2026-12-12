import type { Metadata } from "next";
import { ArrowRight, BookOpenCheck, Boxes, GraduationCap, Users } from "lucide-react";
import { ButtonLink, fmt } from "@techverse/ui";
import { listProducts } from "@techverse/domain-catalog";
import { SiteHeader } from "../../../components/site/header.tsx";
import { PageHeader } from "../../../components/site/page-header.tsx";
import { getT } from "../../../i18n/server.ts";
import { db } from "../../../server/db.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.about.title };
}

const ICONS = [Boxes, BookOpenCheck, GraduationCap, Users];

/** Structured from the spec (§1, §4, §43) and the owner's details (D-040). */
export default async function AboutPage() {
  const [{ t }, products] = await Promise.all([getT(), listProducts(db)]);
  const a = t.about;
  const names = products.length > 0 ? products.map((p) => p.name).join(", ") : a.ecosystemFallback;
  return (
    <main>
      <SiteHeader />
      <PageHeader eyebrow={a.title} title={a.heading}>
        {a.lead}
      </PageHeader>
      <div className="mx-auto max-w-4xl space-y-12 px-5 py-12 text-[0.9375rem] leading-relaxed sm:px-8">
        <section aria-labelledby="who">
          <h2 id="who" className="font-display text-xl font-semibold">
            {a.whoTitle}
          </h2>
          <p className="mt-3 text-text-muted">{a.who}</p>
        </section>
        <section aria-labelledby="do">
          <h2 id="do" className="font-display text-xl font-semibold">
            {a.doTitle}
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {a.doItems.map((item, i) => {
              const Icon = ICONS[i % ICONS.length]!;
              return (
                <li
                  key={item}
                  className="flex gap-3 rounded-2xl border border-border bg-surface p-5"
                >
                  <Icon className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden="true" />
                  <span className="text-text-muted">{item}</span>
                </li>
              );
            })}
          </ul>
        </section>
        <section aria-labelledby="eco">
          <h2 id="eco" className="font-display text-xl font-semibold">
            {a.ecosystemTitle}
          </h2>
          <p className="mt-3 text-text-muted">{fmt(a.ecosystem, { products: names })}</p>
        </section>
        <section aria-labelledby="integrity" className="rounded-2xl border border-border p-6">
          <h2 id="integrity" className="font-display text-lg font-semibold">
            {a.integrityTitle}
          </h2>
          <p className="mt-2 text-text-muted">{a.integrity}</p>
        </section>
        <section className="rounded-3xl border border-border bg-[radial-gradient(120%_120%_at_0%_0%,rgb(240_173_80/0.16),transparent_60%)] p-8">
          <h2 className="font-display text-2xl font-semibold">{a.contactTitle}</h2>
          <p className="mt-2 text-text-muted">{a.contactLead}</p>
          <ButtonLink
            href="/contact"
            className="mt-5"
            iconRight={<ArrowRight className="size-4" />}
          >
            {a.contactCta}
          </ButtonLink>
        </section>
      </div>
    </main>
  );
}
