-- ============================================================================
-- 014_data_retention_and_indexes.sql
-- 1. Adds configurable Data Retention Policy fields to public.event_settings.
-- 2. Adds covering foreign key indexes flagged by Supabase Performance Advisor.
-- ============================================================================

ALTER TABLE public.event_settings
  ADD COLUMN IF NOT EXISTS data_retention_days integer NOT NULL DEFAULT 365
    CHECK (data_retention_days >= 30 AND data_retention_days <= 3650),
  ADD COLUMN IF NOT EXISTS data_retention_note_mr text NULL,
  ADD COLUMN IF NOT EXISTS data_retention_note_en text NULL;

CREATE INDEX IF NOT EXISTS idx_attendance_participant_env_fk
  ON public.attendance (participant_id, event_id, record_environment);

CREATE INDEX IF NOT EXISTS idx_digital_passes_participant_env_fk
  ON public.digital_passes (participant_id, event_id, record_environment);

CREATE INDEX IF NOT EXISTS idx_distributions_participant_env_fk
  ON public.distributions (participant_id, event_id, record_environment);

CREATE INDEX IF NOT EXISTS idx_gallery_uploaded_by_fk
  ON public.gallery (uploaded_by)
  WHERE uploaded_by IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_gallery_albums_cover_photo_fk
  ON public.gallery_albums (cover_photo_id)
  WHERE cover_photo_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_gallery_albums_created_by_fk
  ON public.gallery_albums (created_by)
  WHERE created_by IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_sheet_sync_jobs_participant_fk
  ON public.sheet_sync_jobs (participant_id)
  WHERE participant_id IS NOT NULL;
