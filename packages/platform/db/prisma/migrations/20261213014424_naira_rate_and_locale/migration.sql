-- AlterTable
ALTER TABLE "housing"."RentPayment" ADD COLUMN     "exchangeRate" DECIMAL(18,6),
ADD COLUMN     "paidAmount" DECIMAL(18,2),
ADD COLUMN     "paidCurrency" CHAR(3);

-- AlterTable
ALTER TABLE "identity"."User" ADD COLUMN     "locale" VARCHAR(5);

-- AlterTable
ALTER TABLE "management"."Transaction" ADD COLUMN     "exchangeRate" DECIMAL(18,6),
ADD COLUMN     "foreignAmount" DECIMAL(18,2),
ADD COLUMN     "foreignCurrency" CHAR(3);

-- AlterTable
ALTER TABLE "techverse"."ProjectPayment" ADD COLUMN     "exchangeRate" DECIMAL(18,6),
ADD COLUMN     "paidAmount" DECIMAL(18,2),
ADD COLUMN     "paidCurrency" CHAR(3);

-- CreateTable
CREATE TABLE "management"."ExchangeRate" (
    "id" UUID NOT NULL,
    "base" CHAR(3) NOT NULL DEFAULT 'XOF',
    "quote" CHAR(3) NOT NULL,
    "rate" DECIMAL(18,6) NOT NULL,
    "note" TEXT,
    "setById" UUID NOT NULL,
    "setByLabel" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExchangeRate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "techverse"."TvExchangeRate" (
    "id" UUID NOT NULL,
    "base" CHAR(3) NOT NULL,
    "quote" CHAR(3) NOT NULL,
    "rate" DECIMAL(18,6) NOT NULL,
    "effectiveAt" TIMESTAMP(3) NOT NULL,
    "sourceEventId" UUID NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TvExchangeRate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "housing"."HousingExchangeRate" (
    "id" UUID NOT NULL,
    "base" CHAR(3) NOT NULL,
    "quote" CHAR(3) NOT NULL,
    "rate" DECIMAL(18,6) NOT NULL,
    "effectiveAt" TIMESTAMP(3) NOT NULL,
    "sourceEventId" UUID NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HousingExchangeRate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ExchangeRate_base_quote_createdAt_idx" ON "management"."ExchangeRate"("base", "quote", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "TvExchangeRate_base_quote_key" ON "techverse"."TvExchangeRate"("base", "quote");

-- CreateIndex
CREATE UNIQUE INDEX "HousingExchangeRate_base_quote_key" ON "housing"."HousingExchangeRate"("base", "quote");

-- Invariants (D-071): a rate is positive; the paid-in-another-currency fields come together.
ALTER TABLE "management"."ExchangeRate" ADD CONSTRAINT "ExchangeRate_rate_positive" CHECK ("rate" > 0);
ALTER TABLE "management"."ExchangeRate" ADD CONSTRAINT "ExchangeRate_pair" CHECK ("base" <> "quote");
ALTER TABLE "techverse"."TvExchangeRate" ADD CONSTRAINT "TvExchangeRate_rate_positive" CHECK ("rate" > 0);
ALTER TABLE "housing"."HousingExchangeRate" ADD CONSTRAINT "HousingExchangeRate_rate_positive" CHECK ("rate" > 0);
ALTER TABLE "techverse"."ProjectPayment" ADD CONSTRAINT "ProjectPayment_foreign_all_or_none"
  CHECK (("paidCurrency" IS NULL) = ("paidAmount" IS NULL) AND ("paidAmount" IS NULL) = ("exchangeRate" IS NULL));
ALTER TABLE "housing"."RentPayment" ADD CONSTRAINT "RentPayment_foreign_all_or_none"
  CHECK (("paidCurrency" IS NULL) = ("paidAmount" IS NULL) AND ("paidAmount" IS NULL) = ("exchangeRate" IS NULL));
ALTER TABLE "management"."Transaction" ADD CONSTRAINT "Transaction_foreign_all_or_none"
  CHECK (("foreignCurrency" IS NULL) = ("foreignAmount" IS NULL) AND ("foreignAmount" IS NULL) = ("exchangeRate" IS NULL));
ALTER TABLE "identity"."User" ADD CONSTRAINT "User_locale_known" CHECK ("locale" IS NULL OR "locale" IN ('en', 'fr'));

-- Rate history is append-only for the app and worker roles: a new rate is a new row.
REVOKE UPDATE, DELETE ON "management"."ExchangeRate" FROM tv_app_management, tv_worker;
-- The apps only read their copy; the worker keeps it current from the contract event.
REVOKE INSERT, UPDATE, DELETE ON "techverse"."TvExchangeRate" FROM tv_app_techverse;
REVOKE INSERT, UPDATE, DELETE ON "housing"."HousingExchangeRate" FROM tv_app_housing;
