/*
  # Enable email notifications for vacation requests

  1. Database Triggers
    - Creates a trigger function to call the Edge Function when a new vacation request is inserted
    - Enables automatic email notifications to managers
    
  2. Security
    - Uses service role key for Edge Function authentication
    - Maintains data privacy and security
    
  Note: Requires email service configuration in Edge Function
*/

-- Create function to notify manager via Edge Function
CREATE OR REPLACE FUNCTION notify_vacation_request()
RETURNS TRIGGER AS $$
DECLARE
  manager_name TEXT;
BEGIN
  -- Get manager name from email (extract name part before @)
  SELECT CASE 
    WHEN NEW.manager_email = 'jh.kah@hybecorp.com' THEN 'JH Kah'
    WHEN NEW.manager_email = 'juan.arenas@hybecorp.com' THEN 'Juan Arenas'
    WHEN NEW.manager_email = 'jeremy.norkin@hybecorp.com' THEN 'Jeremy Norkin'
    WHEN NEW.manager_email = 'david.choi@hybecorp.com' THEN 'David Choi'
    WHEN NEW.manager_email = 'suhyun.kwon@hybecorp.com' THEN 'Su Hyun Kwon'
    WHEN NEW.manager_email = 'carmen.graterol@hybecorp.com' THEN 'Carmen Graterol'
    WHEN NEW.manager_email = 'fernando.grediaga@hybecorp.com' THEN 'Fernando Grediaga'
    WHEN NEW.manager_email = 'carla.lechuga@hybecorp.com' THEN 'Carla Lechuga'
    WHEN NEW.manager_email = 'santiago.duque@hybecorp.com' THEN 'Santiago Duque'
    WHEN NEW.manager_email = 'leticia.iglesias@hybecorp.com' THEN 'Leticia Iglesias'
    ELSE 'Manager'
  END INTO manager_name;

  -- Call Edge Function to send email notification
  PERFORM
    net.http_post(
      url := current_setting('app.settings.supabase_url') || '/functions/v1/notify-vacation-request',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key')
      ),
      body := jsonb_build_object(
        'record', row_to_json(NEW),
        'manager_name', manager_name
      )::text
    );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to fire after vacation request insert
DROP TRIGGER IF EXISTS vacation_request_notification ON vacation_requests;
CREATE TRIGGER vacation_request_notification
  AFTER INSERT ON vacation_requests
  FOR EACH ROW
  EXECUTE FUNCTION notify_vacation_request();

-- Grant necessary permissions
GRANT USAGE ON SCHEMA net TO postgres, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION net.http_post TO postgres, anon, authenticated, service_role;