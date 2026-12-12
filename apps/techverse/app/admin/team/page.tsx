import type { Metadata } from "next";
import { TeamManager } from "@techverse/ui";
import { listStaff } from "@techverse/domain-staff";
import { SiteHeader } from "../../../components/site/header.tsx";
import {
  addStaffAction,
  removeStaffAction,
  staffLinkAction,
} from "../../../server/actions/team.ts";
import { db } from "../../../server/db.ts";
import { requirePageRole } from "../../../server/guard.ts";

export const metadata: Metadata = { title: "Team" };

/** Content admins add the people who manage the marketplace and site content (D-066). */
export default async function TechverseTeam() {
  const actor = await requirePageRole(["CONTENT_ADMIN"], "/admin/team");
  const members = await listStaff(db, actor, "TECHVERSE");
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <a href="/admin/projects" className="text-sm text-text-muted hover:text-text">
          ← Projects
        </a>
        <h1 className="mt-3 font-display text-display-sm font-semibold">Team</h1>
        <p className="mt-1 mb-6 max-w-2xl text-text-muted">
          Content admins upload projects and resources and manage categories.
        </p>
        <TeamManager
          appName="TechVerse Global"
          members={members}
          roles={[{ value: "CONTENT_ADMIN", label: "Content admin" }]}
          addAction={addStaffAction}
          linkAction={staffLinkAction}
          removeAction={removeStaffAction}
        />
      </div>
    </main>
  );
}
