import type { Metadata } from "next";
import { TeamManager } from "@techverse/ui";
import { MAX_EVENT_CREATORS } from "@techverse/domain-events";
import { listStaff } from "@techverse/domain-staff";
import {
  addStaffAction,
  removeStaffAction,
  staffLinkAction,
} from "../../../../server/actions/team.ts";
import { db } from "../../../../server/db.ts";
import { requirePageRole } from "../../../../server/guard.ts";

export const metadata: Metadata = { title: "Team" };

/** Housing admins add housing admins and the event-creator accounts (D-066). */
export default async function HousingTeam() {
  const actor = await requirePageRole(["HOUSING_ADMIN"], "/admin/team");
  const members = await listStaff(db, actor, "HOUSING");
  return (
    <div>
      <h1 className="font-display text-2xl font-bold">Team</h1>
      <p className="mt-1 mb-6 max-w-2xl text-text-muted">
        Housing admins manage listings, tenants and payments, and must use two-factor. Event
        creators can only draft events for your approval (up to {MAX_EVENT_CREATORS}).
      </p>
      <TeamManager
        appName="TG Housing"
        members={members}
        roles={[
          { value: "HOUSING_ADMIN", label: "Housing admin" },
          { value: "EVENT_CREATOR", label: "Event creator" },
        ]}
        addAction={addStaffAction}
        linkAction={staffLinkAction}
        removeAction={removeStaffAction}
      />
    </div>
  );
}
