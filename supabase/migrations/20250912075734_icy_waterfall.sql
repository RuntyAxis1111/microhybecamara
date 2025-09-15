/*
  # Add Webhook Notification for Vacation Requests

  1. New Functions
    - `notify_vacation_webhook()` - Sends vacation request data to external webhook
    
  2. New Triggers
    - Trigger on vacation_requests table to call webhook function after INSERT
    
  3. Features
    - Sends complete vacation request data as JSON to webhook
    - Includes all form fields and metadata
    - Handles errors gracefully
    - Logs webhook responses for debugging
*/

-- Create function to call webhook when vacation request is submitted
CREATE OR REPLACE FUNCTION notify_vacation_webhook()
RETURNS TRIGGER AS $$
DECLARE
  webhook_url TEXT := 'https://your-webhook-endpoint.com/vacation-request';
  payload JSONB;
  response_status INTEGER;
  response_body TEXT;
BEGIN
  -- Build the payload with all vacation request data
  payload := jsonb_build_object(
    'event_type', 'vacation_request_submitted',
    'timestamp', NOW(),
    'data', jsonb_build_object(
      'id', NEW.id,
      'full_name', NEW.full_name,
      'email', NEW.email,
      'status_while_away', NEW.status_while_away,
      'start_date', NEW.start_date,
      'end_date', NEW.end_date,
      'manager_email', NEW.manager_email,
      'manager_name', NEW.manager_name,
      'comments', NEW.comments,
      'created_at', NEW.created_at,
      'inserted_by', NEW.inserted_by,
      'review_status', NEW.review_status,
      'step1_auth_manager', NEW.step1_auth_manager,
      'step2_auth_rh', NEW.step2_auth_rh,
      'step3_contract_signature', NEW.step3_contract_signature,
      'step4_congratulations_email', NEW.step4_congratulations_email
    )
  );

  -- Make HTTP request to webhook
  SELECT 
    status,
    content
  INTO 
    response_status,
    response_body
  FROM 
    http((
      'POST',
      webhook_url,
      ARRAY[
        http_header('Content-Type', 'application/json'),
        http_header('User-Agent', 'Supabase-Webhook/1.0')
      ],
      'application/json',
      payload::text
    )::http_request);

  -- Log the webhook response (optional, for debugging)
  INSERT INTO webhook_logs (
    table_name,
    record_id,
    webhook_url,
    payload,
    response_status,
    response_body,
    created_at
  ) VALUES (
    'vacation_requests',
    NEW.id,
    webhook_url,
    payload,
    response_status,
    response_body,
    NOW()
  );

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail the original insert
    INSERT INTO webhook_logs (
      table_name,
      record_id,
      webhook_url,
      payload,
      response_status,
      response_body,
      error_message,
      created_at
    ) VALUES (
      'vacation_requests',
      NEW.id,
      webhook_url,
      payload,
      NULL,
      NULL,
      SQLERRM,
      NOW()
    );
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create webhook logs table to track webhook calls
CREATE TABLE IF NOT EXISTS webhook_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name text NOT NULL,
  record_id uuid NOT NULL,
  webhook_url text NOT NULL,
  payload jsonb NOT NULL,
  response_status integer,
  response_body text,
  error_message text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS on webhook_logs
ALTER TABLE webhook_logs ENABLE ROW LEVEL SECURITY;

-- Create policy for webhook logs (only authenticated users can read)
CREATE POLICY "Authenticated users can read webhook logs"
  ON webhook_logs
  FOR SELECT
  TO authenticated
  USING (true);

-- Create trigger to call webhook function after vacation request insert
CREATE TRIGGER trigger_vacation_webhook_notification
  AFTER INSERT ON vacation_requests
  FOR EACH ROW
  EXECUTE FUNCTION notify_vacation_webhook();

-- Create index for better performance on webhook logs
CREATE INDEX IF NOT EXISTS idx_webhook_logs_table_record 
  ON webhook_logs(table_name, record_id);

CREATE INDEX IF NOT EXISTS idx_webhook_logs_created_at 
  ON webhook_logs(created_at DESC);