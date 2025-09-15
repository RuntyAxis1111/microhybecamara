/*
  # Remove webhook triggers that require pg_net

  This migration removes the webhook triggers that were causing errors
  due to the pg_net extension not being available or properly configured.
  
  We'll handle notifications through Edge Functions instead of database triggers.
*/

-- Remove the webhook trigger if it exists
DROP TRIGGER IF EXISTS trigger_vacation_webhook_notification ON vacation_requests;

-- Remove the webhook function if it exists
DROP FUNCTION IF EXISTS notify_vacation_webhook();

-- Keep the existing vacation_request_notification trigger for Edge Functions
-- This trigger should call an Edge Function instead of trying to use pg_net directly