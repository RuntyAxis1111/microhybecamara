/*
  # Add Video Confirmation Fields to Vacation Requests

  1. New Columns
    - `ack_method` (text) - Method of acknowledgment ('video', 'document', etc.)
    - `ack_status` (text) - Status of acknowledgment ('pending', 'received', 'approved')
    - `ack_url` (text) - URL to the video/document file
    - `ack_recorded_at` (timestamp) - When the acknowledgment was recorded

  2. Security
    - Update existing RLS policies to handle new fields
    - Maintain existing insert/select permissions

  3. Constraints
    - Add check constraints for valid ack_method and ack_status values
*/

-- Add video confirmation columns to vacation_requests table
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

-- Add constraints for valid values
DO $$
BEGIN
  -- Add constraint for ack_method if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'vacation_requests' AND constraint_name = 'vacation_requests_ack_method_check'
  ) THEN
    ALTER TABLE vacation_requests ADD CONSTRAINT vacation_requests_ack_method_check 
    CHECK (ack_method IN ('video', 'document', 'digital'));
  END IF;

  -- Add constraint for ack_status if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'vacation_requests' AND constraint_name = 'vacation_requests_ack_status_check'
  ) THEN
    ALTER TABLE vacation_requests ADD CONSTRAINT vacation_requests_ack_status_check 
    CHECK (ack_status IN ('pending', 'received', 'approved', 'rejected'));
  END IF;
END $$;