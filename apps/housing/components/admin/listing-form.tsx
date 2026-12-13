import { getT } from "../../i18n/server.ts";
import { Field, Input, Select, Textarea } from "@techverse/ui";
import { PROPERTY_TYPES } from "@techverse/domain-property";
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

export async function ListingForm({
  listing,
  agents,
}: {
  listing: L | null;
  agents: { id: string; name: string }[];
}) {
  const { t } = await getT();
  const a = t.admin;
  return (
    <ActionForm
      action={saveListingAction}
      submit={listing ? a.saveListing : a.createListing}
      className="grid gap-4 sm:grid-cols-2"
    >
      {listing && <input type="hidden" name="id" value={listing.id} />}
      <Field label={a.titleField} required className="sm:col-span-2">
        {({ id }) => <Input id={id} name="title" defaultValue={listing?.title} />}
      </Field>
      <Field label={a.description} required className="sm:col-span-2">
        {({ id }) => (
          <Textarea id={id} name="description" rows={5} defaultValue={listing?.description} />
        )}
      </Field>
      <Field label={a.type}>
        {({ id }) => (
          <Select id={id} name="type" defaultValue={listing?.type ?? "APARTMENT"}>
            {PROPERTY_TYPES.map((ty) => (
              <option key={ty} value={ty}>
                {t.types[ty] ?? ty}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label={a.price} required>
        {({ id }) => (
          <Input
            id={id}
            name="price"
            inputMode="numeric"
            defaultValue={listing?.price.toFixed(0)}
          />
        )}
      </Field>
      <Field label={a.per}>
        {({ id }) => (
          <Select id={id} name="pricePeriod" defaultValue={listing?.pricePeriod ?? "month"}>
            <option value="month">{a.month}</option>
            <option value="year">{a.year}</option>
            <option value="once">{a.once}</option>
          </Select>
        )}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={a.bedrooms}>
          {({ id }) => (
            <Input
              id={id}
              name="bedrooms"
              inputMode="numeric"
              defaultValue={listing?.bedrooms ?? ""}
            />
          )}
        </Field>
        <Field label={a.bathrooms}>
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
      <Field label={a.city} required>
        {({ id }) => <Input id={id} name="city" defaultValue={listing?.city ?? "Cotonou"} />}
      </Field>
      <Field label={a.area} required>
        {({ id }) => <Input id={id} name="area" defaultValue={listing?.area} />}
      </Field>
      <Field label={a.address} hint={a.addressHint} className="sm:col-span-2">
        {({ id, describedBy }) => (
          <Input
            id={id}
            name="addressPrivate"
            aria-describedby={describedBy}
            defaultValue={listing?.addressPrivate ?? ""}
          />
        )}
      </Field>
      <Field label={a.source}>
        {({ id }) => (
          <Select id={id} name="source" defaultValue={listing?.source ?? "DIRECT"}>
            <option value="DIRECT">{a.sourceDirect}</option>
            <option value="AGENT">{a.sourceAgentOption}</option>
          </Select>
        )}
      </Field>
      <Field label={a.sourceAgentField} hint={a.sourceAgentHint}>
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
      <Field label={a.amenities} hint={a.amenitiesHint} className="sm:col-span-2">
        {({ id, describedBy }) => (
          <Input
            id={id}
            name="amenities"
            aria-describedby={describedBy}
            defaultValue={listing?.amenities.join(", ")}
          />
        )}
      </Field>
      <Field label={a.status} hint={a.statusHint}>
        {({ id, describedBy }) => (
          <Select
            id={id}
            name="listingStatus"
            aria-describedby={describedBy}
            defaultValue={listing?.listingStatus ?? "DRAFT"}
          >
            <option value="DRAFT">{a.draft}</option>
            <option value="PENDING_REVIEW">{a.pendingReview}</option>
            <option value="PUBLISHED">{a.published}</option>
            <option value="ARCHIVED">{a.archived}</option>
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
        {a.tgControlled}
      </label>
    </ActionForm>
  );
}
