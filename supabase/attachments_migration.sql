-- ═══════════════════════════════════════════════════════════════
-- Onboarding Attachments — Migration
-- Downloadable form templates for artists/employees
-- ═══════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS onboarding_attachments (
  id              BIGSERIAL PRIMARY KEY,
  title           TEXT NOT NULL,
  description     TEXT,
  file_name       TEXT NOT NULL,
  storage_path    TEXT NOT NULL,
  file_size       BIGINT,
  for_types       application_type[] NOT NULL DEFAULT '{}',
  display_order   INT NOT NULL DEFAULT 0,
  is_active       BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_onb_attach_active ON onboarding_attachments(is_active);

-- RLS
ALTER TABLE onboarding_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "onb_attach_select" ON onboarding_attachments FOR SELECT USING (true);
CREATE POLICY "onb_attach_insert" ON onboarding_attachments FOR INSERT WITH CHECK (true);
CREATE POLICY "onb_attach_update" ON onboarding_attachments FOR UPDATE USING (true);
CREATE POLICY "onb_attach_delete" ON onboarding_attachments FOR DELETE USING (true);

-- Public storage bucket for downloadable attachments
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'onboarding-attachments',
  'onboarding-attachments',
  true,
  52428800,
  ARRAY['application/pdf','image/jpeg','image/png','image/webp',
        'application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document']
) ON CONFLICT (id) DO NOTHING;

-- Storage RLS — public read access
CREATE POLICY "onb_attachments_storage_select" ON storage.objects FOR SELECT USING (bucket_id = 'onboarding-attachments');
CREATE POLICY "onb_attachments_storage_insert" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'onboarding-attachments');
CREATE POLICY "onb_attachments_storage_delete" ON storage.objects FOR DELETE USING (bucket_id = 'onboarding-attachments');
