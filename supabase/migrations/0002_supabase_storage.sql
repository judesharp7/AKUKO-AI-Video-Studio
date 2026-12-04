-- Default object-storage bucket for the application.
-- Customer uploads use private Supabase Storage; the R2 upload path is disabled.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'akuko-assets',
  'akuko-assets',
  FALSE,
  524288000,
  NULL
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Users upload own assets" ON storage.objects;
CREATE POLICY "Users upload own assets"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'akuko-assets'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR (
      (storage.foldername(name))[1] = 'users'
      AND (storage.foldername(name))[2] = auth.uid()::text
    )
  )
);

DROP POLICY IF EXISTS "Users update own assets" ON storage.objects;
CREATE POLICY "Users update own assets"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'akuko-assets'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR (
      (storage.foldername(name))[1] = 'users'
      AND (storage.foldername(name))[2] = auth.uid()::text
    )
  )
)
WITH CHECK (
  bucket_id = 'akuko-assets'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR (
      (storage.foldername(name))[1] = 'users'
      AND (storage.foldername(name))[2] = auth.uid()::text
    )
  )
);

DROP POLICY IF EXISTS "Users delete own assets" ON storage.objects;
CREATE POLICY "Users delete own assets"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'akuko-assets'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR (
      (storage.foldername(name))[1] = 'users'
      AND (storage.foldername(name))[2] = auth.uid()::text
    )
  )
);

DROP POLICY IF EXISTS "Public assets are readable" ON storage.objects;
DROP POLICY IF EXISTS "Users read own assets" ON storage.objects;
CREATE POLICY "Users read own assets"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'akuko-assets'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR (
      (storage.foldername(name))[1] = 'users'
      AND (storage.foldername(name))[2] = auth.uid()::text
    )
  )
);
