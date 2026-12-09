import "server-only";
import path from "node:path";
import { createLocalStorage, type ObjectStorage } from "@techverse/platform-storage";

/** Private object storage (local disk in development; R2 once approved — D-036). */
const root = process.env.STORAGE_LOCAL_DIR ?? path.resolve(process.cwd(), "../../.storage");
export const storage: ObjectStorage = createLocalStorage(root);
