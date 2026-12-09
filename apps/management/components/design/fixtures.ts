/**
 * SAMPLE DATA for the /design showcase only. Names match the fictional seed.
 * Every figure on the page is computed from these rows, never typed in.
 */
export type Txn = {
  ref: string;
  date: string; // ISO date
  business: "TVG" | "TGH";
  category: string;
  direction: "INCOME" | "EXPENSE";
  amount: number;
  status: "PENDING_VERIFICATION" | "VERIFIED" | "REJECTED" | "DRAFT" | "ADJUSTED";
  source: "HOUSING" | "TECHVERSE" | "MANAGEMENT";
  party: string;
  property?: string;
  method: string;
  payerRef?: string;
  submittedBy: string;
  verifiedBy?: string;
};

export const admins = [
  "Kossi Agbo",
  "Afiavi Houngbo",
  "Sèna Dossou",
  "Rachidi Bello",
  "Nadège Ahouansou",
  "Tobi Adeyemi",
];

export const txns: Txn[] = [
  {
    ref: "TGM-TXN-2026-000831",
    date: "2026-12-08",
    business: "TGH",
    category: "Rent",
    direction: "INCOME",
    amount: 60000,
    status: "PENDING_VERIFICATION",
    source: "HOUSING",
    party: "Mawuli Kpadonou",
    property: "MSA · Room 2",
    method: "Mobile Money",
    payerRef: "MTN-889201",
    submittedBy: "Mawuli Kpadonou (tenant)",
  },
  {
    ref: "TGM-TXN-2026-000830",
    date: "2026-12-07",
    business: "TVG",
    category: "Project/resource sales",
    direction: "INCOME",
    amount: 15000,
    status: "PENDING_VERIFICATION",
    source: "TECHVERSE",
    party: "Prince Hounsou",
    method: "Mobile Money",
    payerRef: "MOOV-44120",
    submittedBy: "Prince Hounsou (customer)",
  },
  {
    ref: "TGM-TXN-2026-000829",
    date: "2026-12-06",
    business: "TGH",
    category: "Repairs",
    direction: "EXPENSE",
    amount: 27500,
    status: "PENDING_VERIFICATION",
    source: "MANAGEMENT",
    party: "Plumber (cash)",
    property: "Mini Service Apartment",
    method: "Cash",
    submittedBy: "Rachidi Bello",
  },
  {
    ref: "TGM-TXN-2026-000828",
    date: "2026-12-05",
    business: "TVG",
    category: "Training",
    direction: "INCOME",
    amount: 30000,
    status: "VERIFIED",
    source: "MANAGEMENT",
    party: "Workshop attendees",
    method: "Bank transfer",
    submittedBy: "Sèna Dossou",
    verifiedBy: "Kossi Agbo",
  },
  {
    ref: "TGM-TXN-2026-000827",
    date: "2026-12-04",
    business: "TGH",
    category: "Rent",
    direction: "INCOME",
    amount: 60000,
    status: "VERIFIED",
    source: "HOUSING",
    party: "Esther Adjovi",
    property: "MSA · Room 1",
    method: "Mobile Money",
    payerRef: "MTN-871150",
    submittedBy: "Esther Adjovi (tenant)",
    verifiedBy: "Afiavi Houngbo",
  },
  {
    ref: "TGM-TXN-2026-000826",
    date: "2026-12-03",
    business: "TVG",
    category: "Internet",
    direction: "EXPENSE",
    amount: 25000,
    status: "VERIFIED",
    source: "MANAGEMENT",
    party: "ISP subscription",
    method: "Mobile Money",
    submittedBy: "Tobi Adeyemi",
    verifiedBy: "Nadège Ahouansou",
  },
  {
    ref: "TGM-TXN-2026-000825",
    date: "2026-12-02",
    business: "TVG",
    category: "Project/resource sales",
    direction: "INCOME",
    amount: 12000,
    status: "VERIFIED",
    source: "TECHVERSE",
    party: "Blessing Nwosu",
    method: "Mobile Money",
    payerRef: "MTN-860017",
    submittedBy: "Blessing Nwosu (customer)",
    verifiedBy: "Sèna Dossou",
  },
  {
    ref: "TGM-TXN-2026-000824",
    date: "2026-12-02",
    business: "TGH",
    category: "Utilities",
    direction: "EXPENSE",
    amount: 18400,
    status: "VERIFIED",
    source: "MANAGEMENT",
    party: "SBEE electricity",
    property: "Mini Service Apartment",
    method: "Mobile Money",
    submittedBy: "Rachidi Bello",
    verifiedBy: "Kossi Agbo",
  },
  {
    ref: "TGM-TXN-2026-000823",
    date: "2026-12-01",
    business: "TGH",
    category: "Rent",
    direction: "INCOME",
    amount: 45000,
    status: "REJECTED",
    source: "HOUSING",
    party: "Samuel Olatunji",
    property: "Self-contained, Fidjrossè",
    method: "Mobile Money",
    payerRef: "MTN-859990",
    submittedBy: "Samuel Olatunji (tenant)",
    verifiedBy: "Afiavi Houngbo",
  },
  {
    ref: "TGM-TXN-2026-000822",
    date: "2026-12-01",
    business: "TVG",
    category: "Marketing",
    direction: "EXPENSE",
    amount: 20000,
    status: "VERIFIED",
    source: "MANAGEMENT",
    party: "Flyer printing",
    method: "Cash",
    submittedBy: "Nadège Ahouansou",
    verifiedBy: "Tobi Adeyemi",
  },
];

/** Six months of verified movement (sample). */
export const monthly = [
  { month: "Jul", income: 182000, expense: 96000 },
  { month: "Aug", income: 204000, expense: 121000 },
  { month: "Sep", income: 236000, expense: 98000 },
  { month: "Oct", income: 221000, expense: 134000 },
  { month: "Nov", income: 268000, expense: 117000 },
  { month: "Dec", income: 0, expense: 0 }, // filled from txns below
];

export const tasks = [
  {
    id: "T-1",
    title: "Choose the SMS provider for rent reminders",
    status: "BACKLOG",
    priority: "MEDIUM",
    assignee: "Kossi Agbo",
    due: "2027-01-15",
  },
  {
    id: "T-2",
    title: "Verify FedaPay / Kkiapay for automated payments",
    status: "BACKLOG",
    priority: "MEDIUM",
    assignee: "Afiavi Houngbo",
    due: "2027-01-20",
  },
  {
    id: "T-3",
    title: "Legal review: electronic signatures under Benin law",
    status: "PLANNED",
    priority: "HIGH",
    assignee: "Sèna Dossou",
    due: "2027-01-10",
  },
  {
    id: "T-4",
    title: "Test a database restore from backup",
    status: "PLANNED",
    priority: "HIGH",
    assignee: "Rachidi Bello",
    due: "2026-12-20",
  },
  {
    id: "T-5",
    title: "Film video tours for MSA rooms 1 and 3",
    status: "IN_PROGRESS",
    priority: "MEDIUM",
    assignee: "Nadège Ahouansou",
    due: "2026-12-15",
  },
  {
    id: "T-6",
    title: "Confirm Haie Vive 3-bed availability with agent",
    status: "BLOCKED",
    priority: "HIGH",
    assignee: "Tobi Adeyemi",
    due: "2026-12-10",
  },
  {
    id: "T-7",
    title: "Review November rent reconciliation",
    status: "REVIEW",
    priority: "URGENT",
    assignee: "Kossi Agbo",
    due: "2026-12-09",
  },
  {
    id: "T-8",
    title: "Publish Cotonou tech meetup",
    status: "COMPLETED",
    priority: "LOW",
    assignee: "Afiavi Houngbo",
    due: "2026-12-05",
  },
] as const;

export const fmt = (n: number) => `${n.toLocaleString("fr-FR")} F`;
export const fmtDate = (iso: string) =>
  new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** Month-to-date figures computed from the rows (verified only, like the real ledger). */
export function computeKpis(rows: Txn[]) {
  const dec = rows.filter((r) => r.date.startsWith("2026-12"));
  const verified = dec.filter((r) => r.status === "VERIFIED");
  const income = verified.filter((r) => r.direction === "INCOME").reduce((a, r) => a + r.amount, 0);
  const expense = verified
    .filter((r) => r.direction === "EXPENSE")
    .reduce((a, r) => a + r.amount, 0);
  const pending = dec.filter((r) => r.status === "PENDING_VERIFICATION");
  return {
    income,
    expense,
    net: income - expense,
    pendingCount: pending.length,
    pendingAmount: pending.reduce((a, r) => a + r.amount, 0),
  };
}
