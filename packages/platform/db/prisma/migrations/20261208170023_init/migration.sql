-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "housing";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "identity";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "management";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "platform";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "techverse";

-- CreateEnum
CREATE TYPE "identity"."AppKey" AS ENUM ('TECHVERSE', 'HOUSING', 'MANAGEMENT');

-- CreateEnum
CREATE TYPE "identity"."AppRole" AS ENUM ('CUSTOMER', 'CONTENT_ADMIN', 'TENANT', 'EVENT_CREATOR', 'HOUSING_ADMIN', 'MANAGEMENT_ADMIN');

-- CreateEnum
CREATE TYPE "identity"."UserStatus" AS ENUM ('ACTIVE', 'LOCKED', 'DISABLED');

-- CreateEnum
CREATE TYPE "identity"."LoginOutcome" AS ENUM ('SUCCESS', 'BAD_CREDENTIALS', 'LOCKED_OUT', 'TWO_FACTOR_REQUIRED', 'TWO_FACTOR_FAILED', 'RATE_LIMITED');

-- CreateEnum
CREATE TYPE "platform"."OutboxStatus" AS ENUM ('PENDING', 'DELIVERED', 'FAILED');

-- CreateEnum
CREATE TYPE "platform"."NotificationChannel" AS ENUM ('IN_APP', 'WEB_PUSH', 'SMS', 'EMAIL', 'WHATSAPP_LINK');

-- CreateEnum
CREATE TYPE "platform"."NotificationStatus" AS ENUM ('SCHEDULED', 'SENT', 'DELIVERED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "techverse"."PublicationStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "techverse"."ProjectStatus" AS ENUM ('DRAFT', 'AVAILABLE', 'UNAVAILABLE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "techverse"."ProjectLevel" AS ENUM ('OND', 'HND', 'BSC', 'MSC', 'PHD', 'PROFESSIONAL', 'OTHER');

-- CreateEnum
CREATE TYPE "techverse"."OrderStatus" AS ENUM ('PENDING_PAYMENT', 'PENDING_VERIFICATION', 'PAID', 'REJECTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "techverse"."PaymentMethod" AS ENUM ('MOBILE_MONEY', 'BANK_TRANSFER', 'CASH', 'PROVIDER');

-- CreateEnum
CREATE TYPE "techverse"."ProductStatus" AS ENUM ('LIVE', 'BETA', 'IN_DEVELOPMENT', 'PLANNED');

-- CreateEnum
CREATE TYPE "techverse"."TvEventStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'CANCELLED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "techverse"."TvPaymentStatus" AS ENUM ('AWAITING_PROVIDER', 'PENDING_VERIFICATION', 'VERIFIED', 'REJECTED', 'FAILED');

-- CreateEnum
CREATE TYPE "housing"."PropertyType" AS ENUM ('SELF_CONTAINED', 'ROOM_AND_PARLOUR', 'APARTMENT', 'HOUSE', 'COMPLETE_BUILDING', 'LAND', 'SERVICE_APARTMENT', 'OTHER');

-- CreateEnum
CREATE TYPE "housing"."PropertySource" AS ENUM ('DIRECT', 'AGENT');

-- CreateEnum
CREATE TYPE "housing"."VerificationStatus" AS ENUM ('VERIFIED', 'UNCONFIRMED');

-- CreateEnum
CREATE TYPE "housing"."Availability" AS ENUM ('AVAILABLE', 'UNAVAILABLE', 'OCCUPIED', 'PENDING_VERIFICATION');

-- CreateEnum
CREATE TYPE "housing"."ListingStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "housing"."MediaKind" AS ENUM ('PHOTO', 'VIDEO');

-- CreateEnum
CREATE TYPE "housing"."PropertyRequestStatus" AS ENUM ('SUBMITTED', 'REVIEWING', 'AVAILABILITY_CHECKING', 'OPTIONS_CONFIRMED', 'PARTIALLY_AVAILABLE', 'NONE_AVAILABLE', 'CUSTOMER_CONTACTED', 'CLOSED');

-- CreateEnum
CREATE TYPE "housing"."RequestItemOutcome" AS ENUM ('PENDING', 'AVAILABLE', 'UNAVAILABLE');

-- CreateEnum
CREATE TYPE "housing"."ContactMethod" AS ENUM ('PHONE', 'WHATSAPP', 'SMS', 'EMAIL');

-- CreateEnum
CREATE TYPE "housing"."OnboardingStatus" AS ENUM ('SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "housing"."TenancyStatus" AS ENUM ('PENDING_VERIFICATION', 'ACTIVE', 'ENDED', 'TERMINATED');

-- CreateEnum
CREATE TYPE "housing"."RentPaymentStatus" AS ENUM ('AWAITING_PROVIDER', 'PENDING_VERIFICATION', 'VERIFIED', 'REJECTED', 'FAILED', 'ADJUSTED');

-- CreateEnum
CREATE TYPE "housing"."RentPaymentMethod" AS ENUM ('MOBILE_MONEY', 'BANK_TRANSFER', 'CASH', 'PROVIDER');

-- CreateEnum
CREATE TYPE "housing"."TenantDocumentKind" AS ENUM ('ONBOARDING_FORM', 'LEASE', 'RECEIPT', 'ID_DOCUMENT', 'OTHER');

-- CreateEnum
CREATE TYPE "housing"."HousingEventStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "management"."TransactionDirection" AS ENUM ('INCOME', 'EXPENSE');

-- CreateEnum
CREATE TYPE "management"."TransactionStatus" AS ENUM ('DRAFT', 'PENDING_VERIFICATION', 'VERIFIED', 'REJECTED', 'CANCELLED', 'ADJUSTED');

-- CreateEnum
CREATE TYPE "management"."SourceSystem" AS ENUM ('MANAGEMENT', 'TECHVERSE', 'HOUSING');

-- CreateEnum
CREATE TYPE "management"."TaskStatus" AS ENUM ('BACKLOG', 'PLANNED', 'IN_PROGRESS', 'BLOCKED', 'REVIEW', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "management"."TaskPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "management"."CommentTarget" AS ENUM ('TRANSACTION', 'TASK', 'PLAN', 'PROPERTY', 'TENANT', 'BUSINESS_ENTITY', 'OTHER');

-- CreateTable
CREATE TABLE "identity"."User" (
    "id" UUID NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "displayName" TEXT NOT NULL,
    "passwordHash" TEXT,
    "status" "identity"."UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "failedLogins" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "twoFactorSecret" TEXT,
    "twoFactorEnabledAt" TIMESTAMP(3),
    "emailVerifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."RoleMembership" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "app" "identity"."AppKey" NOT NULL,
    "role" "identity"."AppRole" NOT NULL,
    "grantedBy" UUID,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoleMembership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."Session" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "app" "identity"."AppKey" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "twoFactorVerified" BOOLEAN NOT NULL DEFAULT false,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."LoginActivity" (
    "id" UUID NOT NULL,
    "userId" UUID,
    "identifier" TEXT NOT NULL,
    "app" "identity"."AppKey" NOT NULL,
    "outcome" "identity"."LoginOutcome" NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LoginActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."PasswordResetToken" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PasswordResetToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform"."OutboxEvent" (
    "id" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "sourceApp" "identity"."AppKey" NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "platform"."OutboxStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastError" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deliveredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OutboxEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform"."ProcessedEvent" (
    "consumer" TEXT NOT NULL,
    "eventId" UUID NOT NULL,
    "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProcessedEvent_pkey" PRIMARY KEY ("consumer","eventId")
);

-- CreateTable
CREATE TABLE "platform"."AuditLog" (
    "id" BIGSERIAL NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "app" "identity"."AppKey" NOT NULL,
    "actorUserId" UUID,
    "actorLabel" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "reason" TEXT,
    "ipAddress" TEXT,
    "requestId" TEXT,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform"."Notification" (
    "id" UUID NOT NULL,
    "app" "identity"."AppKey" NOT NULL,
    "recipientUserId" UUID,
    "recipientAddress" TEXT,
    "channel" "platform"."NotificationChannel" NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT,
    "body" TEXT NOT NULL,
    "relatedType" TEXT,
    "relatedId" TEXT,
    "scheduledFor" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "platform"."NotificationStatus" NOT NULL DEFAULT 'SCHEDULED',
    "providerMessageId" TEXT,
    "deliveryResult" TEXT,
    "sentAt" TIMESTAMP(3),
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "techverse"."Department" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "faculty" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "techverse"."ProjectCategory" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "techverse"."Project" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "departmentId" UUID NOT NULL,
    "categoryId" UUID NOT NULL,
    "level" "techverse"."ProjectLevel" NOT NULL,
    "tags" TEXT[],
    "year" INTEGER,
    "version" TEXT,
    "previewText" TEXT,
    "previewImageKey" TEXT,
    "price" DECIMAL(18,2) NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'XOF',
    "status" "techverse"."ProjectStatus" NOT NULL DEFAULT 'DRAFT',
    "supportContact" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "techverse"."ProjectRelation" (
    "fromId" UUID NOT NULL,
    "toId" UUID NOT NULL,

    CONSTRAINT "ProjectRelation_pkey" PRIMARY KEY ("fromId","toId")
);

-- CreateTable
CREATE TABLE "techverse"."ProjectFile" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "fileName" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "sizeBytes" BIGINT NOT NULL,
    "checksum" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "techverse"."Order" (
    "id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "customerId" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'XOF',
    "status" "techverse"."OrderStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "techverse"."ProjectPayment" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "submittedById" UUID NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'XOF',
    "method" "techverse"."PaymentMethod" NOT NULL,
    "reference" TEXT,
    "providerRef" TEXT,
    "status" "techverse"."TvPaymentStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "verifiedById" UUID,
    "verifiedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "techverse"."ProjectPaymentEvidence" (
    "id" UUID NOT NULL,
    "paymentId" UUID NOT NULL,
    "storageKey" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "sizeBytes" BIGINT NOT NULL,
    "uploadedById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProjectPaymentEvidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "techverse"."Entitlement" (
    "id" UUID NOT NULL,
    "customerId" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),
    "revokeReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Entitlement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "techverse"."DownloadLog" (
    "id" UUID NOT NULL,
    "entitlementId" UUID NOT NULL,
    "fileId" UUID NOT NULL,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DownloadLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "techverse"."Receipt" (
    "id" UUID NOT NULL,
    "receiptNumber" TEXT NOT NULL,
    "orderId" UUID NOT NULL,
    "storageKey" TEXT,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Receipt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "techverse"."Product" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tagline" TEXT,
    "description" TEXT NOT NULL,
    "purpose" TEXT,
    "status" "techverse"."ProductStatus" NOT NULL,
    "features" TEXT[],
    "mediaKeys" TEXT[],
    "url" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "publication" "techverse"."PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "techverse"."Service" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "publication" "techverse"."PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Service_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "techverse"."Course" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "format" TEXT,
    "duration" TEXT,
    "price" DECIMAL(18,2),
    "currency" CHAR(3) NOT NULL DEFAULT 'XOF',
    "enrolUrl" TEXT,
    "publication" "techverse"."PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Course_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "techverse"."CommunityLink" (
    "id" UUID NOT NULL,
    "label" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "description" TEXT,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "publication" "techverse"."PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommunityLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "techverse"."Announcement" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "publication" "techverse"."PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Announcement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "techverse"."Event" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "organizer" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3),
    "location" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "flyerKey" TEXT,
    "registrationUrl" TEXT,
    "status" "techverse"."TvEventStatus" NOT NULL DEFAULT 'DRAFT',
    "highlightUntil" TIMESTAMP(3),
    "sourceApp" "identity"."AppKey",
    "sourceEventId" UUID,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "housing"."Property" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "type" "housing"."PropertyType" NOT NULL,
    "bedrooms" INTEGER,
    "bathrooms" INTEGER,
    "country" CHAR(2) NOT NULL DEFAULT 'BJ',
    "city" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "addressPrivate" TEXT,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "price" DECIMAL(18,2) NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'XOF',
    "pricePeriod" TEXT NOT NULL DEFAULT 'month',
    "source" "housing"."PropertySource" NOT NULL,
    "verification" "housing"."VerificationStatus" NOT NULL DEFAULT 'UNCONFIRMED',
    "availability" "housing"."Availability" NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "listingStatus" "housing"."ListingStatus" NOT NULL DEFAULT 'DRAFT',
    "amenities" TEXT[],
    "isTgControlled" BOOLEAN NOT NULL DEFAULT false,
    "lastCheckedAt" TIMESTAMP(3),
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Property_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "housing"."Unit" (
    "id" UUID NOT NULL,
    "propertyId" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "amenities" TEXT[],
    "price" DECIMAL(18,2) NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'XOF',
    "pricePeriod" TEXT NOT NULL DEFAULT 'month',
    "availability" "housing"."Availability" NOT NULL DEFAULT 'AVAILABLE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Unit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "housing"."PropertyMedia" (
    "id" UUID NOT NULL,
    "propertyId" UUID NOT NULL,
    "unitId" UUID,
    "kind" "housing"."MediaKind" NOT NULL,
    "storageKey" TEXT,
    "streamId" TEXT,
    "posterKey" TEXT,
    "durationSec" INTEGER,
    "caption" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PropertyMedia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "housing"."Agent" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "whatsapp" TEXT,
    "email" TEXT,
    "notes" TEXT,
    "commissionTerms" TEXT,
    "dateReceived" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Agent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "housing"."PropertyAgentLink" (
    "propertyId" UUID NOT NULL,
    "agentId" UUID NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isPrimary" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,

    CONSTRAINT "PropertyAgentLink_pkey" PRIMARY KEY ("propertyId","agentId")
);

-- CreateTable
CREATE TABLE "housing"."AvailabilityCheck" (
    "id" UUID NOT NULL,
    "propertyId" UUID NOT NULL,
    "agentId" UUID,
    "checkedById" UUID NOT NULL,
    "result" "housing"."Availability" NOT NULL,
    "notes" TEXT,
    "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "requestItemId" UUID,

    CONSTRAINT "AvailabilityCheck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "housing"."PropertyRequest" (
    "id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "customerUserId" UUID,
    "contactName" TEXT NOT NULL,
    "contactPhone" TEXT NOT NULL,
    "contactEmail" TEXT,
    "preferredContact" "housing"."ContactMethod" NOT NULL,
    "notes" TEXT,
    "status" "housing"."PropertyRequestStatus" NOT NULL DEFAULT 'SUBMITTED',
    "assignedToId" UUID,
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PropertyRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "housing"."PropertyRequestItem" (
    "id" UUID NOT NULL,
    "requestId" UUID NOT NULL,
    "propertyId" UUID NOT NULL,
    "outcome" "housing"."RequestItemOutcome" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PropertyRequestItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "housing"."PropertyRequestStatusChange" (
    "id" UUID NOT NULL,
    "requestId" UUID NOT NULL,
    "fromStatus" "housing"."PropertyRequestStatus",
    "toStatus" "housing"."PropertyRequestStatus" NOT NULL,
    "changedById" UUID,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PropertyRequestStatusChange_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "housing"."Tenant" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "fullName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "photoKey" TEXT,
    "idNumberEnc" TEXT,
    "emergencyContact" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tenant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "housing"."UnitQrCode" (
    "id" UUID NOT NULL,
    "unitId" UUID NOT NULL,
    "token" TEXT NOT NULL,
    "createdById" UUID NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UnitQrCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "housing"."TenantOnboarding" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "unitId" UUID NOT NULL,
    "qrCodeId" UUID,
    "formData" JSONB NOT NULL,
    "status" "housing"."OnboardingStatus" NOT NULL DEFAULT 'SUBMITTED',
    "reviewedById" UUID,
    "reviewedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "tenancyId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TenantOnboarding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "housing"."Tenancy" (
    "id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "tenantId" UUID NOT NULL,
    "unitId" UUID NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE,
    "rentAmount" DECIMAL(18,2) NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'XOF',
    "rentPeriod" TEXT NOT NULL DEFAULT 'month',
    "dueDay" INTEGER NOT NULL,
    "nextDueDate" DATE,
    "status" "housing"."TenancyStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "verifiedById" UUID,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tenancy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "housing"."RentPayment" (
    "id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "tenancyId" UUID NOT NULL,
    "periodStart" DATE NOT NULL,
    "periodEnd" DATE NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'XOF',
    "paidAt" TIMESTAMP(3) NOT NULL,
    "method" "housing"."RentPaymentMethod" NOT NULL,
    "payerReference" TEXT,
    "providerRef" TEXT,
    "status" "housing"."RentPaymentStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "submittedById" UUID NOT NULL,
    "verifiedById" UUID,
    "verifiedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "adjustsPaymentId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RentPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "housing"."PaymentEvidence" (
    "id" UUID NOT NULL,
    "paymentId" UUID NOT NULL,
    "storageKey" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "sizeBytes" BIGINT NOT NULL,
    "uploadedById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentEvidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "housing"."Receipt" (
    "id" UUID NOT NULL,
    "receiptNumber" TEXT NOT NULL,
    "paymentId" UUID NOT NULL,
    "storageKey" TEXT,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Receipt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "housing"."TenantDocument" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "tenancyId" UUID,
    "kind" "housing"."TenantDocumentKind" NOT NULL,
    "title" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "sizeBytes" BIGINT NOT NULL,
    "uploadedById" UUID NOT NULL,
    "signedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TenantDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "housing"."EventCreator" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "displayName" TEXT NOT NULL,
    "organization" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EventCreator_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "housing"."Event" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "creatorId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "organizer" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3),
    "country" CHAR(2) NOT NULL,
    "city" TEXT NOT NULL,
    "venue" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "flyerKey" TEXT,
    "registrationUrl" TEXT,
    "status" "housing"."HousingEventStatus" NOT NULL DEFAULT 'DRAFT',
    "submittedAt" TIMESTAMP(3),
    "reviewedById" UUID,
    "reviewedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "publishedAt" TIMESTAMP(3),
    "highlightUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "management"."AdminProfile" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "fullName" TEXT NOT NULL,
    "title" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "management"."BusinessEntity" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BusinessEntity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "management"."PropertyReference" (
    "id" UUID NOT NULL,
    "businessEntityId" UUID NOT NULL,
    "housingPropertyId" UUID NOT NULL,
    "housingUnitId" UUID,
    "label" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PropertyReference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "management"."CustomerReference" (
    "id" UUID NOT NULL,
    "identityUserId" UUID,
    "displayName" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomerReference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "management"."TransactionCategory" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "direction" "management"."TransactionDirection" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransactionCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "management"."Transaction" (
    "id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "businessEntityId" UUID NOT NULL,
    "categoryId" UUID NOT NULL,
    "direction" "management"."TransactionDirection" NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'XOF',
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "propertyRefId" UUID,
    "customerRefId" UUID,
    "paymentMethod" TEXT,
    "paymentReference" TEXT,
    "status" "management"."TransactionStatus" NOT NULL DEFAULT 'DRAFT',
    "sourceSystem" "management"."SourceSystem" NOT NULL DEFAULT 'MANAGEMENT',
    "sourceRecordId" TEXT,
    "sourceEventId" UUID,
    "submittedById" UUID,
    "submittedByLabel" TEXT NOT NULL,
    "verifiedById" UUID,
    "verifiedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "notes" TEXT,
    "adjustsId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Transaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "management"."TransactionEvidence" (
    "id" UUID NOT NULL,
    "transactionId" UUID NOT NULL,
    "storageKey" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "sizeBytes" BIGINT NOT NULL,
    "sourceSystem" "management"."SourceSystem" NOT NULL DEFAULT 'MANAGEMENT',
    "uploadedByLabel" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TransactionEvidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "management"."ReceiptReference" (
    "id" UUID NOT NULL,
    "transactionId" UUID NOT NULL,
    "receiptNumber" TEXT NOT NULL,
    "issuedBy" "management"."SourceSystem" NOT NULL,
    "sourceReceiptId" UUID,
    "storageKey" TEXT,
    "issuedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReceiptReference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "management"."Comment" (
    "id" UUID NOT NULL,
    "targetType" "management"."CommentTarget" NOT NULL,
    "targetId" TEXT NOT NULL,
    "authorId" UUID NOT NULL,
    "authorLabel" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "parentId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Comment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "management"."Plan" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "priority" "management"."TaskPriority" NOT NULL DEFAULT 'MEDIUM',
    "ownerId" UUID,
    "dueDate" DATE,
    "status" "management"."TaskStatus" NOT NULL DEFAULT 'PLANNED',
    "createdById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Plan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "management"."Task" (
    "id" UUID NOT NULL,
    "planId" UUID,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "priority" "management"."TaskPriority" NOT NULL DEFAULT 'MEDIUM',
    "assigneeId" UUID,
    "dueDate" DATE,
    "status" "management"."TaskStatus" NOT NULL DEFAULT 'BACKLOG',
    "businessEntityId" UUID,
    "createdById" UUID NOT NULL,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "management"."TaskAttachment" (
    "id" UUID NOT NULL,
    "taskId" UUID NOT NULL,
    "fileName" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "sizeBytes" BIGINT NOT NULL,
    "uploadedById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TaskAttachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "management"."SavedReport" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "filters" JSONB NOT NULL,
    "snapshot" JSONB,
    "createdById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SavedReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "identity"."User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_phone_key" ON "identity"."User"("phone");

-- CreateIndex
CREATE INDEX "RoleMembership_app_role_idx" ON "identity"."RoleMembership"("app", "role");

-- CreateIndex
CREATE UNIQUE INDEX "RoleMembership_userId_app_role_key" ON "identity"."RoleMembership"("userId", "app", "role");

-- CreateIndex
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "identity"."Session"("tokenHash");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "identity"."Session"("userId");

-- CreateIndex
CREATE INDEX "LoginActivity_userId_createdAt_idx" ON "identity"."LoginActivity"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "LoginActivity_identifier_createdAt_idx" ON "identity"."LoginActivity"("identifier", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PasswordResetToken_tokenHash_key" ON "identity"."PasswordResetToken"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "OutboxEvent_idempotencyKey_key" ON "platform"."OutboxEvent"("idempotencyKey");

-- CreateIndex
CREATE INDEX "OutboxEvent_status_nextAttemptAt_idx" ON "platform"."OutboxEvent"("status", "nextAttemptAt");

-- CreateIndex
CREATE INDEX "AuditLog_targetType_targetId_idx" ON "platform"."AuditLog"("targetType", "targetId");

-- CreateIndex
CREATE INDEX "AuditLog_actorUserId_occurredAt_idx" ON "platform"."AuditLog"("actorUserId", "occurredAt");

-- CreateIndex
CREATE INDEX "AuditLog_app_occurredAt_idx" ON "platform"."AuditLog"("app", "occurredAt");

-- CreateIndex
CREATE INDEX "Notification_recipientUserId_createdAt_idx" ON "platform"."Notification"("recipientUserId", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_status_scheduledFor_idx" ON "platform"."Notification"("status", "scheduledFor");

-- CreateIndex
CREATE UNIQUE INDEX "Notification_type_relatedType_relatedId_channel_scheduledFo_key" ON "platform"."Notification"("type", "relatedType", "relatedId", "channel", "scheduledFor");

-- CreateIndex
CREATE UNIQUE INDEX "Department_name_key" ON "techverse"."Department"("name");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectCategory_name_key" ON "techverse"."ProjectCategory"("name");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectCategory_slug_key" ON "techverse"."ProjectCategory"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Project_code_key" ON "techverse"."Project"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Project_slug_key" ON "techverse"."Project"("slug");

-- CreateIndex
CREATE INDEX "Project_status_departmentId_level_categoryId_idx" ON "techverse"."Project"("status", "departmentId", "level", "categoryId");

-- CreateIndex
CREATE INDEX "Project_price_idx" ON "techverse"."Project"("price");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectFile_storageKey_key" ON "techverse"."ProjectFile"("storageKey");

-- CreateIndex
CREATE UNIQUE INDEX "Order_reference_key" ON "techverse"."Order"("reference");

-- CreateIndex
CREATE INDEX "Order_customerId_createdAt_idx" ON "techverse"."Order"("customerId", "createdAt");

-- CreateIndex
CREATE INDEX "Order_status_idx" ON "techverse"."Order"("status");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectPayment_providerRef_key" ON "techverse"."ProjectPayment"("providerRef");

-- CreateIndex
CREATE INDEX "ProjectPayment_status_idx" ON "techverse"."ProjectPayment"("status");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectPaymentEvidence_storageKey_key" ON "techverse"."ProjectPaymentEvidence"("storageKey");

-- CreateIndex
CREATE UNIQUE INDEX "Entitlement_orderId_key" ON "techverse"."Entitlement"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "Entitlement_customerId_projectId_key" ON "techverse"."Entitlement"("customerId", "projectId");

-- CreateIndex
CREATE INDEX "DownloadLog_entitlementId_idx" ON "techverse"."DownloadLog"("entitlementId");

-- CreateIndex
CREATE UNIQUE INDEX "Receipt_receiptNumber_key" ON "techverse"."Receipt"("receiptNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Receipt_orderId_key" ON "techverse"."Receipt"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "Product_slug_key" ON "techverse"."Product"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Service_slug_key" ON "techverse"."Service"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Course_slug_key" ON "techverse"."Course"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Event_slug_key" ON "techverse"."Event"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Event_sourceEventId_key" ON "techverse"."Event"("sourceEventId");

-- CreateIndex
CREATE INDEX "Event_status_startsAt_idx" ON "techverse"."Event"("status", "startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "Property_code_key" ON "housing"."Property"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Property_slug_key" ON "housing"."Property"("slug");

-- CreateIndex
CREATE INDEX "Property_listingStatus_type_city_availability_idx" ON "housing"."Property"("listingStatus", "type", "city", "availability");

-- CreateIndex
CREATE INDEX "Property_price_idx" ON "housing"."Property"("price");

-- CreateIndex
CREATE UNIQUE INDEX "Unit_code_key" ON "housing"."Unit"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Unit_propertyId_name_key" ON "housing"."Unit"("propertyId", "name");

-- CreateIndex
CREATE INDEX "PropertyMedia_propertyId_sortOrder_idx" ON "housing"."PropertyMedia"("propertyId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "Agent_code_key" ON "housing"."Agent"("code");

-- CreateIndex
CREATE INDEX "AvailabilityCheck_propertyId_checkedAt_idx" ON "housing"."AvailabilityCheck"("propertyId", "checkedAt");

-- CreateIndex
CREATE UNIQUE INDEX "PropertyRequest_reference_key" ON "housing"."PropertyRequest"("reference");

-- CreateIndex
CREATE INDEX "PropertyRequest_status_createdAt_idx" ON "housing"."PropertyRequest"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PropertyRequestItem_requestId_propertyId_key" ON "housing"."PropertyRequestItem"("requestId", "propertyId");

-- CreateIndex
CREATE INDEX "PropertyRequestStatusChange_requestId_createdAt_idx" ON "housing"."PropertyRequestStatusChange"("requestId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Tenant_userId_key" ON "housing"."Tenant"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "UnitQrCode_token_key" ON "housing"."UnitQrCode"("token");

-- CreateIndex
CREATE UNIQUE INDEX "TenantOnboarding_tenancyId_key" ON "housing"."TenantOnboarding"("tenancyId");

-- CreateIndex
CREATE INDEX "TenantOnboarding_status_idx" ON "housing"."TenantOnboarding"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Tenancy_reference_key" ON "housing"."Tenancy"("reference");

-- CreateIndex
CREATE INDEX "Tenancy_unitId_status_idx" ON "housing"."Tenancy"("unitId", "status");

-- CreateIndex
CREATE INDEX "Tenancy_status_nextDueDate_idx" ON "housing"."Tenancy"("status", "nextDueDate");

-- CreateIndex
CREATE UNIQUE INDEX "RentPayment_reference_key" ON "housing"."RentPayment"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "RentPayment_providerRef_key" ON "housing"."RentPayment"("providerRef");

-- CreateIndex
CREATE INDEX "RentPayment_tenancyId_periodStart_idx" ON "housing"."RentPayment"("tenancyId", "periodStart");

-- CreateIndex
CREATE INDEX "RentPayment_status_idx" ON "housing"."RentPayment"("status");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentEvidence_storageKey_key" ON "housing"."PaymentEvidence"("storageKey");

-- CreateIndex
CREATE UNIQUE INDEX "Receipt_receiptNumber_key" ON "housing"."Receipt"("receiptNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Receipt_paymentId_key" ON "housing"."Receipt"("paymentId");

-- CreateIndex
CREATE UNIQUE INDEX "TenantDocument_storageKey_key" ON "housing"."TenantDocument"("storageKey");

-- CreateIndex
CREATE INDEX "TenantDocument_tenantId_idx" ON "housing"."TenantDocument"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "EventCreator_userId_key" ON "housing"."EventCreator"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Event_slug_key" ON "housing"."Event"("slug");

-- CreateIndex
CREATE INDEX "Event_status_startsAt_idx" ON "housing"."Event"("status", "startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "AdminProfile_userId_key" ON "management"."AdminProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "BusinessEntity_code_key" ON "management"."BusinessEntity"("code");

-- CreateIndex
CREATE UNIQUE INDEX "PropertyReference_housingPropertyId_housingUnitId_key" ON "management"."PropertyReference"("housingPropertyId", "housingUnitId");

-- CreateIndex
CREATE UNIQUE INDEX "CustomerReference_identityUserId_key" ON "management"."CustomerReference"("identityUserId");

-- CreateIndex
CREATE UNIQUE INDEX "TransactionCategory_slug_key" ON "management"."TransactionCategory"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Transaction_reference_key" ON "management"."Transaction"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "Transaction_sourceEventId_key" ON "management"."Transaction"("sourceEventId");

-- CreateIndex
CREATE INDEX "Transaction_businessEntityId_occurredAt_idx" ON "management"."Transaction"("businessEntityId", "occurredAt");

-- CreateIndex
CREATE INDEX "Transaction_status_occurredAt_idx" ON "management"."Transaction"("status", "occurredAt");

-- CreateIndex
CREATE INDEX "Transaction_categoryId_idx" ON "management"."Transaction"("categoryId");

-- CreateIndex
CREATE UNIQUE INDEX "Transaction_sourceSystem_sourceRecordId_key" ON "management"."Transaction"("sourceSystem", "sourceRecordId");

-- CreateIndex
CREATE UNIQUE INDEX "ReceiptReference_receiptNumber_key" ON "management"."ReceiptReference"("receiptNumber");

-- CreateIndex
CREATE INDEX "Comment_targetType_targetId_createdAt_idx" ON "management"."Comment"("targetType", "targetId", "createdAt");

-- CreateIndex
CREATE INDEX "Task_status_dueDate_idx" ON "management"."Task"("status", "dueDate");

-- CreateIndex
CREATE INDEX "Task_assigneeId_idx" ON "management"."Task"("assigneeId");

-- CreateIndex
CREATE UNIQUE INDEX "TaskAttachment_storageKey_key" ON "management"."TaskAttachment"("storageKey");

-- AddForeignKey
ALTER TABLE "identity"."RoleMembership" ADD CONSTRAINT "RoleMembership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "identity"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "identity"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."LoginActivity" ADD CONSTRAINT "LoginActivity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "identity"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."PasswordResetToken" ADD CONSTRAINT "PasswordResetToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "identity"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "techverse"."Project" ADD CONSTRAINT "Project_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "techverse"."Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "techverse"."Project" ADD CONSTRAINT "Project_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "techverse"."ProjectCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "techverse"."ProjectRelation" ADD CONSTRAINT "ProjectRelation_fromId_fkey" FOREIGN KEY ("fromId") REFERENCES "techverse"."Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "techverse"."ProjectRelation" ADD CONSTRAINT "ProjectRelation_toId_fkey" FOREIGN KEY ("toId") REFERENCES "techverse"."Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "techverse"."ProjectFile" ADD CONSTRAINT "ProjectFile_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "techverse"."Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "techverse"."Order" ADD CONSTRAINT "Order_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "identity"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "techverse"."Order" ADD CONSTRAINT "Order_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "techverse"."Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "techverse"."ProjectPayment" ADD CONSTRAINT "ProjectPayment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "techverse"."Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "techverse"."ProjectPaymentEvidence" ADD CONSTRAINT "ProjectPaymentEvidence_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "techverse"."ProjectPayment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "techverse"."Entitlement" ADD CONSTRAINT "Entitlement_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "identity"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "techverse"."Entitlement" ADD CONSTRAINT "Entitlement_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "techverse"."Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "techverse"."Entitlement" ADD CONSTRAINT "Entitlement_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "techverse"."Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "techverse"."DownloadLog" ADD CONSTRAINT "DownloadLog_entitlementId_fkey" FOREIGN KEY ("entitlementId") REFERENCES "techverse"."Entitlement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "techverse"."DownloadLog" ADD CONSTRAINT "DownloadLog_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "techverse"."ProjectFile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "techverse"."Receipt" ADD CONSTRAINT "Receipt_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "techverse"."Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."Unit" ADD CONSTRAINT "Unit_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "housing"."Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."PropertyMedia" ADD CONSTRAINT "PropertyMedia_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "housing"."Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."PropertyMedia" ADD CONSTRAINT "PropertyMedia_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "housing"."Unit"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."PropertyAgentLink" ADD CONSTRAINT "PropertyAgentLink_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "housing"."Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."PropertyAgentLink" ADD CONSTRAINT "PropertyAgentLink_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "housing"."Agent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."AvailabilityCheck" ADD CONSTRAINT "AvailabilityCheck_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "housing"."Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."AvailabilityCheck" ADD CONSTRAINT "AvailabilityCheck_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "housing"."Agent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."AvailabilityCheck" ADD CONSTRAINT "AvailabilityCheck_requestItemId_fkey" FOREIGN KEY ("requestItemId") REFERENCES "housing"."PropertyRequestItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."PropertyRequestItem" ADD CONSTRAINT "PropertyRequestItem_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "housing"."PropertyRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."PropertyRequestItem" ADD CONSTRAINT "PropertyRequestItem_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "housing"."Property"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."PropertyRequestStatusChange" ADD CONSTRAINT "PropertyRequestStatusChange_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "housing"."PropertyRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."Tenant" ADD CONSTRAINT "Tenant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "identity"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."UnitQrCode" ADD CONSTRAINT "UnitQrCode_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "housing"."Unit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."TenantOnboarding" ADD CONSTRAINT "TenantOnboarding_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "housing"."Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."TenantOnboarding" ADD CONSTRAINT "TenantOnboarding_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "housing"."Unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."TenantOnboarding" ADD CONSTRAINT "TenantOnboarding_tenancyId_fkey" FOREIGN KEY ("tenancyId") REFERENCES "housing"."Tenancy"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."Tenancy" ADD CONSTRAINT "Tenancy_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "housing"."Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."Tenancy" ADD CONSTRAINT "Tenancy_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "housing"."Unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."RentPayment" ADD CONSTRAINT "RentPayment_tenancyId_fkey" FOREIGN KEY ("tenancyId") REFERENCES "housing"."Tenancy"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."RentPayment" ADD CONSTRAINT "RentPayment_adjustsPaymentId_fkey" FOREIGN KEY ("adjustsPaymentId") REFERENCES "housing"."RentPayment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."PaymentEvidence" ADD CONSTRAINT "PaymentEvidence_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "housing"."RentPayment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."Receipt" ADD CONSTRAINT "Receipt_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "housing"."RentPayment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."TenantDocument" ADD CONSTRAINT "TenantDocument_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "housing"."Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."TenantDocument" ADD CONSTRAINT "TenantDocument_tenancyId_fkey" FOREIGN KEY ("tenancyId") REFERENCES "housing"."Tenancy"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."EventCreator" ADD CONSTRAINT "EventCreator_userId_fkey" FOREIGN KEY ("userId") REFERENCES "identity"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housing"."Event" ADD CONSTRAINT "Event_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "housing"."EventCreator"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "management"."AdminProfile" ADD CONSTRAINT "AdminProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "identity"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "management"."PropertyReference" ADD CONSTRAINT "PropertyReference_businessEntityId_fkey" FOREIGN KEY ("businessEntityId") REFERENCES "management"."BusinessEntity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "management"."Transaction" ADD CONSTRAINT "Transaction_businessEntityId_fkey" FOREIGN KEY ("businessEntityId") REFERENCES "management"."BusinessEntity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "management"."Transaction" ADD CONSTRAINT "Transaction_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "management"."TransactionCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "management"."Transaction" ADD CONSTRAINT "Transaction_propertyRefId_fkey" FOREIGN KEY ("propertyRefId") REFERENCES "management"."PropertyReference"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "management"."Transaction" ADD CONSTRAINT "Transaction_customerRefId_fkey" FOREIGN KEY ("customerRefId") REFERENCES "management"."CustomerReference"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "management"."Transaction" ADD CONSTRAINT "Transaction_adjustsId_fkey" FOREIGN KEY ("adjustsId") REFERENCES "management"."Transaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "management"."TransactionEvidence" ADD CONSTRAINT "TransactionEvidence_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "management"."Transaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "management"."ReceiptReference" ADD CONSTRAINT "ReceiptReference_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "management"."Transaction"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "management"."Comment" ADD CONSTRAINT "Comment_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "management"."Comment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "management"."Task" ADD CONSTRAINT "Task_planId_fkey" FOREIGN KEY ("planId") REFERENCES "management"."Plan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "management"."TaskAttachment" ADD CONSTRAINT "TaskAttachment_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "management"."Task"("id") ON DELETE CASCADE ON UPDATE CASCADE;
