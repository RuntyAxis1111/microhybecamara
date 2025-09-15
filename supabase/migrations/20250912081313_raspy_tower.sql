/*
  # Remove Webhook Trigger

  1. Changes
    - Drop the problematic trigger that uses pg_net
    - Drop the function that calls net.http_post
    - Keep the table clean without automatic webhooks

  This will fix the "net.http_post does not exist" error by removing
  any database-level webhook functionality that depends on pg_net.
*/

-- Drop the trigger if it exists
DROP TRIGGER IF EXISTS vacation_request_webhook_trigger ON vacation_requests;

-- Drop the function if it exists
DROP FUNCTION IF EXISTS trigger_vacation_webhook();

-- Drop any other webhook-related functions
DROP FUNCTION IF EXISTS call_webhook_vacation_request();
DROP FUNCTION IF EXISTS fn_call_vacation_webhook();

-- Ensure the table exists with proper structure
CREATE TABLE IF NOT EXISTS vacation_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz DEFAULT now() NOT NULL,
  full_name text NOT NULL,
  email text NOT NULL,
  status_while_away pto_status NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  manager_email text NOT NULL,
  manager_name text,
  comments text,
  inserted_by uuid DEFAULT uid(),
  review_status text DEFAULT 'unreviewed',
  step1_auth_manager text DEFAULT 'pendiente',
  step2_auth_rh text DEFAULT 'pendiente',
  step3_contract_signature text DEFAULT 'pendiente',
  step4_congratulations_email text DEFAULT 'pendiente'
);

-- Enable RLS
ALTER TABLE vacation_requests ENABLE ROW LEVEL SECURITY;

-- Recreate policies
DROP POLICY IF EXISTS "Allow anonymous insert vacation requests" ON vacation_requests;
DROP POLICY IF EXISTS "Allow authenticated read vacation requests" ON vacation_requests;

CREATE POLICY "Allow anonymous insert vacation requests"
  ON vacation_requests
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated read vacation requests"
  ON vacation_requests
  FOR SELECT
  TO authenticated
  USING (true);