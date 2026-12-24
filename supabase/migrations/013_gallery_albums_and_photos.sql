-- ============================================================================
-- 013_gallery_albums_and_photos.sql
-- Padayatra Memories & Gallery Archive + Private Unpublished Storage Security
-- 1. gallery_albums table (year-wise albums with cover_photo_id & RLS)
-- 2. Extend public.gallery with album_id, event_year, thumbnail, storage_bucket,
--    is_featured, aspect_ratio, uploaded_by + indexes
-- 3. Update hero_focal_point constraint to include 'center 42%' & update default
-- 4. Create private Storage bucket 'padayatra-gallery-private' (admin-only) and
--    tighten 'padayatra-media' gallery prefix SELECT policy to published items
-- ============================================================================

-- 1. Update hero focal point options for official Siddhivinayak backdrop
ALTER TABLE public.event_settings DROP CONSTRAINT IF EXISTS chk_event_settings_hero_focal;
ALTER TABLE public.event_settings
  ADD CONSTRAINT chk_event_settings_hero_focal CHECK (
    hero_focal_point IN (
      'center', 'top', 'bottom', 'left', 'right',
      'center 25%', 'center 35%', 'center 42%', 'center 70%'
    )
  );

UPDATE public.event_settings
SET hero_focal_point = 'center 42%'
WHERE hero_image_url IS NULL AND hero_focal_point = 'right';

-- 2. Year-wise gallery_albums table
CREATE TABLE IF NOT EXISTS public.gallery_albums (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  event_year integer NULL CHECK (event_year IS NULL OR (event_year >= 1990 AND event_year <= 2100)),
  year_label text NULL,
  title_mr text NOT NULL CHECK (char_length(trim(title_mr)) > 0),
  title_en text NOT NULL CHECK (char_length(trim(title_en)) > 0),
  description_mr text NULL,
  description_en text NULL,
  cover_photo_id uuid NULL,
  display_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT false,
  created_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gallery_albums_event_pub
  ON public.gallery_albums (event_id, is_published, display_order);

DROP TRIGGER IF EXISTS trg_gallery_albums_updated_at ON public.gallery_albums;
CREATE TRIGGER trg_gallery_albums_updated_at
  BEFORE UPDATE ON public.gallery_albums
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Extend public.gallery first so album RLS policy can reference album_id cleanly
ALTER TABLE public.gallery
  ADD COLUMN IF NOT EXISTS album_id uuid NULL REFERENCES public.gallery_albums(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS event_year integer NULL CHECK (event_year IS NULL OR (event_year >= 1990 AND event_year <= 2100)),
  ADD COLUMN IF NOT EXISTS thumbnail_url text NULL,
  ADD COLUMN IF NOT EXISTS thumbnail_storage_path text NULL,
  ADD COLUMN IF NOT EXISTS storage_bucket text NOT NULL DEFAULT 'padayatra-media',
  ADD COLUMN IF NOT EXISTS is_featured boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS aspect_ratio numeric(6,3) NULL,
  ADD COLUMN IF NOT EXISTS uploaded_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.gallery DROP CONSTRAINT IF EXISTS chk_gallery_storage_bucket;
ALTER TABLE public.gallery
  ADD CONSTRAINT chk_gallery_storage_bucket
  CHECK (storage_bucket IN ('padayatra-media', 'padayatra-gallery-private'));

ALTER TABLE public.gallery_albums DROP CONSTRAINT IF EXISTS fk_gallery_albums_cover_photo;
ALTER TABLE public.gallery_albums
  ADD CONSTRAINT fk_gallery_albums_cover_photo
  FOREIGN KEY (cover_photo_id) REFERENCES public.gallery(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_gallery_album_pub_order
  ON public.gallery (album_id, is_published, display_order);

CREATE INDEX IF NOT EXISTS idx_gallery_featured_pub
  ON public.gallery (event_id, is_published, is_featured, display_order);

ALTER TABLE public.gallery_albums ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS gallery_albums_select_policy ON public.gallery_albums;
CREATE POLICY gallery_albums_select_policy ON public.gallery_albums
  FOR SELECT
  USING (
    app_private.is_admin()
    OR (
      app_private.is_event_public(event_id)
      AND is_published = true
      AND EXISTS (
        SELECT 1
        FROM public.gallery g
        WHERE g.album_id = gallery_albums.id
          AND g.is_published = true
      )
    )
  );

DROP POLICY IF EXISTS gallery_albums_admin_insert ON public.gallery_albums;
CREATE POLICY gallery_albums_admin_insert ON public.gallery_albums
  FOR INSERT TO authenticated
  WITH CHECK (app_private.is_admin());

DROP POLICY IF EXISTS gallery_albums_admin_update ON public.gallery_albums;
CREATE POLICY gallery_albums_admin_update ON public.gallery_albums
  FOR UPDATE TO authenticated
  USING (app_private.is_admin())
  WITH CHECK (app_private.is_admin());

DROP POLICY IF EXISTS gallery_albums_admin_delete ON public.gallery_albums;
CREATE POLICY gallery_albums_admin_delete ON public.gallery_albums
  FOR DELETE TO authenticated
  USING (app_private.is_admin());

-- 4. Private Storage bucket for unpublished gallery photographs (never publicly accessible)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'padayatra-media',
    'padayatra-media',
    true,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    'padayatra-gallery-private',
    'padayatra-gallery-private',
    false,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
  )
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Restrict public object listing under gallery/ in padayatra-media strictly to published rows
DROP POLICY IF EXISTS padayatra_media_public_read ON storage.objects;
CREATE POLICY padayatra_media_public_read ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'padayatra-media'
    AND (
      NOT (name LIKE 'gallery/%')
      OR app_private.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.gallery g
        WHERE g.is_published = true
          AND g.storage_bucket = 'padayatra-media'
          AND (g.storage_path = name OR g.thumbnail_storage_path = name)
      )
    )
  );

-- Strictly admin-only access on padayatra-gallery-private
DROP POLICY IF EXISTS padayatra_gallery_priv_select ON storage.objects;
CREATE POLICY padayatra_gallery_priv_select ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'padayatra-gallery-private' AND app_private.is_admin());

DROP POLICY IF EXISTS padayatra_gallery_priv_insert ON storage.objects;
CREATE POLICY padayatra_gallery_priv_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'padayatra-gallery-private' AND app_private.is_admin());

DROP POLICY IF EXISTS padayatra_gallery_priv_update ON storage.objects;
CREATE POLICY padayatra_gallery_priv_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'padayatra-gallery-private' AND app_private.is_admin());

DROP POLICY IF EXISTS padayatra_gallery_priv_delete ON storage.objects;
CREATE POLICY padayatra_gallery_priv_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'padayatra-gallery-private' AND app_private.is_admin());
