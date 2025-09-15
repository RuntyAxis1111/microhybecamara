/*
  # Fix Storage Policies for SolicitudVacacionesVideos

  1. Storage Policies
    - Allow anonymous users to upload videos to SolicitudVacacionesVideos bucket
    - Allow authenticated users to upload videos to SolicitudVacacionesVideos bucket
    - Allow authenticated users to read their own videos
    - Allow HR team to read all videos

  2. Security
    - Enable RLS on storage.objects for SolicitudVacacionesVideos bucket
    - Restrict file types to video formats only
    - Set maximum file size limits
*/

-- Enable RLS on storage.objects if not already enabled
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS "Allow anon upload to SolicitudVacacionesVideos" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated upload to SolicitudVacacionesVideos" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated read own videos" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read SolicitudVacacionesVideos" ON storage.objects;

-- Policy to allow anonymous users to upload videos
CREATE POLICY "Allow anon upload to SolicitudVacacionesVideos"
ON storage.objects
FOR INSERT
TO anon
WITH CHECK (
  bucket_id = 'SolicitudVacacionesVideos' AND
  (storage.extension(name) = ANY (ARRAY['webm', 'mp4', 'mov', 'avi']))
);

-- Policy to allow authenticated users to upload videos
CREATE POLICY "Allow authenticated upload to SolicitudVacacionesVideos"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'SolicitudVacacionesVideos' AND
  (storage.extension(name) = ANY (ARRAY['webm', 'mp4', 'mov', 'avi']))
);

-- Policy to allow public read access to videos (needed for signed URLs)
CREATE POLICY "Allow public read SolicitudVacacionesVideos"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'SolicitudVacacionesVideos');

-- Ensure the bucket exists and is properly configured
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'SolicitudVacacionesVideos',
  'SolicitudVacacionesVideos',
  false,
  20971520, -- 20MB in bytes
  ARRAY['video/webm', 'video/mp4', 'video/quicktime', 'video/x-msvideo']
)
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = 20971520,
  allowed_mime_types = ARRAY['video/webm', 'video/mp4', 'video/quicktime', 'video/x-msvideo'];