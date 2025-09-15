-- Configure RLS policies for SolicitudVacacionesVideos bucket

-- First, ensure RLS is enabled on storage.objects
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Allow anon uploads to SolicitudVacacionesVideos" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated uploads to SolicitudVacacionesVideos" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read from SolicitudVacacionesVideos" ON storage.objects;

-- Create policy to allow anonymous uploads to the specific bucket
CREATE POLICY "Allow anon uploads to SolicitudVacacionesVideos"
ON storage.objects
FOR INSERT
TO anon
WITH CHECK (bucket_id = 'SolicitudVacacionesVideos');

-- Create policy to allow authenticated uploads to the specific bucket
CREATE POLICY "Allow authenticated uploads to SolicitudVacacionesVideos"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'SolicitudVacacionesVideos');

-- Create policy to allow public read access (needed for signed URLs)
CREATE POLICY "Allow public read from SolicitudVacacionesVideos"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'SolicitudVacacionesVideos');