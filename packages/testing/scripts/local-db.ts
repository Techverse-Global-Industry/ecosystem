/**
 * Local development database (no Docker needed): a persistent PostgreSQL 17 in
 * ./.pgdata on port 54329. Run `pnpm db:local`, then `pnpm db:deploy && pnpm db:seed`.
 */
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import EmbeddedPostgres from "embedded-postgres";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const dir = path.join(root, ".pgdata");
const port = Number(process.env.LOCAL_PG_PORT ?? 54329);
const fresh = !fs.existsSync(path.join(dir, "PG_VERSION"));
const pg = new EmbeddedPostgres({
  databaseDir: dir,
  user: "postgres",
  password: "postgres",
  port,
  persistent: true,
});
if (fresh) await pg.initialise();
await pg.start();
if (fresh) await pg.createDatabase("techverse");
console.log(
  `Postgres running: postgresql://postgres:postgres@localhost:${port}/techverse (Ctrl+C to stop)`,
);
const stop = async () => {
  await pg.stop();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
