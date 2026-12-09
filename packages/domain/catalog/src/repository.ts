/** Data access for the marketplace, through @techverse/platform-db. */
import type { DbOrTx, Prisma } from "@techverse/platform-db";
import { PAGE_SIZE, toMinor, type SearchParams } from "./model.ts";

const listSelect = {
  id: true,
  code: true,
  slug: true,
  title: true,
  description: true,
  level: true,
  tags: true,
  price: true,
  currency: true,
  status: true,
  year: true,
  department: { select: { id: true, name: true } },
  category: { select: { id: true, name: true, slug: true } },
  _count: { select: { files: true } },
} satisfies Prisma.ProjectSelect;

/** Build the WHERE clause. `includeHidden` only for content admins. */
export function searchWhere(p: SearchParams, includeHidden: boolean): Prisma.ProjectWhereInput {
  const and: Prisma.ProjectWhereInput[] = [];
  if (!includeHidden)
    and.push({ status: p.status === "all" ? { in: ["AVAILABLE", "UNAVAILABLE"] } : "AVAILABLE" });
  else if (p.status === "available") and.push({ status: "AVAILABLE" });
  if (p.q) {
    const words = p.q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6);
    for (const w of words) {
      and.push({
        OR: [
          { title: { contains: w, mode: "insensitive" } },
          { description: { contains: w, mode: "insensitive" } },
          { tags: { has: w } },
          { code: { equals: w.toUpperCase() } },
        ],
      });
    }
  }
  if (p.department) and.push({ departmentId: p.department });
  if (p.level) and.push({ level: p.level });
  if (p.category) and.push({ category: { slug: p.category } });
  if (p.minPrice !== undefined) and.push({ price: { gte: p.minPrice } });
  if (p.maxPrice !== undefined) and.push({ price: { lte: p.maxPrice } });
  return { AND: and };
}

const orderBy = (sort: SearchParams["sort"]): Prisma.ProjectOrderByWithRelationInput[] =>
  sort === "price-asc"
    ? [{ price: "asc" }, { id: "asc" }]
    : sort === "price-desc"
      ? [{ price: "desc" }, { id: "asc" }]
      : sort === "title"
        ? [{ title: "asc" }]
        : [{ createdAt: "desc" }, { id: "asc" }];

export async function searchProjects(db: DbOrTx, p: SearchParams, includeHidden: boolean) {
  const where = searchWhere(p, includeHidden);
  const [items, total] = await Promise.all([
    db.project.findMany({
      where,
      select: listSelect,
      orderBy: orderBy(p.sort),
      skip: (p.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.project.count({ where }),
  ]);
  return {
    items,
    total,
    page: p.page,
    pageSize: PAGE_SIZE,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export type ProjectListItem = Awaited<ReturnType<typeof searchProjects>>["items"][number];

export function findProjectBySlug(db: DbOrTx, slug: string) {
  return db.project.findUnique({
    where: { slug },
    include: {
      department: true,
      category: true,
      files: {
        select: { id: true, fileName: true, contentType: true, sizeBytes: true },
        orderBy: { createdAt: "asc" },
      },
      related: { include: { to: { select: listSelect } } },
    },
  });
}

export const facets = (db: DbOrTx) =>
  Promise.all([
    db.department.findMany({ orderBy: { name: "asc" } }),
    db.projectCategory.findMany({ orderBy: { name: "asc" } }),
  ]).then(([departments, categories]) => ({
    departments,
    categories,
  }));

export const sameAmount = (a: { toFixed(n: number): string }, b: string) =>
  toMinor(a.toFixed(2)) === toMinor(b);
