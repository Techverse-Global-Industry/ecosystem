-- =============================================================================
-- Least-privilege database roles, append-only audit log, reference sequences
-- and DB-level protection of verified financial records.
--
-- Group roles are NOLOGIN. Each environment creates LOGIN users that are
-- members of exactly one group (see infra/db/README.md).
-- =============================================================================

DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['tv_app_techverse', 'tv_app_housing', 'tv_app_management', 'tv_worker'] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('CREATE ROLE %I NOLOGIN', r);
    END IF;
  END LOOP;
END $$;

-- Nobody gets implicit access.
REVOKE ALL ON SCHEMA identity, platform, techverse, housing, management FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA identity, platform, techverse, housing, management FROM PUBLIC;

-- ---------------------------------------------------------------------------
-- Reference sequences (human-facing IDs such as TGM-TXN-2026-000812)
-- ---------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS techverse.order_ref_seq;
CREATE SEQUENCE IF NOT EXISTS techverse.receipt_ref_seq;
CREATE SEQUENCE IF NOT EXISTS housing.payment_ref_seq;
CREATE SEQUENCE IF NOT EXISTS housing.receipt_ref_seq;
CREATE SEQUENCE IF NOT EXISTS housing.request_ref_seq;
CREATE SEQUENCE IF NOT EXISTS management.transaction_ref_seq;

-- ---------------------------------------------------------------------------
-- Each app: full DML on its OWN schema only
-- ---------------------------------------------------------------------------
GRANT USAGE ON SCHEMA techverse TO tv_app_techverse, tv_worker;
GRANT USAGE ON SCHEMA housing TO tv_app_housing, tv_worker;
GRANT USAGE ON SCHEMA management TO tv_app_management, tv_worker;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA techverse TO tv_app_techverse;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA housing TO tv_app_housing;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA management TO tv_app_management;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA techverse TO tv_app_techverse;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA housing TO tv_app_housing;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA management TO tv_app_management;

-- The worker runs outbox consumers, which write to the consuming app's schema.
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA techverse, housing, management TO tv_worker;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA techverse, housing, management TO tv_worker;

-- ---------------------------------------------------------------------------
-- identity: shared by all apps (auth lives in platform/auth)
-- ---------------------------------------------------------------------------
GRANT USAGE ON SCHEMA identity TO tv_app_techverse, tv_app_housing, tv_app_management, tv_worker;
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA identity TO tv_app_techverse, tv_app_housing, tv_app_management;
GRANT DELETE ON identity."Session", identity."PasswordResetToken" TO tv_app_techverse, tv_app_housing, tv_app_management;
GRANT SELECT ON ALL TABLES IN SCHEMA identity TO tv_worker;

-- ---------------------------------------------------------------------------
-- platform: outbox (apps enqueue; only the worker delivers), inbox, notifications, audit
-- ---------------------------------------------------------------------------
GRANT USAGE ON SCHEMA platform TO tv_app_techverse, tv_app_housing, tv_app_management, tv_worker;
GRANT SELECT, INSERT ON platform."OutboxEvent" TO tv_app_techverse, tv_app_housing, tv_app_management;
GRANT SELECT, INSERT, UPDATE ON platform."OutboxEvent" TO tv_worker;
GRANT SELECT, INSERT ON platform."ProcessedEvent" TO tv_worker;
GRANT SELECT, INSERT, UPDATE ON platform."Notification" TO tv_app_techverse, tv_app_housing, tv_app_management, tv_worker;

-- Audit log: INSERT + SELECT only. No UPDATE, DELETE or TRUNCATE for any app role.
GRANT SELECT, INSERT ON platform."AuditLog" TO tv_app_techverse, tv_app_housing, tv_app_management, tv_worker;
GRANT USAGE, SELECT ON SEQUENCE platform."AuditLog_id_seq" TO tv_app_techverse, tv_app_housing, tv_app_management, tv_worker;
REVOKE UPDATE, DELETE, TRUNCATE ON platform."AuditLog" FROM PUBLIC, tv_app_techverse, tv_app_housing, tv_app_management, tv_worker;

-- Belt and braces: even the table owner cannot rewrite history.
CREATE OR REPLACE FUNCTION platform.audit_log_is_append_only() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'platform.AuditLog is append-only: % is not allowed', TG_OP
    USING ERRCODE = 'insufficient_privilege';
END $$;

CREATE TRIGGER audit_log_no_update_delete
  BEFORE UPDATE OR DELETE ON platform."AuditLog"
  FOR EACH ROW EXECUTE FUNCTION platform.audit_log_is_append_only();

CREATE TRIGGER audit_log_no_truncate
  BEFORE TRUNCATE ON platform."AuditLog"
  FOR EACH STATEMENT EXECUTE FUNCTION platform.audit_log_is_append_only();

-- ---------------------------------------------------------------------------
-- Verified financial records are never edited destructively (spec §14, §21).
-- Once VERIFIED, the money fields are frozen; the only allowed change is
-- status → ADJUSTED when a correction record supersedes it. Non-draft
-- records cannot be deleted.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION management.protect_verified_transaction() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.status <> 'DRAFT' THEN
      RAISE EXCEPTION 'Transaction % cannot be deleted (status %); cancel or adjust it instead', OLD.reference, OLD.status
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN OLD;
  END IF;

  IF OLD.status = 'VERIFIED' THEN
    IF NEW.amount IS DISTINCT FROM OLD.amount
       OR NEW.currency IS DISTINCT FROM OLD.currency
       OR NEW.direction IS DISTINCT FROM OLD.direction
       OR NEW."businessEntityId" IS DISTINCT FROM OLD."businessEntityId"
       OR NEW."categoryId" IS DISTINCT FROM OLD."categoryId"
       OR NEW."occurredAt" IS DISTINCT FROM OLD."occurredAt"
       OR NEW."verifiedById" IS DISTINCT FROM OLD."verifiedById"
       OR NEW."verifiedAt" IS DISTINCT FROM OLD."verifiedAt"
       OR NEW.status NOT IN ('VERIFIED', 'ADJUSTED') THEN
      RAISE EXCEPTION 'Verified transaction % cannot be edited; create an adjustment instead', OLD.reference
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
  ELSIF OLD.status IN ('REJECTED', 'CANCELLED', 'ADJUSTED') AND NEW.status IS DISTINCT FROM OLD.status THEN
    RAISE EXCEPTION 'Transaction % is closed (%)', OLD.reference, OLD.status
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER transaction_protect_verified
  BEFORE UPDATE OR DELETE ON management."Transaction"
  FOR EACH ROW EXECUTE FUNCTION management.protect_verified_transaction();

CREATE OR REPLACE FUNCTION housing.protect_verified_rent_payment() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Rent payment % cannot be deleted', OLD.reference
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  IF OLD.status = 'VERIFIED' AND (
       NEW.amount IS DISTINCT FROM OLD.amount
    OR NEW.currency IS DISTINCT FROM OLD.currency
    OR NEW."tenancyId" IS DISTINCT FROM OLD."tenancyId"
    OR NEW."periodStart" IS DISTINCT FROM OLD."periodStart"
    OR NEW."periodEnd" IS DISTINCT FROM OLD."periodEnd"
    OR NEW."paidAt" IS DISTINCT FROM OLD."paidAt"
    OR NEW.status NOT IN ('VERIFIED', 'ADJUSTED')) THEN
    RAISE EXCEPTION 'Verified rent payment % cannot be edited; create an adjustment instead', OLD.reference
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER rent_payment_protect_verified
  BEFORE UPDATE OR DELETE ON housing."RentPayment"
  FOR EACH ROW EXECUTE FUNCTION housing.protect_verified_rent_payment();

-- Comments are part of the record: never deleted by apps.
REVOKE DELETE ON management."Comment" FROM tv_app_management, tv_worker;

-- Future tables created by the migration owner get the same per-schema grants.
ALTER DEFAULT PRIVILEGES IN SCHEMA techverse GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO tv_app_techverse, tv_worker;
ALTER DEFAULT PRIVILEGES IN SCHEMA housing GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO tv_app_housing, tv_worker;
ALTER DEFAULT PRIVILEGES IN SCHEMA management GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO tv_app_management, tv_worker;
ALTER DEFAULT PRIVILEGES IN SCHEMA techverse GRANT USAGE, SELECT ON SEQUENCES TO tv_app_techverse, tv_worker;
ALTER DEFAULT PRIVILEGES IN SCHEMA housing GRANT USAGE, SELECT ON SEQUENCES TO tv_app_housing, tv_worker;
ALTER DEFAULT PRIVILEGES IN SCHEMA management GRANT USAGE, SELECT ON SEQUENCES TO tv_app_management, tv_worker;
