import type { Metadata } from "next";
import { ChevronLeft, ChevronRight, SearchX, SlidersHorizontal } from "lucide-react";
import { Button, EmptyState, Field, Input, Select, cn, fmt } from "@techverse/ui";
import { PROPERTY_TYPES, searchListings } from "@techverse/domain-property";
import { getT } from "../../../i18n/server.ts";
import { currentActor } from "../../../server/auth.ts";
import { db } from "../../../server/db.ts";
import { SiteHeader } from "../../../components/site/header.tsx";
import { ListingCard } from "../../../components/listings/listing-card.tsx";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.listings.title, description: t.listings.description };
}

export default async function ListingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ t }, actor, sp] = await Promise.all([getT(), currentActor(), searchParams]);
  const m = t.listings;
  const r = await searchListings(db, actor, sp);
  const p = r.params;
  const href = (page: number) => {
    const q = new URLSearchParams(
      Object.entries(p)
        .filter(
          ([k, v]) =>
            v !== undefined &&
            v !== "" &&
            v !== false &&
            !(k === "availability" && v === "available") &&
            !(k === "sort" && v === "newest"),
        )
        .map(([k, v]) => [k, v === true ? "1" : String(v)]),
    );
    q.set("page", String(page));
    return `/listings?${q}`;
  };
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <h1 className="font-display text-display-sm font-bold tracking-tight">{m.title}</h1>
        <form method="get" action="/listings" role="search" className="mt-6 flex flex-col gap-3">
          <div className="flex gap-2">
            <div className="flex-1">
              <label htmlFor="q" className="sr-only">
                {m.search}
              </label>
              <Input id="q" name="q" defaultValue={p.q ?? ""} placeholder={m.searchPlaceholder} />
            </div>
            <Button type="submit">{m.search}</Button>
          </div>
          <details
            className="rounded-2xl border border-border bg-surface"
            open={Boolean(
              p.type ||
              p.city ||
              p.minPrice ||
              p.maxPrice ||
              p.bedrooms ||
              p.verified ||
              p.availability === "all",
            )}
          >
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 text-sm font-semibold">
              <SlidersHorizontal className="size-4" /> {m.filters}
            </summary>
            <div className="grid gap-3 border-t border-border p-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label={m.type}>
                {({ id }) => (
                  <Select id={id} name="type" defaultValue={p.type ?? ""}>
                    <option value="">{m.anyType}</option>
                    {PROPERTY_TYPES.map((ty) => (
                      <option key={ty} value={ty}>
                        {t.types[ty] ?? ty}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label={m.city}>
                {({ id }) => (
                  <Select id={id} name="city" defaultValue={p.city ?? ""}>
                    <option value="">{m.anyCity}</option>
                    {r.cities.map((c) => (
                      <option key={c.city} value={c.city}>
                        {c.city} ({c.count})
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label={m.minPrice}>
                {({ id }) => (
                  <Input
                    id={id}
                    name="minPrice"
                    inputMode="numeric"
                    defaultValue={p.minPrice ?? ""}
                  />
                )}
              </Field>
              <Field label={m.maxPrice}>
                {({ id }) => (
                  <Input
                    id={id}
                    name="maxPrice"
                    inputMode="numeric"
                    defaultValue={p.maxPrice ?? ""}
                  />
                )}
              </Field>
              <Field label={m.bedroomsMin}>
                {({ id }) => (
                  <Input
                    id={id}
                    name="bedrooms"
                    inputMode="numeric"
                    defaultValue={p.bedrooms ?? ""}
                  />
                )}
              </Field>
              <Field label={m.availability}>
                {({ id }) => (
                  <Select id={id} name="availability" defaultValue={p.availability}>
                    <option value="available">{m.availableOrConfirm}</option>
                    <option value="all">{m.includeUnavailable}</option>
                  </Select>
                )}
              </Field>
              <Field label={m.sort}>
                {({ id }) => (
                  <Select id={id} name="sort" defaultValue={p.sort}>
                    <option value="newest">{m.newest}</option>
                    <option value="price-asc">{m.priceAsc}</option>
                    <option value="price-desc">{m.priceDesc}</option>
                  </Select>
                )}
              </Field>
              <label className="flex min-h-11 items-center gap-3 self-end text-sm">
                <input
                  type="checkbox"
                  name="verified"
                  value="1"
                  defaultChecked={p.verified}
                  className="size-5 accent-[var(--tv-accent)]"
                />{" "}
                {m.verifiedOnly}
              </label>
              <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
                <Button type="submit" variant="secondary">
                  {m.apply}
                </Button>
                <a
                  href="/listings"
                  className="inline-flex h-11 items-center px-3 text-sm text-text-muted hover:text-text"
                >
                  {m.reset}
                </a>
              </div>
            </div>
          </details>
        </form>
        <p className="mt-6 text-sm text-text-muted" aria-live="polite">
          {r.total === 1 ? m.one : fmt(m.many, { n: r.total })}
        </p>
        {r.items.length ? (
          <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {r.items.map((l) => (
              <li key={l.id}>
                <ListingCard l={l} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            className="mt-4"
            icon={<SearchX className="size-5" />}
            title={m.noMatchTitle}
            description={m.noMatchBody}
            action={
              <a href="/listings" className="text-sm text-accent hover:underline">
                {m.clear}
              </a>
            }
          />
        )}
        {r.pages > 1 && (
          <nav aria-label={m.pages} className="mt-8 flex items-center justify-center gap-2">
            <a
              href={r.page > 1 ? href(r.page - 1) : undefined}
              aria-disabled={r.page <= 1}
              className={cn(
                "inline-flex h-11 items-center gap-1 rounded-lg border border-border px-4 text-sm",
                r.page <= 1 && "pointer-events-none opacity-40",
              )}
            >
              <ChevronLeft className="size-4" /> {m.previous}
            </a>
            <span className="px-3 text-sm text-text-muted">
              {fmt(m.pageOf, { page: r.page, pages: r.pages })}
            </span>
            <a
              href={r.page < r.pages ? href(r.page + 1) : undefined}
              aria-disabled={r.page >= r.pages}
              className={cn(
                "inline-flex h-11 items-center gap-1 rounded-lg border border-border px-4 text-sm",
                r.page >= r.pages && "pointer-events-none opacity-40",
              )}
            >
              {m.next} <ChevronRight className="size-4" />
            </a>
          </nav>
        )}
      </div>
    </main>
  );
}
