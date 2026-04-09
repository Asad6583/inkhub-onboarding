-- ═══════════════════════════════════════════════════════════════
-- Onboarding Module — Migration (no policies)
-- ═══════════════════════════════════════════════════════════════

-- Application type enum
DO $$ BEGIN
  CREATE TYPE application_type AS ENUM ('guest_artist', 'trial_artist', 'new_employee');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- Application status enum
DO $$ BEGIN
  CREATE TYPE application_status AS ENUM ('pending', 'in_progress', 'completed', 'approved', 'rejected');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- Document type enum
DO $$ BEGIN
  CREATE TYPE onboarding_document_type AS ENUM (
    'w9', 'w4', 'i9', 'direct_deposit', 'bbp', 'tattoo_license',
    'state_license', 'id_upload', 'signature'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- ── onboarding_applications ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS onboarding_applications (
  id                       BIGSERIAL PRIMARY KEY,
  name                     TEXT NOT NULL,
  email                    TEXT NOT NULL,
  phone                    TEXT NOT NULL,
  application_type         application_type NOT NULL,
  status                   application_status NOT NULL DEFAULT 'pending',
  progress_step            INT NOT NULL DEFAULT 0,
  resume_token             UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  admin_notes              TEXT,
  first_reminder_sent_at   TIMESTAMPTZ,
  last_reminder_sent_at    TIMESTAMPTZ,
  reminder_count           INT NOT NULL DEFAULT 0,
  completed_at             TIMESTAMPTZ,
  notified_melissa_at      TIMESTAMPTZ,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_onb_app_email        ON onboarding_applications(email);
CREATE INDEX IF NOT EXISTS idx_onb_app_token        ON onboarding_applications(resume_token);
CREATE INDEX IF NOT EXISTS idx_onb_app_status       ON onboarding_applications(status);

-- ── onboarding_documents ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS onboarding_documents (
  id               BIGSERIAL PRIMARY KEY,
  application_id   BIGINT NOT NULL REFERENCES onboarding_applications(id) ON DELETE CASCADE,
  document_type    onboarding_document_type NOT NULL,
  storage_path     TEXT NOT NULL,
  original_name    TEXT,
  file_size        BIGINT,
  uploaded_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (application_id, document_type)
);

CREATE INDEX IF NOT EXISTS idx_onb_doc_app_id ON onboarding_documents(application_id);

-- ── onboarding_activity_logs ────────────────────────────────────
CREATE TABLE IF NOT EXISTS onboarding_activity_logs (
  id               BIGSERIAL PRIMARY KEY,
  application_id   BIGINT NOT NULL REFERENCES onboarding_applications(id) ON DELETE CASCADE,
  action           TEXT NOT NULL,
  details          JSONB,
  actor            TEXT DEFAULT 'applicant',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_onb_log_app_id ON onboarding_activity_logs(application_id);

-- ── Auto-update updated_at ──────────────────────────────────────
CREATE OR REPLACE FUNCTION update_onb_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_onb_updated_at ON onboarding_applications;
CREATE TRIGGER trg_onb_updated_at
  BEFORE UPDATE ON onboarding_applications
  FOR EACH ROW EXECUTE FUNCTION update_onb_updated_at();

-- ── Storage Bucket ──────────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'onboarding-docs',
  'onboarding-docs',
  false,
  52428800,
  ARRAY['image/jpeg','image/png','image/webp','application/pdf','image/gif']
) ON CONFLICT (id) DO NOTHING;
