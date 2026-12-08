import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import EmbeddedPostgres from "embedded-postgres";

const here = path.dirname(fileURLToPath(import.meta.url));
/** packages/platform/db — where the Prisma schema and migrations live. */
export const DB_PACKAGE_DIR = path.resolve(here, "../../platform/db");

export interface TestDatabase {
  /** Owner/superuser URL (runs migrations, can SET ROLE). */
  url: string;
  port: number;
  stop(): Promise<void>;
}

/** Runs `prisma migrate deploy` from packages/platform/db against `url`. */
export function migrate(url: string): void {
  const require = createRequire(path.join(DB_PACKAGE_DIR, "package.json"));
  const prismaBin = path.join(
    path.dirname(require.resolve("prisma/package.json")),
    "build/index.js",
  );
  execFileSync(process.execPath, [prismaBin, "migrate", "deploy"], {
    cwd: DB_PACKAGE_DIR,
    env: { ...process.env, DATABASE_URL: url },
    stdio: "pipe",
  });
}

/** Boots a throwaway PostgreSQL 17 (real server, not a mock) and applies all migrations. */
export async function startTestDatabase(): Promise<TestDatabase> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "techverse-pg-"));
  const port = 55_000 + Math.floor(Math.random() * 5_000);
  const pg = new EmbeddedPostgres({
    databaseDir: dir,
    user: "postgres",
    password: "postgres",
    port,
    persistent: false,
    onLog: () => {},
  });
  await pg.initialise();
  await pg.start();
  await pg.createDatabase("techverse_test");
  const url = `postgresql://postgres:postgres@127.0.0.1:${port}/techverse_test`;
  migrate(url);
  return {
    url,
    port,
    async stop() {
      await pg.stop();
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}
