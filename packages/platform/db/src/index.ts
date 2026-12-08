/**
 * @techverse/platform-db — Prisma schema, migrations and client factory.
 * This file is the ONLY public entry point of the package.
 */
export * from "./generated/prisma/client.ts";
export type { Prisma } from "./generated/prisma/client.ts";
export { createDb, type Db, type Tx, type DbOrTx } from "./client.ts";
export { nextReference, REFERENCE_SEQUENCES, type ReferencePrefix } from "./references.ts";
