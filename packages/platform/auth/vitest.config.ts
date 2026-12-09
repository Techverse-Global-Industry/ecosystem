import { defineConfig, mergeConfig } from "vitest/config";
import base from "@techverse/config/vitest";

export default mergeConfig(
  base,
  defineConfig({
    test: { globalSetup: ["@techverse/testing/global-setup"], fileParallelism: false },
  }),
);
