/**
 * SAMPLE DATA for the /design showcase only — mirrors the fictional seed
 * (packages/platform/db/prisma/seed.ts). Real pages read from the database.
 */
export const sampleProjects = [
  {
    code: "TV-PRJ-0001",
    title: "Hostel management system — reference implementation",
    department: "Computer Science",
    level: "BSc",
    category: "Source-code demonstration",
    price: 15000,
    tags: ["web", "php", "mysql"],
  },
  {
    code: "TV-PRJ-0002",
    title: "Smart energy meter with SMS alerts — design notes",
    department: "Electrical & Electronic Engineering",
    level: "BSc",
    category: "Documentation guide",
    price: 12000,
    tags: ["iot", "arduino", "gsm"],
  },
  {
    code: "TV-PRJ-0004",
    title: "Customer churn dataset (anonymised, synthetic)",
    department: "Business Administration",
    level: "MSc",
    category: "Dataset",
    price: 10000,
    tags: ["data", "ml"],
  },
];

export const sampleEvent = {
  title: "Cotonou tech meetup (demo)",
  when: "Sat 16 Jan · 17:00",
  where: "Cotonou",
};

export const formatXof = (n: number) => `${n.toLocaleString("fr-FR")} FCFA`;
