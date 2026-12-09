import type { Metadata } from "next";
import { listAgents } from "@techverse/domain-property";
import { db } from "../../../../../server/db.ts";
import { requirePageRole } from "../../../../../server/guard.ts";
import { ListingForm } from "../../../../../components/admin/listing-form.tsx";

export const metadata: Metadata = { title: "New listing" };

export default async function NewListing() {
  const actor = await requirePageRole(["HOUSING_ADMIN"], "/admin/listings/new");
  const agents = await listAgents(db, actor);
  return (
    <div className="max-w-3xl">
      <a href="/admin/listings" className="text-sm text-text-muted hover:text-text">
        ← Listings
      </a>
      <h1 className="mt-2 font-display text-2xl font-bold">New listing</h1>
      <div className="mt-6">
        <ListingForm listing={null} agents={agents.filter((a) => a.isActive)} />
      </div>
    </div>
  );
}
