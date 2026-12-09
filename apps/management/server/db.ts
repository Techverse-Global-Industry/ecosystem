import "server-only";
import { createDb, type Db } from "@techverse/platform-db";
import { env } from "./env.ts";

// One client per server process (survives dev hot reloads).
const g = globalThis as unknown as { __tvDb?: Db };
export const db: Db = g.__tvDb ?? (g.__tvDb = createDb(env.DATABASE_URL));
