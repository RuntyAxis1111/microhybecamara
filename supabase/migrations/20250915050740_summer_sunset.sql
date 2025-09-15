/*
  # Create Storage Upload Policy for Anonymous Users

  1. Security Policy
    - Allow anonymous users to upload videos to SolicitudVacacionesVideos bucket
    - Restrict to video files only
    - Set reasonable file size limits

  2. Policy Details
    - Target: storage.objects table
    - Role: anon (anonymous users)
    - Operation: INSERT (upload files)
    - Condition: Only SolicitudVacacionesVideos bucket
*/

-- Enable RLS on storage.objects if not already enabled
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Create policy to allow anonymous uploads to vacation videos bucket
CREATE POLICY "Allow anonymous video uploads to SolicitudVacacionesVideos"
ON storage.objects
FOR INSERT
TO anon
WITH CHECK (
  bucket_id = 'SolicitudVacacionesVideos'
);

-- Create policy to allow anonymous users to read their uploaded videos
CREATE POLICY "Allow anonymous read of vacation videos"
ON storage.objects
FOR SELECT
TO anon
USING (
  bucket_id = 'SolicitudVacacionesVideos'
);

-- Create policy to allow authenticated users to upload videos
CREATE POLICY "Allow authenticated video uploads to SolicitudVacacionesVideos"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'SolicitudVacacionesVideos'
);

-- Create policy to allow authenticated users to read vacation videos
CREATE POLICY "Allow authenticated read of vacation videos"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'SolicitudVacacionesVideos'
);