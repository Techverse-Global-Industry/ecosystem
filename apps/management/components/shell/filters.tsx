import { Filter } from "lucide-react";
import { Button, ButtonLink, Input, Select } from "@techverse/ui";

type Opt = { id: string; name: string };

/** GET filter bar (works without JavaScript; the URL is shareable). */
export function LedgerFilterBar({
  action,
  values,
  businesses,
  categories,
  properties,
  show = { status: true, direction: true, category: true, property: true, q: true },
}: {
  action: string;
  values: Record<string, string | undefined>;
  businesses: Opt[];
  categories?: (Opt & { direction: string })[];
  properties?: Opt[];
  show?: Partial<Record<"status" | "direction" | "category" | "property" | "q", boolean>>;
}) {
  const lbl = "text-2xs font-medium uppercase tracking-wide text-text-subtle";
  return (
    <form
      action={action}
      method="get"
      className="mb-5 grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface p-3 sm:grid-cols-3 xl:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]"
    >
      {show.q && (
        <label className="col-span-2 flex flex-col gap-1 sm:col-span-1">
          <span className={lbl}>Search</span>
          <Input name="q" defaultValue={values.q} placeholder="Ref, party, note" className="h-10" />
        </label>
      )}
      <label className="flex flex-col gap-1">
        <span className={lbl}>From</span>
        <Input type="date" name="from" defaultValue={values.from} className="h-10" />
      </label>
      <label className="flex flex-col gap-1">
        <span className={lbl}>To</span>
        <Input type="date" name="to" defaultValue={values.to} className="h-10" />
      </label>
      <label className="flex flex-col gap-1">
        <span className={lbl}>Business</span>
        <Select name="business" defaultValue={values.business ?? ""} className="h-10">
          <option value="">All businesses</option>
          {businesses.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </Select>
      </label>
      {show.category && categories && (
        <label className="flex flex-col gap-1">
          <span className={lbl}>Category</span>
          <Select name="category" defaultValue={values.category ?? ""} className="h-10">
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.direction === "INCOME" ? "in" : "out"}
              </option>
            ))}
          </Select>
        </label>
      )}
      {show.property && properties && properties.length > 0 && (
        <label className="flex flex-col gap-1">
          <span className={lbl}>Property</span>
          <Select name="property" defaultValue={values.property ?? ""} className="h-10">
            <option value="">All properties</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </label>
      )}
      {show.direction && (
        <label className="flex flex-col gap-1">
          <span className={lbl}>Type</span>
          <Select name="direction" defaultValue={values.direction ?? ""} className="h-10">
            <option value="">Income & expenses</option>
            <option value="INCOME">Income</option>
            <option value="EXPENSE">Expenses</option>
          </Select>
        </label>
      )}
      {show.status && (
        <label className="flex flex-col gap-1">
          <span className={lbl}>Status</span>
          <Select name="status" defaultValue={values.status ?? ""} className="h-10">
            <option value="">Any status</option>
            {["DRAFT", "PENDING_VERIFICATION", "VERIFIED", "REJECTED", "CANCELLED", "ADJUSTED"].map(
              (s) => (
                <option key={s} value={s}>
                  {s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ")}
                </option>
              ),
            )}
          </Select>
        </label>
      )}
      <div className="col-span-2 flex items-end gap-2 sm:col-span-1">
        <Button
          type="submit"
          size="sm"
          icon={<Filter className="size-4" />}
          className="h-10 flex-1"
        >
          Apply
        </Button>
        <ButtonLink href={action} size="sm" variant="ghost" className="h-10">
          Clear
        </ButtonLink>
      </div>
    </form>
  );
}
