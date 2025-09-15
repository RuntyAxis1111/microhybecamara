/*
  # Robust Webhook Setup for Vacation Requests

  1. New Functions
    - `send_vacation_webhook` - Sends data to n8n webhooks using pg_net
    - Handles both test and production webhook URLs
    
  2. Triggers
    - `trigger_vacation_webhook` - Automatically calls webhook function on INSERT
    
  3. Security
    - Maintains RLS policies for anonymous inserts
    - Ensures webhook function has proper permissions
    
  4. Error Handling
    - Robust error handling in webhook function
    - Continues even if webhooks fail
*/

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Drop existing problematic triggers and functions
DROP TRIGGER IF EXISTS trigger_vacation_webhook ON vacation_requests;
DROP FUNCTION IF EXISTS send_vacation_webhook();

-- Create robust webhook function
CREATE OR REPLACE FUNCTION send_vacation_webhook()
RETURNS TRIGGER AS $$
DECLARE
    webhook_payload jsonb;
    test_url text := 'https://runtyaxis.app.n8n.cloud/webhook-test/2d15c66b-a12b-48d9-8be4-1a4311606155';
    prod_url text := 'https://runtyaxis.app.n8n.cloud/webhook/2d15c66b-a12b-48d9-8be4-1a4311606155';
BEGIN
    -- Prepare webhook payload
    webhook_payload := jsonb_build_object(
        'event_type', 'vacation_request_submitted',
        'timestamp', now(),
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
            'created_at', NEW.created_at
        )
    );

    -- Send to test webhook (don't fail if this fails)
    BEGIN
        PERFORM net.http_post(
            url := test_url,
            headers := '{"Content-Type": "application/json"}'::jsonb,
            body := webhook_payload::text
        );
    EXCEPTION WHEN OTHERS THEN
        -- Log error but don't fail the insert
        RAISE WARNING 'Failed to send to test webhook: %', SQLERRM;
    END;

    -- Send to production webhook (don't fail if this fails)
    BEGIN
        PERFORM net.http_post(
            url := prod_url,
            headers := '{"Content-Type": "application/json"}'::jsonb,
            body := webhook_payload::text
        );
    EXCEPTION WHEN OTHERS THEN
        -- Log error but don't fail the insert
        RAISE WARNING 'Failed to send to production webhook: %', SQLERRM;
    END;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger that calls the webhook function
CREATE TRIGGER trigger_vacation_webhook
    AFTER INSERT ON vacation_requests
    FOR EACH ROW
    EXECUTE FUNCTION send_vacation_webhook();

-- Ensure RLS policies allow anonymous inserts
DROP POLICY IF EXISTS "Allow anonymous insert vacation requests" ON vacation_requests;
CREATE POLICY "Allow anonymous insert vacation requests"
    ON vacation_requests
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (true);

-- Ensure authenticated users can read
DROP POLICY IF EXISTS "Allow authenticated read vacation requests" ON vacation_requests;
CREATE POLICY "Allow authenticated read vacation requests"
    ON vacation_requests
    FOR SELECT
    TO authenticated
    USING (true);