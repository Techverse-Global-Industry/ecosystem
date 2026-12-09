import type { Metadata } from "next";
import { Badge, Input, Select } from "@techverse/ui";
import { ledgerSetup } from "@techverse/domain-ledger";
import { ActionForm } from "../../../components/forms/action-form.tsx";
import { PageHeader, Panel } from "../../../components/shell/page-header.tsx";
import { businessAction, categoryAction } from "../../../server/actions/setup.ts";
import { db } from "../../../server/db.ts";
import { requirePageRole } from "../../../server/guard.ts";

export const metadata: Metadata = { title: "Businesses & categories" };

const Active = ({ on }: { on: boolean }) => (
  <label className="flex h-10 items-center gap-2 text-sm">
    <input
      type="checkbox"
      name="isActive"
      defaultChecked={on}
      className="size-4 accent-[var(--tv-accent)]"
    />{" "}
    Active
  </label>
);

/** Spec §20–§21: the businesses TG Management tracks and its configurable categories. Changes are audited; nothing is deleted. */
export default async function BusinessesPage() {
  const actor = await requirePageRole(["MANAGEMENT_ADMIN"], "/businesses");
  const { businesses, categories } = await ledgerSetup(db, actor);
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Businesses & categories"
        description="Deactivate instead of deleting, so existing records keep their meaning. A category’s type (income or expense) is fixed once created."
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={`Businesses · ${businesses.length}`}>
          <ul className="divide-y divide-border">
            {businesses.map((b) => (
              <li key={b.id} className="py-3">
                <ActionForm
                  action={businessAction}
                  submit="Save"
                  size="sm"
                  variant="secondary"
                  className="flex flex-wrap items-end gap-2"
                >
                  <input type="hidden" name="id" value={b.id} />
                  <input type="hidden" name="code" value={b.code} />
                  <Badge tone="neutral" className="mb-2.5 font-mono">
                    {b.code}
                  </Badge>
                  <label className="min-w-40 flex-1">
                    <span className="sr-only">Name of {b.code}</span>
                    <Input name="name" defaultValue={b.name} required className="h-10" />
                  </label>
                  <Active on={b.isActive} />
                </ActionForm>
              </li>
            ))}
          </ul>
          <h3 className="mt-4 mb-2 text-sm font-semibold">Add a business</h3>
          <ActionForm
            action={businessAction}
            submit="Add business"
            size="sm"
            className="flex flex-wrap items-end gap-2"
          >
            <label className="flex w-24 flex-col gap-1 text-xs text-text-muted">
              Code
              <Input
                name="code"
                required
                pattern="[A-Za-z]{2,6}"
                maxLength={6}
                className="h-10 uppercase"
              />
            </label>
            <label className="flex min-w-40 flex-1 flex-col gap-1 text-xs text-text-muted">
              Name
              <Input name="name" required className="h-10" />
            </label>
            <input type="hidden" name="isActive" value="on" />
          </ActionForm>
        </Panel>
        <Panel title={`Categories · ${categories.length}`}>
          <ul className="divide-y divide-border">
            {categories.map((c) => (
              <li key={c.id} className="py-3">
                <ActionForm
                  action={categoryAction}
                  submit="Save"
                  size="sm"
                  variant="secondary"
                  className="flex flex-wrap items-end gap-2"
                >
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="direction" value={c.direction} />
                  <Badge
                    tone={c.direction === "INCOME" ? "success" : "neutral"}
                    className="mb-2.5 w-16 justify-center"
                  >
                    {c.direction === "INCOME" ? "income" : "expense"}
                  </Badge>
                  <label className="min-w-40 flex-1">
                    <span className="sr-only">Category name</span>
                    <Input name="name" defaultValue={c.name} required className="h-10" />
                  </label>
                  <Active on={c.isActive} />
                </ActionForm>
              </li>
            ))}
          </ul>
          <h3 className="mt-4 mb-2 text-sm font-semibold">Add a category</h3>
          <ActionForm
            action={categoryAction}
            submit="Add category"
            size="sm"
            className="flex flex-wrap items-end gap-2"
          >
            <label className="flex w-32 flex-col gap-1 text-xs text-text-muted">
              Type
              <Select name="direction" defaultValue="EXPENSE" className="h-10">
                <option value="INCOME">Income</option>
                <option value="EXPENSE">Expense</option>
              </Select>
            </label>
            <label className="flex min-w-40 flex-1 flex-col gap-1 text-xs text-text-muted">
              Name
              <Input name="name" required className="h-10" />
            </label>
            <input type="hidden" name="isActive" value="on" />
          </ActionForm>
        </Panel>
      </div>
    </div>
  );
}
