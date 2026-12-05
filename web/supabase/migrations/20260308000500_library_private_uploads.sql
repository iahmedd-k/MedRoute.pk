-- Private files for the user-owned study library. Files live under <auth.uid()>/<uuid>.

ALTER TABLE public.library_items
  ADD COLUMN storage_path text,
  ADD COLUMN file_name text,
  ADD COLUMN mime_type text,
  ADD COLUMN file_size_bytes bigint;

ALTER TABLE public.library_items
  ADD CONSTRAINT library_items_file_metadata_check CHECK (
    (storage_path IS NULL AND file_name IS NULL AND mime_type IS NULL AND file_size_bytes IS NULL)
    OR (
      storage_path IS NOT NULL
      AND file_name IS NOT NULL
      AND mime_type IN ('application/pdf', 'image/jpeg', 'image/png', 'image/webp')
      AND file_size_bytes BETWEEN 1 AND 10485760
    )
  );

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'study-library',
  'study-library',
  false,
  10485760,
  ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY study_library_upload_own
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'study-library'
    AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
  );

CREATE POLICY study_library_read_own
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'study-library'
    AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
  );

CREATE POLICY study_library_delete_own
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'study-library'
    AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
  );
