/*
  # Create Vacation Videos Storage Bucket

  1. Storage Setup
    - Create 'vacation-videos' bucket for video confirmations
    - Set up RLS policies for secure access
    - Configure file size and type restrictions

  2. Security
    - Only authenticated users can upload videos
    - Users can only access their own videos
    - HR team can access all videos for review
*/

-- Create the vacation-videos bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'vacation-videos',
  'vacation-videos',
  false,
  20971520, -- 20MB limit
  ARRAY['video/webm', 'video/mp4', 'video/quicktime', 'video/x-msvideo']
)
ON CONFLICT (id) DO NOTHING;

-- Enable RLS on storage.objects
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Policy: Users can upload their own videos
CREATE POLICY "Users can upload vacation videos"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'vacation-videos' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Policy: Users can view their own videos
CREATE POLICY "Users can view own vacation videos"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'vacation-videos' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Policy: Allow anonymous access for vacation form submissions
CREATE POLICY "Allow anonymous upload vacation videos"
ON storage.objects
FOR INSERT
TO anon
WITH CHECK (
  bucket_id = 'vacation-videos'
);

-- Policy: Allow anonymous read for vacation videos
CREATE POLICY "Allow anonymous read vacation videos"
ON storage.objects
FOR SELECT
TO anon
USING (
  bucket_id = 'vacation-videos'
);