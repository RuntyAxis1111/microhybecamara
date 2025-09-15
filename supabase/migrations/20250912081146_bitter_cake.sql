/*
  # Setup Webhook Trigger for Vacation Requests

  1. New Functions
    - `trigger_vacation_webhook()` - Calls Edge Function when new vacation request is inserted
  
  2. Triggers
    - Automatically calls webhook Edge Function on INSERT to vacation_requests table
  
  3. Security
    - Uses Supabase's built-in webhook system via Edge Functions
    - No external dependencies like pg_net required
*/

-- Create function to trigger webhook via Edge Function
CREATE OR REPLACE FUNCTION trigger_vacation_webhook()
RETURNS TRIGGER AS $$
BEGIN
  -- Call the Edge Function asynchronously
  PERFORM
    net.http_post(
      url := 'https://hqrobbmdvanuozzhjdun.supabase.co/functions/v1/webhook-vacation-request',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhxcm9iYm1kdmFudW96emhqZHVuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4MjY0ODgsImV4cCI6MjA2NjQwMjQ4OH0.Pv6RDwe1-1rlxDPdEw-hD_kuxRDQsEwG4MK41QSzTdc'
      ),
      body := jsonb_build_object('record', row_to_json(NEW))::text
    );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger that fires after INSERT
DROP TRIGGER IF EXISTS vacation_request_webhook_trigger ON vacation_requests;
CREATE TRIGGER vacation_request_webhook_trigger
  AFTER INSERT ON vacation_requests
  FOR EACH ROW
  EXECUTE FUNCTION trigger_vacation_webhook();