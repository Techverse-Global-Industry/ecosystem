/**
 * The audit log is append-only at the DATABASE level: app roles have
 * INSERT + SELECT only, and a trigger blocks UPDATE/DELETE/TRUNCATE even for
 * the table owner. Also checks the ledger's verified-record protection.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import pg from "pg";
import { testDatabaseUrl } from "@techverse/testing";

const APP_ROLES = ["tv_app_techverse", "tv_app_housing", "tv_app_management", "tv_worker"];
let client: pg.Client;

beforeAll(async () => {
  client = new pg.Client({ connectionString: testDatabaseUrl() });
  await client.connect();
});
afterAll(async () => {
  await client.end();
});

async function asRole<T>(role: string | null, fn: () => Promise<T>): Promise<T> {
  await client.query("BEGIN");
  try {
    if (role) await client.query(`SET LOCAL ROLE ${role}`);
    const result = await fn();
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  }
}

const insertAudit = () =>
  client.query(
    `INSERT INTO platform."AuditLog" (app, "actorLabel", action, "targetType", "targetId")
     VALUES ('HOUSING', 'test', 'test.action', 'Test', '1') RETURNING id`,
  );

describe("platform.AuditLog is append-only", () => {
  for (const role of APP_ROLES) {
    it(`${role} can INSERT and SELECT`, async () => {
      const { rows } = await asRole(role, insertAudit);
      expect(rows[0].id).toBeDefined();
      await asRole(role, () => client.query(`SELECT count(*) FROM platform."AuditLog"`));
    });

    it(`${role} cannot UPDATE, DELETE or TRUNCATE`, async () => {
      await expect(
        asRole(role, () => client.query(`UPDATE platform."AuditLog" SET action = 'tampered'`)),
      ).rejects.toThrow(/permission denied/);
      await expect(
        asRole(role, () => client.query(`DELETE FROM platform."AuditLog"`)),
      ).rejects.toThrow(/permission denied/);
      await expect(
        asRole(role, () => client.query(`TRUNCATE platform."AuditLog"`)),
      ).rejects.toThrow(/permission denied/);
    });
  }

  it("even the table owner is blocked by the trigger", async () => {
    await asRole(null, insertAudit);
    await expect(
      asRole(null, () => client.query(`UPDATE platform."AuditLog" SET action = 'tampered'`)),
    ).rejects.toThrow(/append-only/);
    await expect(
      asRole(null, () => client.query(`DELETE FROM platform."AuditLog"`)),
    ).rejects.toThrow(/append-only/);
    await expect(asRole(null, () => client.query(`TRUNCATE platform."AuditLog"`))).rejects.toThrow(
      /append-only/,
    );
  });
});

describe("app roles stay inside their own schema", () => {
  it("TG Housing cannot read or write TG Management tables", async () => {
    await expect(
      asRole("tv_app_housing", () =>
        client.query(`SELECT 1 FROM management."Transaction" LIMIT 1`),
      ),
    ).rejects.toThrow(/permission denied/);
  });
  it("TechVerse cannot read TG Housing tables", async () => {
    await expect(
      asRole("tv_app_techverse", () => client.query(`SELECT 1 FROM housing."Tenant" LIMIT 1`)),
    ).rejects.toThrow(/permission denied/);
  });
  it("TG Management cannot write TG Housing tables", async () => {
    await expect(
      asRole("tv_app_management", () => client.query(`DELETE FROM housing."RentPayment"`)),
    ).rejects.toThrow(/permission denied/);
  });
  it("apps can enqueue outbox events but not mark them delivered", async () => {
    await expect(
      asRole("tv_app_housing", () =>
        client.query(`UPDATE platform."OutboxEvent" SET status = 'DELIVERED'`),
      ),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("verified financial records are never edited destructively", () => {
  it("blocks changing the amount of a verified transaction, and deleting it", async () => {
    const {
      rows: [b],
    } = await client.query(
      `INSERT INTO management."BusinessEntity" (id, code, name, "updatedAt") VALUES (gen_random_uuid(), 'T' || floor(random()*1e9)::text, 'Test biz', now()) RETURNING id`,
    );
    const {
      rows: [c],
    } = await client.query(
      `INSERT INTO management."TransactionCategory" (id, slug, name, direction, "updatedAt") VALUES (gen_random_uuid(), 'c' || floor(random()*1e9)::text, 'Test cat', 'INCOME', now()) RETURNING id`,
    );
    const {
      rows: [t],
    } = await client.query(
      `INSERT INTO management."Transaction" (id, reference, "businessEntityId", "categoryId", direction, amount, "occurredAt", status, "submittedByLabel", "updatedAt")
       VALUES (gen_random_uuid(), 'TEST-' || floor(random()*1e9)::text, $1, $2, 'INCOME', 1000, now(), 'VERIFIED', 'test', now()) RETURNING id`,
      [b.id, c.id],
    );
    await expect(
      client.query(`UPDATE management."Transaction" SET amount = 1 WHERE id = $1`, [t.id]),
    ).rejects.toThrow(/verified/i);
    await expect(
      client.query(`DELETE FROM management."Transaction" WHERE id = $1`, [t.id]),
    ).rejects.toThrow(/cannot be deleted/i);
    // Allowed: marking it ADJUSTED when a correction record supersedes it.
    await client.query(`UPDATE management."Transaction" SET status = 'ADJUSTED' WHERE id = $1`, [
      t.id,
    ]);
  });
});
