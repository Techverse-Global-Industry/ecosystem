import type { Metadata } from "next";
import { AlertTriangle } from "lucide-react";
import { staleListings } from "@techverse/domain-property";
import { db } from "../../../server/db.ts";
import { ago } from "../../../server/format.ts";
import { requirePageRole } from "../../../server/guard.ts";

export const metadata: Metadata = { title: "Housing administration" };

export default async function AdminHome() {
  const actor = await requirePageRole(["HOUSING_ADMIN"], "/admin");
  const [requests, onboarding, events, pendingRent, stale] = await Promise.all([
    db.propertyRequest.count({ where: { status: { notIn: ["CLOSED"] } } }),
    db.tenantOnboarding.count({ where: { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } } }),
    db.housingEvent.count({ where: { status: "SUBMITTED" } }),
    db.rentPayment.count({ where: { status: "PENDING_VERIFICATION" } }),
    staleListings(db, actor),
  ]);
  const tiles = [
    { label: "Open requests", value: requests, href: "/admin/requests" },
    { label: "Onboarding to verify", value: onboarding, href: "/admin/onboarding" },
    { label: "Events to review", value: events, href: "/admin/events" },
    {
      label: "Rent awaiting verification",
      value: pendingRent,
      href: "/admin/tenants",
      note: "Verified in TG Management",
    },
  ];
  return (
    <div className="max-w-5xl">
      <h1 className="font-display text-2xl font-bold">Overview</h1>
      <ul className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <li key={t.label}>
            <a
              href={t.href}
              className="block rounded-2xl border border-border bg-surface p-4 hover:border-border-strong"
            >
              <p className="text-xs text-text-muted">{t.label}</p>
              <p className="mt-2 font-display text-3xl font-bold tabular">{t.value}</p>
              {t.note && <p className="mt-1 text-2xs text-text-subtle">{t.note}</p>}
            </a>
          </li>
        ))}
      </ul>
      <section className="mt-10" aria-labelledby="stale">
        <h2 id="stale" className="flex items-center gap-2 font-semibold">
          <AlertTriangle className="size-4 text-warning" /> Availability not checked in 7 days
        </h2>
        {stale.length ? (
          <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-surface">
            {stale.map((s) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
              >
                <a href={`/admin/listings/${s.id}`} className="font-medium hover:text-accent">
                  {s.title}
                </a>
                <span className="text-text-muted">
                  {s.source === "AGENT" ? "Agent" : "Direct"} · checked {ago(s.lastCheckedAt)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-text-muted">
            Every published listing was checked recently.
          </p>
        )}
      </section>
    </div>
  );
}
