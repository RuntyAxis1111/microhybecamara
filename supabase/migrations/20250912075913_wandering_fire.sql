/*
  # Configure Vacation Request Webhooks

  1. Functions
    - `notify_vacation_webhook()` - Sends vacation request data to both n8n webhooks
    - Uses http extension to make POST requests
    - Logs all webhook calls for debugging

  2. Triggers
    - `trigger_vacation_webhook_notification` - Automatically triggers webhook calls after INSERT

  3. Webhook URLs
    - Test URL: https://runtyaxis.app.n8n.cloud/webhook-test/2d15c66b-a12b-48d9-8be4-1a4311606155
    - Production URL: https://runtyaxis.app.n8n.cloud/webhook/2d15c66b-a12b-48d9-8be4-1a4311606155

  4. Logging
    - All webhook calls are logged in `webhook_logs` table
    - Includes response status, body, and error messages
*/

-- Enable http extension for making webhook calls
CREATE EXTENSION IF NOT EXISTS http;

-- Function to send vacation request data to webhooks
CREATE OR REPLACE FUNCTION notify_vacation_webhook()
RETURNS TRIGGER AS $$
DECLARE
  webhook_payload JSONB;
  webhook_response_test http_response;
  webhook_response_prod http_response;
  test_webhook_url TEXT := 'https://runtyaxis.app.n8n.cloud/webhook-test/2d15c66b-a12b-48d9-8be4-1a4311606155';
  prod_webhook_url TEXT := 'https://runtyaxis.app.n8n.cloud/webhook/2d15c66b-a12b-48d9-8be4-1a4311606155';
BEGIN
  -- Prepare the payload with all vacation request data
  webhook_payload := jsonb_build_object(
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
      'review_status', NEW.review_status,
      'step1_auth_manager', NEW.step1_auth_manager,
      'step2_auth_rh', NEW.step2_auth_rh,
      'step3_contract_signature', NEW.step3_contract_signature,
      'step4_congratulations_email', NEW.step4_congratulations_email
    )
  );

  -- Send to test webhook
  BEGIN
    SELECT * INTO webhook_response_test
    FROM http((
      'POST',
      test_webhook_url,
      ARRAY[http_header('Content-Type', 'application/json')],
      webhook_payload::text
    )::http_request);

    -- Log the test webhook call
    INSERT INTO webhook_logs (
      table_name,
      record_id,
      webhook_url,
      payload,
      response_status,
      response_body
    ) VALUES (
      'vacation_requests',
      NEW.id,
      test_webhook_url,
      webhook_payload,
      webhook_response_test.status,
      webhook_response_test.content
    );

  EXCEPTION WHEN OTHERS THEN
    -- Log the error for test webhook
    INSERT INTO webhook_logs (
      table_name,
      record_id,
      webhook_url,
      payload,
      error_message
    ) VALUES (
      'vacation_requests',
      NEW.id,
      test_webhook_url,
      webhook_payload,
      SQLERRM
    );
  END;

  -- Send to production webhook
  BEGIN
    SELECT * INTO webhook_response_prod
    FROM http((
      'POST',
      prod_webhook_url,
      ARRAY[http_header('Content-Type', 'application/json')],
      webhook_payload::text
    )::http_request);

    -- Log the production webhook call
    INSERT INTO webhook_logs (
      table_name,
      record_id,
      webhook_url,
      payload,
      response_status,
      response_body
    ) VALUES (
      'vacation_requests',
      NEW.id,
      prod_webhook_url,
      webhook_payload,
      webhook_response_prod.status,
      webhook_response_prod.content
    );

  EXCEPTION WHEN OTHERS THEN
    -- Log the error for production webhook
    INSERT INTO webhook_logs (
      table_name,
      record_id,
      webhook_url,
      payload,
      error_message
    ) VALUES (
      'vacation_requests',
      NEW.id,
      prod_webhook_url,
      webhook_payload,
      SQLERRM
    );
  END;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to call webhook function after INSERT
DROP TRIGGER IF EXISTS trigger_vacation_webhook_notification ON vacation_requests;
CREATE TRIGGER trigger_vacation_webhook_notification
  AFTER INSERT ON vacation_requests
  FOR EACH ROW
  EXECUTE FUNCTION notify_vacation_webhook();