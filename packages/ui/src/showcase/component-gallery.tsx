"use client";
import { useState } from "react";
import { AlertTriangle, ArrowRight, Download, Inbox, Plus, Search, Trash2 } from "lucide-react";
import { Button, IconButton } from "../components/button.tsx";
import { Badge, VerificationBadge } from "../components/badge.tsx";
import { StatusBadge } from "../components/status-badge.tsx";
import { Card, CardBody, CardHeader } from "../components/card.tsx";
import { Checkbox, Field, Input, Select, Textarea } from "../components/form.tsx";
import { FilterChips } from "../components/filters.tsx";
import { DataTable, type Column } from "../components/data-table.tsx";
import { Modal } from "../components/modal.tsx";
import { Tabs } from "../components/tabs.tsx";
import { BarList, Kbd, StatTile, Timeline } from "../components/dashboard.tsx";
import { EmptyState, ErrorState, Skeleton, Spinner } from "../components/feedback.tsx";
import { CountUp, Reveal, Stagger } from "../motion/motion.tsx";

type Row = { ref: string; who: string; amount: number; status: string };
const rows: Row[] = [
  { ref: "TGH-PAY-2026-000310", who: "Mawuli K.", amount: 60000, status: "PENDING_VERIFICATION" },
  { ref: "TV-ORD-2026-000045", who: "Prince H.", amount: 15000, status: "VERIFIED" },
  { ref: "TGH-PAY-2026-000309", who: "Esther A.", amount: 45000, status: "REJECTED" },
  { ref: "TGM-TXN-2026-000812", who: "Kossi A.", amount: 22500, status: "ADJUSTED" },
];
const columns: Column<Row>[] = [
  {
    key: "ref",
    header: "Reference",
    cell: (r) => <span className="font-mono text-xs">{r.ref}</span>,
    sortValue: (r) => r.ref,
  },
  { key: "who", header: "Payer", cell: (r) => r.who, sortValue: (r) => r.who, hideOnMobile: true },
  {
    key: "amount",
    header: "Amount",
    align: "right",
    cell: (r) => `${r.amount.toLocaleString("fr-FR")} FCFA`,
    sortValue: (r) => r.amount,
  },
  {
    key: "status",
    header: "Status",
    cell: (r) => <StatusBadge status={r.status} />,
    sortValue: (r) => r.status,
  },
];

const swatches = [
  ["bg", "bg-bg"],
  ["surface", "bg-surface"],
  ["surface-2", "bg-surface-2"],
  ["border", "bg-border"],
  ["text", "bg-text"],
  ["text-muted", "bg-text-muted"],
  ["accent", "bg-accent"],
  ["accent-strong", "bg-accent-strong"],
  ["success", "bg-success"],
  ["warning", "bg-warning"],
  ["danger", "bg-danger"],
  ["info", "bg-info"],
] as const;

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-surface p-5">
      <h3 className="font-mono text-xs tracking-widest text-text-subtle uppercase">{title}</h3>
      {children}
    </div>
  );
}

/** Every core component in the active product theme (used by each app's /design route). */
export function ComponentGallery() {
  const [chips, setChips] = useState<string[]>(["available"]);
  const [tab, setTab] = useState("all");
  const [modal, setModal] = useState(false);
  const [loading, setLoading] = useState(false);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
      <Block title="Colour">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {swatches.map(([name, cls]) => (
            <div key={name} className="flex flex-col gap-1.5">
              <span className={`h-12 rounded-lg border border-border ${cls}`} />
              <span className="font-mono text-2xs text-text-muted">{name}</span>
            </div>
          ))}
        </div>
      </Block>

      <Block title="Type">
        <p className="font-display text-display-sm font-semibold tracking-tight">Display</p>
        <p className="font-display text-xl font-semibold">Heading · Title</p>
        <p className="text-base text-text">Body: clear, readable text at 16px for phones.</p>
        <p className="text-sm text-text-muted">Muted supporting text for descriptions and hints.</p>
        <p className="font-mono text-sm tabular text-text">TGM-TXN-2026-000812 · 1 250 000 FCFA</p>
      </Block>

      <Block title="Buttons">
        <div className="flex flex-wrap gap-2">
          <Button iconRight={<ArrowRight className="size-4" />}>Primary</Button>
          <Button variant="secondary" icon={<Plus className="size-4" />}>
            Secondary
          </Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger" icon={<Trash2 className="size-4" />}>
            Reject
          </Button>
          <Button loading>Saving</Button>
          <Button disabled>Disabled</Button>
          <IconButton label="Download receipt" variant="secondary">
            <Download className="size-4" />
          </IconButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary">
            Small (dense tables)
          </Button>
          <Button size="lg">Large</Button>
        </div>
      </Block>

      <Block title="Status & badges">
        <div className="flex flex-wrap gap-2">
          {[
            "PENDING_VERIFICATION",
            "VERIFIED",
            "REJECTED",
            "ADJUSTED",
            "AVAILABLE",
            "OCCUPIED",
            "AVAILABILITY_CHECKING",
            "PARTIALLY_AVAILABLE",
            "IN_PROGRESS",
            "BLOCKED",
          ].map((s) => (
            <StatusBadge key={s} status={s} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <VerificationBadge verified />
          <VerificationBadge verified={false} />
          <Badge tone="accent">New</Badge>
        </div>
      </Block>

      <Block title="Forms">
        <Field label="Amount paid (FCFA)" hint="Exactly as on your Mobile Money message." required>
          {({ id, describedBy }) => (
            <Input
              id={id}
              aria-describedby={describedBy}
              inputMode="numeric"
              placeholder="60 000"
            />
          )}
        </Field>
        <Field label="Mobile Money reference" error="This reference has already been submitted.">
          {({ id, describedBy, invalid }) => (
            <Input
              id={id}
              aria-describedby={describedBy}
              aria-invalid={invalid}
              defaultValue="MTN-889201"
            />
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Method">
            {({ id }) => (
              <Select id={id} defaultValue="momo">
                <option value="momo">Mobile Money</option>
                <option value="bank">Bank transfer</option>
                <option value="cash">Cash</option>
              </Select>
            )}
          </Field>
          <Field label="Search">
            {({ id }) => (
              <Input
                id={id}
                leading={<Search className="size-4" />}
                placeholder="Reference or name"
              />
            )}
          </Field>
        </div>
        <Field label="Notes">
          {({ id }) => <Textarea id={id} placeholder="Anything the reviewer should know" />}
        </Field>
        <Checkbox
          label="I confirm these details are correct"
          description="Evidence is reviewed by an admin before approval."
        />
      </Block>

      <Block title="Filters & tabs">
        <FilterChips
          label="Availability"
          value={chips}
          onChange={setChips}
          options={[
            { value: "available", label: "Available", count: 12 },
            { value: "verified", label: "Verified only", count: 9 },
            { value: "video", label: "Has video", count: 7 },
          ]}
        />
        <Tabs
          label="Transactions"
          value={tab}
          onChange={setTab}
          items={[
            { value: "all", label: "All", count: 128 },
            { value: "pending", label: "Pending", count: 6 },
            { value: "verified", label: "Verified" },
            { value: "rejected", label: "Rejected" },
          ]}
        />
      </Block>

      <div className="lg:col-span-2">
        <Block title="Data table (sortable · keyboard rows · loading · empty)">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => setLoading((l) => !l)}>
              {loading ? "Show rows" : "Show loading"}
            </Button>
          </div>
          <DataTable
            caption="Recent payments (sample)"
            columns={columns}
            rows={rows}
            rowKey={(r) => r.ref}
            loading={loading}
            onRowClick={() => setModal(true)}
          />
          <DataTable
            caption="Empty example"
            columns={columns}
            rows={[]}
            rowKey={(r) => r.ref}
            empty={
              <EmptyState
                icon={<Inbox className="size-5" />}
                title="No pending payments"
                description="New submissions from TG Housing and TechVerse appear here."
              />
            }
          />
        </Block>
      </div>

      <Block title="Dashboard widgets">
        <div className="grid gap-3 sm:grid-cols-2">
          <StatTile
            label="Income · this month"
            value={
              <CountUp
                value={1840000}
                format={(n) => `${Math.round(n).toLocaleString("fr-FR")} F`}
              />
            }
            delta={0.124}
            trend={[3, 4, 3.6, 5, 4.8, 6.2, 7]}
          />
          <StatTile
            label="Pending verification"
            value="6"
            delta={0.2}
            goodWhen="down"
            trend={[2, 3, 2, 4, 5, 5, 6]}
            footer="Oldest: 2 days"
          />
        </div>
        <BarList
          items={[
            { label: "Mini Service Apartment", value: 180000 },
            { label: "Project sales", value: 52000 },
            { label: "Training", value: 30000 },
          ]}
          format={(n) => `${n.toLocaleString("fr-FR")} F`}
        />
      </Block>

      <Block title="Activity timeline">
        <Timeline
          items={[
            {
              id: "1",
              title: <>Rachidi B. uploaded evidence</>,
              meta: "14:32 · TGM-TXN-2026-000812",
              tone: "neutral",
            },
            {
              id: "2",
              title: <>Kossi A. verified the transaction</>,
              meta: "14:40",
              tone: "success",
            },
            {
              id: "3",
              title: <>Receipt TGH-RCT-2026-000310 generated</>,
              meta: "14:41 · automatic",
              tone: "accent",
            },
          ]}
        />
      </Block>

      <Block title="Loading, empty & error states">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Spinner className="size-5 text-accent" />
        </div>
        <ErrorState
          icon={<AlertTriangle className="size-5" />}
          title="Couldn’t load receipts"
          description="Check your connection and try again."
          action={
            <Button size="sm" variant="secondary">
              Retry
            </Button>
          }
        />
      </Block>

      <Block title="Modal & keyboard">
        <p className="text-sm text-text-muted">
          Native dialog: focus is trapped, <Kbd>Esc</Kbd> closes, and on phones it becomes a bottom
          sheet.
        </p>
        <div>
          <Button variant="secondary" onClick={() => setModal(true)}>
            Open modal
          </Button>
        </div>
      </Block>

      <div className="lg:col-span-2">
        <Block title="Motion primitives (respect reduced motion)">
          <Stagger className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {["Reveal", "Stagger", "Count-up", "Ken Burns"].map((t) => (
              <Card key={t}>
                <CardHeader title={t} description="Enters once in view" />
                <CardBody />
              </Card>
            ))}
          </Stagger>
          <Reveal>
            <p className="text-sm text-text-muted">
              Durations: 120 / 200 / 320 / 600 ms. Easing: standard, emphasized, exit.
            </p>
          </Reveal>
        </Block>
      </div>

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title="Verify payment TGH-PAY-2026-000310"
        description="Check the evidence against the Mobile Money statement before approving."
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => setModal(false)}>
              Reject
            </Button>
            <Button onClick={() => setModal(false)}>Approve</Button>
          </>
        }
      >
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <dt className="text-text-muted">Amount</dt>
          <dd className="text-right tabular">60 000 FCFA</dd>
          <dt className="text-text-muted">Period</dt>
          <dd className="text-right">1–31 Dec 2026</dd>
          <dt className="text-text-muted">Reference</dt>
          <dd className="text-right font-mono text-xs">MTN-889201</dd>
        </dl>
      </Modal>
    </div>
  );
}
