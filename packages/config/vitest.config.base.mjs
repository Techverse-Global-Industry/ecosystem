/** Shared Vitest defaults for domain and platform packages (no browser). Plain object: no imports. */
export default {
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 180_000,
  },
};
