import { Field, Input, Select, Textarea } from "@techverse/ui";
import { PROPERTY_TYPES, TYPE_LABEL } from "@techverse/domain-property";
import { saveListingAction } from "../../server/actions/admin.ts";
import { ActionForm } from "../action-form.tsx";

type L = {
  id: string;
  title: string;
  description: string;
  type: string;
  bedrooms: number | null;
  bathrooms: number | null;
  city: string;
  area: string;
  addressPrivate: string | null;
  price: { toFixed(n: number): string };
  pricePeriod: string;
  source: string;
  amenities: string[];
  listingStatus: string;
  isTgControlled: boolean;
  agentLinks: { agentId: string }[];
};

export function ListingForm({
  listing,
  agents,
}: {
  listing: L | null;
  agents: { id: string; name: string }[];
}) {
  return (
    <ActionForm
      action={saveListingAction}
      submit={listing ? "Save listing" : "Create listing"}
      className="grid gap-4 sm:grid-cols-2"
    >
      {listing && <input type="hidden" name="id" value={listing.id} />}
      <Field label="Title" required className="sm:col-span-2">
        {({ id }) => <Input id={id} name="title" defaultValue={listing?.title} />}
      </Field>
      <Field label="Description" required className="sm:col-span-2">
        {({ id }) => (
          <Textarea id={id} name="description" rows={5} defaultValue={listing?.description} />
        )}
      </Field>
      <Field label="Type">
        {({ id }) => (
          <Select id={id} name="type" defaultValue={listing?.type ?? "APARTMENT"}>
            {PROPERTY_TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABEL[t]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Price (F)" required>
        {({ id }) => (
          <Input
            id={id}
            name="price"
            inputMode="numeric"
            defaultValue={listing?.price.toFixed(0)}
          />
        )}
      </Field>
      <Field label="Per">
        {({ id }) => (
          <Select id={id} name="pricePeriod" defaultValue={listing?.pricePeriod ?? "month"}>
            <option value="month">Month</option>
            <option value="year">Year</option>
            <option value="once">One-off (sale)</option>
          </Select>
        )}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Bedrooms">
          {({ id }) => (
            <Input
              id={id}
              name="bedrooms"
              inputMode="numeric"
              defaultValue={listing?.bedrooms ?? ""}
            />
          )}
        </Field>
        <Field label="Bathrooms">
          {({ id }) => (
            <Input
              id={id}
              name="bathrooms"
              inputMode="numeric"
              defaultValue={listing?.bathrooms ?? ""}
            />
          )}
        </Field>
      </div>
      <Field label="City" required>
        {({ id }) => <Input id={id} name="city" defaultValue={listing?.city ?? "Cotonou"} />}
      </Field>
      <Field label="Neighbourhood" required>
        {({ id }) => <Input id={id} name="area" defaultValue={listing?.area} />}
      </Field>
      <Field
        label="Exact address"
        hint="Internal only, never shown publicly."
        className="sm:col-span-2"
      >
        {({ id, describedBy }) => (
          <Input
            id={id}
            name="addressPrivate"
            aria-describedby={describedBy}
            defaultValue={listing?.addressPrivate ?? ""}
          />
        )}
      </Field>
      <Field label="Source">
        {({ id }) => (
          <Select id={id} name="source" defaultValue={listing?.source ?? "DIRECT"}>
            <option value="DIRECT">Direct (TG Housing has access)</option>
            <option value="AGENT">Agent-supplied</option>
          </Select>
        )}
      </Field>
      <Field label="Source agent" hint="Required for agent listings.">
        {({ id, describedBy }) => (
          <Select
            id={id}
            name="agentId"
            aria-describedby={describedBy}
            defaultValue={listing?.agentLinks[0]?.agentId ?? ""}
          >
            <option value="">—</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Amenities" hint="Comma separated" className="sm:col-span-2">
        {({ id, describedBy }) => (
          <Input
            id={id}
            name="amenities"
            aria-describedby={describedBy}
            defaultValue={listing?.amenities.join(", ")}
          />
        )}
      </Field>
      <Field
        label="Status"
        hint="Publishing an agent listing is your approval; it stays “unconfirmed” until verified."
      >
        {({ id, describedBy }) => (
          <Select
            id={id}
            name="listingStatus"
            aria-describedby={describedBy}
            defaultValue={listing?.listingStatus ?? "DRAFT"}
          >
            <option value="DRAFT">Draft</option>
            <option value="PENDING_REVIEW">Pending review</option>
            <option value="PUBLISHED">Published</option>
            <option value="ARCHIVED">Archived</option>
          </Select>
        )}
      </Field>
      <label className="flex min-h-11 items-center gap-3 self-end text-sm">
        <input
          type="checkbox"
          name="isTgControlled"
          defaultChecked={listing?.isTgControlled}
          className="size-5 accent-[var(--tv-accent)]"
        />{" "}
        TG Housing-controlled property
      </label>
    </ActionForm>
  );
}
