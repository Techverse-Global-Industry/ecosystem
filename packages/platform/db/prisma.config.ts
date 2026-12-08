import { defineConfig } from "prisma/config";

// DATABASE_URL is the migration/owner connection. Apps connect with their
// own least-privilege roles at runtime (see infra/db/README.md).
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:54329/techverse",
  },
});
