import { getT } from "../../../../i18n/server.ts";
import type { Metadata } from "next";
import { ledgerSetup } from "@techverse/domain-ledger";
import { RecordForm } from "../../../../components/ledger/record-form.tsx";
import { PageHeader } from "../../../../components/shell/page-header.tsx";
import { db } from "../../../../server/db.ts";
import { requirePageRole } from "../../../../server/guard.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.record.title };
}

export default async function NewTransactionPage() {
  const actor = await requirePageRole(["MANAGEMENT_ADMIN"], "/ledger/new");
  const [s, { t }] = await Promise.all([ledgerSetup(db, actor), getT()]);
  const today = new Date(Date.now() + 3600_000).toISOString().slice(0, 10); // Benin time
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t.record.title} description={t.record.lead} />
      <RecordForm
        businesses={s.businesses.filter((b) => b.isActive)}
        categories={s.categories.filter((c) => c.isActive)}
        properties={s.properties.map((p) => ({ id: p.id, name: p.label }))}
        today={today}
      />
    </div>
  );
}
