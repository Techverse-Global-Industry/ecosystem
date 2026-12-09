import { ledgerSetup, parseFilters, report, reportCsv } from "@techverse/domain-ledger";
import { renderTableReportPdf } from "@techverse/platform-documents";
import { currentActor } from "../../../../server/auth.ts";
import { db } from "../../../../server/db.ts";
import { day, fcfa } from "../../../../server/format.ts";

/** CSV or PDF export of a filtered report (spec §26). Admins only; every export is audited. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const format = url.searchParams.get("format") === "pdf" ? "PDF" : "CSV";
  const f = parseFilters(Object.fromEntries(url.searchParams));
  const actor = await currentActor();
  let data;
  try {
    data = await report(db, actor, f, format);
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const stamp = new Date().toISOString().slice(0, 10);
  const name = `tg-management-report-${f.from ?? "start"}-${f.to ?? stamp}`;
  const headers = { "cache-control": "private, no-store", "x-content-type-options": "nosniff" };
  if (format === "CSV")
    return new Response(reportCsv(data.rows), {
      headers: {
        ...headers,
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="${name}.csv"`,
      },
    });

  const setup = await ledgerSetup(db, actor);
  const scope = [
    f.business ? setup.businesses.find((b) => b.id === f.business)?.name : "All businesses",
    f.category ? setup.categories.find((c) => c.id === f.category)?.name : null,
    f.status ? f.status.toLowerCase().replace(/_/g, " ") : null,
    f.direction ? (f.direction === "INCOME" ? "income" : "expenses") : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const t = data.totals;
  const pdf = await renderTableReportPdf({
    title: "TG Management · Financial report",
    subtitle: `${f.from ? day(f.from) : "All time"} – ${f.to ? day(f.to) : day(new Date())} · ${scope} · totals count verified records only`,
    summary: [
      ["Income (verified)", fcfa(t.income)],
      ["Expenses (verified)", fcfa(t.expense)],
      ["Net", fcfa(t.net)],
      ["Pending", `${t.pendingCount} · ${fcfa(t.pendingAmount)}`],
      ["Records", String(data.rows.length)],
    ],
    columns: [
      { header: "Reference", width: 112 },
      { header: "Date", width: 64 },
      { header: "Business", width: 100 },
      { header: "Category", width: 110 },
      { header: "Party / property", width: 150 },
      { header: "Status", width: 88 },
      { header: "Source", width: 70 },
      { header: "Amount (FCFA)", width: 76, align: "right" },
    ],
    rows: data.rows.map((r) => [
      r.reference,
      r.occurredAt.toISOString().slice(0, 10),
      r.businessEntity.name,
      r.category.name,
      r.customerRef?.displayName ?? r.propertyRef?.label ?? "",
      r.status.toLowerCase().replace(/_/g, " "),
      r.sourceSystem.toLowerCase(),
      `${r.direction === "EXPENSE" ? "-" : ""}${Number(r.amount.toFixed(2)).toLocaleString("fr-FR")}`,
    ]),
    footer: `Exported by ${actor.kind === "user" ? actor.label : "system"} on ${new Date().toLocaleString("en-GB", { timeZone: "Africa/Porto-Novo" })}`,
  });
  return new Response(new Uint8Array(pdf), {
    headers: {
      ...headers,
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${name}.pdf"`,
    },
  });
}
