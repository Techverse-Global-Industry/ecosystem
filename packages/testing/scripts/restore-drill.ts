/**
 * Local backup → restore drill (spec §34). Takes an online physical backup of the
 * running dev database (./.pgdata) while the apps and worker keep writing, restores
 * it into a scratch cluster on another port, verifies it with
 * `platform-db/scripts/verify-restore.ts`, then deletes the scratch copy.
 *
 * This is the same idea as a managed host's point-in-time restore: a base copy plus
 * the WAL written during the copy, replayed on start. Production drills use the
 * host's own restore (infra/db/BACKUP_RESTORE.md) with the same verification script.
 *
 *   pnpm --filter @techverse/testing restore:drill
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { printChecks, verifyRestore } from "@techverse/platform-db/verify-restore";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const dataDir = path.join(root, ".pgdata");
const port = Number(process.env.LOCAL_PG_PORT ?? 54329);
const drillPort = port + 1;
const sourceUrl = `postgresql://postgres:postgres@localhost:${port}/techverse`;
const restoredUrl = `postgresql://postgres:postgres@localhost:${drillPort}/techverse`;

// The Postgres binaries that ship with embedded-postgres for this platform.
const req = createRequire(createRequire(import.meta.url).resolve("embedded-postgres"));
const bins = (await import(req.resolve(`@embedded-postgres/${os.platform()}-${os.arch()}`))) as {
  pg_ctl: string;
};

if (!existsSync(path.join(dataDir, "PG_VERSION"))) {
  console.error("No local database in ./.pgdata — run `pnpm db:local` first.");
  process.exit(2);
}

const scratch = mkdtempSync(path.join(os.tmpdir(), "tv-restore-drill-"));
const copy = path.join(scratch, "data");
const skip = new Set(["postmaster.pid", "postmaster.opts"]);
const copyDir = (from: string, to: string) =>
  cpSync(from, to, {
    recursive: true,
    filter: (src) => !skip.has(path.basename(src)),
  });

const t0 = Date.now();
const c = new pg.Client({ connectionString: sourceUrl });
await c.connect();
let started = false;
try {
  // 1. Online backup: the database stays open for the apps and the worker.
  await c.query("SELECT pg_backup_start('techverse-restore-drill', true)");
  started = true;
  copyDir(dataDir, copy);
  const stop = await c.query<{ labelfile: string; spcmapfile: string | null }>(
    "SELECT labelfile, spcmapfile FROM pg_backup_stop(false)",
  );
  started = false;
  // 2. WAL written while copying (needed to reach a consistent state on replay).
  rmSync(path.join(copy, "pg_wal"), { recursive: true, force: true });
  copyDir(path.join(dataDir, "pg_wal"), path.join(copy, "pg_wal"));
  writeFileSync(path.join(copy, "backup_label"), stop.rows[0]!.labelfile);
  if (stop.rows[0]!.spcmapfile)
    writeFileSync(path.join(copy, "tablespace_map"), stop.rows[0]!.spcmapfile);
  console.log(`Backup taken in ${((Date.now() - t0) / 1000).toFixed(1)} s → ${copy}`);
} finally {
  if (started) await c.query("SELECT pg_backup_stop(false)").catch(() => {});
  await c.end();
}

// 3. Restore: start a second cluster on the copy; it replays the WAL and opens.
let ok = false;
try {
  execFileSync(
    bins.pg_ctl,
    [
      "-D",
      copy,
      "-o",
      `-p ${drillPort} -c archive_mode=off`,
      "-w",
      "-t",
      "60",
      "-l",
      path.join(scratch, "restore.log"),
      "start",
    ],
    { stdio: "inherit" },
  );
  console.log(
    `Restored cluster is up on port ${drillPort} after ${((Date.now() - t0) / 1000).toFixed(1)} s\n`,
  );
  // 4. Verify against the live source.
  ok = printChecks(await verifyRestore(sourceUrl, restoredUrl));
} finally {
  try {
    execFileSync(bins.pg_ctl, ["-D", copy, "-m", "fast", "-w", "stop"], { stdio: "ignore" });
  } catch {
    /* not started */
  }
  rmSync(scratch, { recursive: true, force: true });
}
console.log(`Drill finished in ${((Date.now() - t0) / 1000).toFixed(1)} s; scratch copy removed.`);
process.exit(ok ? 0 : 1);
