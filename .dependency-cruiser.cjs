/**
 * Architecture boundary rules (CLAUDE.md §1a). `pnpm boundaries` fails CI on
 * any violation. Paths are resolved through pnpm workspace symlinks to their
 * real location, so `@techverse/*` imports are checked like relative ones.
 */
const DOMAIN_INTERNAL = "^packages/domain/[^/]+/src/(?!index\\.ts$)";
const PLATFORM_INTERNAL = "^packages/platform/[^/]+/src/(?!index\\.ts$)";

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    // 1. Imports point down only: apps → domain → platform.
    {
      name: "domain-must-not-import-apps",
      severity: "error",
      comment: "Domain packages never import from apps.",
      from: { path: "^packages/domain/" },
      to: { path: "^apps/" },
    },
    {
      name: "platform-must-not-import-up",
      severity: "error",
      comment: "Platform packages never import apps, domain packages or ui.",
      from: { path: "^packages/platform/" },
      to: { path: "^(apps/|packages/domain/|packages/ui/)" },
    },
    {
      name: "only-apps-use-ui",
      severity: "error",
      comment: "packages/ui is for apps only.",
      from: { path: "^packages/", pathNot: "^packages/ui/" },
      to: { path: "^packages/ui/" },
    },
    {
      name: "ui-must-not-import-domain-or-apps",
      severity: "error",
      from: { path: "^packages/ui/" },
      to: { path: "^(apps/|packages/domain/)" },
    },
    {
      name: "tooling-must-not-import-app-code",
      severity: "error",
      comment: "config/testing are dev tooling: they may use platform, never apps/domain/ui.",
      from: { path: "^packages/(config|testing)/" },
      to: { path: "^(apps/|packages/domain/|packages/ui/)" },
    },
    // 2. Apps never import from each other.
    {
      name: "apps-must-not-import-each-other",
      severity: "error",
      from: { path: "^apps/([^/]+)/" },
      to: { path: "^apps/", pathNot: "^apps/$1/" },
    },
    // 4. + 6. Single public entry point per package.
    {
      name: "domain-internals-are-private",
      severity: "error",
      comment: "Import a domain package through its src/index.ts only.",
      from: { path: "^(packages/domain/[^/]+)/" },
      to: { path: DOMAIN_INTERNAL, pathNot: "^$1/" },
    },
    {
      name: "domain-internals-are-private-outside-domain",
      severity: "error",
      from: { pathNot: "^packages/domain/" },
      to: { path: DOMAIN_INTERNAL },
    },
    {
      name: "platform-internals-are-private",
      severity: "error",
      comment: "Import a platform package through its src/index.ts only.",
      from: { path: "^(packages/platform/[^/]+)/" },
      to: { path: PLATFORM_INTERNAL, pathNot: "^$1/" },
    },
    {
      name: "platform-internals-are-private-outside-platform",
      severity: "error",
      from: { pathNot: "^packages/platform/" },
      to: { path: PLATFORM_INTERNAL },
    },
    // 5. Domain packages are framework-free.
    {
      name: "domain-is-framework-free",
      severity: "error",
      comment: "No React or Next.js in domain packages.",
      from: { path: "^packages/domain/" },
      to: {
        dependencyTypes: [
          "npm",
          "npm-dev",
          "npm-peer",
          "npm-optional",
          "npm-no-pkg",
          "npm-unknown",
        ],
        path: "node_modules/.*/(react|react-dom|next|framer-motion|motion)/",
      },
    },
    {
      name: "no-unresolvable-imports",
      severity: "error",
      comment:
        "Every import must resolve. An undeclared workspace package (e.g. a domain package imported from platform) is unresolvable by design.",
      from: {},
      to: { couldNotResolve: true },
    },
    {
      name: "no-undeclared-dependencies",
      severity: "error",
      comment: "Import only packages declared in the importing package's package.json.",
      from: { path: "^(apps|packages)/" },
      to: { dependencyTypes: ["npm-no-pkg", "npm-unknown"] },
    },
    {
      name: "no-circular",
      severity: "error",
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: "(\\.next/|/generated/|/dist/|\\.turbo/|next-env\\.d\\.ts$)" },
    tsPreCompilationDeps: true,
    combinedDependencies: true,
    preserveSymlinks: false,
    tsConfig: { fileName: "tsconfig.depcruise.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
      extensions: [".ts", ".tsx", ".js", ".mjs", ".cjs", ".json"],
    },
    reporterOptions: { text: { highlightFocused: true } },
  },
};
