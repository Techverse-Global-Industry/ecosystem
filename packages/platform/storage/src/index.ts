/**
 * @techverse/platform-storage — private object storage, upload validation and
 * safe keys. This file is the ONLY public entry point of the package.
 */
export { createLocalStorage, assertValidKey, type ObjectStorage } from "./storage.ts";
export {
  checkUpload,
  sniffType,
  safeFileName,
  newObjectKey,
  UPLOAD_POLICIES,
  type UploadPolicy,
  type UploadCheck,
  type KnownType,
} from "./validate.ts";
