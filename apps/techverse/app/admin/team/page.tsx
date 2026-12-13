import { getT } from "../../../i18n/server.ts";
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

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.admin.team };
}

/** Content admins add the people who manage the marketplace and site content (D-066). */
export default async function TechverseTeam() {
  const actor = await requirePageRole(["CONTENT_ADMIN"], "/admin/team");
  const [members, { t }] = await Promise.all([listStaff(db, actor, "TECHVERSE"), getT()]);
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <a href="/admin/projects" className="text-sm text-text-muted hover:text-text">
          {t.admin.back}
        </a>
        <h1 className="mt-3 font-display text-display-sm font-semibold">{t.admin.team}</h1>
        <p className="mt-1 mb-6 max-w-2xl text-text-muted">{t.admin.teamLead}</p>
        <TeamManager
          appName="TechVerse Global"
          members={members}
          roles={[{ value: "CONTENT_ADMIN", label: t.admin.roleContent }]}
          addAction={addStaffAction}
          linkAction={staffLinkAction}
          removeAction={removeStaffAction}
        />
      </div>
    </main>
  );
}
