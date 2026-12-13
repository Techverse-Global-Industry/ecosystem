import { getT } from "../../../i18n/server.ts";
import type { Metadata } from "next";
import { TeamManager } from "@techverse/ui";
import { listStaff } from "@techverse/domain-staff";
import { PageHeader } from "../../../components/shell/page-header.tsx";
import {
  addStaffAction,
  removeStaffAction,
  staffLinkAction,
} from "../../../server/actions/team.ts";
import { db } from "../../../server/db.ts";
import { requirePageRole } from "../../../server/guard.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.team.title };
}

/** Equal admins add and remove each other; every change is in the audit trail (D-066). */
export default async function TeamPage() {
  const actor = await requirePageRole(["MANAGEMENT_ADMIN"], "/team");
  const [members, { t }] = await Promise.all([listStaff(db, actor, "MANAGEMENT"), getT()]);
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={t.team.title} description={t.team.lead} />
      <TeamManager
        appName="TG Management"
        members={members}
        roles={[{ value: "MANAGEMENT_ADMIN", label: t.team.role }]}
        addAction={addStaffAction}
        linkAction={staffLinkAction}
        removeAction={removeStaffAction}
      />
    </div>
  );
}
