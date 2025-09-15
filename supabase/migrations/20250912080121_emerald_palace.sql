/*
  # Enable pg_net Extension for Webhook Functionality

  1. Extensions
    - Enable `pg_net` extension to allow HTTP requests from database functions
    - This is required for webhook notifications to work properly

  2. Purpose
    - Allows database functions to make HTTP POST requests
    - Required for vacation request webhook notifications
    - Enables `net.http_post()` function used in triggers
*/

-- Enable the pg_net extension for HTTP requests
CREATE EXTENSION IF NOT EXISTS pg_net;