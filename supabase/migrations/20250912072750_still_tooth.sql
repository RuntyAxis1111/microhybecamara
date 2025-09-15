/*
  # Add manager name field to vacation requests

  1. Schema Changes
    - Add `manager_name` column to `vacation_requests` table
    - This will store the display name of the manager alongside the email

  2. Data Migration
    - Update existing records to populate manager names based on emails
    - Ensure data consistency for historical records

  3. Indexes
    - Add index for better query performance on manager name
*/

-- Add manager_name column to vacation_requests table
ALTER TABLE vacation_requests 
ADD COLUMN manager_name text;

-- Update existing records with manager names based on emails
UPDATE vacation_requests 
SET manager_name = CASE 
  WHEN manager_email = 'jh.kah@hybecorp.com' THEN 'JH Kah'
  WHEN manager_email = 'juan.arenas@hybecorp.com' THEN 'Juan Arenas'
  WHEN manager_email = 'jeremy.norkin@hybecorp.com' THEN 'Jeremy Norkin'
  WHEN manager_email = 'david.choi@hybecorp.com' THEN 'David Choi'
  WHEN manager_email = 'suhyun.kwon@hybecorp.com' THEN 'Su Hyun Kwon'
  WHEN manager_email = 'carmen.graterol@hybecorp.com' THEN 'Carmen Graterol'
  WHEN manager_email = 'fernando.grediaga@hybecorp.com' THEN 'Fernando Grediaga'
  WHEN manager_email = 'carla.lechuga@hybecorp.com' THEN 'Carla Lechuga'
  WHEN manager_email = 'santiago.duque@hybecorp.com' THEN 'Santiago Duque'
  WHEN manager_email = 'leticia.iglesias@hybecorp.com' THEN 'Leticia Iglesias'
  WHEN manager_email = 'paco.alfaro@hybecorp.com' THEN 'Paco Alfaro'
  ELSE 'Unknown Manager'
END
WHERE manager_name IS NULL;

-- Add index for better performance
CREATE INDEX IF NOT EXISTS vacation_requests_manager_name_idx ON vacation_requests(manager_name);

-- Add comment to document the column
COMMENT ON COLUMN vacation_requests.manager_name IS 'Display name of the manager who will approve the vacation request';