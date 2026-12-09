import { Search, SlidersHorizontal } from "lucide-react";
import { Button, Field, Input, Select } from "@techverse/ui";
import { LEVELS, LEVEL_LABEL, type SearchParamsT } from "@techverse/domain-catalog";

/**
 * Search + filters as a plain GET form: works without JavaScript and keeps
 * every result shareable as a URL (good on slow phones).
 */
export function CatalogFilters({
  params,
  departments,
  categories,
}: {
  params: SearchParamsT;
  departments: { id: string; name: string }[];
  categories: { slug: string; name: string }[];
}) {
  const active =
    [params.department, params.level, params.category, params.minPrice, params.maxPrice].filter(
      (v) => v !== undefined,
    ).length + (params.status === "all" ? 1 : 0);
  return (
    <form method="get" action="/projects" className="flex flex-col gap-3" role="search">
      <div className="flex gap-2">
        <div className="flex-1">
          <label htmlFor="q" className="sr-only">
            Search resources
          </label>
          <Input
            id="q"
            name="q"
            defaultValue={params.q ?? ""}
            leading={<Search className="size-4" />}
            placeholder="Search by title, topic or code"
          />
        </div>
        <Button type="submit">Search</Button>
      </div>
      <details className="group rounded-2xl border border-border bg-surface" open={active > 0}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 text-sm font-medium">
          <SlidersHorizontal className="size-4" aria-hidden="true" /> Filters{" "}
          {active > 0 && (
            <span className="rounded-full bg-accent-soft px-2 text-xs text-accent">{active}</span>
          )}
        </summary>
        <div className="grid gap-3 border-t border-border p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Department">
            {({ id }) => (
              <Select id={id} name="department" defaultValue={params.department ?? ""}>
                <option value="">All departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Level">
            {({ id }) => (
              <Select id={id} name="level" defaultValue={params.level ?? ""}>
                <option value="">All levels</option>
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {LEVEL_LABEL[l]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Category">
            {({ id }) => (
              <Select id={id} name="category" defaultValue={params.category ?? ""}>
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Availability">
            {({ id }) => (
              <Select id={id} name="status" defaultValue={params.status}>
                <option value="available">Available to buy</option>
                <option value="all">Include unavailable</option>
              </Select>
            )}
          </Field>
          <Field label="Min price (FCFA)">
            {({ id }) => (
              <Input
                id={id}
                name="minPrice"
                inputMode="numeric"
                defaultValue={params.minPrice ?? ""}
              />
            )}
          </Field>
          <Field label="Max price (FCFA)">
            {({ id }) => (
              <Input
                id={id}
                name="maxPrice"
                inputMode="numeric"
                defaultValue={params.maxPrice ?? ""}
              />
            )}
          </Field>
          <Field label="Sort by">
            {({ id }) => (
              <Select id={id} name="sort" defaultValue={params.sort}>
                <option value="newest">Newest</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="title">Title A–Z</option>
              </Select>
            )}
          </Field>
          <div className="flex items-end gap-2">
            <Button type="submit" variant="secondary" className="flex-1">
              Apply
            </Button>
            <a
              href="/projects"
              className="inline-flex h-11 items-center px-3 text-sm text-text-muted hover:text-text"
            >
              Reset
            </a>
          </div>
        </div>
      </details>
    </form>
  );
}
