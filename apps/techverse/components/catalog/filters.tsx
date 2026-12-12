import { Search, SlidersHorizontal } from "lucide-react";
import { Button, Field, Input, Select } from "@techverse/ui";
import { LEVELS, type SearchParamsT } from "@techverse/domain-catalog";
import { getT } from "../../i18n/server.ts";

/**
 * Search + filters as a plain GET form: works without JavaScript and keeps
 * every result shareable as a URL (good on slow phones).
 */
export async function CatalogFilters({
  params,
  departments,
  categories,
}: {
  params: SearchParamsT;
  departments: { id: string; name: string }[];
  categories: { slug: string; name: string }[];
}) {
  const { t } = await getT();
  const m = t.projects;
  const active =
    [params.department, params.level, params.category, params.minPrice, params.maxPrice].filter(
      (v) => v !== undefined,
    ).length + (params.status === "all" ? 1 : 0);
  return (
    <form method="get" action="/projects" className="flex flex-col gap-3" role="search">
      <div className="flex gap-2">
        <div className="flex-1">
          <label htmlFor="q" className="sr-only">
            {m.searchLabel}
          </label>
          <Input
            id="q"
            name="q"
            defaultValue={params.q ?? ""}
            leading={<Search className="size-4" />}
            placeholder={m.searchPlaceholder}
          />
        </div>
        <Button type="submit">{m.search}</Button>
      </div>
      <details className="group rounded-2xl border border-border bg-surface" open={active > 0}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 text-sm font-medium">
          <SlidersHorizontal className="size-4" aria-hidden="true" /> {m.filters}{" "}
          {active > 0 && (
            <span className="rounded-full bg-accent-soft px-2 text-xs text-accent">{active}</span>
          )}
        </summary>
        <div className="grid gap-3 border-t border-border p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label={m.department}>
            {({ id }) => (
              <Select id={id} name="department" defaultValue={params.department ?? ""}>
                <option value="">{m.allDepartments}</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={m.level}>
            {({ id }) => (
              <Select id={id} name="level" defaultValue={params.level ?? ""}>
                <option value="">{m.allLevels}</option>
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {t.levels[l] ?? l}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={m.category}>
            {({ id }) => (
              <Select id={id} name="category" defaultValue={params.category ?? ""}>
                <option value="">{m.allCategories}</option>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={m.availability}>
            {({ id }) => (
              <Select id={id} name="status" defaultValue={params.status}>
                <option value="available">{m.availableToBuy}</option>
                <option value="all">{m.includeUnavailable}</option>
              </Select>
            )}
          </Field>
          <Field label={m.minPrice}>
            {({ id }) => (
              <Input
                id={id}
                name="minPrice"
                inputMode="numeric"
                defaultValue={params.minPrice ?? ""}
              />
            )}
          </Field>
          <Field label={m.maxPrice}>
            {({ id }) => (
              <Input
                id={id}
                name="maxPrice"
                inputMode="numeric"
                defaultValue={params.maxPrice ?? ""}
              />
            )}
          </Field>
          <Field label={m.sortBy}>
            {({ id }) => (
              <Select id={id} name="sort" defaultValue={params.sort}>
                <option value="newest">{m.newest}</option>
                <option value="price-asc">{m.priceAsc}</option>
                <option value="price-desc">{m.priceDesc}</option>
                <option value="title">{m.titleAz}</option>
              </Select>
            )}
          </Field>
          <div className="flex items-end gap-2">
            <Button type="submit" variant="secondary" className="flex-1">
              {m.apply}
            </Button>
            <a
              href="/projects"
              className="inline-flex h-11 items-center px-3 text-sm text-text-muted hover:text-text"
            >
              {m.reset}
            </a>
          </div>
        </div>
      </details>
    </form>
  );
}
