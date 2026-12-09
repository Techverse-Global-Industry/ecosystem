import js from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      "**/dist/**",
      "**/generated/**",
      "**/next-env.d.ts",
      ".pgdata/**",
      "packages/platform/db/prisma/migrations/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.node } },
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/consistent-type-imports": "error",
      "no-restricted-syntax": [
        "error",
        {
          selector: "CallExpression[callee.property.name='$executeRawUnsafe']",
          message: "Use tagged $executeRaw (parameterized).",
        },
      ],
    },
  },
  {
    // Domain packages are framework-free (backs up the dependency-cruiser rule).
    files: ["packages/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["react", "react-dom", "next", "next/*", "framer-motion", "motion"],
              message: "Domain packages are framework-free.",
            },
          ],
        },
      ],
    },
  },
  {
    // Service workers run in their own global scope (self, caches, clients).
    files: ["apps/*/public/sw.js"],
    languageOptions: { globals: { ...globals.serviceworker } },
  },
  {
    files: ["apps/{techverse,housing,management}/**/*.{ts,tsx}"],
    languageOptions: { globals: { ...globals.browser } },
  },
);
