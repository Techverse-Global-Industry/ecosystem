import "server-only";
import path from "node:path";
import {
  createLocalStorage,
  createR2Storage,
  r2ConfigFromEnv,
  type ObjectStorage,
} from "@techverse/platform-storage";

/** Private object storage: Cloudflare R2 when its R2_* settings exist, else local disk (development). */
const r2 = r2ConfigFromEnv(process.env);
export const storage: ObjectStorage = r2
  ? createR2Storage(r2)
  : createLocalStorage(
      process.env.STORAGE_LOCAL_DIR ?? path.resolve(process.cwd(), "../../.storage"),
    );
