import type { Metadata } from "next";
import { ChevronLeft, ChevronRight, SearchX, SlidersHorizontal } from "lucide-react";
import { Button, EmptyState, Field, Input, Select, cn } from "@techverse/ui";
import { PROPERTY_TYPES, TYPE_LABEL, searchListings } from "@techverse/domain-property";
import { currentActor } from "../../../server/auth.ts";
import { db } from "../../../server/db.ts";
import { SiteHeader } from "../../../components/site/header.tsx";
import { ListingCard } from "../../../components/listings/listing-card.tsx";

export const metadata: Metadata = {
  title: "Listings",
  description: "Homes, rooms, service apartments and land in Benin.",
};

export default async function ListingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const r = await searchListings(db, await currentActor(), await searchParams);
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
        <h1 className="font-display text-display-sm font-bold tracking-tight">Listings</h1>
        <form method="get" action="/listings" role="search" className="mt-6 flex flex-col gap-3">
          <div className="flex gap-2">
            <div className="flex-1">
              <label htmlFor="q" className="sr-only">
                Search
              </label>
              <Input
                id="q"
                name="q"
                defaultValue={p.q ?? ""}
                placeholder="Neighbourhood, city or listing code"
              />
            </div>
            <Button type="submit">Search</Button>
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
              <SlidersHorizontal className="size-4" /> Filters
            </summary>
            <div className="grid gap-3 border-t border-border p-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Type">
                {({ id }) => (
                  <Select id={id} name="type" defaultValue={p.type ?? ""}>
                    <option value="">Any type</option>
                    {PROPERTY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {TYPE_LABEL[t]}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="City">
                {({ id }) => (
                  <Select id={id} name="city" defaultValue={p.city ?? ""}>
                    <option value="">Any city</option>
                    {r.cities.map((c) => (
                      <option key={c.city} value={c.city}>
                        {c.city} ({c.count})
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Min price (F)">
                {({ id }) => (
                  <Input
                    id={id}
                    name="minPrice"
                    inputMode="numeric"
                    defaultValue={p.minPrice ?? ""}
                  />
                )}
              </Field>
              <Field label="Max price (F)">
                {({ id }) => (
                  <Input
                    id={id}
                    name="maxPrice"
                    inputMode="numeric"
                    defaultValue={p.maxPrice ?? ""}
                  />
                )}
              </Field>
              <Field label="Bedrooms (min)">
                {({ id }) => (
                  <Input
                    id={id}
                    name="bedrooms"
                    inputMode="numeric"
                    defaultValue={p.bedrooms ?? ""}
                  />
                )}
              </Field>
              <Field label="Availability">
                {({ id }) => (
                  <Select id={id} name="availability" defaultValue={p.availability}>
                    <option value="available">Available or to confirm</option>
                    <option value="all">Include unavailable</option>
                  </Select>
                )}
              </Field>
              <Field label="Sort">
                {({ id }) => (
                  <Select id={id} name="sort" defaultValue={p.sort}>
                    <option value="newest">Newest</option>
                    <option value="price-asc">Price: low to high</option>
                    <option value="price-desc">Price: high to low</option>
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
                Verified only
              </label>
              <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
                <Button type="submit" variant="secondary">
                  Apply filters
                </Button>
                <a
                  href="/listings"
                  className="inline-flex h-11 items-center px-3 text-sm text-text-muted hover:text-text"
                >
                  Reset
                </a>
              </div>
            </div>
          </details>
        </form>
        <p className="mt-6 text-sm text-text-muted" aria-live="polite">
          {r.total === 1 ? "1 listing" : `${r.total} listings`}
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
            title="No listings match"
            description="Try another area or remove a filter."
            action={
              <a href="/listings" className="text-sm text-accent hover:underline">
                Clear filters
              </a>
            }
          />
        )}
        {r.pages > 1 && (
          <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-2">
            <a
              href={r.page > 1 ? href(r.page - 1) : undefined}
              aria-disabled={r.page <= 1}
              className={cn(
                "inline-flex h-11 items-center gap-1 rounded-lg border border-border px-4 text-sm",
                r.page <= 1 && "pointer-events-none opacity-40",
              )}
            >
              <ChevronLeft className="size-4" /> Previous
            </a>
            <span className="px-3 text-sm text-text-muted">
              Page {r.page} of {r.pages}
            </span>
            <a
              href={r.page < r.pages ? href(r.page + 1) : undefined}
              aria-disabled={r.page >= r.pages}
              className={cn(
                "inline-flex h-11 items-center gap-1 rounded-lg border border-border px-4 text-sm",
                r.page >= r.pages && "pointer-events-none opacity-40",
              )}
            >
              Next <ChevronRight className="size-4" />
            </a>
          </nav>
        )}
      </div>
    </main>
  );
}
