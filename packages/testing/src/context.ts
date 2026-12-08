import { inject } from "vitest";

/** URL of the migrated test Postgres started by `@techverse/testing/global-setup`. */
export function testDatabaseUrl(): string {
  const url = (inject as (key: string) => unknown)("databaseUrl");
  if (typeof url !== "string")
    throw new Error("Add @techverse/testing/global-setup to this package's vitest globalSetup.");
  return url;
}
