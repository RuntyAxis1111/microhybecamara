/*
  # Create vacation-videos storage bucket

  1. Storage Setup
    - Create `vacation-videos` bucket for employee video confirmations
    - Configure as private bucket with RLS policies
    - Set file size limits and allowed MIME types

  2. Security
    - Enable RLS on storage objects
    - Allow authenticated users to upload their own videos
    - Allow HR team to access all videos for review

  3. File Management
    - Maximum file size: 20MB
    - Allowed formats: video/webm, video/mp4, video/mov, video/avi
    - Organized by employee folders
*/

-- Create the vacation-videos bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'vacation-videos',
  'vacation-videos', 
  false,
  20971520, -- 20MB limit
  ARRAY['video/webm', 'video/mp4', 'video/mov', 'video/avi']
) ON CONFLICT (id) DO NOTHING;

-- Enable RLS on storage.objects
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Policy: Allow authenticated users to upload videos to their own folder
CREATE POLICY "Users can upload vacation videos to own folder"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'vacation-videos' AND
  (storage.foldername(name))[1] = auth.email()
);

-- Policy: Allow users to view their own videos
CREATE POLICY "Users can view own vacation videos"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'vacation-videos' AND
  (storage.foldername(name))[1] = auth.email()
);

-- Policy: Allow HR team to view all vacation videos (you can adjust this based on your HR team emails)
CREATE POLICY "HR can view all vacation videos"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'vacation-videos' AND
  auth.email() IN (
    'carla.lechuga@hybecorp.com',
    'karla.suarez@hybecorp.com', 
    'laura.barbosa@hybecorp.com',
    'alessandra.quemada@hybecorp.com'
  )
);

-- Policy: Allow users to delete their own videos
CREATE POLICY "Users can delete own vacation videos"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'vacation-videos' AND
  (storage.foldername(name))[1] = auth.email()
);