"use client";
import { useMemo, useState } from "react";
import { ClipboardList, X } from "lucide-react";
import {
  AnimatePresence,
  Button,
  Field,
  FilterChips,
  Input,
  Modal,
  PropertyCard,
  Select,
  StatusBadge,
  Textarea,
  motion,
} from "@techverse/ui";
import { ListingPlaceholder } from "./listing-placeholder.tsx";
import { formatXof, sampleListings } from "./fixtures.ts";

const availabilityLabel = (s: string) =>
  s === "PENDING_VERIFICATION" ? "Checking availability" : undefined;

/** Listings grid + multi-property request basket (spec §10). */
export function ListingsShowcase() {
  const [filters, setFilters] = useState<string[]>([]);
  const [basket, setBasket] = useState<string[]>(["TGH-P-0001", "TGH-P-0004"]);
  const [open, setOpen] = useState(false);

  const rows = useMemo(
    () =>
      sampleListings.filter(
        (l) =>
          (!filters.includes("verified") || l.verified) &&
          (!filters.includes("video") || l.hasVideo) &&
          (!filters.includes("cotonou") || l.city === "Cotonou"),
      ),
    [filters],
  );
  const toggle = (code: string) =>
    setBasket((b) => (b.includes(code) ? b.filter((c) => c !== code) : [...b, code]));
  const selected = sampleListings.filter((l) => basket.includes(l.code));

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <FilterChips
          label="Quick filters"
          value={filters}
          onChange={setFilters}
          options={[
            {
              value: "verified",
              label: "Verified only",
              count: sampleListings.filter((l) => l.verified).length,
            },
            {
              value: "video",
              label: "Has video tour",
              count: sampleListings.filter((l) => l.hasVideo).length,
            },
            {
              value: "cotonou",
              label: "Cotonou",
              count: sampleListings.filter((l) => l.city === "Cotonou").length,
            },
          ]}
        />
        <p className="text-sm text-text-muted" aria-live="polite">
          {rows.length} of {sampleListings.length} listings
        </p>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((l) => (
          <PropertyCard
            key={l.code}
            href={`#${l.code}`}
            title={l.title}
            location={`${l.area}, ${l.city}`}
            typeLabel={l.type}
            price={formatXof(l.price)}
            period={l.period}
            facts={[l.bedrooms ? `${l.bedrooms} bedrooms` : "", l.code].filter(Boolean)}
            verified={l.verified}
            availability={
              <StatusBadge status={l.availability} label={availabilityLabel(l.availability)} />
            }
            image={
              <ListingPlaceholder
                seed={l.code}
                label={l.hasVideo ? "Video tour on the way" : "Photos on the way"}
              />
            }
            selected={basket.includes(l.code)}
            onToggleSelect={() => toggle(l.code)}
          />
        ))}
      </div>

      {/* sticky request basket */}
      <AnimatePresence>
        {basket.length > 0 && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="sticky bottom-4 z-30 mx-auto mt-8 flex max-w-xl items-center gap-3 rounded-2xl border border-border bg-bg-elevated/95 p-2 pl-4 shadow-[0_20px_50px_-20px_rgb(20_21_42/0.5)] backdrop-blur"
          >
            <ClipboardList className="size-5 text-accent" aria-hidden="true" />
            <p className="flex-1 text-sm">
              <span className="font-semibold">
                {basket.length} {basket.length === 1 ? "property" : "properties"}
              </span>
              <span className="text-text-muted"> in your request</span>
            </p>
            <Button onClick={() => setOpen(true)}>Send one request</Button>
          </motion.div>
        )}
      </AnimatePresence>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Request these properties"
        description="One request, several homes. We check each one’s availability and come back to you."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Keep browsing
            </Button>
            <Button onClick={() => setOpen(false)}>Submit request</Button>
          </>
        }
      >
        <ul className="mb-5 flex flex-col gap-2">
          {selected.map((l) => (
            <li
              key={l.code}
              className="flex items-center justify-between gap-3 rounded-xl bg-surface-2 px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{l.title}</p>
                <p className="text-xs text-text-muted">
                  {l.area} · {formatXof(l.price)}/{l.period}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Remove ${l.title}`}
                onClick={() => toggle(l.code)}
                className="grid size-11 shrink-0 place-items-center rounded-lg text-text-subtle hover:bg-surface hover:text-text"
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Your name" required>
            {({ id }) => <Input id={id} autoComplete="name" />}
          </Field>
          <Field label="Phone" required hint="Benin or Nigeria number">
            {({ id, describedBy }) => (
              <Input
                id={id}
                type="tel"
                autoComplete="tel"
                aria-describedby={describedBy}
                placeholder="+229 01 …"
              />
            )}
          </Field>
          <Field label="Best way to reach you" className="sm:col-span-2">
            {({ id }) => (
              <Select id={id} defaultValue="WHATSAPP">
                <option value="WHATSAPP">WhatsApp</option>
                <option value="PHONE">Phone call</option>
                <option value="SMS">SMS</option>
                <option value="EMAIL">Email</option>
              </Select>
            )}
          </Field>
          <Field label="Notes" className="sm:col-span-2">
            {({ id }) => <Textarea id={id} placeholder="Move-in date, budget, anything else" />}
          </Field>
        </div>
      </Modal>
    </div>
  );
}
