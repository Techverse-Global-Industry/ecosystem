import { getT } from "../../../../../i18n/server.ts";
import type { Metadata } from "next";
import { listAgents } from "@techverse/domain-property";
import { db } from "../../../../../server/db.ts";
import { requirePageRole } from "../../../../../server/guard.ts";
import { ListingForm } from "../../../../../components/admin/listing-form.tsx";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.admin.newListing };
}

export default async function NewListing() {
  const actor = await requirePageRole(["HOUSING_ADMIN"], "/admin/listings/new");
  const [agents, { t }] = await Promise.all([listAgents(db, actor), getT()]);
  return (
    <div className="max-w-3xl">
      <a href="/admin/listings" className="text-sm text-text-muted hover:text-text">
        {t.admin.backListings}
      </a>
      <h1 className="mt-2 font-display text-2xl font-bold">{t.admin.newListing}</h1>
      <div className="mt-6">
        <ListingForm listing={null} agents={agents.filter((a) => a.isActive)} />
      </div>
    </div>
  );
}
