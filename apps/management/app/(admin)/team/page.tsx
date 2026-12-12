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

export const metadata: Metadata = { title: "Team" };

/** Equal admins add and remove each other; every change is in the audit trail (D-066). */
export default async function TeamPage() {
  const actor = await requirePageRole(["MANAGEMENT_ADMIN"], "/team");
  const members = await listStaff(db, actor, "MANAGEMENT");
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Team"
        description="Every TG Management admin has the same powers. Add someone to give them access; they set their own password and must turn on two-factor before they can do anything."
      />
      <TeamManager
        appName="TG Management"
        members={members}
        roles={[{ value: "MANAGEMENT_ADMIN", label: "TG Management admin" }]}
        addAction={addStaffAction}
        linkAction={staffLinkAction}
        removeAction={removeStaffAction}
      />
    </div>
  );
}
