import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Workspace packages ship TypeScript source.
  transpilePackages: [
    "@techverse/ui",
    "@techverse/platform-auth",
    "@techverse/platform-contracts",
    "@techverse/platform-db",
    "@techverse/platform-storage",
    "@techverse/platform-documents",
    "@techverse/platform-notifications",
    "@techverse/platform-outbox",
    "@techverse/platform-audit",
    "@techverse/domain-catalog",
    "@techverse/domain-events",
    "@techverse/domain-ledger",
    "@techverse/domain-property",
    "@techverse/domain-tenancy",
    "@techverse/domain-ops",
  ],
  serverExternalPackages: ["@prisma/client", "@prisma/adapter-pg", "pg", "@node-rs/argon2"],
  images: { formats: ["image/avif", "image/webp"] },
  // Evidence uploads (≤10 MB) and admin resource uploads (≤200 MB) with the local driver; R2 presigned uploads later (D-036).
  experimental: { serverActions: { bodySizeLimit: "210mb" } },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default config;
