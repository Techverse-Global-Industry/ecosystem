import { getT } from "../../../../i18n/server.ts";
import type { Metadata } from "next";
import { TeamManager, fmt } from "@techverse/ui";
import { MAX_EVENT_CREATORS } from "@techverse/domain-events";
import { listStaff } from "@techverse/domain-staff";
import {
  addStaffAction,
  removeStaffAction,
  staffLinkAction,
} from "../../../../server/actions/team.ts";
import { db } from "../../../../server/db.ts";
import { requirePageRole } from "../../../../server/guard.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.admin.teamTitle };
}

/** Housing admins add housing admins and the event-creator accounts (D-066). */
export default async function HousingTeam() {
  const actor = await requirePageRole(["HOUSING_ADMIN"], "/admin/team");
  const [members, { t }] = await Promise.all([listStaff(db, actor, "HOUSING"), getT()]);
  const a = t.admin;
  return (
    <div>
      <h1 className="font-display text-2xl font-bold">{a.teamTitle}</h1>
      <p className="mt-1 mb-6 max-w-2xl text-text-muted">
        {fmt(a.teamLead, { n: MAX_EVENT_CREATORS })}
      </p>
      <TeamManager
        appName="TG Housing"
        members={members}
        roles={[
          { value: "HOUSING_ADMIN", label: a.roleAdmin },
          { value: "EVENT_CREATOR", label: a.roleCreator },
        ]}
        addAction={addStaffAction}
        linkAction={staffLinkAction}
        removeAction={removeStaffAction}
      />
    </div>
  );
}
