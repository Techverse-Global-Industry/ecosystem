import { CalendarClock, FileText, Receipt, Upload } from "lucide-react";
import { Button, StatusBadge } from "@techverse/ui";

/** Tenant dashboard snapshot (working screen, not marketing). Sample data. */
export function TenantPreview() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="rounded-3xl bg-[linear-gradient(135deg,#12129e_0%,#090985_60%,#1a7f8e_140%)] p-6 text-white">
        <p className="text-sm text-white/75">Good morning, Mawuli</p>
        <p className="mt-1 text-sm text-white/75">TG Mini Service Apartment · Room 2</p>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs tracking-widest text-white/65 uppercase">Next rent due</p>
            <p className="mt-1 font-display text-4xl font-bold tabular">60 000 F</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-white/85">
              <CalendarClock className="size-4" aria-hidden="true" /> 1 January 2027
            </p>
          </div>
          <Button variant="glass" size="lg" icon={<Upload className="size-4" />}>
            Submit payment
          </Button>
        </div>
      </div>
      <div className="flex flex-col divide-y divide-border rounded-3xl border border-border bg-surface">
        {[
          {
            icon: Receipt,
            title: "Receipt TGH-RCT-2026-000298",
            meta: "November rent · 60 000 F",
            status: "VERIFIED",
          },
          {
            icon: Receipt,
            title: "December payment",
            meta: "Submitted 2 Dec · MTN-889201",
            status: "PENDING_VERIFICATION",
          },
          {
            icon: FileText,
            title: "Tenancy agreement",
            meta: "PDF · signed March 2026",
            status: null,
          },
        ].map(({ icon: Icon, title, meta, status }) => (
          <div key={title} className="flex items-center gap-3 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-2 text-text-muted">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{title}</p>
              <p className="truncate text-xs text-text-muted">{meta}</p>
            </div>
            {status && <StatusBadge status={status} />}
          </div>
        ))}
      </div>
    </div>
  );
}
