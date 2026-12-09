/**
 * Published public content for TechVerse Global (spec §4): products, services,
 * courses/training, community links and announcements. Only PUBLISHED rows are
 * ever returned; nothing is invented when a table is empty.
 */
import type { Db } from "@techverse/platform-db";

export const listProducts = (db: Db) =>
  db.product.findMany({
    where: { publication: "PUBLISHED" },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
export const getProduct = (db: Db, slug: string) =>
  db.product.findFirst({ where: { slug, publication: "PUBLISHED" } });
export const listServices = (db: Db) =>
  db.service.findMany({
    where: { publication: "PUBLISHED" },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
export const listCourses = (db: Db) =>
  db.course.findMany({ where: { publication: "PUBLISHED" }, orderBy: { title: "asc" } });
export const listCommunityLinks = (db: Db) =>
  db.communityLink.findMany({
    where: { publication: "PUBLISHED" },
    orderBy: [{ isPrimary: "desc" }, { label: "asc" }],
  });
export const activeAnnouncements = (db: Db, now = new Date()) =>
  db.announcement.findMany({
    where: {
      publication: "PUBLISHED",
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      publishedAt: { lte: now },
    },
    orderBy: { publishedAt: "desc" },
    take: 3,
  });

/** Newest available resources for the home page. */
export const featuredProjects = (db: Db, take = 6) =>
  db.project.findMany({
    where: { status: "AVAILABLE" },
    orderBy: { createdAt: "desc" },
    take,
    select: {
      id: true,
      code: true,
      slug: true,
      title: true,
      level: true,
      tags: true,
      price: true,
      currency: true,
      status: true,
      department: { select: { name: true } },
      category: { select: { name: true, slug: true } },
    },
  });

export const catalogStats = async (db: Db) => {
  const [projects, departments] = await Promise.all([
    db.project.count({ where: { status: "AVAILABLE" } }),
    db.department.count(),
  ]);
  return { projects, departments };
};
