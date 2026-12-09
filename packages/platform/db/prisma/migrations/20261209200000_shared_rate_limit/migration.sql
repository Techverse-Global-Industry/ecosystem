-- Shared rate limiting for sign-in, 2FA, sign-up and password reset (D-031).
-- New, empty table: no locks on existing data.
CREATE TABLE "identity"."RateLimit" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "lastRequest" BIGINT NOT NULL,

    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "RateLimit_key_key" ON "identity"."RateLimit"("key");
CREATE INDEX "RateLimit_lastRequest_idx" ON "identity"."RateLimit"("lastRequest");

-- The three web apps count and prune; the worker never needs it.
GRANT SELECT, INSERT, UPDATE, DELETE ON "identity"."RateLimit" TO tv_app_techverse, tv_app_housing, tv_app_management;
