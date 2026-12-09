-- Move identity to Better Auth's model (D-028). Dev/staging only had seed data.


-- AlterEnum
ALTER TYPE "identity"."LoginOutcome" ADD VALUE 'NO_ACCESS';

-- CreateTable
CREATE TABLE "identity"."Account" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "password" TEXT,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMP(3),
    "refreshTokenExpiresAt" TIMESTAMP(3),
    "scope" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- Keep existing credentials: copy argon2 password hashes into Account before dropping the column.
INSERT INTO "identity"."Account" ("id", "userId", "accountId", "providerId", "password", "createdAt", "updatedAt")
SELECT gen_random_uuid(), "id", "id"::text, 'credential', "passwordHash", now(), now()
FROM "identity"."User" WHERE "passwordHash" IS NOT NULL;

-- Old sessions used a different token scheme; sign everyone out.
DELETE FROM "identity"."Session";

-- AlterTable
ALTER TABLE "identity"."Session" DROP COLUMN "tokenHash",
DROP COLUMN "twoFactorVerified",
ADD COLUMN     "token" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "identity"."User" DROP COLUMN "emailVerifiedAt",
DROP COLUMN "passwordHash",
DROP COLUMN "twoFactorEnabledAt",
DROP COLUMN "twoFactorSecret",
ADD COLUMN     "emailVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "image" TEXT,
ADD COLUMN     "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "email" SET NOT NULL;

-- DropForeignKey
ALTER TABLE "identity"."PasswordResetToken" DROP CONSTRAINT "PasswordResetToken_userId_fkey";

-- (Session_tokenHash_key is dropped together with the tokenHash column above.)

-- DropTable
DROP TABLE "identity"."PasswordResetToken";

-- CreateTable
CREATE TABLE "identity"."Verification" (
    "id" UUID NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."TwoFactor" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "secret" TEXT NOT NULL,
    "backupCodes" TEXT NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT true,
    "failedVerificationCount" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),

    CONSTRAINT "TwoFactor_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Account_userId_idx" ON "identity"."Account"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Account_providerId_accountId_key" ON "identity"."Account"("providerId", "accountId");

-- CreateIndex
CREATE INDEX "Verification_identifier_idx" ON "identity"."Verification"("identifier");

-- CreateIndex
CREATE INDEX "TwoFactor_userId_idx" ON "identity"."TwoFactor"("userId");

-- CreateIndex
CREATE INDEX "TwoFactor_secret_idx" ON "identity"."TwoFactor"("secret");

-- CreateIndex
CREATE UNIQUE INDEX "Session_token_key" ON "identity"."Session"("token");

-- AddForeignKey
ALTER TABLE "identity"."Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "identity"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."TwoFactor" ADD CONSTRAINT "TwoFactor_userId_fkey" FOREIGN KEY ("userId") REFERENCES "identity"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Grants for the new identity tables (apps sign people in; the worker only reads).
GRANT SELECT, INSERT, UPDATE, DELETE ON "identity"."Account", "identity"."Verification", "identity"."TwoFactor" TO tv_app_techverse, tv_app_housing, tv_app_management;
GRANT SELECT ON "identity"."Account", "identity"."Verification", "identity"."TwoFactor" TO tv_worker;
GRANT DELETE ON "identity"."Session" TO tv_app_techverse, tv_app_housing, tv_app_management;
