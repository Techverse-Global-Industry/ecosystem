import { getT } from "../../i18n/server.ts";
import { Filter } from "lucide-react";
import { Button, ButtonLink, Input, Select, STATUS_LABELS } from "@techverse/ui";

type Opt = { id: string; name: string };

/** GET filter bar (works without JavaScript; the URL is shareable). */
export async function LedgerFilterBar({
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
  const { t, locale } = await getT();
  const m = t.filters;
  const lbl = "text-2xs font-medium uppercase tracking-wide text-text-subtle";
  return (
    <form
      action={action}
      method="get"
      className="mb-5 grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface p-3 sm:grid-cols-3 xl:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]"
    >
      {show.q && (
        <label className="col-span-2 flex flex-col gap-1 sm:col-span-1">
          <span className={lbl}>{m.search}</span>
          <Input
            name="q"
            defaultValue={values.q}
            placeholder={m.searchPlaceholder}
            className="h-10"
          />
        </label>
      )}
      <label className="flex flex-col gap-1">
        <span className={lbl}>{m.from}</span>
        <Input type="date" name="from" defaultValue={values.from} className="h-10" />
      </label>
      <label className="flex flex-col gap-1">
        <span className={lbl}>{m.to}</span>
        <Input type="date" name="to" defaultValue={values.to} className="h-10" />
      </label>
      <label className="flex flex-col gap-1">
        <span className={lbl}>{m.business}</span>
        <Select name="business" defaultValue={values.business ?? ""} className="h-10">
          <option value="">{t.common.allBusinesses}</option>
          {businesses.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </Select>
      </label>
      {show.category && categories && (
        <label className="flex flex-col gap-1">
          <span className={lbl}>{m.category}</span>
          <Select name="category" defaultValue={values.category ?? ""} className="h-10">
            <option value="">{m.allCategories}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.direction === "INCOME" ? m.in : m.out}
              </option>
            ))}
          </Select>
        </label>
      )}
      {show.property && properties && properties.length > 0 && (
        <label className="flex flex-col gap-1">
          <span className={lbl}>{m.property}</span>
          <Select name="property" defaultValue={values.property ?? ""} className="h-10">
            <option value="">{m.allProperties}</option>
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
          <span className={lbl}>{m.type}</span>
          <Select name="direction" defaultValue={values.direction ?? ""} className="h-10">
            <option value="">{m.both}</option>
            <option value="INCOME">{t.common.income}</option>
            <option value="EXPENSE">{t.common.expenses}</option>
          </Select>
        </label>
      )}
      {show.status && (
        <label className="flex flex-col gap-1">
          <span className={lbl}>{m.status}</span>
          <Select name="status" defaultValue={values.status ?? ""} className="h-10">
            <option value="">{m.anyStatus}</option>
            {["DRAFT", "PENDING_VERIFICATION", "VERIFIED", "REJECTED", "CANCELLED", "ADJUSTED"].map(
              (s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[locale][s] ?? s}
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
          {t.common.apply}
        </Button>
        <ButtonLink href={action} size="sm" variant="ghost" className="h-10">
          {t.common.clear}
        </ButtonLink>
      </div>
    </form>
  );
}
