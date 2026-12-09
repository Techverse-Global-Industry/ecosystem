import type { Metadata } from "next";
import { ledgerSetup } from "@techverse/domain-ledger";
import { RecordForm } from "../../../../components/ledger/record-form.tsx";
import { PageHeader } from "../../../../components/shell/page-header.tsx";
import { db } from "../../../../server/db.ts";
import { requirePageRole } from "../../../../server/guard.ts";

export const metadata: Metadata = { title: "Record a transaction" };

export default async function NewTransactionPage() {
  const actor = await requirePageRole(["MANAGEMENT_ADMIN"], "/ledger/new");
  const s = await ledgerSetup(db, actor);
  const today = new Date(Date.now() + 3600_000).toISOString().slice(0, 10); // Benin time
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Record a transaction"
        description="It counts in reports once an admin verifies it. Income gets a TGM receipt when verified."
      />
      <RecordForm
        businesses={s.businesses.filter((b) => b.isActive)}
        categories={s.categories.filter((c) => c.isActive)}
        properties={s.properties.map((p) => ({ id: p.id, name: p.label }))}
        today={today}
      />
    </div>
  );
}
