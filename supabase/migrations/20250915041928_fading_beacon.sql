/*
  # Add Video Confirmation Fields

  1. New Columns
    - `ack_method` (text) - Method of acknowledgment ('video')
    - `ack_status` (text) - Status of acknowledgment ('pending', 'received')
    - `ack_url` (text) - URL of the video file
    - `ack_recorded_at` (timestamp) - When video was recorded

  2. Security
    - No changes to existing RLS policies
*/

-- Add video confirmation fields to vacation_requests table
DO $$
BEGIN
  -- Add ack_method column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'vacation_requests' AND column_name = 'ack_method'
  ) THEN
    ALTER TABLE vacation_requests ADD COLUMN ack_method text DEFAULT 'video';
  END IF;

  -- Add ack_status column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'vacation_requests' AND column_name = 'ack_status'
  ) THEN
    ALTER TABLE vacation_requests ADD COLUMN ack_status text DEFAULT 'pending';
  END IF;

  -- Add ack_url column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'vacation_requests' AND column_name = 'ack_url'
  ) THEN
    ALTER TABLE vacation_requests ADD COLUMN ack_url text;
  END IF;

  -- Add ack_recorded_at column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'vacation_requests' AND column_name = 'ack_recorded_at'
  ) THEN
    ALTER TABLE vacation_requests ADD COLUMN ack_recorded_at timestamptz;
  END IF;
END $$;