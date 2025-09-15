/*
  # Enable pg_net extension and clean problematic triggers

  1. Enable pg_net extension
  2. Drop any existing problematic triggers and functions
  3. Ensure vacation_requests table works without webhook triggers
*/

-- Enable pg_net extension
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Drop any existing webhook-related triggers and functions
DROP TRIGGER IF EXISTS vacation_request_notification ON vacation_requests;
DROP TRIGGER IF EXISTS trg_vacation_webhook ON vacation_requests;
DROP TRIGGER IF EXISTS notify_vacation_webhook ON vacation_requests;

DROP FUNCTION IF EXISTS notify_vacation_request();
DROP FUNCTION IF EXISTS fn_vacation_webhook();
DROP FUNCTION IF EXISTS send_vacation_webhook();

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
  review_status text DEFAULT 'unreviewed' CHECK (review_status IN ('unreviewed', 'in_progress', 'done')),
  step1_auth_manager text DEFAULT 'pendiente' CHECK (step1_auth_manager IN ('pendiente', 'aprobado', 'rechazado')),
  step2_auth_rh text DEFAULT 'pendiente' CHECK (step2_auth_rh IN ('pendiente', 'aprobado', 'rechazado')),
  step3_contract_signature text DEFAULT 'pendiente' CHECK (step3_contract_signature IN ('pendiente', 'enviado', 'recibido')),
  step4_congratulations_email text DEFAULT 'pendiente' CHECK (step4_congratulations_email IN ('pendiente', 'listo'))
);

-- Enable RLS
ALTER TABLE vacation_requests ENABLE ROW LEVEL SECURITY;

-- Basic RLS policies for vacation requests
DROP POLICY IF EXISTS "Users can insert vacation requests" ON vacation_requests;
DROP POLICY IF EXISTS "Users can read own vacation requests" ON vacation_requests;
DROP POLICY IF EXISTS "Users can read all vacation requests" ON vacation_requests;

CREATE POLICY "Users can insert vacation requests"
  ON vacation_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can read all vacation requests"
  ON vacation_requests
  FOR SELECT
  TO authenticated
  USING (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_vacation_requests_email ON vacation_requests(email);
CREATE INDEX IF NOT EXISTS idx_vacation_requests_manager ON vacation_requests(manager_email);
CREATE INDEX IF NOT EXISTS idx_vacation_requests_dates ON vacation_requests(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_vacation_requests_workflow ON vacation_requests(step1_auth_manager, step2_auth_rh, step3_contract_signature, step4_congratulations_email);