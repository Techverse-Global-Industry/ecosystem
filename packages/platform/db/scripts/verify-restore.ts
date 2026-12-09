/**
 * Restore check (spec §34: "a backup that has never been tested is not a reliable recovery plan").
 *
 * Compares a restored database with its source and proves the safety rails survived:
 * same tables, same rows, same migrations, same ledger totals, same reference sequences,
 * the least-privilege roles, and an audit log that still refuses UPDATE and DELETE.
 * It only reads, and every write it attempts is inside a transaction that is rolled back.
 *
 *   SOURCE_DATABASE_URL=… RESTORED_DATABASE_URL=… pnpm --filter @techverse/platform-db restore:verify
 *
 * Exit code 0 = restore is good. Used by the local drill and for the staging/prod drills (infra/db/BACKUP_RESTORE.md).
 */
import pg from "pg";

const SCHEMAS = ["identity", "platform", "techverse", "housing", "management"];
/** Written continuously by the worker and sign-ins; a few rows of drift is expected, not a failure. */
const VOLATILE = new Set([
  "platform.OutboxEvent",
  "platform.ProcessedEvent",
  "management.HousingSnapshot",
  "identity.Session",
  "identity.LoginActivity",
  "identity.RateLimit",
  "platform.Notification",
  "platform.AuditLog",
]);
const ROLES = ["tv_app_techverse", "tv_app_housing", "tv_app_management", "tv_worker"];

type Check = { ok: boolean; warn?: boolean; label: string; detail?: string };

async function tables(c: pg.Client) {
  const r = await c.query<{ s: string; t: string }>(
    `SELECT table_schema AS s, table_name AS t FROM information_schema.tables
     WHERE table_type = 'BASE TABLE' AND table_schema = ANY($1) ORDER BY 1, 2`,
    [SCHEMAS],
  );
  return r.rows.map((x) => `${x.s}.${x.t}`);
}

async function count(c: pg.Client, qualified: string) {
  const [s, t] = qualified.split(".");
  const r = await c.query<{ n: string }>(`SELECT count(*)::text AS n FROM "${s}"."${t}"`);
  return Number(r.rows[0]!.n);
}

const ledger = (c: pg.Client) =>
  c
    .query<{ direction: string; status: string; n: string; total: string }>(
      `SELECT direction, status, count(*)::text AS n, coalesce(sum(amount), 0)::text AS total
       FROM management."Transaction" GROUP BY 1, 2 ORDER BY 1, 2`,
    )
    .then((r) => JSON.stringify(r.rows));

const sequences = (c: pg.Client) =>
  c
    .query<{ name: string; last: string | null }>(
      `SELECT schemaname || '.' || sequencename AS name, last_value::text AS last
       FROM pg_sequences WHERE schemaname = ANY($1) ORDER BY 1`,
      [SCHEMAS],
    )
    .then((r) => r.rows);

const migrations = (c: pg.Client) =>
  c
    .query<{ migration_name: string }>(
      `SELECT migration_name FROM public."_prisma_migrations"
       WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY 1`,
    )
    .then((r) => r.rows.map((x) => x.migration_name));

/**
 * Try a statement that must be refused by a permission check (42501) or the audit
 * trigger (P0001). Any other error, such as a missing table, is not a pass. Always rolled back.
 */
async function refused(c: pg.Client, sql: string, role?: string) {
  await c.query("BEGIN");
  try {
    if (role) await c.query(`SET LOCAL ROLE ${role}`);
    await c.query(sql);
    return false;
  } catch (e) {
    return ["42501", "P0001"].includes((e as { code?: string }).code ?? "");
  } finally {
    await c.query("ROLLBACK");
  }
}

export async function verifyRestore(sourceUrl: string, restoredUrl: string): Promise<Check[]> {
  const src = new pg.Client({ connectionString: sourceUrl });
  const dst = new pg.Client({ connectionString: restoredUrl });
  await src.connect();
  await dst.connect();
  const checks: Check[] = [];
  /** One section of checks; a query error fails that section instead of aborting the run. */
  const step = async (label: string, fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e) {
      checks.push({ ok: false, label, detail: (e as Error).message });
    }
  };
  let ts: string[] = [];
  let td: string[] = [];
  try {
    await step("tables", async () => {
      [ts, td] = [await tables(src), await tables(dst)];
      const missing = ts.filter((t) => !td.includes(t));
      checks.push({
        ok: missing.length === 0 && ts.length === td.length,
        label: `tables present (${td.length}/${ts.length})`,
        detail: missing.length ? `missing: ${missing.join(", ")}` : undefined,
      });
    });
    await step("row counts", async () => {
      let rows = 0;
      for (const t of ts.filter((x) => td.includes(x))) {
        const [a, b] = [await count(src, t), await count(dst, t)];
        rows += b;
        if (a !== b)
          checks.push({
            ok: VOLATILE.has(t),
            warn: VOLATILE.has(t),
            label: `row count ${t}`,
            detail: `source ${a}, restored ${b}${VOLATILE.has(t) ? " (written continuously)" : ""}`,
          });
      }
      checks.push({ ok: true, label: `row counts compared (${rows} rows restored)` });
    });
    await step("migrations", async () => {
      const [ms, md] = [await migrations(src), await migrations(dst)];
      checks.push({
        ok: JSON.stringify(ms) === JSON.stringify(md),
        label: `migrations match (${md.length})`,
      });
    });
    await step("ledger totals", async () => {
      checks.push({
        ok: (await ledger(src)) === (await ledger(dst)),
        label: "ledger totals by direction and status match",
      });
    });
    await step("reference sequences", async () => {
      const [ss, sd] = [await sequences(src), await sequences(dst)];
      const behind = ss.filter((s) => {
        const d = sd.find((x) => x.name === s.name);
        return !d || Number(d.last ?? 0) < Number(s.last ?? 0);
      });
      checks.push({
        ok: behind.length === 0,
        label: "reference sequences restored (no reused TGM/TGH/TV numbers)",
        detail: behind.length ? behind.map((b) => b.name).join(", ") : undefined,
      });
    });
    await step("roles", async () => {
      const roles = await dst.query<{ rolname: string }>(
        `SELECT rolname FROM pg_roles WHERE rolname = ANY($1)`,
        [ROLES],
      );
      checks.push({
        ok: roles.rowCount === ROLES.length,
        label: `least-privilege roles present (${roles.rowCount}/${ROLES.length})`,
      });
    });
    await step("audit log", async () => {
      const audit = `platform."AuditLog"`;
      const some = `(SELECT min(id) FROM ${audit})`;
      checks.push({
        ok:
          (await refused(dst, `UPDATE ${audit} SET action = action WHERE id = ${some}`)) &&
          (await refused(dst, `DELETE FROM ${audit} WHERE id = ${some}`)),
        label: "audit log still append-only (owner refused by trigger)",
      });
      checks.push({
        ok: await refused(
          dst,
          `UPDATE ${audit} SET action = action WHERE id = ${some}`,
          "tv_app_management",
        ),
        label: "audit log still append-only (app role has no UPDATE grant)",
      });
    });
  } finally {
    await src.end();
    await dst.end();
  }
  return checks;
}

export function printChecks(checks: Check[]) {
  for (const c of checks)
    console.log(
      `${c.ok ? (c.warn ? "WARN" : "PASS") : "FAIL"}  ${c.label}${c.detail ? ` — ${c.detail}` : ""}`,
    );
  const ok = checks.every((c) => c.ok);
  console.log(ok ? "\nRestore verified." : "\nRestore FAILED verification.");
  return ok;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const s = process.env.SOURCE_DATABASE_URL;
  const r = process.env.RESTORED_DATABASE_URL;
  if (!s || !r) {
    console.error("Set SOURCE_DATABASE_URL and RESTORED_DATABASE_URL.");
    process.exit(2);
  }
  process.exit(printChecks(await verifyRestore(s, r)) ? 0 : 1);
}
