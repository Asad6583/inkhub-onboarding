-- ═══════════════════════════════════════════════════════════════
-- Onboarding Module — Database Schema
-- Run this in the Supabase SQL Editor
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

-- ── Row Level Security ──────────────────────────────────────────
ALTER TABLE onboarding_applications  ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding_documents     ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding_activity_logs ENABLE ROW LEVEL SECURITY;

-- Public policies (app validates ownership via token at the API layer)
CREATE POLICY "onb_app_insert"  ON onboarding_applications FOR INSERT WITH CHECK (true);
CREATE POLICY "onb_app_select"  ON onboarding_applications FOR SELECT USING (true);
CREATE POLICY "onb_app_update"  ON onboarding_applications FOR UPDATE USING (true);
CREATE POLICY "onb_app_delete"  ON onboarding_applications FOR DELETE USING (true);

CREATE POLICY "onb_doc_insert"  ON onboarding_documents FOR INSERT WITH CHECK (true);
CREATE POLICY "onb_doc_select"  ON onboarding_documents FOR SELECT USING (true);
CREATE POLICY "onb_doc_update"  ON onboarding_documents FOR UPDATE USING (true);
CREATE POLICY "onb_doc_delete"  ON onboarding_documents FOR DELETE USING (true);

CREATE POLICY "onb_log_insert"  ON onboarding_activity_logs FOR INSERT WITH CHECK (true);
CREATE POLICY "onb_log_select"  ON onboarding_activity_logs FOR SELECT USING (true);

-- ── Storage Bucket ──────────────────────────────────────────────
-- Run in Supabase Dashboard → Storage → New Bucket
-- Name: onboarding-docs | Public: OFF
-- OR execute:
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'onboarding-docs',
  'onboarding-docs',
  false,
  52428800,  -- 50 MB limit
  ARRAY['image/jpeg','image/png','image/webp','application/pdf','image/gif']
) ON CONFLICT (id) DO NOTHING;

-- Storage RLS
CREATE POLICY "onb_storage_insert" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'onboarding-docs');
CREATE POLICY "onb_storage_select" ON storage.objects FOR SELECT USING (bucket_id = 'onboarding-docs');

-- ── pg_cron Reminder Job (enable pg_cron extension first) ───────
-- SELECT cron.schedule(
--   'onboarding-reminders',
--   '0 * * * *',
--   $$ SELECT net.http_post(
--     url := current_setting('app.url') || '/api/reminders',
--     headers := jsonb_build_object('x-cron-secret', current_setting('app.cron_secret')),
--     body := '{}'::jsonb) $$
-- );
-- ── RPC: increment_reminder_count ────────────────────────────────
CREATE OR REPLACE FUNCTION increment_reminder_count(app_id BIGINT)
RETURNS VOID AS $$
BEGIN
  UPDATE onboarding_applications
  SET reminder_count = reminder_count + 1
  WHERE id = app_id;
END;
$$ LANGUAGE plpgsql;
