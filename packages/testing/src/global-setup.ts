import type { TestProject } from "vitest/node";
import { startTestDatabase, type TestDatabase } from "./postgres.ts";

let database: TestDatabase | undefined;

/** Vitest globalSetup: one migrated Postgres per test run, exposed via inject("databaseUrl"). */
export default async function setup(project: TestProject) {
  database = await startTestDatabase();
  (project.provide as (key: string, value: string) => void)("databaseUrl", database.url);
  return async () => {
    await database?.stop();
  };
}
